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

  const maxVal = Math.max(...visual.bars.map((b) => b.value), 1) * 1.18;
  const chartW = 1320;
  const chartH = 610;
  // Generous left gutter (175px) so Y-axis title and formatted tick labels NEVER collide
  const padL = 175;
  const padR = 44;
  const padT = 68;
  const padB = 108;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const fmt = (v: number) =>
    `${visual.unitPrefix ?? ''}${v.toLocaleString('en-US')}${visual.unitSuffix ?? ''}`;

  const driftScale =
    1 + Math.min(0.035, (frame / Math.max(1, durationInFrames)) * 0.035);
  const driftTilt = Math.sin(frame / 42) * 0.35;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '72px 72px 64px',
      }}
    >
      {/* Sharp neo-brutalist benchmark paper sheet with clear safe-zone margins */}
      <div
        style={{
          width: 1460,
          height: 880,
          backgroundColor: paperBg,
          borderRadius: 0,
          border: '5px solid #000000',
          padding: '38px 54px 32px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '18px 18px 0 #000000',
          transform: `scale(${driftScale}) rotate(${driftTilt}deg)`,
        }}
      >
        {/* Left-aligned title constrained to 74% width so top-right stat blocks NEVER collide */}
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 38,
            fontWeight: 800,
            color: fg,
            textAlign: 'left',
            maxWidth: '74%',
            lineHeight: 1.12,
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
                  x={padL - 16}
                  y={y + 7}
                  textAnchor="end"
                  fill={muted}
                  fontFamily={FONTS.mono}
                  fontSize={20}
                >
                  {fmt(tickVal)}
                </text>
              </g>
            );
          })}

          {/* Y axis & X axis lines */}
          <line
            x1={padL}
            x2={padL}
            y1={padT}
            y2={padT + innerH}
            stroke={muted}
            strokeWidth={2.5}
          />
          <line
            x1={padL}
            x2={chartW - padR}
            y1={padT + innerH}
            y2={padT + innerH}
            stroke={muted}
            strokeWidth={2.5}
          />

          {/* Y-axis label safely pinned in the far-left gutter (x=24) away from tick text */}
          {visual.yAxisLabel && (
            <text
              x={24}
              y={padT + innerH / 2}
              textAnchor="middle"
              fill={fg}
              fontFamily={FONTS.sans}
              fontSize={22}
              fontWeight={700}
              transform={`rotate(-90 24 ${padT + innerH / 2})`}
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
            const barW = Math.min(132, slotW * 0.6);
            const x = padL + slotW * idx + (slotW - barW) / 2;
            const targetH = (bar.value / maxVal) * innerH;
            const h = Math.max(6, targetH * grow);
            const y = padT + innerH - h;
            const fill = bar.striped
              ? 'url(#diag-stripe)'
              : bar.color ?? (isLight ? '#cbd5e1' : '#475569');

            return (
              <g key={`${bar.label}-${bar.sublabel ?? idx}`}>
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
                  fontSize={24}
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
                    fontSize={19}
                    fontStyle="italic"
                  >
                    {bar.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {visual.source && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 18,
              color: muted,
              textAlign: 'right',
            }}
          >
            Source: {visual.source}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
