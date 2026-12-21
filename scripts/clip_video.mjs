/**
 * Real Footage Clipper for AI Vid Studio v5.
 * Uses local `tools/yt-dlp.exe` (or PATH `yt-dlp`) + Remotion's bundled `ffmpeg`
 * to download and trim short 1.5s–5s 720p/1080p muted H.264 B-roll clips from
 * official trailers, product demos, or conference launches into:
 *   public/episodes/<slug>/media/real/clips/<clipName>.mp4
 *
 * Usage:
 *   node scripts/clip_video.mjs <episode-slug> <clip-name> <url> <start-sec> <duration-sec>
 * Example:
 *   node scripts/clip_video.mjs morphic-ai-storytelling dqn_action "https://www.youtube.com/watch?v=n8im0wIU7X8" 12 3.5
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , slug, clipName, url, startArg = '0', durArg = '3.5'] = process.argv;
if (!slug || !clipName || !url) {
  console.error(
    'Usage: node scripts/clip_video.mjs <episode-slug> <clip-name> <url> <start-sec> <duration-sec>'
  );
  process.exit(1);
}

const root = process.cwd();
const ytLocal = path.join(root, 'tools', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const ytBin = fs.existsSync(ytLocal) ? ytLocal : 'yt-dlp';

function findFfmpeg(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findFfmpeg(full);
      if (hit) return hit;
    } else if (entry.name === 'ffmpeg.exe' || entry.name === 'ffmpeg') {
      return full;
    }
  }
  return null;
}

const ffBin = findFfmpeg(path.join(root, 'node_modules', '@remotion')) || 'ffmpeg';
const startSec = Number(startArg);
const durSec = Number(durArg);
const endSec = startSec + durSec;

const outDir = path.join(root, 'public', 'episodes', slug, 'media', 'real', 'clips');
fs.mkdirSync(outDir, {recursive: true});
const finalMp4 = path.join(outDir, `${clipName}.mp4`);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-clip-'));
const rawPath = path.join(tmpDir, 'source.mp4');

try {
  console.log(`[clip] Fetching ${url} [${startSec}s -> ${endSec}s]...`);
  // Download fast 720p/1080p video stream (short section when supported)
  execFileSync(
    ytBin,
    [
      '-f',
      'bv*[height<=720][ext=mp4]/bv*[height<=1080][ext=mp4]/b[height<=720]/best',
      '--no-playlist',
      '-o',
      rawPath,
      url,
    ],
    {stdio: 'inherit', timeout: 120000}
  );

  // Trim exact clean 30fps muted H.264 clip with faststart for instant Remotion decoding
  execFileSync(
    ffBin,
    [
      '-y',
      '-ss',
      String(startSec),
      '-t',
      String(durSec),
      '-i',
      rawPath,
      '-an',
      '-vf',
      'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '22',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      finalMp4,
    ],
    {stdio: 'inherit', timeout: 60000}
  );

  const kb = Math.round(fs.statSync(finalMp4).size / 1024);
  console.log(`[clip] Saved episodes/${slug}/media/real/clips/${clipName}.mp4 (${kb} KB, ${durSec}s)`);
} finally {
  fs.rmSync(tmpDir, {recursive: true, force: true});
}
