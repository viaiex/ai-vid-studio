/**
 * Zero-dependency procedural WAV generator for clean, 100% copyright-free
 * UI transition SFX and subtle dark-tech background music bed.
 *
 * Run: node scripts/generate-audio-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;

function writeWav(filePath, samples) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

// Deterministic PRNG for clean filtered noise
function createRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function generateWhoosh() {
  const dur = 0.28;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(101);
  let lp = 0;
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.sin(Math.PI * t) ** 1.6;
    const cutoff = 0.04 + 0.28 * Math.sin(Math.PI * t);
    lp = lp + cutoff * (rand() - lp);
    const freq = 140 + 420 * t;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = (lp * 0.65 + Math.sin(phase) * 0.22) * env * 0.85;
  }
  return out;
}

function generatePop() {
  const dur = 0.14;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 34);
    const freq = 260 + 540 * Math.exp(-t * 45);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = Math.sin(phase) * env * 0.9;
  }
  return out;
}

function generateThud() {
  const dur = 0.34;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 11);
    const freq = 48 + 115 * Math.exp(-t * 28);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const punch = Math.sin(phase) + 0.25 * Math.sin(phase * 2);
    out[i] = Math.tanh(punch * 1.4) * env * 0.85;
  }
  return out;
}

function generateGlitch() {
  const dur = 0.22;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(777);

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const gate = Math.floor(t * 14) % 2 === 0 ? 1 : 0.25;
    const env = (1 - t) * gate;
    const freq = 180 + (Math.floor(t * 10) % 3) * 320;
    const sq = Math.sign(Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE));
    out[i] = (sq * 0.35 + rand() * 0.4) * env * 0.55;
  }
  return out;
}

function generateChime() {
  const dur = 0.45;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const freqs = [587.33, 880, 1174.66]; // D5, A5, D6 clean tech chord

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 6.5);
    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      sample += Math.sin(2 * Math.PI * freqs[f] * t) * (0.45 / (f + 1));
    }
    out[i] = sample * env * 0.75;
  }
  return out;
}

function generateBoom() {
  // Iconic Fireship vine-boom-style cinematic sub drop
  const dur = 0.65;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 4.8);
    const freq = 38 + 95 * Math.exp(-t * 14);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * 0.9 + Math.sin(phase * 2.0) * 0.25;
    out[i] = Math.tanh(body * 1.9) * env * 0.92;
  }
  return out;
}

function generateDing() {
  const dur = 0.35;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 9.5);
    const s = Math.sin(2 * Math.PI * 1318.5 * t) * 0.7 + Math.sin(2 * Math.PI * 2637 * t) * 0.25;
    out[i] = s * env * 0.75;
  }
  return out;
}

function generateScratch() {
  const dur = 0.28;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(909);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.sin(Math.PI * t) ** 0.7;
    const freq = 900 - 750 * t + Math.sin(t * 24) * 180;
    phase += (2 * Math.PI * Math.max(80, freq)) / SAMPLE_RATE;
    out[i] = (Math.sin(phase) * 0.5 + rand() * 0.35) * env * 0.65;
  }
  return out;
}

function generateDarkPulseBed() {
  // Clean 8-second seamless loop at 120 BPM (16 beats) in D minor
  const dur = 8.0;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const bassNotes = [73.42, 73.42, 58.27, 65.41]; // D2, D2, Bb1, C2
  const padNotes = [
    [146.83, 220.0, 261.63], // Dm7
    [146.83, 220.0, 293.66],
    [116.54, 174.61, 220.0], // Bbmaj7
    [130.81, 196.0, 261.63], // C
  ];

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / 2.0) % 4;
    const beatFrac = (t * 2.0) % 1.0; // 120 BPM = 2 beats/sec
    const eighthFrac = (t * 4.0) % 1.0;

    // Soft sidechained sub pulse
    const bassFreq = bassNotes[barIdx];
    const bassEnv = Math.exp(-eighthFrac * 4.2) * (0.35 + 0.65 * Math.min(1, beatFrac * 4));
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) * 0.75 +
        Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.2) *
      bassEnv;

    // Warm dark pad
    let pad = 0;
    for (const f of padNotes[barIdx]) {
      pad += Math.sin(2 * Math.PI * f * t) * 0.14;
    }
    const padDuck = 0.55 + 0.45 * Math.min(1, beatFrac * 3.5);

    // Subtle kick thump on beats
    const kickEnv = Math.exp(-beatFrac * 18);
    const kickFreq = 46 + 70 * Math.exp(-beatFrac * 30);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatFrac * 0.5) * kickEnv * 0.35;

    // Smooth crossfade margins for click-free looping
    const fade =
      t < 0.03 ? t / 0.03 : t > dur - 0.03 ? (dur - t) / 0.03 : 1;

    out[i] = (bass * 0.42 + pad * padDuck * 0.45 + kick * 0.45) * fade * 0.75;
  }
  return out;
}

const root = process.cwd();
const sfxDir = path.join(root, 'public', 'sfx');
const musicDir = path.join(root, 'public', 'music');

writeWav(path.join(sfxDir, 'whoosh.wav'), generateWhoosh());
writeWav(path.join(sfxDir, 'pop.wav'), generatePop());
writeWav(path.join(sfxDir, 'thud.wav'), generateThud());
writeWav(path.join(sfxDir, 'boom.wav'), generateBoom());
writeWav(path.join(sfxDir, 'glitch.wav'), generateGlitch());
writeWav(path.join(sfxDir, 'chime.wav'), generateChime());
writeWav(path.join(sfxDir, 'ding.wav'), generateDing());
writeWav(path.join(sfxDir, 'scratch.wav'), generateScratch());
writeWav(path.join(musicDir, 'dark-pulse.wav'), generateDarkPulseBed());

console.log('Generated SFX (whoosh, pop, thud, boom, glitch, chime, ding, scratch) and music/dark-pulse.wav');
