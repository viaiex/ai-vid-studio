import React from 'react';
import {Video} from '@remotion/media';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {FullBleedVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof FullBleedVisualSchema>;
};

export const ReportBug: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 68,
      bottom: 64,
      padding: '10px 16px',
      border: '4px solid #ffffff',
      backgroundColor: '#0e0f14',
      display: 'flex',
      flexDirection: 'column',
      lineHeight: 0.95,
      boxShadow: '10px 10px 0 #000000',
      zIndex: 42,
    }}
  >
    <span
      style={{
        fontFamily: FONTS.sans,
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: '0.16em',
        color: '#cbd5e1',
      }}
    >
      DEEP DIVE
    </span>
    <span
      style={{
        fontFamily: FONTS.display,
        fontSize: 30,
        color: '#ffffff',
        letterSpacing: '0.03em',
      }}
    >
      TECH
    </span>
    <span
      style={{
        fontFamily: FONTS.display,
        fontSize: 28,
        color: '#ff4f5e',
        letterSpacing: '0.03em',
      }}
    >
      BRIEF
    </span>
  </div>
);

export const FullBleed: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  let transform = 'scale(1.02)';
  if (visual.motion === 'zoom_in') {
    const s = interpolate(progress, [0, 1], [1.0, 1.1]);
    transform = `scale(${s})`;
  } else if (visual.motion === 'zoom_out') {
    const s = interpolate(progress, [0, 1], [1.12, 1.0]);
    transform = `scale(${s})`;
  } else if (visual.motion === 'pan_left') {
    const tx = interpolate(progress, [0, 1], [28, -28]);
    transform = `scale(1.08) translateX(${tx}px)`;
  } else if (visual.motion === 'pan_right') {
    const tx = interpolate(progress, [0, 1], [-28, 28]);
    transform = `scale(1.08) translateX(${tx}px)`;
  } else if (visual.motion === 'shake') {
    const decay = Math.exp(-frame * 0.14);
    const sx = Math.sin(frame * 2.7) * 14 * decay;
    const sy = Math.cos(frame * 3.3) * 10 * decay;
    const s = interpolate(progress, [0, 1], [1.05, 1.1]);
    transform = `translate(${sx}px, ${sy}px) scale(${s})`;
  }

  const mediaNode =
    visual.mediaType === 'video' ? (
      <Video
        src={resolvedSrc}
        loop
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: visual.objectPosition ?? 'center center',
          transform,
        }}
      />
    ) : (
      <Img
        src={resolvedSrc}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: visual.objectPosition ?? 'center center',
          transform,
        }}
      />
    );

  if (visual.framed) {
    const floatTilt = Math.sin(frame / 28) * 0.7;
    return (
      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '54px 72px',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: 0,
            overflow: 'hidden',
            border: '4px solid rgba(255, 255, 255, 0.85)',
            boxShadow: '18px 18px 0 #000000',
            transform: `rotate(${floatTilt}deg)`,
          }}
        >
          {mediaNode}
          {visual.dim > 0 && (
            <AbsoluteFill
              style={{backgroundColor: `rgba(10, 11, 16, ${visual.dim})`}}
            />
          )}
        </div>
        {visual.reportBadge && <ReportBug />}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {mediaNode}

      {visual.dim > 0 && (
        <AbsoluteFill
          style={{backgroundColor: `rgba(10, 11, 16, ${visual.dim})`}}
        />
      )}

      {visual.reportBadge && <ReportBug />}
    </AbsoluteFill>
  );
};
