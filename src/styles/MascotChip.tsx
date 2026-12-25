import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {isSpeakingAt} from './styleLabData';

export type MascotMood =
  | 'happy'
  | 'coding'
  | 'panic'
  | 'love'
  | 'shock'
  | 'suspicious'
  | 'cool';

type Props = {
  mood: MascotMood;
  size?: number;
  accentColor?: string;
};

/**
 * Reusable animated CRT-Robot channel mascot ("CHIP-0").
 * - Mouth animates automatically in sync with `words.json` speaking energy!
 * - Periodic eye blink, antenna bob, floating shadow & mood expressions.
 */
export const MascotChip: React.FC<Props> = ({
  mood,
  size = 280,
  accentColor = '#00f5d4',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;
  const speaking = isSpeakingAt(sec);

  const bobY = Math.sin(frame * 0.22) * (mood === 'panic' ? 9 : 6);
  const shakeX = mood === 'panic' ? Math.sin(frame * 1.9) * 5 : 0;
  const tilt =
    mood === 'love'
      ? Math.sin(frame * 0.14) * 5
      : mood === 'suspicious'
        ? -4
        : mood === 'panic'
          ? Math.sin(frame * 1.2) * 3.5
          : Math.sin(frame * 0.08) * 2;
  const isBlink = frame % 78 < 4 && mood !== 'panic' && mood !== 'shock';
  const mouthOpen = speaking ? Math.abs(Math.sin(frame * 0.85)) * 12 + 4 : 3;

  const screenBg =
    mood === 'panic'
      ? '#350814'
      : mood === 'love'
        ? '#2e0d24'
        : mood === 'shock'
          ? '#2c1f04'
          : '#091522';

  const eyeColor =
    mood === 'panic'
      ? '#ff3355'
      : mood === 'love'
        ? '#ff4da6'
        : mood === 'shock'
          ? '#ffe600'
          : accentColor;

  return (
    <div
      style={{
        width: size,
        height: size,
        transform: `translate(${shakeX}px, ${bobY}px) rotate(${tilt}deg)`,
        transformOrigin: 'center bottom',
        filter: 'drop-shadow(0 18px 0 rgba(0,0,0,0.45))',
      }}
    >
      <svg viewBox="0 0 240 240" width={size} height={size}>
        {/* Antenna */}
        <line x1="120" y1="42" x2="120" y2="18" stroke="#0d0a1a" strokeWidth="10" strokeLinecap="round" />
        <circle
          cx="120"
          cy="14"
          r={mood === 'panic' ? 12 + Math.sin(frame * 0.9) * 2 : 11}
          fill={mood === 'panic' ? '#ff2a4f' : mood === 'love' ? '#ff4da6' : '#ffe600'}
          stroke="#0d0a1a"
          strokeWidth="6"
        />

        {/* Body */}
        <rect x="64" y="156" width="112" height="62" rx="22" fill="#f3f0ff" stroke="#0d0a1a" strokeWidth="8" />
        <rect x="86" y="172" width="68" height="22" rx="8" fill={eyeColor} stroke="#0d0a1a" strokeWidth="5" />
        <circle cx="102" cy="183" r="4" fill="#0d0a1a" />
        <circle cx="120" cy="183" r="4" fill="#0d0a1a" />
        <circle cx="138" cy="183" r="4" fill="#0d0a1a" />

        {/* Little bouncing arms */}
        <path
          d={`M 64 176 Q 30 ${160 + Math.sin(frame * 0.28) * 14} 24 ${145 + (mood === 'panic' ? -28 : 0)}`}
          fill="none"
          stroke="#0d0a1a"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="24" cy={145 + (mood === 'panic' ? -28 : 0)} r="10" fill="#ffe600" stroke="#0d0a1a" strokeWidth="5" />
        <path
          d={`M 176 176 Q 210 ${160 - Math.sin(frame * 0.28) * 14} 216 ${145 + (mood === 'panic' ? -28 : 0)}`}
          fill="none"
          stroke="#0d0a1a"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="216" cy={145 + (mood === 'panic' ? -28 : 0)} r="10" fill="#ffe600" stroke="#0d0a1a" strokeWidth="5" />

        {/* CRT Monitor Head */}
        <rect x="28" y="40" width="184" height="128" rx="30" fill="#f3f0ff" stroke="#0d0a1a" strokeWidth="8" />
        <rect x="44" y="56" width="152" height="96" rx="18" fill={screenBg} stroke="#0d0a1a" strokeWidth="6" />

        {/* Subtle screen gloss */}
        <path d="M56 68 L94 68 L62 114 L56 102 Z" fill="rgba(255,255,255,0.08)" />

        {/* Eyes by Mood */}
        {isBlink ? (
          <>
            <line x1="72" y1="98" x2="100" y2="98" stroke={eyeColor} strokeWidth="7" strokeLinecap="round" />
            <line x1="140" y1="98" x2="168" y2="98" stroke={eyeColor} strokeWidth="7" strokeLinecap="round" />
          </>
        ) : mood === 'love' ? (
          <>
            <text x="86" y="108" textAnchor="middle" fontSize="34" fill="#ff4da6">♥</text>
            <text x="154" y="108" textAnchor="middle" fontSize="34" fill="#ff4da6">♥</text>
          </>
        ) : mood === 'panic' ? (
          <>
            <path d="M74 84 L98 108 M98 84 L74 108" stroke="#ff3355" strokeWidth="7" strokeLinecap="round" />
            <path d="M142 84 L166 108 M166 84 L142 108" stroke="#ff3355" strokeWidth="7" strokeLinecap="round" />
            {/* Sweat drop */}
            <path d="M188 64 Q198 82 188 92 Q178 82 188 64 Z" fill="#38bdf8" stroke="#0d0a1a" strokeWidth="3" />
          </>
        ) : mood === 'shock' ? (
          <>
            <circle cx="86" cy="96" r="16" fill="#ffe600" />
            <circle cx="86" cy="96" r="7" fill="#0d0a1a" />
            <circle cx="154" cy="96" r="16" fill="#ffe600" />
            <circle cx="154" cy="96" r="7" fill="#0d0a1a" />
          </>
        ) : mood === 'suspicious' ? (
          <>
            <rect x="70" y="92" width="32" height="10" rx="5" fill={eyeColor} />
            <circle cx="154" cy="95" r="11" fill={eyeColor} />
            <line x1="140" y1="78" x2="168" y2="83" stroke={eyeColor} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : mood === 'cool' ? (
          <>
            <rect x="64" y="83" width="46" height="24" rx="5" fill="#050608" stroke={eyeColor} strokeWidth="4" />
            <rect x="130" y="83" width="46" height="24" rx="5" fill="#050608" stroke={eyeColor} strokeWidth="4" />
            <line x1="110" y1="93" x2="130" y2="93" stroke={eyeColor} strokeWidth="5" />
          </>
        ) : (
          <>
            <rect x="74" y="82" width="24" height="26" rx="10" fill={eyeColor} />
            <rect x="142" y="82" width="24" height="26" rx="10" fill={eyeColor} />
          </>
        )}

        {/* Word-Synced Mouth */}
        {mood === 'panic' || mood === 'shock' ? (
          <ellipse cx="120" cy="130" rx={14 + mouthOpen * 0.4} ry={Math.max(8, mouthOpen)} fill="#0d0a1a" stroke={eyeColor} strokeWidth="4" />
        ) : (
          <rect
            x={104}
            y={128 - mouthOpen * 0.4}
            width={32}
            height={mouthOpen + 4}
            rx={8}
            fill={eyeColor}
          />
        )}

        {/* Rosy cheeks */}
        {(mood === 'happy' || mood === 'love') && (
          <>
            <ellipse cx="66" cy="120" rx="10" ry="6" fill="rgba(255,77,166,0.55)" />
            <ellipse cx="174" cy="120" rx="10" ry="6" fill="rgba(255,77,166,0.55)" />
          </>
        )}
      </svg>
    </div>
  );
};
