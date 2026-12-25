import React from 'react';
import {Video} from '@remotion/media';
import {
  AbsoluteFill,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {VideoClipVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof VideoClipVisualSchema>;
};

/**
 * Full-bleed real moving footage (official trailers, product demos, launch clips).
 * Fills 100% of the frame with crisp motion and an optional editorial source tag.
 */
export const VideoClip: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const scale = interpolate(progress, [0, 1], [visual.zoom, visual.zoom + 0.06]);

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0c0d11'}}>
      <Video
        src={resolvedSrc}
        loop
        muted={visual.muted}
        volume={visual.muted ? 0 : visual.volume}
        playbackRate={visual.playbackRate}
        trimBefore={Math.round(visual.startFromSec * fps)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: visual.objectPosition,
          transform: `scale(${scale})`,
        }}
      />

      {visual.dim > 0 && (
        <AbsoluteFill
          style={{backgroundColor: `rgba(8, 10, 15, ${visual.dim})`}}
        />
      )}

      {visual.sourceTag && (
        <div
          style={{
            position: 'absolute',
            ...(visual.sourceTagPosition === 'top-left'
              ? {top: 42, left: 52}
              : visual.sourceTagPosition === 'bottom-right'
                ? {bottom: 42, right: 52}
                : {bottom: 42, left: 52}),
            backgroundColor: '#000000',
            color: '#ffffff',
            border: '4px solid #ffffff',
            boxShadow: '8px 8px 0 #000000',
            padding: '7px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: FONTS.mono,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            zIndex: 35,
          }}
        >
          <span style={{color: '#ff4f5e'}}>●</span>
          <span>{visual.sourceTag}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
