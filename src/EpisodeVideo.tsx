import React, {useMemo} from 'react';
import {Audio} from '@remotion/media';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {
  AccentColor,
  Episode,
  SceneOverlay,
  SceneTiming,
  SceneVisual,
  SfxName,
  StageTransitionType,
  TimedWord,
  TimingFile,
  WordsFile,
} from './schema/episode';
import {BackgroundCanvas} from './components/BackgroundCanvas';
import {CaptionsOverlay} from './components/CaptionsOverlay';
import {OverlaysLayer} from './components/OverlaysLayer';
import {SceneTransition} from './components/SceneTransition';
import {LivingStageBackdrop, StageTransition} from './components/StageCanvas';
import {SceneRenderer} from './components/scenes/SceneRenderer';

export type EpisodeVideoProps = {
  episodeSlug: string;
  episode: Episode | null;
  timing: TimingFile | null;
  words: WordsFile | null;
};

type ScheduledScene = {
  index: number;
  scene: Episode['scenes'][number];
  timing: SceneTiming;
  fromFrame: number;
  durationInFrames: number;
  accent?: AccentColor;
};

type ScheduledBeat = {
  key: string;
  label: string;
  fromFrame: number;
  durationInFrames: number;
  transition: StageTransitionType;
  sfx: SfxName;
  visual: SceneVisual;
  overlays: SceneOverlay[];
  accent?: AccentColor;
};

const RAW_SCENE_TYPES = new Set([
  'full_bleed',
  'raw_versus',
  'annotated_chart',
  'real_x_post',
  'crt_composite',
  'punch_title',
  'web_evidence',
  'flow_diagram',
  'kinetic_slam',
  'meme_template',
  'video_clip',
  'ui_zoom',
  'logo_slam',
  'headline_stack',
  'collage',
  'reaction_cut',
  'whiteboard',
]);

const STAGE_OVERLAP_FRAMES = 5;

function cleanToken(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Resolves a beat's start frame inside a scene by matching `atWord` against
 * exact Whisper `words.json` timestamps (voice-first editing!), with clean
 * fallback to `atFrac` or even spacing.
 */
function resolveWordStartMs(
  targetWord: string | undefined,
  occurrence: number,
  fallbackFrac: number,
  sceneTiming: SceneTiming,
  sceneWords: TimedWord[]
): number {
  if (targetWord && sceneWords.length > 0) {
    const needle = cleanToken(targetWord);
    if (needle.length > 0) {
      let seen = 0;
      for (const w of sceneWords) {
        const hay = cleanToken(w.word);
        if (hay === needle || (needle.length >= 4 && hay.includes(needle))) {
          seen++;
          if (seen >= occurrence) {
            // Cut ~60ms early so the visual hits right as the consonant lands
            return Math.max(sceneTiming.startMs, w.startMs - 60);
          }
        }
      }
    }
  }
  const speechDur = Math.max(200, sceneTiming.speechEndMs - sceneTiming.startMs);
  return Math.round(sceneTiming.startMs + speechDur * fallbackFrac);
}

export const EpisodeVideo: React.FC<EpisodeVideoProps> = ({
  episode,
  timing,
  words,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const scheduledScenes = useMemo<ScheduledScene[]>(() => {
    if (!episode || !timing) return [];
    const timingMap = new Map(timing.scenes.map((t) => [t.id, t]));

    return episode.scenes.map((scene, index) => {
      const t = timingMap.get(scene.id) ?? {
        id: scene.id,
        startMs: index * 3000,
        endMs: (index + 1) * 3000,
        durationMs: 3000,
        speechEndMs: (index + 1) * 3000 - 110,
      };

      const fromFrame = Math.round((t.startMs / 1000) * fps);
      const nextEndFrame = Math.round((t.endMs / 1000) * fps);
      const durFrames = Math.max(12, nextEndFrame - fromFrame);
      const visualAccent =
        'accent' in scene.visual ? scene.visual.accent : undefined;

      return {
        index,
        scene,
        timing: t,
        fromFrame,
        durationInFrames: durFrames,
        accent: scene.accent ?? visualAccent,
      };
    });
  }, [episode, timing, fps]);

  // Expand scenes into word-bound visual beats (v5) while keeping single-visual scenes 100% compatible
  const scheduledBeats = useMemo<ScheduledBeat[]>(() => {
    const allWords = words?.words ?? [];
    const beatsOut: ScheduledBeat[] = [];

    for (const item of scheduledScenes) {
      const {scene, timing: st, fromFrame, durationInFrames: sceneDur, accent} = item;
      const sceneEndFrame = fromFrame + sceneDur;

      if (!scene.beats || scene.beats.length === 0) {
        beatsOut.push({
          key: scene.id,
          label: `${item.index + 1}. ${scene.id} (${scene.visual.type})`,
          fromFrame,
          durationInFrames: sceneDur,
          transition: scene.transition,
          sfx: scene.sfx,
          visual: scene.visual,
          overlays: scene.overlays,
          accent,
        });
        continue;
      }

      // Filter words belonging to this scene's window
      const sceneWords = allWords.filter(
        (w) => w.startMs >= st.startMs - 80 && w.startMs <= st.endMs + 40
      );

      // Lead visual covers [fromFrame .. firstBeatStart], then each beat takes over on its exact word!
      const rawPoints: Array<{
        key: string;
        label: string;
        startFrame: number;
        transition: StageTransitionType;
        sfx: SfxName;
        visual: SceneVisual;
        overlays: SceneOverlay[];
      }> = [];

      const firstBeatStartsAtZero =
        scene.beats[0].atFrac === 0 && !scene.beats[0].atWord;

      if (!firstBeatStartsAtZero) {
        rawPoints.push({
          key: `${scene.id}__lead`,
          label: `${item.index + 1}.0 ${scene.id} (${scene.visual.type})`,
          startFrame: fromFrame,
          transition: scene.transition,
          sfx: scene.sfx,
          visual: scene.visual,
          overlays: scene.overlays,
        });
      }

      scene.beats.forEach((b, bIdx) => {
        const defaultFrac = (bIdx + (firstBeatStartsAtZero ? 0 : 1)) / (scene.beats!.length + (firstBeatStartsAtZero ? 0 : 1));
        const startMs = resolveWordStartMs(
          b.atWord,
          b.wordOccurrence ?? 1,
          b.atFrac ?? defaultFrac,
          st,
          sceneWords
        );
        const startF = Math.min(
          sceneEndFrame - 10,
          Math.max(fromFrame, Math.round((startMs / 1000) * fps))
        );
        rawPoints.push({
          key: `${scene.id}__b${bIdx + 1}_${b.id ?? b.visual.type}`,
          label: `${item.index + 1}.${bIdx + 1} ${b.id ?? b.atWord ?? b.visual.type}`,
          startFrame: startF,
          transition: b.transition,
          sfx: b.sfx,
          visual: b.visual,
          overlays: b.overlays,
        });
      });

      // Ensure strictly increasing frames with minimum 10-frame (0.33s) beat visibility
      rawPoints.sort((a, b) => a.startFrame - b.startFrame);
      for (let k = 1; k < rawPoints.length; k++) {
        if (rawPoints[k].startFrame < rawPoints[k - 1].startFrame + 10) {
          rawPoints[k].startFrame = Math.min(
            sceneEndFrame - 8,
            rawPoints[k - 1].startFrame + 10
          );
        }
      }

      for (let k = 0; k < rawPoints.length; k++) {
        const cur = rawPoints[k];
        const nextStart = k < rawPoints.length - 1 ? rawPoints[k + 1].startFrame : sceneEndFrame;
        const dur = Math.max(8, nextStart - cur.startFrame);
        beatsOut.push({
          key: cur.key,
          label: cur.label,
          fromFrame: cur.startFrame,
          durationInFrames: dur,
          transition: cur.transition,
          sfx: cur.sfx,
          visual: cur.visual,
          overlays: cur.overlays,
          accent,
        });
      }
    }

    return beatsOut;
  }, [scheduledScenes, words, fps]);

  if (!episode || !timing) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#111216',
          color: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 36,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        Loading episode data...
      </AbsoluteFill>
    );
  }

  let activeIdx = 0;
  for (let i = 0; i < scheduledScenes.length; i++) {
    if (frame >= scheduledScenes[i].fromFrame) {
      activeIdx = i;
    }
  }
  const activeScene = scheduledScenes[activeIdx] ?? scheduledScenes[0];
  const isFireshipMode = episode.style === 'fireship';

  const musicVolume = (f: number) => {
    const base = episode.music.volume;
    const fadeIn = interpolate(f, [0, Math.round(fps * 0.6)], [0, base], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - Math.round(fps * 1.6)), durationInFrames],
      [base, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
    );
    let vol = Math.min(fadeIn, fadeOut);

    let sIdx = 0;
    for (let i = 0; i < scheduledScenes.length; i++) {
      if (f >= scheduledScenes[i].fromFrame) sIdx = i;
    }
    const item = scheduledScenes[sIdx];
    if (item) {
      const localF = f - item.fromFrame;
      if (item.scene.musicDrop) {
        const dropDown = interpolate(localF, [0, 5], [1, 0.03], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const dropUp = interpolate(
          localF,
          [Math.max(5, item.durationInFrames - 7), item.durationInFrames],
          [0.03, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
        );
        vol *= Math.max(dropDown, dropUp);
      } else if (item.scene.tone === 'twist' && localF < Math.round(fps * 1.4)) {
        const duck = interpolate(
          localF,
          [0, 5, Math.round(fps * 1.0), Math.round(fps * 1.4)],
          [1, 0.22, 0.22, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
        );
        vol *= duck;
      } else if (item.scene.tone === 'hook' || item.scene.tone === 'hype') {
        vol *= 1.15;
      } else if (item.scene.tone === 'deadpan') {
        vol *= 0.72;
      }
    }

    return Math.max(0, vol);
  };

  return (
    <AbsoluteFill style={{backgroundColor: '#0c0d11'}}>
      {isFireshipMode ? (
        <LivingStageBackdrop />
      ) : (
        <BackgroundCanvas
          accent={activeScene?.accent}
          channelTag={episode.channelTag}
          episodeTitle={episode.title}
          sceneIndex={activeIdx}
          totalScenes={scheduledScenes.length}
        />
      )}

      {episode.music.volume > 0 && (
        <Audio
          src={staticFile(`music/${episode.music.track}`)}
          loop
          volume={musicVolume}
        />
      )}

      {timing.hasVoiceover && timing.voiceoverFile && (
        <Audio
          src={staticFile(`episodes/${episode.slug}/${timing.voiceoverFile}`)}
          volume={1}
        />
      )}

      {/* Word-bound fast-cut beat sequences with overlap continuity */}
      {scheduledBeats.map((beat, idx) => {
        const isRawScene = RAW_SCENE_TYPES.has(beat.visual.type);
        const isFirst = idx === 0;
        const isLast = idx === scheduledBeats.length - 1;
        const nextBeat = scheduledBeats[idx + 1];
        const useOverlap =
          isRawScene &&
          !isLast &&
          nextBeat &&
          nextBeat.transition !== 'hard_cut';
        const visualDuration = useOverlap
          ? beat.durationInFrames + STAGE_OVERLAP_FRAMES
          : beat.durationInFrames;

        const sfxVol =
          beat.sfx === 'boom' || beat.sfx === 'vine_boom'
            ? 0.14
            : beat.sfx === 'riser' || beat.sfx === 'whoosh'
              ? 0.12
              : 0.14;

        return (
          <React.Fragment key={beat.key}>
            <Sequence
              from={beat.fromFrame}
              durationInFrames={visualDuration}
              name={beat.label}
            >
              {isRawScene ? (
                <StageTransition
                  transition={beat.transition}
                  durationInFrames={visualDuration}
                  overlapFrames={useOverlap ? STAGE_OVERLAP_FRAMES : 0}
                  isFirstScene={isFirst}
                  isLastScene={isLast}
                >
                  <SceneRenderer visual={beat.visual} accent={beat.accent} />
                </StageTransition>
              ) : (
                <SceneTransition durationInFrames={beat.durationInFrames}>
                  <SceneRenderer visual={beat.visual} accent={beat.accent} />
                </SceneTransition>
              )}
            </Sequence>

            <Sequence
              from={beat.fromFrame}
              durationInFrames={beat.durationInFrames}
              layout="none"
            >
              {beat.sfx !== 'none' && (
                <Audio
                  src={staticFile(`sfx/${beat.sfx}.wav`)}
                  volume={sfxVol}
                />
              )}
              <OverlaysLayer
                overlays={beat.overlays}
                sceneDurationInFrames={beat.durationInFrames}
              />
            </Sequence>
          </React.Fragment>
        );
      })}

      {episode.showCaptions && words && words.words.length > 0 && (
        <CaptionsOverlay words={words.words} accent={activeScene?.accent} />
      )}
    </AbsoluteFill>
  );
};
