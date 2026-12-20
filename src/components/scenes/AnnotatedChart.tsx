import React from 'react';
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {AnnotatedChartVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof AnnotatedChartVisualSchema>;
};

export const AnnotatedChart: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const isLight = visual.paperStyle === 'light';
  const paperBg = isLight ? '#ffffff' : '#141720';
  const fg = isLight ? '#111827' : '#f8fafc';
  const muted = isLight ? '#4b5563' : '#94a3b8';
  const gridColor = isLight ? '#e5e7eb' : 'rgba(148,163,184,0.18)';

  const maxVal = Math.max(...visual.bars.map((b) => b.value), 1) * 1.15;
  const chartW = 1320;
  const chartH = 660;
  const padL = 110;
  const padR = 40;
  const padT = 80;
  const padB = 110;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const fmt = (v: number) =>
    `${visual.unitPrefix ?? ''}${v.toLocaleString('en-US')}${visual.unitSuffix ?? ''}`;

  const driftScale = 1 + Math.min(0.05, (frame / Math.max(1, durationInFrames)) * 0.05);
  const driftTilt = Math.sin(frame / 36) * 0.45;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Authentic matplotlib / paper benchmark sheet floating on dark canvas */}
      <div
        style={{
          width: 1460,
          height: 940,
          backgroundColor: paperBg,
          borderRadius: 0,
          border: '5px solid #000000',
          padding: '44px 64px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '18px 18px 0 #000000',
          transform: `scale(${driftScale}) rotate(${driftTilt}deg)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 42,
            fontWeight: 700,
            color: fg,
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {visual.title}
        </div>

        <svg
          width={chartW}
          height={chartH}
          viewBox={`0 0 ${chartW} ${chartH}`}
          style={{alignSelf: 'center', overflow: 'visible'}}
        >
          <defs>
            <pattern
              id="diag-stripe"
              width="14"
              height="14"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="14" height="14" fill="#4f6ef7" />
              <line x1="0" y1="0" x2="0" y2="14" stroke="#93c5fd" strokeWidth="5" />
            </pattern>
          </defs>

          {/* Horizontal grid + Y ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + innerH * (1 - t);
            const tickVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={chartW - padR}
                  y1={y}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth={2}
                />
                <text
                  x={padL - 18}
                  y={y + 8}
                  textAnchor="end"
                  fill={muted}
                  fontFamily={FONTS.mono}
                  fontSize={22}
                >
                  {fmt(tickVal)}
                </text>
              </g>
            );
          })}

          {/* Y axis & X axis lines */}
          <line x1={padL} x2={padL} y1={padT} y2={padT + innerH} stroke={muted} strokeWidth={2.5} />
          <line
            x1={padL}
            x2={chartW - padR}
            y1={padT + innerH}
            y2={padT + innerH}
            stroke={muted}
            strokeWidth={2.5}
          />

          {visual.yAxisLabel && (
            <text
              x={22}
              y={padT + innerH / 2}
              textAnchor="middle"
              fill={fg}
              fontFamily={FONTS.sans}
              fontSize={24}
              fontWeight={700}
              transform={`rotate(-90 22 ${padT + innerH / 2})`}
            >
              {visual.yAxisLabel}
            </text>
          )}

          {visual.bars.map((bar, idx) => {
            const grow = spring({
              frame: Math.max(0, frame - idx * 3),
              fps,
              config: {damping: 16, stiffness: 240, mass: 0.7},
            });
            const slotW = innerW / visual.bars.length;
            const barW = Math.min(130, slotW * 0.62);
            const x = padL + slotW * idx + (slotW - barW) / 2;
            const targetH = (bar.value / maxVal) * innerH;
            const h = Math.max(4, targetH * grow);
            const y = padT + innerH - h;
            const fill = bar.striped
              ? 'url(#diag-stripe)'
              : bar.color ?? (isLight ? '#cbd5e1' : '#475569');

            return (
              <g key={bar.label}>
                <rect x={x} y={y} width={barW} height={h} fill={fill} />
                <text
                  x={x + barW / 2}
                  y={y - 14}
                  textAnchor="middle"
                  fill={fg}
                  fontFamily={FONTS.mono}
                  fontSize={24}
                  fontWeight={700}
                  opacity={grow}
                >
                  {fmt(bar.value)}
                </text>
                <text
                  x={x + barW / 2}
                  y={padT + innerH + 38}
                  textAnchor="middle"
                  fill={fg}
                  fontFamily={FONTS.sans}
                  fontSize={25}
                  fontWeight={700}
                >
                  {bar.label}
                </text>
                {bar.sublabel && (
                  <text
                    x={x + barW / 2}
                    y={padT + innerH + 68}
                    textAnchor="middle"
                    fill={muted}
                    fontFamily={FONTS.sans}
                    fontSize={20}
                    fontStyle="italic"
                  >
                    {bar.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 18,
            color: muted,
            textAlign: 'right',
          }}
        >
          Source: Public Startup Benchmarks & Reported ARR Milestones
        </div>
      </div>
    </AbsoluteFill>
  );
};
