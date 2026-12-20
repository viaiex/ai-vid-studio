import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SPRING_SNAPPY} from '../theme/tokens';

export const SceneTransition: React.FC<{
  durationInFrames: number;
  children: React.ReactNode;
}> = ({durationInFrames, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: SPRING_SNAPPY,
  });

  const exitStart = Math.max(1, durationInFrames - 7);
  const exitOpacity = interpolate(
    frame,
    [exitStart, durationInFrames],
    [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
  );

  // Subtle Fireship-style continuous micro-zoom to keep frames alive
  const driftScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.022], {
    extrapolateRight: 'clamp',
  });

  const enterScale = interpolate(enter, [0, 1], [0.955, 1]);
  const enterY = interpolate(enter, [0, 1], [26, 0]);
  const opacity = Math.min(enter, exitOpacity);

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '106px 96px 150px 96px',
        opacity,
        transform: `translateY(${enterY}px) scale(${enterScale * driftScale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
