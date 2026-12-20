/**
 * Zero-dependency procedural WAV generator for clean, 100% copyright-free
 * dark studio foley SFX and an evolving 32-second multi-section dark-tech music bed.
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
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function createRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

// Soft filtered air swipe (modern YouTube edit whoosh — warm, zero harsh hiss)
function generateWhoosh() {
  const dur = 0.24;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(101);
  let lp1 = 0;
  let lp2 = 0;
  let subPhase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.sin(Math.PI * t) ** 1.8;
    const cutoff = 0.025 + 0.16 * Math.sin(Math.PI * t);
    const n = rand();
    lp1 += cutoff * (n - lp1);
    lp2 += cutoff * 0.85 * (lp1 - lp2);
    subPhase += (2 * Math.PI * (90 + 140 * t)) / SAMPLE_RATE;
    out[i] = (lp2 * 0.85 + Math.sin(subPhase) * 0.16) * env * 0.8;
  }
  return out;
}

// Tight muted wooden/tactile UI pop (clean low-mid thock, never shrill)
function generatePop() {
  const dur = 0.09;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 52);
    const freq = 185 + 240 * Math.exp(-t * 65);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = Math.tanh(Math.sin(phase) * 1.4) * env * 0.72;
  }
  return out;
}

// Crisp mechanical key/UI click for web screenshots & counters
function generateClick() {
  const dur = 0.055;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(303);
  let lp = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 95);
    lp += 0.28 * (rand() - lp);
    const body = Math.sin(2 * Math.PI * 620 * t) * Math.exp(-t * 110);
    out[i] = (lp * 0.65 + body * 0.55) * env * 0.78;
  }
  return out;
}

// Deep tight desk thud
function generateThud() {
  const dur = 0.28;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 14);
    const freq = 46 + 92 * Math.exp(-t * 32);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const punch = Math.sin(phase) + 0.2 * Math.sin(phase * 2);
    out[i] = Math.tanh(punch * 1.35) * env * 0.82;
  }
  return out;
}

// Clean cinematic sub boom (punchy low-end, zero mud)
function generateBoom() {
  const dur = 0.58;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.007) * Math.exp(-t * 5.2);
    const freq = 36 + 88 * Math.exp(-t * 16);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * 0.92 + Math.sin(phase * 2.0) * 0.2;
    out[i] = Math.tanh(body * 1.75) * env * 0.88;
  }
  return out;
}

// Short subtle reverse-air tension riser for pivots
function generateRiser() {
  const dur = 0.42;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(555);
  let lp = 0;
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = (t ** 2.4) * (t > 0.94 ? (1 - t) / 0.06 : 1);
    const cutoff = 0.02 + 0.2 * (t ** 1.8);
    lp += cutoff * (rand() - lp);
    const freq = 110 + 340 * (t ** 2);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = (lp * 0.72 + Math.sin(phase) * 0.2) * env * 0.75;
  }
  return out;
}

// Crisp short digital data-burst glitch (never grating)
function generateGlitch() {
  const dur = 0.16;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(777);
  let lp = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const gate = Math.floor(t * 12) % 2 === 0 ? 1 : 0.15;
    const env = (1 - t) * gate;
    lp += 0.22 * (rand() - lp);
    const freq = 160 + (Math.floor(t * 8) % 3) * 190;
    const tone = Math.tanh(Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE) * 2.0);
    out[i] = (tone * 0.35 + lp * 0.55) * env * 0.55;
  }
  return out;
}

// Warm low-passed electric-piano/marimba chord (replaces piercing high sine chime)
function generateChime() {
  const dur = 0.36;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const freqs = [293.66, 440.0, 587.33]; // D4, A4, D5 — warm mid-range

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 8.5);
    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      sample += Math.sin(2 * Math.PI * freqs[f] * t) * (0.42 / (f + 1));
    }
    out[i] = sample * env * 0.65;
  }
  return out;
}

// Soft muted marimba-like accent pluck (replaces shrill 2.6kHz bell!)
function generateDing() {
  const dur = 0.2;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 17.5);
    const s =
      Math.sin(2 * Math.PI * 523.25 * t) * 0.72 + // C5 warm fundamental
      Math.sin(2 * Math.PI * 783.99 * t) * 0.18;  // G5 soft overtone
    out[i] = s * env * 0.62;
  }
  return out;
}

// Clean vinyl tape-stop pitch drop (modern alternative to harsh scratch)
function generateScratch() {
  const dur = 0.24;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.sin(Math.PI * t) ** 0.8;
    const freq = 360 * Math.pow(1 - t * 0.82, 1.9) + 55;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const tone = Math.sin(phase) * 0.7 + Math.sin(phase * 2) * 0.25;
    out[i] = Math.tanh(tone * 1.4) * env * 0.65;
  }
  return out;
}

// Evolving 32-second (16-bar @ 120 BPM) modern dark-tech underscore with 4 distinct sections
// so 3–4 min videos feel rich and dynamic instead of a monotonous 8s loop.
function generateDarkPulseBed() {
  const dur = 32.0;
  const len = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(len);
  const rand = createRng(2026);

  // 4-bar D minor progression repeated across 4 evolving arrangement sections
  const bassNotes = [73.42, 73.42, 58.27, 65.41]; // D2, D2, Bb1, C2
  const altBassNotes = [73.42, 87.31, 58.27, 65.41]; // D2, F2, Bb1, C2
  const padChords = [
    [146.83, 220.0, 261.63], // Dm7
    [146.83, 220.0, 293.66], // Dm9-ish
    [116.54, 174.61, 220.0], // Bbmaj7
    [130.81, 196.0, 261.63], // Csus/C
  ];
  const arpScale = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 261.63];

  let hatLp = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const section = Math.floor(t / 8.0) % 4; // 0=minimal, 1=groove+hat, 2=arp lift, 3=deep tension
    const barIdx = Math.floor(t / 2.0) % 4;
    const beatFrac = (t * 2.0) % 1.0; // 120 BPM = 2 beats/sec
    const eighthFrac = (t * 4.0) % 1.0;
    const sixteenthIdx = Math.floor(t * 8.0);
    const sixteenthFrac = (t * 8.0) % 1.0;

    // 1. Warm sub-bass pulse
    const bassFreq = section === 2 ? altBassNotes[barIdx] : bassNotes[barIdx];
    const bassEnv =
      Math.exp(-eighthFrac * (section === 3 ? 3.2 : 4.6)) *
      (0.32 + 0.68 * Math.min(1, beatFrac * 4.5));
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) * 0.8 +
        Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.16) *
      bassEnv;

    // 2. Warm dark ambient pad (low-passed sine harmonics)
    let pad = 0;
    for (const f of padChords[barIdx]) {
      pad += Math.sin(2 * Math.PI * f * t) * 0.12;
    }
    const padDuck = 0.5 + 0.5 * Math.min(1, beatFrac * 3.5);
    const padGain = section === 3 ? 0.55 : 0.38;

    // 3. Soft tight kick pulse (present in sections 0, 1, 2; drops half-time in section 3)
    const kickActive = section !== 3 || Math.floor(t * 2.0) % 2 === 0;
    const kickEnv = kickActive ? Math.exp(-beatFrac * 20) : 0;
    const kickFreq = 44 + 62 * Math.exp(-beatFrac * 32);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatFrac * 0.5) * kickEnv * 0.34;

    // 4. Subtle dark tick / closed hi-hat in sections 1 & 2 (adds momentum without intruding on voice)
    let hat = 0;
    const n = rand();
    hatLp += 0.32 * (n - hatLp);
    const hpNoise = n - hatLp;
    if (section === 1 || section === 2) {
      const accent = sixteenthIdx % 4 === 2 ? 1.0 : 0.35;
      hat = hpNoise * Math.exp(-sixteenthFrac * 42) * accent * 0.085;
    }

    // 5. Soft muted dark pluck arp in section 2 only (gentle mid-track lift)
    let arp = 0;
    if (section === 2) {
      const note = arpScale[sixteenthIdx % arpScale.length];
      const arpEnv = Math.exp(-eighthFrac * 12);
      arp = Math.sin(2 * Math.PI * note * t) * arpEnv * 0.075;
    }

    const fade =
      t < 0.04 ? t / 0.04 : t > dur - 0.04 ? (dur - t) / 0.04 : 1;

    out[i] =
      (bass * 0.42 + pad * padDuck * padGain + kick * 0.42 + hat + arp) *
      fade *
      0.76;
  }
  return out;
}

const root = process.cwd();
const sfxDir = path.join(root, 'public', 'sfx');
const musicDir = path.join(root, 'public', 'music');

writeWav(path.join(sfxDir, 'whoosh.wav'), generateWhoosh());
writeWav(path.join(sfxDir, 'pop.wav'), generatePop());
writeWav(path.join(sfxDir, 'click.wav'), generateClick());
writeWav(path.join(sfxDir, 'thud.wav'), generateThud());
writeWav(path.join(sfxDir, 'boom.wav'), generateBoom());
writeWav(path.join(sfxDir, 'riser.wav'), generateRiser());
writeWav(path.join(sfxDir, 'glitch.wav'), generateGlitch());
writeWav(path.join(sfxDir, 'chime.wav'), generateChime());
writeWav(path.join(sfxDir, 'ding.wav'), generateDing());
writeWav(path.join(sfxDir, 'scratch.wav'), generateScratch());
writeWav(path.join(musicDir, 'dark-pulse.wav'), generateDarkPulseBed());

console.log(
  'Generated studio foley SFX (whoosh, pop, click, thud, boom, riser, glitch, chime, ding, scratch) and 32s evolving music/dark-pulse.wav'
);
