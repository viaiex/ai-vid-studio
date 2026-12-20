# Fireship v4 Visual & Voice Director Guide

Use this guide when converting `script.md` into `public/episodes/<slug>/episode.json`.

## 1. The 9 v4 Visual Primitives (Pick One Per Cut)

| `visual.type` | When to Use | Rules & Best Pairings |
| --- | --- | --- |
| `web_evidence` | **Real captured screenshots** (product website, GitHub repo, Hugging Face card, pricing page, real press article) inside a sharp browser window | Use **3–6x per full episode**! Add `highlightBox` or `callout` + `click`/`whoosh` SFX. Supports `scroll_down`, `zoom_focus`, `pan_right`. |
| `flow_diagram` | Explaining **how a tech/workflow actually works** (2–4 sequential animated nodes + drawing arrows) | Use whenever explaining architecture, interpolation, pipelines, or business loops. Optional real/custom `image` inside nodes! |
| `kinetic_slam` | Rapid 2–4 line stacked typography punch (`2–4s` beats) with one highlighted solid neo-brutalist accent block | Replaces long static text cards. Pairs great with `musicDrop: true` or `boom`/`thud`. |
| `full_bleed` | High-impact custom editorial illustrations, real press photos/stills, B-roll video clips (`framed: true/false`, `motion: zoom_in / shake / pan_left`) | Layer with `tape_banner`, `live_counter`, `pip_card`, or `impact_text`. Never repeat same image back-to-back! |
| `annotated_chart` | Hard verified benchmarks/financial receipts on sharp paper | **MUST include `source`**. NEVER place `impact_text` at `position: "center"` (blocks bars!). Pair with `live_counter` (`top-right`) + `hand_arrow`. |
| `raw_versus` | Clean David-vs-Goliath or Old-vs-New matchup (e.g., Buff Doge vs. Small Doge) | Keep clean — let the two sides and `VS` stamp breathe. |
| `crt_composite` | Live CLI commands, error logs, or "systems on fire" gag inside the burning CRT monitor | Use at most **1–2x** per video. Pair with bottom `impact_text`. |
| `real_x_post` | **ONLY real verified tweets/posts with real numeric metrics** (`replies`/`reposts`/`likes` start with digits!) | NEVER fake tweets with labels like `"Dev Ready"` or `"26 Cuts"`. Use `kinetic_slam` or `web_evidence` instead! |
| `punch_title` | Ultra-short **1–3 word lightning slam** (`<= 16 words` narration max, ~2–3.5s!) | Never hold a plain black `punch_title` for 6–8 seconds! |

## 2. Cutting Speed, Stage Continuity & Safe-Zone Rules
- **Fast cuts (`34–46 scenes` for 3.5–4 min):** Target **10–18 words per scene (~3.5–5.5s)**, average strictly `<= 22` words/scene.
- **Zero black-flash cuts:** `EpisodeVideo` automatically overlaps consecutive raw scenes by 5 frames (`StageTransition`), so outgoing frames slide off while incoming frames whip/pop in smoothly. Vary `transition` (`whip_left`, `whip_up`, `pop_in`, `zoom_punch`).
- **Zero lazy asset recycling:** Never use the same primary image in adjacent scenes, and cap any episode image to `<= 2` primary appearances.
- **YouTube Safe Zones:** Overlays automatically respect top/bottom margins (`72px+`), and `annotated_chart` titles are left-aligned at 74% width so `top-right` `live_counter` blocks never overlap the title.
- **Never fake a real person's face:** Use a verified real photo in `media/real/` or show their official webpage/bio via `web_evidence`.

## 3. Studio Audio, Dynamic Music Drops & Foley Discipline
- **Dynamic Music Drops (`musicDrop: true`):** Set `musicDrop: true` on 1–2 major reversal/mic-drop beats (e.g., the Beat 3 controversy reveal or the Beat 6 final law) so the 32s evolving `dark-pulse.wav` track cuts cleanly to near-silence and lets Aiden's voice land with weight. `tone: "twist"` also automatically ducks music briefly on entry.
- **Clean Studio Foley SFX (Never Spam Bells!):**
  - `whoosh`: Clean air swipe into `web_evidence`, `flow_diagram`, or framed shots.
  - `click`: Crisp UI key/mouse tick for `web_evidence`, `live_counter`, or `pip_card` pop-ins.
  - `pop`: Tight muted woody thock for `tape_banner` / `hand_arrow`.
  - `thud` / `boom`: Deep low-end impact for hooks, reversals, and `kinetic_slam` hits (3–5x per episode max).
  - `riser`: Short tension swell into a twist or big reveal.
  - `scratch`: Modern tape-stop drop for comedic contrasts (`raw_versus`).
  - `glitch`: Short data-burst for errors / `crt_composite`.
  - `ding` / `chime`: Warm muted marimba/Rhodes pluck — use sparingly (max 3–4x per video).
  - `none`: Let fast voiceover carry straight cuts cleanly on ~35–40% of scenes!

## 4. Directing Aiden (`Qwen3-TTS`) + Whisper QA Gate
Keep Aiden sounding like **one sharp narrator in one booth session**:
- Shift tones smoothly (`hook` → `punchy` → `deadpan` → `hype` → `twist` → `sarcastic` → `takeaway`) without repeating the exact same tone 3+ scenes in a row.
- **Pause Rhythm (`pauseAfterMs`):**
  - Fast back-to-back staccato combo: `200–250ms`
  - Standard sentence breath: `280–340ms`
  - After a big twist, stat slam, or punchline: `380–440ms`
- **TTS Phonetic Rules:** Write acronyms space-separated (`"D Q N"`, `"A P I"`), spell ambiguous proper nouns cleanly, and rely on `generate_voice_and_captions.py`'s automated `faster-whisper` QA gate to auto-reroll any garbled or sluggish take!

## 5. Shared Meme Library (`public/shared/memes/`)
Always available without regenerating:
- `shared/memes/castle_moat.jpg` — Incumbent fortress / monopoly moat
- `shared/memes/burning_crt.jpg` — Burning 1990s CRT monitor (`crt_composite`)
- `shared/memes/buff_doge.jpg` — Dominant winner cutout (`raw_versus`)
- `shared/memes/small_doge.jpg` — Weak/outdated loser cutout (`raw_versus`)
- `shared/memes/popping_bubble.jpg` — Bursting soap bubble (`punch_title`)
- `shared/memes/stressed_dev.jpg` — Stressed engineer in server room
*(Never use `laughing_founder.jpg` to represent a real named founder!)*
