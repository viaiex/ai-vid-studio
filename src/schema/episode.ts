import {z} from 'zod';

export const AccentColorSchema = z.enum([
  'cyan',
  'emerald',
  'amber',
  'rose',
  'violet',
  'orange',
]);

export type AccentColor = z.infer<typeof AccentColorSchema>;

export const SfxNameSchema = z.enum([
  'whoosh',
  'pop',
  'click',
  'thud',
  'boom',
  'vine_boom',
  'cash',
  'error',
  'riser',
  'glitch',
  'chime',
  'ding',
  'scratch',
  'none',
]);

export type SfxName = z.infer<typeof SfxNameSchema>;

// ---------- Fireship v2 Timed Overlays ----------

export const ImpactTextOverlaySchema = z.object({
  type: z.literal('impact_text'),
  text: z.string().min(1),
  delayFrac: z.number().min(0).max(0.95).default(0),
  position: z
    .enum(['top', 'center', 'bottom', 'upper-right', 'lower-left', 'lower-right'])
    .default('bottom'),
  color: z.string().default('#ffffff'),
  size: z.enum(['sm', 'md', 'lg', 'xl']).default('lg'),
  rotateDeg: z.number().min(-25).max(25).default(0),
  sfx: SfxNameSchema.default('none'),
});

export const TapeBannerOverlaySchema = z.object({
  type: z.literal('tape_banner'),
  text: z.string().min(1),
  delayFrac: z.number().min(0).max(0.95).default(0.1),
  yPct: z.number().min(8).max(90).default(24),
  rotateDeg: z.number().min(-15).max(15).default(-2.6),
  bgColor: z.string().default('#ff5c6c'),
  textColor: z.string().default('#0b0d12'),
  sfx: SfxNameSchema.default('none'),
});

export const HandArrowOverlaySchema = z.object({
  type: z.literal('hand_arrow'),
  delayFrac: z.number().min(0).max(0.95).default(0.35),
  fromX: z.number().min(0).max(1920),
  fromY: z.number().min(0).max(1080),
  toX: z.number().min(0).max(1920),
  toY: z.number().min(0).max(1080),
  curveX: z.number().min(0).max(1920),
  curveY: z.number().min(0).max(1080),
  color: z.string().default('#ffffff'),
  sfx: SfxNameSchema.default('none'),
});

export const StickerOverlaySchema = z.object({
  type: z.literal('sticker'),
  src: z.string().min(1),
  delayFrac: z.number().min(0).max(0.95).default(0.15),
  xPct: z.number().min(0).max(100),
  yPct: z.number().min(0).max(100),
  widthPx: z.number().min(60).max(1200).default(320),
  rotateDeg: z.number().min(-35).max(35).default(0),
  label: z.string().optional(),
  sfx: SfxNameSchema.default('none'),
});

export const PipCardOverlaySchema = z.object({
  type: z.literal('pip_card'),
  src: z.string().min(1),
  mediaType: z.enum(['image', 'video']).default('image'),
  delayFrac: z.number().min(0).max(0.9).default(0.28),
  corner: z
    .enum(['bottom-right', 'bottom-left', 'top-right', 'top-left'])
    .default('bottom-right'),
  widthPx: z.number().min(220).max(860).default(520),
  caption: z.string().optional(),
  tag: z.string().optional(),
  rotateDeg: z.number().min(-12).max(12).default(-2),
  sfx: SfxNameSchema.default('pop'),
});

export const LiveCounterOverlaySchema = z.object({
  type: z.literal('live_counter'),
  delayFrac: z.number().min(0).max(0.9).default(0.18),
  corner: z
    .enum(['top-right', 'top-left', 'bottom-right', 'bottom-left'])
    .default('top-right'),
  label: z.string().min(1),
  prefix: z.string().optional(),
  fromValue: z.number().default(0),
  toValue: z.number(),
  suffix: z.string().optional(),
  accentColor: z.string().default('#34d399'),
  sfx: SfxNameSchema.default('none'),
});

export const KineticTickerOverlaySchema = z.object({
  type: z.literal('kinetic_ticker'),
  delayFrac: z.number().min(0).max(0.85).default(0.05),
  items: z.array(z.string().min(1)).min(1).max(8),
  bgColor: z.string().default('#141720'),
  accentColor: z.string().default('#ff4f5e'),
  sfx: SfxNameSchema.default('none'),
});

export const SketchMarkOverlaySchema = z.object({
  type: z.literal('sketch_mark'),
  shape: z.enum(['circle', 'underline', 'box', 'cross']).default('circle'),
  delayFrac: z.number().min(0).max(0.95).default(0.2),
  xPct: z.number().min(0).max(95),
  yPct: z.number().min(0).max(95),
  wPct: z.number().min(3).max(95).default(22),
  hPct: z.number().min(2).max(95).default(12),
  color: z.string().default('#facc15'),
  strokeWidth: z.number().min(3).max(18).default(8),
  fill: z.string().optional(),
  label: z.string().optional(),
  sfx: SfxNameSchema.default('none'),
});

export const OverlaySchema = z.discriminatedUnion('type', [
  ImpactTextOverlaySchema,
  TapeBannerOverlaySchema,
  HandArrowOverlaySchema,
  SketchMarkOverlaySchema,
  StickerOverlaySchema,
  PipCardOverlaySchema,
  LiveCounterOverlaySchema,
  KineticTickerOverlaySchema,
]);

export type SceneOverlay = z.infer<typeof OverlaySchema>;

// ---------- Fireship v2 Raw Visual Scene Types ----------

export const FullBleedVisualSchema = z.object({
  type: z.literal('full_bleed'),
  src: z.string().min(1),
  mediaType: z.enum(['image', 'video']).default('image'),
  motion: z
    .enum(['zoom_in', 'zoom_out', 'shake', 'pan_left', 'pan_right', 'none'])
    .default('zoom_in'),
  objectPosition: z.string().default('center center'),
  framed: z.boolean().default(false),
  dim: z.number().min(0).max(0.85).default(0),
  reportBadge: z.boolean().default(false),
});

export const RawVersusSideSchema = z.object({
  image: z.string().min(1),
  kicker: z.string().optional(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  titleColor: z.string().default('#ffffff'),
});

export const RawVersusVisualSchema = z.object({
  type: z.literal('raw_versus'),
  left: RawVersusSideSchema,
  right: RawVersusSideSchema,
  revealRightFrac: z.number().min(0).max(0.8).default(0.35),
});

export const AnnotatedChartVisualSchema = z.object({
  type: z.literal('annotated_chart'),
  title: z.string().min(1),
  yAxisLabel: z.string().optional(),
  source: z.string().optional(),
  paperStyle: z.enum(['light', 'dark']).default('light'),
  unitPrefix: z.string().optional(),
  unitSuffix: z.string().optional(),
  bars: z
    .array(
      z.object({
        label: z.string().min(1),
        sublabel: z.string().optional(),
        value: z.number(),
        color: z.string().optional(),
        striped: z.boolean().optional(),
      })
    )
    .min(2)
    .max(8),
});

export const RealXPostVisualSchema = z.object({
  type: z.literal('real_x_post'),
  author: z.string().min(1),
  handle: z.string().min(1),
  avatarColor: z.string().default('#38bdf8'),
  verified: z.boolean().default(true),
  body: z.string().min(1),
  highlightPhrase: z.string().optional(),
  timestamp: z.string().default('9:10 AM · Jan 25, 2025'),
  views: z.string().default('2.4M Views'),
  replies: z.string().default('2K'),
  reposts: z.string().default('1.6K'),
  likes: z.string().default('14K'),
  bookmarks: z.string().default('1.9K'),
});

export const CrtCompositeVisualSchema = z.object({
  type: z.literal('crt_composite'),
  frameImage: z.string().min(1),
  windowTitle: z.string().min(1),
  screenLines: z
    .array(
      z.object({
        text: z.string(),
        color: z.string().optional(),
      })
    )
    .min(1)
    .max(12),
});

export const PunchTitleVisualSchema = z.object({
  type: z.literal('punch_title'),
  heroImage: z.string().optional(),
  kicker: z.string().optional(),
  headline: z.string().min(1),
  headlineColor: z.string().default('#ff4f5e'),
  subline: z.string().optional(),
  reportBadge: z.boolean().default(false),
});

// ---------- Fireship v4 Evidence & Explainer Primitives ----------

export const WebEvidenceVisualSchema = z.object({
  type: z.literal('web_evidence'),
  src: z.string().min(1),
  urlDisplay: z.string().min(1),
  badgeText: z.string().default('VERIFIED SOURCE'),
  fit: z.enum(['contain', 'cover']).default('contain'),
  objectPosition: z.string().default('top center'),
  motion: z
    .enum(['zoom_focus', 'scroll_down', 'pan_right', 'none'])
    .default('zoom_focus'),
  callout: z.string().optional(),
  highlightBox: z
    .object({
      xPct: z.number().min(0).max(95),
      yPct: z.number().min(0).max(95),
      wPct: z.number().min(5).max(100),
      hPct: z.number().min(5).max(100),
      color: z.string().default('#facc15'),
      label: z.string().optional(),
    })
    .optional(),
});

export const FlowDiagramNodeSchema = z.object({
  step: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().optional(),
  accentColor: z.string().default('#facc15'),
  image: z.string().optional(),
});

export const FlowDiagramVisualSchema = z.object({
  type: z.literal('flow_diagram'),
  kicker: z.string().optional(),
  title: z.string().min(1),
  nodes: z.array(FlowDiagramNodeSchema).min(2).max(4),
  footerNote: z.string().optional(),
});

export const KineticSlamVisualSchema = z.object({
  type: z.literal('kinetic_slam'),
  kicker: z.string().optional(),
  lines: z.array(z.string().min(1)).min(2).max(4),
  accentLineIndex: z.number().int().min(0).max(3).default(1),
  accentColor: z.string().default('#facc15'),
  bgImage: z.string().optional(),
});

// ---------- Fireship v5 Comedy, Footage & Fast-Cut Primitives ----------

export const MemePanelSchema = z.object({
  xPct: z.number().min(0).max(95),
  yPct: z.number().min(0).max(95),
  wPct: z.number().min(10).max(96).default(44),
  hPct: z.number().min(5).max(80).optional(),
  text: z.string().min(1),
  color: z.string().default('#ffffff'),
  darkText: z.boolean().default(false),
  fontSize: z.number().min(20).max(96).optional(),
  rotateDeg: z.number().min(-20).max(20).default(0),
  delayFrac: z.number().min(0).max(0.9).default(0),
});

export const MemeTemplateVisualSchema = z.object({
  type: z.literal('meme_template'),
  template: z.string().min(1), // slug in library/memes/ (e.g. "drake") OR full public path
  topText: z.string().optional(),
  bottomText: z.string().optional(),
  panels: z.array(MemePanelSchema).max(6).optional(),
  motion: z.enum(['zoom_in', 'shake', 'none']).default('zoom_in'),
  caption: z.string().optional(),
});

export const VideoClipVisualSchema = z.object({
  type: z.literal('video_clip'),
  src: z.string().min(1),
  playbackRate: z.number().min(0.5).max(2.5).default(1),
  startFromSec: z.number().min(0).default(0),
  muted: z.boolean().default(true),
  volume: z.number().min(0).max(1).default(0),
  zoom: z.number().min(1).max(1.8).default(1.03),
  objectPosition: z.string().default('center 25%'),
  dim: z.number().min(0).max(0.75).default(0.05),
  sourceTag: z.string().optional(),
  sourceTagPosition: z
    .enum(['top-left', 'bottom-left', 'bottom-right'])
    .default('bottom-left'),
});

export const UiZoomVisualSchema = z.object({
  type: z.literal('ui_zoom'),
  src: z.string().min(1),
  urlDisplay: z.string().optional(),
  fit: z.enum(['contain', 'cover']).default('contain'),
  bgColor: z.string().default('#0e1016'),
  focusX: z.number().min(0).max(100).default(50),
  focusY: z.number().min(0).max(100).default(35),
  startZoom: z.number().min(1).max(4).default(1.02),
  endZoom: z.number().min(1).max(4.5).default(1.12),
  highlightRect: z
    .object({
      xPct: z.number().min(0).max(95),
      yPct: z.number().min(0).max(95),
      wPct: z.number().min(4).max(100),
      hPct: z.number().min(2).max(100),
      color: z.string().default('#facc15'),
    })
    .optional(),
  showCursor: z.boolean().default(false),
  cursorX: z.number().min(0).max(100).optional(),
  cursorY: z.number().min(0).max(100).optional(),
  callout: z.string().optional(),
});

export const LogoItemSchema = z.object({
  src: z.string().min(1), // e.g. "library/logos/github.svg"
  label: z.string().min(1),
  accentColor: z.string().default('#38bdf8'),
});

export const LogoSlamVisualSchema = z.object({
  type: z.literal('logo_slam'),
  mode: z.enum(['single', 'versus', 'wall']).default('single'),
  headline: z.string().optional(),
  subline: z.string().optional(),
  logos: z.array(LogoItemSchema).min(1).max(6),
  bgTint: z.string().default('#1e293b'),
});

export const HeadlineCardItemSchema = z.object({
  publication: z.string().min(1),
  headline: z.string().min(1),
  highlightPhrase: z.string().optional(),
  date: z.string().optional(),
  accentColor: z.string().default('#facc15'),
});

export const HeadlineStackVisualSchema = z.object({
  type: z.literal('headline_stack'),
  kicker: z.string().optional(),
  bgImage: z.string().optional(),
  items: z.array(HeadlineCardItemSchema).min(1).max(3),
});

export const CollagePanelSchema = z.object({
  src: z.string().min(1),
  mediaType: z.enum(['image', 'video']).default('image'),
  fit: z.enum(['cover', 'contain']).default('cover'),
  objectPosition: z.string().default('center center'),
  label: z.string().optional(),
  accentColor: z.string().default('#facc15'),
  delayFrac: z.number().min(0).max(0.85).default(0),
});

export const CollageVisualSchema = z.object({
  type: z.literal('collage'),
  layout: z.enum(['split_2', 'trio_3', 'grid_4']).default('split_2'),
  panels: z.array(CollagePanelSchema).min(2).max(4),
});

export const ReactionCutVisualSchema = z.object({
  type: z.literal('reaction_cut'),
  src: z.string().min(1),
  mediaType: z.enum(['image', 'video']).default('image'),
  punchText: z.string().optional(),
  textColor: z.string().default('#facc15'),
  shake: z.boolean().default(true),
});

export const WhiteboardItemSchema = z.object({
  step: z.string().optional(),
  label: z.string().min(1),
  subtext: z.string().optional(),
  shape: z.enum(['box', 'circle', 'underline']).default('box'),
  accentColor: z.string().optional(),
  crossedOut: z.boolean().default(false),
});

export const WhiteboardVisualSchema = z.object({
  type: z.literal('whiteboard'),
  paperStyle: z.enum(['chalkboard', 'whiteboard']).default('chalkboard'),
  kicker: z.string().optional(),
  title: z.string().min(1),
  items: z.array(WhiteboardItemSchema).min(2).max(4),
  formula: z.string().optional(),
  note: z.string().optional(),
});

// ---------- Legacy v1 Deck Visuals (still supported) ----------

export const KineticHookVisualSchema = z.object({
  type: z.literal('kinetic_hook'),
  kicker: z.string().optional(),
  headline: z.string().min(1),
  highlightWord: z.string().optional(),
  subtext: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const HeadlineCardVisualSchema = z.object({
  type: z.literal('headline_card'),
  source: z.string().min(1),
  date: z.string().min(1),
  headline: z.string().min(1),
  highlightPhrase: z.string().optional(),
  summary: z.string().optional(),
  badge: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const BigStatVisualSchema = z.object({
  type: z.literal('big_stat'),
  label: z.string().min(1),
  prefix: z.string().optional(),
  value: z.number(),
  suffix: z.string().optional(),
  decimals: z.number().int().min(0).max(3).optional(),
  comparison: z.string().optional(),
  icon: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const MetricChartPointSchema = z.object({
  label: z.string().min(1),
  value: z.number(),
  highlight: z.boolean().optional(),
});

export const MetricChartVisualSchema = z.object({
  type: z.literal('metric_chart'),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  chartType: z.enum(['bar', 'line']),
  unitPrefix: z.string().optional(),
  unitSuffix: z.string().optional(),
  points: z.array(MetricChartPointSchema).min(2).max(10),
  callout: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const VersusSideSchema = z.object({
  name: z.string().min(1),
  tag: z.string().optional(),
  points: z.array(z.string().min(1)).min(1).max(5),
  accent: AccentColorSchema.optional(),
});

export const VersusSplitVisualSchema = z.object({
  type: z.literal('versus_split'),
  title: z.string().optional(),
  left: VersusSideSchema,
  right: VersusSideSchema,
});

export const TimelineStepSchema = z.object({
  stepNumber: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().min(1),
  icon: z.string().optional(),
});

export const TimelineStepsVisualSchema = z.object({
  type: z.literal('timeline_steps'),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  steps: z.array(TimelineStepSchema).min(2).max(4),
  accent: AccentColorSchema.optional(),
});

export const QuoteCardVisualSchema = z.object({
  type: z.literal('quote_card'),
  author: z.string().min(1),
  handle: z.string().min(1),
  role: z.string().optional(),
  quote: z.string().min(1),
  highlightPhrase: z.string().optional(),
  timestamp: z.string().optional(),
  metrics: z.string().optional(),
  verified: z.boolean().optional(),
  badgeText: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const TerminalLineSchema = z.object({
  text: z.string(),
  tone: z.enum(['normal', 'muted', 'accent', 'success', 'danger', 'warn']).optional(),
});

export const TerminalCardVisualSchema = z.object({
  type: z.literal('terminal_card'),
  windowTitle: z.string().min(1),
  command: z.string().optional(),
  lines: z.array(TerminalLineSchema).min(1).max(12),
  footerNote: z.string().optional(),
  accent: AccentColorSchema.optional(),
});

export const MediaCutVisualSchema = z.object({
  type: z.literal('media_cut'),
  src: z.string().min(1),
  caption: z.string().optional(),
  sourceCredit: z.string().optional(),
  zoom: z.enum(['in', 'out', 'none']).optional(),
  accent: AccentColorSchema.optional(),
});

export const VisualSchema = z.discriminatedUnion('type', [
  // Fireship v2, v4 & v5 raw/comedy/explainer primitives
  FullBleedVisualSchema,
  RawVersusVisualSchema,
  AnnotatedChartVisualSchema,
  RealXPostVisualSchema,
  CrtCompositeVisualSchema,
  PunchTitleVisualSchema,
  WebEvidenceVisualSchema,
  FlowDiagramVisualSchema,
  KineticSlamVisualSchema,
  MemeTemplateVisualSchema,
  VideoClipVisualSchema,
  UiZoomVisualSchema,
  LogoSlamVisualSchema,
  HeadlineStackVisualSchema,
  CollageVisualSchema,
  ReactionCutVisualSchema,
  WhiteboardVisualSchema,
  // Legacy v1 cards
  KineticHookVisualSchema,
  HeadlineCardVisualSchema,
  BigStatVisualSchema,
  MetricChartVisualSchema,
  VersusSplitVisualSchema,
  TimelineStepsVisualSchema,
  QuoteCardVisualSchema,
  TerminalCardVisualSchema,
  MediaCutVisualSchema,
]);

export type SceneVisual = z.infer<typeof VisualSchema>;

export const VoiceToneSchema = z.enum([
  'hook',
  'punchy',
  'deadpan',
  'sarcastic',
  'hype',
  'twist',
  'takeaway',
  'neutral',
]);

export type VoiceTone = z.infer<typeof VoiceToneSchema>;

export const StageTransitionSchema = z.enum([
  'whip_left',
  'whip_up',
  'pop_in',
  'zoom_punch',
  'hard_cut',
]);

export type StageTransitionType = z.infer<typeof StageTransitionSchema>;

export const BeatSchema = z.object({
  id: z.string().optional(),
  atWord: z.string().optional(),
  wordOccurrence: z.number().int().min(1).default(1),
  atFrac: z.number().min(0).max(0.95).optional(),
  transition: StageTransitionSchema.default('hard_cut'),
  sfx: SfxNameSchema.default('none'),
  visual: VisualSchema,
  overlays: z.array(OverlaySchema).default([]),
});

export type Beat = z.infer<typeof BeatSchema>;

export const SceneSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]+$/i, 'Scene id must be alphanumeric/hyphen/underscore'),
  narration: z.string().min(1),
  /** Optional phonetic spelling fed only to TTS while keeping clean `narration` for QA/display. */
  ttsText: z.string().optional(),
  tone: VoiceToneSchema.default('punchy'),
  voiceDirection: z.string().optional(),
  transition: StageTransitionSchema.default('pop_in'),
  pauseAfterMs: z.number().int().min(0).max(3000).default(200),
  musicDrop: z.boolean().default(false),
  sfx: SfxNameSchema.default('none'),
  accent: AccentColorSchema.optional(),
  visual: VisualSchema,
  overlays: z.array(OverlaySchema).default([]),
  // v5 Word-Bound Beats: lets a single multi-sentence narration chunk drive 2-6 rapid visual cuts!
  beats: z.array(BeatSchema).optional(),
});

export type Scene = z.infer<typeof SceneSchema>;

export const EpisodeSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase kebab-case'),
  title: z.string().min(1),
  style: z.enum(['fireship', 'deck']).default('fireship'),
  showCaptions: z.boolean().default(false),
  channelTag: z.string().default('TECH BRIEF'),
  fps: z.number().int().min(24).max(60).default(30),
  voice: z
    .object({
      model: z.enum(['qwen3', 'kokoro']).default('qwen3'),
      voiceId: z.string().default('Aiden'),
      speed: z.number().min(0.75).max(1.4).default(1.08),
      baseDirection: z
        .string()
        .default(
          'Speak like a sharp, charismatic American tech YouTuber with punchy dynamic energy, crisp enunciation, and witty insider timing.'
        ),
    })
    .default({
      model: 'qwen3',
      voiceId: 'Aiden',
      speed: 1.08,
      baseDirection:
        'Speak like a sharp, charismatic American tech YouTuber with punchy dynamic energy, crisp enunciation, and witty insider timing.',
    }),
  music: z
    .object({
      track: z.string().default('dark-pulse.wav'),
      volume: z.number().min(0).max(0.5).default(0.11),
    })
    .default({
      track: 'dark-pulse.wav',
      volume: 0.11,
    }),
  scenes: z.array(SceneSchema).min(1),
});

export type Episode = z.infer<typeof EpisodeSchema>;

export const SceneTimingSchema = z.object({
  id: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
  durationMs: z.number().positive(),
  speechEndMs: z.number().positive(),
});

export type SceneTiming = z.infer<typeof SceneTimingSchema>;

export const TimingFileSchema = z.object({
  slug: z.string(),
  hasVoiceover: z.boolean(),
  voiceoverFile: z.string().nullable(),
  totalDurationMs: z.number().positive(),
  scenes: z.array(SceneTimingSchema).min(1),
});

export type TimingFile = z.infer<typeof TimingFileSchema>;

export const TimedWordSchema = z.object({
  word: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
});

export type TimedWord = z.infer<typeof TimedWordSchema>;

export const WordsFileSchema = z.object({
  words: z.array(TimedWordSchema),
});

export type WordsFile = z.infer<typeof WordsFileSchema>;

export function estimateTimingFromEpisode(episode: Episode): TimingFile {
  const wordsPerMinute = 170 * episode.voice.speed;
  const msPerWord = 60000 / wordsPerMinute;

  let cursorMs = 0;
  const scenes: SceneTiming[] = episode.scenes.map((scene) => {
    const wordCount = Math.max(2, scene.narration.trim().split(/\s+/).length);
    const speechDurationMs = Math.max(1300, Math.round(wordCount * msPerWord));
    const startMs = cursorMs;
    const speechEndMs = startMs + speechDurationMs;
    const endMs = speechEndMs + scene.pauseAfterMs;
    cursorMs = endMs;

    return {
      id: scene.id,
      startMs,
      endMs,
      durationMs: endMs - startMs,
      speechEndMs,
    };
  });

  return {
    slug: episode.slug,
    hasVoiceover: false,
    voiceoverFile: null,
    totalDurationMs: Math.max(1000, cursorMs),
    scenes,
  };
}

export function estimateWordsFromTiming(
  episode: Episode,
  timing: TimingFile
): WordsFile {
  const words: TimedWord[] = [];
  const timingMap = new Map(timing.scenes.map((s) => [s.id, s]));

  for (const scene of episode.scenes) {
    const t = timingMap.get(scene.id);
    if (!t) continue;
    const tokens = scene.narration.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    const totalChars = tokens.reduce((sum, w) => sum + Math.max(2, w.length), 0);
    const speechMs = Math.max(200, t.speechEndMs - t.startMs);
    let cursor = t.startMs;

    for (const token of tokens) {
      const weight = Math.max(2, token.length) / totalChars;
      const dur = Math.round(speechMs * weight);
      const startMs = cursor;
      const endMs = Math.min(t.speechEndMs, cursor + dur);
      words.push({word: token, startMs, endMs});
      cursor = endMs;
    }
  }

  return {words};
}
