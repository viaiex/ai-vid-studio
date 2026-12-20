"""
Runs inside a pinned Python 3.12 venv on Google Colab.
Generates scene-locked voiceover (0ms drift) using either:
  - Qwen3-TTS 1.7B CustomVoice (default: Aiden, with per-scene tone/voiceDirection!)
  - Kokoro-82M (fast lightweight fallback)
Then runs faster-whisper (cpu/int8) for exact word-level timestamps.
"""
import json
import os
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

# Director booth presets mapped straight into Qwen3-TTS `instruct` per scene
TONE_PRESETS: dict[str, str] = {
    "hook": (
        "High-energy, punchy YouTube cold-open hook! Speak briskly with dramatic build, "
        "sharp emphasis on key contrasts, and an intrigued mischievous grin."
    ),
    "punchy": (
        "Energetic, crisp, fast-paced tech YouTuber delivery like a sharp insider. "
        "Dynamic vocal variety, tight rhythm, zero monotony."
    ),
    "deadpan": (
        "Dry, deadpan comedic delivery. Calm, straight-faced understatement with crisp timing "
        "so the absurdity of the fact lands as the punchline."
    ),
    "sarcastic": (
        "Amused, slightly sarcastic insider mocking corporate bureaucracy with a subtle smirk, "
        "conversational and quick."
    ),
    "hype": (
        "Excited, incredulous disbelief! Punchy enthusiastic stress on huge numbers and "
        "breakout milestones, brisk energetic tempo."
    ),
    "twist": (
        "Sudden dramatic pivot—lean in with suspenseful intrigue, sharp contrast on the turn, "
        "then crisp quick acceleration."
    ),
    "takeaway": (
        "Confident, authoritative, razor-sharp mentor energy—clear, memorable, deliberate "
        "emphasis with a satisfying mic-drop finish."
    ),
    "neutral": (
        "Natural, fluent, conversational American narrator at an engaging brisk pace."
    ),
}


def log(msg: str) -> None:
    print(f"[tts] {msg}", flush=True)


def trim_silence(wav: np.ndarray, threshold: float = 0.0035, pad_samples: int = 2200) -> np.ndarray:
    """Keep generous ~90ms breath tails & smooth 20ms micro-fades so sentences never slam abruptly."""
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


def generate_qwen3_scenes(episode: dict, voice_id: str, speed: float, base_direction: str) -> list[np.ndarray]:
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
    total = len(episode["scenes"])
    for idx, scene in enumerate(episode["scenes"]):
        text = scene["narration"].strip()
        tone = scene.get("tone", "punchy")
        custom_dir = (scene.get("voiceDirection") or "").strip()
        preset_dir = TONE_PRESETS.get(tone, TONE_PRESETS["punchy"])
        instruct = custom_dir if custom_dir else f"{base_direction} {preset_dir}".strip()

        log(f"  [{idx+1:02d}/{total:02d}] {scene['id']:18s} | tone={tone:9s}")
        wavs, sr = model.generate_custom_voice(
            text=text,
            language="English",
            speaker=voice_id,
            instruct=instruct,
        )
        wav = np.asarray(wavs[0], dtype=np.float32).squeeze()
        wav = resample_linear(wav, int(sr), SAMPLE_RATE)
        wav = trim_silence(wav)
        wav = apply_tempo_ffmpeg(wav, SAMPLE_RATE, speed)
        scene_wavs.append(wav)
    return scene_wavs


def generate_kokoro_scenes(episode: dict, voice_id: str, speed: float) -> list[np.ndarray]:
    from kokoro import KPipeline

    lang_code = "b" if voice_id.startswith("b") else "a"
    log(f"Loading Kokoro-82M (lang={lang_code}, voice={voice_id}, speed={speed}x)...")
    pipeline = KPipeline(lang_code=lang_code, repo_id="hexgrad/Kokoro-82M")

    scene_wavs: list[np.ndarray] = []
    for scene in episode["scenes"]:
        text = scene["narration"].strip()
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
        "Speak like a sharp, charismatic American tech YouTuber with punchy dynamic energy.",
    )

    if model_name == "qwen3":
        scene_wavs = generate_qwen3_scenes(episode, voice_id, speed, base_direction)
    else:
        scene_wavs = generate_kokoro_scenes(episode, voice_id, speed)

    segments = []
    scene_timings = []
    cursor_samples = 0

    for idx, (scene, scene_wav) in enumerate(zip(episode["scenes"], scene_wavs)):
        # Normalize each scene slightly so tone shifts never jump wildly in volume
        scene_rms = float(np.sqrt(np.mean(scene_wav ** 2))) or 1e-4
        target_rms = 0.14
        gain = min(2.2, max(0.55, target_rms / scene_rms))
        scene_wav = np.clip(scene_wav * gain, -0.96, 0.96)

        # Natural breathing pause between sentences so listeners absorb each beat
        pause_ms = int(scene.get("pauseAfterMs", 320))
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
        log(f"  Timed [{idx+1:02d}/{len(episode['scenes']):02d}] {scene['id']:18s} -> {end_ms - start_ms} ms")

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

    log(f"Saved voiceover.wav ({timing_payload['totalDurationMs']/1000:.2f}s) and timing.json")

    cpu_threads = min(8, os.cpu_count() or 4)
    log(f"Running faster-whisper small.en on cpu/int8 ({cpu_threads} threads)...")
    wav_16k = resample_linear(full_wav, SAMPLE_RATE, 16000)
    whisper_model = WhisperModel(
        "small.en",
        device="cpu",
        compute_type="int8",
        cpu_threads=cpu_threads,
    )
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
