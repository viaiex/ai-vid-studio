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
import type {WebEvidenceVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof WebEvidenceVisualSchema>;
};

/**
 * Sharp neo-brutalist live browser evidence frame for REAL captured screenshots
 * (official product websites, GitHub repos, Hugging Face cards, press articles).
 * Supports smooth scrolling, focus zoom, and animated yellow highlighter boxes.
 */
export const WebEvidence: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolvedSrc = visual.src.startsWith('http')
    ? visual.src
    : staticFile(visual.src.replace(/^\/+/, ''));

  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const floatTilt = Math.sin(frame / 36) * 0.4;

  let imgStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: visual.fit ?? 'contain',
    objectPosition: visual.objectPosition ?? 'top center',
  };

  if (visual.motion === 'scroll_down') {
    const panY = interpolate(progress, [0, 1], [0, -28]);
    imgStyle = {
      width: '100%',
      height: 'auto',
      minHeight: '100%',
      display: 'block',
      transform: `translate3d(0, ${panY}%, 0)`,
    };
  } else if (visual.motion === 'zoom_focus') {
    const scale = interpolate(progress, [0, 1], [1.0, visual.fit === 'contain' ? 1.04 : 1.08]);
    imgStyle = {
      ...imgStyle,
      transform: `scale(${scale})`,
      transformOrigin: '50% 40%',
    };
  } else if (visual.motion === 'pan_right') {
    const tx = interpolate(progress, [0, 1], [-24, 24]);
    imgStyle = {
      ...imgStyle,
      transform: `scale(1.08) translate3d(${tx}px, 0, 0)`,
    };
  }

  const hlDelay = Math.round(durationInFrames * 0.28);
  const hlPop = spring({
    frame: Math.max(0, frame - hlDelay),
    fps,
    config: {damping: 14, stiffness: 260, mass: 0.6},
  });

  const calloutDelay = Math.round(durationInFrames * 0.22);
  const calloutPop = spring({
    frame: Math.max(0, frame - calloutDelay),
    fps,
    config: {damping: 15, stiffness: 280, mass: 0.6},
  });

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 86px 76px',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          backgroundColor: '#0f1117',
          borderRadius: 0,
          border: '5px solid #ffffff',
          boxShadow: '18px 18px 0 #000000',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transform: `rotate(${floatTilt}deg)`,
        }}
      >
        {/* Sharp editorial browser chrome bar */}
        <div
          style={{
            height: 58,
            backgroundColor: '#000000',
            borderBottom: '4px solid #ffffff',
            padding: '0 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            flexShrink: 0,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <div style={{width: 14, height: 14, backgroundColor: '#ff4f5e'}} />
            <div style={{width: 14, height: 14, backgroundColor: '#facc15'}} />
            <div style={{width: 14, height: 14, backgroundColor: '#a3e635'}} />
          </div>

          <div
            style={{
              flex: 1,
              maxWidth: 960,
              backgroundColor: '#161922',
              border: '2px solid rgba(255,255,255,0.28)',
              padding: '6px 18px',
              fontFamily: FONTS.mono,
              fontSize: 20,
              color: '#e2e8f0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {visual.urlDisplay}
          </div>

          <div
            style={{
              backgroundColor: '#a3e635',
              color: '#000000',
              fontFamily: FONTS.display,
              fontSize: 22,
              letterSpacing: '0.06em',
              padding: '5px 16px',
              border: '3px solid #000000',
              textTransform: 'uppercase',
            }}
          >
            {visual.badgeText}
          </div>
        </div>

        {/* Captured webpage viewport */}
          <div
            style={{
              position: 'relative',
              flex: 1,
              overflow: 'hidden',
              backgroundColor: visual.fit === 'contain' ? '#ffffff' : '#0b0d12',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
          <Img src={resolvedSrc} style={imgStyle} />

          {/* Optional animated highlight rectangle */}
          {visual.highlightBox && (
            <div
              style={{
                position: 'absolute',
                left: `${visual.highlightBox.xPct}%`,
                top: `${visual.highlightBox.yPct}%`,
                width: `${visual.highlightBox.wPct}%`,
                height: `${visual.highlightBox.hPct}%`,
                border: `6px solid ${visual.highlightBox.color}`,
                backgroundColor: `${visual.highlightBox.color}22`,
                boxShadow: '0 0 0 4px #000000',
                transform: `scale(${interpolate(hlPop, [0, 1], [1.14, 1])})`,
                opacity: hlPop,
                pointerEvents: 'none',
              }}
            >
              {visual.highlightBox.label && (
                <div
                  style={{
                    position: 'absolute',
                    top: -42,
                    left: -6,
                    backgroundColor: visual.highlightBox.color,
                    color: '#000000',
                    fontFamily: FONTS.display,
                    fontSize: 24,
                    padding: '4px 14px',
                    border: '3px solid #000000',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {visual.highlightBox.label}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Optional bottom callout ribbon */}
        {visual.callout && (
          <div
            style={{
              position: 'absolute',
              bottom: 26,
              left: 36,
              backgroundColor: '#facc15',
              color: '#000000',
              border: '4px solid #000000',
              boxShadow: '10px 10px 0 #000000',
              padding: '10px 26px',
              fontFamily: FONTS.display,
              fontSize: 40,
              letterSpacing: '0.03em',
              textTransform: 'uppercase',
              transform: `translateY(${interpolate(calloutPop, [0, 1], [40, 0])}px) rotate(-1.2deg)`,
              opacity: calloutPop,
            }}
          >
            {visual.callout}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
