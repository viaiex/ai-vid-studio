# Fireship v5 Visual, Comedy & Beat Director Guide

Every rule below is derived from our empirical Fireship teardown ([fireship-style-bible.md](./fireship-style-bible.md)).

## 1. The v5 Primitive Arsenal (Fill the Frame, Make It Fun)

| `visual.type` | Purpose | Fireship Rule |
| --- | --- | --- |
| `meme_template` | Classic internet meme (`public/library/memes/<slug>.jpg`) with `topText`/`bottomText` or custom multi-panel `panels[]` (`darkText: true` on white boxes!) over color-matched blurred fill | **Core comedy engine!** Target **8–15+ per video**. Multi-panel templates marked `requirePanels: true` in `catalog.json` MUST use `panels[]` (validator enforces this!). Zero black sidebars or blank white boxes! |
| `video_clip` | Real trimmed 1.5–4s MP4 footage (`media/real/clips/*.mp4` from official demos OR founder podcast interviews via `clip_video.mjs`) with `playbackRate`, `zoom`, `objectPosition` (`default: "center 25%"`), `sourceTag`, `sourceTagPosition` (`default: "bottom-left"`) | **Breaks slideshow fatigue + adds real human authority!** Target **3–8 clips per video**. Keep speaker faces/foreheads 100% visible! |
| `ui_zoom` | Exact-aspect `contain` crop & zoom onto a clean, ad-free, cookie-free screenshot (`capture_screenshot.mjs --selector/--clip`) + neon `highlightRect` sweep (locked 1:1 to image pixels!) + offset cursor | **Use instead of shrunk full pages!** Readable in <1.5s with zero edge clipping. |
| `logo_slam` | Crisp brand SVGs (`public/library/logos/*.svg` or live startup DOM logos extracted by `capture_screenshot.mjs --logo-out`) in `single`, `versus`, or `wall` mode over textured studio grid | Replaces boring text dividers when naming startups/companies/models! |
| `headline_stack` | 1–3 cascading press/news cards with animated highlighter sweeps | Instant journalistic credibility + fast visual motion. |
| `collage` | Edge-to-edge `split_2`, `trio_3`, or `grid_4` panels slamming in on beat | Fills 100% of 1920×1080 with sequential motion. |
| `reaction_cut` | Ultra-short `0.6–1.8s` full-frame meme image OR looping reaction MP4 (`public/library/reactions/*.mp4`) with zoom & shake | Best mid-sentence comedic cutaway (`atWord`)! Also works inside `pip_card` with `mediaType: "video"`. |
| `annotated_chart` | Verified benchmark bars with mandatory `source` & clean axis gutter | Pair with `hand_arrow` / `sketch_mark` (`roughjs`) + top-right `live_counter`. Never put center text over bars. |
| `flow_diagram` | Animated 2–4 node mechanism diagram with drawing arrows | Only when genuinely explaining *how* an architecture works. |
| `whiteboard` | Fireship-style hand-drawn chalkboard/whiteboard sketch powered by `roughjs` (2–4 sketchy boxes/circles + arrows + optional red `crossedOut` + bottom `formula`) | Great for explaining startup mechanics, cost math, or architecture without AI-art clutter! |
| `kinetic_slam` | Stacked high-contrast typography over textured glow grid (2–3s max) | Short emphasis beats (`$14K → $300`, `50 CUTS = CINEMA`). |
| `web_evidence` | Full neo-brutalist browser frame (use sparingly when whole page context matters; prefer `ui_zoom` for quotes/stats!) | Always verify screenshot with `read_file` first. |
| `full_bleed` | Real press photos/stills or max ≤3 bespoke comedic AI gags | Never repeat same image back-to-back. Never fake a real founder's face. |
| `crt_composite` | Terminal errors / live CLI logs inside burning CRT | Max 1x per episode. |
| `real_x_post` | ONLY real verified tweets with real numeric engagement metrics | Never fabricate fake tweets or non-numeric metrics. |

## 2. Word-Bound Beat Editing (`scene.beats[]`)
Instead of cutting once per sentence (`6.4s` shots), write **14–22 natural flowing narration chunks** and attach **2–5 word-synced beats per chunk**:
```json
{
  "id": "c01_hook",
  "narration": "AI video can render a breathtaking samurai in space, right up until shot two when he wears a pink puffer jacket and has six fingers.",
  "tone": "hook",
  "pauseAfterMs": 160,
  "visual": { "type": "video_clip", "src": "episodes/.../clip.mp4", "sourceTag": "OFFICIAL DEMO" },
  "beats": [
    { "atWord": "shot", "transition": "hard_cut", "sfx": "scratch", "visual": { "type": "full_bleed", "src": "..." } },
    { "atWord": "six", "transition": "zoom_punch", "sfx": "vine_boom", "visual": { "type": "meme_template", "template": "surprised_pikachu", "bottomText": "CONTINUITY: 0%" } }
  ]
}
```
- **Target beat rhythm:** median `1.8–2.5s` (**20–30 visual changes/min**). **Hard floor:** `>= 1.4s` per punch beat, `>= 2.2s` per dense visual (`quote_card`, `flow_diagram`, `whiteboard`, `annotated_chart`, `headline_stack`), **ceiling:** `<= 3.8s`. Exceeding 4 minutes is ALWAYS better than flashing unreadable visuals!
- **Typography & CJK:** `src/theme/fonts.ts` pairs Google Fonts with full CJK fallbacks and CI/Colab install `fonts-noto-cjk`. Use proper `→` arrows (auto-normalized). Set `QuoteCard.verified: true` ONLY on verified social posts, never historical quotes.
- **Receipt + Punchline two-step:** Cut to a tight `ui_zoom` or `headline_stack` on beat 1 (`1.8s`), then slam a `meme_template` or `reaction_cut` on beat 2 (`1.5s`) right on the punchline word!
- **Hand-Drawn `roughjs` Overlays:** Use `sketch_mark` (`circle` | `underline` | `box` | `cross`) and `hand_arrow` overlays to circle key pricing numbers, underline quotes, or cross out hype claims right on top of screenshots, charts, or memes.

## 3. Audio, CC0 Music & Real Meme Stings
- **CC0 Music tracks (`public/music/catalog.json`):**
  - `funk-bounce.mp3` *(CC0 FreePD)* — default high-energy witty Fireship groove!
  - `circuit-tech.mp3` *(CC0 FreePD)* — crisp modern product/architecture beat!
  - `chiptune-arcade.mp3` *(CC0 FreePD)* — playful developer/meme coding loop!
  - `dark-tension.mp3` *(CC0 FreePD)* — high-tension security breaches, scandals & exposés!
  - *(Legacy local tracks `lofi-groove.wav` and `dark-pulse.wav` remain supported.)*
- **Music drops:** Set `musicDrop: true` on 2–3 major twists/punchlines so the track cuts to silence right as the joke or reversal lands.
- **SFX restraint + comedy stings:**
  - `vine_boom`: Absurd reveal or comedic meme punchline (3–5x max per video)
  - `cash`: Valuation, funding, cost collapse, or revenue receipts
  - `error`: Blunder, bug, crash, or PR fail
  - `scratch`: Sudden record-stop reality check
  - `click` / `pop` / `whoosh` / `thud`: Crisp subtle edit punctuation
  - `none`: Leave ~45% of rapid `hard_cut` beats silent so Aiden's ~185 WPM flow drives the rhythm!
