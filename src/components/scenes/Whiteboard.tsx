import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {WhiteboardVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';
import {normalizeTypography} from '../../utils/typography';
import {
  RoughPaths,
  makeRoughArrowDrawables,
  makeRoughBox,
  makeRoughEllipse,
  makeRoughLine,
} from '../RoughSvg';

type Props = {
  visual: z.infer<typeof WhiteboardVisualSchema>;
};

/**
 * Fireship-style hand-drawn whiteboard / chalkboard sketch scene powered by `roughjs`.
 * Sequentially draws 2–4 sketchy boxes/circles connected by hand-drawn arrows,
 * optional red cross-outs, and an optional hand-circled formula/takeaway.
 */
export const Whiteboard: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const isLight = visual.paperStyle === 'whiteboard';
  const bgColor = isLight ? '#f8fafc' : '#11151d';
  const fgColor = isLight ? '#0f172a' : '#f8fafc';
  const mutedColor = isLight ? '#475569' : '#94a3b8';
  const gridColor = isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.09)';

  const count = visual.items.length;
  const stagger = Math.max(7, Math.floor((durationInFrames * 0.5) / count));
  const titlePop = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 250, mass: 0.65},
  });

  const titleWidth = Math.min(1180, Math.max(460, visual.title.length * 36));
  const titleUnderline = useMemo(
    () =>
      makeRoughLine(10, 14, titleWidth - 10, 14, {
        stroke: isLight ? '#2563eb' : '#facc15',
        strokeWidth: 7,
        roughness: 1.9,
        seed: 101,
      }),
    [titleWidth, isLight]
  );

  const boxW = count === 4 ? 340 : count === 3 ? 430 : 540;
  const boxH = 290;

  const nodeShapes = useMemo(
    () =>
      visual.items.map((item, idx) => {
        const stroke = item.accentColor ?? (isLight ? '#0f172a' : '#facc15');
        const fill =
          item.shape === 'box'
            ? isLight
              ? 'rgba(37, 99, 235, 0.07)'
              : 'rgba(250, 204, 21, 0.07)'
            : undefined;
        if (item.shape === 'circle') {
          return makeRoughEllipse(boxW / 2, boxH / 2, boxW - 22, boxH - 18, {
            stroke,
            strokeWidth: 7,
            seed: 200 + idx * 13,
          });
        }
        if (item.shape === 'underline') {
          return makeRoughLine(22, boxH - 26, boxW - 22, boxH - 26, {
            stroke,
            strokeWidth: 8,
            seed: 200 + idx * 13,
          });
        }
        return makeRoughBox(12, 12, boxW - 24, boxH - 24, {
          stroke,
          fill,
          fillStyle: 'hachure',
          hachureGap: 14,
          strokeWidth: 6,
          seed: 200 + idx * 13,
        });
      }),
    [visual.items, boxW, boxH, isLight]
  );

  const crossLines = useMemo(
    () =>
      visual.items.map((_, idx) => ({
        a: makeRoughLine(28, 28, boxW - 28, boxH - 28, {
          stroke: '#ff4f5e',
          strokeWidth: 10,
          seed: 400 + idx * 7,
        }),
        b: makeRoughLine(boxW - 28, 28, 28, boxH - 28, {
          stroke: '#ff4f5e',
          strokeWidth: 10,
          seed: 401 + idx * 7,
        }),
      })),
    [visual.items, boxW, boxH]
  );

  const connectorArrows = useMemo(
    () =>
      Array.from({length: Math.max(0, count - 1)}, (_, idx) =>
        makeRoughArrowDrawables(
          8,
          44,
          46,
          idx % 2 === 0 ? 28 : 58,
          82,
          44,
          isLight ? '#0f172a' : '#38bdf8',
          6,
          500 + idx * 11
        )
      ),
    [count, isLight]
  );

  const formulaText = visual.formula ? normalizeTypography(visual.formula) : undefined;
  const formulaW = formulaText
    ? Math.min(1560, Math.max(520, formulaText.length * 30 + 180))
    : 520;
  const formulaOval = useMemo(
    () =>
      makeRoughEllipse(formulaW / 2, 60, formulaW - 22, 108, {
        stroke: '#ff4f5e',
        strokeWidth: 7,
        roughness: 2.2,
        seed: 777,
      }),
    [formulaW]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
        backgroundSize: '48px 48px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 72px',
        gap: 40,
      }}
    >
      {/* Header + Hand-Drawn Underline */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          opacity: titlePop,
          transform: `translateY(${interpolate(titlePop, [0, 1], [-18, 0])}px)`,
        }}
      >
        {visual.kicker && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: isLight ? '#2563eb' : '#facc15',
            }}
          >
            {visual.kicker}
          </div>
        )}
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 70,
            lineHeight: 1.02,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: fgColor,
            textAlign: 'center',
          }}
        >
          {normalizeTypography(visual.title)}
        </div>
        <svg width={titleWidth} height={28} style={{overflow: 'visible'}}>
          <RoughPaths drawable={titleUnderline} progress={titlePop} dashLen={titleWidth * 2} />
        </svg>
      </div>

      {/* Sequential Sketch Nodes + Arrows */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          width: '100%',
        }}
      >
        {visual.items.map((item, idx) => {
          const start = idx * stagger + 4;
          const drawProg = spring({
            frame: Math.max(0, frame - start),
            fps,
            config: {damping: 18, stiffness: 210, mass: 0.7},
          });
          const arrowProg = spring({
            frame: Math.max(0, frame - (start + 6)),
            fps,
            config: {damping: 18, stiffness: 220, mass: 0.65},
          });
          const crossProg = spring({
            frame: Math.max(0, frame - (start + 10)),
            fps,
            config: {damping: 16, stiffness: 240, mass: 0.6},
          });
          const accent = item.accentColor ?? (isLight ? '#2563eb' : '#facc15');
          const tilt = idx % 2 === 0 ? -1.1 : 1.1;

          return (
            <React.Fragment key={`${item.label}-${idx}`}>
              <div
                style={{
                  position: 'relative',
                  width: boxW,
                  height: boxH,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '28px 30px',
                  transform: `rotate(${tilt}deg) scale(${interpolate(drawProg, [0, 1], [0.9, 1])})`,
                  opacity: Math.min(1, drawProg * 2),
                }}
              >
                <svg
                  width={boxW}
                  height={boxH}
                  viewBox={`0 0 ${boxW} ${boxH}`}
                  style={{position: 'absolute', inset: 0, overflow: 'visible'}}
                >
                  <RoughPaths drawable={nodeShapes[idx]} progress={drawProg} dashLen={2200} />
                  {item.crossedOut && (
                    <>
                      <RoughPaths drawable={crossLines[idx].a} progress={crossProg} dashLen={900} />
                      <RoughPaths drawable={crossLines[idx].b} progress={crossProg} dashLen={900} />
                    </>
                  )}
                </svg>

                {item.step && (
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 21,
                      fontWeight: 800,
                      color: accent,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      marginBottom: 8,
                    }}
                  >
                    {item.step}
                  </div>
                )}

                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: count === 4 ? 42 : 48,
                    lineHeight: 1.04,
                    color: fgColor,
                    textAlign: 'center',
                    textTransform: 'uppercase',
                  }}
                >
                  {normalizeTypography(item.label)}
                </div>

                {item.subtext && (
                  <div
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 22,
                      fontWeight: 600,
                      lineHeight: 1.28,
                      color: mutedColor,
                      textAlign: 'center',
                      marginTop: 10,
                    }}
                  >
                    {item.subtext}
                  </div>
                )}
              </div>

              {idx < count - 1 && (
                <svg
                  width={92}
                  height={88}
                  viewBox="0 0 92 88"
                  style={{flexShrink: 0, overflow: 'visible', opacity: arrowProg}}
                >
                  <RoughPaths drawable={connectorArrows[idx].shaft} progress={arrowProg} dashLen={260} />
                  <RoughPaths drawable={connectorArrows[idx].wing1} progress={arrowProg} dashLen={120} />
                  <RoughPaths drawable={connectorArrows[idx].wing2} progress={arrowProg} dashLen={120} />
                </svg>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Optional Hand-Circled Bottom Formula / Punchline */}
      {formulaText && (
        <div
          style={{
            position: 'relative',
            width: formulaW,
            height: 120,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {(() => {
            const fProg = spring({
              frame: Math.max(0, frame - Math.round(durationInFrames * 0.4)),
              fps,
              config: {damping: 16, stiffness: 220, mass: 0.65},
            });
            return (
              <>
                <svg
                  width={formulaW}
                  height={120}
                  viewBox={`0 0 ${formulaW} 120`}
                  style={{position: 'absolute', inset: 0, overflow: 'visible'}}
                >
                  <RoughPaths drawable={formulaOval} progress={fProg} dashLen={3200} />
                </svg>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: formulaText.length > 36 ? 40 : 46,
                    color: isLight ? '#0f172a' : '#facc15',
                    letterSpacing: '0.03em',
                    textTransform: 'uppercase',
                    opacity: fProg,
                    padding: '0 44px',
                    textAlign: 'center',
                  }}
                >
                  {formulaText}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {visual.note && (
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 21,
            fontWeight: 700,
            color: mutedColor,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        >
          {visual.note}
        </div>
      )}
    </AbsoluteFill>
  );
};
