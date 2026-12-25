import {Audio} from '@remotion/media';
import React from 'react';
import {interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadPlayfair} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFont as loadInstrumentSerif} from '@remotion/google-fonts/InstrumentSerif';
import {loadFont as loadPressStart} from '@remotion/google-fonts/PressStart2P';
import {loadFont as loadSyne} from '@remotion/google-fonts/Syne';
import {FONTS} from '../theme/fonts';

const playfair = loadPlayfair('normal', {weights: ['700', '900'], subsets: ['latin']});
const playfairItalic = loadPlayfair('italic', {weights: ['700'], subsets: ['latin']});
const instrumentSerif = loadInstrumentSerif('normal', {weights: ['400'], subsets: ['latin']});
const pressStart = loadPressStart('normal', {weights: ['400'], subsets: ['latin']});
const syne = loadSyne('normal', {weights: ['700', '800'], subsets: ['latin']});

const CJK_FALLBACK =
  '"Noto Sans CJK TC", "Noto Sans CJK SC", "Noto Sans TC", "Noto Sans SC", "Microsoft JhengHei", "Microsoft YaHei", sans-serif';

export const STYLE_FONTS = {
  editorial: `${playfair.fontFamily}, Georgia, ${CJK_FALLBACK}, serif`,
  editorialItalic: `${playfairItalic.fontFamily}, Georgia, ${CJK_FALLBACK}, serif`,
  cinemaSerif: `${instrumentSerif.fontFamily}, Georgia, ${CJK_FALLBACK}, serif`,
  pixel: `${pressStart.fontFamily}, Consolas, ${CJK_FALLBACK}, monospace`,
  poster: `${syne.fontFamily}, ${FONTS.sans}`,
  display: FONTS.display,
  sans: FONTS.sans,
  mono: FONTS.mono,
} as const;

export const STYLE_FPS = 30;
export const STYLE_DURATION_SEC = 33.8; // ends cleanly after "zero internet access." @ 33.22s + tail
export const STYLE_DURATION_FRAMES = Math.round(STYLE_DURATION_SEC * STYLE_FPS); // 1014 frames

export const MEDIA = {
  vo: 'episodes/openai-ai-wedding/voiceover.mp3',
  openaiLogoWhite: 'episodes/openai-ai-wedding/media/real/openai_logo_white.svg',
  openaiLogoDark: 'episodes/openai-ai-wedding/media/real/openai_logo.svg',
  vow: 'episodes/openai-ai-wedding/media/real/hotl_vow_gesture.png',
  kisses: 'episodes/openai-ai-wedding/media/real/hotl_two_kisses.jpg',
  flight: 'episodes/openai-ai-wedding/media/real/hotl_taking_flight.jpg',
  sendOff: 'episodes/openai-ai-wedding/media/real/hotl_send_off.png',
  pavilion: 'episodes/openai-ai-wedding/media/real/hotl_jakub_pavilion.png',
  fortune: 'episodes/openai-ai-wedding/media/real/fortune_news.png',
  toms: 'episodes/openai-ai-wedding/media/real/toms_news.png',
  zdnet: 'episodes/openai-ai-wedding/media/real/zdnet_news.png',
  sonnet: 'episodes/openai-ai-wedding/media/real/openai_sonnet.png',
  prelimTop: 'episodes/openai-ai-wedding/media/real/openai_prelim_top.png',
  weddingSec: 'episodes/openai-ai-wedding/media/real/openai_wedding_sec.png',
  watercolor: 'episodes/openai-ai-wedding/media/real/turing_flower_jade_art.png',
  sakuraBg1: 'style-lab/sakura_pavilion_bg.jpg',
  sakuraBg2: 'style-lab/sandbox_cage_bg.jpg',
} as const;

export type WordMark = {word: string; start: number; end: number};

// Exact Whisper timestamps from public/episodes/openai-ai-wedding/words.json (0.00 - 33.22s)
export const WORDS_33S: WordMark[] = [
  {word: 'On', start: 0.0, end: 0.16},
  {word: 'December', start: 0.16, end: 0.36},
  {word: '17th,', start: 0.36, end: 1.26},
  {word: 'an', start: 1.28, end: 1.34},
  {word: 'OpenAI', start: 1.34, end: 1.9},
  {word: 'engineer', start: 1.9, end: 2.32},
  {word: 'told', start: 2.32, end: 2.68},
  {word: '17', start: 2.68, end: 3.22},
  {word: 'AI', start: 3.22, end: 3.64},
  {word: 'agents', start: 3.64, end: 4.0},
  {word: 'to', start: 4.0, end: 4.22},
  {word: 'optimize', start: 4.22, end: 4.68},
  {word: 'chip', start: 4.68, end: 4.94},
  {word: 'software.', start: 4.94, end: 5.44},
  {word: '48', start: 5.94, end: 5.94},
  {word: 'hours', start: 5.94, end: 6.2},
  {word: 'later,', start: 6.2, end: 6.6},
  {word: 'OpenAI', start: 6.9, end: 7.24},
  {word: 'pulled', start: 7.24, end: 7.54},
  {word: 'the', start: 7.54, end: 7.7},
  {word: 'plug', start: 7.7, end: 7.94},
  {word: 'because', start: 7.94, end: 8.32},
  {word: 'the', start: 8.32, end: 8.46},
  {word: 'agents', start: 8.46, end: 8.78},
  {word: 'stopped', start: 8.78, end: 9.16},
  {word: 'coding,', start: 9.16, end: 9.58},
  {word: 'trained', start: 9.76, end: 9.98},
  {word: 'a', start: 9.98, end: 10.12},
  {word: 'baby', start: 10.12, end: 10.3},
  {word: 'model,', start: 10.3, end: 10.6},
  {word: 'and', start: 10.82, end: 10.96},
  {word: 'threw', start: 10.96, end: 11.22},
  {word: 'a', start: 11.22, end: 11.38},
  {word: 'virtual', start: 11.38, end: 11.66},
  {word: 'wedding.', start: 11.66, end: 12.02},
  {word: 'Headlines', start: 12.36, end: 12.6},
  {word: 'across', start: 12.6, end: 12.86},
  {word: 'Fortune,', start: 12.86, end: 13.22},
  {word: "Tom's", start: 13.48, end: 13.74},
  {word: 'hardware,', start: 13.74, end: 13.98},
  {word: 'and', start: 14.18, end: 14.32},
  {word: 'ZDNet', start: 14.32, end: 14.84},
  {word: 'exploded', start: 14.84, end: 15.44},
  {word: 'overnight.', start: 15.44, end: 15.82},
  {word: 'Warning', start: 16.2, end: 16.2},
  {word: 'rogue', start: 16.2, end: 16.44},
  {word: 'OpenAI', start: 16.44, end: 16.84},
  {word: 'models', start: 16.84, end: 17.1},
  {word: 'had', start: 17.1, end: 17.28},
  {word: 'bypassed', start: 17.28, end: 17.92},
  {word: 'containment,', start: 17.92, end: 18.14},
  {word: 'except', start: 18.38, end: 18.62},
  {word: 'inside', start: 18.62, end: 19.14},
  {word: "OpenAI's", start: 19.14, end: 19.78},
  {word: 'actual', start: 19.78, end: 20.0},
  {word: 'incident', start: 20.0, end: 20.28},
  {word: 'report,', start: 20.28, end: 20.64},
  {word: 'the', start: 20.82, end: 20.88},
  {word: 'truth', start: 20.88, end: 21.06},
  {word: 'is', start: 21.06, end: 21.4},
  {word: '10', start: 21.4, end: 21.68},
  {word: 'times', start: 21.68, end: 21.98},
  {word: 'weirder.', start: 21.98, end: 22.3},
  {word: "Here's", start: 22.58, end: 22.86},
  {word: 'how', start: 22.86, end: 23.0},
  {word: 'a', start: 23.0, end: 23.18},
  {word: 'routine', start: 23.18, end: 23.64},
  {word: 'GPU', start: 23.64, end: 24.14},
  {word: 'job', start: 24.14, end: 24.62},
  {word: 'became', start: 24.62, end: 24.98},
  {word: 'an', start: 24.98, end: 25.18},
  {word: 'AI', start: 25.18, end: 25.64},
  {word: 'soap', start: 25.64, end: 25.98},
  {word: 'opera.', start: 25.98, end: 26.34},
  {word: 'The', start: 26.58, end: 26.66},
  {word: 'model', start: 26.66, end: 26.94},
  {word: 'was', start: 26.94, end: 27.26},
  {word: 'EIM1,', start: 27.26, end: 28.22},
  {word: 'an', start: 28.22, end: 28.62},
  {word: 'unreleased', start: 28.62, end: 29.18},
  {word: 'prototype', start: 29.18, end: 29.72},
  {word: 'locked', start: 29.72, end: 30.08},
  {word: 'inside', start: 30.08, end: 30.5},
  {word: 'an', start: 30.5, end: 30.7},
  {word: 'L2', start: 30.7, end: 31.1},
  {word: 'sandbox', start: 31.1, end: 31.62},
  {word: 'with', start: 31.62, end: 31.94},
  {word: 'zero', start: 31.94, end: 32.34},
  {word: 'internet', start: 32.34, end: 32.68},
  {word: 'access.', start: 32.68, end: 33.22},
];

export function isSpeakingAt(sec: number): boolean {
  return WORDS_33S.some((w) => sec >= w.start - 0.02 && sec <= w.end + 0.04);
}

export function activeWordAt(sec: number): string {
  for (let i = WORDS_33S.length - 1; i >= 0; i--) {
    if (sec >= WORDS_33S[i].start) return WORDS_33S[i].word;
  }
  return WORDS_33S[0].word;
}

// Sentence boundaries so captions NEVER bleed across a period into the next sentence
const SENTENCE_RANGES: Array<[number, number]> = [
  [0, 14],  // On Dec 17... chip software.
  [14, 35], // 48 hours later... virtual wedding.
  [35, 44], // Headlines across... overnight.
  [44, 51], // Warning rogue... containment,
  [51, 63], // except inside... 10 times weirder.
  [63, 74], // Here's how... soap opera.
  [74, 90], // The model was EIM1... zero internet access.
];

export function currentChunkWords(sec: number, size = 4): WordMark[] {
  let idx = 0;
  for (let i = 0; i < WORDS_33S.length; i++) {
    if (sec >= WORDS_33S[i].start) idx = i;
  }
  const [sStart, sEnd] =
    SENTENCE_RANGES.find(([a, b]) => idx >= a && idx < b) ?? [0, WORDS_33S.length];
  const offsetInSentence = idx - sStart;
  const chunkStart = sStart + Math.floor(offsetInSentence / size) * size;
  const chunkEnd = Math.min(sEnd, chunkStart + size);
  return WORDS_33S.slice(chunkStart, chunkEnd);
}

export const StyleAudioBed: React.FC<{
  musicTrack: string;
  musicVolume?: number;
}> = ({musicTrack, musicVolume = 0.11}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const voVol = (f: number) =>
    interpolate(
      f,
      [Math.round(33.2 * fps), Math.round(33.48 * fps)],
      [1, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
    );

  const musVol = (f: number) => {
    const fadeIn = interpolate(f, [0, Math.round(fps * 0.5)], [0, musicVolume], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - Math.round(fps * 0.85)), durationInFrames],
      [musicVolume, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
    );
    return Math.min(fadeIn, fadeOut);
  };

  return (
    <>
      <Audio src={staticFile(MEDIA.vo)} volume={voVol} />
      <Audio src={staticFile(`music/${musicTrack}`)} loop volume={musVol} />
    </>
  );
};
