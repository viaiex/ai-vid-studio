import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {AccentColor} from '../schema/episode';
import {THEME, getAccent} from '../theme/tokens';

export const BackgroundCanvas: React.FC<{
  accent?: AccentColor;
  channelTag: string;
  episodeTitle: string;
  sceneIndex: number;
  totalScenes: number;
}> = ({accent, channelTag, episodeTitle, sceneIndex, totalScenes}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const palette = getAccent(accent);

  const gridShift = (frame * 0.6) % 64;
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
  const pulse = interpolate(Math.sin(frame / 10), [-1, 1], [0.45, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: THEME.bg,
        fontFamily: THEME.fontSans,
        overflow: 'hidden',
      }}
    >
      {/* Subtle drifting technical grid */}
      <div
        style={{
          position: 'absolute',
          inset: -64,
          backgroundImage: `
            linear-gradient(to right, rgba(148, 163, 184, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.055) 1px, transparent 1px)
          `,
          backgroundSize: '64px 64px',
          transform: `translate3d(${gridShift}px, ${gridShift * 0.5}px, 0)`,
        }}
      />

      {/* Ambient radial accent glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `
            radial-gradient(circle at 20% 18%, ${palette.glow} 0%, transparent 45%),
            radial-gradient(circle at 82% 80%, rgba(56, 189, 248, 0.10) 0%, transparent 48%)
          `,
        }}
      />

      {/* Soft cinematic vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at center, transparent 52%, rgba(2, 6, 16, 0.72) 100%)',
        }}
      />

      {/* Top HUD bar */}
      <div
        style={{
          position: 'absolute',
          top: 34,
          left: 56,
          right: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 30,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            border: `1px solid ${THEME.border}`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: palette.primary,
              boxShadow: `0 0 12px ${palette.primary}`,
              opacity: pulse,
            }}
          />
          <span
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: THEME.text,
            }}
          >
            {channelTag}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontFamily: THEME.fontMono,
            fontSize: 16,
            color: THEME.textMuted,
          }}
        >
          <span
            style={{
              maxWidth: 680,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {episodeTitle}
          </span>
          <span
            style={{
              padding: '5px 12px',
              borderRadius: 8,
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              border: `1px solid ${THEME.border}`,
              color: palette.primary,
              fontWeight: 700,
            }}
          >
            {String(sceneIndex + 1).padStart(2, '0')}/{String(totalScenes).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Ultra-crisp bottom timeline progress bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          backgroundColor: 'rgba(148, 163, 184, 0.14)',
          zIndex: 40,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${palette.primary}, #38bdf8)`,
            boxShadow: `0 0 18px ${palette.primary}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
