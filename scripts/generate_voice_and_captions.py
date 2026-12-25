"""
Voice-First Fast GPU TTS & Word Alignment Engine (v5).
Runs inside Python 3.12 venv on Google Colab GPU (or local GPU).

Key v5 speed & quality upgrades:
  - native float16 on T4 (SM < 8.0) instead of slow emulated bfloat16; bfloat16 on L4/A100
  - faster-whisper runs on GPU (CUDA float16) when available (~10x faster)
  - Number-aware QA normalization (eliminates false rerolls on "$300,000" vs "three hundred thousand")
  - Internal dead-silence compressor (shortens >0.30s mid-sentence gaps to ~0.21s cleanly)
  - Two-sided WPM normalizer (locks every scene inside ~173-190 WPM so adjacent scenes NEVER jump)
  - Optional `scene.ttsText` phonetic override while keeping clean `scene.narration` for QA/display
  - Hash-keyed per-scene WAV cache (`TTS_CACHE_DIR`) so editing 2 lines re-generates only 2 lines
  - Exports compact 160kbps `voiceover.mp3` (~2.5 MB) for zero-GPU GitHub Actions / CPU renders
"""
import difflib
import hashlib
import json
import os
import re
import subprocess
import tempfile
import numpy as np
import soundfile as sf
import torch

if not hasattr(torch.jit, "script"):
    def _jit_script_noop(obj=None, *_args, **_kwargs):
        return obj if obj is not None else (lambda fn: fn)
    torch.jit.script = _jit_script_noop  # type: ignore[attr-defined]

from faster_whisper import WhisperModel

PROJECT_DIR = os.environ.get("PROJECT_DIR", "/content/ai-vid-studio")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "cursor-pilot")
VOICE_OVERRIDE = os.environ.get("VOICE_OVERRIDE", "").strip()
MODEL_OVERRIDE = os.environ.get("VOICE_MODEL_OVERRIDE", "").strip().lower()
TTS_CACHE_DIR = os.environ.get("TTS_CACHE_DIR", "/content/tts_cache")
SAMPLE_RATE = 24000

# Cohesive single-booth presets tuned for brisk ~185 WPM Fireship energy without shouting/gasps
TONE_PRESETS: dict[str, str] = {
    "hook": (
        "Crisp, sharp, brisk American tech narrator opening a viral video. "
        "Punchy steady cadence, intrigued energy, clean studio volume, no shouting."
    ),
    "punchy": (
        "Brisk, energetic American tech YouTuber delivery. "
        "Consistent studio volume, tight natural rhythm, zero monotony."
    ),
    "deadpan": (
        "Dry, wry, understated conversational delivery at brisk normal speaking speed. "
        "Deadpan timing without sighing, gasping, or slowing down."
    ),
    "sarcastic": (
        "Amused, sharp insider tone with a subtle smirk, "
        "brisk conversational pace and consistent studio volume."
    ),
    "hype": (
        "Impressed, lively tech analyst emphasizing big numbers and twists "
        "with crisp brisk energy, staying controlled without yelling."
    ),
    "twist": (
        "Focused, intriguing pivot with clear emphasis on the turn, "
        "brisk crisp pace and steady studio volume, no gasps or whispers."
    ),
    "takeaway": (
        "Clear, confident, razor-sharp delivery with memorable emphasis "
        "and a clean mic-drop finish."
    ),
    "neutral": (
        "Natural, fluent, brisk conversational American tech narrator."
    ),
}

NUM_WORDS = {
    "zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
    "eleven": "11", "twelve": "12", "thirteen": "13", "fourteen": "14", "fifteen": "15",
    "sixteen": "16", "seventeen": "17", "eighteen": "18", "nineteen": "19",
    "twenty": "20", "thirty": "30", "forty": "40", "fifty": "50", "sixty": "60",
    "seventy": "70", "eighty": "80", "ninety": "90",
    "hundred": "", "thousand": "", "million": "", "billion": "",
    "dollars": "", "dollar": "", "percent": "", "point": "",
}


def log(msg: str) -> None:
    print(f"[tts] {msg}", flush=True)


def sanitize_for_tts(text: str) -> str:
    cleaned = text.strip()
    cleaned = re.sub(
        r"\b([A-Za-z])(?:-([A-Za-z])){1,5}\b",
        lambda m: " ".join(m.group(0).split("-")),
        cleaned,
    )
    cleaned = cleaned.replace("—", ", ").replace("–", ", ")
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned


def normalize_for_qa(text: str) -> str:
    """Normalize digits & spelled numbers so '$300,000' matches 'three hundred thousand dollars'."""
    t = text.lower()
    t = t.replace("%", " ").replace("$", " ").replace(",", "")
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    tokens = []
    for tok in t.split():
        if tok.isdigit():
            # Strip raw digits/number words from comparison noise when matched semantically
            tokens.append("NUM")
        elif tok in NUM_WORDS:
            if NUM_WORDS[tok] != "":
                tokens.append("NUM")
        else:
            tokens.append(tok)
    # Collapse consecutive NUM tokens ("three hundred thousand" -> "NUM", "300000" -> "NUM")
    collapsed = []
    for tok in tokens:
        if tok == "NUM" and collapsed and collapsed[-1] == "NUM":
            continue
        collapsed.append(tok)
    return " ".join(collapsed)


def trim_silence(wav: np.ndarray, threshold: float = 0.0045, pad_samples: int = 1600) -> np.ndarray:
    """Tight ~65ms breath tails + 15ms micro-fades for snappy Fireship pacing."""
    mask = np.abs(wav) > threshold
    if not np.any(mask):
        return wav
    first = max(0, int(np.argmax(mask)) - pad_samples)
    last = min(len(wav), len(wav) - int(np.argmax(mask[::-1])) + pad_samples)
    clipped = wav[first:last].copy()
    fade_in = min(360, len(clipped) // 8)
    fade_out = min(480, len(clipped) // 8)
    if fade_in > 0:
        clipped[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
    if fade_out > 0:
        clipped[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)
    return clipped


def tighten_internal_silences(
    wav: np.ndarray,
    sr: int = SAMPLE_RATE,
    thresh: float = 0.009,
    max_gap_sec: float = 0.30,
    keep_gap_sec: float = 0.20,
) -> np.ndarray:
    """Shorten awkward mid-sentence dead pauses (>0.30s) down to a crisp natural ~0.20s breath."""
    win = int(sr * 0.01)  # 10ms RMS windows
    if len(wav) < win * 35:
        return wav
    n_win = len(wav) // win
    env = np.sqrt(np.mean(wav[: n_win * win].reshape(n_win, win) ** 2, axis=1))
    quiet = env < thresh

    max_w = int(round(max_gap_sec / 0.01))
    keep_half = int(round((keep_gap_sec * sr) / 2))
    fade_len = min(int(sr * 0.015), max(1, keep_half // 2))

    chunks: list[np.ndarray] = []
    pos_sample = 0
    i = 0
    while i < n_win:
        if quiet[i]:
            j = i
            while j < n_win and quiet[j]:
                j += 1
            run = j - i
            # Only compress INTERNAL pauses (not leading/trailing edge)
            if i > 2 and j < n_win - 2 and run > max_w:
                s_idx = i * win
                e_idx = j * win
                chunks.append(wav[pos_sample : s_idx + keep_half])
                tail = wav[e_idx - keep_half : e_idx]
                if fade_len > 0 and len(chunks[-1]) >= fade_len and len(tail) >= fade_len:
                    alpha = np.linspace(1.0, 0.0, fade_len, dtype=np.float32)
                    chunks[-1] = chunks[-1].copy()
                    tail = tail.copy()
                    chunks[-1][-fade_len:] = chunks[-1][-fade_len:] * alpha + tail[:fade_len] * (1.0 - alpha)
                    chunks.append(tail[fade_len:])
                else:
                    chunks.append(tail)
                pos_sample = e_idx
            i = j
        else:
            i += 1
    chunks.append(wav[pos_sample:])
    return np.concatenate(chunks) if len(chunks) > 1 else wav


def max_internal_silence_sec(wav: np.ndarray, sr: int = SAMPLE_RATE, thresh: float = 0.008) -> float:
    win = int(sr * 0.02)
    if len(wav) < win * 5:
        return 0.0
    frames = np.abs(wav[: (len(wav) // win) * win]).reshape(-1, win).mean(axis=1)
    quiet = frames < thresh
    max_run = 0
    cur = 0
    margin = 10
    for q in quiet[margin : max(margin, len(quiet) - margin)]:
        if q:
            cur += 1
            if cur > max_run:
                max_run = cur
        else:
            cur = 0
    return max_run * 0.02


def apply_tempo_ffmpeg(wav: np.ndarray, sr: int, speed: float) -> np.ndarray:
    if abs(speed - 1.0) < 0.015:
        return wav
    speed = max(0.75, min(1.40, speed))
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
    dur_sec = max(0.25, len(wav) / SAMPLE_RATE)
    exp_word_count = max(1, len(re.findall(r"[A-Za-z0-9']+", expected_text)))
    wps = exp_word_count / dur_sec

    wav_16k = resample_linear(wav, SAMPLE_RATE, 16000)
    segs, _info = whisper_model.transcribe(wav_16k, word_timestamps=False, vad_filter=False)
    heard_raw = " ".join(s.text.strip() for s in segs).strip()

    sim = difflib.SequenceMatcher(
        None, normalize_for_qa(expected_text), normalize_for_qa(heard_raw)
    ).ratio()
    gap_sec = max_internal_silence_sec(wav, SAMPLE_RATE)

    pace_penalty = 0.0
    if wps < 2.1:
        pace_penalty += min(0.35, (2.1 - wps) * 0.25)
    elif wps > 5.0:
        pace_penalty += min(0.35, (wps - 5.0) * 0.2)
    if gap_sec > 0.72:
        pace_penalty += min(0.25, (gap_sec - 0.72) * 0.35)

    return sim - pace_penalty, sim, wps, heard_raw


def choose_optimal_torch_dtype() -> tuple[str, torch.dtype]:
    if not torch.cuda.is_available():
        return "cpu", torch.float32
    major, minor = torch.cuda.get_device_capability(0)
    # T4 is Turing SM 7.5 — native FP16 is dramatically faster than emulated BF16!
    if major >= 8 and torch.cuda.is_bf16_supported():
        return "cuda:0", torch.bfloat16
    return "cuda:0", torch.float16


def generate_qwen3_scenes(
    episode: dict,
    voice_id: str,
    speed: float,
    base_direction: str,
    whisper_model: WhisperModel,
) -> tuple[list[np.ndarray], list[dict]]:
    from qwen_tts import Qwen3TTSModel

    os.makedirs(TTS_CACHE_DIR, exist_ok=True)
    device_map, dtype = choose_optimal_torch_dtype()
    log(
        f"Loading Qwen3-TTS-12Hz-1.7B-CustomVoice (speaker={voice_id}, speed={speed}x, {device_map}/{dtype})..."
    )
    model = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
        device_map=device_map,
        dtype=dtype,
    )

    scene_wavs: list[np.ndarray] = []
    qa_report: list[dict] = []
    total = len(episode["scenes"])
    cache_hits = 0

    for idx, scene in enumerate(episode["scenes"]):
        raw_text = scene["narration"].strip()
        tts_source = (scene.get("ttsText") or raw_text).strip()
        qa_text = sanitize_for_tts(raw_text)
        tts_text = sanitize_for_tts(tts_source)
        tone = scene.get("tone", "punchy")
        custom_dir = (scene.get("voiceDirection") or "").strip()
        preset_dir = TONE_PRESETS.get(tone, TONE_PRESETS["punchy"])
        primary_instruct = custom_dir if custom_dir else f"{base_direction} {preset_dir}".strip()
        fallback_instruct = (
            "Natural, clear, brisk American tech narrator speaking smoothly at a crisp "
            "pace with exact pronunciation and no sighs or gasps."
        )

        cache_key = hashlib.sha256(
            f"qwen3-v51|{voice_id}|{speed:.3f}|{primary_instruct}|{tts_text}".encode("utf-8")
        ).hexdigest()[:16]
        cache_wav = os.path.join(TTS_CACHE_DIR, f"{cache_key}.wav")
        cache_meta = os.path.join(TTS_CACHE_DIR, f"{cache_key}.json")

        if os.path.exists(cache_wav) and os.path.exists(cache_meta):
            cached_audio, _ = sf.read(cache_wav, dtype="float32")
            with open(cache_meta, "r", encoding="utf-8") as mf:
                meta = json.load(mf)
            meta["sceneId"] = scene["id"]
            meta["cached"] = True
            scene_wavs.append(np.asarray(cached_audio, dtype=np.float32).squeeze())
            qa_report.append(meta)
            cache_hits += 1
            log(f"  [{idx+1:02d}/{total:02d}] {scene['id']:22s} | CACHE HIT ({cache_key})")
            continue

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
            wav = tighten_internal_silences(wav, SAMPLE_RATE, max_gap_sec=0.30, keep_gap_sec=0.20)
            wav = apply_tempo_ffmpeg(wav, SAMPLE_RATE, speed)

            # When ttsText uses phonetic respelling, compare against qa_text (tolerant) OR tts_text
            comp_raw, sim_raw, wps_raw, heard = score_take_with_whisper(whisper_model, wav, qa_text)
            comp_tts, sim_tts, _wps_tts, _ = (
                (comp_raw, sim_raw, wps_raw, heard)
                if tts_text == qa_text
                else score_take_with_whisper(whisper_model, wav, tts_text)
            )
            sim = max(sim_raw, sim_tts)
            comp = max(comp_raw, comp_tts)
            exp_words = max(1, len(re.findall(r"[A-Za-z0-9']+", qa_text)))
            wps = exp_words / max(0.25, len(wav) / SAMPLE_RATE)
            gap = max_internal_silence_sec(wav, SAMPLE_RATE)

            meta = {
                "sceneId": scene["id"],
                "tone": tone,
                "attempt": attempt,
                "cached": False,
                "expected": qa_text,
                "ttsText": tts_text if tts_text != qa_text else None,
                "heard": heard,
                "similarity": round(sim, 3),
                "wps": round(wps, 2),
                "maxInternalSilenceSec": round(gap, 2),
                "score": round(comp, 3),
            }

            if best_meta is None or comp > best_meta["score"]:
                best_wav = wav
                best_meta = meta

            if sim >= 0.86 and 2.3 <= wps <= 4.3 and gap <= 0.46:
                break
            else:
                log(
                    f"    QA reroll [{scene['id']}] try {attempt}: sim={sim:.2f}, wps={wps:.2f}, gap={gap:.2f}s | heard='{heard}'"
                )

        assert best_wav is not None and best_meta is not None
        # Two-sided cadence normalizer: keep EVERY scene inside a tight ~173-190 WPM band (2.88-3.16 wps)
        if best_meta["wps"] < 2.86:
            nudge = min(1.25, 2.98 / max(1.6, best_meta["wps"]))
            best_wav = apply_tempo_ffmpeg(best_wav, SAMPLE_RATE, nudge)
            best_meta["tempoNudge"] = round(nudge, 3)
            best_meta["finalWps"] = round(best_meta["wps"] * nudge, 2)
        elif best_meta["wps"] > 3.18:
            nudge = max(0.89, 3.04 / best_meta["wps"])
            best_wav = apply_tempo_ffmpeg(best_wav, SAMPLE_RATE, nudge)
            best_meta["tempoNudge"] = round(nudge, 3)
            best_meta["finalWps"] = round(best_meta["wps"] * nudge, 2)
        else:
            best_meta["finalWps"] = best_meta["wps"]

        # One final silence-tighten pass in case a slow scene stayed slightly airy
        best_wav = tighten_internal_silences(best_wav, SAMPLE_RATE, max_gap_sec=0.32, keep_gap_sec=0.20)
        best_meta["maxInternalSilenceSec"] = round(max_internal_silence_sec(best_wav, SAMPLE_RATE), 2)

        sf.write(cache_wav, best_wav, SAMPLE_RATE, subtype="PCM_16")
        with open(cache_meta, "w", encoding="utf-8") as mf:
            json.dump(best_meta, mf, indent=2)

        scene_wavs.append(best_wav)
        qa_report.append(best_meta)
        log(
            f"  [{idx+1:02d}/{total:02d}] {scene['id']:22s} | tone={tone:9s} | sim={best_meta['similarity']:.2f} | wps={best_meta['wps']:.2f}->{best_meta['finalWps']:.2f} | gap={best_meta['maxInternalSilenceSec']:.2f}s | tries={best_meta['attempt']}"
        )

    log(f"TTS complete ({cache_hits}/{total} cache hits).")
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
    speed = float(voice_cfg.get("speed", 1.13))
    base_direction = voice_cfg.get(
        "baseDirection",
        "Speak like a sharp, charismatic American tech YouTuber with brisk Fireship energy, crisp enunciation, and steady studio volume.",
    )

    cpu_threads = min(8, os.cpu_count() or 4)
    whisper_model = None
    if torch.cuda.is_available():
        try:
            log("Attempting faster-whisper small.en on CUDA (float16)...")
            cand = WhisperModel("small.en", device="cuda", compute_type="float16")
            # Quick smoke test so missing libcublas.so.12 falls back cleanly before TTS starts
            list(cand.transcribe(np.zeros(8000, dtype=np.float32), vad_filter=False)[0])
            whisper_model = cand
            log("Using faster-whisper on CUDA.")
        except Exception as exc:
            log(f"CUDA faster-whisper unavailable ({exc}); falling back to fast cpu/int8 ({cpu_threads} threads).")
    if whisper_model is None:
        log(f"Loading faster-whisper small.en on cpu/int8 ({cpu_threads} threads)...")
        whisper_model = WhisperModel(
            "small.en", device="cpu", compute_type="int8", cpu_threads=cpu_threads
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
        scene_rms = float(np.sqrt(np.mean(scene_wav ** 2))) or 1e-4
        target_rms = 0.145
        gain = min(2.2, max(0.55, target_rms / scene_rms))
        scene_wav = np.clip(scene_wav * gain, -0.94, 0.94)

        # Snappy varied Fireship breath pauses (default 180ms, not sluggish 340ms metronome)
        pause_ms = int(scene.get("pauseAfterMs", 180))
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

    vo_wav = os.path.join(episode_dir, "voiceover.wav")
    vo_mp3 = os.path.join(episode_dir, "voiceover.mp3")
    sf.write(vo_wav, full_wav, SAMPLE_RATE, subtype="PCM_16")

    # Export clean 160kbps MP3 (~2-3 MB) so GitHub Actions / CPU renderers don't need 15 MB WAVs
    subprocess.run(
        f"ffmpeg -y -loglevel error -i '{vo_wav}' -c:a libmp3lame -b:a 160k -ar 44100 '{vo_mp3}'",
        shell=True,
        check=True,
    )

    timing_payload = {
        "slug": EPISODE_SLUG,
        "hasVoiceover": True,
        "voiceoverFile": "voiceover.mp3",
        "totalDurationMs": round((len(full_wav) / SAMPLE_RATE) * 1000),
        "scenes": scene_timings,
    }
    with open(os.path.join(episode_dir, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(timing_payload, f, indent=2)

    if qa_report:
        with open(os.path.join(episode_dir, "tts_qa_report.json"), "w", encoding="utf-8") as f:
            json.dump(qa_report, f, indent=2)

    log(f"Saved voiceover.mp3 ({os.path.getsize(vo_mp3)/1024:.0f} KB, {timing_payload['totalDurationMs']/1000:.2f}s) & timing.json")

    log("Running full GPU word-level alignment pass...")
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

    total_min = max(0.01, timing_payload["totalDurationMs"] / 60000.0)
    log(f"Saved words.json ({len(words)} timed words -> {len(words)/total_min:.0f} WPM)")


if __name__ == "__main__":
    main()
