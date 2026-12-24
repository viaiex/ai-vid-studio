/**
 * Moving Reaction Clip & Meme GIF Library Builder for AI Vid Studio v5.
 * Fetches looping 1.5s–3.5s muted H.264 `.mp4` reaction clips into
 * `public/library/reactions/` and maintains `public/library/reactions/catalog.json`.
 *
 * Usage:
 *   1. Seed starter iconic reaction clips:
 *      node scripts/fetch_reaction.mjs --seed
 *
 *   2. Search YouTube for a reaction clip:
 *      node scripts/fetch_reaction.mjs --search "michael scott no god please no meme" [--limit=5]
 *
 *   3. Add a reaction clip from YouTube OR direct .gif/.mp4/.webm URL:
 *      node scripts/fetch_reaction.mjs <slug> "<url>" [startSec=0] [durSec=2.5] [--tags=shock,panic] [--crop=left|right|center|portrait]
 *
 * Example:
 *   node scripts/fetch_reaction.mjs pikachu_shock "https://media.tenor.com/..." 0 2.0 --tags=shock,obvious
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const root = process.cwd();
const outDir = path.join(root, 'public', 'library', 'reactions');
const catalogPath = path.join(outDir, 'catalog.json');
fs.mkdirSync(outDir, {recursive: true});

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

const STARTER_SEED = [
  {
    slug: 'no_god_please_no',
    name: 'Michael Scott — No God Please No',
    url: 'https://www.youtube.com/watch?v=31g0YE61PLQ',
    startSec: 0.4,
    durSec: 2.5,
    tags: ['panic', 'disaster', 'no', 'the_office'],
  },
  {
    slug: 'walter_white_falling',
    name: 'Walter White Falling Over',
    url: 'https://www.youtube.com/watch?v=IGR2oLrXHrk',
    startSec: 4.5,
    durSec: 3.0,
    tags: ['shock', 'collapse', 'devastated', 'breaking_bad'],
  },
  {
    slug: 'spiderman_pointing',
    name: 'Spider-Man Pointing at Spider-Man',
    url: 'https://www.youtube.com/watch?v=I6CBLOjCQh4',
    startSec: 21.0,
    durSec: 3.0,
    tags: ['copycat', 'wrapper', 'blame', 'spiderman'],
  },
  {
    slug: 'homer_bush',
    name: 'Homer Disappearing Into Bushes',
    url: 'https://www.youtube.com/watch?v=_lPJ9J-6vDw',
    startSec: 0.5,
    durSec: 2.6,
    tags: ['retreat', 'awkward', 'hide', 'simpsons'],
  },
  {
    slug: 'leo_laugh',
    name: 'Leonardo DiCaprio Laughing',
    url: 'https://www.youtube.com/watch?v=HlvmBITSgs4',
    startSec: 16.0,
    durSec: 2.5,
    tags: ['laugh', 'sarcasm', 'mockery', 'rich'],
  },
];

function loadCatalog() {
  if (!fs.existsSync(catalogPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(catalogPath, 'utf-8'));
    return Array.isArray(parsed.reactions) ? parsed.reactions : [];
  } catch {
    return [];
  }
}

function saveCatalog(reactions) {
  reactions.sort((a, b) => a.slug.localeCompare(b.slug));
  fs.writeFileSync(
    catalogPath,
    JSON.stringify({count: reactions.length, updatedAt: new Date().toISOString(), reactions}, null, 2)
  );
}

function parseCropExpr(cropPreset) {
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

async function addReaction({slug, url, name, startSec = 0, durSec = 2.5, tags = ['reaction'], crop = ''}) {
  const safeDur = Math.min(4.0, Math.max(0.8, Number(durSec) || 2.5));
  const safeStart = Math.max(0, Number(startSec) || 0);
  const outMp4 = path.join(outDir, `${slug}.mp4`);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-react-'));

  try {
    const isDirectMedia = /\.(gif|mp4|webm|mov)(\?.*)?$/i.test(url);
    let rawInput = path.join(tmpDir, 'raw_input');
    let actualSeek = safeStart;

    if (isDirectMedia) {
      console.log(`[reaction] Downloading media ${slug} <- ${url}`);
      const res = await fetch(url, {
        headers: {'user-agent': 'Mozilla/5.0 ai-vid-studio/5.0'},
        redirect: 'follow',
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const extMatch = url.match(/\.(gif|mp4|webm|mov)/i);
      rawInput += `.${extMatch ? extMatch[1].toLowerCase() : 'mp4'}`;
      fs.writeFileSync(rawInput, Buffer.from(await res.arrayBuffer()));
    } else {
      rawInput += '.mp4';
      const dur = probeDurationSec(url);
      if (dur !== null && dur > 45) {
        const pad = Math.min(1.5, safeStart);
        const secStart = Math.max(0, safeStart - pad);
        const secEnd = Math.ceil(safeStart + safeDur + 2.5);
        console.log(`[reaction] Fast-section clip ${slug} (${secStart}s..${secEnd}s) <- ${url}`);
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
            `*${secStart}-${secEnd}`,
            '-o',
            rawInput,
            url,
          ],
          {stdio: 'inherit', timeout: 120000}
        );
        actualSeek = pad;
      } else {
        console.log(`[reaction] Downloading ${slug} <- ${url}`);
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
            rawInput,
            url,
          ],
          {stdio: 'inherit', timeout: 120000}
        );
      }
    }

    const cropExpr = parseCropExpr(crop);
    // Keep even pixel dimensions capped at <=960px wide so 4:3, 1:1, and 16:9 GIFs stay sharp & light
    const scaleExpr = "scale=trunc(min(960\\,iw)/2)*2:trunc(ih*min(960\\,iw)/iw/2)*2";
    const vf = cropExpr ? `${cropExpr},${scaleExpr}` : scaleExpr;
    const tmpOutMp4 = path.join(tmpDir, `${slug}.out.mp4`);

    execFileSync(
      ffBin,
      [
        '-y',
        '-ss',
        String(actualSeek),
        '-t',
        String(safeDur),
        '-i',
        rawInput,
        '-an',
        '-r',
        '30',
        '-vf',
        vf,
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
        tmpOutMp4,
      ],
      {stdio: 'pipe', timeout: 60000}
    );

    if (!fs.existsSync(tmpOutMp4) || fs.statSync(tmpOutMp4).size < 2048) {
      throw new Error(`Rendered reaction MP4 is empty or truncated for ${slug}`);
    }
    fs.copyFileSync(tmpOutMp4, outMp4);

    const kb = Math.round(fs.statSync(outMp4).size / 1024);
    console.log(`[+] library/reactions/${slug}.mp4 (${kb} KB, ${safeDur}s)`);

    const catalog = loadCatalog().filter((r) => r.slug !== slug);
    catalog.push({
      slug,
      name: name || slug.replace(/_/g, ' '),
      file: `library/reactions/${slug}.mp4`,
      durationSec: safeDur,
      tags,
      sourceUrl: url,
    });
    saveCatalog(catalog);
  } finally {
    if (fs.existsSync(outMp4) && fs.statSync(outMp4).size === 0) {
      fs.rmSync(outMp4, {force: true});
    }
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
}

// Search helper mode
const searchIdx = rawArgs.indexOf('--search');
if (searchIdx !== -1) {
  const limitArg = rawArgs.find((a) => a.startsWith('--limit='));
  const limit = Number(limitArg ? limitArg.split('=')[1] : 5) || 5;
  const query = rawArgs
    .slice(searchIdx + 1)
    .filter((a) => !a.startsWith('--'))
    .join(' ')
    .trim();
  if (!query) {
    console.error('Usage: node scripts/fetch_reaction.mjs --search "<query>" [--limit=5]');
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
      '%(id)s | %(duration)ss | %(title)s | https://www.youtube.com/watch?v=%(id)s',
      '--no-download',
    ],
    {stdio: 'inherit', timeout: 60000}
  );
  process.exit(0);
}

// Seed starter library
if (rawArgs.includes('--seed')) {
  const force = rawArgs.includes('--force');
  const existing = loadCatalog();
  for (const item of STARTER_SEED) {
    const dest = path.join(outDir, `${item.slug}.mp4`);
    if (!force && fs.existsSync(dest) && existing.some((e) => e.slug === item.slug)) {
      console.log(`[=] Skipping existing library/reactions/${item.slug}.mp4`);
      continue;
    }
    try {
      await addReaction(item);
    } catch (err) {
      console.warn(`[!] Seed failed for ${item.slug}: ${err.message}`);
    }
  }
  console.log(`\nReaction library ready -> public/library/reactions/catalog.json`);
  process.exit(0);
}

// Single reaction add
const flags = Object.fromEntries(
  rawArgs
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const eq = a.indexOf('=');
      return eq === -1 ? [a.slice(2), 'true'] : [a.slice(2, eq), a.slice(eq + 1)];
    })
);
const positional = rawArgs.filter((a) => !a.startsWith('--'));
const [slug, url, startStr = '0', durStr = '2.5'] = positional;

if (!slug || !url) {
  console.error(
    'Usage:\n' +
      '  node scripts/fetch_reaction.mjs --seed [--force]\n' +
      '  node scripts/fetch_reaction.mjs --search "<query>" [--limit=5]\n' +
      '  node scripts/fetch_reaction.mjs <slug> "<url>" [startSec=0] [durSec=2.5] [--tags=a,b] [--crop=left|right|center|portrait]'
  );
  process.exit(1);
}

const tags = flags.tags
  ? flags.tags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : ['reaction'];

await addReaction({
  slug,
  url,
  name: flags.name,
  startSec: Number(startStr),
  durSec: Number(durStr),
  tags,
  crop: flags.crop ?? '',
});
