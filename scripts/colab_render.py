"""
CPU-Only Remotion Renderer for Google Colab (v5 Fallback).
Runs on a cheap CPU-only Colab runtime (~0.07 units/hr — 30x cheaper than GPU!),
using committed/downloaded `voiceover.mp3` + `timing.json` + `words.json` (zero GPU needed).

Usage:
  colab new -s ai-vid-cpu
  colab exec -s ai-vid-cpu --timeout 1200 --env EPISODE_SLUG=<slug> -f scripts/colab_render.py
  colab download -s ai-vid-cpu /content/ai-vid-studio/out/<slug>.mp4 out/<slug>.mp4
  colab stop -s ai-vid-cpu
"""
import json
import os
import shutil
import subprocess
import time

REPO_URL = os.environ.get("REPO_URL", "https://github.com/viaiex/ai-vid-studio.git")
BRANCH = os.environ.get("BRANCH", "main")
EPISODE_SLUG = os.environ.get("EPISODE_SLUG", "cursor-pilot")
PROJECT_DIR = "/content/ai-vid-studio"


def log(msg: str) -> None:
    print(f"[cpu-render] {msg}", flush=True)


def run(cmd: str, cwd: str | None = None, check: bool = True) -> int:
    log(f"$ {cmd}")
    proc = subprocess.Popen(
        cmd,
        shell=True,
        cwd=cwd,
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
log(f"Starting CPU-only Remotion render for '{EPISODE_SLUG}'")
run("nproc && free -h", check=False)

if not shutil.which("ffmpeg"):
    run("apt-get -qq update && DEBIAN_FRONTEND=noninteractive apt-get -qq install -y ffmpeg")

run(
    "apt-get -qq update && DEBIAN_FRONTEND=noninteractive apt-get -qq install -y "
    "libnss3 libdbus-1-3 libatk1.0-0 libx11-xcb1 libxcomposite1 libxcursor1 "
    "libxdamage1 libxi6 libxtst6 libcups2 libxss1 libxrandr2 libatk-bridge2.0-0 "
    "libpangocairo-1.0-0 libgtk-3-0 libgbm1 fonts-inter fonts-dejavu-core fonts-noto-cjk",
    check=False,
)
run("DEBIAN_FRONTEND=noninteractive apt-get -qq install -y libasound2t64 || apt-get -qq install -y libasound2", check=False)

need_node = True
if shutil.which("node"):
    ver = subprocess.check_output("node -v", shell=True).decode().strip()
    if int(ver.lstrip("v").split(".")[0]) >= 20:
        need_node = False
if need_node:
    run("curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && DEBIAN_FRONTEND=noninteractive apt-get -qq install -y nodejs")

if not os.path.exists(PROJECT_DIR):
    run(f"git clone --depth 1 --branch {BRANCH} {REPO_URL} {PROJECT_DIR}")
else:
    run(f"git fetch origin --depth 1 && git reset --hard origin/{BRANCH}", cwd=PROJECT_DIR)

if not os.path.exists(f"{PROJECT_DIR}/node_modules"):
    run("npm install --no-audit --no-fund", cwd=PROJECT_DIR)
run("npx remotion browser ensure", cwd=PROJECT_DIR)

os.makedirs(f"{PROJECT_DIR}/out", exist_ok=True)
out_mp4 = f"{PROJECT_DIR}/out/{EPISODE_SLUG}.mp4"
props_json = json.dumps({"episodeSlug": EPISODE_SLUG})
concurrency = min(12, max(4, os.cpu_count() or 4))

run(
    f"npx remotion render EpisodeVideo {out_mp4} "
    f"--props='{props_json}' --concurrency={concurrency} --codec=h264 --x264-preset=veryfast",
    cwd=PROJECT_DIR,
)

mb = os.path.getsize(out_mp4) / (1024 * 1024)
log(f"DONE! CPU-rendered {out_mp4} ({mb:.2f} MB) in {time.time()-t0:.1f}s")
