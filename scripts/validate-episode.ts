import fs from 'node:fs';
import path from 'node:path';
import {
  EpisodeSchema,
  TimingFileSchema,
  WordsFileSchema,
  estimateTimingFromEpisode,
  estimateWordsFromTiming,
  type SceneOverlay,
  type SceneTiming,
  type SceneVisual,
  type TimedWord,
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

// Load meme catalog so we can enforce multi-panel `panels[]` & built-in text rules
const memeCatalogPath = path.join(rootDir, 'public', 'library', 'memes', 'catalog.json');
const memeCatalog = new Map<string, {
  slug: string;
  requirePanels?: boolean;
  builtInText?: string[];
  slots?: Array<Record<string, unknown>> | null;
}>();
if (fs.existsSync(memeCatalogPath)) {
  try {
    const cat = JSON.parse(fs.readFileSync(memeCatalogPath, 'utf-8'));
    for (const m of cat.memes ?? []) {
      memeCatalog.set(m.slug, m);
    }
  } catch {
    // ignore malformed catalog
  }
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

function resolveMemeSlug(template: string): string {
  const base = path.basename(template).replace(/\.(jpg|jpeg|png|webp)$/i, '');
  return base;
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

function cleanToken(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveWordStartMs(
  targetWord: string | undefined,
  occurrence: number,
  fallbackFrac: number,
  sceneTiming: SceneTiming,
  sceneWords: TimedWord[]
): {ms: number; matched: boolean} {
  if (targetWord && sceneWords.length > 0) {
    const needle = cleanToken(targetWord);
    if (needle.length > 0) {
      let seen = 0;
      for (const w of sceneWords) {
        const hay = cleanToken(w.word);
        if (hay === needle || (needle.length >= 4 && hay.includes(needle))) {
          seen++;
          if (seen >= occurrence) {
            return {ms: Math.max(sceneTiming.startMs, w.startMs - 60), matched: true};
          }
        }
      }
    }
  }
  const speechDur = Math.max(200, sceneTiming.speechEndMs - sceneTiming.startMs);
  return {
    ms: Math.round(sceneTiming.startMs + speechDur * fallbackFrac),
    matched: !targetWord,
  };
}

const totalBeats = episode.scenes.reduce((acc, s) => {
  if (!s.beats || s.beats.length === 0) return acc + 1;
  const hasLead = !(s.beats[0].atFrac === 0 && !s.beats[0].atWord);
  return acc + s.beats.length + (hasLead ? 1 : 0);
}, 0);

const isFullEpisode =
  (episode.scenes.length >= 12 || totalBeats >= 20) && episode.style === 'fireship';

// CJK glyph coverage check against fonts.ts + Linux CI workflow
const rawJsonStr = JSON.stringify(raw);
const hasCjk = /[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(rawJsonStr);
if (hasCjk) {
  const fontsTsPath = path.join(rootDir, 'src', 'theme', 'fonts.ts');
  const fontsTs = fs.existsSync(fontsTsPath) ? fs.readFileSync(fontsTsPath, 'utf-8') : '';
  if (!/Noto Sans CJK|Noto Sans TC|Noto Sans SC/i.test(fontsTs)) {
    errors.push(
      `Episode contains CJK characters, but src/theme/fonts.ts lacks a CJK font fallback (tofu box risk!).`
    );
  }
  const ghWfPath = path.join(rootDir, '.github', 'workflows', 'render-episode.yml');
  const ghWf = fs.existsSync(ghWfPath) ? fs.readFileSync(ghWfPath, 'utf-8') : '';
  if (!/fonts-noto-cjk/i.test(ghWf)) {
    warnings.push(
      `Episode contains CJK characters, but .github/workflows/render-episode.yml does not install fonts-noto-cjk.`
    );
  }
}

let realEvidenceBeats = 0;
let memeBeats = 0;
let videoClipBeats = 0;
let prevMedia: string | null = null;

function checkDisplayText(text: string | undefined, context: string) {
  if (!text) return;
  if (/\s*->\s*/.test(text)) {
    warnings.push(`${context} uses plain ASCII "->" ("${text}"). Prefer Unicode "→".`);
  }
}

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
    if (v.type === 'reaction_cut') {
      memeBeats++;
      checkDisplayText(v.punchText, `${context} punchText`);
    }
  } else if (v.type === 'meme_template') {
    checkPublicAsset(resolveMemePath(v.template), context);
    memeBeats++;
    const mSlug = resolveMemeSlug(v.template);
    const meta = memeCatalog.get(mSlug);
    const hasPanels = Array.isArray(v.panels) && v.panels.length > 0;
    if (meta?.requirePanels && !hasPanels) {
      errors.push(
        `${context} uses multi-panel meme "${mSlug}" with topText/bottomText instead of panels[]. Populate panels[] to avoid blank white boxes.`
      );
    }
    if (meta?.builtInText && meta.builtInText.length > 0) {
      const combined = [v.topText ?? '', v.bottomText ?? '', ...(v.panels ?? []).map((p) => p.text)]
        .join(' ')
        .toLowerCase();
      for (const baked of meta.builtInText) {
        if (combined.includes(baked.toLowerCase())) {
          errors.push(
            `${context} meme "${mSlug}" duplicates built-in text "${baked}". Place only the punchline inside panels[].`
          );
        }
      }
    }
    checkDisplayText(v.topText, `${context} topText`);
    checkDisplayText(v.bottomText, `${context} bottomText`);
    for (const p of v.panels ?? []) {
      checkDisplayText(p.text, `${context} panel`);
    }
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
  } else if (v.type === 'kinetic_slam') {
    if (v.bgImage) checkPublicAsset(v.bgImage, `${context} (bgImage)`);
    for (const line of v.lines) checkDisplayText(line, `${context} line`);
  } else if (v.type === 'whiteboard') {
    checkDisplayText(v.title, `${context} title`);
    checkDisplayText(v.formula, `${context} formula`);
    for (const it of v.items) checkDisplayText(it.label, `${context} item`);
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
    if (overlay.type === 'tape_banner') {
      checkDisplayText(overlay.text, `${context} tape_banner`);
      if (overlay.text.length > 42) {
        warnings.push(
          `${context} tape_banner is ${overlay.text.length} chars ("${overlay.text}"). Keep <= 42 chars for punchy readability.`
        );
      }
    }
    if (overlay.type === 'impact_text') {
      checkDisplayText(overlay.text, `${context} impact_text`);
    }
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
      count >= 3 &&
      !primaryMedia.startsWith('shared/memes/burning_crt')
    ) {
      warnings.push(
        `Asset "${primaryMedia}" is used ${count} times as a primary visual (aim for <= 2 to avoid repetition).`
      );
    }
  }
  prevMedia = primaryMedia;
}

for (const scene of episode.scenes) {
  const sceneWords = scene.narration.trim().split(/\s+/).filter(Boolean).length;

  if (seenIds.has(scene.id)) {
    errors.push(`Duplicate scene id "${scene.id}"`);
  }
  seenIds.add(scene.id);

  if (scene.sfx !== 'none') usedSfx.add(scene.sfx);

  // Trailing colon narration guard (prevents dropped quotes/punchlines!)
  if (/:\s*$/.test(scene.narration.trim())) {
    warnings.push(
      `Scene "${scene.id}" narration ends with a colon ":" — make sure the quote/punchline is actually spoken!`
    );
  }

  // Hyphenated acronym TTS bug check (checks ttsText if provided, else narration)
  const spokenText = scene.ttsText ?? scene.narration;
  if (/\b[A-Z](?:-[A-Z]){1,5}\b/.test(spokenText)) {
    errors.push(
      `Scene "${scene.id}" has hyphenated acronym ("${spokenText.match(/\b[A-Z](?:-[A-Z]){1,5}\b/)?.[0]}"). Use space-separated letters (e.g. "D Q N").`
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

// ---------- Timing, Word-Anchor, Pacing & Voice Consistency Audit ----------
const timingPath = path.join(episodeDir, 'timing.json');
let timingData = estimateTimingFromEpisode(episode);
let timingSource = 'estimated';

if (fs.existsSync(timingPath)) {
  const timingParsed = TimingFileSchema.safeParse(
    JSON.parse(fs.readFileSync(timingPath, 'utf-8'))
  );
  if (!timingParsed.success) {
    errors.push(`Invalid timing.json: ${timingParsed.error.message}`);
  } else {
    timingData = timingParsed.data;
    timingSource = timingData.hasVoiceover ? 'voice-first-audio' : 'estimated-file';
    if (timingData.hasVoiceover && timingData.voiceoverFile) {
      const voPath = path.join(episodeDir, timingData.voiceoverFile);
      if (!fs.existsSync(voPath)) {
        errors.push(`timing.json says hasVoiceover=true but ${voPath} is missing`);
      }
    }
  }
}

const wordsPath = path.join(episodeDir, 'words.json');
let wordsData = estimateWordsFromTiming(episode, timingData);
if (fs.existsSync(wordsPath)) {
  const wordsParsed = WordsFileSchema.safeParse(
    JSON.parse(fs.readFileSync(wordsPath, 'utf-8'))
  );
  if (!wordsParsed.success) {
    errors.push(`Invalid words.json: ${wordsParsed.error.message}`);
  } else {
    wordsData = wordsParsed.data;
  }
}

const totalSeconds = timingData.totalDurationMs / 1000;
const tMap = new Map(timingData.scenes.map((s) => [s.id, s]));
const fps = episode.fps;

// Beat duration + atWord match audit
const DENSE_TYPES = new Set(['quote_card', 'flow_diagram', 'whiteboard', 'annotated_chart', 'headline_stack']);
const beatDurs: number[] = [];
const sceneWpms: Array<{id: string; wpm: number}> = [];

for (const scene of episode.scenes) {
  const st = tMap.get(scene.id);
  if (!st) continue;
  const speechDurSec = Math.max(0.25, (st.speechEndMs - st.startMs) / 1000);
  const wCount = scene.narration.trim().split(/\s+/).filter(Boolean).length;
  sceneWpms.push({id: scene.id, wpm: Math.round((wCount / speechDurSec) * 60)});

  const fromFrame = Math.round((st.startMs / 1000) * fps);
  const endFrame = Math.round((st.endMs / 1000) * fps);
  const sceneWords = wordsData.words.filter(
    (w) => w.startMs >= st.startMs - 80 && w.startMs <= st.endMs + 40
  );

  // Check awkward internal pauses in real words.json
  if (timingSource === 'voice-first-audio' && sceneWords.length >= 2) {
    for (let i = 1; i < sceneWords.length; i++) {
      const gapSec = (sceneWords[i].startMs - sceneWords[i - 1].endMs) / 1000;
      if (gapSec > 0.48) {
        warnings.push(
          `Voice gap ${gapSec.toFixed(2)}s in "${scene.id}" between "${sceneWords[i - 1].word}" and "${sceneWords[i].word}" (target <= 0.45s).`
        );
      }
    }
  }

  if (!scene.beats || scene.beats.length === 0) {
    const durSec = (endFrame - fromFrame) / fps;
    beatDurs.push(durSec);
    continue;
  }

  const pts: Array<{label: string; startF: number; type: string; quoteLen?: number}> = [];
  const firstAtZero = scene.beats[0].atFrac === 0 && !scene.beats[0].atWord;
  if (!firstAtZero) {
    pts.push({
      label: `${scene.id}.lead`,
      startF: fromFrame,
      type: scene.visual.type,
      quoteLen: scene.visual.type === 'quote_card' ? scene.visual.quote.length : undefined,
    });
  }
  scene.beats.forEach((b, bIdx) => {
    const fallbackFrac = (bIdx + (firstAtZero ? 0 : 1)) / (scene.beats!.length + (firstAtZero ? 0 : 1));
    const res = resolveWordStartMs(b.atWord, b.wordOccurrence ?? 1, b.atFrac ?? fallbackFrac, st, sceneWords);
    if (timingSource === 'voice-first-audio' && b.atWord && !res.matched) {
      warnings.push(
        `Scene "${scene.id}" beat #${bIdx + 1} atWord "${b.atWord}" not found in words.json (falling back to fraction).`
      );
    }
    const sf = Math.min(endFrame - 10, Math.max(fromFrame, Math.round((res.ms / 1000) * fps)));
    pts.push({
      label: `${scene.id}.${b.id ?? `b${bIdx + 1}`}`,
      startF: sf,
      type: b.visual.type,
      quoteLen: b.visual.type === 'quote_card' ? b.visual.quote.length : undefined,
    });
  });

  pts.sort((a, b) => a.startF - b.startF);
  for (let k = 1; k < pts.length; k++) {
    if (pts[k].startF < pts[k - 1].startF + 10) {
      pts[k].startF = Math.min(endFrame - 8, pts[k - 1].startF + 10);
    }
  }
  for (let k = 0; k < pts.length; k++) {
    const nextF = k < pts.length - 1 ? pts[k + 1].startF : endFrame;
    const durSec = Math.max(8, nextF - pts[k].startF) / fps;
    beatDurs.push(durSec);
    if (isFullEpisode) {
      if (durSec < 1.35) {
        warnings.push(`Beat "${pts[k].label}" (${pts[k].type}) is too short: ${durSec.toFixed(2)}s (< 1.35s).`);
      } else if (DENSE_TYPES.has(pts[k].type) && durSec < 2.1) {
        warnings.push(`Dense beat "${pts[k].label}" (${pts[k].type}) is brisk: ${durSec.toFixed(2)}s (aim >= 2.2s).`);
      } else if (durSec > 4.0) {
        warnings.push(`Beat "${pts[k].label}" (${pts[k].type}) drags: ${durSec.toFixed(2)}s (> 4.0s).`);
      }
      if (pts[k].quoteLen && pts[k].quoteLen! > 95 && durSec < 2.4) {
        warnings.push(`Quote "${pts[k].label}" has ${pts[k].quoteLen} chars in ${durSec.toFixed(2)}s (unreadable!).`);
      }
    }
  }
}

// Scene-to-scene WPM jump check + outro tail check
if (timingSource === 'voice-first-audio') {
  for (let i = 1; i < sceneWpms.length; i++) {
    const jump = Math.abs(sceneWpms[i].wpm - sceneWpms[i - 1].wpm);
    if (jump > 26) {
      warnings.push(
        `WPM jump ${sceneWpms[i - 1].id} (${sceneWpms[i - 1].wpm}) -> ${sceneWpms[i].id} (${sceneWpms[i].wpm}) = ${jump} WPM (aim <= 25).`
      );
    }
  }
  const lastTiming = timingData.scenes[timingData.scenes.length - 1];
  const tailMs = timingData.totalDurationMs - lastTiming.speechEndMs;
  if (tailMs < 900) {
    warnings.push(
      `Outro audio tail is only ${tailMs}ms (aim >= 1100ms for a clean ending ring-out).`
    );
  }
}

if (warnings.length > 0) {
  console.warn(`Warnings for "${slug}" (${warnings.length}):`);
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
const minBeat = beatDurs.length ? Math.min(...beatDurs) : 0;
const maxBeat = beatDurs.length ? Math.max(...beatDurs) : 0;

console.log(`OK: Episode "${episode.slug}" passed all v5.1 checks.`);
console.log(`  Style:         ${episode.style} (captions: ${episode.showCaptions ? 'on' : 'off'})`);
console.log(`  Title:         ${episode.title}`);
console.log(`  Voice Chunks:  ${episode.scenes.length} scenes -> ${totalBeats} visual beats (avg ${avgWordsPerBeat.toFixed(1)}w / ${avgSecPerBeat.toFixed(2)}s, min ${minBeat.toFixed(2)}s, max ${maxBeat.toFixed(2)}s)`);
console.log(`  Creative Mix:  ${realEvidenceBeats} real receipts · ${memeBeats} memes/reactions · ${videoClipBeats} video clips`);
console.log(`  Words:         ${wordCount}`);
console.log(`  Duration:      ${totalSeconds.toFixed(1)}s (${timingSource})`);
console.log(`  Voice:         ${episode.voice.model}/${episode.voice.voiceId} @ ${episode.voice.speed}x`);
