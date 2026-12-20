import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, QuoteCardVisualSchema} from '../../schema/episode';
import {SPRING_SMOOTH, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof QuoteCardVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const QuoteCard: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const sweep = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: SPRING_SMOOTH,
  });

  const initials = visual.author
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const renderQuote = () => {
    if (!visual.highlightPhrase) return visual.quote;
    const idx = visual.quote
      .toLowerCase()
      .indexOf(visual.highlightPhrase.toLowerCase());
    if (idx === -1) return visual.quote;
    const before = visual.quote.slice(0, idx);
    const match = visual.quote.slice(idx, idx + visual.highlightPhrase.length);
    const after = visual.quote.slice(idx + visual.highlightPhrase.length);
    return (
      <>
        {before}
        <span
          style={{
            padding: '2px 10px',
            borderRadius: 10,
            color: sweep > 0.45 ? palette.textOnPrimary : THEME.text,
            background: `linear-gradient(90deg, ${palette.primary} ${Math.round(
              sweep * 100
            )}%, transparent ${Math.round(sweep * 100)}%)`,
          }}
        >
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        width: 1320,
        padding: '48px 56px',
        borderRadius: 28,
        backgroundColor: THEME.bgCard,
        border: `1.5px solid ${THEME.borderStrong}`,
        boxShadow: '0 32px 90px rgba(0,0,0,0.58)',
        display: 'flex',
        flexDirection: 'column',
        gap: 30,
      }}
    >
      {/* Author header */}
      <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${palette.primary}, #38bdf8)`,
            color: palette.textOnPrimary,
            fontFamily: THEME.fontSans,
            fontSize: 28,
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {initials}
        </div>

        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontFamily: THEME.fontSans,
              fontSize: 32,
              fontWeight: 800,
              color: THEME.text,
            }}
          >
            <span>{visual.author}</span>
            <span
              style={{
                fontSize: 16,
                fontFamily: THEME.fontMono,
                padding: '4px 10px',
                borderRadius: 999,
                backgroundColor: palette.softBg,
                color: palette.primary,
              }}
            >
              ✓ VERIFIED
            </span>
          </div>
          <div
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 21,
              color: THEME.textMuted,
              marginTop: 4,
            }}
          >
            {visual.handle}
            {visual.role ? ` • ${visual.role}` : ''}
          </div>
        </div>
      </div>

      {/* Quote Body */}
      <div
        style={{
          fontFamily: THEME.fontSans,
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1.32,
          color: THEME.text,
          letterSpacing: '-0.015em',
        }}
      >
        “{renderQuote()}”
      </div>

      {(visual.timestamp || visual.metrics) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 22,
            borderTop: `1px solid ${THEME.border}`,
            fontFamily: THEME.fontMono,
            fontSize: 20,
            color: THEME.textMuted,
          }}
        >
          <span>{visual.timestamp ?? ''}</span>
          <span style={{color: palette.primary, fontWeight: 700}}>
            {visual.metrics ?? ''}
          </span>
        </div>
      )}
    </div>
  );
};
