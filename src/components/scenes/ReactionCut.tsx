import React from 'react';
import {Video} from '@remotion/media';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {ReactionCutVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';
import {normalizeTypography} from '../../utils/typography';

type Props = {
  visual: z.infer<typeof ReactionCutVisualSchema>;
};

/**
 * Rapid 0.6s–1.8s full-frame comedic meme/reaction cutaway with zoom punch & optional shake.
 */
export const ReactionCut: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const pop = spring({
    frame,
    fps,
    config: {damping: 12, stiffness: 360, mass: 0.48},
  });

  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const zoom = interpolate(progress, [0, 1], [1.06, 1.18]);
  const decay = Math.exp(-frame * 0.18);
  const sx = visual.shake ? Math.sin(frame * 3.4) * 18 * decay : 0;
  const sy = visual.shake ? Math.cos(frame * 4.1) * 14 * decay : 0;

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#12131a'}}>
      {/* Blurred full-bleed color fill (supports both images & looping MP4 reactions) */}
      <AbsoluteFill style={{overflow: 'hidden'}}>
        {visual.mediaType === 'video' ? (
          <Video
            src={resolvedSrc}
            loop
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(26px) brightness(0.45) saturate(1.3)',
              transform: 'scale(1.15)',
            }}
          />
        ) : (
          <Img
            src={resolvedSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(26px) brightness(0.5) saturate(1.3)',
              transform: 'scale(1.15)',
            }}
          />
        )}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: `translate(${sx}px, ${sy}px) scale(${zoom})`,
        }}
      >
        {visual.mediaType === 'video' ? (
          <Video
            src={resolvedSrc}
            loop
            muted
            style={{width: '100%', height: '100%', objectFit: 'contain'}}
          />
        ) : (
          <Img
            src={resolvedSrc}
            style={{width: '100%', height: '100%', objectFit: 'contain'}}
          />
        )}
      </AbsoluteFill>

      {visual.punchText && (() => {
        const pt = normalizeTypography(visual.punchText);
        const fs = pt.length > 26 ? 78 : pt.length > 18 ? 96 : 114;
        return (
          <div
            style={{
              position: 'absolute',
              bottom: 64,
              left: 64,
              right: 64,
              textAlign: 'center',
              transform: `scale(${interpolate(pop, [0, 1], [1.28, 1])}) rotate(-2deg)`,
              zIndex: 20,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: fs,
                lineHeight: 1.0,
                color: visual.textColor,
                textTransform: 'uppercase',
                WebkitTextStroke: `${Math.max(8, Math.round(fs * 0.12))}px #000000`,
                paintOrder: 'stroke fill',
                textShadow: '0 10px 0 #000000',
                display: 'inline-block',
                maxWidth: 1680,
                textWrap: 'balance',
              }}
            >
              {pt}
            </span>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};
