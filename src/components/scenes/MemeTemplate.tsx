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
import type {MemeTemplateVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';
import {normalizeTypography} from '../../utils/typography';

function autoMemeFontSize(text: string, base: number, min: number): number {
  const len = text.trim().length;
  if (len <= 16) return base;
  if (len <= 24) return Math.max(min, Math.round(base * 0.84));
  if (len <= 34) return Math.max(min, Math.round(base * 0.7));
  return Math.max(min, Math.round(base * 0.58));
}

type Props = {
  visual: z.infer<typeof MemeTemplateVisualSchema>;
};

function resolveMemeSrc(template: string): string {
  if (template.startsWith('http://') || template.startsWith('https://')) {
    return template;
  }
  const clean = template.replace(/^\/+/, '');
  if (clean.includes('/')) {
    return staticFile(clean);
  }
  const withExt = /\.(jpg|jpeg|png|webp)$/i.test(clean) ? clean : `${clean}.jpg`;
  return staticFile(`library/memes/${withExt}`);
}

/**
 * Full-frame classic internet meme template renderer (Drake, Two Buttons,
 * Distracted Boyfriend, This Is Fine, Expanding Brain, etc.).
 * Uses a blurred, color-matched full-bleed backdrop so square/vertical memes
 * fill 100% of 1920x1080 with ZERO empty black bars.
 */
export const MemeTemplate: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const src = resolveMemeSrc(visual.template);
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  const enter = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 300, mass: 0.55},
  });

  let motionTransform = `scale(${interpolate(enter, [0, 1], [1.08, 1])})`;
  if (visual.motion === 'zoom_in') {
    const s = interpolate(progress, [0, 1], [1.0, 1.07]);
    motionTransform = `scale(${s * interpolate(enter, [0, 1], [1.06, 1])})`;
  } else if (visual.motion === 'shake') {
    const decay = Math.exp(-frame * 0.16);
    const sx = Math.sin(frame * 3.1) * 16 * decay;
    const sy = Math.cos(frame * 3.7) * 12 * decay;
    motionTransform = `translate(${sx}px, ${sy}px) scale(1.04)`;
  }

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#12131a'}}>
      {/* Color-matched blurred full-bleed backdrop (eliminates dead black sidebars) */}
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <Img
          src={src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(34px) brightness(0.45) saturate(1.35)',
            transform: 'scale(1.18)',
          }}
        />
      </AbsoluteFill>

      {/* Main crisp meme frame */}
      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 64px',
        }}
      >
        <div
          style={{
            position: 'relative',
            height: '100%',
            maxWidth: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: motionTransform,
          }}
        >
          <div
            style={{
              position: 'relative',
              height: '100%',
              border: '6px solid #000000',
              boxShadow: '18px 18px 0 rgba(0,0,0,0.9)',
              overflow: 'hidden',
              backgroundColor: '#000000',
            }}
          >
            <Img
              src={src}
              style={{
                height: '100%',
                width: 'auto',
                maxWidth: 1760,
                display: 'block',
                objectFit: 'contain',
              }}
            />

            {/* Classic top/bottom Impact meme text */}
            {visual.topText && (() => {
              const t = normalizeTypography(visual.topText);
              const fs = autoMemeFontSize(t, 60, 38);
              return (
                <div
                  style={{
                    position: 'absolute',
                    top: 22,
                    left: 22,
                    right: 22,
                    textAlign: 'center',
                    fontFamily: FONTS.display,
                    fontSize: fs,
                    lineHeight: 1.05,
                    color: '#ffffff',
                    textTransform: 'uppercase',
                    WebkitTextStroke: `${Math.max(5, Math.round(fs * 0.14))}px #000000`,
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 0 #000000',
                    textWrap: 'balance',
                  }}
                >
                  {t}
                </div>
              );
            })()}

            {visual.bottomText && (() => {
              const t = normalizeTypography(visual.bottomText);
              const fs = autoMemeFontSize(t, 62, 38);
              return (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 22,
                    left: 22,
                    right: 22,
                    textAlign: 'center',
                    fontFamily: FONTS.display,
                    fontSize: fs,
                    lineHeight: 1.05,
                    color: '#facc15',
                    textTransform: 'uppercase',
                    WebkitTextStroke: `${Math.max(5, Math.round(fs * 0.14))}px #000000`,
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 0 #000000',
                    textWrap: 'balance',
                  }}
                >
                  {t}
                </div>
              );
            })()}

            {/* Custom multi-panel text slots (e.g. Drake / Two Buttons / Panik Kalm / Same Picture / Trade Offer) */}
            {visual.panels &&
              visual.panels.map((p, idx) => {
                const startF = Math.round(p.delayFrac * durationInFrames);
                const pop = spring({
                  frame: Math.max(0, frame - startF),
                  fps,
                  config: {damping: 14, stiffness: 320, mass: 0.55},
                });
                const t = normalizeTypography(p.text);
                const fs = p.fontSize ?? autoMemeFontSize(t, p.wPct < 34 ? 42 : 50, 26);
                const isDark = p.darkText;
                return (
                  <div
                    key={idx}
                    style={{
                      position: 'absolute',
                      left: `${p.xPct}%`,
                      top: `${p.yPct}%`,
                      width: `${p.wPct}%`,
                      ...(p.hPct ? {height: `${p.hPct}%`} : {}),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `rotate(${p.rotateDeg}deg) scale(${interpolate(pop, [0, 1], [1.18, 1])})`,
                      opacity: Math.min(1, pop * 2.5),
                      textAlign: 'center',
                      fontFamily: isDark ? FONTS.sans : FONTS.display,
                      fontWeight: isDark ? 800 : 400,
                      fontSize: fs,
                      lineHeight: isDark ? 1.12 : 1.04,
                      color: isDark ? '#0f172a' : p.color,
                      textTransform: isDark ? 'none' : 'uppercase',
                      WebkitTextStroke: isDark ? undefined : `${Math.max(4, Math.round(fs * 0.14))}px #000000`,
                      paintOrder: isDark ? undefined : 'stroke fill',
                      textShadow: isDark ? undefined : '0 5px 0 #000000',
                      padding: '6px 10px',
                      textWrap: 'balance',
                    }}
                  >
                    {t}
                  </div>
                );
              })}
          </div>
        </div>
      </AbsoluteFill>

      {visual.caption && (
        <div
          style={{
            position: 'absolute',
            bottom: 42,
            right: 68,
            backgroundColor: '#facc15',
            color: '#000000',
            border: '5px solid #000000',
            boxShadow: '10px 10px 0 #000000',
            padding: '10px 26px',
            fontFamily: FONTS.display,
            fontSize: 44,
            textTransform: 'uppercase',
            transform: 'rotate(-2deg)',
          }}
        >
          {visual.caption}
        </div>
      )}
    </AbsoluteFill>
  );
};
