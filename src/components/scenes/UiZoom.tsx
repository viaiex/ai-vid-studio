import React, {useEffect, useRef, useState} from 'react';
import {
  AbsoluteFill,
  Img,
  continueRender,
  delayRender,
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
 * Fireship-style crisp UI screenshot showcase & zoom:
 * - In default `contain` mode, reads exact image natural aspect ratio via
 *   `delayRender` so small screenshots (e.g. 780x380) scale UP sharply to fill
 *   1680x890 while tall screenshots never overflow.
 * - Zoom scale is applied to the OUTER bordered card container (never clipped
 *   inside `overflow: hidden`), so ZERO left/right/top/bottom letters are ever
 *   cut off while `highlightRect` % coords stay 100% locked to image pixels!
 * - Cursor arrow is offset cleanly below-right of the focal point.
 */
export const UiZoom: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const isContain = visual.fit !== 'cover';

  const [natDims, setNatDims] = useState<{w: number; h: number} | null>(null);
  const doneRef = useRef(false);
  const [handle] = useState(() => (isContain ? delayRender(`UiZoom:${visual.src}`) : null));

  useEffect(() => {
    if (!isContain || handle === null) return;
    doneRef.current = false;
    const img = new window.Image();
    const finish = (w: number, h: number) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setNatDims({w, h});
      continueRender(handle);
    };
    img.onload = () => finish(img.naturalWidth || 1600, img.naturalHeight || 900);
    img.onerror = () => finish(1600, 900);
    img.src = resolvedSrc;
    return () => {
      if (!doneRef.current) {
        doneRef.current = true;
        continueRender(handle);
      }
    };
  }, [isContain, resolvedSrc, handle]);

  const zoomPop = spring({
    frame,
    fps,
    config: {damping: 18, stiffness: 160, mass: 0.8},
  });
  const drift = (frame / Math.max(1, durationInFrames)) * 0.03;

  // In contain mode, keep card zoom subtle (1.00 -> 1.05 max) so whole frame fits with zero edge clipping
  const rawScale = interpolate(zoomPop, [0, 1], [visual.startZoom, visual.endZoom]) + drift;
  const scale = isContain
    ? interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.045], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) * interpolate(zoomPop, [0, 1], [0.97, 1.0])
    : rawScale;

  // Duration-aware highlighter sweep completes cleanly by 50% of beat
  const hlStart = Math.min(4, Math.floor(durationInFrames * 0.08));
  const hlEnd = Math.max(
    hlStart + 8,
    Math.min(hlStart + 16, Math.floor(durationInFrames * 0.5))
  );
  const sweep = interpolate(frame, [hlStart, hlEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Compute exact upscaled container box fitting inside 1680x880 stage
  let cardW = 1600;
  let cardH = 880;
  if (isContain && natDims) {
    const aspect = natDims.w / Math.max(1, natDims.h);
    const maxW = 1680;
    const maxH = 880;
    if (maxW / maxH > aspect) {
      cardH = maxH;
      cardW = Math.round(maxH * aspect);
    } else {
      cardW = maxW;
      cardH = Math.round(maxW / aspect);
    }
  }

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
      {/* Soft blurred backdrop matching screenshot colors */}
      {isContain && (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img
            src={resolvedSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(34px) brightness(0.42) saturate(1.1)',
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
          padding: isContain ? '52px 60px 30px' : 0,
        }}
      >
        {/* Outer card scales as a unit — ZERO cropped letters ever! */}
        <div
          style={{
            position: 'relative',
            width: isContain ? cardW : '100%',
            height: isContain ? cardH : '100%',
            border: isContain ? '5px solid #000000' : undefined,
            boxShadow: isContain ? '18px 18px 0 rgba(0,0,0,0.88)' : undefined,
            overflow: 'hidden',
            backgroundColor: '#ffffff',
            transform: isContain ? `scale(${scale})` : undefined,
            transformOrigin: 'center center',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              transform: !isContain ? `scale(${scale})` : undefined,
              transformOrigin: `${visual.focusX}% ${visual.focusY}%`,
            }}
          >
            <Img
              src={resolvedSrc}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                objectFit: isContain ? 'fill' : 'cover',
                objectPosition: isContain ? 'center center' : 'top center',
              }}
            />

            {/* Animated neon highlighter sweep locked 1:1 to screenshot pixel coordinates */}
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
                width="44"
                height="44"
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
            top: 20,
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
