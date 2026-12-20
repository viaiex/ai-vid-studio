/**
 * Zero-extra-dependency, rock-solid webpage screenshot capturer using
 * Remotion's cached Chrome Headless Shell + Chrome DevTools Protocol (CDP).
 * Never hangs on SPAs, video loops, or analytics scripts.
 *
 * Usage:
 *   node scripts/capture_screenshot.mjs "<url>" "<out.png>" [--width=1600] [--height=1000] [--wait=3000]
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
      const [k, v] = a.slice(2).split('=');
      return [k, v ?? 'true'];
    })
);

const [url, outArg] = positional;
if (!url || !outArg) {
  console.error(
    'Usage: node scripts/capture_screenshot.mjs <url> <output-png-path> [--width=1600] [--height=1000] [--wait=3000]'
  );
  process.exit(1);
}

const width = Number(flags.width ?? 1600);
const height = Number(flags.height ?? 1000);
const waitMs = Number(flags.wait ?? 3000);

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

const outPath = path.resolve(process.cwd(), outArg);
fs.mkdirSync(path.dirname(outPath), {recursive: true});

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
    deviceScaleFactor: 1,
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

  // Best-effort cleanup of annoying cookie banners/popups
  try {
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const sels = ['[id*="cookie"]', '[class*="cookie"]', '[id*="consent"]', '[class*="consent"]', '[aria-label*="cookie" i]'];
        for (const s of sels) {
          document.querySelectorAll(s).forEach((el) => {
            const st = getComputedStyle(el);
            if (st.position === 'fixed' || st.position === 'sticky') el.remove();
          });
        }
      })()`,
    });
  } catch {
    // non-fatal
  }

  const {data} = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
  });

  fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  cdp.close();
} finally {
  try {
    proc.kill();
  } catch {
    // ignore
  }
}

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
