import fs from 'node:fs';
import path from 'node:path';
import {
  EpisodeSchema,
  TimingFileSchema,
  WordsFileSchema,
  estimateTimingFromEpisode,
} from '../src/schema/episode';

const slug = process.argv[2] ?? 'cursor-pilot';
const rootDir = process.cwd();
const episodeDir = path.join(rootDir, 'public', 'episodes', slug);
const episodePath = path.join(episodeDir, 'episode.json');

if (!fs.existsSync(episodePath)) {
  console.error(`ERROR: Episode file not found at ${episodePath}`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(episodePath, 'utf-8'));
const parsed = EpisodeSchema.safeParse(raw);

if (!parsed.success) {
  console.error(`ERROR: Invalid episode.json for "${slug}":`);
  for (const issue of parsed.error.issues) {
    console.error(`  - [${issue.path.join('.')}] ${issue.message}`);
  }
  process.exit(1);
}

const episode = parsed.data;

if (episode.slug !== slug) {
  console.error(
    `ERROR: Folder slug "${slug}" does not match episode.json slug "${episode.slug}".`
  );
  process.exit(1);
}

const seenIds = new Set<string>();
const errors: string[] = [];
const usedSfx = new Set<string>();

function checkPublicAsset(relPath: string, context: string) {
  if (relPath.startsWith('http://') || relPath.startsWith('https://')) return;
  const full = path.join(rootDir, 'public', relPath.replace(/^\/+/, ''));
  if (!fs.existsSync(full)) {
    errors.push(`${context} references missing asset: public/${relPath}`);
  }
}

for (const scene of episode.scenes) {
  if (seenIds.has(scene.id)) {
    errors.push(`Duplicate scene id "${scene.id}"`);
  }
  seenIds.add(scene.id);

  if (scene.sfx !== 'none') usedSfx.add(scene.sfx);

  const v = scene.visual;
  if (v.type === 'media_cut' || v.type === 'full_bleed') {
    checkPublicAsset(v.src, `Scene "${scene.id}"`);
  } else if (v.type === 'raw_versus') {
    checkPublicAsset(v.left.image, `Scene "${scene.id}" (left)`);
    checkPublicAsset(v.right.image, `Scene "${scene.id}" (right)`);
  } else if (v.type === 'crt_composite') {
    checkPublicAsset(v.frameImage, `Scene "${scene.id}" (frameImage)`);
  } else if (v.type === 'punch_title' && v.heroImage) {
    checkPublicAsset(v.heroImage, `Scene "${scene.id}" (heroImage)`);
  }

  for (const overlay of scene.overlays) {
    if (overlay.sfx !== 'none') usedSfx.add(overlay.sfx);
    if (overlay.type === 'sticker' || overlay.type === 'pip_card') {
      checkPublicAsset(overlay.src, `Scene "${scene.id}" ${overlay.type}`);
    }
  }
}

if (episode.music.volume > 0) {
  checkPublicAsset(`music/${episode.music.track}`, 'Episode music');
}

for (const sfx of usedSfx) {
  checkPublicAsset(`sfx/${sfx}.wav`, `SFX "${sfx}"`);
}

const timingPath = path.join(episodeDir, 'timing.json');
let totalSeconds = 0;
let timingSource = 'estimated';

if (fs.existsSync(timingPath)) {
  const timingParsed = TimingFileSchema.safeParse(
    JSON.parse(fs.readFileSync(timingPath, 'utf-8'))
  );
  if (!timingParsed.success) {
    errors.push(`Invalid timing.json: ${timingParsed.error.message}`);
  } else {
    totalSeconds = timingParsed.data.totalDurationMs / 1000;
    timingSource = timingParsed.data.hasVoiceover ? 'colab-voiceover' : 'estimated-file';
    if (timingParsed.data.hasVoiceover && timingParsed.data.voiceoverFile) {
      const voPath = path.join(episodeDir, timingParsed.data.voiceoverFile);
      if (!fs.existsSync(voPath)) {
        errors.push(`timing.json says hasVoiceover=true but ${voPath} is missing`);
      }
    }
  }
} else {
  const est = estimateTimingFromEpisode(episode);
  totalSeconds = est.totalDurationMs / 1000;
}

const wordsPath = path.join(episodeDir, 'words.json');
if (fs.existsSync(wordsPath)) {
  const wordsParsed = WordsFileSchema.safeParse(
    JSON.parse(fs.readFileSync(wordsPath, 'utf-8'))
  );
  if (!wordsParsed.success) {
    errors.push(`Invalid words.json: ${wordsParsed.error.message}`);
  }
}

if (errors.length > 0) {
  console.error(`Validation FAILED for "${slug}":`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const wordCount = episode.scenes.reduce(
  (acc, s) => acc + s.narration.trim().split(/\s+/).filter(Boolean).length,
  0
);
const avgSecPerScene = totalSeconds / episode.scenes.length;

console.log(`OK: Episode "${episode.slug}" passed all checks.`);
console.log(`  Style:    ${episode.style} (captions: ${episode.showCaptions ? 'on' : 'off'})`);
console.log(`  Title:    ${episode.title}`);
console.log(`  Scenes:   ${episode.scenes.length} (avg ${avgSecPerScene.toFixed(1)}s/cut)`);
console.log(`  Words:    ${wordCount}`);
console.log(`  Duration: ${totalSeconds.toFixed(1)}s (${timingSource})`);
console.log(`  Voice:    ${episode.voice.model}/${episode.voice.voiceId} @ ${episode.voice.speed}x`);
