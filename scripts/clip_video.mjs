/**
 * Real Footage & Founder Interview Clipper for AI Vid Studio v5.
 * Uses local `tools/yt-dlp.exe` (with `--js-runtimes node`) + Remotion's bundled `ffmpeg`
 * to grab trimmed 1.5s–5s 720p/30fps muted H.264 B-roll clips OR crisp founder portrait
 * frames from official product demos, trailers, and founder podcast interviews.
 *
 * Modes:
 *   1. Search YouTube (find founder interviews / demos fast):
 *      node scripts/clip_video.mjs --search "Jaynti Kanani podcast interview" [--limit=5]
 *
 *   2. Extract 1+ video clips and/or founder stills from a URL:
 *      node scripts/clip_video.mjs <slug> <url> <spec1> [spec2 ...]
 *
 * Spec formats:
 *   - Clip:  <name>:<startSec>:<durSec>[:crop]   or clip:<name>:<startSec>:<durSec>[:crop]
 *            -> saves public/episodes/<slug>/media/real/clips/<name>.mp4
 *   - Frame: frame:<name>:<startSec>[:crop]
 *            -> saves public/episodes/<slug>/media/real/<name>.jpg
 *
 * Optional `crop` presets (handy for 2-person podcast split-screens):
 *   left | right | center | portrait | <w:h:x:y>
 *
 * Example:
 *   node scripts/clip_video.mjs morphic-ai-storytelling "https://www.youtube.com/watch?v=4aAtmhuPK5A" frame:jd_kanani_portrait:120:right jd_kanani_interview:118:3.0:right
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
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
const ffDir = path.dirname(ffBin);
const FORMAT_SELECTOR =
  'bv*[height<=720][protocol*=m3u8]/bv*[height<=720][ext=mp4]/b[height<=720]/bv*[height<=1080]/best';

// Search helper mode
const searchFlagIdx = rawArgs.indexOf('--search');
if (searchFlagIdx !== -1) {
  const limitArg = rawArgs.find((a) => a.startsWith('--limit='));
  const limit = Number(limitArg ? limitArg.split('=')[1] : 5) || 5;
  const query = rawArgs
    .slice(searchFlagIdx + 1)
    .filter((a) => !a.startsWith('--'))
    .join(' ')
    .trim();
  if (!query) {
    console.error('Usage: node scripts/clip_video.mjs --search "<query>" [--limit=5]');
    process.exit(1);
  }
  execFileSync(
    ytBin,
    [
      '--js-runtimes',
      'node',
      '--ffmpeg-location',
      ffDir,
      `ytsearch${limit}:${query}`,
      '--print',
      '%(id)s | %(duration)ss | %(channel)s | %(title)s | https://www.youtube.com/watch?v=%(id)s',
      '--no-download',
    ],
    {stdio: 'inherit', timeout: 60000}
  );
  process.exit(0);
}

const positional = rawArgs.filter((a) => !a.startsWith('--'));
const [slug, url, ...rawSpecs] = positional;
if (!slug || !url || rawSpecs.length === 0) {
  console.error(
    'Usage:\n' +
      '  node scripts/clip_video.mjs --search "<query>" [--limit=5]\n' +
      '  node scripts/clip_video.mjs <episode-slug> <url> <name:startSec:durSec[:crop] | frame:name:startSec[:crop]> [...]'
  );
  process.exit(1);
}

function parseSpec(spec) {
  const parts = spec.split(':');
  if (parts[0] === 'frame' || parts[0] === 'still') {
    const [, name, startStr = '0', crop = ''] = parts;
    return {kind: 'frame', name, startSec: Number(startStr), durSec: 0, crop};
  }
  if (parts[0] === 'clip') {
    const [, name, startStr = '0', durStr = '3.5', crop = ''] = parts;
    return {kind: 'clip', name, startSec: Number(startStr), durSec: Number(durStr), crop};
  }
  const [name, startStr = '0', durStr = '3.5', crop = ''] = parts;
  return {kind: 'clip', name, startSec: Number(startStr), durSec: Number(durStr), crop};
}

function buildCropExpr(cropPreset) {
  if (!cropPreset) return null;
  if (cropPreset === 'left') return 'crop=iw/2:ih:0:0';
  if (cropPreset === 'right') return 'crop=iw/2:ih:iw/2:0';
  if (cropPreset === 'center') return 'crop=ih*4/3:ih:(iw-ih*4/3)/2:0';
  if (cropPreset === 'portrait') return 'crop=ih*0.85:ih:(iw-ih*0.85)/2:0';
  if (/^\d+,\d+,\d+,\d+$/.test(cropPreset)) {
    return `crop=${cropPreset.replace(/,/g, ':')}`;
  }
  return null;
}

const specs = rawSpecs.map(parseSpec);
const clipsDir = path.join(root, 'public', 'episodes', slug, 'media', 'real', 'clips');
const stillsDir = path.join(root, 'public', 'episodes', slug, 'media', 'real');
fs.mkdirSync(clipsDir, {recursive: true});
fs.mkdirSync(stillsDir, {recursive: true});

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-clip-'));

function probeDurationSec(sourceUrl) {
  try {
    const out = execFileSync(
      ytBin,
      [
        '--js-runtimes',
        'node',
        '--ffmpeg-location',
        ffDir,
        '--no-playlist',
        '--print',
        '%(duration)s',
        '--no-download',
        sourceUrl,
      ],
      {encoding: 'utf-8', timeout: 30000}
    ).trim();
    const n = Number(out.split(/\r?\n/).pop());
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function downloadFull(sourceUrl, destFile) {
  execFileSync(
    ytBin,
    [
      '--js-runtimes',
      'node',
      '--ffmpeg-location',
      ffDir,
      '-f',
      FORMAT_SELECTOR,
      '--no-playlist',
      '-o',
      destFile,
      sourceUrl,
    ],
    {stdio: 'inherit', timeout: 120000}
  );
}

function downloadSection(sourceUrl, startSec, endSec, destFile) {
  execFileSync(
    ytBin,
    [
      '--js-runtimes',
      'node',
      '--ffmpeg-location',
      ffDir,
      '-f',
      FORMAT_SELECTOR,
      '--no-playlist',
      '--download-sections',
      `*${startSec}-${endSec}`,
      '-o',
      destFile,
      sourceUrl,
    ],
    {stdio: 'inherit', timeout: 120000}
  );
}

function extractItem(inputFile, seekSec, item) {
  const cropExpr = buildCropExpr(item.crop);
  if (item.kind === 'frame') {
    const outJpg = path.join(stillsDir, `${item.name}.jpg`);
    const args = ['-y', '-ss', String(seekSec), '-i', inputFile, '-frames:v', '1'];
    if (cropExpr) {
      args.push('-vf', `${cropExpr},scale=1200:-2`);
    }
    args.push('-q:v', '2', outJpg);
    execFileSync(ffBin, args, {stdio: 'pipe', timeout: 60000});
    const kb = Math.round(fs.statSync(outJpg).size / 1024);
    console.log(`[frame] Saved episodes/${slug}/media/real/${item.name}.jpg (${kb} KB @ ${item.startSec}s)`);
    return;
  }

  const outMp4 = path.join(clipsDir, `${item.name}.mp4`);
  const args = ['-y', '-ss', String(seekSec), '-t', String(item.durSec), '-i', inputFile, '-an', '-r', '30'];
  if (cropExpr) {
    args.push('-vf', `${cropExpr},scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720`);
  } else {
    args.push('-s', '1280x720');
  }
  args.push(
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
    outMp4
  );
  execFileSync(ffBin, args, {stdio: 'pipe', timeout: 60000});
  const kb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`[clip] Saved episodes/${slug}/media/real/clips/${item.name}.mp4 (${kb} KB, ${item.durSec}s)`);
}

try {
  const durationSec = probeDurationSec(url);
  const useSectionMode = durationSec !== null && durationSec > 180;

  if (useSectionMode) {
    console.log(
      `[clip] Long source (${durationSec}s) — using fast range downloads for ${specs.length} item(s)`
    );
    for (let i = 0; i < specs.length; i++) {
      const item = specs[i];
      const padBefore = Math.min(2, item.startSec);
      const secStart = Math.max(0, item.startSec - padBefore);
      const secEnd = Math.ceil(item.startSec + (item.durSec || 1) + 3);
      const secFile = path.join(tmpDir, `sec_${i}.mp4`);
      downloadSection(url, secStart, secEnd, secFile);
      extractItem(secFile, padBefore, item);
    }
  } else {
    console.log(`[clip] Downloading source once: ${url}`);
    const rawPath = path.join(tmpDir, 'source.mp4');
    downloadFull(url, rawPath);
    for (const item of specs) {
      extractItem(rawPath, item.startSec, item);
    }
  }
} finally {
  fs.rmSync(tmpDir, {recursive: true, force: true});
}
