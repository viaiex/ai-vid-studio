/**
 * One-time / repeatable reusable Meme Template Library builder.
 * Fetches top recognizable blank meme templates from Imgflip's public free API
 * (zero API key required), downloads clean JPEGs into `public/library/memes/`,
 * and writes a situation-tagged `public/library/memes/catalog.json` so any
 * episode can summon classic internet memes instantly with `meme_template`.
 *
 * Usage: node scripts/build_meme_library.mjs
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const memeDir = path.join(root, 'public', 'library', 'memes');
fs.mkdirSync(memeDir, {recursive: true});

// Curated subset of iconic, high-recognition tech/business meme templates with
// default text box layouts (xPct, yPct, wPct) and comedic intent tags.
const CURATED = [
  {
    slug: 'drake',
    match: /drake hotline bling/i,
    tags: ['contrast', 'rejection', 'upgrade', 'choice'],
    layout: 'drake',
    slots: [
      {xPct: 52, yPct: 8, wPct: 45, hPct: 40, label: 'reject'},
      {xPct: 52, yPct: 55, wPct: 45, hPct: 40, label: 'approve'},
    ],
  },
  {
    slug: 'two_buttons',
    match: /two buttons/i,
    tags: ['dilemma', 'sweat', 'choice', 'trap'],
    layout: 'top_bottom',
    slots: [
      {xPct: 12, yPct: 12, wPct: 36, hPct: 24, label: 'left_btn'},
      {xPct: 52, yPct: 6, wPct: 38, hPct: 24, label: 'right_btn'},
    ],
  },
  {
    slug: 'distracted_boyfriend',
    match: /distracted boyfriend/i,
    tags: ['pivot', 'hype', 'betrayal', 'shiny_new'],
    layout: 'labels',
    slots: [
      {xPct: 18, yPct: 66, wPct: 30, hPct: 18, label: 'new_thing'},
      {xPct: 48, yPct: 54, wPct: 26, hPct: 18, label: 'buyer'},
      {xPct: 72, yPct: 60, wPct: 26, hPct: 18, label: 'old_thing'},
    ],
  },
  {
    slug: 'buff_doge_cheems',
    match: /buff doge vs/i,
    tags: ['versus', 'flex', 'weak', 'contrast'],
    layout: 'split',
    slots: [
      {xPct: 6, yPct: 6, wPct: 42, hPct: 22, label: 'strong'},
      {xPct: 54, yPct: 6, wPct: 42, hPct: 22, label: 'weak'},
    ],
  },
  {
    slug: 'expanding_brain',
    match: /expanding brain/i,
    tags: ['escalation', 'galaxy_brain', 'absurd', 'irony'],
    layout: 'stack',
    slots: [
      {xPct: 4, yPct: 4, wPct: 45, hPct: 22, label: 'lvl1'},
      {xPct: 4, yPct: 29, wPct: 45, hPct: 22, label: 'lvl2'},
      {xPct: 4, yPct: 54, wPct: 45, hPct: 22, label: 'lvl3'},
      {xPct: 4, yPct: 77, wPct: 45, hPct: 20, label: 'lvl4'},
    ],
  },
  {
    slug: 'change_my_mind',
    match: /change my mind/i,
    tags: ['hot_take', 'opinion', 'debate'],
    layout: 'single',
    slots: [{xPct: 34, yPct: 56, wPct: 52, hPct: 24, label: 'sign'}],
  },
  {
    slug: 'disaster_girl',
    match: /disaster girl/i,
    tags: ['chaos', 'burn', 'smug', 'disruption'],
    layout: 'top_bottom',
  },
  {
    slug: 'always_has_been',
    match: /always has been/i,
    tags: ['twist', 'reveal', 'truth', 'betrayal'],
    layout: 'top_bottom',
  },
  {
    slug: 'grus_plan',
    match: /gru.*plan/i,
    tags: ['backfire', 'plan', 'fail', 'irony'],
    layout: 'quad',
  },
  {
    slug: 'panik_kalm',
    match: /panik kalm/i,
    tags: ['panic', 'relief', 'twist', 'rollercoaster'],
    layout: 'stack',
  },
  {
    slug: 'woman_yelling_cat',
    match: /woman yelling at a cat/i,
    tags: ['backlash', 'argument', 'drama', 'critics'],
    layout: 'split',
  },
  {
    slug: 'uno_draw_25',
    match: /uno draw 25/i,
    tags: ['refusal', 'stubborn', 'corporate', 'legacy'],
    layout: 'split',
  },
  {
    slug: 'bernie_asking',
    match: /bernie.*asking/i,
    tags: ['funding', 'money', 'vc', 'begging'],
    layout: 'top_bottom',
  },
  {
    slug: 'sad_pablo',
    match: /sad pablo/i,
    tags: ['waiting', 'bored', 'slow', 'loneliness'],
    layout: 'top_bottom',
  },
  {
    slug: 'hide_the_pain_harold',
    match: /hide the pain harold/i,
    tags: ['pain', 'burnout', 'fake_smile', 'dev_pain'],
    layout: 'top_bottom',
  },
  {
    slug: 'leonardo_cheers',
    match: /leonardo dicaprio cheers/i,
    tags: ['win', 'smug', 'rich', 'celebrate'],
    layout: 'top_bottom',
  },
  {
    slug: 'laughing_leo',
    match: /laughing leo/i,
    tags: ['mockery', 'sarcasm', 'lol', 'rich'],
    layout: 'top_bottom',
  },
  {
    slug: 'mocking_spongebob',
    match: /mocking spongebob/i,
    tags: ['sarcasm', 'pr_spin', 'buzzwords'],
    layout: 'top_bottom',
  },
  {
    slug: 'left_exit_12',
    match: /left exit 12/i,
    tags: ['pivot', 'swerve', 'impulse', 'hype'],
    layout: 'top_bottom',
  },
  {
    slug: 'clown_makeup',
    match: /clown applying makeup/i,
    tags: ['delusion', 'escalation', 'copium', 'fail'],
    layout: 'stack',
  },
  {
    slug: 'running_away_balloon',
    match: /running away balloon/i,
    tags: ['distraction', 'block', 'reality_check'],
    layout: 'top_bottom',
  },
  {
    slug: 'batman_slapping',
    match: /batman slapping robin/i,
    tags: ['interrupt', 'reality_check', 'roast'],
    layout: 'split',
  },
  {
    slug: 'waiting_skeleton',
    match: /waiting skeleton/i,
    tags: ['slow', 'waiting', 'enterprise', 'legacy'],
    layout: 'top_bottom',
  },
  {
    slug: 'trade_offer',
    match: /trade offer/i,
    tags: ['deal', 'pricing', 'catch', 'business'],
    layout: 'split',
  },
  {
    slug: 'anakin_padme',
    match: /anakin padme/i,
    tags: ['twist', 'naive', 'red_flag', 'irony'],
    layout: 'quad',
  },
  {
    slug: 'theyre_the_same_picture',
    match: /same picture/i,
    tags: ['wrapper', 'copycat', 'comparison'],
    layout: 'top_bottom',
  },
  {
    slug: 'epic_handshake',
    match: /epic handshake/i,
    tags: ['alliance', 'partnership', 'common_ground'],
    layout: 'top_bottom',
  },
  {
    slug: 'monkey_puppet',
    match: /monkey puppet/i,
    tags: ['awkward', 'guilty', 'side_eye', 'catch'],
    layout: 'top_bottom',
  },
  {
    slug: 'surprised_pikachu',
    match: /surprised pikachu/i,
    tags: ['obvious', 'shock', 'irony', 'backfire'],
    layout: 'top_bottom',
  },
  {
    slug: 'x_everywhere',
    match: /x, x everywhere/i,
    tags: ['trend', 'ai_slop', 'hype', 'ubiquitous'],
    layout: 'top_bottom',
  },
  {
    slug: 'this_is_fine',
    match: /this is fine/i,
    tags: ['fire', 'denial', 'burnout', 'chaos'],
    layout: 'top_bottom',
  },
  {
    slug: 'stonks',
    match: /stonks/i,
    tags: ['money', 'growth', 'valuation', 'ipo'],
    layout: 'top_bottom',
  },
  {
    slug: 'roll_safe',
    match: /roll safe/i,
    tags: ['clever_hack', 'irony', 'loophole'],
    layout: 'top_bottom',
  },
  {
    slug: 'one_does_not_simply',
    match: /one does not simply/i,
    tags: ['hard', 'fortress', 'impossible'],
    layout: 'top_bottom',
  },
  {
    slug: 'gigachad',
    match: /gigachad/i,
    tags: ['flex', 'dominance', 'chad', 'win'],
    layout: 'top_bottom',
  },
];

const WHITE_HEADER_TRIM_SLUGS = new Set(['surprised_pikachu', 'monkey_puppet']);

function trimWhiteHeaderIfNeeded(filePath, slug) {
  if (!WHITE_HEADER_TRIM_SLUGS.has(slug) || process.platform !== 'win32') return;
  try {
    const ps = `
Add-Type -AssemblyName System.Drawing
$f = '${filePath.replace(/'/g, "''")}'
$bmp = [System.Drawing.Bitmap]::FromFile($f)
$top = 0
for ($y = 0; $y -lt [Math]::Floor($bmp.Height * 0.55); $y++) {
  $nonWhite = 0; $samples = 0
  for ($x = 0; $x -lt $bmp.Width; $x += 8) {
    $c = $bmp.GetPixel($x, $y); $samples++
    if ($c.R -lt 245 -or $c.G -lt 245 -or $c.B -lt 245) { $nonWhite++ }
  }
  if (($nonWhite / [double]$samples) -gt 0.08) { $top = $y; break }
}
if ($top -gt 40) {
  $rect = New-Object System.Drawing.Rectangle(0, $top, $bmp.Width, ($bmp.Height - $top))
  $dst = $bmp.Clone($rect, $bmp.PixelFormat)
  $bmp.Dispose()
  $tmp = "$f.tmp"
  $fmt = if ($f.EndsWith('.png')) { [System.Drawing.Imaging.ImageFormat]::Png } else { [System.Drawing.Imaging.ImageFormat]::Jpeg }
  $dst.Save($tmp, $fmt); $dst.Dispose()
  Move-Item -Force $tmp $f
} else {
  $bmp.Dispose()
}`;
    execFileSync('powershell', ['-NoProfile', '-Command', ps], {stdio: 'ignore'});
  } catch {
    // non-fatal
  }
}

const res = await fetch('https://api.imgflip.com/get_memes', {
  headers: {'user-agent': 'ai-vid-studio/5.0'},
});
if (!res.ok) throw new Error(`Imgflip API failed: ${res.status}`);
const data = await res.json();
const apiMemes = data.data?.memes ?? [];

const catalog = [];
const usedSlugs = new Set();

for (const spec of CURATED) {
  const hit = apiMemes.find((m) => spec.match.test(m.name));
  if (!hit) continue;
  const ext = path.extname(new URL(hit.url).pathname) || '.jpg';
  const fileName = `${spec.slug}${ext}`;
  const outPath = path.join(memeDir, fileName);
  try {
    const imgRes = await fetch(hit.url);
    if (!imgRes.ok) continue;
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.length < 4000) continue;
    fs.writeFileSync(outPath, buf);
    trimWhiteHeaderIfNeeded(outPath, spec.slug);
    usedSlugs.add(spec.slug);
    catalog.push({
      slug: spec.slug,
      name: hit.name,
      file: `library/memes/${fileName}`,
      width: hit.width,
      height: hit.height,
      tags: spec.tags,
      layout: spec.layout,
      slots: spec.slots ?? null,
    });
    console.log(`  [+] ${spec.slug.padEnd(24)} (${hit.width}x${hit.height}) <- ${hit.name}`);
  } catch (err) {
    console.warn(`  [!] Failed ${spec.slug}: ${err.message}`);
  }
}

// Also grab up to 15 additional top-ranked Imgflip memes for broad coverage
for (const m of apiMemes.slice(0, 45)) {
  if (catalog.length >= 45) break;
  const slug = m.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28);
  if (usedSlugs.has(slug) || catalog.some((c) => c.name === m.name)) continue;
  const ext = path.extname(new URL(m.url).pathname) || '.jpg';
  const fileName = `${slug}${ext}`;
  const outPath = path.join(memeDir, fileName);
  try {
    const imgRes = await fetch(m.url);
    if (!imgRes.ok) continue;
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.length < 4000) continue;
    fs.writeFileSync(outPath, buf);
    usedSlugs.add(slug);
    catalog.push({
      slug,
      name: m.name,
      file: `library/memes/${fileName}`,
      width: m.width,
      height: m.height,
      tags: ['general', 'reaction'],
      layout: 'top_bottom',
      slots: null,
    });
  } catch {
    // skip
  }
}

fs.writeFileSync(
  path.join(memeDir, 'catalog.json'),
  JSON.stringify({count: catalog.length, memes: catalog}, null, 2)
);
console.log(`\nBuilt meme library: ${catalog.length} templates -> public/library/memes/catalog.json`);
