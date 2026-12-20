"""
End-to-end cloud producer executed on a Google Colab GPU VM via `colab exec`.
Uses an isolated Python 3.12 venv (via `uv`) for Kokoro-82M + faster-whisper so it
is immune to Google Colab's base Python version changes (e.g. Python 3.13+).
"""
import json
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
    print(f"[ai-vid] {msg}", flush=True)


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
log(f"Starting cloud production for episode '{EPISODE_SLUG}'")
run("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader || true", check=False)
run("nproc && free -h", check=False)

# 1. System dependencies + Node 22 + isolated Python 3.12 venv via uv
log("Step 1/5: Ensuring system dependencies, Node 22, and Python 3.12 TTS venv...")
if not shutil.which("espeak-ng") or not shutil.which("ffmpeg"):
    run("apt-get -qq update")
    run(
        "DEBIAN_FRONTEND=noninteractive apt-get -qq install -y "
        "espeak-ng ffmpeg sox libnss3 libdbus-1-3 libatk1.0-0 libx11-xcb1 "
        "libxcomposite1 libxcursor1 libxdamage1 libxi6 libxtst6 libcups2 "
        "libxss1 libxrandr2 libatk-bridge2.0-0 libpangocairo-1.0-0 "
        "libgtk-3-0 libgbm1 fonts-inter fonts-dejavu-core"
    )
    run("DEBIAN_FRONTEND=noninteractive apt-get -qq install -y libasound2t64 || apt-get -qq install -y libasound2", check=False)
else:
    log("System libraries already installed, skipping apt-get.")

need_node = True
if shutil.which("node"):
    ver = subprocess.check_output("node -v", shell=True).decode().strip()
    major = int(ver.lstrip("v").split(".")[0])
    log(f"Found Node.js {ver}")
    if major >= 20:
        need_node = False

if need_node:
    run("curl -fsSL https://deb.nodesource.com/setup_22.x | bash -")
    run("DEBIAN_FRONTEND=noninteractive apt-get -qq install -y nodejs")

if not shutil.which("uv"):
    run("pip install -q uv")

if not os.path.exists(f"{TTS_VENV}/bin/python"):
    run(f"uv venv --python 3.12 {TTS_VENV}")
    run(
        f"uv pip install --python {TTS_VENV}/bin/python "
        "'kokoro>=0.9.4' qwen-tts soundfile numpy faster-whisper torch "
        "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
    )
else:
    log("Python 3.12 TTS venv already provisioned; ensuring qwen-tts & en_core_web_sm are present...")
    run(
        f"{TTS_VENV}/bin/python -c 'import en_core_web_sm, qwen_tts' || "
        f"uv pip install --python {TTS_VENV}/bin/python qwen-tts "
        "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
    )

# 2. Clone or update repository + Remotion deps
log("Step 2/5: Cloning/updating repo and installing Remotion...")
if not os.path.exists(PROJECT_DIR):
    run(f"git clone --branch {BRANCH} {REPO_URL} {PROJECT_DIR}")
else:
    run(f"git fetch origin && git reset --hard origin/{BRANCH}", cwd=PROJECT_DIR)

if not os.path.exists(f"{PROJECT_DIR}/node_modules"):
    run("npm install --no-audit --no-fund", cwd=PROJECT_DIR)
run("npm run gen:audio", cwd=PROJECT_DIR)
run("npx remotion browser ensure", cwd=PROJECT_DIR)

# 3. Generate scene-locked Kokoro-82M voiceover + faster-whisper word timestamps
log("Step 3/5: Generating Kokoro-82M voiceover & Whisper word captions...")
sub_env = os.environ.copy()
sub_env["PROJECT_DIR"] = PROJECT_DIR
sub_env["EPISODE_SLUG"] = EPISODE_SLUG
sub_env["VOICE_OVERRIDE"] = VOICE_OVERRIDE
run(f"{TTS_VENV}/bin/python {PROJECT_DIR}/scripts/generate_voice_and_captions.py", env=sub_env)

# 4. Validate preflight
log("Step 4/5: Validating episode & generated timing/audio...")
run(f"npm run validate -- {EPISODE_SLUG}", cwd=PROJECT_DIR)

# 5. Render final 1080p MP4 via Remotion (high-concurrency + fast x264)
log("Step 5/5: Rendering 1920x1080 H.264 MP4 via Remotion...")
os.makedirs(f"{PROJECT_DIR}/out", exist_ok=True)
output_mp4 = f"{PROJECT_DIR}/out/{EPISODE_SLUG}.mp4"
props_json = json.dumps({"episodeSlug": EPISODE_SLUG})
concurrency = min(12, max(4, os.cpu_count() or 4))

run(
    f"npx remotion render EpisodeVideo {output_mp4} "
    f"--props='{props_json}' --concurrency={concurrency} --codec=h264 --x264-preset=veryfast",
    cwd=PROJECT_DIR,
)

size_mb = os.path.getsize(output_mp4) / (1024 * 1024)
elapsed = time.time() - t0
log(f"SUCCESS! Rendered {output_mp4} ({size_mb:.2f} MB) in {elapsed:.1f}s")
