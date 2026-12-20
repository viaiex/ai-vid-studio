"""
Runs inside a pinned Python 3.12 venv on Google Colab.
Generates scene-locked Kokoro-82M voiceover (0ms drift) + faster-whisper word captions.
"""
import json
import os
import sys
import numpy as np
import soundfile as sf
import torch

# Compatibility shim for PyTorch >=2.10 where torch.jit.script was removed,
# which spacy's entry-point discovery still touches via spacy-curated-transformers.
if not hasattr(torch.jit, "script"):
    def _jit_script_noop(obj=None, *_args, **_kwargs):
        return obj if obj is not None else (lambda fn: fn)
    torch.jit.script = _jit_script_noop  # type: ignore[attr-defined]

from faster_whisper import WhisperModel
from kokoro import KPipeline

PROJECT_DIR = os.environ.get("PROJECT_DIR", "/content/ai-vid-studio")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "cursor-pilot")
VOICE_OVERRIDE = os.environ.get("VOICE_OVERRIDE", "").strip()
SAMPLE_RATE = 24000


def log(msg: str) -> None:
    print(f"[tts] {msg}", flush=True)


def trim_silence(wav: np.ndarray, threshold: float = 0.004, pad_samples: int = 1200) -> np.ndarray:
    mask = np.abs(wav) > threshold
    if not np.any(mask):
        return wav
    first = max(0, int(np.argmax(mask)) - pad_samples)
    last = min(len(wav), len(wav) - int(np.argmax(mask[::-1])) + pad_samples)
    return wav[first:last]


def main() -> None:
    episode_dir = os.path.join(PROJECT_DIR, "public", "episodes", EPISODE_SLUG)
    episode_path = os.path.join(episode_dir, "episode.json")

    with open(episode_path, "r", encoding="utf-8") as f:
        episode = json.load(f)

    voice_cfg = episode.get("voice", {})
    voice_id = VOICE_OVERRIDE or voice_cfg.get("voiceId", "am_michael")
    speed = float(voice_cfg.get("speed", 1.08))
    lang_code = "b" if voice_id.startswith("b") else "a"

    log(f"Loading Kokoro-82M (lang={lang_code}, voice={voice_id}, speed={speed})...")
    pipeline = KPipeline(lang_code=lang_code, repo_id="hexgrad/Kokoro-82M")

    segments = []
    scene_timings = []
    cursor_samples = 0

    for idx, scene in enumerate(episode["scenes"]):
        text = scene["narration"].strip()
        pause_ms = int(scene.get("pauseAfterMs", 180))

        chunks = []
        for _gs, _ps, audio in pipeline(text, voice=voice_id, speed=speed, split_pattern=r"\n+"):
            if audio is not None and len(audio) > 0:
                chunks.append(np.asarray(audio, dtype=np.float32))

        if not chunks:
            raise RuntimeError(f"Kokoro returned empty audio for scene '{scene['id']}'")

        scene_wav = trim_silence(np.concatenate(chunks))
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
        log(f"  [{idx+1:02d}/{len(episode['scenes']):02d}] {scene['id']:16s} -> {end_ms - start_ms} ms")

    full_wav = np.concatenate(segments)
    peak = float(np.max(np.abs(full_wav))) or 1.0
    full_wav = full_wav * (0.89 / peak)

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

    # Use int8 on multi-core CPU for faster-whisper so it is 100% immune to
    # Colab CUDA 12 vs CUDA 13 libcublas mismatches (takes ~4s on 12-core VM).
    cpu_threads = min(8, os.cpu_count() or 4)
    log(f"Running faster-whisper small.en on cpu/int8 ({cpu_threads} threads)...")
    # Pass 16kHz float32 numpy array directly to bypass PyAV decode_audio version quirks
    target_len = int(round(len(full_wav) * 16000 / SAMPLE_RATE))
    wav_16k = np.interp(
        np.linspace(0, len(full_wav) - 1, target_len),
        np.arange(len(full_wav)),
        full_wav,
    ).astype(np.float32)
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
