import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, QuoteCardVisualSchema} from '../../schema/episode';
import {THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof QuoteCardVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const QuoteCard: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  // Duration-aware wipe that ALWAYS finishes cleanly by 55% of the beat
  const sweepStart = Math.min(5, Math.floor(durationInFrames * 0.08));
  const sweepEnd = Math.max(sweepStart + 8, Math.min(sweepStart + 18, Math.floor(durationInFrames * 0.55)));
  const sweepPct = interpolate(frame, [sweepStart, sweepEnd], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const quoteFontSize =
    visual.quote.length > 155 ? 36 : visual.quote.length > 110 ? 40 : 44;

  const badgeLabel =
    visual.badgeText ?? (visual.verified === true ? '✓ VERIFIED' : null);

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

    // Word-by-word highlighter sweep (100% immune to multi-line wrapping bugs)
    const words = match.split(/\s+/).filter(Boolean);
    const total = Math.max(1, words.length);
    return (
      <>
        {before}
        {words.map((word, wIdx) => {
          const segStart = (wIdx / total) * 100;
          const segEnd = ((wIdx + 1) / total) * 100;
          const localPct = Math.max(
            0,
            Math.min(100, ((sweepPct - segStart) / Math.max(1, segEnd - segStart)) * 100)
          );
          const isLit = localPct >= 50;
          return (
            <React.Fragment key={wIdx}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0 6px',
                  marginLeft: wIdx === 0 ? 2 : 0,
                  marginRight: wIdx === words.length - 1 ? 2 : 0,
                  borderRadius: 6,
                  backgroundImage: `linear-gradient(90deg, ${palette.primary} ${localPct}%, transparent ${localPct}%)`,
                  color: isLit ? palette.textOnPrimary : THEME.text,
                  lineHeight: 1.24,
                }}
              >
                {word}
              </span>
              {wIdx < words.length - 1 ? ' ' : null}
            </React.Fragment>
          );
        })}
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
            {badgeLabel && (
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
                {badgeLabel}
              </span>
            )}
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
          fontSize: quoteFontSize,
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
