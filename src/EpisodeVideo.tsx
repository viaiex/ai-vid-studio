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
import {SceneTransition} from './components/SceneTransition';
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
        speechEndMs: (index + 1) * 3000 - 180,
      };

      const fromFrame = Math.round((t.startMs / 1000) * fps);
      const nextEndFrame = Math.round((t.endMs / 1000) * fps);
      const durFrames = Math.max(15, nextEndFrame - fromFrame);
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
          backgroundColor: '#090b10',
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

  // Find currently active scene for top HUD counter & ambient accent glow
  let activeIdx = 0;
  for (let i = 0; i < scheduled.length; i++) {
    if (frame >= scheduled[i].fromFrame) {
      activeIdx = i;
    }
  }
  const activeScene = scheduled[activeIdx] ?? scheduled[0];

  const musicVolume = (f: number) => {
    const base = episode.music.volume;
    const fadeIn = interpolate(f, [0, fps], [0, base], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - fps * 1.5), durationInFrames],
      [base, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
    );
    return Math.min(fadeIn, fadeOut);
  };

  return (
    <AbsoluteFill>
      {/* Background canvas & HUD */}
      <BackgroundCanvas
        accent={activeScene?.accent}
        channelTag={episode.channelTag}
        episodeTitle={episode.title}
        sceneIndex={activeIdx}
        totalScenes={scheduled.length}
      />

      {/* Background ambient synthwave/lo-fi music bed */}
      {episode.music.volume > 0 && (
        <Audio
          src={staticFile(`music/${episode.music.track}`)}
          loop
          volume={musicVolume}
        />
      )}

      {/* Master Voiceover (added automatically once Colab generates voiceover.wav) */}
      {timing.hasVoiceover && timing.voiceoverFile && (
        <Audio
          src={staticFile(`episodes/${episode.slug}/${timing.voiceoverFile}`)}
          volume={1}
        />
      )}

      {/* Scene visuals + transition SFX */}
      {scheduled.map((item) => (
        <Sequence
          key={item.scene.id}
          from={item.fromFrame}
          durationInFrames={item.durationInFrames}
          name={`${item.index + 1}. ${item.scene.id} (${item.scene.visual.type})`}
        >
          {item.scene.sfx !== 'none' && (
            <Audio
              src={staticFile(`sfx/${item.scene.sfx}.wav`)}
              volume={0.28}
            />
          )}

          <SceneTransition durationInFrames={item.durationInFrames}>
            <SceneRenderer visual={item.scene.visual} accent={item.accent} />
          </SceneTransition>
        </Sequence>
      ))}

      {/* Word-highlighted bottom captions */}
      {words && words.words.length > 0 && (
        <CaptionsOverlay words={words.words} accent={activeScene?.accent} />
      )}
    </AbsoluteFill>
  );
};
