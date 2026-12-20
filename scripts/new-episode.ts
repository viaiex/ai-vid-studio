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
  channelTag: 'STARTUP REPORT',
  fps: 30,
  voice: {
    model: 'kokoro',
    voiceId: 'am_michael',
    speed: 1.08,
  },
  music: {
    track: 'dark-pulse.wav',
    volume: 0.11,
  },
  scenes: [
    {
      id: 'hook',
      narration: 'Drop your punchy opening hook here.',
      pauseAfterMs: 220,
      sfx: 'thud',
      visual: {
        type: 'kinetic_hook',
        kicker: 'STARTUP REPORT',
        headline: 'Your Hook Headline Here',
        highlightWord: 'Hook',
        subtext: 'One sharp sentence framing why this matters.',
        accent: 'orange',
      },
    },
  ],
};

fs.writeFileSync(targetFile, JSON.stringify(template, null, 2) + '\n', 'utf-8');
console.log(`Created starter episode at ${targetFile}`);
