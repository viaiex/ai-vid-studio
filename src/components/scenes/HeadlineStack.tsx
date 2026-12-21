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
import type {HeadlineStackVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof HeadlineStackVisualSchema>;
};

function renderHighlightedHeadline(headline: string, phrase?: string, color = '#facc15') {
  if (!phrase) return headline;
  const idx = headline.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) return headline;
  const before = headline.slice(0, idx);
  const hit = headline.slice(idx, idx + phrase.length);
  const after = headline.slice(idx + phrase.length);
  return (
    <>
      {before}
      <span
        style={{
          backgroundColor: color,
          color: '#000000',
          padding: '0 10px',
          boxDecorationBreak: 'clone',
        }}
      >
        {hit}
      </span>
      {after}
    </>
  );
}

/**
 * Cascading real press / news headline cards with animated neon highlighter sweeps,
 * filling the frame on a vibrant editorial paper/grid backdrop (zero empty black void).
 */
export const HeadlineStack: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedBg = visual.bgImage
    ? visual.bgImage.startsWith('http')
      ? visual.bgImage
      : staticFile(visual.bgImage.replace(/^\/+/, ''))
    : null;

  const count = visual.items.length;
  const stagger = Math.max(7, Math.floor((durationInFrames * 0.52) / count));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1b2030',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 96px',
        gap: 28,
      }}
    >
      {resolvedBg ? (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img
            src={resolvedBg}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(14px) brightness(0.42) saturate(1.15)',
              transform: 'scale(1.1)',
            }}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            backgroundImage: `
              radial-gradient(circle at 20% 20%, rgba(250,204,21,0.18), transparent 48%),
              radial-gradient(circle at 82% 80%, rgba(255,79,94,0.18), transparent 50%),
              linear-gradient(rgba(255,255,255,0.055) 2px, transparent 2px),
              linear-gradient(90deg, rgba(255,255,255,0.055) 2px, transparent 2px)
            `,
            backgroundSize: '100% 100%, 100% 100%, 64px 64px, 64px 64px',
          }}
        />
      )}

      {visual.kicker && (
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            backgroundColor: '#ff4f5e',
            color: '#000000',
            border: '4px solid #000000',
            boxShadow: '8px 8px 0 #000000',
            padding: '6px 24px',
            fontFamily: FONTS.mono,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}
        >
          {visual.kicker}
        </div>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 4,
          width: '100%',
          maxWidth: 1580,
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
        }}
      >
        {visual.items.map((item, idx) => {
          const start = idx * stagger;
          const pop = spring({
            frame: Math.max(0, frame - start),
            fps,
            config: {damping: 15, stiffness: 280, mass: 0.58},
          });
          const tilt = idx % 2 === 0 ? -1.1 : 1.1;
          const slideX = interpolate(pop, [0, 1], [idx % 2 === 0 ? -140 : 140, 0]);

          return (
            <div
              key={idx}
              style={{
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                border: '6px solid #000000',
                boxShadow: '16px 16px 0 #000000',
                padding: count === 1 ? '44px 52px' : '26px 40px',
                transform: `translateX(${slideX}px) rotate(${tilt}deg) scale(${interpolate(pop, [0, 1], [1.06, 1])})`,
                opacity: Math.min(1, pop * 2.5),
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '3px solid #cbd5e1',
                  paddingBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 32,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#0f172a',
                  }}
                >
                  {item.publication}
                </span>
                {item.date && (
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 20,
                      fontWeight: 700,
                      color: '#475569',
                    }}
                  >
                    {item.date}
                  </span>
                )}
              </div>

              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: count === 1 ? 62 : count === 2 ? 48 : 38,
                  fontWeight: 900,
                  lineHeight: 1.14,
                  letterSpacing: '-0.025em',
                }}
              >
                {renderHighlightedHeadline(
                  item.headline,
                  item.highlightPhrase,
                  item.accentColor
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
