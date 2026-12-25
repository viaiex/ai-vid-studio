/**
 * Fast Single-Bundle Local Proxy Contact-Sheet Renderer (v5.1).
 * Bundles Remotion ONCE and renders one 640x360 JPEG at the EXACT midpoint
 * of EVERY word-bound visual beat using real `words.json` + `timing.json`
 * (matching EpisodeVideo.tsx scheduling 1:1), then saves 3x3 contact sheets
 * in `out/proxy/<slug>/`.
 *
 * Usage:
 *   node scripts/render_proxy_sheet.mjs <episode-slug> [--max=200]
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const rawArgs = process.argv.slice(2);
const slug = rawArgs.find((a) => !a.startsWith('--'));
const maxFlag = rawArgs.find((a) => a.startsWith('--max='));
const maxFrames = maxFlag ? Number(maxFlag.split('=')[1]) : 200;
const onlyFlag = rawArgs.find((a) => a.startsWith('--only='));
const onlySet = onlyFlag ? new Set(onlyFlag.slice(7).split(',').map((s) => s.trim()).filter(Boolean)) : null;

if (!slug) {
  console.error('Usage: node scripts/render_proxy_sheet.mjs <episode-slug> [--max=200] [--only=id1,type:ui_zoom]');
  process.exit(1);
}

const root = process.cwd();
const epDir = path.join(root, 'public', 'episodes', slug);
const ep = JSON.parse(fs.readFileSync(path.join(epDir, 'episode.json'), 'utf8'));
const fps = ep.fps || 30;
const timingPath = path.join(epDir, 'timing.json');
const wordsPath = path.join(epDir, 'words.json');

let timing;
if (fs.existsSync(timingPath)) {
  timing = JSON.parse(fs.readFileSync(timingPath, 'utf8'));
} else {
  const msPerWord = 60000 / (170 * (ep.voice?.speed ?? 1.13));
  let cur = 0;
  const scenes = ep.scenes.map((s) => {
    const w = Math.max(2, s.narration.trim().split(/\s+/).length);
    const sp = Math.max(1300, Math.round(w * msPerWord));
    const startMs = cur;
    const speechEndMs = startMs + sp;
    const endMs = speechEndMs + (s.pauseAfterMs ?? 200);
    cur = endMs;
    return {id: s.id, startMs, speechEndMs, endMs, durationMs: endMs - startMs};
  });
  timing = {totalDurationMs: cur, scenes};
}

const allWords = fs.existsSync(wordsPath)
  ? JSON.parse(fs.readFileSync(wordsPath, 'utf8')).words ?? []
  : [];

function cleanToken(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveWordStartMs(targetWord, occurrence, fallbackFrac, st, sceneWords) {
  if (targetWord && sceneWords.length > 0) {
    const needle = cleanToken(targetWord);
    if (needle.length > 0) {
      let seen = 0;
      for (const w of sceneWords) {
        const hay = cleanToken(w.word);
        if (hay === needle || (needle.length >= 4 && hay.includes(needle))) {
          seen++;
          if (seen >= occurrence) {
            return Math.max(st.startMs, w.startMs - 60);
          }
        }
      }
    }
  }
  const speechDur = Math.max(200, st.speechEndMs - st.startMs);
  return Math.round(st.startMs + speechDur * fallbackFrac);
}

// Mirror EpisodeVideo.tsx beat scheduling exactly so every beat is previewed at 65%
const samplePoints = [];
const tMap = new Map(timing.scenes.map((s) => [s.id, s]));
let num = 0;
for (const scene of ep.scenes) {
  const t = tMap.get(scene.id);
  if (!t) continue;
  const fromFrame = Math.round((t.startMs / 1000) * fps);
  const endFrame = Math.round((t.endMs / 1000) * fps);

  if (!scene.beats || scene.beats.length === 0) {
    num++;
    samplePoints.push({
      label: `#${String(num).padStart(2, '0')} ${scene.id} (${scene.visual.type})`,
      frame: Math.round(fromFrame + (endFrame - fromFrame) * 0.65),
    });
    continue;
  }

  const sceneWords = allWords.filter((w) => w.startMs >= t.startMs - 80 && w.startMs <= t.endMs + 40);
  const pts = [];
  const firstAtZero = scene.beats[0].atFrac === 0 && !scene.beats[0].atWord;
  if (!firstAtZero) {
    pts.push({id: 'lead', type: scene.visual.type, startF: fromFrame});
  }
  scene.beats.forEach((b, bIdx) => {
    const defaultFrac = (bIdx + (firstAtZero ? 0 : 1)) / (scene.beats.length + (firstAtZero ? 0 : 1));
    const ms = resolveWordStartMs(b.atWord, b.wordOccurrence ?? 1, b.atFrac ?? defaultFrac, t, sceneWords);
    const sf = Math.min(endFrame - 10, Math.max(fromFrame, Math.round((ms / 1000) * fps)));
    pts.push({id: b.id ?? `b${bIdx + 1}`, type: b.visual.type, startF: sf});
  });

  pts.sort((a, b) => a.startF - b.startF);
  for (let k = 1; k < pts.length; k++) {
    if (pts[k].startF < pts[k - 1].startF + 10) {
      pts[k].startF = Math.min(endFrame - 8, pts[k - 1].startF + 10);
    }
  }
  for (let k = 0; k < pts.length; k++) {
    const nextF = k < pts.length - 1 ? pts[k + 1].startF : endFrame;
    const durF = Math.max(8, nextF - pts[k].startF);
    num++;
    samplePoints.push({
      id: pts[k].id,
      type: pts[k].type,
      label: `#${String(num).padStart(2, '0')} ${pts[k].id} (${pts[k].type}, ${(durF / fps).toFixed(1)}s)`,
      frame: Math.round(pts[k].startF + durF * 0.68),
    });
  }
}

const filtered = onlySet
  ? samplePoints.filter((p) => onlySet.has(p.id) || onlySet.has(`type:${p.type}`))
  : samplePoints;

if (filtered.length > maxFrames) {
  console.warn(`[proxy] WARN: Episode has ${filtered.length} beats, subsampling to --max=${maxFrames}`);
}
const chosen =
  filtered.length <= maxFrames
    ? filtered
    : Array.from({length: maxFrames}, (_, i) =>
        filtered[Math.floor((i * filtered.length) / maxFrames)]
      );

const outDir = path.join(root, 'out', 'proxy', slug);
const stillsDir = path.join(outDir, 'frames');
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(stillsDir, {recursive: true});

console.log(`[proxy] Bundling once for ALL ${chosen.length} beat previews...`);
const t0 = Date.now();
const serveUrl = await bundle({
  entryPoint: path.join(root, 'src', 'index.ts'),
  publicDir: path.join(root, 'public'),
});

const browser = await openBrowser('chrome');
try {
  const inputProps = {episodeSlug: slug};
  const comp = await selectComposition({
    serveUrl,
    id: 'EpisodeVideo',
    inputProps,
    puppeteerInstance: browser,
  });

  for (let i = 0; i < chosen.length; i++) {
    const pt = chosen[i];
    const safeFrame = Math.max(0, Math.min(comp.durationInFrames - 1, pt.frame));
    const outImg = path.join(stillsDir, `p_${String(i + 1).padStart(3, '0')}.jpg`);
    await renderStill({
      composition: comp,
      serveUrl,
      output: outImg,
      frame: safeFrame,
      scale: 0.33334,
      imageFormat: 'jpeg',
      jpegQuality: 84,
      inputProps,
      puppeteerInstance: browser,
    });
    process.stdout.write(`\r[proxy] Rendered ${i + 1}/${chosen.length} (frame ${safeFrame})`);
  }
  console.log('');
} finally {
  await browser.close({silent: true});
}

if (process.platform === 'win32') {
  const psScript = `
Add-Type -AssemblyName System.Drawing
$files = Get-ChildItem "${stillsDir}\\p_*.jpg" | Sort-Object Name
$cols = 3; $rows = 3; $tw = 640; $th = 360; $hdr = 28; $per = 9
$labels = @(${chosen.map((c) => `'${c.label.replace(/'/g, '')} @ ${(c.frame / fps).toFixed(1)}s'`).join(',')})
$font = New-Object System.Drawing.Font("Consolas", 13, [System.Drawing.FontStyle]::Bold)
$bgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 18, 20, 28))
$fgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Yellow)
for ($s = 0; $s -lt [Math]::Ceiling($files.Count / $per); $s++) {
  $bmp = New-Object System.Drawing.Bitmap(($cols * $tw), ($rows * ($th + $hdr)))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Black)
  for ($i = 0; $i -lt $per; $i++) {
    $idx = $s * $per + $i; if ($idx -ge $files.Count) { break }
    $r = [Math]::Floor($i / $cols); $c = $i % $cols
    $y0 = $r * ($th + $hdr)
    $g.FillRectangle($bgB, $c * $tw, $y0, $tw, $hdr)
    $g.DrawString($labels[$idx], $font, $fgB, ($c * $tw + 8), ($y0 + 5))
    $img = [System.Drawing.Image]::FromFile($files[$idx].FullName)
    $g.DrawImage($img, $c * $tw, ($y0 + $hdr), $tw, $th); $img.Dispose()
  }
  $out = "${outDir}\\proxy_sheet_{0:00}.jpg" -f ($s + 1)
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $g.Dispose(); $bmp.Dispose()
}
`;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], {stdio: 'inherit'});
}

console.log(`[proxy] Done in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outDir}`);
