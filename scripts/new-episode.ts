import fs from 'node:fs';
import path from 'node:path';

const rawSlug = process.argv[2];
if (!rawSlug || !/^[a-z0-9-]+$/.test(rawSlug)) {
  console.error('Usage: npm run new:episode -- <lowercase-kebab-slug>');
  process.exit(1);
}

const targetDir = path.join(process.cwd(), 'public', 'episodes', rawSlug);
const targetFile = path.join(targetDir, 'episode.json');

if (fs.existsSync(targetFile)) {
  console.error(`Episode already exists: ${targetFile}`);
  process.exit(1);
}

fs.mkdirSync(path.join(targetDir, 'media'), {recursive: true});

const template = {
  slug: rawSlug,
  title: 'Untitled Startup Breakdown',
  style: 'fireship',
  showCaptions: false,
  channelTag: 'THE STARTUP REPORT',
  fps: 30,
  voice: {
    model: 'qwen3',
    voiceId: 'Aiden',
    speed: 1.08,
    baseDirection:
      'Speak like a sharp, charismatic American tech YouTuber with punchy dynamic energy, crisp enunciation, and witty insider timing.',
  },
  music: {
    track: 'dark-pulse.wav',
    volume: 0.07,
  },
  scenes: [
    {
      id: 'hook',
      tone: 'hook',
      narration: 'Drop your punchy cold-open hook here.',
      pauseAfterMs: 110,
      sfx: 'boom',
      visual: {
        type: 'punch_title',
        headline: 'HOOK TITLE',
        headlineColor: '#ff4f5e',
        reportBadge: true,
      },
      overlays: [],
    },
  ],
};

fs.writeFileSync(targetFile, JSON.stringify(template, null, 2) + '\n', 'utf-8');
console.log(`Created starter Fireship v2 episode at ${targetFile}`);
