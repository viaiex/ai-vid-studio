import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, HeadlineCardVisualSchema} from '../../schema/episode';
import {SPRING_SMOOTH, SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof HeadlineCardVisualSchema>;
  fallbackAccent?: AccentColor;
};

function renderHighlightedHeadline(
  headline: string,
  highlightPhrase: string | undefined,
  sweep: number,
  accentPrimary: string,
  textOnPrimary: string
) {
  if (!highlightPhrase) {
    return headline;
  }
  const idx = headline.toLowerCase().indexOf(highlightPhrase.toLowerCase());
  if (idx === -1) {
    return headline;
  }
  const before = headline.slice(0, idx);
  const match = headline.slice(idx, idx + highlightPhrase.length);
  const after = headline.slice(idx + highlightPhrase.length);

  return (
    <>
      {before}
      <span
        style={{
          position: 'relative',
          display: 'inline-block',
          padding: '2px 12px',
          margin: '0 2px',
          borderRadius: 10,
          color: sweep > 0.45 ? textOnPrimary : THEME.text,
          background: `linear-gradient(90deg, ${accentPrimary} ${Math.round(
            sweep * 100
          )}%, transparent ${Math.round(sweep * 100)}%)`,
        }}
      >
        {match}
      </span>
      {after}
    </>
  );
}

export const HeadlineCard: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const cardSpring = spring({frame, fps, config: SPRING_SNAPPY});
  const highlightSweep = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: SPRING_SMOOTH,
  });

  return (
    <div
      style={{
        width: 1380,
        borderRadius: 28,
        backgroundColor: THEME.bgCard,
        border: `1.5px solid ${THEME.borderStrong}`,
        boxShadow: `0 32px 90px rgba(0,0,0,0.6), 0 0 0 1px ${palette.primary}22`,
        overflow: 'hidden',
        transform: `scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
      }}
    >
      {/* Top accent bar */}
      <div
        style={{
          height: 8,
          width: '100%',
          background: `linear-gradient(90deg, ${palette.primary}, #38bdf8)`,
        }}
      />

      <div style={{padding: '48px 56px 52px'}}>
        {/* Publication & Date meta */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 28,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: palette.primary,
              }}
            >
              {visual.source}
            </span>
            <span style={{color: THEME.textDim, fontSize: 22}}>•</span>
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 20,
                color: THEME.textMuted,
              }}
            >
              {visual.date}
            </span>
          </div>

          {visual.badge && (
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 18,
                fontWeight: 700,
                padding: '7px 16px',
                borderRadius: 999,
                backgroundColor: palette.softBg,
                border: `1px solid ${palette.primary}66`,
                color: palette.primary,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              {visual.badge}
            </span>
          )}
        </div>

        {/* Main Headline */}
        <div
          style={{
            fontFamily: THEME.fontSans,
            fontSize: 58,
            fontWeight: 800,
            lineHeight: 1.18,
            letterSpacing: '-0.025em',
            color: THEME.text,
            marginBottom: visual.summary ? 28 : 0,
          }}
        >
          {renderHighlightedHeadline(
            visual.headline,
            visual.highlightPhrase,
            highlightSweep,
            palette.primary,
            palette.textOnPrimary
          )}
        </div>

        {visual.summary && (
          <div
            style={{
              fontFamily: THEME.fontSans,
              fontSize: 28,
              lineHeight: 1.45,
              color: THEME.textMuted,
              borderLeft: `4px solid ${palette.primary}`,
              paddingLeft: 24,
            }}
          >
            {visual.summary}
          </div>
        )}
      </div>
    </div>
  );
};
