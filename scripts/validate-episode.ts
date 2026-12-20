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

// Ensure unique scene IDs and verify any media_cut file paths exist
const seenIds = new Set<string>();
const errors: string[] = [];

for (const scene of episode.scenes) {
  if (seenIds.has(scene.id)) {
    errors.push(`Duplicate scene id "${scene.id}"`);
  }
  seenIds.add(scene.id);

  if (scene.visual.type === 'media_cut') {
    const mediaPath = path.join(rootDir, 'public', scene.visual.src.replace(/^\/+/, ''));
    if (!fs.existsSync(mediaPath)) {
      errors.push(
        `Scene "${scene.id}" references missing media asset: public/${scene.visual.src}`
      );
    }
  }
}

// Verify background music file exists
const musicPath = path.join(rootDir, 'public', 'music', episode.music.track);
if (!fs.existsSync(musicPath)) {
  errors.push(
    `Missing music track: public/music/${episode.music.track} (run "npm run gen:audio" first)`
  );
}

// Verify SFX files used in scenes exist
const usedSfx = new Set(
  episode.scenes.map((s) => s.sfx).filter((s) => s !== 'none')
);
for (const sfx of usedSfx) {
  const sfxPath = path.join(rootDir, 'public', 'sfx', `${sfx}.wav`);
  if (!fs.existsSync(sfxPath)) {
    errors.push(
      `Missing SFX file: public/sfx/${sfx}.wav (run "npm run gen:audio" first)`
    );
  }
}

// Validate optional timing.json and words.json if present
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

console.log(`OK: Episode "${episode.slug}" passed all checks.`);
console.log(`  Title:    ${episode.title}`);
console.log(`  Scenes:   ${episode.scenes.length}`);
console.log(`  Words:    ${wordCount}`);
console.log(`  Duration: ${totalSeconds.toFixed(1)}s (${timingSource})`);
console.log(`  Voice:    ${episode.voice.model}/${episode.voice.voiceId} @ ${episode.voice.speed}x`);
