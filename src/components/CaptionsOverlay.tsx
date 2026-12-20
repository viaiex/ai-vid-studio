import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {AccentColor, TimedWord} from '../schema/episode';
import {THEME, getAccent} from '../theme/tokens';

const WORDS_PER_CHUNK = 7;

export const CaptionsOverlay: React.FC<{
  words: TimedWord[];
  accent?: AccentColor;
}> = ({words, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentMs = (frame / fps) * 1000;
  const palette = getAccent(accent);

  // Group words into crisp 5–7 word lines so captions never wrap awkwardly
  const chunks = useMemo(() => {
    const result: TimedWord[][] = [];
    let current: TimedWord[] = [];

    for (const w of words) {
      current.push(w);
      const endsSentence = /[.!?]$/.test(w.word);
      if (current.length >= WORDS_PER_CHUNK || (endsSentence && current.length >= 3)) {
        result.push(current);
        current = [];
      }
    }
    if (current.length > 0) {
      result.push(current);
    }
    return result;
  }, [words]);

  const activeChunk = useMemo(() => {
    for (const chunk of chunks) {
      const start = chunk[0].startMs;
      const end = chunk[chunk.length - 1].endMs + 220;
      if (currentMs >= start - 60 && currentMs <= end) {
        return chunk;
      }
    }
    return null;
  }, [chunks, currentMs]);

  if (!activeChunk) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 96,
        right: 96,
        bottom: 42,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 35,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '8px 12px',
          padding: '14px 28px',
          borderRadius: 18,
          backgroundColor: 'rgba(9, 11, 16, 0.84)',
          border: `1px solid ${THEME.borderStrong}`,
          boxShadow: '0 14px 40px rgba(0, 0, 0, 0.55)',
          maxWidth: 1420,
        }}
      >
        {activeChunk.map((item, idx) => {
          const isCurrent =
            currentMs >= item.startMs - 40 && currentMs <= item.endMs + 90;
          const isSpoken = currentMs > item.endMs + 90;

          return (
            <span
              key={`${item.startMs}-${idx}`}
              style={{
                fontFamily: THEME.fontSans,
                fontSize: 34,
                fontWeight: isCurrent ? 800 : 700,
                lineHeight: 1.2,
                color: isCurrent
                  ? palette.primary
                  : isSpoken
                    ? '#e2e8f0'
                    : '#94a3b8',
                transform: isCurrent ? 'scale(1.06)' : 'scale(1)',
                textShadow: isCurrent ? `0 0 22px ${palette.glow}` : 'none',
                transition: 'none',
              }}
            >
              {item.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
