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
import type {FlowDiagramVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof FlowDiagramVisualSchema>;
};

/**
 * Animated technical architecture / mechanism explainer diagram.
 * Sequentially slams in 2-4 sharp neo-brutalist nodes connected by live drawing
 * arrows so technical mechanisms actually TEACH visually instead of sitting on static text.
 */
export const FlowDiagram: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const count = visual.nodes.length;
  const stagger = Math.max(8, Math.floor((durationInFrames * 0.55) / count));
  const titlePop = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 260, mass: 0.6},
  });

  const cardWidth = count === 4 ? 360 : count === 3 ? 450 : 580;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '76px 72px',
        gap: 44,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          transform: `translateY(${interpolate(titlePop, [0, 1], [-24, 0])}px)`,
          opacity: titlePop,
        }}
      >
        {visual.kicker && (
          <div
            style={{
              backgroundColor: '#ff4f5e',
              color: '#000000',
              border: '4px solid #000000',
              boxShadow: '6px 6px 0 #000000',
              padding: '5px 18px',
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            {visual.kicker}
          </div>
        )}
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 72,
            color: '#ffffff',
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            textShadow: '0 8px 0 #000000',
            textAlign: 'center',
          }}
        >
          {visual.title}
        </div>
      </div>

      {/* Horizontal Node Pipeline */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          width: '100%',
        }}
      >
        {visual.nodes.map((node, idx) => {
          const start = idx * stagger + 4;
          const pop = spring({
            frame: Math.max(0, frame - start),
            fps,
            config: {damping: 14, stiffness: 260, mass: 0.62},
          });
          const arrowPop = spring({
            frame: Math.max(0, frame - (start + 6)),
            fps,
            config: {damping: 16, stiffness: 220, mass: 0.65},
          });
          const bob = Math.sin((frame + idx * 14) / 18) * 4;
          const tilt = idx % 2 === 0 ? -0.9 : 0.9;

          const resolvedImg = node.image
            ? node.image.startsWith('http')
              ? node.image
              : staticFile(node.image.replace(/^\/+/, ''))
            : null;

          return (
            <React.Fragment key={`${node.step}-${idx}`}>
              <div
                style={{
                  width: cardWidth,
                  backgroundColor: '#151822',
                  border: `5px solid ${node.accentColor}`,
                  boxShadow: '14px 14px 0 #000000',
                  borderRadius: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  transform: `translateY(${interpolate(pop, [0, 1], [60, 0]) + bob}px) rotate(${tilt}deg) scale(${interpolate(
                    pop,
                    [0, 1],
                    [0.86, 1]
                  )})`,
                  opacity: Math.min(1, pop * 2),
                }}
              >
                {/* Solid Accent Step Header */}
                <div
                  style={{
                    backgroundColor: node.accentColor,
                    color: '#000000',
                    borderBottom: '4px solid #000000',
                    padding: '10px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: FONTS.mono,
                    fontSize: 22,
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                  }}
                >
                  <span>{node.step}</span>
                  <span>●</span>
                </div>

                {resolvedImg && (
                  <div
                    style={{
                      width: '100%',
                      height: 180,
                      overflow: 'hidden',
                      borderBottom: '4px solid #000000',
                    }}
                  >
                    <Img
                      src={resolvedImg}
                      style={{width: '100%', height: '100%', objectFit: 'cover'}}
                    />
                  </div>
                )}

                <div
                  style={{
                    padding: '26px 24px 28px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: count === 4 ? 42 : 48,
                      lineHeight: 1.04,
                      color: '#ffffff',
                      textTransform: 'uppercase',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {node.title}
                  </div>
                  {node.detail && (
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 23,
                        fontWeight: 600,
                        lineHeight: 1.32,
                        color: '#cbd5e1',
                      }}
                    >
                      {node.detail}
                    </div>
                  )}
                </div>
              </div>

              {/* Animated Arrow Connector */}
              {idx < count - 1 && (
                <div
                  style={{
                    width: 68,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: arrowPop,
                    transform: `translateX(${interpolate(arrowPop, [0, 1], [-18, 0])}px) scale(${arrowPop})`,
                    flexShrink: 0,
                  }}
                >
                  <svg width="68" height="44" viewBox="0 0 68 44">
                    <line
                      x1="4"
                      y1="22"
                      x2="52"
                      y2="22"
                      stroke="#ffffff"
                      strokeWidth="8"
                      strokeLinecap="square"
                    />
                    <polyline
                      points="38,8 58,22 38,36"
                      fill="none"
                      stroke="#facc15"
                      strokeWidth="8"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {visual.footerNote && (
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 24,
            fontWeight: 700,
            color: '#94a3b8',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            opacity: interpolate(frame, [16, 26], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {visual.footerNote}
        </div>
      )}
    </AbsoluteFill>
  );
};
