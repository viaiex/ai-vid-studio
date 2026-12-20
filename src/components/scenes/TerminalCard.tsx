import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, TerminalCardVisualSchema} from '../../schema/episode';
import {SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof TerminalCardVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const TerminalCard: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const toneColor = (tone?: string) => {
    switch (tone) {
      case 'muted':
        return THEME.textMuted;
      case 'accent':
        return palette.primary;
      case 'success':
        return '#34d399';
      case 'danger':
        return '#fb7185';
      case 'warn':
        return '#fbbf24';
      default:
        return '#e2e8f0';
    }
  };

  return (
    <div
      style={{
        width: 1400,
        borderRadius: 24,
        backgroundColor: '#0c101a',
        border: `1.5px solid ${THEME.borderStrong}`,
        boxShadow: `0 34px 96px rgba(0,0,0,0.65), 0 0 0 1px ${palette.primary}22`,
        overflow: 'hidden',
      }}
    >
      {/* Window Chrome */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 26px',
          backgroundColor: '#131927',
          borderBottom: `1px solid ${THEME.border}`,
        }}
      >
        <div style={{display: 'flex', gap: 10}}>
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#ef4444'}} />
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#f59e0b'}} />
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#10b981'}} />
        </div>
        <div
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 20,
            color: THEME.textMuted,
            fontWeight: 600,
          }}
        >
          {visual.windowTitle}
        </div>
        <div style={{width: 60}} />
      </div>

      {/* Terminal Body */}
      <div
        style={{
          padding: '34px 42px 38px',
          fontFamily: THEME.fontMono,
          fontSize: 28,
          lineHeight: 1.55,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {visual.command && (
          <div style={{display: 'flex', gap: 14, marginBottom: 8}}>
            <span style={{color: palette.primary, fontWeight: 800}}>$</span>
            <span style={{color: THEME.text, fontWeight: 700}}>{visual.command}</span>
          </div>
        )}

        {visual.lines.map((line, idx) => {
          const lineSpring = spring({
            frame: Math.max(0, frame - 4 - idx * 4),
            fps,
            config: SPRING_SNAPPY,
          });
          return (
            <div
              key={idx}
              style={{
                color: toneColor(line.tone),
                opacity: lineSpring,
                transform: `translateX(${interpolate(lineSpring, [0, 1], [-14, 0])}px)`,
                whiteSpace: 'pre-wrap',
              }}
            >
              {line.text}
            </div>
          );
        })}

        {visual.footerNote && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 18,
              borderTop: `1px solid ${THEME.border}`,
              fontFamily: THEME.fontSans,
              fontSize: 24,
              color: palette.primary,
              fontWeight: 700,
            }}
          >
            → {visual.footerNote}
          </div>
        )}
      </div>
    </div>
  );
};
