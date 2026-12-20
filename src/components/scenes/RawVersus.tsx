import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {RawVersusVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof RawVersusVisualSchema>;
};

export const RawVersus: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const leftSpring = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 260, mass: 0.65},
  });

  const rightStart = Math.round(visual.revealRightFrac * durationInFrames);
  const rightSpring = spring({
    frame: Math.max(0, frame - rightStart),
    fps,
    config: {damping: 14, stiffness: 260, mass: 0.65},
  });

  const renderSide = (
    side: Props['visual']['left'],
    anim: number,
    isLeft: boolean
  ) => {
    const src = side.image.startsWith('http')
      ? side.image
      : staticFile(side.image.replace(/^\/+/, ''));

    return (
      <div
        style={{
          flex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 44px',
          gap: 14,
          opacity: anim,
          transform: `translateY(${interpolate(anim, [0, 1], [44, 0])}px) scale(${interpolate(
            anim,
            [0, 1],
            [0.9, 1]
          )})`,
        }}
      >
        {side.kicker && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 46,
              fontWeight: 700,
              color: '#f8fafc',
              letterSpacing: '-0.02em',
              textAlign: 'center',
            }}
          >
            {side.kicker}
          </div>
        )}

        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 84,
            lineHeight: 1.0,
            color: side.titleColor,
            letterSpacing: '0.02em',
            textAlign: 'center',
          }}
        >
          {side.title}
        </div>

        {side.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 48,
              fontWeight: 700,
              color: '#ffffff',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {side.subtitle}
          </div>
        )}

        <Img
          src={src}
          style={{
            width: isLeft ? 580 : 480,
            height: isLeft ? 580 : 480,
            objectFit: 'contain',
            mixBlendMode: 'lighten',
            marginTop: 8,
          }}
        />
      </div>
    );
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#111216',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0 40px',
      }}
    >
      {renderSide(visual.left, leftSpring, true)}
      {renderSide(visual.right, rightSpring, false)}
    </AbsoluteFill>
  );
};
