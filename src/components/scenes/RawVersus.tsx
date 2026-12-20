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
    config: {damping: 13, stiffness: 280, mass: 0.6},
  });

  const dividerGrow = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: {damping: 18, stiffness: 220, mass: 0.7},
  });

  const renderSide = (
    side: Props['visual']['left'],
    anim: number,
    isLeft: boolean
  ) => {
    const src = side.image.startsWith('http')
      ? side.image
      : staticFile(side.image.replace(/^\/+/, ''));

    // Continuous living motion: small doge shivers subtly, buff doge flex-pulses
    const idleTransform = isLeft
      ? `translateX(${Math.sin(frame * 1.4) * 2.5}px) translateY(${Math.cos(frame * 0.4) * 4}px)`
      : `scale(${1 + Math.sin(frame * 0.25) * 0.032}) translateY(${Math.sin(frame * 0.18) * -6}px)`;

    return (
      <div
        style={{
          flex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '54px 44px',
          gap: 12,
          position: 'relative',
          opacity: anim,
          transform: `translateY(${interpolate(anim, [0, 1], [48, 0])}px) scale(${interpolate(
            anim,
            [0, 1],
            [0.88, 1]
          )})`,
        }}
      >
        {/* Subtle spotlight pool behind each side */}
        <div
          style={{
            position: 'absolute',
            width: 560,
            height: 560,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${side.titleColor}24 0%, transparent 68%)`,
            bottom: 80,
            pointerEvents: 'none',
          }}
        />

        {side.kicker && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 44,
              fontWeight: 700,
              color: '#e2e8f0',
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
            fontSize: 88,
            lineHeight: 1.0,
            color: side.titleColor,
            letterSpacing: '0.02em',
            textAlign: 'center',
            textShadow: `0 6px 28px ${side.titleColor}44`,
          }}
        >
          {side.title}
        </div>

        {side.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 44,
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
            width: isLeft ? 500 : 580,
            height: isLeft ? 500 : 580,
            objectFit: 'contain',
            mixBlendMode: 'lighten',
            transform: idleTransform,
            marginTop: 4,
          }}
        />
      </div>
    );
  };

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0 40px',
      }}
    >
      {renderSide(visual.left, leftSpring, true)}

      {/* Snappy vertical divider + VS stamp */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '12%',
          bottom: '12%',
          width: 3,
          background:
            'linear-gradient(180deg, transparent, rgba(255,255,255,0.28), transparent)',
          transform: `translateX(-50%) scaleY(${dividerGrow})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) scale(${dividerGrow}) rotate(-6deg)`,
          backgroundColor: '#ff4f5e',
          color: '#000000',
          fontFamily: FONTS.display,
          fontSize: 52,
          padding: '8px 24px',
          borderRadius: 0,
          border: '4px solid #000000',
          boxShadow: '8px 8px 0 #000000',
          zIndex: 12,
        }}
      >
        VS
      </div>

      {renderSide(visual.right, rightSpring, false)}
    </AbsoluteFill>
  );
};
