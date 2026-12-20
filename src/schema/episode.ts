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
  'thud',
  'glitch',
  'chime',
  'none',
]);

export type SfxName = z.infer<typeof SfxNameSchema>;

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

export const SceneSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]+$/i, 'Scene id must be alphanumeric/hyphen/underscore'),
  narration: z.string().min(1),
  pauseAfterMs: z.number().int().min(0).max(2000).default(180),
  sfx: SfxNameSchema.default('whoosh'),
  accent: AccentColorSchema.optional(),
  visual: VisualSchema,
});

export type Scene = z.infer<typeof SceneSchema>;

export const EpisodeSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase kebab-case'),
  title: z.string().min(1),
  channelTag: z.string().default('STARTUP REPORT'),
  fps: z.number().int().min(24).max(60).default(30),
  voice: z
    .object({
      model: z.literal('kokoro').default('kokoro'),
      voiceId: z.string().default('am_michael'),
      speed: z.number().min(0.75).max(1.4).default(1.08),
    })
    .default({
      model: 'kokoro',
      voiceId: 'am_michael',
      speed: 1.08,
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

/**
 * Deterministic fallback timing estimator (~165 WPM) used for instant local
 * visual previews before Google Colab generates real Kokoro WAV durations.
 */
export function estimateTimingFromEpisode(episode: Episode): TimingFile {
  const wordsPerMinute = 165 * episode.voice.speed;
  const msPerWord = 60000 / wordsPerMinute;

  let cursorMs = 0;
  const scenes: SceneTiming[] = episode.scenes.map((scene) => {
    const wordCount = Math.max(3, scene.narration.trim().split(/\s+/).length);
    const speechDurationMs = Math.max(1800, Math.round(wordCount * msPerWord));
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

/**
 * Fallback word timestamps synthesized evenly across each scene's speech window
 * so captions work smoothly in local preview even before Whisper runs in Colab.
 */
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
