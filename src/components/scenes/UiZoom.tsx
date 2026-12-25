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
 * - In default `contain` mode, wraps the screenshot in an exact aspect-matched
 *   inline container over a blurred matching backdrop so edges NEVER clip off
 *   left/right and percentage `highlightRect` coordinates stay 100% locked to
 *   the image's actual pixels!
 * - Cursor arrow is offset slightly below-right of the focal point so it points
 *   AT the target text instead of covering letters.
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
  const drift = (frame / Math.max(1, durationInFrames)) * 0.06;
  const scale =
    interpolate(zoomPop, [0, 1], [visual.startZoom, visual.endZoom]) + drift;

  // Duration-aware highlighter sweep completes cleanly by 50% of beat
  const hlStart = Math.min(4, Math.floor(durationInFrames * 0.08));
  const hlEnd = Math.max(hlStart + 8, Math.min(hlStart + 16, Math.floor(durationInFrames * 0.5)));
  const sweep = interpolate(frame, [hlStart, hlEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isContain = visual.fit !== 'cover';

  const cursorLeft =
    visual.cursorX ??
    (visual.highlightRect
      ? Math.min(96, visual.highlightRect.xPct + visual.highlightRect.wPct * 0.92)
      : Math.min(94, visual.focusX + 5));
  const cursorTop =
    visual.cursorY ??
    (visual.highlightRect
      ? Math.min(95, visual.highlightRect.yPct + visual.highlightRect.hPct * 0.95)
      : Math.min(94, visual.focusY + 5));

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: visual.bgColor}}>
      {/* Soft blurred backdrop when screenshot aspect differs from 16:9 */}
      {isContain && (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img
            src={resolvedSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(34px) brightness(0.45) saturate(1.1)',
              transform: 'scale(1.16)',
            }}
          />
        </AbsoluteFill>
      )}

      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isContain ? '26px 40px' : 0,
        }}
      >
        {/* Shrink-wrap container matches exact screenshot bounds so highlightRect never drifts */}
        <div
          style={{
            position: 'relative',
            display: isContain ? 'inline-flex' : 'block',
            alignItems: 'center',
            justifyContent: 'center',
            width: isContain ? 'auto' : '100%',
            height: isContain ? 'auto' : '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            border: isContain ? '5px solid #000000' : undefined,
            boxShadow: isContain ? '16px 16px 0 rgba(0,0,0,0.85)' : undefined,
            overflow: 'hidden',
            backgroundColor: '#ffffff',
          }}
        >
          <div
            style={{
              position: 'relative',
              display: isContain ? 'inline-block' : 'block',
              width: isContain ? 'auto' : '100%',
              height: isContain ? 'auto' : '100%',
              lineHeight: 0,
              transformOrigin: `${visual.focusX}% ${visual.focusY}%`,
              transform: `scale(${scale})`,
            }}
          >
            <Img
              src={resolvedSrc}
              style={
                isContain
                  ? {
                      display: 'block',
                      maxWidth: 1820,
                      maxHeight: 1010,
                      width: 'auto',
                      height: 'auto',
                    }
                  : {
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'top center',
                    }
              }
            />

            {/* Animated neon highlighter sweep locked to screenshot pixel coordinates */}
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

            {/* Animated cursor pointing cleanly from outside the letters */}
            {visual.showCursor && (
              <svg
                width="38"
                height="38"
                viewBox="0 0 24 24"
                style={{
                  position: 'absolute',
                  left: `${cursorLeft}%`,
                  top: `${cursorTop}%`,
                  transform: `translate(${interpolate(sweep, [0, 1], [68, 0])}px, ${interpolate(sweep, [0, 1], [54, 0])}px)`,
                  filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.75))',
                  pointerEvents: 'none',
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
        </div>
      </AbsoluteFill>

      {/* Compact minimal source pill pinned cleanly to top-left safe margin */}
      {visual.urlDisplay && (
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: 28,
            backgroundColor: '#000000',
            color: '#f8fafc',
            border: '3px solid #ffffff',
            boxShadow: '6px 6px 0 #000000',
            padding: '5px 14px',
            fontFamily: FONTS.mono,
            fontSize: 18,
            fontWeight: 700,
            maxWidth: 760,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            zIndex: 30,
          }}
        >
          {visual.urlDisplay}
        </div>
      )}

      {visual.callout && (
        <div
          style={{
            position: 'absolute',
            bottom: 38,
            left: 48,
            maxWidth: 1200,
            backgroundColor: '#facc15',
            color: '#000000',
            border: '5px solid #000000',
            boxShadow: '12px 12px 0 #000000',
            padding: '10px 26px',
            fontFamily: FONTS.display,
            fontSize: visual.callout.length > 34 ? 38 : 48,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            transform: `rotate(-1.3deg) scale(${interpolate(sweep, [0, 1], [1.12, 1])})`,
            zIndex: 30,
          }}
        >
          {visual.callout}
        </div>
      )}
    </AbsoluteFill>
  );
};
