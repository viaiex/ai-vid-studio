# Fireship v2 Visual & Voice Director Guide

Use this guide when converting `script.md` into `public/episodes/<slug>/episode.json`.

## 1. Visual Scene Primitives (Pick One Per Cut)

| `visual.type` | When to Use | Best Overlays to Pair |
| --- | --- | --- |
| `full_bleed` | Photos, reaction memes, real website screenshots, B-roll video clips (`motion: zoom_in / shake / pan_left`) | `impact_text`, `tape_banner`, `sticker` |
| `raw_versus` | Clean David-vs-Goliath or Old-vs-New matchup on flat `#111216` (e.g., Buff Doge vs. Small Doge) | None needed (let the two sides breathe!) |
| `annotated_chart` | Hard financial/growth receipts on authentic white/dark benchmark paper | `hand_arrow` (`delayFrac: 0.4`) + `impact_text` (`delayFrac: 0.55`) |
| `real_x_post` | Verbatim founder tweet, viral dev reaction, or distilled Startup Playbook rule | Optional `highlightPhrase` yellow marker sweep |
| `crt_composite` | Live terminal commands, product diffs, pricing math, or "systems on fire" gag inside the burning CRT monitor | `impact_text` at `bottom` (`delayFrac: 0.55`) |
| `punch_title` | Giant 1–3 word slam (`ONE-SHOTTED`, `ZERO MOAT`, `GAME OVER`) over `#111216` or bursting bubble hero image | Keep clean — zero clutter |

## 2. Black-Canvas Stage, PiP Layering & Natural Breathing Rules
- **Never let the screen sit empty or static:** Every scene renders over `LivingStageBackdrop` (drifting dark dot-matrix + subtle ambient pools). Alternate `full_bleed` (`framed: false`) with floating black-canvas stage frames (`framed: true`), charts, X posts, and versus layouts!
- **Physical stage transitions:** Vary `scene.transition` across `whip_left`, `whip_up`, `pop_in`, `zoom_punch`, and `hard_cut` so elements visibly shift and snap onto the dark canvas instead of teleporting.
- **Layer secondary kinetic elements:** Use `pip_card` (floating reaction/B-roll corner window — image or looping MP4 clip), `live_counter` (animated ticking stat pill), `kinetic_ticker` (scrolling bottom tape), `tape_banner`, `hand_arrow`, and `impact_text` so **2–3 visual elements** stay alive on every 4–6s scene!
- **Never use the same `visual.type` twice in a row.**
- **Natural voice breathing pauses (`pauseAfterMs`):** Always give listeners a micro-breath to absorb each sentence:
  - Normal scene transition: **`300–360ms`**
  - After a big punchline, plot twist, or stat slam: **`400–480ms`**
  - Fast back-to-back staccato combo: **`220–260ms`**
- **Cut every 12–28 words (~3–6 seconds).** For a 3:15 video (~600 words), target **24–36 scenes**.
- **Use `reportBadge: true`** only on 1 early hook scene and the final outro scene — never permanently.
- **SFX discipline:** Don't put `boom` on every scene!
  - `boom`: Major twists, punch titles, mic-drop reveals (3–5x per 3-min video).
  - `whoosh`: Clean visual transitions into charts or B-roll.
  - `pop` / `ding`: Timed overlays (`tape_banner`, `hand_arrow`, `impact_text`).
  - `scratch`: Sudden comedic contrasts (`raw_versus` memes).
  - `glitch`: Burning CRT / tech failure / hack moments.
  - `none`: Let fast voiceover carry straight cuts cleanly on ~30% of scenes.

## 3. Shared Meme Library (`public/shared/memes/`)
Always available without regenerating:
- `shared/memes/castle_moat.jpg` — Incumbent fortress / monopoly moat
- `shared/memes/burning_crt.jpg` — Burning 1990s CRT monitor (for `crt_composite`)
- `shared/memes/buff_doge.jpg` — Dominant winner cutout (for `raw_versus`)
- `shared/memes/small_doge.jpg` — Weak/outdated loser cutout (for `raw_versus`)
- `shared/memes/popping_bubble.jpg` — Bursting soap bubble on `#111216` (for `punch_title`)
- `shared/memes/laughing_founder.jpg` — Smug startup founder reaction
- `shared/memes/stressed_dev.jpg` — Stressed engineer in server room

## 4. Directing Aiden (`Qwen3-TTS`) Beat-by-Beat
Every scene supports `"tone"` (preset) and optional `"voiceDirection"` (custom freeform booth direction):
- `hook` — Brisk, energetic cold-open with sharp contrast and intrigue
- `punchy` — Default crisp, dynamic fast-paced tech YouTuber delivery
- `hype` — Incredulously excited emphasis on huge numbers & breakout growth
- `twist` — Lean-in suspenseful pivot on reversals (*"Except there was one problem..."*)
- `deadpan` — Straight-faced dry understatement (pair with absurd memes!)
- `sarcastic` — Amused insider smirk mocking corporate slowness or PR spin
- `takeaway` — Confident, authoritative mentor cadence for Beat 5 laws

**Rule of Vocal Contrast:** Never assign the exact same `tone` to more than 2 consecutive scenes! Shifting `hook → twist → deadpan → hype → sarcastic → takeaway` is what makes Aiden sound truly alive and human.
