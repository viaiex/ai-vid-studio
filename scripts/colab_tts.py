"""
Voice-First GPU-Only Colab Job (v5).
Generates ONLY voiceover.mp3, timing.json, words.json, and tts_qa_report.json
on a Colab T4/L4 GPU — ZERO Node, ZERO npm, ZERO Chrome, ZERO Remotion!

Stops GPU burn ~8x sooner (~3-5 min total instead of 25-35 min), so you download
the tiny audio/timing bundle (~3 MB), stop the GPU immediately, finish word-bound
beat editing locally, and render on FREE parallel CPU runners (GitHub Actions)
or a cheap CPU-only Colab VM!

Usage:
  colab new --gpu T4 --high-mem -s ai-vid-tts
  colab exec -s ai-vid-tts --timeout 600 --env EPISODE_SLUG=<slug> -f scripts/colab_tts.py
  colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/voiceover.mp3 public/episodes/<slug>/voiceover.mp3
  colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/timing.json public/episodes/<slug>/timing.json
  colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/words.json public/episodes/<slug>/words.json
  colab stop -s ai-vid-tts
"""
import os
import shutil
import subprocess
import time

REPO_URL = os.environ.get("REPO_URL", "https://github.com/viaiex/ai-vid-studio.git")
BRANCH = os.environ.get("BRANCH", "main")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "cursor-pilot")
VOICE_OVERRIDE = os.environ.get("VOICE_OVERRIDE", "").strip()
PROJECT_DIR = "/content/ai-vid-studio"
TTS_VENV = "/content/tts-venv"


def log(msg: str) -> None:
    print(f"[tts-job] {msg}", flush=True)


def run(cmd: str, cwd: str | None = None, check: bool = True, env: dict | None = None) -> int:
    log(f"$ {cmd}")
    proc = subprocess.Popen(
        cmd,
        shell=True,
        cwd=cwd,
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
    if check and rc != 0:
        raise RuntimeError(f"Command failed ({rc}): {cmd}")
    return rc


t0 = time.time()
log(f"Starting GPU-only Voice-First TTS job for '{EPISODE_SLUG}'")
run("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader || true", check=False)

# Minimal system deps (only ffmpeg + espeak-ng + sox — no X11/GTK/Chrome/Node!)
if not shutil.which("sox") or not shutil.which("ffmpeg"):
    run("apt-get -qq update && DEBIAN_FRONTEND=noninteractive apt-get -qq install -y ffmpeg sox espeak-ng")

if not shutil.which("uv"):
    run("pip install -q uv")

if not os.path.exists(f"{TTS_VENV}/bin/python"):
    run(f"uv venv --python 3.12 {TTS_VENV}")
    run(
        f"uv pip install --python {TTS_VENV}/bin/python "
        "qwen-tts soundfile numpy faster-whisper torch"
    )
else:
    log("Reusing warm TTS venv.")

if not os.path.exists(PROJECT_DIR):
    run(f"git clone --depth 1 --branch {BRANCH} {REPO_URL} {PROJECT_DIR}")
else:
    run(f"git fetch origin --depth 1 && git reset --hard origin/{BRANCH}", cwd=PROJECT_DIR)

sub_env = os.environ.copy()
sub_env["PROJECT_DIR"] = PROJECT_DIR
sub_env["EPISODE_SLUG"] = EPISODE_SLUG
sub_env["VOICE_OVERRIDE"] = VOICE_OVERRIDE
sub_env["TTS_CACHE_DIR"] = "/content/tts_cache"
run(f"{TTS_VENV}/bin/python {PROJECT_DIR}/scripts/generate_voice_and_captions.py", env=sub_env)

elapsed = time.time() - t0
log(f"DONE! Voice + word timestamps ready in {elapsed:.1f}s -> public/episodes/{EPISODE_SLUG}/")
