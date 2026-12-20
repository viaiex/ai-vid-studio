import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Bookmark, Heart, MessageCircle, Repeat2, Share} from 'lucide-react';
import type {z} from 'zod';
import type {RealXPostVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof RealXPostVisualSchema>;
};

export const RealXPost: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: {damping: 18, stiffness: 250, mass: 0.7},
  });

  const sweep = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: {damping: 20, stiffness: 160, mass: 0.8},
  });

  const floatY = Math.sin(frame / 18) * 6;
  const subtleZoom = 1 + Math.min(0.055, frame * 0.0004);
  const subtleTilt = Math.cos(frame / 28) * 0.8;

  const initials = visual.author
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  const renderBody = () => {
    if (!visual.highlightPhrase) return visual.body;
    const idx = visual.body
      .toLowerCase()
      .indexOf(visual.highlightPhrase.toLowerCase());
    if (idx === -1) return visual.body;

    const before = visual.body.slice(0, idx);
    const match = visual.body.slice(idx, idx + visual.highlightPhrase.length);
    const after = visual.body.slice(idx + visual.highlightPhrase.length);

    return (
      <>
        {before}
        <span
          style={{
            padding: '2px 8px',
            borderRadius: 6,
            color: sweep > 0.45 ? '#000000' : '#e7e9ea',
            background: `linear-gradient(90deg, #facc15 ${Math.round(
              sweep * 100
            )}%, transparent ${Math.round(sweep * 100)}%)`,
          }}
        >
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Pixel-faithful dark X/Twitter screenshot floating live on dark stage */}
      <div
        style={{
          width: 1220,
          backgroundColor: '#000000',
          border: '1.5px solid #2f3336',
          borderRadius: 12,
          padding: '44px 52px 36px',
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          transform: `translateY(${floatY}px) rotate(${subtleTilt}deg) scale(${
            interpolate(enter, [0, 1], [0.93, 1]) * subtleZoom
          })`,
          opacity: enter,
          boxShadow: '0 32px 96px rgba(0,0,0,0.85)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                backgroundColor: visual.avatarColor,
                color: '#090b10',
                fontFamily: FONTS.sans,
                fontSize: 32,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {initials}
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#e7e9ea',
                }}
              >
                <span>{visual.author}</span>
                {visual.verified && (
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#1d9bf0',
                      color: '#000000',
                      fontSize: 18,
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ✓
                  </span>
                )}
              </div>
              <div style={{fontSize: 26, color: '#71767b', marginTop: 2}}>
                {visual.handle}
              </div>
            </div>
          </div>

          <div style={{fontSize: 34, color: '#71767b', letterSpacing: 4}}>•••</div>
        </div>

        {/* Tweet text */}
        <div
          style={{
            fontSize: 44,
            lineHeight: 1.38,
            color: '#e7e9ea',
            fontWeight: 400,
            whiteSpace: 'pre-wrap',
          }}
        >
          {renderBody()}
        </div>

        {/* Timestamp & Views */}
        <div style={{fontSize: 27, color: '#71767b'}}>
          {visual.timestamp} ·{' '}
          <span style={{color: '#e7e9ea', fontWeight: 700}}>{visual.views}</span>
        </div>

        {/* Metrics row */}
        <div
          style={{
            borderTop: '1px solid #2f3336',
            paddingTop: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: '#71767b',
            fontSize: 25,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <MessageCircle size={30} />
            <span>{visual.replies}</span>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <Repeat2 size={32} />
            <span>{visual.reposts}</span>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <Heart size={30} />
            <span>{visual.likes}</span>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 10, color: '#1d9bf0'}}>
            <Bookmark size={30} fill="#1d9bf0" />
            <span>{visual.bookmarks}</span>
          </div>
          <Share size={28} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
