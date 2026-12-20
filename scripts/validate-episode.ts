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
const warnings: string[] = [];
const usedSfx = new Set<string>();
const primaryAssetCounts = new Map<string, number>();

function checkPublicAsset(relPath: string, context: string) {
  if (relPath.startsWith('http://') || relPath.startsWith('https://')) return;
  const full = path.join(rootDir, 'public', relPath.replace(/^\/+/, ''));
  if (!fs.existsSync(full)) {
    errors.push(`${context} references missing asset: public/${relPath}`);
  }
}

function getPrimaryMediaPath(scene: (typeof episode.scenes)[number]): string | null {
  const v = scene.visual;
  if (v.type === 'full_bleed' || v.type === 'media_cut' || v.type === 'web_evidence') {
    return v.src;
  }
  if (v.type === 'crt_composite') return v.frameImage;
  if (v.type === 'punch_title' && v.heroImage) return v.heroImage;
  if (v.type === 'kinetic_slam' && v.bgImage) return v.bgImage;
  return null;
}

const isFullEpisode = episode.scenes.length >= 12 && episode.style === 'fireship';
let realEvidenceScenes = 0;

for (let i = 0; i < episode.scenes.length; i++) {
  const scene = episode.scenes[i];
  const prev = i > 0 ? episode.scenes[i - 1] : null;
  const sceneWords = scene.narration.trim().split(/\s+/).filter(Boolean).length;

  if (seenIds.has(scene.id)) {
    errors.push(`Duplicate scene id "${scene.id}"`);
  }
  seenIds.add(scene.id);

  if (scene.sfx !== 'none') usedSfx.add(scene.sfx);

  // Asset existence checks
  const v = scene.visual;
  if (v.type === 'media_cut' || v.type === 'full_bleed' || v.type === 'web_evidence') {
    checkPublicAsset(v.src, `Scene "${scene.id}"`);
    if (v.type === 'web_evidence' || v.src.includes('/media/real/')) {
      realEvidenceScenes++;
    }
  } else if (v.type === 'raw_versus') {
    checkPublicAsset(v.left.image, `Scene "${scene.id}" (left)`);
    checkPublicAsset(v.right.image, `Scene "${scene.id}" (right)`);
  } else if (v.type === 'crt_composite') {
    checkPublicAsset(v.frameImage, `Scene "${scene.id}" (frameImage)`);
  } else if (v.type === 'punch_title' && v.heroImage) {
    checkPublicAsset(v.heroImage, `Scene "${scene.id}" (heroImage)`);
  } else if (v.type === 'kinetic_slam' && v.bgImage) {
    checkPublicAsset(v.bgImage, `Scene "${scene.id}" (bgImage)`);
  } else if (v.type === 'flow_diagram') {
    for (const node of v.nodes) {
      if (node.image) {
        checkPublicAsset(node.image, `Scene "${scene.id}" flow node "${node.title}"`);
        if (node.image.includes('/media/real/')) realEvidenceScenes++;
      }
    }
  }

  for (const overlay of scene.overlays) {
    if (overlay.sfx !== 'none') usedSfx.add(overlay.sfx);
    if (overlay.type === 'sticker' || overlay.type === 'pip_card') {
      checkPublicAsset(overlay.src, `Scene "${scene.id}" ${overlay.type}`);
      if (overlay.src.includes('/media/real/')) realEvidenceScenes++;
    }
  }

  // v4 Quality Guardrails
  // 1. Hyphenated single-letter acronym TTS bug check (e.g. "D-Q-N" -> garbled by Qwen3)
  if (/\b[A-Z](?:-[A-Z]){1,5}\b/.test(scene.narration)) {
    errors.push(
      `Scene "${scene.id}" has hyphenated acronym in narration ("${scene.narration.match(/\b[A-Z](?:-[A-Z]){1,5}\b/)?.[0]}"). Use space-separated letters (e.g., "D Q N") so TTS never garbles it.`
    );
  }

  // 2. Chart hygiene: require explicit source + block center impact_text covering bars
  if (v.type === 'annotated_chart') {
    if (isFullEpisode && (!v.source || v.source.trim().length === 0)) {
      errors.push(`Scene "${scene.id}" annotated_chart is missing a verified "source" string.`);
    }
    const coversBars = scene.overlays.some(
      (o) => o.type === 'impact_text' && o.position === 'center'
    );
    if (coversBars) {
      errors.push(
        `Scene "${scene.id}" places center impact_text over an annotated_chart (blocks the bars). Use top/bottom or a corner live_counter instead.`
      );
    }
  }

  // 3. Fake X post engagement metrics guard
  if (v.type === 'real_x_post') {
    const looksNumeric = (s: string) => /^\d/.test(s.trim());
    if (
      isFullEpisode &&
      (!looksNumeric(v.replies) || !looksNumeric(v.reposts) || !looksNumeric(v.likes))
    ) {
      errors.push(
        `Scene "${scene.id}" real_x_post has non-numeric placeholder metrics ("${v.replies}", "${v.reposts}", "${v.likes}"). Only use real_x_post for real posts with real metrics — use kinetic_slam or web_evidence instead.`
      );
    }
  }

  // 4. Empty punch_title pacing guard
  if (isFullEpisode && v.type === 'punch_title' && !v.heroImage && sceneWords > 16) {
    errors.push(
      `Scene "${scene.id}" is a plain punch_title with ${sceneWords} words (>16). Split it or use flow_diagram/kinetic_slam/web_evidence so viewers don't stare at an empty title card.`
    );
  }

  // 5. Anti-recycling & adjacent repetition checks
  const primaryMedia = getPrimaryMediaPath(scene);
  if (primaryMedia) {
    const count = (primaryAssetCounts.get(primaryMedia) ?? 0) + 1;
    primaryAssetCounts.set(primaryMedia, count);
    if (prev) {
      const prevMedia = getPrimaryMediaPath(prev);
      if (prevMedia && prevMedia === primaryMedia) {
        errors.push(
          `Scene "${scene.id}" reuses exact same primary media ("${primaryMedia}") back-to-back with "${prev.id}".`
        );
      }
    }
    if (isFullEpisode && count > 2 && !primaryMedia.startsWith('shared/memes/burning_crt')) {
      warnings.push(
        `Asset "${primaryMedia}" is used ${count} times as a primary scene visual (aim for <=2).`
      );
    }
  }

  if (isFullEpisode && prev && prev.visual.type === scene.visual.type && scene.visual.type !== 'full_bleed') {
    warnings.push(
      `Scenes "${prev.id}" and "${scene.id}" both use visual.type="${scene.visual.type}" back-to-back.`
    );
  }
}

if (episode.music.volume > 0) {
  checkPublicAsset(`music/${episode.music.track}`, 'Episode music');
}

for (const sfx of usedSfx) {
  checkPublicAsset(`sfx/${sfx}.wav`, `SFX "${sfx}"`);
}

// Full-episode v4 quality requirements
const wordCount = episode.scenes.reduce(
  (acc, s) => acc + s.narration.trim().split(/\s+/).filter(Boolean).length,
  0
);
const avgWordsPerScene = wordCount / episode.scenes.length;

if (isFullEpisode) {
  if (realEvidenceScenes < 3) {
    errors.push(
      `Full episode "${slug}" only has ${realEvidenceScenes} credible real-evidence scenes (minimum 3 using web_evidence or media/real/* assets). Run scripts/collect_assets.mjs first!`
    );
  }
  if (avgWordsPerScene > 22) {
    errors.push(
      `Full episode "${slug}" averages ${avgWordsPerScene.toFixed(1)} words/scene (max 22). Break long scenes into faster cuts (~12-18 words/scene) so cuts hit every 4-5s!`
    );
  }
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

if (warnings.length > 0) {
  console.warn(`Warnings for "${slug}":`);
  for (const w of warnings) {
    console.warn(`  ! ${w}`);
  }
}

if (errors.length > 0) {
  console.error(`Validation FAILED for "${slug}":`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const avgSecPerScene = totalSeconds / episode.scenes.length;

console.log(`OK: Episode "${episode.slug}" passed all v4 checks.`);
console.log(`  Style:         ${episode.style} (captions: ${episode.showCaptions ? 'on' : 'off'})`);
console.log(`  Title:         ${episode.title}`);
console.log(`  Scenes:        ${episode.scenes.length} (avg ${avgWordsPerScene.toFixed(1)} words / ${avgSecPerScene.toFixed(1)}s per cut)`);
console.log(`  Real Evidence: ${realEvidenceScenes} scenes using real screenshots/media`);
console.log(`  Words:         ${wordCount}`);
console.log(`  Duration:      ${totalSeconds.toFixed(1)}s (${timingSource})`);
console.log(`  Voice:         ${episode.voice.model}/${episode.voice.voiceId} @ ${episode.voice.speed}x`);
