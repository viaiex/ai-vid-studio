import fs from 'node:fs';
import path from 'node:path';
import {
  EpisodeSchema,
  TimingFileSchema,
  WordsFileSchema,
  estimateTimingFromEpisode,
  type SceneVisual,
  type SceneOverlay,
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
    return;
  }
  if (fs.statSync(full).size === 0) {
    errors.push(`${context} references empty (0-byte) asset: public/${relPath}`);
  }
}

function resolveMemePath(template: string): string {
  if (template.startsWith('http://') || template.startsWith('https://')) return template;
  const clean = template.replace(/^\/+/, '');
  if (clean.includes('/')) return clean;
  const withExt = /\.(jpg|jpeg|png|webp)$/i.test(clean) ? clean : `${clean}.jpg`;
  return `library/memes/${withExt}`;
}

function getPrimaryMediaPath(v: SceneVisual): string | null {
  if (
    v.type === 'full_bleed' ||
    v.type === 'media_cut' ||
    v.type === 'web_evidence' ||
    v.type === 'ui_zoom' ||
    v.type === 'video_clip' ||
    v.type === 'reaction_cut'
  ) {
    return v.src;
  }
  if (v.type === 'meme_template') return resolveMemePath(v.template);
  if (v.type === 'crt_composite') return v.frameImage;
  if (v.type === 'punch_title' && v.heroImage) return v.heroImage;
  if ((v.type === 'kinetic_slam' || v.type === 'headline_stack') && v.bgImage) return v.bgImage;
  return null;
}

const totalBeats = episode.scenes.reduce((acc, s) => {
  if (!s.beats || s.beats.length === 0) return acc + 1;
  const hasLead = !(s.beats[0].atFrac === 0 && !s.beats[0].atWord);
  return acc + s.beats.length + (hasLead ? 1 : 0);
}, 0);

const isFullEpisode =
  (episode.scenes.length >= 12 || totalBeats >= 20) && episode.style === 'fireship';

let realEvidenceBeats = 0;
let memeBeats = 0;
let videoClipBeats = 0;
let prevMedia: string | null = null;
let prevType: string | null = null;

function validateVisualUnit(
  v: SceneVisual,
  overlays: SceneOverlay[],
  context: string,
  narrationWordCount: number,
  isBeat: boolean
) {
  if (
    v.type === 'media_cut' ||
    v.type === 'full_bleed' ||
    v.type === 'web_evidence' ||
    v.type === 'ui_zoom' ||
    v.type === 'video_clip' ||
    v.type === 'reaction_cut'
  ) {
    checkPublicAsset(v.src, context);
    if (v.type === 'web_evidence' || v.type === 'ui_zoom' || v.src.includes('/media/real/')) {
      realEvidenceBeats++;
    }
    if (v.type === 'video_clip' || (v.type === 'full_bleed' && v.mediaType === 'video')) {
      videoClipBeats++;
    }
    if (v.type === 'reaction_cut') memeBeats++;
  } else if (v.type === 'meme_template') {
    checkPublicAsset(resolveMemePath(v.template), context);
    memeBeats++;
  } else if (v.type === 'logo_slam') {
    for (const l of v.logos) {
      checkPublicAsset(l.src, `${context} logo "${l.label}"`);
    }
  } else if (v.type === 'headline_stack') {
    realEvidenceBeats++;
    if (v.bgImage) checkPublicAsset(v.bgImage, `${context} bgImage`);
  } else if (v.type === 'collage') {
    for (const p of v.panels) {
      checkPublicAsset(p.src, `${context} collage panel`);
      if (p.src.includes('/media/real/')) realEvidenceBeats++;
      if (p.mediaType === 'video') videoClipBeats++;
    }
  } else if (v.type === 'raw_versus') {
    checkPublicAsset(v.left.image, `${context} (left)`);
    checkPublicAsset(v.right.image, `${context} (right)`);
    memeBeats++;
  } else if (v.type === 'crt_composite') {
    checkPublicAsset(v.frameImage, `${context} (frameImage)`);
  } else if (v.type === 'punch_title' && v.heroImage) {
    checkPublicAsset(v.heroImage, `${context} (heroImage)`);
  } else if (v.type === 'kinetic_slam' && v.bgImage) {
    checkPublicAsset(v.bgImage, `${context} (bgImage)`);
  } else if (v.type === 'flow_diagram') {
    for (const node of v.nodes) {
      if (node.image) {
        checkPublicAsset(node.image, `${context} flow node "${node.title}"`);
        if (node.image.includes('/media/real/')) realEvidenceBeats++;
      }
    }
  }

  for (const overlay of overlays) {
    if (overlay.sfx !== 'none') usedSfx.add(overlay.sfx);
    if (overlay.type === 'sticker' || overlay.type === 'pip_card') {
      checkPublicAsset(overlay.src, `${context} ${overlay.type}`);
      if (overlay.src.includes('/media/real/')) realEvidenceBeats++;
      if (overlay.src.includes('library/memes/')) memeBeats++;
    }
  }

  // Chart hygiene
  if (v.type === 'annotated_chart') {
    if (isFullEpisode && (!v.source || v.source.trim().length === 0)) {
      errors.push(`${context} annotated_chart is missing a verified "source" string.`);
    }
    const coversBars = overlays.some(
      (o) => o.type === 'impact_text' && o.position === 'center'
    );
    if (coversBars) {
      errors.push(`${context} places center impact_text over an annotated_chart (blocks bars).`);
    }
  }

  // Fake X post metrics guard
  if (v.type === 'real_x_post') {
    const looksNumeric = (s: string) => /^\d/.test(s.trim());
    if (
      isFullEpisode &&
      (!looksNumeric(v.replies) || !looksNumeric(v.reposts) || !looksNumeric(v.likes))
    ) {
      errors.push(
        `${context} real_x_post has non-numeric placeholder metrics ("${v.replies}", "${v.reposts}", "${v.likes}").`
      );
    }
  }

  // Empty punch_title pacing guard
  if (isFullEpisode && !isBeat && v.type === 'punch_title' && !v.heroImage && narrationWordCount > 16) {
    errors.push(
      `${context} is a plain punch_title with ${narrationWordCount} words (>16). Split or use kinetic_slam/meme_template.`
    );
  }

  const primaryMedia = getPrimaryMediaPath(v);
  if (primaryMedia) {
    const count = (primaryAssetCounts.get(primaryMedia) ?? 0) + 1;
    primaryAssetCounts.set(primaryMedia, count);
    if (prevMedia && prevMedia === primaryMedia && v.type !== 'ui_zoom') {
      errors.push(`${context} reuses exact same primary media ("${primaryMedia}") back-to-back.`);
    }
    if (
      isFullEpisode &&
      count > 2 &&
      !primaryMedia.startsWith('shared/memes/burning_crt') &&
      !primaryMedia.includes('/media/real/')
    ) {
      warnings.push(`Asset "${primaryMedia}" is used ${count} times as a primary visual (aim for <=2).`);
    }
  }
  prevMedia = primaryMedia;
  prevType = v.type;
}

for (const scene of episode.scenes) {
  const sceneWords = scene.narration.trim().split(/\s+/).filter(Boolean).length;

  if (seenIds.has(scene.id)) {
    errors.push(`Duplicate scene id "${scene.id}"`);
  }
  seenIds.add(scene.id);

  if (scene.sfx !== 'none') usedSfx.add(scene.sfx);

  // Hyphenated acronym TTS bug check
  if (/\b[A-Z](?:-[A-Z]){1,5}\b/.test(scene.narration)) {
    errors.push(
      `Scene "${scene.id}" has hyphenated acronym ("${scene.narration.match(/\b[A-Z](?:-[A-Z]){1,5}\b/)?.[0]}"). Use space-separated letters (e.g. "D Q N").`
    );
  }

  if (scene.beats && scene.beats.length > 0) {
    const hasLead = !(scene.beats[0].atFrac === 0 && !scene.beats[0].atWord);
    if (hasLead) {
      validateVisualUnit(scene.visual, scene.overlays, `Scene "${scene.id}" (lead)`, sceneWords, true);
    }
    scene.beats.forEach((b, bIdx) => {
      if (b.sfx !== 'none') usedSfx.add(b.sfx);
      validateVisualUnit(
        b.visual,
        b.overlays,
        `Scene "${scene.id}" beat #${bIdx + 1}`,
        sceneWords,
        true
      );
    });
  } else {
    validateVisualUnit(scene.visual, scene.overlays, `Scene "${scene.id}"`, sceneWords, false);
  }
}

if (episode.music.volume > 0) {
  checkPublicAsset(`music/${episode.music.track}`, 'Episode music');
}

for (const sfx of usedSfx) {
  checkPublicAsset(`sfx/${sfx}.wav`, `SFX "${sfx}"`);
}

const wordCount = episode.scenes.reduce(
  (acc, s) => acc + s.narration.trim().split(/\s+/).filter(Boolean).length,
  0
);
const avgWordsPerBeat = wordCount / Math.max(1, totalBeats);

if (isFullEpisode) {
  if (realEvidenceBeats < 3) {
    errors.push(
      `Full episode "${slug}" only has ${realEvidenceBeats} credible real-evidence beats (min 3).`
    );
  }
  if (avgWordsPerBeat > 22) {
    errors.push(
      `Full episode "${slug}" averages ${avgWordsPerBeat.toFixed(1)} words/visual beat (max 22; target 7-12 for Fireship velocity).`
    );
  }
  if (memeBeats < 4) {
    warnings.push(
      `Only ${memeBeats} meme/reaction beats detected — Fireship-style episodes hit best with 8-15+ recognizable memes.`
    );
  }
  if (videoClipBeats === 0) {
    warnings.push(
      `0 real video_clip beats detected — clip 2-5 short official trailer/demo MP4s via scripts/clip_video.mjs to break slideshow fatigue.`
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
    timingSource = timingParsed.data.hasVoiceover ? 'voice-first-audio' : 'estimated-file';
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

const avgSecPerBeat = totalSeconds / Math.max(1, totalBeats);

console.log(`OK: Episode "${episode.slug}" passed all v5 checks.`);
console.log(`  Style:         ${episode.style} (captions: ${episode.showCaptions ? 'on' : 'off'})`);
console.log(`  Title:         ${episode.title}`);
console.log(`  Voice Chunks:  ${episode.scenes.length} scenes -> ${totalBeats} visual beats (avg ${avgWordsPerBeat.toFixed(1)} words / ${avgSecPerBeat.toFixed(1)}s per beat)`);
console.log(`  Creative Mix:  ${realEvidenceBeats} real receipts · ${memeBeats} memes/reactions · ${videoClipBeats} video clips`);
console.log(`  Words:         ${wordCount}`);
console.log(`  Duration:      ${totalSeconds.toFixed(1)}s (${timingSource})`);
console.log(`  Voice:         ${episode.voice.model}/${episode.voice.voiceId} @ ${episode.voice.speed}x`);
