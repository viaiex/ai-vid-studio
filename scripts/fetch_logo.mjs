/**
 * Zero-dependency brand/startup logo fetcher into `public/library/logos/`.
 * Supports:
 *   1. Simple Icons CDN slugs:   node scripts/fetch_logo.mjs github polygon openai
 *   2. Startup homepage URLs:    node scripts/fetch_logo.mjs morphic=https://www.morphic.com
 *                                node scripts/fetch_logo.mjs https://cursor.com
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error(
    'Usage: node scripts/fetch_logo.mjs <slug | name=https://url | https://url> [...]'
  );
  process.exit(1);
}

const outDir = path.join(process.cwd(), 'public', 'library', 'logos');
fs.mkdirSync(outDir, {recursive: true});

for (const raw of args) {
  // Startup URL mode: `morphic=https://www.morphic.com` or `https://www.morphic.com`
  const eqIdx = raw.indexOf('=');
  const explicitUrl =
    eqIdx > 0 && /^https?:\/\//i.test(raw.slice(eqIdx + 1))
      ? {name: raw.slice(0, eqIdx), url: raw.slice(eqIdx + 1)}
      : /^https?:\/\//i.test(raw)
        ? {
            name: new URL(raw).hostname.replace(/^www\./, '').split('.')[0],
            url: raw,
          }
        : null;

  if (explicitUrl) {
    try {
      const targetBase = path.join(outDir, explicitUrl.name);
      execFileSync(
        process.execPath,
        [
          path.join(process.cwd(), 'scripts', 'capture_screenshot.mjs'),
          explicitUrl.url,
          '--logo-only',
          `--logo-out=${targetBase}`,
        ],
        {stdio: 'inherit'}
      );
    } catch (err) {
      console.warn(`  [!] ${explicitUrl.name} (${explicitUrl.url}): ${err.message}`);
    }
    continue;
  }

  // Simple Icons CDN mode: `slug` or `slug:color`
  const [slug, color] = raw.split(':');
  const url = color
    ? `https://cdn.simpleicons.org/${slug}/${color}`
    : `https://cdn.simpleicons.org/${slug}`;
  try {
    const res = await fetch(url, {headers: {'user-agent': 'ai-vid-studio/5.0'}});
    if (!res.ok) {
      console.warn(`  [!] ${slug}: HTTP ${res.status} (${url})`);
      continue;
    }
    const svg = await res.text();
    if (!svg.includes('<svg')) {
      console.warn(`  [!] ${slug}: non-SVG response`);
      continue;
    }
    const outPath = path.join(outDir, `${slug}.svg`);
    fs.writeFileSync(outPath, svg, 'utf-8');
    console.log(`  [+] library/logos/${slug}.svg (${svg.length} B)`);
  } catch (err) {
    console.warn(`  [!] ${slug}: ${err.message}`);
  }
}
