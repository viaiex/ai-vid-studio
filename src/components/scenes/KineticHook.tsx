import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, KineticHookVisualSchema} from '../../schema/episode';
import {SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof KineticHookVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const KineticHook: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const words = visual.headline.split(/\s+/);
  const highlightLower = visual.highlightWord?.toLowerCase();

  const kickerSpring = spring({frame, fps, config: SPRING_SNAPPY});
  const subSpring = spring({
    frame: Math.max(0, frame - Math.min(20, words.length * 3 + 4)),
    fps,
    config: SPRING_SNAPPY,
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        maxWidth: 1520,
        gap: 28,
      }}
    >
      {visual.kicker && (
        <div
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: palette.primary,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: palette.softBg,
            border: `1.5px solid ${palette.primary}66`,
            boxShadow: `0 0 32px ${palette.glow}`,
            opacity: kickerSpring,
            transform: `translateY(${interpolate(kickerSpring, [0, 1], [-18, 0])}px)`,
          }}
        >
          {visual.kicker}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '14px 22px',
          lineHeight: 1.05,
        }}
      >
        {words.map((word, idx) => {
          const wordSpring = spring({
            frame: Math.max(0, frame - idx * 3),
            fps,
            config: SPRING_SNAPPY,
          });
          const clean = word.replace(/[^a-z0-9$%+-]/gi, '').toLowerCase();
          const isHighlighted =
            Boolean(highlightLower) &&
            (clean === highlightLower || word.toLowerCase().includes(highlightLower!));

          return (
            <span
              key={`${word}-${idx}`}
              style={{
                fontFamily: THEME.fontSans,
                fontSize: words.length > 7 ? 84 : 102,
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: isHighlighted ? palette.textOnPrimary : THEME.text,
                backgroundColor: isHighlighted ? palette.primary : 'transparent',
                padding: isHighlighted ? '4px 22px' : '4px 0',
                borderRadius: isHighlighted ? 18 : 0,
                boxShadow: isHighlighted ? `0 0 42px ${palette.glow}` : 'none',
                opacity: wordSpring,
                transform: `translateY(${interpolate(wordSpring, [0, 1], [34, 0])}px) scale(${interpolate(
                  wordSpring,
                  [0, 1],
                  [0.86, 1]
                )})`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>

      {visual.subtext && (
        <div
          style={{
            fontFamily: THEME.fontSans,
            fontSize: 34,
            fontWeight: 500,
            color: THEME.textMuted,
            maxWidth: 1120,
            lineHeight: 1.4,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [18, 0])}px)`,
          }}
        >
          {visual.subtext}
        </div>
      )}
    </div>
  );
};
