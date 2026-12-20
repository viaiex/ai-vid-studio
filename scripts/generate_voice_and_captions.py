"""
Runs inside a pinned Python 3.12 venv on Google Colab.
Generates scene-locked voiceover (0ms drift) using either:
  - Qwen3-TTS 1.7B CustomVoice (default: Aiden, with cohesive per-scene tone direction
    + automated faster-whisper ASR quality-assurance & auto-reroll!)
  - Kokoro-82M (fast lightweight fallback)
Then saves voiceover.wav, timing.json, words.json, and tts_qa_report.json.
"""
import difflib
import json
import os
import re
import subprocess
import tempfile
import numpy as np
import soundfile as sf
import torch

# Compatibility shim for PyTorch >=2.10 where torch.jit.script was removed,
# which spaCy entry-point discovery still touches via spacy-curated-transformers.
if not hasattr(torch.jit, "script"):
    def _jit_script_noop(obj=None, *_args, **_kwargs):
        return obj if obj is not None else (lambda fn: fn)
    torch.jit.script = _jit_script_noop  # type: ignore[attr-defined]

from faster_whisper import WhisperModel

PROJECT_DIR = os.environ.get("PROJECT_DIR", "/content/ai-vid-studio")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "cursor-pilot")
VOICE_OVERRIDE = os.environ.get("VOICE_OVERRIDE", "").strip()
MODEL_OVERRIDE = os.environ.get("VOICE_MODEL_OVERRIDE", "").strip().lower()
SAMPLE_RATE = 24000

# Cohesive single-booth director presets for Qwen3-TTS Aiden.
# Designed to shift color/emphasis subtly (±15%) WITHOUT shouting, whispering,
# theatrical gasps, or wild speed swings between cuts.
TONE_PRESETS: dict[str, str] = {
    "hook": (
        "Crisp, confident, upbeat American tech narrator opening a video. "
        "Brisk steady pace, clear vocal presence, intrigued energy, no shouting."
    ),
    "punchy": (
        "Natural, crisp, fast-paced American tech YouTuber delivery. "
        "Consistent conversational volume, clean rhythm, zero monotony."
    ),
    "deadpan": (
        "Calm, wry, understated conversational delivery at normal speaking speed. "
        "Dry humor without sighing, gasping, or slowing down."
    ),
    "sarcastic": (
        "Lightly amused, witty insider tone with a subtle smirk, "
        "steady conversational pace and normal studio volume."
    ),
    "hype": (
        "Engaged, impressed tech analyst emphasizing big numbers and milestones "
        "with lively crisp cadence, staying smooth and controlled without yelling."
    ),
    "twist": (
        "Focused, intriguing pivot with clear emphasis on the turn, "
        "steady crisp pace and consistent studio volume, no gasps or whispers."
    ),
    "takeaway": (
        "Clear, confident, grounded mentor cadence with crisp deliberate emphasis "
        "and a clean authoritative finish."
    ),
    "neutral": (
        "Natural, fluent, conversational American tech narrator at a steady brisk pace."
    ),
}


def log(msg: str) -> None:
    print(f"[tts] {msg}", flush=True)


def sanitize_for_tts(text: str) -> str:
    """
    Prevent known Qwen3-TTS garbling triggers before synthesis:
    - Hyphenated single-letter acronyms like 'D-Q-N' -> 'D, Q, N'
    - Em-dashes surrounded by no spaces -> clean comma/pause punctuation
    """
    cleaned = text.strip()
    # Convert single-letter hyphen chains (e.g., D-Q-N, A-P-I) into spaced letters
    cleaned = re.sub(
        r"\b([A-Za-z])(?:-([A-Za-z])){1,5}\b",
        lambda m: " ".join(m.group(0).split("-")),
        cleaned,
    )
    cleaned = cleaned.replace("—", ", ").replace("–", ", ")
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned


def normalize_words(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def trim_silence(wav: np.ndarray, threshold: float = 0.004, pad_samples: int = 2100) -> np.ndarray:
    """Keep clean ~85ms breath tails & smooth 20ms micro-fades so sentences never slam abruptly."""
    mask = np.abs(wav) > threshold
    if not np.any(mask):
        return wav
    first = max(0, int(np.argmax(mask)) - pad_samples)
    last = min(len(wav), len(wav) - int(np.argmax(mask[::-1])) + pad_samples)
    clipped = wav[first:last].copy()
    fade_in = min(480, len(clipped) // 8)
    fade_out = min(720, len(clipped) // 8)
    if fade_in > 0:
        clipped[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
    if fade_out > 0:
        clipped[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)
    return clipped


def max_internal_silence_sec(wav: np.ndarray, sr: int = SAMPLE_RATE, thresh: float = 0.008) -> float:
    """Detect awkward long mid-scene silences/gasps inside a single scene take."""
    win = int(sr * 0.02)  # 20ms frames
    if len(wav) < win * 5:
        return 0.0
    frames = np.abs(wav[: (len(wav) // win) * win]).reshape(-1, win).mean(axis=1)
    quiet = frames < thresh
    max_run = 0
    cur = 0
    # Ignore leading/trailing 250ms
    margin = 12
    for q in quiet[margin : max(margin, len(quiet) - margin)]:
        if q:
            cur += 1
            if cur > max_run:
                max_run = cur
        else:
            cur = 0
    return max_run * 0.02


def apply_tempo_ffmpeg(wav: np.ndarray, sr: int, speed: float) -> np.ndarray:
    """Pitch-preserving speed adjustment via FFmpeg atempo (keeps Aiden warm & snappy)."""
    if abs(speed - 1.0) < 0.015:
        return wav
    speed = max(0.75, min(1.35, speed))
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.wav")
        out_p = os.path.join(tmp, "out.wav")
        sf.write(in_p, wav, sr, subtype="PCM_16")
        subprocess.run(
            f"ffmpeg -y -loglevel error -i '{in_p}' -filter:a 'atempo={speed:.3f}' -ar {sr} -ac 1 '{out_p}'",
            shell=True,
            check=True,
        )
        out_wav, _out_sr = sf.read(out_p, dtype="float32")
        return np.asarray(out_wav, dtype=np.float32).squeeze()


def resample_linear(wav: np.ndarray, orig_sr: int, target_sr: int) -> np.ndarray:
    if orig_sr == target_sr:
        return wav
    target_len = int(round(len(wav) * target_sr / orig_sr))
    return np.interp(
        np.linspace(0, len(wav) - 1, target_len),
        np.arange(len(wav)),
        wav,
    ).astype(np.float32)


def score_take_with_whisper(
    whisper_model: WhisperModel,
    wav: np.ndarray,
    expected_text: str,
) -> tuple[float, float, float, str]:
    """
    Evaluate a synthesized scene clip with faster-whisper:
    Returns (composite_score, text_similarity, words_per_sec, heard_text).
    """
    dur_sec = max(0.25, len(wav) / SAMPLE_RATE)
    exp_norm = normalize_words(expected_text)
    exp_word_count = max(1, len(exp_norm.split()))
    wps = exp_word_count / dur_sec

    wav_16k = resample_linear(wav, SAMPLE_RATE, 16000)
    segs, _info = whisper_model.transcribe(wav_16k, word_timestamps=False, vad_filter=False)
    heard_raw = " ".join(s.text.strip() for s in segs).strip()
    heard_norm = normalize_words(heard_raw)

    sim = difflib.SequenceMatcher(None, exp_norm, heard_norm).ratio()
    gap_sec = max_internal_silence_sec(wav, SAMPLE_RATE)

    # Penalize abnormal pace (<1.9 wps = sluggish/ASMR, >4.8 wps = rushed) or awkward internal pauses (>0.65s)
    pace_penalty = 0.0
    if wps < 1.9:
        pace_penalty += min(0.35, (1.9 - wps) * 0.25)
    elif wps > 4.8:
        pace_penalty += min(0.35, (wps - 4.8) * 0.2)
    if gap_sec > 0.65:
        pace_penalty += min(0.25, (gap_sec - 0.65) * 0.35)

    composite = sim - pace_penalty
    return composite, sim, wps, heard_raw


def generate_qwen3_scenes(
    episode: dict,
    voice_id: str,
    speed: float,
    base_direction: str,
    whisper_model: WhisperModel,
) -> tuple[list[np.ndarray], list[dict]]:
    from qwen_tts import Qwen3TTSModel

    dtype = (
        torch.bfloat16
        if torch.cuda.is_available() and torch.cuda.is_bf16_supported()
        else torch.float16
    )
    device_map = "cuda:0" if torch.cuda.is_available() else "cpu"
    log(f"Loading Qwen3-TTS-12Hz-1.7B-CustomVoice (speaker={voice_id}, speed={speed}x, {device_map}/{dtype})...")
    model = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
        device_map=device_map,
        dtype=dtype,
    )

    scene_wavs: list[np.ndarray] = []
    qa_report: list[dict] = []
    total = len(episode["scenes"])

    for idx, scene in enumerate(episode["scenes"]):
        raw_text = scene["narration"].strip()
        tts_text = sanitize_for_tts(raw_text)
        tone = scene.get("tone", "punchy")
        custom_dir = (scene.get("voiceDirection") or "").strip()
        preset_dir = TONE_PRESETS.get(tone, TONE_PRESETS["punchy"])
        primary_instruct = custom_dir if custom_dir else f"{base_direction} {preset_dir}".strip()
        fallback_instruct = (
            "Natural, clear, steady American tech narrator speaking smoothly at a crisp "
            "conversational pace with exact pronunciation and no sighs or gasps."
        )

        best_wav = None
        best_meta = None
        max_attempts = 3

        for attempt in range(1, max_attempts + 1):
            instruct = primary_instruct if attempt == 1 else fallback_instruct
            wavs, sr = model.generate_custom_voice(
                text=tts_text,
                language="English",
                speaker=voice_id,
                instruct=instruct,
            )
            wav = np.asarray(wavs[0], dtype=np.float32).squeeze()
            wav = resample_linear(wav, int(sr), SAMPLE_RATE)
            wav = trim_silence(wav)
            wav = apply_tempo_ffmpeg(wav, SAMPLE_RATE, speed)

            comp, sim, wps, heard = score_take_with_whisper(whisper_model, wav, tts_text)
            gap = max_internal_silence_sec(wav, SAMPLE_RATE)

            meta = {
                "sceneId": scene["id"],
                "tone": tone,
                "attempt": attempt,
                "expected": tts_text,
                "heard": heard,
                "similarity": round(sim, 3),
                "wps": round(wps, 2),
                "maxInternalSilenceSec": round(gap, 2),
                "score": round(comp, 3),
            }

            if best_meta is None or comp > best_meta["score"]:
                best_wav = wav
                best_meta = meta

            # Accept immediately if transcription & cadence are clean
            if sim >= 0.80 and 1.95 <= wps <= 4.7 and gap <= 0.65:
                break
            else:
                log(
                    f"    QA reroll [{scene['id']}] attempt {attempt}: sim={sim:.2f}, wps={wps:.2f}, gap={gap:.2f}s | heard='{heard}'"
                )

        assert best_wav is not None and best_meta is not None
        # Gentle per-scene speed nudge if a take still drifted slightly slow/fast
        if best_meta["wps"] < 2.25:
            nudge = min(1.14, 2.35 / max(1.4, best_meta["wps"]))
            best_wav = apply_tempo_ffmpeg(best_wav, SAMPLE_RATE, nudge)
            best_meta["tempoNudge"] = round(nudge, 3)

        scene_wavs.append(best_wav)
        qa_report.append(best_meta)
        log(
            f"  [{idx+1:02d}/{total:02d}] {scene['id']:22s} | tone={tone:9s} | sim={best_meta['similarity']:.2f} | wps={best_meta['wps']:.2f} | tries={best_meta['attempt']}"
        )

    return scene_wavs, qa_report


def generate_kokoro_scenes(episode: dict, voice_id: str, speed: float) -> list[np.ndarray]:
    from kokoro import KPipeline

    lang_code = "b" if voice_id.startswith("b") else "a"
    log(f"Loading Kokoro-82M (lang={lang_code}, voice={voice_id}, speed={speed}x)...")
    pipeline = KPipeline(lang_code=lang_code, repo_id="hexgrad/Kokoro-82M")

    scene_wavs: list[np.ndarray] = []
    for scene in episode["scenes"]:
        text = sanitize_for_tts(scene["narration"].strip())
        chunks = []
        for _gs, _ps, audio in pipeline(text, voice=voice_id, speed=speed, split_pattern=r"\n+"):
            if audio is not None and len(audio) > 0:
                chunks.append(np.asarray(audio, dtype=np.float32))
        if not chunks:
            raise RuntimeError(f"Kokoro returned empty audio for scene '{scene['id']}'")
        scene_wavs.append(trim_silence(np.concatenate(chunks)))
    return scene_wavs


def main() -> None:
    episode_dir = os.path.join(PROJECT_DIR, "public", "episodes", EPISODE_SLUG)
    episode_path = os.path.join(episode_dir, "episode.json")

    with open(episode_path, "r", encoding="utf-8") as f:
        episode = json.load(f)

    voice_cfg = episode.get("voice", {})
    model_name = MODEL_OVERRIDE or voice_cfg.get("model", "qwen3")
    voice_id = VOICE_OVERRIDE or voice_cfg.get("voiceId", "Aiden" if model_name == "qwen3" else "am_michael")
    speed = float(voice_cfg.get("speed", 1.08))
    base_direction = voice_cfg.get(
        "baseDirection",
        "Speak like a sharp, charismatic American tech YouTuber with crisp enunciation and consistent studio volume.",
    )

    cpu_threads = min(8, os.cpu_count() or 4)
    log(f"Loading faster-whisper small.en on cpu/int8 ({cpu_threads} threads) for QA & alignment...")
    whisper_model = WhisperModel(
        "small.en",
        device="cpu",
        compute_type="int8",
        cpu_threads=cpu_threads,
    )

    qa_report: list[dict] = []
    if model_name == "qwen3":
        scene_wavs, qa_report = generate_qwen3_scenes(
            episode, voice_id, speed, base_direction, whisper_model
        )
    else:
        scene_wavs = generate_kokoro_scenes(episode, voice_id, speed)

    segments = []
    scene_timings = []
    cursor_samples = 0

    for idx, (scene, scene_wav) in enumerate(zip(episode["scenes"], scene_wavs)):
        # Tight per-scene RMS loudness matching so every beat sounds recorded in one booth session
        scene_rms = float(np.sqrt(np.mean(scene_wav ** 2))) or 1e-4
        target_rms = 0.145
        gain = min(2.2, max(0.55, target_rms / scene_rms))
        scene_wav = np.clip(scene_wav * gain, -0.94, 0.94)

        # Natural breathing pause between sentences so listeners absorb each beat
        pause_ms = int(scene.get("pauseAfterMs", 280))
        pause_samples = int(round((pause_ms / 1000.0) * SAMPLE_RATE))
        silence = np.zeros(pause_samples, dtype=np.float32)

        start_ms = round((cursor_samples / SAMPLE_RATE) * 1000)
        speech_end_samples = cursor_samples + len(scene_wav)
        end_samples = speech_end_samples + pause_samples
        speech_end_ms = round((speech_end_samples / SAMPLE_RATE) * 1000)
        end_ms = round((end_samples / SAMPLE_RATE) * 1000)

        scene_timings.append(
            {
                "id": scene["id"],
                "startMs": start_ms,
                "speechEndMs": speech_end_ms,
                "endMs": end_ms,
                "durationMs": max(1, end_ms - start_ms),
            }
        )

        segments.append(scene_wav)
        segments.append(silence)
        cursor_samples = end_samples

    full_wav = np.concatenate(segments)
    peak = float(np.max(np.abs(full_wav))) or 1.0
    full_wav = full_wav * (0.90 / peak)

    vo_path = os.path.join(episode_dir, "voiceover.wav")
    sf.write(vo_path, full_wav, SAMPLE_RATE, subtype="PCM_16")

    timing_payload = {
        "slug": EPISODE_SLUG,
        "hasVoiceover": True,
        "voiceoverFile": "voiceover.wav",
        "totalDurationMs": round((len(full_wav) / SAMPLE_RATE) * 1000),
        "scenes": scene_timings,
    }
    with open(os.path.join(episode_dir, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(timing_payload, f, indent=2)

    if qa_report:
        with open(os.path.join(episode_dir, "tts_qa_report.json"), "w", encoding="utf-8") as f:
            json.dump(qa_report, f, indent=2)

    log(f"Saved voiceover.wav ({timing_payload['totalDurationMs']/1000:.2f}s) and timing.json")

    log("Running full word-level alignment pass...")
    wav_16k = resample_linear(full_wav, SAMPLE_RATE, 16000)
    w_segments, _info = whisper_model.transcribe(wav_16k, word_timestamps=True, vad_filter=True)

    words = []
    for seg in w_segments:
        for w in (seg.words or []):
            token = w.word.strip()
            if token:
                words.append(
                    {
                        "word": token,
                        "startMs": max(0, int(round(w.start * 1000))),
                        "endMs": max(1, int(round(w.end * 1000))),
                    }
                )

    with open(os.path.join(episode_dir, "words.json"), "w", encoding="utf-8") as f:
        json.dump({"words": words}, f, indent=2)

    log(f"Saved words.json ({len(words)} timed words)")


if __name__ == "__main__":
    main()
