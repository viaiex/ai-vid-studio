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
import type {KineticSlamVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof KineticSlamVisualSchema>;
};

/**
 * Beat-synced stacked kinetic typography slam for rapid 2-4s punch lines,
 * replacing static low-energy divider slides.
 */
export const KineticSlam: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const count = visual.lines.length;
  const stepFrames = Math.max(7, Math.floor((durationInFrames * 0.58) / count));
  const bgZoom = 1 + Math.min(0.08, (frame / Math.max(1, durationInFrames)) * 0.08);

  const resolvedBg = visual.bgImage
    ? visual.bgImage.startsWith('http')
      ? visual.bgImage
      : staticFile(visual.bgImage.replace(/^\/+/, ''))
    : null;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 72px',
        overflow: 'hidden',
        backgroundColor: '#141824',
      }}
    >
      {/* Textured geometric glow backdrop so kinetic slams never read as empty black void */}
      <AbsoluteFill
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 48%, ${visual.accentColor}2e 0%, transparent 62%),
            linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px),
            linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)
          `,
          backgroundSize: '100% 100%, 72px 72px, 72px 72px',
        }}
      />
      {resolvedBg && (
        <AbsoluteFill style={{overflow: 'hidden', opacity: 0.34}}>
          <Img
            src={resolvedBg}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'grayscale(35%) contrast(1.15)',
              transform: `scale(${bgZoom})`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* Subtle geometric accent frame */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          zIndex: 5,
        }}
      >
        {visual.kicker && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: '0.18em',
              color: '#cbd5e1',
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            {visual.kicker}
          </div>
        )}

        {visual.lines.map((line, idx) => {
          const start = idx * stepFrames;
          const pop = spring({
            frame: Math.max(0, frame - start),
            fps,
            config: {damping: 13, stiffness: 320, mass: 0.55},
          });
          const isAccent = idx === visual.accentLineIndex;
          const tilt = isAccent ? -1.8 : idx % 2 === 0 ? 0.6 : -0.6;
          const scale = interpolate(pop, [0, 1], [1.26, 1]);
          const ty = interpolate(pop, [0, 1], [34, 0]);

          if (isAccent) {
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: visual.accentColor,
                  color: '#000000',
                  border: '6px solid #000000',
                  boxShadow: '14px 14px 0 #000000',
                  padding: '14px 44px',
                  fontFamily: FONTS.display,
                  fontSize: count >= 4 ? 98 : 118,
                  lineHeight: 1.0,
                  letterSpacing: '0.03em',
                  textTransform: 'uppercase',
                  transform: `translateY(${ty}px) rotate(${tilt}deg) scale(${scale})`,
                  opacity: Math.min(1, pop * 2.5),
                  textAlign: 'center',
                }}
              >
                {line}
              </div>
            );
          }

          return (
            <div
              key={idx}
              style={{
                fontFamily: FONTS.display,
                fontSize: count >= 4 ? 96 : 114,
                lineHeight: 1.02,
                letterSpacing: '0.02em',
                color: '#ffffff',
                textTransform: 'uppercase',
                WebkitTextStroke: '10px #000000',
                paintOrder: 'stroke fill',
                textShadow: '0 10px 0 #000000',
                transform: `translateY(${ty}px) rotate(${tilt}deg) scale(${scale})`,
                opacity: Math.min(1, pop * 2.5),
                textAlign: 'center',
              }}
            >
              {line}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
