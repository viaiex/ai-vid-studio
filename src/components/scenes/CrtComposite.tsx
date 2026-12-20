import React from 'react';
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
import type {CrtCompositeVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof CrtCompositeVisualSchema>;
};

export const CrtComposite: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedFrame = visual.frameImage.startsWith('http')
    ? visual.frameImage
    : staticFile(visual.frameImage.replace(/^\/+/, ''));

  // Subtle intense zoom-in onto the burning monitor like Fireship's burning CRT shot
  const zoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.07]);
  const flicker = 0.94 + Math.sin(frame * 1.9) * 0.06;

  return (
    <AbsoluteFill style={{backgroundColor: '#111216', overflow: 'hidden'}}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transform: `scale(${zoom})`,
        }}
      >
        <Img
          src={resolvedFrame}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Live editor/terminal screen composited cleanly inside the CRT glass bezel */}
        <div
          style={{
            position: 'absolute',
            left: '34.4%',
            top: '35.5%',
            width: '31.2%',
            height: '41.2%',
            borderRadius: 12,
            backgroundColor: '#0b0e14',
            border: '2px solid rgba(255,255,255,0.10)',
            boxShadow: 'inset 0 0 32px rgba(0,0,0,0.88)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            opacity: flicker,
          }}
        >
          <div
            style={{
              backgroundColor: '#171c28',
              padding: '8px 14px',
              fontFamily: FONTS.mono,
              fontSize: 15,
              color: '#94a3b8',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>{visual.windowTitle}</span>
            <span style={{color: '#fb7185'}}>● LIVE</span>
          </div>

          <div
            style={{
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontFamily: FONTS.mono,
              fontSize: 19,
              lineHeight: 1.35,
            }}
          >
            {visual.screenLines.map((line, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * 3),
                fps,
                config: {damping: 16, stiffness: 260, mass: 0.6},
              });
              return (
                <div
                  key={idx}
                  style={{
                    color: line.color ?? '#e2e8f0',
                    opacity: s,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {line.text}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
