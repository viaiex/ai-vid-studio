"""
Generates 10 ~30-second voice audition samples (5 male, 5 female) on a Colab GPU
comparing Kokoro-82M's top voices and Qwen3-TTS 1.7B CustomVoice.
"""
import json
import os
import shutil
import subprocess
import time

SCRIPT_TEXT = (
    "Every software engineer on earth shares one trauma: waiting four full seconds "
    "for a Jira ticket to open. Atlassian turned that misery into a sixty-billion-dollar "
    "monopoly—because once your company's tickets live in Jira, you never leave. "
    "So three ex-Airbnb and Coinbase designers made one absurd promise: every single click "
    "in their app would respond in under fifty milliseconds. No bloated settings menus. "
    "No enterprise sales army. Just a local-first sync engine so fast it made Jira feel "
    "like dial-up—and stole half of Silicon Valley without buying a single ad."
)

OUT_DIR = "/content/voice_audition"
VENV = "/content/audition-venv"


def log(msg: str) -> None:
    print(f"[audition] {msg}", flush=True)


def run(cmd: str, check: bool = True) -> int:
    log(f"$ {cmd}")
    proc = subprocess.Popen(
        cmd,
        shell=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    assert proc.stdout is not None
    for line in proc.stdout:
        print(line, end="", flush=True)
    rc = proc.wait()
    if check and rc != 0:
        raise RuntimeError(f"Command failed ({rc}): {cmd}")
    return rc


t0 = time.time()
os.makedirs(OUT_DIR, exist_ok=True)
run("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader || true", check=False)

if not shutil.which("espeak-ng") or not shutil.which("ffmpeg"):
    run("apt-get -qq update")
    run("DEBIAN_FRONTEND=noninteractive apt-get -qq install -y espeak-ng ffmpeg sox")

if not shutil.which("uv"):
    run("pip install -q uv")

if not os.path.exists(f"{VENV}/bin/python"):
    run(f"uv venv --python 3.12 {VENV}")
    run(
        f"uv pip install --python {VENV}/bin/python "
        "'kokoro>=0.9.4' soundfile numpy torch qwen-tts "
        "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
    )

worker_code = r'''
import json, os, subprocess
import numpy as np
import soundfile as sf
import torch

if not hasattr(torch.jit, "script"):
    def _noop(obj=None, *_a, **_kw):
        return obj if obj is not None else (lambda fn: fn)
    torch.jit.script = _noop

from kokoro import KPipeline

OUT_DIR = "/content/voice_audition"
TEXT = os.environ["AUDITION_TEXT"]

def save_clean(name: str, wav: np.ndarray, sr: int) -> dict:
    wav = np.asarray(wav, dtype=np.float32).squeeze()
    peak = float(np.max(np.abs(wav))) or 1.0
    wav = wav * (0.89 / peak)
    wav_path = os.path.join(OUT_DIR, f"{name}.wav")
    mp3_path = os.path.join(OUT_DIR, f"{name}.mp3")
    sf.write(wav_path, wav, sr, subtype="PCM_16")
    subprocess.run(
        f"ffmpeg -y -loglevel error -i '{wav_path}' -codec:a libmp3lame -b:a 192k '{mp3_path}'",
        shell=True,
        check=True,
    )
    dur = round(len(wav) / sr, 2)
    print(f"  ✓ {name:24s} -> {dur:5.2f}s ({sr}Hz)", flush=True)
    return {"name": name, "durationSec": dur, "sr": sr}

results = []

# --- Part 1: Kokoro-82M (7 flagship voices: 3 male, 4 female) ---
print("\n[worker] Generating Kokoro-82M samples...", flush=True)
pipes = {
    "a": KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M"),
    "b": KPipeline(lang_code="b", repo_id="hexgrad/Kokoro-82M"),
}

kokoro_voices = [
    ("M3_kokoro_fenrir", "a", "am_fenrir", 1.08),
    ("M4_kokoro_puck", "a", "am_puck", 1.08),
    ("M5_kokoro_george_uk", "b", "bm_george", 1.06),
    ("F1_kokoro_heart", "a", "af_heart", 1.08),
    ("F2_kokoro_bella", "a", "af_bella", 1.08),
    ("F3_kokoro_nova", "a", "af_nova", 1.08),
    ("F4_kokoro_emma_uk", "b", "bf_emma", 1.06),
]

for label, lang, vid, spd in kokoro_voices:
    chunks = []
    for _gs, _ps, audio in pipes[lang](TEXT, voice=vid, speed=spd, split_pattern=r"\n+"):
        if audio is not None and len(audio) > 0:
            chunks.append(np.asarray(audio, dtype=np.float32))
    results.append(save_clean(label, np.concatenate(chunks), 24000))

# --- Part 2: Qwen3-TTS 1.7B CustomVoice (3 expressive voices: 2 male, 1 female) ---
print("\n[worker] Loading Qwen3-TTS-12Hz-1.7B-CustomVoice on GPU...", flush=True)
try:
    from qwen_tts import Qwen3TTSModel
    dtype = torch.bfloat16 if torch.cuda.is_available() and torch.cuda.is_bf16_supported() else torch.float16
    model = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
        device_map="cuda:0" if torch.cuda.is_available() else "cpu",
        dtype=dtype,
    )
    qwen_specs = [
        (
            "M1_qwen_ryan",
            "Ryan",
            "Speak with dry, sharp, fast-paced tech YouTuber delivery, subtle ironic wit, crisp enunciation, and engaging conversational energy.",
        ),
        (
            "M2_qwen_aiden",
            "Aiden",
            "Speak like a confident, witty American startup analyst telling a gripping insider story at a brisk, natural pace.",
        ),
        (
            "F5_qwen_vivian",
            "Vivian",
            "Speak in natural fluent English with bright, sharp, fast-paced YouTube tech-reporter delivery and crisp comedic timing.",
        ),
    ]
    for label, spk, instr in qwen_specs:
        wavs, sr = model.generate_custom_voice(
            text=TEXT,
            language="English",
            speaker=spk,
            instruct=instr,
        )
        results.append(save_clean(label, wavs[0], int(sr)))
except Exception as e:
    print(f"[worker] Qwen3-TTS failed ({e}); falling back to 3 extra Kokoro voices so all 10 samples exist!", flush=True)
    fallbacks = [
        ("M1_kokoro_adam_fb", "a", "am_adam", 1.08),
        ("M2_kokoro_echo_fb", "a", "am_echo", 1.08),
        ("F5_kokoro_sarah_fb", "a", "af_sarah", 1.08),
    ]
    for label, lang, vid, spd in fallbacks:
        chunks = []
        for _gs, _ps, audio in pipes[lang](TEXT, voice=vid, speed=spd, split_pattern=r"\n+"):
            if audio is not None and len(audio) > 0:
                chunks.append(np.asarray(audio, dtype=np.float32))
        results.append(save_clean(label, np.concatenate(chunks), 24000))

with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2)
print(f"\n[worker] All {len(results)} voice samples ready!", flush=True)
'''

worker_path = "/content/run_audition_worker.py"
with open(worker_path, "w", encoding="utf-8") as f:
    f.write(worker_code)

env = os.environ.copy()
env["AUDITION_TEXT"] = SCRIPT_TEXT
proc = subprocess.Popen(
    f"{VENV}/bin/python {worker_path}",
    shell=True,
    env=env,
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1,
)
assert proc.stdout is not None
for line in proc.stdout:
    print(line, end="", flush=True)
rc = proc.wait()
if rc != 0:
    raise RuntimeError(f"Audition worker exited with code {rc}")

# Bundle all 10 mp3s + manifest into one tiny zip for fast single download
run(f"cd {OUT_DIR} && zip -q /content/voice_audition.zip *.mp3 manifest.json")
size_mb = os.path.getsize("/content/voice_audition.zip") / (1024 * 1024)
log(f"DONE in {time.time() - t0:.1f}s! Zip size: {size_mb:.2f} MB")
