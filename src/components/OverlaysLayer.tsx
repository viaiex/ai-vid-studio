import React, {useMemo} from 'react';
import {Audio, Video} from '@remotion/media';
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {SceneOverlay} from '../schema/episode';
import {FONTS} from '../theme/fonts';
import {normalizeTypography} from '../utils/typography';
import {
  RoughPaths,
  makeRoughArrowDrawables,
  makeRoughBox,
  makeRoughEllipse,
  makeRoughLine,
} from './RoughSvg';

const IMPACT_SIZES = {
  sm: 64,
  md: 86,
  lg: 112,
  xl: 138,
} as const;

const ImpactTextItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'impact_text'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 320, mass: 0.55},
  });

  const scale = interpolate(pop, [0, 1], [1.28, 1]);
  const baseSize = IMPACT_SIZES[overlay.size];
  const text = normalizeTypography(overlay.text);
  const lenScale =
    text.length > 36 ? 0.62 : text.length > 26 ? 0.76 : text.length > 18 ? 0.88 : 1;
  const fontSize = Math.round(baseSize * lenScale);

  const posStyle: React.CSSProperties = (() => {
    switch (overlay.position) {
      case 'top':
        return {top: 90, left: 76, right: 76, textAlign: 'center'};
      case 'center':
        return {
          top: '50%',
          left: 76,
          right: 76,
          textAlign: 'center',
          transform: `translateY(-50%) rotate(${overlay.rotateDeg}deg) scale(${scale})`,
        };
      case 'upper-right':
        return {top: 112, right: 86, maxWidth: 820, textAlign: 'right'};
      case 'lower-left':
        return {bottom: 96, left: 86, maxWidth: 960, textAlign: 'left'};
      case 'lower-right':
        return {bottom: 96, right: 86, maxWidth: 960, textAlign: 'right'};
      case 'bottom':
      default:
        return {bottom: 92, left: 76, right: 76, textAlign: 'center'};
    }
  })();

  const baseTransform =
    overlay.position === 'center'
      ? posStyle.transform
      : `rotate(${overlay.rotateDeg}deg) scale(${scale})`;

  const strokeWidth = Math.round(fontSize * 0.14);

  return (
    <div
      style={{
        position: 'absolute',
        ...posStyle,
        transform: baseTransform,
        opacity: Math.min(1, pop * 2),
        pointerEvents: 'none',
        zIndex: 55,
      }}
    >
      <span
        style={{
          fontFamily: FONTS.display,
          fontSize,
          lineHeight: 1.02,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          color: overlay.color,
          WebkitTextStroke: `${strokeWidth}px #000000`,
          paintOrder: 'stroke fill',
          textShadow: '0 8px 0 rgba(0, 0, 0, 0.85)',
          display: 'inline-block',
          maxWidth: 1680,
          textWrap: 'balance',
        }}
      >
        {text}
      </span>
    </div>
  );
};

const TapeBannerItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'tape_banner'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const slam = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 290, mass: 0.6},
  });

  const translateX = interpolate(slam, [0, 1], [-180, 0]);
  const scale = interpolate(slam, [0, 1], [1.15, 1]);

  const text = normalizeTypography(overlay.text);
  const fontSize =
    text.length <= 18
      ? 86
      : text.length <= 26
        ? 70
        : text.length <= 34
          ? 56
          : text.length <= 44
            ? 44
            : 36;
  const padH = text.length > 30 ? 34 : 50;
  const padV = text.length > 30 ? 14 : 18;

  return (
    <div
      style={{
        position: 'absolute',
        top: `${overlay.yPct}%`,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 52,
      }}
    >
      <div
        style={{
          backgroundColor: overlay.bgColor,
          color: overlay.textColor,
          fontFamily: FONTS.display,
          fontSize,
          lineHeight: 1.05,
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
          padding: `${padV}px ${padH}px`,
          maxWidth: '88%',
          textAlign: 'center',
          boxShadow: '0 18px 46px rgba(0, 0, 0, 0.62)',
          transform: `translateX(${translateX}px) rotate(${overlay.rotateDeg}deg) scale(${scale})`,
          opacity: Math.min(1, slam * 2),
          overflowWrap: 'break-word',
          textWrap: 'balance',
        }}
      >
        {text}
      </div>
    </div>
  );
};

const HandArrowItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'hand_arrow'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const draw = spring({
    frame,
    fps,
    config: {damping: 18, stiffness: 210, mass: 0.7},
  });

  const {fromX, fromY, curveX, curveY, toX, toY, color} = overlay;
  const arrow = useMemo(
    () => makeRoughArrowDrawables(fromX, fromY, curveX, curveY, toX, toY, color, 11, 42),
    [fromX, fromY, curveX, curveY, toX, toY, color]
  );

  const headProgress = interpolate(draw, [0.55, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <RoughPaths drawable={arrow.shaft} progress={draw} dashLen={2200} blackHalo />
      {headProgress > 0.01 && (
        <>
          <RoughPaths drawable={arrow.wing1} progress={headProgress} dashLen={400} blackHalo />
          <RoughPaths drawable={arrow.wing2} progress={headProgress} dashLen={400} blackHalo />
        </>
      )}
    </svg>
  );
};

const SketchMarkItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'sketch_mark'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const draw = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 220, mass: 0.65},
  });

  const x = (overlay.xPct / 100) * 1920;
  const y = (overlay.yPct / 100) * 1080;
  const w = (overlay.wPct / 100) * 1920;
  const h = (overlay.hPct / 100) * 1080;

  const drawables = useMemo(() => {
    const opts = {
      stroke: overlay.color,
      strokeWidth: overlay.strokeWidth,
      fill: overlay.fill,
      fillStyle: 'hachure' as const,
      hachureGap: 16,
      roughness: 2.0,
      bowing: 1.5,
      seed: Math.round(overlay.xPct * 10 + overlay.yPct * 7) + 19,
    };
    if (overlay.shape === 'circle') {
      return [makeRoughEllipse(x + w / 2, y + h / 2, w, h, opts)];
    }
    if (overlay.shape === 'underline') {
      return [
        makeRoughLine(x, y + h, x + w, y + h, opts),
        makeRoughLine(x + 6, y + h + 10, x + w - 4, y + h + 8, {...opts, seed: opts.seed + 3}),
      ];
    }
    if (overlay.shape === 'cross') {
      return [
        makeRoughLine(x, y, x + w, y + h, opts),
        makeRoughLine(x + w, y, x, y + h, {...opts, seed: opts.seed + 5}),
      ];
    }
    return [makeRoughBox(x, y, w, h, opts)];
  }, [overlay, x, y, w, h]);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 51}}>
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{position: 'absolute', inset: 0}}
      >
        {drawables.map((d, i) => (
          <RoughPaths key={i} drawable={d} progress={draw} dashLen={2800} blackHalo />
        ))}
      </svg>
      {overlay.label && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(1620, Math.max(40, x)),
            top: Math.max(28, y - 54),
            backgroundColor: overlay.color,
            color: '#000000',
            border: '4px solid #000000',
            boxShadow: '7px 7px 0 #000000',
            padding: '4px 16px',
            fontFamily: FONTS.display,
            fontSize: 34,
            textTransform: 'uppercase',
            transform: `rotate(-2deg) scale(${interpolate(draw, [0, 1], [1.15, 1])})`,
            opacity: Math.min(1, draw * 2),
          }}
        >
          {overlay.label}
        </div>
      )}
    </AbsoluteFill>
  );
};

const StickerItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'sticker'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: {damping: 12, stiffness: 260, mass: 0.65},
  });
  const floatY = Math.sin(frame / 9) * 5;

  const resolvedSrc = overlay.src.startsWith('http')
    ? overlay.src
    : staticFile(overlay.src.replace(/^\/+/, ''));

  return (
    <div
      style={{
        position: 'absolute',
        left: `${overlay.xPct}%`,
        top: `${overlay.yPct}%`,
        transform: `translate(-50%, -50%) translateY(${floatY}px) rotate(${overlay.rotateDeg}deg) scale(${pop})`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        pointerEvents: 'none',
        zIndex: 47,
      }}
    >
      <Img
        src={resolvedSrc}
        style={{
          width: overlay.widthPx,
          height: 'auto',
          borderRadius: 0,
          border: '4px solid #000000',
          boxShadow: '10px 10px 0 #000000',
        }}
      />
      {overlay.label && (
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 48,
            color: '#ffffff',
            textTransform: 'uppercase',
            WebkitTextStroke: '7px #000000',
            paintOrder: 'stroke fill',
          }}
        >
          {overlay.label}
        </span>
      )}
    </div>
  );
};

const PipCardItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'pip_card'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 270, mass: 0.65},
  });

  const floatY = Math.sin(frame / 11) * 5;
  const mediaZoom = 1.02 + Math.min(0.08, frame * 0.0009);

  const cornerPos: React.CSSProperties = (() => {
    switch (overlay.corner) {
      case 'top-left':
        return {top: 72, left: 68};
      case 'top-right':
        return {top: 72, right: 68};
      case 'bottom-left':
        return {bottom: 76, left: 68};
      case 'bottom-right':
      default:
        return {bottom: 76, right: 68};
    }
  })();

  const resolvedSrc = overlay.src.startsWith('http')
    ? overlay.src
    : staticFile(overlay.src.replace(/^\/+/, ''));

  const slideY = interpolate(pop, [0, 1], [70, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        ...cornerPos,
        width: overlay.widthPx,
        borderRadius: 0,
        overflow: 'hidden',
        backgroundColor: '#000000',
        border: '5px solid #ffffff',
        boxShadow: '14px 14px 0 #000000',
        transform: `translateY(${slideY + floatY}px) rotate(${overlay.rotateDeg}deg) scale(${interpolate(
          pop,
          [0, 1],
          [0.82, 1]
        )})`,
        opacity: Math.min(1, pop * 2),
        pointerEvents: 'none',
        zIndex: 48,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          overflow: 'hidden',
          backgroundColor: '#0c0d11',
        }}
      >
        {overlay.mediaType === 'video' ? (
          <Video
            src={resolvedSrc}
            loop
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mediaZoom})`,
            }}
          />
        ) : (
          <Img
            src={resolvedSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mediaZoom})`,
            }}
          />
        )}

        {overlay.tag && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              backgroundColor: '#ff4f5e',
              color: '#000000',
              fontFamily: FONTS.display,
              fontSize: 22,
              padding: '5px 14px',
              borderRadius: 0,
              borderRight: '3px solid #000000',
              borderBottom: '3px solid #000000',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            {overlay.tag}
          </div>
        )}
      </div>

      {overlay.caption && (
        <div
          style={{
            padding: '10px 18px',
            backgroundColor: '#facc15',
            borderTop: '4px solid #000000',
            fontFamily: FONTS.display,
            fontSize: 34,
            letterSpacing: '0.03em',
            color: '#000000',
            textTransform: 'uppercase',
            textAlign: 'center',
          }}
        >
          {overlay.caption}
        </div>
      )}
    </div>
  );
};

const LiveCounterItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'live_counter'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: {damping: 13, stiffness: 290, mass: 0.58},
  });
  const countProgress = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: {damping: 20, stiffness: 135, mass: 0.85},
    durationInFrames: 32,
  });

  const currentVal = Math.round(
    overlay.fromValue + (overlay.toValue - overlay.fromValue) * countProgress
  );

  const isRight = overlay.corner.includes('right');
  const tiltDeg = isRight ? 2.2 : -2.2;

  const cornerPos: React.CSSProperties = (() => {
    switch (overlay.corner) {
      case 'top-left':
        return {top: 72, left: 68};
      case 'bottom-left':
        return {bottom: 76, left: 68};
      case 'bottom-right':
        return {bottom: 76, right: 68};
      case 'top-right':
      default:
        return {top: 72, right: 68};
    }
  })();

  // Bold neo-brutalist sticker block — sharp 0px corners, vivid solid fill, thick black border & hard offset shadow
  return (
    <div
      style={{
        position: 'absolute',
        ...cornerPos,
        minWidth: 256,
        borderRadius: 0,
        backgroundColor: overlay.accentColor,
        border: '5px solid #000000',
        boxShadow: '12px 12px 0 #000000',
        display: 'flex',
        flexDirection: 'column',
        transform: `translateY(${interpolate(pop, [0, 1], [-32, 0])}px) rotate(${tiltDeg}deg) scale(${interpolate(
          pop,
          [0, 1],
          [1.16, 1]
        )})`,
        opacity: Math.min(1, pop * 2.2),
        pointerEvents: 'none',
        zIndex: 49,
      }}
    >
      {/* Sharp jet-black editorial top header strip */}
      <div
        style={{
          backgroundColor: '#000000',
          padding: '7px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          fontFamily: FONTS.mono,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: '0.12em',
          color: '#ffffff',
          textTransform: 'uppercase',
        }}
      >
        <span>{overlay.label}</span>
        <span style={{color: overlay.accentColor}}>▲</span>
      </div>

      {/* Oversized high-contrast jet-black Anton stat */}
      <div
        style={{
          padding: '10px 24px 12px',
          fontFamily: FONTS.display,
          fontSize: 78,
          lineHeight: 0.96,
          letterSpacing: '0.01em',
          color: '#000000',
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {overlay.prefix ?? ''}
        {currentVal.toLocaleString('en-US')}
        {overlay.suffix ?? ''}
      </div>
    </div>
  );
};

const KineticTickerItem: React.FC<{
  overlay: Extract<SceneOverlay, {type: 'kinetic_ticker'}>;
}> = ({overlay}) => {
  const frame = useCurrentFrame();
  const scrollX = -(frame * 4.5) % 1920;
  const repeated = [...overlay.items, ...overlay.items, ...overlay.items, ...overlay.items];

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 54,
        backgroundColor: overlay.bgColor,
        borderTop: `3px solid ${overlay.accentColor}`,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 46,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 42,
          whiteSpace: 'nowrap',
          transform: `translate3d(${scrollX}px, 0, 0)`,
          fontFamily: FONTS.mono,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: '#f8fafc',
          textTransform: 'uppercase',
        }}
      >
        {repeated.map((txt, i) => (
          <React.Fragment key={i}>
            <span>{txt}</span>
            <span style={{color: overlay.accentColor}}>◆</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const OverlaysLayer: React.FC<{
  overlays: SceneOverlay[];
  sceneDurationInFrames: number;
}> = ({overlays, sceneDurationInFrames}) => {
  if (!overlays || overlays.length === 0) return null;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {overlays.map((overlay, idx) => {
        const startFrame = Math.min(
          Math.max(0, sceneDurationInFrames - 6),
          Math.round(overlay.delayFrac * sceneDurationInFrames)
        );
        const remaining = Math.max(6, sceneDurationInFrames - startFrame);

        return (
          <Sequence
            key={`${overlay.type}-${idx}`}
            from={startFrame}
            durationInFrames={remaining}
            layout="none"
          >
            {overlay.sfx !== 'none' && (
              <Audio
                src={staticFile(`sfx/${overlay.sfx}.wav`)}
                volume={overlay.sfx === 'boom' || overlay.sfx === 'vine_boom' ? 0.14 : 0.1}
              />
            )}
            {overlay.type === 'impact_text' && <ImpactTextItem overlay={overlay} />}
            {overlay.type === 'tape_banner' && <TapeBannerItem overlay={overlay} />}
            {overlay.type === 'hand_arrow' && <HandArrowItem overlay={overlay} />}
            {overlay.type === 'sketch_mark' && <SketchMarkItem overlay={overlay} />}
            {overlay.type === 'sticker' && <StickerItem overlay={overlay} />}
            {overlay.type === 'pip_card' && <PipCardItem overlay={overlay} />}
            {overlay.type === 'live_counter' && <LiveCounterItem overlay={overlay} />}
            {overlay.type === 'kinetic_ticker' && <KineticTickerItem overlay={overlay} />}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
