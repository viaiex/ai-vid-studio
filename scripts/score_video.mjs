/**
 * Automated Fireship Taste & Pacing Scorecard (v5).
 * Measures any rendered MP4 against empirical Fireship Code Report benchmarks
 * (jP9yjEDlc4k & JQ9DVTD6fGw) using 5 fps frame-difference analysis + episode.json metrics.
 *
 * Usage:
 *   node scripts/score_video.mjs <episode-slug> [path-to-mp4]
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , slug, mp4Arg] = process.argv;
if (!slug) {
  console.error('Usage: node scripts/score_video.mjs <episode-slug> [path-to-mp4]');
  process.exit(1);
}

const root = process.cwd();
const mp4Path = path.resolve(root, mp4Arg || `out/${slug}.mp4`);
const epPath = path.join(root, 'public', 'episodes', slug, 'episode.json');

if (!fs.existsSync(mp4Path)) {
  console.error(`ERROR: MP4 not found at ${mp4Path}`);
  process.exit(1);
}

function findFfmpeg(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findFfmpeg(full);
      if (hit) return hit;
    } else if (entry.name === 'ffmpeg.exe' || entry.name === 'ffmpeg') {
      return full;
    }
  }
  return null;
}

const ffBin = findFfmpeg(path.join(root, 'node_modules', '@remotion')) || 'ffmpeg';
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aivid-score-'));

let metrics = null;
try {
  execFileSync(
    ffBin,
    ['-hide_banner', '-y', '-i', mp4Path, '-r', '5', '-s', '64x36', '-q:v', '3', '-an', path.join(tmpDir, 't_%05d.jpg')],
    {stdio: 'ignore', timeout: 120000}
  );

  const ps = `
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.IO; using System.Linq; using System.Collections.Generic;
public static class ScorePx {
  public static string Run(string dir, double fps) {
    var files = Directory.GetFiles(dir, "*.jpg").OrderBy(f => f).ToArray();
    var fr = new List<double[]>();
    foreach (var f in files) { using (var bmp = new Bitmap(f)) { var g = new double[bmp.Width*bmp.Height]; int k=0;
      for (int y=0;y<bmp.Height;y++) for (int x=0;x<bmp.Width;x++){ var c=bmp.GetPixel(x,y); g[k++]=0.299*c.R+0.587*c.G+0.114*c.B; } fr.Add(g);} }
    int n=fr.Count, N=fr[0].Length, dark=0, stat=0; var cuts=new List<double>();
    for (int i=0;i<n;i++){ int bg=0; for(int p=0;p<N;p++) if(fr[i][p]<40) bg++; if(bg>0.6*N) dark++;
      if(i>0){ double d=0; for(int p=0;p<N;p++) d+=Math.Abs(fr[i][p]-fr[i-1][p]); d/=N; if(d>16) cuts.Add(i/fps); if(d<1.0) stat++; } }
    var m=new List<double>(); foreach(var t in cuts) if(m.Count==0||t-m[m.Count-1]>0.55) m.Add(t);
    var all=new List<double>{0}; all.AddRange(m); all.Add(n/fps);
    var g2=new List<double>(); for(int i=1;i<all.Count;i++) g2.Add(all[i]-all[i-1]); var s=g2.OrderBy(x=>x).ToList();
    return string.Format("{{\\"durSec\\":{0:F2},\\"cuts\\":{1},\\"avgShot\\":{2:F2},\\"medShot\\":{3:F2},\\"over4s\\":{4},\\"totalShots\\":{5},\\"maxShot\\":{6:F2},\\"cutsPerMin\\":{7:F2},\\"nearBlackPct\\":{8:F1},\\"staticPct\\":{9:F1} }}",
      n/fps, m.Count, g2.Average(), s[s.Count/2], g2.Count(x=>x>4), g2.Count, g2.Max(), m.Count/(n/fps/60), 100.0*dark/n, 100.0*stat/n);
  }
}
"@
[ScorePx]::Run("${tmpDir.replace(/\\/g, '\\\\')}", 5.0)
`;
  const jsonOut = execFileSync('powershell', ['-NoProfile', '-Command', ps], {encoding: 'utf8'}).trim();
  metrics = JSON.parse(jsonOut);
} finally {
  fs.rmSync(tmpDir, {recursive: true, force: true});
}

// Inspect episode.json creative mix
let words = 0;
let memeBeats = 0;
let videoClipBeats = 0;
let receiptBeats = 0;
let totalBeats = 0;

if (fs.existsSync(epPath)) {
  const ep = JSON.parse(fs.readFileSync(epPath, 'utf8'));
  const inspectVisual = (v) => {
    totalBeats++;
    if (['meme_template', 'reaction_cut', 'raw_versus'].includes(v.type)) memeBeats++;
    if (v.type === 'video_clip' || (v.type === 'full_bleed' && v.mediaType === 'video')) videoClipBeats++;
    if (['ui_zoom', 'web_evidence', 'headline_stack', 'annotated_chart'].includes(v.type)) receiptBeats++;
  };
  for (const s of ep.scenes) {
    words += s.narration.trim().split(/\s+/).filter(Boolean).length;
    if (s.beats && s.beats.length > 0) {
      if (!(s.beats[0].atFrac === 0 && !s.beats[0].atWord)) inspectVisual(s.visual);
      for (const b of s.beats) inspectVisual(b.visual);
    } else {
      inspectVisual(s.visual);
    }
  }
}

const wpm = words > 0 ? Math.round((words / metrics.durSec) * 60) : 0;
const over4Pct = Math.round((metrics.over4s / Math.max(1, metrics.totalShots)) * 100);

const checks = [
  ['Visual changes / min', `${metrics.cutsPerMin}/min`, '>= 18/min (Fireship: 21-25)', metrics.cutsPerMin >= 18],
  ['Median shot length', `${metrics.medShot}s`, '<= 3.0s (Fireship: 2.0s)', metrics.medShot <= 3.0],
  ['Shots > 4s', `${over4Pct}% (${metrics.over4s}/${metrics.totalShots})`, '<= 30% (Fireship: 15-17%)', over4Pct <= 30],
  ['Narration pace (WPM)', `${wpm} wpm`, '170-205 wpm (Fireship: ~190)', wpm >= 170 && wpm <= 210],
  ['Memes & reaction beats', `${memeBeats}`, '>= 6 per full ep', memeBeats >= 6],
  ['Real footage clips', `${videoClipBeats}`, '>= 3 per full ep', videoClipBeats >= 3],
  ['Tight receipts / charts', `${receiptBeats}`, '>= 4 per full ep', receiptBeats >= 4],
  ['Near-black frames', `${metrics.nearBlackPct}%`, '<= 35%', metrics.nearBlackPct <= 35],
];

const passed = checks.filter((c) => c[3]).length;
console.log(`\n=== FIRESHIP TASTE SCORECARD: ${slug} (${metrics.durSec}s) ===`);
for (const [name, actual, target, ok] of checks) {
  console.log(`  [${ok ? 'PASS' : 'MISS'}] ${name.padEnd(24)} ${actual.padEnd(18)} target: ${target}`);
}
console.log(`Score: ${passed}/${checks.length} benchmarks hit.\n`);
