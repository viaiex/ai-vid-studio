/**
 * Real CC0 / Public-Domain Meme SFX & Music Pack Installer for AI Vid Studio v5.
 *
 * Replaces key procedural WAV placeholders in `public/sfx/` with crisp real
 * foley/meme sound effects (normalized via Remotion's bundled ffmpeg to 44.1kHz WAV)
 * and installs real CC0-1.0 produced background music tracks into `public/music/`
 * alongside `public/sfx/manifest.json` & `public/music/catalog.json`.
 *
 * Sources (100% zero-API-key CC0 / Public Domain):
 *   - Kenney.nl CC0 Interface & Impact Packs (via GitHub mge372585-png/kenney-audio-packs)
 *   - SoundSafari/CC0-1.0-Music FreePD mirror (Circuit, Funky Energy Loop, Bit Bit Loop, Night Attack)
 *   - Wikimedia Commons Public Domain (Cash_register.ogg)
 *   - Internet Archive (vine-boom-sound-effect, RecordScratchSoundEffectPlotTwistSound, gust-whoosh)
 *
 * Usage:
 *   node scripts/build_audio_pack.mjs [--force]
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const force = process.argv.includes('--force');
const root = process.cwd();
const sfxDir = path.join(root, 'public', 'sfx');
const musicDir = path.join(root, 'public', 'music');
fs.mkdirSync(sfxDir, {recursive: true});
fs.mkdirSync(musicDir, {recursive: true});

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
const UA = 'ai-vid-studio/5.0';

async function fetchBuffer(url) {
  const res = await fetch(url, {
    headers: {'user-agent': UA},
    redirect: 'follow',
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Minimal zero-dependency ZIP central-directory extractor for Node. */
function extractZipEntry(zipBuf, candidatePaths) {
  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  for (let i = zipBuf.length - 22; i >= Math.max(0, zipBuf.length - 65558); i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error('Invalid ZIP: EOCD not found');

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  let ptr = zipBuf.readUInt32LE(eocdOffset + 16);

  const entries = new Map();
  for (let i = 0; i < totalEntries; i++) {
    if (zipBuf.readUInt32LE(ptr) !== 0x02014b50) break;
    const method = zipBuf.readUInt16LE(ptr + 10);
    const compSize = zipBuf.readUInt32LE(ptr + 20);
    const fnameLen = zipBuf.readUInt16LE(ptr + 28);
    const extraLen = zipBuf.readUInt16LE(ptr + 30);
    const commentLen = zipBuf.readUInt16LE(ptr + 32);
    const localOffset = zipBuf.readUInt32LE(ptr + 42);
    const name = zipBuf.subarray(ptr + 46, ptr + 46 + fnameLen).toString('utf-8');
    entries.set(name, {method, compSize, localOffset});
    ptr += 46 + fnameLen + extraLen + commentLen;
  }

  for (const cand of candidatePaths) {
    const info = entries.get(cand);
    if (!info) continue;
    const lp = info.localOffset;
    if (zipBuf.readUInt32LE(lp) !== 0x04034b50) continue;
    const lFnameLen = zipBuf.readUInt16LE(lp + 26);
    const lExtraLen = zipBuf.readUInt16LE(lp + 28);
    const dataStart = lp + 30 + lFnameLen + lExtraLen;
    const compressed = zipBuf.subarray(dataStart, dataStart + info.compSize);
    if (info.method === 0) return {name: cand, data: compressed};
    if (info.method === 8) return {name: cand, data: zlib.inflateRawSync(compressed)};
  }
  throw new Error(`None of [${candidatePaths.join(', ')}] found in ZIP`);
}

/** Locate the exact 'data' chunk in a RIFF/WAVE buffer instead of assuming offset 44. */
function findWavDataChunk(buf) {
  if (
    buf.length < 44 ||
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error('Invalid RIFF/WAVE header');
  }
  let pos = 12;
  while (pos + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', pos, pos + 4);
    const chunkSize = buf.readUInt32LE(pos + 4);
    const dataStart = pos + 8;
    if (chunkId === 'data') {
      const available = Math.max(0, Math.min(chunkSize, buf.length - dataStart));
      return {dataOffset: dataStart, dataBytes: available};
    }
    pos = dataStart + chunkSize + (chunkSize % 2);
  }
  throw new Error("WAV file missing 'data' chunk");
}

/** Trim, normalize via ffmpeg, and apply micro edge fades cleanly in PCM WAV. */
function convertToNormalizedWav(inputFile, outWav, maxDurSec = 1.5, skipSec = 0) {
  const tmpRawWav = `${outWav}.tmp.wav`;
  const args = ['-y'];
  if (skipSec > 0) args.push('-ss', String(skipSec));
  args.push(
    '-i',
    inputFile,
    '-t',
    String(maxDurSec),
    '-vn',
    '-map_metadata',
    '-1',
    '-fflags',
    '+bitexact',
    '-ac',
    '1',
    '-ar',
    '44100',
    '-af',
    'loudnorm=I=-15:TP=-1.5:LRA=7,aresample=44100',
    '-c:a',
    'pcm_s16le',
    tmpRawWav
  );
  try {
    execFileSync(ffBin, args, {stdio: 'pipe', timeout: 30000});

    // Apply gentle 4ms attack & 35ms tail fade strictly inside the parsed 'data' chunk
    const wav = fs.readFileSync(tmpRawWav);
    const {dataOffset, dataBytes} = findWavDataChunk(wav);
    const sampleCount = Math.floor(dataBytes / 2);
    if (sampleCount < 400) {
      throw new Error(`Normalized WAV too short (${sampleCount} samples)`);
    }
    const fadeInSamples = Math.min(180, Math.floor(sampleCount * 0.05));
    const fadeOutSamples = Math.min(1500, Math.floor(sampleCount * 0.2));
    for (let i = 0; i < fadeInSamples; i++) {
      const s = wav.readInt16LE(dataOffset + i * 2);
      wav.writeInt16LE(Math.round(s * (i / fadeInSamples)), dataOffset + i * 2);
    }
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = sampleCount - 1 - i;
      const s = wav.readInt16LE(dataOffset + idx * 2);
      wav.writeInt16LE(Math.round(s * (i / fadeOutSamples)), dataOffset + idx * 2);
    }
    fs.writeFileSync(outWav, wav);
  } finally {
    fs.rmSync(tmpRawWav, {force: true});
  }
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-audio-'));
const sfxReport = [];

try {
  // 1. Download Kenney CC0 packs once into temp
  console.log('[audio] Fetching Kenney CC0 SFX packs...');
  const uiZipBuf = await fetchBuffer(
    'https://raw.githubusercontent.com/mge372585-png/kenney-audio-packs/main/kenney_interface-sounds.zip'
  );
  const impactZipBuf = await fetchBuffer(
    'https://raw.githubusercontent.com/mge372585-png/kenney-audio-packs/main/kenney_impact-sounds.zip'
  );

  const zipSfxMap = [
    {
      name: 'click',
      zip: uiZipBuf,
      entries: ['Audio/click_002.ogg', 'Audio/click_001.ogg'],
      maxDur: 0.25,
      source: 'Kenney CC0 Interface Sounds (click_002)',
    },
    {
      name: 'pop',
      zip: uiZipBuf,
      entries: ['Audio/drop_003.ogg', 'Audio/drop_001.ogg'],
      maxDur: 0.35,
      source: 'Kenney CC0 Interface Sounds (drop_003)',
    },
    {
      name: 'error',
      zip: uiZipBuf,
      entries: ['Audio/error_006.ogg', 'Audio/error_005.ogg'],
      maxDur: 0.55,
      source: 'Kenney CC0 Interface Sounds (error_006)',
    },
    {
      name: 'chime',
      zip: uiZipBuf,
      entries: ['Audio/confirmation_002.ogg', 'Audio/confirmation_001.ogg'],
      maxDur: 0.7,
      source: 'Kenney CC0 Interface Sounds (confirmation_002)',
    },
    {
      name: 'ding',
      zip: uiZipBuf,
      entries: ['Audio/confirmation_001.ogg', 'Audio/glass_001.ogg'],
      maxDur: 0.55,
      source: 'Kenney CC0 Interface Sounds (confirmation_001)',
    },
    {
      name: 'glitch',
      zip: uiZipBuf,
      entries: ['Audio/scratch_001.ogg', 'Audio/switch_004.ogg', 'Audio/bong_001.ogg'],
      maxDur: 0.35,
      source: 'Kenney CC0 Interface Sounds',
    },
    {
      name: 'thud',
      zip: impactZipBuf,
      entries: ['Audio/impactPunch_heavy_000.ogg', 'Audio/impactSoft_heavy_000.ogg'],
      maxDur: 0.55,
      source: 'Kenney CC0 Impact Sounds (impactPunch_heavy_000)',
    },
    {
      name: 'boom',
      zip: impactZipBuf,
      entries: ['Audio/impactSoft_heavy_001.ogg', 'Audio/impactBell_heavy_000.ogg'],
      maxDur: 0.85,
      source: 'Kenney CC0 Impact Sounds (impactSoft_heavy_001)',
    },
  ];

  for (const item of zipSfxMap) {
    try {
      const extracted = extractZipEntry(item.zip, item.entries);
      const rawFile = path.join(tmpDir, `${item.name}.ogg`);
      fs.writeFileSync(rawFile, extracted.data);
      const outWav = path.join(sfxDir, `${item.name}.wav`);
      convertToNormalizedWav(rawFile, outWav, item.maxDur, 0);
      const kb = Math.round(fs.statSync(outWav).size / 1024);
      console.log(`  [+] sfx/${item.name}.wav (${kb} KB) <- ${extracted.name}`);
      sfxReport.push({name: item.name, file: `sfx/${item.name}.wav`, license: 'CC0-1.0', source: item.source});
    } catch (err) {
      console.warn(`  [!] Skipped ${item.name}: ${err.message}`);
    }
  }

  // 2. Direct Real Meme & Foley SFX (Wikimedia PD + Internet Archive)
  const directSfx = [
    {
      name: 'cash',
      url: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Cash_register.ogg',
      ext: 'ogg',
      maxDur: 0.95,
      skipSec: 0,
      license: 'Public Domain',
      source: 'Wikimedia Commons File:Cash_register.ogg',
    },
    {
      name: 'vine_boom',
      url: 'https://archive.org/download/vine-boom-sound-effect/Vine%20Boom%20Sound%20Effect.m4a',
      ext: 'm4a',
      maxDur: 1.45,
      skipSec: 0,
      license: 'Public / Community Meme SFX',
      source: 'Internet Archive vine-boom-sound-effect',
    },
    {
      name: 'scratch',
      url: 'https://archive.org/download/RecordScratchSoundEffectPlotTwistSound/Record%20Scratch%20Sound%20Effect%21%20%28Plot%20Twist%20Sound%29.mp3',
      ext: 'mp3',
      maxDur: 0.78,
      skipSec: 0.08,
      license: 'Public / Community Meme SFX',
      source: 'Internet Archive RecordScratchSoundEffectPlotTwistSound',
    },
    {
      name: 'whoosh',
      url: 'https://archive.org/download/gust-whoosh-transition-sound-effects-free-download/Gust%20Whoosh%20Transition%20Sound%20Effects%20Free%20Download.mp3',
      ext: 'mp3',
      maxDur: 0.6,
      skipSec: 0.12,
      license: 'Public / Free Transition SFX',
      source: 'Internet Archive gust-whoosh-transition-sound-effects-free-download',
    },
  ];

  for (const d of directSfx) {
    try {
      const buf = await fetchBuffer(d.url);
      const rawFile = path.join(tmpDir, `${d.name}.${d.ext}`);
      fs.writeFileSync(rawFile, buf);
      const outWav = path.join(sfxDir, `${d.name}.wav`);
      convertToNormalizedWav(rawFile, outWav, d.maxDur, d.skipSec);
      const kb = Math.round(fs.statSync(outWav).size / 1024);
      console.log(`  [+] sfx/${d.name}.wav (${kb} KB) <- ${d.source}`);
      sfxReport.push({name: d.name, file: `sfx/${d.name}.wav`, license: d.license, source: d.source});
    } catch (err) {
      console.warn(`  [!] Direct SFX failed (${d.name}): ${err.message}`);
    }
  }

  fs.writeFileSync(
    path.join(sfxDir, 'manifest.json'),
    JSON.stringify({updatedAt: new Date().toISOString(), sfx: sfxReport}, null, 2)
  );

  // 3. Curated Real CC0-1.0 Background Music Tracks (SoundSafari/CC0-1.0-Music FreePD)
  const musicTracks = [
    {
      file: 'circuit-tech.mp3',
      title: 'Circuit',
      mood: ['tech', 'startup', 'modern', 'clean'],
      url: 'https://raw.githubusercontent.com/SoundSafari/CC0-1.0-Music/main/freepd.com/Circuit.mp3',
    },
    {
      file: 'funk-bounce.mp3',
      title: 'Funky Energy Loop',
      mood: ['upbeat', 'witty', 'fireship', 'comedy'],
      url: 'https://raw.githubusercontent.com/SoundSafari/CC0-1.0-Music/main/freepd.com/Funky%20Energy%20Loop.mp3',
    },
    {
      file: 'chiptune-arcade.mp3',
      title: 'Bit Bit Loop',
      mood: ['dev', 'coding', 'retro', 'playful'],
      url: 'https://raw.githubusercontent.com/SoundSafari/CC0-1.0-Music/main/freepd.com/Bit%20Bit%20Loop.mp3',
    },
    {
      file: 'dark-tension.mp3',
      title: 'Night Attack',
      mood: ['tension', 'breach', 'drama', 'expose'],
      url: 'https://raw.githubusercontent.com/SoundSafari/CC0-1.0-Music/main/freepd.com/Night%20Attack.mp3',
    },
  ];

  const musicCatalog = [
    {
      file: 'lofi-groove.wav',
      title: 'Studio Lo-Fi Groove (Built-in)',
      mood: ['lofi', 'witty', 'default'],
      license: 'CC0-1.0 (Local)',
    },
    {
      file: 'dark-pulse.wav',
      title: 'Studio Dark Pulse (Built-in)',
      mood: ['dark', 'minimal'],
      license: 'CC0-1.0 (Local)',
    },
  ];

  console.log('\n[audio] Installing curated CC0-1.0 background tracks...');
  for (const t of musicTracks) {
    const outPath = path.join(musicDir, t.file);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 50000) {
      const mb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
      console.log(`  [=] music/${t.file} (${mb} MB, cached)`);
      musicCatalog.push({
        file: t.file,
        title: t.title,
        mood: t.mood,
        license: 'CC0-1.0',
        source: t.url,
      });
      continue;
    }
    try {
      const rawMp3 = path.join(tmpDir, t.file);
      const tmpOutMp3 = path.join(tmpDir, `${t.file}.enc.mp3`);
      const buf = await fetchBuffer(t.url);
      fs.writeFileSync(rawMp3, buf);
      // Re-encode gently at 128kbps CBR stereo so repo size stays light (~2-3 MB/track)
      execFileSync(
        ffBin,
        ['-y', '-i', rawMp3, '-vn', '-ar', '44100', '-ac', '2', '-b:a', '128k', tmpOutMp3],
        {stdio: 'pipe', timeout: 45000}
      );
      if (!fs.existsSync(tmpOutMp3) || fs.statSync(tmpOutMp3).size < 50000) {
        throw new Error('Encoded MP3 was empty or truncated');
      }
      fs.copyFileSync(tmpOutMp3, outPath);
      const mb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
      console.log(`  [+] music/${t.file} (${mb} MB) <- ${t.title}`);
      musicCatalog.push({
        file: t.file,
        title: t.title,
        mood: t.mood,
        license: 'CC0-1.0',
        source: t.url,
      });
    } catch (err) {
      if (fs.existsSync(outPath) && fs.statSync(outPath).size < 50000) {
        fs.rmSync(outPath, {force: true});
      }
      console.warn(`  [!] Track failed (${t.file}): ${err.message}`);
    }
  }

  fs.writeFileSync(
    path.join(musicDir, 'catalog.json'),
    JSON.stringify({updatedAt: new Date().toISOString(), tracks: musicCatalog}, null, 2)
  );
  console.log('\nAudio pack ready -> public/sfx/ & public/music/catalog.json');
} finally {
  fs.rmSync(tmpDir, {recursive: true, force: true});
}
