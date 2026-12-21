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
import type {UiZoomVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof UiZoomVisualSchema>;
};

/**
 * Fireship-style tight UI screenshot crop & zoom:
 * Never shrinks an entire webpage into unreadable tiny text — crops directly
 * onto (focusX, focusY) at 1.4x–2.8x scale with an animated neon marker sweep
 * so viewers read the exact receipt in under 1.5 seconds.
 */
export const UiZoom: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const zoomPop = spring({
    frame,
    fps,
    config: {damping: 18, stiffness: 160, mass: 0.8},
  });
  const drift = (frame / Math.max(1, durationInFrames)) * 0.14;
  const scale =
    interpolate(zoomPop, [0, 1], [visual.startZoom, visual.endZoom]) + drift;

  const sweep = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: {damping: 18, stiffness: 200, mass: 0.65},
  });

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0e1016'}}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformOrigin: `${visual.focusX}% ${visual.focusY}%`,
          transform: `scale(${scale})`,
        }}
      >
        <Img
          src={resolvedSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
          }}
        />

        {/* Animated neon highlighter sweep locked to screenshot coordinates */}
        {visual.highlightRect && (
          <div
            style={{
              position: 'absolute',
              left: `${visual.highlightRect.xPct}%`,
              top: `${visual.highlightRect.yPct}%`,
              width: `${visual.highlightRect.wPct * sweep}%`,
              height: `${visual.highlightRect.hPct}%`,
              backgroundColor: `${visual.highlightRect.color}55`,
              borderBottom: `4px solid ${visual.highlightRect.color}`,
              mixBlendMode: 'multiply',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Optional animated cursor clicking the focal point */}
        {visual.showCursor && (
          <svg
            width="42"
            height="42"
            viewBox="0 0 24 24"
            style={{
              position: 'absolute',
              left: `${visual.focusX}%`,
              top: `${visual.focusY}%`,
              transform: `translate(${interpolate(sweep, [0, 1], [90, 0])}px, ${interpolate(sweep, [0, 1], [70, 0])}px)`,
              filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.7))',
            }}
          >
            <path
              d="M4 2 L4 19 L9 14 L13 22 L16 20.5 L12 13 L19 13 Z"
              fill="#ffffff"
              stroke="#000000"
              strokeWidth="2"
            />
          </svg>
        )}
      </div>

      {/* Crisp minimal URL pill */}
      {visual.urlDisplay && (
        <div
          style={{
            position: 'absolute',
            top: 44,
            left: 56,
            backgroundColor: '#000000',
            color: '#f8fafc',
            border: '4px solid #ffffff',
            boxShadow: '8px 8px 0 #000000',
            padding: '7px 20px',
            fontFamily: FONTS.mono,
            fontSize: 21,
            fontWeight: 700,
          }}
        >
          {visual.urlDisplay}
        </div>
      )}

      {visual.callout && (
        <div
          style={{
            position: 'absolute',
            bottom: 54,
            left: 64,
            backgroundColor: '#facc15',
            color: '#000000',
            border: '5px solid #000000',
            boxShadow: '12px 12px 0 #000000',
            padding: '12px 30px',
            fontFamily: FONTS.display,
            fontSize: 54,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            transform: `rotate(-1.5deg) scale(${interpolate(sweep, [0, 1], [1.15, 1])})`,
          }}
        >
          {visual.callout}
        </div>
      )}
    </AbsoluteFill>
  );
};
