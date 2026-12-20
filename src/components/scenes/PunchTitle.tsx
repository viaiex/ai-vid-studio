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
import type {PunchTitleVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';
import {ReportBug} from './FullBleed';

type Props = {
  visual: z.infer<typeof PunchTitleVisualSchema>;
};

export const PunchTitle: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const slam = spring({
    frame,
    fps,
    config: {damping: 13, stiffness: 320, mass: 0.6},
  });

  const heroZoom = interpolate(
    frame,
    [0, Math.max(1, durationInFrames)],
    [0.98, 1.08]
  );

  const resolvedHero = visual.heroImage
    ? visual.heroImage.startsWith('http')
      ? visual.heroImage
      : staticFile(visual.heroImage.replace(/^\/+/, ''))
    : null;

  const shakeDecay = Math.exp(-frame * 0.22);
  const shakeX = Math.sin(frame * 3.1) * 10 * shakeDecay;
  const shakeY = Math.cos(frame * 3.7) * 8 * shakeDecay;
  const ringScale = 0.85 + Math.sin(frame / 14) * 0.08;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: resolvedHero ? 'flex-end' : 'center',
        paddingBottom: resolvedHero ? 100 : 0,
        overflow: 'hidden',
        transform: `translate(${shakeX}px, ${shakeY}px)`,
      }}
    >
      {/* Subtle animated concentric energy pulse behind punch title */}
      <div
        style={{
          position: 'absolute',
          width: 920,
          height: 920,
          borderRadius: '50%',
          border: `2px solid ${visual.headlineColor}28`,
          transform: `scale(${ringScale})`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 620,
          height: 620,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${visual.headlineColor}22 0%, transparent 68%)`,
          transform: `scale(${ringScale * 1.1})`,
          pointerEvents: 'none',
        }}
      />
      {resolvedHero && (
        <Img
          src={resolvedHero}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            mixBlendMode: 'lighten',
            transform: `scale(${heroZoom})`,
          }}
        />
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 80px',
          gap: 16,
          transform: `scale(${interpolate(slam, [0, 1], [1.26, 1])})`,
          opacity: Math.min(1, slam * 2),
        }}
      >
        {visual.kicker && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#cbd5e1',
            }}
          >
            {visual.kicker}
          </div>
        )}

        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 136,
            lineHeight: 0.96,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            color: visual.headlineColor,
            textShadow: '0 10px 36px rgba(0, 0, 0, 0.85)',
          }}
        >
          {visual.headline}
        </div>

        {visual.subline && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 38,
              fontWeight: 700,
              color: '#e2e8f0',
              maxWidth: 1180,
            }}
          >
            {visual.subline}
          </div>
        )}
      </div>

      {visual.reportBadge && <ReportBug />}
    </AbsoluteFill>
  );
};
