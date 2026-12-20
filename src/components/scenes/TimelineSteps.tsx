import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, TimelineStepsVisualSchema} from '../../schema/episode';
import {SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';
import {IconBadge} from '../IconBadge';

type Props = {
  visual: z.infer<typeof TimelineStepsVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const TimelineSteps: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  return (
    <div
      style={{
        width: 1480,
        display: 'flex',
        flexDirection: 'column',
        gap: 30,
      }}
    >
      <div>
        <div
          style={{
            fontFamily: THEME.fontSans,
            fontSize: 50,
            fontWeight: 900,
            color: THEME.text,
            letterSpacing: '-0.025em',
          }}
        >
          {visual.title}
        </div>
        {visual.subtitle && (
          <div
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 22,
              color: THEME.textMuted,
              marginTop: 8,
            }}
          >
            {visual.subtitle}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${visual.steps.length}, 1fr)`,
          gap: 24,
        }}
      >
        {visual.steps.map((step, idx) => {
          const cardSpring = spring({
            frame: Math.max(0, frame - idx * 6),
            fps,
            config: SPRING_SNAPPY,
          });
          return (
            <div
              key={step.stepNumber}
              style={{
                padding: '32px 30px',
                borderRadius: 24,
                backgroundColor: THEME.bgCard,
                border: `1.5px solid ${THEME.borderStrong}`,
                boxShadow: '0 22px 60px rgba(0,0,0,0.48)',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                opacity: cardSpring,
                transform: `translateY(${interpolate(cardSpring, [0, 1], [32, 0])}px)`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: THEME.fontMono,
                    fontSize: 24,
                    fontWeight: 900,
                    color: palette.primary,
                    letterSpacing: '0.08em',
                  }}
                >
                  {step.stepNumber}
                </span>
                <IconBadge
                  name={step.icon ?? 'bolt'}
                  color={palette.primary}
                  bgColor={palette.softBg}
                  size={24}
                />
              </div>

              <div
                style={{
                  fontFamily: THEME.fontSans,
                  fontSize: 30,
                  fontWeight: 800,
                  color: THEME.text,
                  lineHeight: 1.2,
                }}
              >
                {step.title}
              </div>

              <div
                style={{
                  fontFamily: THEME.fontSans,
                  fontSize: 23,
                  lineHeight: 1.45,
                  color: THEME.textMuted,
                }}
              >
                {step.detail}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
