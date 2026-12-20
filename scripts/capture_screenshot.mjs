/**
 * Zero-extra-dependency 1920x1080 real webpage/GitHub screenshot capturer.
 * Reuses Remotion's cached Chrome Headless Shell binary.
 *
 * Usage:
 *   node scripts/capture_screenshot.mjs "https://github.com/..." "public/episodes/my-ep/media/repo.png"
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [, , url, outArg] = process.argv;
if (!url || !outArg) {
  console.error('Usage: node scripts/capture_screenshot.mjs <url> <output-png-path>');
  process.exit(1);
}

function findChromeBinary(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findChromeBinary(full);
      if (hit) return hit;
    } else if (
      entry.name === 'chrome-headless-shell.exe' ||
      entry.name === 'chrome-headless-shell'
    ) {
      return full;
    }
  }
  return null;
}

const chrome = findChromeBinary(
  path.join(process.cwd(), 'node_modules', '.remotion')
);

if (!chrome) {
  console.error(
    'Remotion Chrome Headless Shell not found. Run `npx remotion browser ensure` first.'
  );
  process.exit(1);
}

const outPath = path.resolve(process.cwd(), outArg);
fs.mkdirSync(path.dirname(outPath), {recursive: true});

execFileSync(
  chrome,
  [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    '--virtual-time-budget=5000',
    `--screenshot=${outPath}`,
    url,
  ],
  {stdio: 'inherit'}
);

if (!fs.existsSync(outPath)) {
  console.error(`Screenshot failed: ${outPath} was not created.`);
  process.exit(1);
}

const kb = Math.round(fs.statSync(outPath).size / 1024);
console.log(`Captured ${outPath} (${kb} KB)`);
