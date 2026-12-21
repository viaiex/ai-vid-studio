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
import type {LogoSlamVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof LogoSlamVisualSchema>;
};

/**
 * High-contrast brand/company logo showcase (`single`, `versus`, or `wall`).
 * Uses a vibrant geometric studio backdrop so logo beats feel punchy & full,
 * never floating on empty dead black.
 */
export const LogoSlam: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolveSrc = (s: string) =>
    s.startsWith('http') ? s : staticFile(s.replace(/^\/+/, ''));

  const bgShift = (frame * 1.4) % 80;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: visual.bgTint,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 80px',
        gap: 36,
      }}
    >
      {/* Dynamic halftone / grid texture so background is never flat black */}
      <AbsoluteFill
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 45%, rgba(255,255,255,0.16) 0%, transparent 62%),
            linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px),
            linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)
          `,
          backgroundSize: '100% 100%, 80px 80px, 80px 80px',
          backgroundPosition: `0 0, ${bgShift}px ${bgShift}px, ${bgShift}px ${bgShift}px`,
        }}
      />

      {visual.headline && (
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            fontFamily: FONTS.display,
            fontSize: 82,
            color: '#ffffff',
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
            WebkitTextStroke: '8px #000000',
            paintOrder: 'stroke fill',
            textShadow: '0 10px 0 #000000',
            textAlign: 'center',
          }}
        >
          {visual.headline}
        </div>
      )}

      {/* Single / Versus / Wall layouts */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: visual.mode === 'versus' ? 64 : 36,
          width: '100%',
        }}
      >
        {visual.logos.map((logo, idx) => {
          const delay =
            visual.mode === 'single'
              ? 0
              : Math.min(idx * 6, Math.floor(durationInFrames * 0.45));
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: {damping: 13, stiffness: 290, mass: 0.58},
          });
          const tilt = idx % 2 === 0 ? -1.8 : 1.8;
          const cardW =
            visual.mode === 'single'
              ? 520
              : visual.mode === 'versus'
                ? 440
                : visual.logos.length <= 3
                  ? 420
                  : 340;
          const logoSize = visual.mode === 'single' ? 210 : visual.mode === 'versus' ? 170 : 120;

          return (
            <React.Fragment key={`${logo.label}-${idx}`}>
              <div
                style={{
                  width: cardW,
                  backgroundColor: '#11131a',
                  border: `6px solid ${logo.accentColor}`,
                  boxShadow: '16px 16px 0 #000000',
                  padding: '38px 28px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 24,
                  transform: `scale(${interpolate(pop, [0, 1], [1.22, 1])}) rotate(${tilt}deg)`,
                  opacity: Math.min(1, pop * 2.5),
                }}
              >
                <Img
                  src={resolveSrc(logo.src)}
                  style={{
                    width: logoSize,
                    height: logoSize,
                    objectFit: 'contain',
                  }}
                />
                <div
                  style={{
                    backgroundColor: logo.accentColor,
                    color: '#000000',
                    border: '4px solid #000000',
                    padding: '6px 24px',
                    fontFamily: FONTS.display,
                    fontSize: 44,
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                  }}
                >
                  {logo.label}
                </div>
              </div>

              {visual.mode === 'versus' && idx === 0 && (
                <div
                  style={{
                    backgroundColor: '#ff4f5e',
                    color: '#000000',
                    border: '6px solid #000000',
                    boxShadow: '10px 10px 0 #000000',
                    padding: '14px 28px',
                    fontFamily: FONTS.display,
                    fontSize: 72,
                    transform: 'rotate(-8deg)',
                  }}
                >
                  VS
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {visual.subline && (
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            backgroundColor: '#facc15',
            color: '#000000',
            border: '5px solid #000000',
            boxShadow: '10px 10px 0 #000000',
            padding: '10px 32px',
            fontFamily: FONTS.display,
            fontSize: 44,
            textTransform: 'uppercase',
            letterSpacing: '0.02em',
          }}
        >
          {visual.subline}
        </div>
      )}
    </AbsoluteFill>
  );
};
