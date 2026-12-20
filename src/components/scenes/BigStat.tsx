import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, BigStatVisualSchema} from '../../schema/episode';
import {SPRING_SMOOTH, SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';
import {IconBadge} from '../IconBadge';

type Props = {
  visual: z.infer<typeof BigStatVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const BigStat: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const countProgress = spring({
    frame,
    fps,
    config: SPRING_SMOOTH,
    durationInFrames: 28,
  });

  const popSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: SPRING_SNAPPY,
  });

  const animatedVal = visual.value * countProgress;
  const decimals = visual.decimals ?? (Number.isInteger(visual.value) ? 0 : 1);
  const formatted = animatedVal.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 24,
        maxWidth: 1440,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <IconBadge
          name={visual.icon ?? 'trending'}
          color={palette.primary}
          bgColor={palette.softBg}
          size={30}
        />
        <span
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: THEME.textMuted,
          }}
        >
          {visual.label}
        </span>
      </div>

      <div
        style={{
          fontFamily: THEME.fontSans,
          fontSize: 176,
          fontWeight: 900,
          lineHeight: 0.96,
          letterSpacing: '-0.04em',
          color: palette.primary,
          textShadow: `0 0 65px ${palette.glow}`,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {visual.prefix ?? ''}
        {formatted}
        {visual.suffix ?? ''}
      </div>

      {visual.comparison && (
        <div
          style={{
            fontFamily: THEME.fontSans,
            fontSize: 34,
            fontWeight: 600,
            color: THEME.text,
            padding: '16px 32px',
            borderRadius: 18,
            backgroundColor: THEME.bgCard,
            border: `1.5px solid ${palette.primary}44`,
            boxShadow: '0 18px 48px rgba(0,0,0,0.45)',
            opacity: popSpring,
            transform: `translateY(${interpolate(popSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          {visual.comparison}
        </div>
      )}
    </div>
  );
};
