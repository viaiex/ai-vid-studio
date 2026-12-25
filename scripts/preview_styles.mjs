import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const root = process.cwd();
const outDir = path.join(root, 'out', 'proxy', 'style-lab');
const stillsDir = path.join(outDir, 'frames');
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(stillsDir, {recursive: true});

const comps = [
  'Style1PaperNoir',
  'Style2MascotPixel',
  'Style3CyberDossier',
  'Style4BrutalistPop',
  'Style5SakuraCyber',
];
const sampleFrames = [
  {lbl: 'hook', frame: 95},    // 3.2s
  {lbl: 'wed', frame: 345},    // 11.5s
  {lbl: 'news', frame: 415},   // 13.8s
  {lbl: 'eim1', frame: 880},   // 29.3s
];

console.log('[style-proxy] Bundling once for 20 previews (5 styles × 4 beats)...');
const serveUrl = await bundle({
  entryPoint: path.join(root, 'src', 'index.ts'),
  publicDir: path.join(root, 'public'),
});

const browser = await openBrowser('chrome');
const all = [];
try {
  for (const id of comps) {
    const comp = await selectComposition({serveUrl, id, puppeteerInstance: browser});
    for (const s of sampleFrames) {
      const name = `${id}_${s.lbl}.jpg`;
      await renderStill({
        composition: comp,
        serveUrl,
        output: path.join(stillsDir, name),
        frame: s.frame,
        scale: 0.33334,
        imageFormat: 'jpeg',
        jpegQuality: 85,
        puppeteerInstance: browser,
      });
      all.push({name, label: `${id} · ${s.lbl}`});
      process.stdout.write('.');
    }
  }
  console.log('');
} finally {
  await browser.close({silent: true});
}

// Stitch one 4-column × 5-row overview sheet!
const ps = `
Add-Type -AssemblyName System.Drawing
$cols = 4; $rows = 5; $tw = 480; $th = 270; $hdr = 22
$bmp = New-Object System.Drawing.Bitmap(($cols * $tw), ($rows * ($th + $hdr)))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Black)
$font = New-Object System.Drawing.Font("Consolas", 11, [System.Drawing.FontStyle]::Bold)
$bgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 18, 26))
$fgB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Yellow)
$items = @(${all.map((a) => `'${a.name}|${a.label}'`).join(',')})
for ($i = 0; $i -lt $items.Count; $i++) {
  $parts = $items[$i].Split('|')
  $r = [Math]::Floor($i / $cols); $c = $i % $cols
  $y0 = $r * ($th + $hdr)
  $g.FillRectangle($bgB, $c * $tw, $y0, $tw, $hdr)
  $g.DrawString($parts[1], $font, $fgB, ($c * $tw + 6), ($y0 + 3))
  $img = [System.Drawing.Image]::FromFile("${stillsDir.replace(/\\/g, '\\\\')}\\" + $parts[0])
  $g.DrawImage($img, $c * $tw, ($y0 + $hdr), $tw, $th); $img.Dispose()
}
$bmp.Save("${path.join(outDir, 'all_5_styles.jpg').replace(/\\/g, '\\\\')}", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
`;
execFileSync('powershell', ['-NoProfile', '-Command', ps], {stdio: 'inherit'});
console.log(`[style-proxy] Saved ${path.join(outDir, 'all_5_styles.jpg')}`);
