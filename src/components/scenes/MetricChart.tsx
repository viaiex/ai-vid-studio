import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {AccentColor, MetricChartVisualSchema} from '../../schema/episode';
import {SPRING_SMOOTH, SPRING_SNAPPY, THEME, getAccent} from '../../theme/tokens';

type Props = {
  visual: z.infer<typeof MetricChartVisualSchema>;
  fallbackAccent?: AccentColor;
};

export const MetricChart: React.FC<Props> = ({visual, fallbackAccent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = getAccent(visual.accent ?? fallbackAccent);

  const maxValue = Math.max(...visual.points.map((p) => p.value), 1) * 1.15;
  const chartW = 1220;
  const chartH = 420;
  const padX = 64;
  const padY = 44;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const lineProgress = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: SPRING_SMOOTH,
    durationInFrames: 34,
  });

  const formatVal = (v: number) =>
    `${visual.unitPrefix ?? ''}${v.toLocaleString('en-US')}${visual.unitSuffix ?? ''}`;

  return (
    <div
      style={{
        width: 1400,
        padding: '40px 52px 44px',
        borderRadius: 28,
        backgroundColor: THEME.bgCard,
        border: `1.5px solid ${THEME.borderStrong}`,
        boxShadow: '0 32px 90px rgba(0,0,0,0.58)',
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: THEME.fontSans,
              fontSize: 42,
              fontWeight: 800,
              color: THEME.text,
              letterSpacing: '-0.02em',
            }}
          >
            {visual.title}
          </div>
          {visual.subtitle && (
            <div
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 20,
                color: THEME.textMuted,
                marginTop: 6,
              }}
            >
              {visual.subtitle}
            </div>
          )}
        </div>

        {visual.callout && (
          <div
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 22,
              fontWeight: 800,
              color: palette.textOnPrimary,
              backgroundColor: palette.primary,
              padding: '10px 20px',
              borderRadius: 12,
              boxShadow: `0 0 28px ${palette.glow}`,
              flexShrink: 0,
            }}
          >
            {visual.callout}
          </div>
        )}
      </div>

      {/* SVG Chart */}
      <svg
        width={chartW}
        height={chartH + 54}
        viewBox={`0 0 ${chartW} ${chartH + 54}`}
        style={{alignSelf: 'center', overflow: 'visible'}}
      >
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              x2={chartW - padX}
              y1={y}
              y2={y}
              stroke="rgba(148, 163, 184, 0.14)"
              strokeDasharray="6 6"
              strokeWidth={1.5}
            />
          );
        })}

        {visual.chartType === 'bar'
          ? visual.points.map((pt, idx) => {
              const barGrow = spring({
                frame: Math.max(0, frame - idx * 4),
                fps,
                config: SPRING_SNAPPY,
              });
              const slotW = innerW / visual.points.length;
              const barW = Math.min(110, slotW * 0.58);
              const x = padX + slotW * idx + (slotW - barW) / 2;
              const targetH = (pt.value / maxValue) * innerH;
              const h = Math.max(4, targetH * barGrow);
              const y = padY + innerH - h;
              const isPeak = pt.highlight || idx === visual.points.length - 1;

              return (
                <g key={pt.label}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={12}
                    fill={isPeak ? palette.primary : 'rgba(148, 163, 184, 0.34)'}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 14}
                    textAnchor="middle"
                    fill={isPeak ? palette.primary : THEME.text}
                    fontFamily={THEME.fontMono}
                    fontSize={22}
                    fontWeight={800}
                    opacity={barGrow}
                  >
                    {formatVal(pt.value)}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={chartH + 18}
                    textAnchor="middle"
                    fill={THEME.textMuted}
                    fontFamily={THEME.fontMono}
                    fontSize={21}
                    fontWeight={600}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })
          : (() => {
              const coords = visual.points.map((pt, idx) => {
                const x =
                  padX +
                  (innerW / Math.max(1, visual.points.length - 1)) * idx;
                const y = padY + innerH - (pt.value / maxValue) * innerH;
                return {x, y, pt};
              });

              const pathD = coords
                .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
                .join(' ');
              const areaD = `${pathD} L ${coords[coords.length - 1].x} ${
                padY + innerH
              } L ${coords[0].x} ${padY + innerH} Z`;

              const revealW = interpolate(lineProgress, [0, 1], [0, chartW]);

              return (
                <>
                  <defs>
                    <clipPath id="line-reveal">
                      <rect x={0} y={0} width={revealW} height={chartH + 60} />
                    </clipPath>
                    <linearGradient id="line-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={palette.primary} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <g clipPath="url(#line-reveal)">
                    <path d={areaD} fill="url(#line-fill)" />
                    <path
                      d={pathD}
                      fill="none"
                      stroke={palette.primary}
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  {coords.map((c, idx) => {
                    const dotSpring = spring({
                      frame: Math.max(0, frame - 8 - idx * 4),
                      fps,
                      config: SPRING_SNAPPY,
                    });
                    const isPeak = c.pt.highlight || idx === coords.length - 1;
                    return (
                      <g key={c.pt.label}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isPeak ? 11 * dotSpring : 8 * dotSpring}
                          fill={isPeak ? palette.primary : THEME.bgCard}
                          stroke={palette.primary}
                          strokeWidth={4}
                        />
                        <text
                          x={c.x}
                          y={c.y - 20}
                          textAnchor="middle"
                          fill={isPeak ? palette.primary : THEME.text}
                          fontFamily={THEME.fontMono}
                          fontSize={22}
                          fontWeight={800}
                          opacity={dotSpring}
                        >
                          {formatVal(c.pt.value)}
                        </text>
                        <text
                          x={c.x}
                          y={chartH + 18}
                          textAnchor="middle"
                          fill={THEME.textMuted}
                          fontFamily={THEME.fontMono}
                          fontSize={21}
                          fontWeight={600}
                        >
                          {c.pt.label}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            })()}
      </svg>
    </div>
  );
};
