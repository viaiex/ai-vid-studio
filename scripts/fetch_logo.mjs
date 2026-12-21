/**
 * Zero-dependency brand/tech logo fetcher using Simple Icons CDN.
 * Downloads clean crisp SVG logos into `public/library/logos/<slug>.svg`
 * for use in `logo_slam` and `collage` beats.
 *
 * Usage:
 *   node scripts/fetch_logo.mjs github huggingface polygon youtube nvidia google openai anthropic
 */
import fs from 'node:fs';
import path from 'node:path';

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
  console.error('Usage: node scripts/fetch_logo.mjs <slug1> [slug2] ...');
  process.exit(1);
}

const outDir = path.join(process.cwd(), 'public', 'library', 'logos');
fs.mkdirSync(outDir, {recursive: true});

for (const raw of slugs) {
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
