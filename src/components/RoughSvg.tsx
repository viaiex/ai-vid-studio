import React from 'react';
import rough from 'roughjs';
import type {Drawable, Options} from 'roughjs/bin/core';
import type {Point} from 'roughjs/bin/geometry';

const gen = rough.generator();

export type RoughPathProps = {
  drawable: Drawable;
  progress?: number;
  dashLen?: number;
  blackHalo?: boolean;
  strokeWidthOverride?: number;
};

/**
 * Converts a deterministic `roughjs` Drawable into React `<path>` elements
 * with optional draw-on progress (`0..1`) and a high-contrast black halo
 * so sketchy strokes stay crisp over bright screenshots, memes, or video.
 */
export const RoughPaths: React.FC<RoughPathProps> = ({
  drawable,
  progress = 1,
  dashLen = 2400,
  blackHalo = false,
  strokeWidthOverride,
}) => {
  const paths = gen.toPaths(drawable);
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = dashLen * (1 - clamped);

  return (
    <>
      {blackHalo &&
        paths.map((p, i) => {
          if (p.fill && p.fill !== 'none' && p.stroke === 'none') return null;
          const sw = strokeWidthOverride ?? p.strokeWidth ?? 4;
          return (
            <path
              key={`halo-${i}`}
              d={p.d}
              fill="none"
              stroke="#000000"
              strokeWidth={sw + 10}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={clamped < 1 ? dashLen : undefined}
              strokeDashoffset={clamped < 1 ? offset : undefined}
            />
          );
        })}
      {paths.map((p, i) => {
        const sw = strokeWidthOverride ?? p.strokeWidth ?? 4;
        const isFillOnly = p.stroke === 'none' && Boolean(p.fill);
        return (
          <path
            key={`rough-${i}`}
            d={p.d}
            fill={p.fill && p.fill !== 'none' ? p.fill : 'none'}
            stroke={p.stroke && p.stroke !== 'none' ? p.stroke : 'none'}
            strokeWidth={isFillOnly ? 0 : sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={!isFillOnly && clamped < 1 ? dashLen : undefined}
            strokeDashoffset={!isFillOnly && clamped < 1 ? offset : undefined}
          />
        );
      })}
    </>
  );
};

export function makeRoughArrowDrawables(
  fromX: number,
  fromY: number,
  curveX: number,
  curveY: number,
  toX: number,
  toY: number,
  color: string,
  strokeWidth = 10,
  seed = 42
): {shaft: Drawable; wing1: Drawable; wing2: Drawable} {
  // Sample quadratic curve into points for rough.curve()
  const pts: Point[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const x = inv * inv * fromX + 2 * inv * t * curveX + t * t * toX;
    const y = inv * inv * fromY + 2 * inv * t * curveY + t * t * toY;
    pts.push([x, y]);
  }

  const angle = Math.atan2(toY - curveY, toX - curveX);
  const headLen = Math.max(36, strokeWidth * 4.5);
  const w1x = toX - headLen * Math.cos(angle - 0.52);
  const w1y = toY - headLen * Math.sin(angle - 0.52);
  const w2x = toX - headLen * Math.cos(angle + 0.52);
  const w2y = toY - headLen * Math.sin(angle + 0.52);

  const opts: Options = {
    stroke: color,
    strokeWidth,
    roughness: 1.5,
    bowing: 1.2,
    seed,
  };

  return {
    shaft: gen.curve(pts, opts),
    wing1: gen.line(w1x, w1y, toX, toY, {...opts, seed: seed + 1}),
    wing2: gen.line(w2x, w2y, toX, toY, {...opts, seed: seed + 2}),
  };
}

export function makeRoughEllipse(
  cx: number,
  cy: number,
  w: number,
  h: number,
  options: Options = {}
): Drawable {
  return gen.ellipse(cx, cy, Math.max(12, w), Math.max(12, h), {
    roughness: 2.0,
    bowing: 1.6,
    strokeWidth: 7,
    seed: 17,
    ...options,
  });
}

export function makeRoughBox(
  x: number,
  y: number,
  w: number,
  h: number,
  options: Options = {}
): Drawable {
  return gen.rectangle(x, y, Math.max(12, w), Math.max(12, h), {
    roughness: 1.8,
    bowing: 1.4,
    strokeWidth: 6,
    seed: 23,
    ...options,
  });
}

export function makeRoughLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: Options = {}
): Drawable {
  return gen.line(x1, y1, x2, y2, {
    roughness: 1.7,
    bowing: 1.3,
    strokeWidth: 7,
    seed: 31,
    ...options,
  });
}
