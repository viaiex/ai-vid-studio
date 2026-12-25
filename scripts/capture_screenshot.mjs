/**
 * Zero-extra-dependency, rock-solid webpage screenshot & real startup logo capturer
 * using Remotion's cached Chrome Headless Shell + Chrome DevTools Protocol (CDP).
 * Never hangs on SPAs, video loops, or analytics scripts.
 *
 * Usage:
 *   node scripts/capture_screenshot.mjs "<url>" "<out.png>" [--width=1600] [--height=1000] [--wait=3000] [--logo-out=<path>] [--no-logo] [--founder-out=<path>]
 *   node scripts/capture_screenshot.mjs "<url>" --logo-only --logo-out="<out-logo-base-or-file>" [--wait=3000]
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const positional = rawArgs.filter((a) => !a.startsWith('--'));
const flags = Object.fromEntries(
  rawArgs
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const eqIdx = a.indexOf('=');
      if (eqIdx === -1) return [a.slice(2), 'true'];
      return [a.slice(2, eqIdx), a.slice(eqIdx + 1)];
    })
);

const logoOnly = flags['logo-only'] === 'true';
const noLogo = flags['no-logo'] === 'true';
const [url, outArg] = positional;

if (!url || (!logoOnly && !outArg) || (logoOnly && !flags['logo-out'])) {
  console.error(
    'Usage:\n' +
      '  node scripts/capture_screenshot.mjs <url> <output-png-path> [--width=1600] [--height=1000] [--wait=3000] [--logo-out=<path>] [--no-logo] [--founder-out=<path>]\n' +
      '  node scripts/capture_screenshot.mjs <url> --logo-only --logo-out=<path> [--wait=3000]'
  );
  process.exit(1);
}

const explicitLogoOut = flags['logo-out'];
const founderOutArg = flags['founder-out'];
let autoLogoOut = null;
if (!logoOnly && !noLogo && !explicitLogoOut && outArg) {
  const parsedOut = path.parse(outArg);
  autoLogoOut = path.join(parsedOut.dir, `${parsedOut.name}_logo`);
}
const logoOutArg = explicitLogoOut || autoLogoOut;
const isAutoLogo = Boolean(!explicitLogoOut && autoLogoOut);

const width = Number(flags.width ?? 1600);
const height = Number(flags.height ?? 1000);
const waitMs = Number(flags.wait ?? 3000);
const dpr = Number(flags.dpr ?? 1);
const clipArg = flags.clip || null; // "x,y,w,h"
const selectorArg = flags.selector || null;
const padPx = Number(flags.pad ?? 16);
const hideArg = flags.hide ? flags.hide.split(',').map((s) => s.trim()).filter(Boolean) : [];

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

function resolveLogoOutPath(baseOrFile, ext) {
  const abs = path.resolve(process.cwd(), baseOrFile);
  const parsed = path.parse(abs);
  const hasKnownExt = ['.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico'].includes(
    parsed.ext.toLowerCase()
  );
  const finalPath = hasKnownExt ? path.join(parsed.dir, `${parsed.name}${ext}`) : `${abs}${ext}`;
  fs.mkdirSync(path.dirname(finalPath), {recursive: true});
  return finalPath;
}

function decodeDataUri(dataUri) {
  const m = dataUri.match(/^data:([^,;]+)?(?:;(base64))?,(.*)$/is);
  if (!m) return null;
  const mime = (m[1] || '').toLowerCase();
  const isB64 = Boolean(m[2]);
  const payload = m[3] || '';
  const buf = isB64
    ? Buffer.from(payload, 'base64')
    : Buffer.from(decodeURIComponent(payload), 'utf-8');
  let ext = detectImageExt(buf);
  if (!ext && mime.includes('svg')) ext = '.svg';
  if (!ext && mime.includes('png')) ext = '.png';
  if (!ext && (mime.includes('jpeg') || mime.includes('jpg'))) ext = '.jpg';
  if (!ext && mime.includes('webp')) ext = '.webp';
  return ext ? {buf, ext} : null;
}

async function fetchAssetBuffer(assetUrl, referer) {
  if (assetUrl.startsWith('data:')) {
    return decodeDataUri(assetUrl);
  }
  const res = await fetch(assetUrl, {
    headers: {
      'user-agent': UA,
      referer,
      accept: 'image/svg+xml,image/png,image/webp,image/*,*/*;q=0.8',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = detectImageExt(buf);
  if (!ext) return null;
  if (ext !== '.svg' && buf.length < 300) return null;
  if (ext === '.svg' && buf.length < 60) return null;
  return {buf, ext};
}

const DOM_LOGO_EXTRACTOR_JS = `(() => {
  const candidates = [];
  const noiseRe = /\\b(menu|hamburger|search|close|chevron|arrow|caret|moon|sun|theme|discord|twitter|x-icon|github|linkedin|youtube|instagram|tiktok|spinner|loader|star|check|copy|play|pause|volume)\\b/i;

  function boxInfo(el) {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const visible =
      st.display !== 'none' &&
      st.visibility !== 'hidden' &&
      Number(st.opacity || '1') > 0.05 &&
      r.width >= 14 &&
      r.height >= 12 &&
      r.width <= 560 &&
      r.height <= 260;
    return {r, st, visible};
  }

  function contextScore(el, rect) {
    let score = 0;
    const inHeader = Boolean(el.closest('header, nav, [role="banner"]'));
    const anchor = el.closest('a');
    const href = anchor ? (anchor.getAttribute('href') || '') : '';
    const isHomeLink =
      href === '/' ||
      href === './' ||
      href === location.origin ||
      href === location.origin + '/';
    const meta = [
      el.getAttribute('class') || '',
      el.id || '',
      el.getAttribute('alt') || '',
      el.getAttribute('aria-label') || '',
      anchor ? (anchor.getAttribute('class') || '') + ' ' + (anchor.getAttribute('aria-label') || '') : '',
    ].join(' ');

    if (/logo|brand|wordmark/i.test(meta)) score += 60;
    if (isHomeLink) score += 45;
    if (inHeader) score += 35;
    if (rect.top >= 0 && rect.top <= 160 && rect.left >= 0 && rect.left <= 520) score += 25;
    if (!/logo|brand|wordmark/i.test(meta) && !isHomeLink && noiseRe.test(meta)) score -= 90;
    if (rect.width > 420 || rect.height > 180) score -= 20;
    return score;
  }

  function serializeSvg(svg, rect) {
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!clone.getAttribute('viewBox')) {
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    }
    const vb = (clone.getAttribute('viewBox') || '').trim().split(/[\\s,]+/).map(Number);
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      const targetW = Math.max(384, Math.round(vb[2]));
      const targetH = Math.max(1, Math.round((vb[3] / vb[2]) * targetW));
      clone.setAttribute('width', String(targetW));
      clone.setAttribute('height', String(targetH));
    } else {
      clone.removeAttribute('width');
      clone.removeAttribute('height');
    }

    // Inline <use href="#id"> references from host document
    const uses = clone.querySelectorAll('use');
    if (uses.length > 0) {
      let defs = clone.querySelector('defs');
      if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        clone.insertBefore(defs, clone.firstChild);
      }
      for (const u of uses) {
        const ref = u.getAttribute('href') || u.getAttribute('xlink:href');
        if (ref && ref.startsWith('#')) {
          const target = document.getElementById(ref.slice(1));
          if (target && !clone.querySelector(ref)) {
            defs.appendChild(target.cloneNode(true));
          }
        }
      }
    }

    // Inline computed fill/stroke/opacity so CSS classes & currentColor survive outside the page
    const origEls = [svg, ...svg.querySelectorAll('path,rect,circle,polygon,polyline,ellipse,line,text,g,stop')];
    const cloneEls = [clone, ...clone.querySelectorAll('path,rect,circle,polygon,polyline,ellipse,line,text,g,stop')];
    for (let i = 0; i < origEls.length && i < cloneEls.length; i++) {
      const o = origEls[i];
      const c = cloneEls[i];
      const cs = getComputedStyle(o);
      c.removeAttribute('class');
      const fillAttr = c.getAttribute('fill');
      const strokeAttr = c.getAttribute('stroke');
      if (i > 0) {
        if ((!fillAttr || fillAttr === 'currentColor') && cs.fill && !cs.fill.startsWith('url(')) {
          c.setAttribute('fill', cs.fill);
        }
        if ((!strokeAttr || strokeAttr === 'currentColor') && cs.stroke && cs.stroke !== 'none') {
          c.setAttribute('stroke', cs.stroke);
        }
        if (cs.opacity && cs.opacity !== '1') {
          c.setAttribute('opacity', cs.opacity);
        }
      } else if (fillAttr === 'currentColor' && cs.color) {
        c.setAttribute('fill', cs.color);
      }
      if (o.tagName.toLowerCase() === 'stop' && cs.stopColor) {
        c.setAttribute('stop-color', cs.stopColor);
      }
    }

    const html = clone.outerHTML;
    if (!html || html.length < 70) return null;
    return html;
  }

  // 1. Inline SVGs in header/nav/brand slots
  for (const svg of document.querySelectorAll('header svg, nav svg, [role="banner"] svg, a[href="/"] svg, [class*="logo" i] svg, [id*="logo" i] svg')) {
    const {r, visible} = boxInfo(svg);
    if (!visible) continue;
    const shapes = svg.querySelectorAll('path,rect,circle,polygon,polyline,ellipse,text,use').length;
    if (shapes === 0) continue;
    let score = contextScore(svg, r) + 15;
    if (r.width >= 48) score += 10; // favor full wordmarks over tiny standalone marks
    const svgCode = serializeSvg(svg, r);
    if (!svgCode) continue;
    candidates.push({
      kind: 'inline_svg',
      score,
      svg: svgCode,
      clip: {x: r.left, y: r.top, width: r.width, height: r.height},
    });
  }

  // 2. <img> brand logos
  for (const img of document.querySelectorAll('header img, nav img, [role="banner"] img, a[href="/"] img, img[class*="logo" i], img[id*="logo" i], img[alt*="logo" i], img[src*="logo" i]')) {
    const {r, visible} = boxInfo(img);
    if (!visible) continue;
    const src = img.currentSrc || img.src;
    if (!src) continue;
    let score = contextScore(img, r) + 10;
    if (/\\.svg(\\?|$)/i.test(src) || src.startsWith('data:image/svg+xml')) score += 18;
    if (/logo|brand/i.test(src)) score += 20;
    candidates.push({
      kind: 'img',
      score,
      url: new URL(src, location.href).toString(),
      clip: {x: r.left, y: r.top, width: r.width, height: r.height},
    });
  }

  // 3. JSON-LD Organization.logo
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      const items = Array.isArray(parsed) ? parsed : [parsed, ...(parsed['@graph'] || [])];
      for (const item of items) {
        const rawLogo = item && (item.logo?.url || item.logo || item.publisher?.logo?.url || item.publisher?.logo);
        if (typeof rawLogo === 'string' && rawLogo.trim()) {
          candidates.push({
            kind: 'jsonld',
            score: 55,
            url: new URL(rawLogo.trim(), location.href).toString(),
          });
        }
      }
    } catch {}
  }

  // 4. <meta> / <link> SVG icon / apple-touch-icon / favicon fallbacks
  for (const link of document.querySelectorAll('link[rel*="icon" i], meta[property="og:logo"]')) {
    const href = link.getAttribute('href') || link.getAttribute('content');
    if (!href) continue;
    const rel = (link.getAttribute('rel') || '').toLowerCase();
    const type = (link.getAttribute('type') || '').toLowerCase();
    const sizes = link.getAttribute('sizes') || '';
    let score = 20;
    if (link.tagName === 'META') score = 50;
    else if (type.includes('svg') || /\\.svg(\\?|$)/i.test(href)) score = 48;
    else if (rel.includes('apple-touch-icon')) score = 38;
    const sizeMatch = sizes.match(/(\\d+)x(\\d+)/);
    if (sizeMatch && Number(sizeMatch[1]) >= 128) score += 8;
    candidates.push({
      kind: 'meta_icon',
      score,
      url: new URL(href, location.href).toString(),
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 8);
})()`;

const DOM_FOUNDER_EXTRACTOR_JS = `(() => {
  const candidates = [];
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      const items = Array.isArray(parsed) ? parsed : [parsed, ...(parsed['@graph'] || [])];
      for (const item of items) {
        if (!item) continue;
        const people = []
          .concat(item['@type'] === 'Person' ? [item] : [])
          .concat(item.founder || [])
          .concat(item.founders || [])
          .concat(item.author || []);
        for (const p of people) {
          const img = p && (p.image?.url || p.image);
          if (typeof img === 'string' && img.trim()) {
            candidates.push({kind: 'jsonld_person', score: 90, url: new URL(img.trim(), location.href).toString()});
          }
        }
      }
    } catch {}
  }

  for (const img of document.querySelectorAll('img')) {
    const r = img.getBoundingClientRect();
    const st = getComputedStyle(img);
    if (st.display === 'none' || st.visibility === 'hidden' || r.width < 90 || r.height < 90) continue;
    const src = img.currentSrc || img.src;
    if (!src || /\\.svg(\\?|$)/i.test(src)) continue;
    const meta = [img.alt || '', img.className || '', img.id || '', src].join(' ');
    let score = 0;
    if (/founder|co-founder|ceo|cto|author|team|portrait|headshot|avatar/i.test(meta)) score += 65;
    if (r.width >= 150 && r.height >= 150 && r.width <= 900 && r.height <= 900) score += 20;
    if (/logo|icon|badge|banner|sponsor/i.test(meta)) score -= 70;
    if (score >= 45) {
      candidates.push({kind: 'dom_portrait_img', score, url: new URL(src, location.href).toString()});
    }
  }

  const og = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
  if (og && og.getAttribute('content')) {
    candidates.push({
      kind: 'og_fallback',
      score: 15,
      url: new URL(og.getAttribute('content'), location.href).toString(),
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 6);
})()`;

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

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
    srv.on('error', reject);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = findChromeBinary(
  path.join(process.cwd(), 'node_modules', '.remotion')
);

if (!chrome) {
  console.error(
    'Remotion Chrome Headless Shell not found. Run `npx remotion browser ensure` first.'
  );
  process.exit(1);
}

const outPath = !logoOnly && outArg ? path.resolve(process.cwd(), outArg) : null;
if (outPath) {
  fs.mkdirSync(path.dirname(outPath), {recursive: true});
}

let savedLogoPath = null;
let savedLogoMethod = null;
let savedLogoBytes = 0;
let savedFounderPath = null;
let savedFounderMethod = null;
let savedFounderBytes = 0;

const port = await getFreePort();
const proc = spawn(
  chrome,
  [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--disable-blink-features=AutomationControlled',
    `--remote-debugging-port=${port}`,
    `--window-size=${width},${height}`,
    '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'about:blank',
  ],
  {stdio: 'ignore'}
);

async function waitForTarget(p) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${p}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await sleep(150);
  }
  throw new Error('Timed out waiting for Chrome CDP endpoint');
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, {res, rej});
            ws.send(JSON.stringify({id, method, params}));
          });
        },
        on(event, fn) {
          if (!listeners.has(event)) listeners.set(event, []);
          listeners.get(event).push(fn);
        },
        close() {
          ws.close();
        },
      });
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const {res, rej} = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });

    ws.addEventListener('error', (err) => reject(err));
  });
}

try {
  const wsUrl = await waitForTarget(port);
  const cdp = await createCdpClient(wsUrl);

  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: false,
  });

  let loaded = false;
  cdp.on('Page.loadEventFired', () => {
    loaded = true;
  });

  await cdp.send('Page.navigate', {url});

  // Wait up to 12s for load event, then settle for waitMs so SPAs finish hydrating
  for (let i = 0; i < 60 && !loaded; i++) {
    await sleep(200);
  }
  await sleep(waitMs);

  // Aggressive universal cleanup of cookie banners, privacy modals, consent walls & floating ad wrappers
  try {
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const extraHide = ${JSON.stringify(hideArg)};
        for (const s of extraHide) {
          try { document.querySelectorAll(s).forEach((el) => el.remove()); } catch {}
        }

        const sels = [
          '[id*="cookie" i]', '[class*="cookie" i]',
          '[id*="consent" i]', '[class*="consent" i]',
          '[aria-label*="cookie" i]', '[aria-label*="privacy" i]',
          '[aria-label*="advertisement" i]', '[data-testid*="cookie" i]',
          '[id*="onetrust" i]', '[id*="sp_message" i]', '[class*="sp_message" i]',
          '[id*="didomi" i]', '[id*="usercentrics" i]', '[class*="privacy-banner" i]',
          'iframe[id*="google_ads" i]', 'iframe[title*="advertisement" i]',
          '[class*="ad-slot" i]', '[class*="leaderboard" i]', '[class*="gutter-ad" i]',
          '[class*="skin-ad" i]', '[id*="div-gpt-ad" i]', 'ins.adsbygoogle'
        ];
        for (const s of sels) {
          try {
            document.querySelectorAll(s).forEach((el) => {
              const st = getComputedStyle(el);
              if (/ad|gpt|adsbygoogle|gutter|skin/i.test(s) || st.position === 'fixed' || st.position === 'sticky' || el.getBoundingClientRect().height < 420) {
                el.remove();
              }
            });
          } catch {}
        }

        // Text-matched fixed/sticky/dialog cookie & privacy bars (catches OpenAI, ZDNet, Guardian, etc.)
        const bannerRe = /we use cookies|your privacy is important|reject non-essential|manage cookies|accept all cookies|i consent|cookie policy|cookie preferences|privacy choices/i;
        const candidates = Array.from(document.querySelectorAll('div, section, aside, dialog, [role="dialog"], [role="region"]'));
        for (const el of candidates) {
          const st = getComputedStyle(el);
          if (st.position !== 'fixed' && st.position !== 'sticky' && el.getAttribute('role') !== 'dialog') continue;
          const r = el.getBoundingClientRect();
          if (r.height <= 0 || r.height > 620) continue;
          const txt = (el.innerText || '').trim();
          if (txt.length > 0 && txt.length < 900 && bannerRe.test(txt)) {
            el.remove();
          }
        }
        // Unlock scroll if a modal locked body overflow
        document.documentElement.style.overflow = 'auto';
        document.body.style.overflow = 'auto';
      })()`,
    });
    await sleep(250);
  } catch {
    // non-fatal
  }

  // Warn if a privacy/cookie overlay text is still visibly rendered near viewport edges
  if (outPath) {
    try {
      const checkRes = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const re = /we use cookies|your privacy is important|reject non-essential|manage cookies|i consent/i;
          for (const el of document.querySelectorAll('div, section, aside, [role="dialog"]')) {
            const st = getComputedStyle(el);
            if ((st.position === 'fixed' || st.position === 'sticky') && st.display !== 'none' && st.visibility !== 'hidden') {
              const txt = (el.innerText || '').trim();
              if (txt.length < 900 && re.test(txt)) return txt.slice(0, 80);
            }
          }
          return null;
        })()`,
        returnByValue: true,
      });
      if (checkRes?.result?.value) {
        console.warn('WARN: Possible leftover cookie/privacy banner:', checkRes.result.value);
      }
    } catch {}
  }

  if (logoOutArg) {
    try {
      const evalRes = await cdp.send('Runtime.evaluate', {
        expression: DOM_LOGO_EXTRACTOR_JS,
        returnByValue: true,
      });
      const candidates = evalRes?.result?.value ?? [];

      for (const cand of candidates) {
        if (cand.kind === 'inline_svg' && cand.svg) {
          const buf = Buffer.from(cand.svg, 'utf-8');
          if (buf.length < 60) continue;
          const logoPath = resolveLogoOutPath(logoOutArg, '.svg');
          fs.writeFileSync(logoPath, buf);
          savedLogoPath = logoPath;
          savedLogoMethod = 'dom_inline_svg';
          savedLogoBytes = buf.length;
          break;
        }
        if (cand.url) {
          try {
            const downloaded = await fetchAssetBuffer(cand.url, url);
            if (downloaded) {
              const logoPath = resolveLogoOutPath(logoOutArg, downloaded.ext);
              fs.writeFileSync(logoPath, downloaded.buf);
              savedLogoPath = logoPath;
              savedLogoMethod = cand.kind;
              savedLogoBytes = downloaded.buf.length;
              break;
            }
          } catch {
            // try next candidate or CDP element crop
          }
        }
      }

      // Fallback: crisp 2x CDP element screenshot of top DOM logo element
      if (!savedLogoPath) {
        const clipCand = candidates.find(
          (c) => c.clip && c.clip.width >= 16 && c.clip.height >= 12
        );
        if (clipCand) {
          const pad = 4;
          const shot = await cdp.send('Page.captureScreenshot', {
            format: 'png',
            fromSurface: true,
            omitBackground: true,
            clip: {
              x: Math.max(0, clipCand.clip.x - pad),
              y: Math.max(0, clipCand.clip.y - pad),
              width: clipCand.clip.width + pad * 2,
              height: clipCand.clip.height + pad * 2,
              scale: 2,
            },
          });
          const buf = Buffer.from(shot.data, 'base64');
          if (buf.length >= 200) {
            const logoPath = resolveLogoOutPath(logoOutArg, '.png');
            fs.writeFileSync(logoPath, buf);
            savedLogoPath = logoPath;
            savedLogoMethod = 'dom_element_crop';
            savedLogoBytes = buf.length;
          }
        }
      }
    } catch (err) {
      console.warn(`WARN: Logo extraction error for ${url}: ${err.message}`);
    }
  }

  if (founderOutArg) {
    try {
      const fRes = await cdp.send('Runtime.evaluate', {
        expression: DOM_FOUNDER_EXTRACTOR_JS,
        returnByValue: true,
      });
      const fCands = fRes?.result?.value ?? [];
      for (const cand of fCands) {
        if (!cand.url) continue;
        try {
          const downloaded = await fetchAssetBuffer(cand.url, url);
          if (downloaded && downloaded.ext !== '.svg' && downloaded.buf.length >= 4000) {
            const fPath = resolveLogoOutPath(founderOutArg, downloaded.ext);
            fs.writeFileSync(fPath, downloaded.buf);
            savedFounderPath = fPath;
            savedFounderMethod = cand.kind;
            savedFounderBytes = downloaded.buf.length;
            break;
          }
        } catch {
          // try next candidate
        }
      }
    } catch (err) {
      console.warn(`WARN: Founder portrait extraction error for ${url}: ${err.message}`);
    }
  }

  if (outPath) {
    let shotClip = undefined;
    if (selectorArg) {
      const rectRes = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const el = document.querySelector(${JSON.stringify(selectorArg)});
          if (!el) return null;
          el.scrollIntoView({block: 'center', behavior: 'instant'});
          const r = el.getBoundingClientRect();
          return {x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height};
        })()`,
        returnByValue: true,
      });
      const r = rectRes?.result?.value;
      if (r && r.width > 10 && r.height > 10) {
        await sleep(200);
        shotClip = {
          x: Math.max(0, r.x - padPx),
          y: Math.max(0, r.y - padPx),
          width: r.width + padPx * 2,
          height: r.height + padPx * 2,
          scale: 1,
        };
      } else {
        console.warn(`WARN: Selector "${selectorArg}" not found; falling back to viewport.`);
      }
    } else if (clipArg) {
      const [cx, cy, cw, ch] = clipArg.split(',').map(Number);
      if ([cx, cy, cw, ch].every((n) => Number.isFinite(n)) && cw > 10 && ch > 10) {
        shotClip = {x: cx, y: cy, width: cw, height: ch, scale: 1};
      }
    }
    const {data} = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      ...(shotClip ? {clip: shotClip, captureBeyondViewport: true} : {}),
    });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }

  cdp.close();
} finally {
  try {
    proc.kill();
  } catch {
    // ignore
  }
}

if (outPath) {
  if (!fs.existsSync(outPath)) {
    console.error(`Screenshot failed: ${outPath} was not created.`);
    process.exit(1);
  }
  const sizeBytes = fs.statSync(outPath).size;
  const kb = Math.round(sizeBytes / 1024);
  if (sizeBytes < 12000) {
    console.warn(`WARN: ${outPath} is very small (${kb} KB) — inspect carefully.`);
  }
  console.log(`Captured ${outPath} (${width}x${height}, ${kb} KB)`);
}

if (logoOutArg) {
  if (!savedLogoPath || !fs.existsSync(savedLogoPath)) {
    if (logoOnly) {
      console.error(`Logo extraction failed: no valid logo found on ${url}`);
      process.exit(1);
    } else if (!isAutoLogo) {
      console.warn(`WARN: No valid logo found on ${url}`);
    }
  } else {
    console.log(
      `LOGO_SAVED=${savedLogoPath} (${savedLogoBytes} B, method=${savedLogoMethod})`
    );
  }
}

if (founderOutArg) {
  if (savedFounderPath && fs.existsSync(savedFounderPath)) {
    console.log(
      `FOUNDER_SAVED=${savedFounderPath} (${savedFounderBytes} B, method=${savedFounderMethod})`
    );
  } else {
    console.warn(`WARN: No founder portrait found on ${url}`);
  }
}
