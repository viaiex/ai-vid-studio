import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, MediaCutVisualSchema} from '../../schema/episode';
import {THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof MediaCutVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const MediaCut: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const scale =
    visual.zoom === 'out'
      ? interpolate(frame, [0, Math.max(1, durationInFrames)], [1.1, 1.0])
      : visual.zoom === 'none'
        ? 1
        : interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.09]);

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  return (
    <div
      style={{
        width: 1440,
        height: 760,
        borderRadius: 26,
        overflow: 'hidden',
        position: 'relative',
        border: `2px solid ${palette.primary}66`,
        boxShadow: '0 32px 96px rgba(0,0,0,0.65)',
        backgroundColor: THEME.bgCard,
      }}
    >
      <Img
        src={resolvedSrc}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale})`,
        }}
      />

      {(visual.caption || visual.sourceCredit) && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '24px 32px',
            background:
              'linear-gradient(180deg, transparent 0%, rgba(9, 11, 16, 0.92) 70%)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: THEME.fontSans,
              fontSize: 32,
              fontWeight: 800,
              color: THEME.text,
            }}
          >
            {visual.caption ?? ''}
          </span>
          {visual.sourceCredit && (
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 18,
                color: THEME.textMuted,
              }}
            >
              {visual.sourceCredit}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
