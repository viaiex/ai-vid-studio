/**
 * Real Footage Clipper for AI Vid Studio v5.
 * Uses local `tools/yt-dlp.exe` (with `--js-runtimes node`) + Remotion's bundled `ffmpeg`
 * to download a source video ONCE and trim 1 or more crisp 1.5s–5s 720p/30fps muted
 * H.264 B-roll clips into `public/episodes/<slug>/media/real/clips/<name>.mp4`.
 *
 * Usage (single or multi-clip from same URL):
 *   node scripts/clip_video.mjs <slug> <url> <name:start:dur> [name2:start2:dur2 ...]
 * Example:
 *   node scripts/clip_video.mjs morphic-ai-storytelling "https://www.youtube.com/watch?v=rWCsRwSeUI0" demo1:6:3.5 demo2:16:3.5
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , slug, url, ...specs] = process.argv;
if (!slug || !url || specs.length === 0) {
  console.error(
    'Usage: node scripts/clip_video.mjs <episode-slug> <url> <name:startSec:durSec> [...]'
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
const outDir = path.join(root, 'public', 'episodes', slug, 'media', 'real', 'clips');
fs.mkdirSync(outDir, {recursive: true});

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-clip-'));
const rawPath = path.join(tmpDir, 'source.mp4');

try {
  console.log(`[clip] Downloading source once: ${url}`);
  execFileSync(
    ytBin,
    [
      '--js-runtimes',
      'node',
      '-f',
      'bv*[height<=720][protocol*=m3u8]/bv*[height<=720][ext=mp4]/b[height<=720]/bv*[height<=1080]/best',
      '--no-playlist',
      '-o',
      rawPath,
      url,
    ],
    {stdio: 'inherit', timeout: 120000}
  );

  for (const spec of specs) {
    const [clipName, startStr = '0', durStr = '3.5'] = spec.split(':');
    const finalMp4 = path.join(outDir, `${clipName}.mp4`);
    execFileSync(
      ffBin,
      [
        '-y',
        '-ss',
        String(Number(startStr)),
        '-t',
        String(Number(durStr)),
        '-i',
        rawPath,
        '-an',
        '-r',
        '30',
        '-s',
        '1280x720',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        finalMp4,
      ],
      {stdio: 'pipe', timeout: 60000}
    );
    const kb = Math.round(fs.statSync(finalMp4).size / 1024);
    console.log(`[clip] Saved episodes/${slug}/media/real/clips/${clipName}.mp4 (${kb} KB, ${durStr}s)`);
  }
} finally {
  fs.rmSync(tmpDir, {recursive: true, force: true});
}
