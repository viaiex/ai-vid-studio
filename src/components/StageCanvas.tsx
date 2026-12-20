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
 * Physical "shifting on a dark canvas" stage transition with ZERO black-flash gaps:
 * - Incoming scene snaps in at full visibility within 2 frames (never fading from blank black).
 * - Outgoing scene stays fully opaque until the overlap tail, then slides cleanly behind the
 *   next incoming scene as it takes the stage.
 */
export const StageTransition: React.FC<{
  transition: StageTransitionType;
  durationInFrames: number;
  overlapFrames?: number;
  isFirstScene?: boolean;
  isLastScene?: boolean;
  children: React.ReactNode;
}> = ({
  transition,
  durationInFrames,
  overlapFrames = 5,
  isFirstScene = false,
  isLastScene = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  if (transition === 'hard_cut') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const enter = spring({
    frame,
    fps,
    config: {damping: 17, stiffness: 320, mass: 0.56},
  });

  // Exit only occurs during the overlap window where the next scene is already entering above us
  const exitWindow = isLastScene ? 0 : Math.max(0, overlapFrames);
  const exitStart = Math.max(1, durationInFrames - exitWindow);
  const exitProgress =
    exitWindow > 0
      ? interpolate(frame, [exitStart, durationInFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  // First scene starts visible right away (no dark frame 0); subsequent scenes snap to 1 in 2 frames
  const enterOpacity = isFirstScene
    ? 1
    : interpolate(frame, [0, 2], [0.65, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const exitOpacity = exitWindow > 0 ? 1 - exitProgress * 0.45 : 1;

  let transform = 'none';

  if (transition === 'whip_left') {
    const inX = interpolate(enter, [0, 1], [150, 0]);
    const outX = interpolate(exitProgress, [0, 1], [0, -140]);
    const scale = interpolate(enter, [0, 1], [0.96, 1]);
    transform = `translate3d(${inX + outX}px, 0, 0) scale(${scale})`;
  } else if (transition === 'whip_up') {
    const inY = interpolate(enter, [0, 1], [110, 0]);
    const outY = interpolate(exitProgress, [0, 1], [0, -90]);
    const scale = interpolate(enter, [0, 1], [0.96, 1]);
    transform = `translate3d(0, ${inY + outY}px, 0) scale(${scale})`;
  } else if (transition === 'zoom_punch') {
    const inS = interpolate(enter, [0, 1], [1.11, 1]);
    const outS = interpolate(exitProgress, [0, 1], [1, 0.95]);
    transform = `scale(${inS * outS})`;
  } else {
    // pop_in (tactile floating stage card pop)
    const inS = interpolate(enter, [0, 1], [0.93, 1]);
    const outS = interpolate(exitProgress, [0, 1], [1, 0.96]);
    const inY = interpolate(enter, [0, 1], [30, 0]);
    transform = `translate3d(0, ${inY}px, 0) scale(${inS * outS})`;
  }

  return (
    <AbsoluteFill
      style={{
        transform,
        opacity: Math.max(0, Math.min(1, enterOpacity * exitOpacity)),
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
