"""
Surgical Single-Scene TTS Patcher (v5).
Re-generates ONLY 1 specified scene (`SCENE_ID`) on Colab GPU (~1-2 min total,
~0.06 compute units) and splices it seamlessly into the existing `voiceover.mp3`,
rebuilding exact `timing.json` and `words.json` without touching any other scene!

Usage:
  colab new --gpu T4 --high-mem -s ai-vid-patch
  colab exec -s ai-vid-patch --timeout 400 --env EPISODE_SLUG=<slug> --env SCENE_ID=<scene_id> -f scripts/patch_tts_scene.py
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import numpy as np
import soundfile as sf

REPO_URL = os.environ.get("REPO_URL", "https://github.com/viaiex/ai-vid-studio.git")
BRANCH = os.environ.get("BRANCH", "main")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "morphic-ai-storytelling")
SCENE_ID = os.environ.get("SCENE_ID", "").strip()
PROJECT_DIR = "/content/ai-vid-studio"
TTS_VENV = "/content/tts-venv"


def log(msg: str) -> None:
    print(f"[tts-patch] {msg}", flush=True)


def run(cmd: str, cwd: str | None = None, check: bool = True, env: dict | None = None) -> int:
    log(f"$ {cmd}")
    proc = subprocess.Popen(
        cmd, shell=True, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1
    )
    assert proc.stdout is not None
    for line in proc.stdout:
        print(line, end="", flush=True)
    rc = proc.wait()
    if check and rc != 0:
        raise RuntimeError(f"Command failed ({rc}): {cmd}")
    return rc


if not SCENE_ID:
    raise RuntimeError("SCENE_ID environment variable is required")

t0 = time.time()
if not shutil.which("sox") or not shutil.which("ffmpeg"):
    run("apt-get -qq update && DEBIAN_FRONTEND=noninteractive apt-get -qq install -y ffmpeg sox espeak-ng")
if not shutil.which("uv"):
    run("pip install -q uv")
if not os.path.exists(f"{TTS_VENV}/bin/python"):
    run(f"uv venv --python 3.12 {TTS_VENV}")
    run(f"uv pip install --python {TTS_VENV}/bin/python qwen-tts soundfile numpy faster-whisper torch")

if not os.path.exists(PROJECT_DIR):
    run(f"git clone --depth 1 --branch {BRANCH} {REPO_URL} {PROJECT_DIR}")
else:
    run(f"git fetch origin --depth 1 && git reset --hard origin/{BRANCH}", cwd=PROJECT_DIR)

patch_code = r'''
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf, torch

sys.path.insert(0, os.path.join(os.environ["PROJECT_DIR"], "scripts"))
import generate_voice_and_captions as gvc
from faster_whisper import WhisperModel

ep_dir = os.path.join(os.environ["PROJECT_DIR"], "public", "episodes", os.environ["EPISODE_SLUG"])
scene_id = os.environ["SCENE_ID"]

with open(os.path.join(ep_dir, "episode.json"), "r", encoding="utf-8") as f:
    ep = json.load(f)
with open(os.path.join(ep_dir, "timing.json"), "r", encoding="utf-8") as f:
    timing = json.load(f)

vo_mp3 = os.path.join(ep_dir, "voiceover.mp3")
with tempfile.TemporaryDirectory() as tmp:
    decoded_wav = os.path.join(tmp, "orig.wav")
    subprocess.run(f"ffmpeg -y -loglevel error -i '{vo_mp3}' -ar 24000 -ac 1 '{decoded_wav}'", shell=True, check=True)
    orig_wav, _ = sf.read(decoded_wav, dtype="float32")
    orig_wav = np.asarray(orig_wav, dtype=np.float32).squeeze()

target_scene = next(s for s in ep["scenes"] if s["id"] == scene_id)
target_timing = next(t for t in timing["scenes"] if t["id"] == scene_id)

whisper = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=min(8, os.cpu_count() or 4))
mini_ep = {**ep, "scenes": [target_scene]}
vcfg = ep.get("voice", {})
wavs, qa = gvc.generate_qwen3_scenes(
    mini_ep,
    vcfg.get("voiceId", "Aiden"),
    float(vcfg.get("speed", 1.13)),
    vcfg.get("baseDirection", "Speak like a sharp American tech YouTuber."),
    whisper,
)
new_wav = wavs[0]
rms = float(np.sqrt(np.mean(new_wav ** 2))) or 1e-4
new_wav = np.clip(new_wav * min(2.2, max(0.55, 0.145 / rms)), -0.94, 0.94)

pause_ms = int(target_scene.get("pauseAfterMs", 200))
silence = np.zeros(int(round((pause_ms / 1000.0) * 24000)), dtype=np.float32)
replacement = np.concatenate([new_wav, silence])

start_idx = int(round((target_timing["startMs"] / 1000.0) * 24000))
end_idx = int(round((target_timing["endMs"] / 1000.0) * 24000))
old_dur_ms = target_timing["durationMs"]
new_speech_ms = round((len(new_wav) / 24000.0) * 1000)
new_dur_ms = new_speech_ms + pause_ms
delta_ms = new_dur_ms - old_dur_ms

patched = np.concatenate([orig_wav[:start_idx], replacement, orig_wav[end_idx:]])
peak = float(np.max(np.abs(patched))) or 1.0
patched = patched * (0.90 / peak)

vo_wav = os.path.join(ep_dir, "voiceover.wav")
sf.write(vo_wav, patched, 24000, subtype="PCM_16")
subprocess.run(f"ffmpeg -y -loglevel error -i '{vo_wav}' -c:a libmp3lame -b:a 160k -ar 44100 '{vo_mp3}'", shell=True, check=True)

seen_target = False
for t in timing["scenes"]:
    if t["id"] == scene_id:
        t["speechEndMs"] = t["startMs"] + new_speech_ms
        t["endMs"] = t["startMs"] + new_dur_ms
        t["durationMs"] = new_dur_ms
        seen_target = True
    elif seen_target:
        t["startMs"] += delta_ms
        t["speechEndMs"] += delta_ms
        t["endMs"] += delta_ms

timing["totalDurationMs"] = round((len(patched) / 24000.0) * 1000)
with open(os.path.join(ep_dir, "timing.json"), "w", encoding="utf-8") as f:
    json.dump(timing, f, indent=2)

wav_16k = gvc.resample_linear(patched, 24000, 16000)
w_segs, _ = whisper.transcribe(wav_16k, word_timestamps=True, vad_filter=True)
words = []
for seg in w_segs:
    for w in (seg.words or []):
        tok = w.word.strip()
        if tok:
            words.append({"word": tok, "startMs": max(0, int(round(w.start * 1000))), "endMs": max(1, int(round(w.end * 1000)))})
with open(os.path.join(ep_dir, "words.json"), "w", encoding="utf-8") as f:
    json.dump({"words": words}, f, indent=2)

print(f"[tts-patch] Patched {scene_id} cleanly! delta={delta_ms}ms, total={timing['totalDurationMs']/1000:.2f}s, words={len(words)}", flush=True)
'''

patch_py = "/tmp/run_patch.py"
with open(patch_py, "w", encoding="utf-8") as f:
    f.write(patch_code)

sub_env = os.environ.copy()
sub_env["PROJECT_DIR"] = PROJECT_DIR
sub_env["EPISODE_SLUG"] = EPISODE_SLUG
sub_env["SCENE_ID"] = SCENE_ID
run(f"{TTS_VENV}/bin/python {patch_py}", env=sub_env)
log(f"DONE in {time.time() - t0:.1f}s!")
