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
  SceneTiming,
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
]);

const STAGE_OVERLAP_FRAMES = 5;

export const EpisodeVideo: React.FC<EpisodeVideoProps> = ({
  episode,
  timing,
  words,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const scheduled = useMemo<ScheduledScene[]>(() => {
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
  for (let i = 0; i < scheduled.length; i++) {
    if (frame >= scheduled[i].fromFrame) {
      activeIdx = i;
    }
  }
  const activeScene = scheduled[activeIdx] ?? scheduled[0];
  const isFireshipMode = episode.style === 'fireship';

  // Dynamic music bed: fades cleanly, drops to near-silence on musicDrop/twist moments,
  // and subtly lifts energy on hook/hype beats so the track breathes with the story.
  const musicVolume = (f: number) => {
    const base = episode.music.volume;
    const fadeIn = interpolate(f, [0, Math.round(fps * 0.7)], [0, base], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - fps * 1.2), durationInFrames],
      [base, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
    );
    let vol = Math.min(fadeIn, fadeOut);

    // Find scene at frame `f`
    let sIdx = 0;
    for (let i = 0; i < scheduled.length; i++) {
      if (f >= scheduled[i].fromFrame) sIdx = i;
    }
    const item = scheduled[sIdx];
    if (item) {
      const localF = f - item.fromFrame;
      if (item.scene.musicDrop) {
        // Hard dramatic drop for the entire scene with smooth 6-frame fade down/up
        const dropDown = interpolate(localF, [0, 6], [1, 0.04], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const dropUp = interpolate(
          localF,
          [Math.max(6, item.durationInFrames - 8), item.durationInFrames],
          [0.04, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
        );
        vol *= Math.max(dropDown, dropUp);
      } else if (item.scene.tone === 'twist' && localF < Math.round(fps * 1.6)) {
        // Brief suspense duck on twist entry so the pivot line punches through
        const duck = interpolate(
          localF,
          [0, 5, Math.round(fps * 1.1), Math.round(fps * 1.6)],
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
      {/* Living dark stage backdrop in Fireship mode; deck chrome in legacy mode */}
      {isFireshipMode ? (
        <LivingStageBackdrop />
      ) : (
        <BackgroundCanvas
          accent={activeScene?.accent}
          channelTag={episode.channelTag}
          episodeTitle={episode.title}
          sceneIndex={activeIdx}
          totalScenes={scheduled.length}
        />
      )}

      {/* Dynamic looping background music bed */}
      {episode.music.volume > 0 && (
        <Audio
          src={staticFile(`music/${episode.music.track}`)}
          loop
          volume={musicVolume}
        />
      )}

      {/* Master Voiceover */}
      {timing.hasVoiceover && timing.voiceoverFile && (
        <Audio
          src={staticFile(`episodes/${episode.slug}/${timing.voiceoverFile}`)}
          volume={1}
        />
      )}

      {/* Fast-cut scene sequences with 5-frame stage overlap (ZERO black-flash gaps) */}
      {scheduled.map((item, idx) => {
        const isRawScene = RAW_SCENE_TYPES.has(item.scene.visual.type);
        const isFirst = idx === 0;
        const isLast = idx === scheduled.length - 1;
        const nextScene = scheduled[idx + 1];
        const useOverlap =
          isRawScene &&
          !isLast &&
          nextScene &&
          nextScene.scene.transition !== 'hard_cut';
        const visualDuration = useOverlap
          ? item.durationInFrames + STAGE_OVERLAP_FRAMES
          : item.durationInFrames;

        const sfxVol =
          item.scene.sfx === 'boom'
            ? 0.26
            : item.scene.sfx === 'riser' || item.scene.sfx === 'whoosh'
              ? 0.18
              : 0.2;

        return (
          <React.Fragment key={item.scene.id}>
            <Sequence
              from={item.fromFrame}
              durationInFrames={visualDuration}
              name={`${item.index + 1}. ${item.scene.id} (${item.scene.visual.type})`}
            >
              {isRawScene ? (
                <StageTransition
                  transition={item.scene.transition}
                  durationInFrames={visualDuration}
                  overlapFrames={useOverlap ? STAGE_OVERLAP_FRAMES : 0}
                  isFirstScene={isFirst}
                  isLastScene={isLast}
                >
                  <SceneRenderer
                    visual={item.scene.visual}
                    accent={item.accent}
                  />
                </StageTransition>
              ) : (
                <SceneTransition durationInFrames={item.durationInFrames}>
                  <SceneRenderer
                    visual={item.scene.visual}
                    accent={item.accent}
                  />
                </SceneTransition>
              )}
            </Sequence>

            {/* Keep SFX & timed overlays locked strictly to the scene's audio window */}
            <Sequence
              from={item.fromFrame}
              durationInFrames={item.durationInFrames}
              layout="none"
            >
              {item.scene.sfx !== 'none' && (
                <Audio
                  src={staticFile(`sfx/${item.scene.sfx}.wav`)}
                  volume={sfxVol}
                />
              )}
              <OverlaysLayer
                overlays={item.scene.overlays}
                sceneDurationInFrames={item.durationInFrames}
              />
            </Sequence>
          </React.Fragment>
        );
      })}

      {/* Bottom word-highlighted captions ONLY when explicitly opted in */}
      {episode.showCaptions && words && words.words.length > 0 && (
        <CaptionsOverlay words={words.words} accent={activeScene?.accent} />
      )}
    </AbsoluteFill>
  );
};
