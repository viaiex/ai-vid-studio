import React from 'react';
import {Audio} from '@remotion/media';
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
  const fontSize = IMPACT_SIZES[overlay.size];

  const posStyle: React.CSSProperties = (() => {
    switch (overlay.position) {
      case 'top':
        return {top: 76, left: 64, right: 64, textAlign: 'center'};
      case 'center':
        return {
          top: '50%',
          left: 64,
          right: 64,
          textAlign: 'center',
          transform: `translateY(-50%) rotate(${overlay.rotateDeg}deg) scale(${scale})`,
        };
      case 'upper-right':
        return {top: 120, right: 90, maxWidth: 820, textAlign: 'right'};
      case 'lower-left':
        return {bottom: 92, left: 86, maxWidth: 960, textAlign: 'left'};
      case 'lower-right':
        return {bottom: 92, right: 86, maxWidth: 960, textAlign: 'right'};
      case 'bottom':
      default:
        return {bottom: 84, left: 64, right: 64, textAlign: 'center'};
    }
  })();

  const baseTransform =
    overlay.position === 'center'
      ? posStyle.transform
      : `rotate(${overlay.rotateDeg}deg) scale(${scale})`;

  // Crisp, thick black meme outline matching Fireship's DEEPSEEK / CHINESE MATH SUPREMACY text
  const strokeWidth = Math.round(fontSize * 0.14);

  return (
    <div
      style={{
        position: 'absolute',
        ...posStyle,
        transform: baseTransform,
        opacity: Math.min(1, pop * 2),
        pointerEvents: 'none',
        zIndex: 50,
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
        }}
      >
        {overlay.text}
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
        zIndex: 48,
      }}
    >
      <div
        style={{
          backgroundColor: overlay.bgColor,
          color: overlay.textColor,
          fontFamily: FONTS.display,
          fontSize: 96,
          lineHeight: 1,
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
          padding: '20px 54px',
          boxShadow: '0 18px 46px rgba(0, 0, 0, 0.62)',
          transform: `translateX(${translateX}px) rotate(${overlay.rotateDeg}deg) scale(${scale})`,
          opacity: Math.min(1, slam * 2),
          whiteSpace: 'nowrap',
        }}
      >
        {overlay.text}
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

  const {fromX, fromY, curveX, curveY, toX, toY} = overlay;
  const pathD = `M ${fromX} ${fromY} Q ${curveX} ${curveY} ${toX} ${toY}`;

  // Tangent at end of quadratic Bezier is (to - curve)
  const angle = Math.atan2(toY - curveY, toX - curveX);
  const headLen = 58;
  const wing1X = toX - headLen * Math.cos(angle - 0.55);
  const wing1Y = toY - headLen * Math.sin(angle - 0.55);
  const wing2X = toX - headLen * Math.cos(angle + 0.55);
  const wing2Y = toY - headLen * Math.sin(angle + 0.55);
  const headD = `M ${wing1X} ${wing1Y} L ${toX} ${toY} L ${wing2X} ${wing2Y}`;

  const totalDash = 1800;
  const dashOffset = interpolate(draw, [0, 1], [totalDash, 0]);
  const headOpacity = interpolate(draw, [0.65, 1], [0, 1], {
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
        zIndex: 46,
      }}
    >
      {/* Thick black cartoon outer stroke */}
      <path
        d={pathD}
        fill="none"
        stroke="#000000"
        strokeWidth={34}
        strokeLinecap="round"
        strokeDasharray={totalDash}
        strokeDashoffset={dashOffset}
      />
      <path
        d={headD}
        fill="none"
        stroke="#000000"
        strokeWidth={34}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={headOpacity}
      />
      {/* Inner crisp white/colored stroke */}
      <path
        d={pathD}
        fill="none"
        stroke={overlay.color}
        strokeWidth={18}
        strokeLinecap="round"
        strokeDasharray={totalDash}
        strokeDashoffset={dashOffset}
      />
      <path
        d={headD}
        fill="none"
        stroke={overlay.color}
        strokeWidth={18}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={headOpacity}
      />
    </svg>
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

  const resolvedSrc = overlay.src.startsWith('http')
    ? overlay.src
    : staticFile(overlay.src.replace(/^\/+/, ''));

  return (
    <div
      style={{
        position: 'absolute',
        left: `${overlay.xPct}%`,
        top: `${overlay.yPct}%`,
        transform: `translate(-50%, -50%) rotate(${overlay.rotateDeg}deg) scale(${pop})`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        pointerEvents: 'none',
        zIndex: 45,
      }}
    >
      <Img
        src={resolvedSrc}
        style={{
          width: overlay.widthPx,
          height: 'auto',
          borderRadius: 14,
          boxShadow: '0 20px 55px rgba(0, 0, 0, 0.68)',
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
                volume={0.34}
              />
            )}
            {overlay.type === 'impact_text' && <ImpactTextItem overlay={overlay} />}
            {overlay.type === 'tape_banner' && <TapeBannerItem overlay={overlay} />}
            {overlay.type === 'hand_arrow' && <HandArrowItem overlay={overlay} />}
            {overlay.type === 'sticker' && <StickerItem overlay={overlay} />}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
