/**
 * Fast Single-Bundle Local Proxy Contact-Sheet Renderer (v5).
 * Bundles Remotion ONCE and renders one 640x360 JPEG per visual beat across
 * the entire episode in a single browser session — ~10x faster than running
 * `npx remotion still` per frame — then saves contact sheets in `out/proxy/<slug>/`.
 *
 * Usage:
 *   node scripts/render_proxy_sheet.mjs <episode-slug> [--max=24]
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const rawArgs = process.argv.slice(2);
const slug = rawArgs.find((a) => !a.startsWith('--'));
const maxFlag = rawArgs.find((a) => a.startsWith('--max='));
const maxFrames = maxFlag ? Number(maxFlag.split('=')[1]) : 36;

if (!slug) {
  console.error('Usage: node scripts/render_proxy_sheet.mjs <episode-slug> [--max=36]');
  process.exit(1);
}

const root = process.cwd();
const epDir = path.join(root, 'public', 'episodes', slug);
const ep = JSON.parse(fs.readFileSync(path.join(epDir, 'episode.json'), 'utf8'));
const fps = ep.fps || 30;
const timingPath = path.join(epDir, 'timing.json');

let timing;
if (fs.existsSync(timingPath)) {
  timing = JSON.parse(fs.readFileSync(timingPath, 'utf8'));
} else {
  // Estimate timing matching schema/episode.ts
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

// Compute sample frame near 65% into each scene/beat
const samplePoints = [];
const tMap = new Map(timing.scenes.map((s) => [s.id, s]));
for (const scene of ep.scenes) {
  const t = tMap.get(scene.id);
  if (!t) continue;
  const beats = scene.beats && scene.beats.length > 0 ? scene.beats : null;
  if (!beats) {
    const midMs = t.startMs + t.durationMs * 0.65;
    samplePoints.push({
      label: `${scene.id} (${scene.visual.type})`,
      frame: Math.round((midMs / 1000) * fps),
    });
  } else {
    const count = beats.length + (beats[0].atFrac === 0 && !beats[0].atWord ? 0 : 1);
    for (let k = 0; k < count; k++) {
      const frac = (k + 0.6) / count;
      const midMs = t.startMs + t.durationMs * Math.min(0.92, frac);
      const bType = k === 0 && count > beats.length ? scene.visual.type : beats[k - (count > beats.length ? 1 : 0)]?.visual?.type ?? 'beat';
      samplePoints.push({
        label: `${scene.id}.b${k} (${bType})`,
        frame: Math.round((midMs / 1000) * fps),
      });
    }
  }
}

// Evenly subsample if episode has > maxFrames beats
const chosen =
  samplePoints.length <= maxFrames
    ? samplePoints
    : Array.from({length: maxFrames}, (_, i) =>
        samplePoints[Math.floor((i * samplePoints.length) / maxFrames)]
      );

const outDir = path.join(root, 'out', 'proxy', slug);
const stillsDir = path.join(outDir, 'frames');
fs.rmSync(stillsDir, {recursive: true, force: true});
fs.mkdirSync(stillsDir, {recursive: true});

console.log(`[proxy] Bundling once for ${chosen.length} beat previews...`);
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
      scale: 0.33334, // 640x360 fast proxy
      imageFormat: 'jpeg',
      jpegQuality: 82,
      inputProps,
      puppeteerInstance: browser,
    });
    process.stdout.write(`\r[proxy] Rendered ${i + 1}/${chosen.length} (frame ${safeFrame})`);
  }
  console.log('');
} finally {
  await browser.close({silent: true});
}

// Stitch into 3x3 contact sheets on Windows via PowerShell System.Drawing (zero extra npm deps)
if (process.platform === 'win32') {
  const psScript = `
Add-Type -AssemblyName System.Drawing
$files = Get-ChildItem "${stillsDir}\\p_*.jpg" | Sort-Object Name
$cols = 3; $rows = 3; $tw = 640; $th = 360; $per = 9
$labels = @(${chosen.map((c) => `'${c.label.replace(/'/g, '')} @ ${(c.frame / fps).toFixed(1)}s'`).join(',')})
$font = New-Object System.Drawing.Font("Consolas", 15, [System.Drawing.FontStyle]::Bold)
$bgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(205, 0, 0, 0))
$fgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Yellow)
for ($s = 0; $s -lt [Math]::Ceiling($files.Count / $per); $s++) {
  $bmp = New-Object System.Drawing.Bitmap(($cols * $tw), ($rows * $th))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Black)
  for ($i = 0; $i -lt $per; $i++) {
    $idx = $s * $per + $i; if ($idx -ge $files.Count) { break }
    $r = [Math]::Floor($i / $cols); $c = $i % $cols
    $img = [System.Drawing.Image]::FromFile($files[$idx].FullName)
    $g.DrawImage($img, $c * $tw, $r * $th, $tw, $th); $img.Dispose()
    $g.FillRectangle($bgB, $c * $tw + 6, $r * $th + 6, 628, 28)
    $g.DrawString($labels[$idx], $font, $fgB, ($c * $tw + 10), ($r * $th + 8))
  }
  $out = "${outDir}\\proxy_sheet_{0:00}.jpg" -f ($s + 1)
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $g.Dispose(); $bmp.Dispose()
}
`;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], {stdio: 'inherit'});
}

console.log(`[proxy] Done in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outDir}`);
