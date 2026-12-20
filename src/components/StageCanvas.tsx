import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {StageTransitionType} from '../schema/episode';

/**
 * Tactile dark stage canvas that sits behind all Fireship scenes so the
 * black background never feels dead or flat — subtle drifting dot matrix,
 * faint moving ambient light pool, and ultra-light vignette.
 */
export const LivingStageBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const driftX = (frame * 0.45) % 48;
  const driftY = (frame * 0.25) % 48;
  const glowX = 24 + Math.sin(frame / 55) * 14;
  const glowY = 26 + Math.cos(frame / 70) * 12;

  return (
    <AbsoluteFill style={{backgroundColor: '#0c0d11', overflow: 'hidden'}}>
      {/* Faint drifting dot-matrix texture */}
      <div
        style={{
          position: 'absolute',
          inset: -48,
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.085) 1.5px, transparent 1.5px)',
          backgroundSize: '48px 48px',
          transform: `translate3d(${driftX}px, ${driftY}px, 0)`,
        }}
      />

      {/* Subtle breathing ambient studio light */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `
            radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255, 79, 94, 0.09) 0%, transparent 45%),
            radial-gradient(circle at ${100 - glowX}% ${100 - glowY}%, rgba(56, 189, 248, 0.08) 0%, transparent 48%)
          `,
        }}
      />

      {/* Soft cinematic edge vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at center, transparent 54%, rgba(0, 0, 0, 0.65) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Gives every Fireship scene the physical "shifting on a dark canvas" feel:
 * snappy spring whip-in / pop-in / zoom-punch entrance + crisp slide-out exit
 * right before the next cut takes the stage.
 */
export const StageTransition: React.FC<{
  transition: StageTransitionType;
  durationInFrames: number;
  children: React.ReactNode;
}> = ({transition, durationInFrames, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  if (transition === 'hard_cut') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const enter = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 280, mass: 0.62},
  });

  const exitWindow = 6;
  const exitStart = Math.max(1, durationInFrames - exitWindow);
  const exitProgress = interpolate(
    frame,
    [exitStart, durationInFrames],
    [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
  );

  let transform = 'none';
  let opacity = Math.min(1, enter * 2.2) * (1 - exitProgress * 0.75);

  if (transition === 'whip_left') {
    const inX = interpolate(enter, [0, 1], [160, 0]);
    const outX = interpolate(exitProgress, [0, 1], [0, -110]);
    const scale = interpolate(enter, [0, 1], [0.95, 1]);
    transform = `translate3d(${inX + outX}px, 0, 0) scale(${scale})`;
  } else if (transition === 'whip_up') {
    const inY = interpolate(enter, [0, 1], [120, 0]);
    const outY = interpolate(exitProgress, [0, 1], [0, -80]);
    const scale = interpolate(enter, [0, 1], [0.95, 1]);
    transform = `translate3d(0, ${inY + outY}px, 0) scale(${scale})`;
  } else if (transition === 'zoom_punch') {
    const inS = interpolate(enter, [0, 1], [1.14, 1]);
    const outS = interpolate(exitProgress, [0, 1], [1, 0.94]);
    transform = `scale(${inS * outS})`;
  } else {
    // pop_in (tactile floating stage card pop)
    const inS = interpolate(enter, [0, 1], [0.91, 1]);
    const outS = interpolate(exitProgress, [0, 1], [1, 0.96]);
    const inY = interpolate(enter, [0, 1], [36, 0]);
    transform = `translate3d(0, ${inY}px, 0) scale(${inS * outS})`;
  }

  return (
    <AbsoluteFill
      style={{
        transform,
        opacity: Math.max(0, Math.min(1, opacity)),
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
