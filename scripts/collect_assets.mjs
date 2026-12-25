/**
 * Credible Real-World Asset Collector for AI Vid Studio v5.
 *
 * Reads `public/episodes/<slug>/assets-manifest.json` and automatically collects:
 *   1. Live webpage/GitHub/HuggingFace/product screenshots via Remotion headless Chrome
 *      (with optional `--logo-out` DOM logo extraction on the exact same load)
 *   2. Dedicated real startup DOM logos (`logos[]` with `url`) or Simple Icons (`simpleIcon`)
 *   3. Real `og:image` / `twitter:image` press photos & product stills scraped from official pages
 *   4. Direct verified public image URLs (founder press photos, official product graphics, anime stills)
 *   5. Real YouTube demo/trailer/interview clips & founder portrait frames (`videoSources[]` via `clip_video.mjs`)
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
  const head = buf.subarray(0, Math.min(buf.length, 512)).toString('utf-8').trim();
  if (head.includes('<svg') || (head.startsWith('<?xml') && buf.toString('utf-8').includes('<svg'))) {
    return '.svg';
  }
  return null;
}

async function downloadImage(url, destBaseName) {
  const res = await fetch(url, {
    headers: {'user-agent': UA, accept: 'image/svg+xml,image/*,*/*;q=0.8'},
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = detectImageExt(buf);
  if (!ext) {
    throw new Error(`Response from ${url} is not a valid PNG/JPEG/WEBP/SVG image`);
  }
  const minBytes = ext === '.svg' ? 80 : 6000;
  if (buf.length < minBytes) {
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

function findSavedLogo(basePath) {
  for (const ext of ['.svg', '.png', '.webp', '.jpg', '.jpeg']) {
    const candidate = `${basePath}${ext}`;
    if (fs.existsSync(candidate)) {
      return {abs: candidate, ext, bytes: fs.statSync(candidate).size};
    }
  }
  return null;
}

// 1. Live Web Screenshots (and optional inline DOM logo / founder portrait extraction)
for (const shot of manifest.screenshots ?? []) {
  const relOut = `public/episodes/${slug}/media/real/${shot.name}.png`;
  const width = shot.width ?? 1920;
  const height = shot.height ?? 1080;
  const wait = shot.waitMs ?? 6000;
  const logoName = shot.logoName ?? (shot.extractLogo === true ? `${shot.name}_logo` : null);
  const logoBase = logoName ? path.join(realDir, logoName) : null;
  const founderName = shot.founderName ?? null;
  const founderBase = founderName ? path.join(realDir, founderName) : null;

  try {
    console.log(`[screenshot] ${shot.name} <- ${shot.url}`);
    const args = [
      path.join(rootDir, 'scripts', 'capture_screenshot.mjs'),
      shot.url,
      relOut,
      `--width=${width}`,
      `--height=${height}`,
      `--wait=${wait}`,
    ];
    if (shot.dpr) args.push(`--dpr=${shot.dpr}`);
    if (shot.selector) args.push(`--selector=${shot.selector}`);
    if (shot.clip) args.push(`--clip=${shot.clip}`);
    if (shot.pad !== undefined) args.push(`--pad=${shot.pad}`);
    if (shot.hideSelectors && Array.isArray(shot.hideSelectors) && shot.hideSelectors.length > 0) {
      args.push(`--hide=${shot.hideSelectors.join(',')}`);
    }
    if (logoName) {
      args.push(`--logo-out=public/episodes/${slug}/media/real/${logoName}`);
    } else {
      args.push('--no-logo');
    }
    if (founderName) {
      args.push(`--founder-out=public/episodes/${slug}/media/real/${founderName}`);
    }
    execFileSync(process.execPath, args, {stdio: 'inherit'});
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
    if (logoBase) {
      const savedLogo = findSavedLogo(logoBase);
      if (savedLogo) {
        report.push({
          kind: 'logo',
          name: logoName,
          url: shot.url,
          file: `episodes/${slug}/media/real/${logoName}${savedLogo.ext}`,
          bytes: savedLogo.bytes,
          note: `Extracted DOM logo from ${shot.url}`,
          status: 'ok',
        });
      }
    }
    if (founderBase) {
      const savedFounder = findSavedLogo(founderBase);
      if (savedFounder) {
        report.push({
          kind: 'founder_frame',
          name: founderName,
          url: shot.url,
          file: `episodes/${slug}/media/real/${founderName}${savedFounder.ext}`,
          bytes: savedFounder.bytes,
          note: `Extracted founder portrait from ${shot.url}`,
          status: 'ok',
        });
      }
    }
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

// 1b. Dedicated Real Startup Logos (DOM extraction or Simple Icons)
for (const logo of manifest.logos ?? []) {
  try {
    if (logo.simpleIcon) {
      const iconUrl = logo.color
        ? `https://cdn.simpleicons.org/${logo.simpleIcon}/${logo.color}`
        : `https://cdn.simpleicons.org/${logo.simpleIcon}`;
      console.log(`[logo]       ${logo.name} <- simpleicons:${logo.simpleIcon}`);
      const saved = await downloadImage(iconUrl, logo.name);
      report.push({
        kind: 'logo',
        name: logo.name,
        url: iconUrl,
        file: saved.file,
        bytes: saved.bytes,
        note: logo.note ?? '',
        status: 'ok',
      });
    } else if (logo.url) {
      const wait = logo.waitMs ?? 3000;
      const logoBase = path.join(realDir, logo.name);
      console.log(`[logo]       ${logo.name} <- ${logo.url}`);
      execFileSync(
        process.execPath,
        [
          path.join(rootDir, 'scripts', 'capture_screenshot.mjs'),
          logo.url,
          '--logo-only',
          `--wait=${wait}`,
          `--logo-out=public/episodes/${slug}/media/real/${logo.name}`,
        ],
        {stdio: 'inherit'}
      );
      const savedLogo = findSavedLogo(logoBase);
      if (!savedLogo) throw new Error('Logo file was not written');
      report.push({
        kind: 'logo',
        name: logo.name,
        url: logo.url,
        file: `episodes/${slug}/media/real/${logo.name}${savedLogo.ext}`,
        bytes: savedLogo.bytes,
        note: logo.note ?? '',
        status: 'ok',
      });
    }
  } catch (err) {
    console.error(`[logo]       FAILED ${logo.name}: ${err.message}`);
    report.push({
      kind: 'logo',
      name: logo.name,
      url: logo.url ?? logo.simpleIcon ?? '',
      note: logo.note ?? '',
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

// 4. Video Clips & Founder Portrait Stills via clip_video.mjs
for (const vs of manifest.videoSources ?? []) {
  const specs = vs.items ?? [];
  if (!vs.url || specs.length === 0) continue;
  try {
    console.log(`[videoSource] ${vs.url} (${specs.length} item(s))`);
    execFileSync(
      process.execPath,
      [path.join(rootDir, 'scripts', 'clip_video.mjs'), slug, vs.url, ...specs],
      {stdio: 'inherit'}
    );
    for (const spec of specs) {
      const parts = spec.split(':');
      const isFrame = parts[0] === 'frame' || parts[0] === 'still';
      const itemName = isFrame || parts[0] === 'clip' ? parts[1] : parts[0];
      const rel = isFrame
        ? `episodes/${slug}/media/real/${itemName}.jpg`
        : `episodes/${slug}/media/real/clips/${itemName}.mp4`;
      const abs = path.join(rootDir, 'public', rel);
      const exists = fs.existsSync(abs);
      report.push({
        kind: isFrame ? 'founder_frame' : 'video_clip',
        name: itemName,
        url: vs.url,
        file: exists ? rel : undefined,
        bytes: exists ? fs.statSync(abs).size : 0,
        note: vs.note ?? '',
        status: exists ? 'ok' : 'failed',
      });
    }
  } catch (err) {
    console.error(`[videoSource] FAILED ${vs.url}: ${err.message}`);
    report.push({
      kind: 'video_source',
      url: vs.url,
      note: vs.note ?? '',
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
