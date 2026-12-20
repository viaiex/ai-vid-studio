/**
 * Credible Real-World Asset Collector for AI Vid Studio episodes.
 *
 * Reads `public/episodes/<slug>/assets-manifest.json` and automatically collects:
 *   1. Live webpage/GitHub/HuggingFace/product screenshots via Remotion headless Chrome
 *   2. Real `og:image` / `twitter:image` press photos & product stills scraped from official pages
 *   3. Direct verified public image URLs (founder press photos, official product graphics, anime stills)
 *
 * Every collected asset is saved under `public/episodes/<slug>/media/real/` with a
 * `manifest-report.json` recording source URLs, byte sizes, and pass/fail status.
 *
 * Usage:
 *   node scripts/collect_assets.mjs <slug>
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scripts/collect_assets.mjs <episode-slug>');
  process.exit(1);
}

const rootDir = process.cwd();
const epDir = path.join(rootDir, 'public', 'episodes', slug);
const manifestPath = path.join(epDir, 'assets-manifest.json');
const realDir = path.join(epDir, 'media', 'real');

if (!fs.existsSync(manifestPath)) {
  console.error(`ERROR: Missing ${manifestPath}`);
  process.exit(1);
}

fs.mkdirSync(realDir, {recursive: true});
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function detectImageExt(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return '.png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

async function downloadImage(url, destBaseName) {
  const res = await fetch(url, {
    headers: {'user-agent': UA, accept: 'image/*,*/*;q=0.8'},
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = detectImageExt(buf);
  if (!ext) {
    throw new Error(`Response from ${url} is not a valid PNG/JPEG/WEBP image`);
  }
  if (buf.length < 8000) {
    throw new Error(`Image from ${url} is too small (${buf.length} bytes)`);
  }
  const outFile = path.join(realDir, `${destBaseName}${ext}`);
  fs.writeFileSync(outFile, buf);
  return {
    file: `episodes/${slug}/media/real/${destBaseName}${ext}`,
    bytes: buf.length,
    ext,
  };
}

async function extractOgImageUrl(pageUrl) {
  const res = await fetch(pageUrl, {
    headers: {'user-agent': UA, accept: 'text/html,application/xhtml+xml'},
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching HTML for ${pageUrl}`);
  }
  const html = await res.text();
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) {
      const raw = m[1].replace(/&amp;/g, '&').trim();
      return new URL(raw, pageUrl).toString();
    }
  }
  throw new Error(`No og:image or twitter:image found on ${pageUrl}`);
}

const report = [];

// 1. Live Web Screenshots
for (const shot of manifest.screenshots ?? []) {
  const relOut = `public/episodes/${slug}/media/real/${shot.name}.png`;
  const width = shot.width ?? 1920;
  const height = shot.height ?? 1080;
  const wait = shot.waitMs ?? 6000;
  try {
    console.log(`[screenshot] ${shot.name} <- ${shot.url}`);
    execFileSync(
      process.execPath,
      [
        path.join(rootDir, 'scripts', 'capture_screenshot.mjs'),
        shot.url,
        relOut,
        `--width=${width}`,
        `--height=${height}`,
        `--wait=${wait}`,
      ],
      {stdio: 'inherit'}
    );
    const bytes = fs.statSync(path.join(rootDir, relOut)).size;
    report.push({
      kind: 'screenshot',
      name: shot.name,
      url: shot.url,
      file: `episodes/${slug}/media/real/${shot.name}.png`,
      bytes,
      note: shot.note ?? '',
      status: 'ok',
    });
  } catch (err) {
    console.error(`[screenshot] FAILED ${shot.name}: ${err.message}`);
    report.push({
      kind: 'screenshot',
      name: shot.name,
      url: shot.url,
      note: shot.note ?? '',
      status: 'failed',
      error: String(err.message),
    });
  }
}

// 2. OG / Twitter Image Scrapes from official articles & pages
for (const og of manifest.ogScrapes ?? []) {
  try {
    console.log(`[og:image]   ${og.name} <- ${og.pageUrl}`);
    const imgUrl = await extractOgImageUrl(og.pageUrl);
    const saved = await downloadImage(imgUrl, og.name);
    console.log(`  Saved ${saved.file} (${Math.round(saved.bytes / 1024)} KB)`);
    report.push({
      kind: 'og_image',
      name: og.name,
      pageUrl: og.pageUrl,
      imageUrl: imgUrl,
      file: saved.file,
      bytes: saved.bytes,
      note: og.note ?? '',
      status: 'ok',
    });
  } catch (err) {
    console.error(`[og:image]   FAILED ${og.name}: ${err.message}`);
    report.push({
      kind: 'og_image',
      name: og.name,
      pageUrl: og.pageUrl,
      note: og.note ?? '',
      status: 'failed',
      error: String(err.message),
    });
  }
}

// 3. Direct Verified Image URLs
for (const dl of manifest.downloads ?? []) {
  try {
    console.log(`[download]   ${dl.name} <- ${dl.url}`);
    const saved = await downloadImage(dl.url, dl.name);
    console.log(`  Saved ${saved.file} (${Math.round(saved.bytes / 1024)} KB)`);
    report.push({
      kind: 'download',
      name: dl.name,
      url: dl.url,
      file: saved.file,
      bytes: saved.bytes,
      note: dl.note ?? '',
      status: 'ok',
    });
  } catch (err) {
    console.error(`[download]   FAILED ${dl.name}: ${err.message}`);
    report.push({
      kind: 'download',
      name: dl.name,
      url: dl.url,
      note: dl.note ?? '',
      status: 'failed',
      error: String(err.message),
    });
  }
}

const reportPath = path.join(realDir, 'manifest-report.json');
fs.writeFileSync(reportPath, JSON.stringify({slug, collectedAt: new Date().toISOString(), items: report}, null, 2));

const okCount = report.filter((r) => r.status === 'ok').length;
const failCount = report.filter((r) => r.status === 'failed').length;
console.log(`\nAsset collection complete: ${okCount} ok, ${failCount} failed -> ${reportPath}`);
if (okCount === 0) {
  process.exit(1);
}
