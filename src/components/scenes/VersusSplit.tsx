import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {VersusSplitVisualSchema} from '../../schema/episode';
import {SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof VersusSplitVisualSchema>;
};

export const VersusSplit: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const leftPalette = getAccent(visual.left.accent ?? 'rose');
  const rightPalette = getAccent(visual.right.accent ?? 'emerald');

  const vsSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: SPRING_SNAPPY,
  });

  const renderCard = (
    side: Props['visual']['left'],
    palette: ReturnType<typeof getAccent>,
    direction: -1 | 1
  ) => {
    const slide = spring({frame, fps, config: SPRING_SNAPPY});
    return (
      <div
        style={{
          flex: 1,
          padding: '40px 42px',
          borderRadius: 26,
          backgroundColor: THEME.bgCard,
          border: `1.5px solid ${palette.primary}55`,
          boxShadow: `0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 ${palette.primary}33`,
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
          transform: `translateX(${interpolate(slide, [0, 1], [direction * 48, 0])}px)`,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div
            style={{
              fontFamily: THEME.fontSans,
              fontSize: 44,
              fontWeight: 900,
              color: THEME.text,
              letterSpacing: '-0.02em',
            }}
          >
            {side.name}
          </div>
          {side.tag && (
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 17,
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: palette.softBg,
                color: palette.primary,
                border: `1px solid ${palette.primary}55`,
              }}
            >
              {side.tag}
            </span>
          )}
        </div>

        <div
          style={{
            height: 3,
            width: '100%',
            background: `linear-gradient(90deg, ${palette.primary}, transparent)`,
          }}
        />

        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {side.points.map((pt, idx) => {
            const rowSpring = spring({
              frame: Math.max(0, frame - 8 - idx * 5),
              fps,
              config: SPRING_SNAPPY,
            });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  fontFamily: THEME.fontSans,
                  fontSize: 28,
                  lineHeight: 1.35,
                  color: THEME.text,
                  opacity: rowSpring,
                  transform: `translateY(${interpolate(rowSpring, [0, 1], [14, 0])}px)`,
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: palette.primary,
                    marginTop: 12,
                    flexShrink: 0,
                    boxShadow: `0 0 12px ${palette.primary}`,
                  }}
                />
                <span>{pt}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        width: 1520,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      {visual.title && (
        <div
          style={{
            textAlign: 'center',
            fontFamily: THEME.fontSans,
            fontSize: 48,
            fontWeight: 900,
            color: THEME.text,
            letterSpacing: '-0.025em',
          }}
        >
          {visual.title}
        </div>
      )}

      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'stretch',
          gap: 36,
        }}
      >
        {renderCard(visual.left, leftPalette, -1)}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) scale(${vsSpring})`,
            width: 82,
            height: 82,
            borderRadius: '50%',
            backgroundColor: THEME.bg,
            border: `2.5px solid ${THEME.borderStrong}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: THEME.fontMono,
            fontSize: 26,
            fontWeight: 900,
            color: THEME.text,
            boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
            zIndex: 5,
          }}
        >
          VS
        </div>

        {renderCard(visual.right, rightPalette, 1)}
      </div>
    </div>
  );
};
