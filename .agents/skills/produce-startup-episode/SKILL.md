---
name: produce-startup-episode
description: >-
  End-to-end showrunner, packager, researcher, comedy A/V scriptwriter,
  word-bound visual editor, and split-cloud producer for viral Fireship-style
  tech/startup YouTube videos. Activate whenever the user gives a topic, asks
  to write a script, package an episode, build a storyboard, or render a video.
---

# Produce Startup Episode (v5 Pro Fireship Workflow)

Follow this **8-stage pro editor workflow**. Every stage exists to maximize entertainment, visual punch, and compute efficiency.

## Stage 1 — Packaging & Source-Backed Research (`packaging.md` + `research.md`)
Read [research-protocol.md](./references/research-protocol.md) and [fireship-style-bible.md](./references/fireship-style-bible.md).
1. Choose a lowercase kebab-case `slug`.
2. Run targeted `search_web` queries for verified numbers, timelines, primary receipts (product sites, GitHub, pricing, press headlines), official YouTube trailers/demos, controversies, and the hidden catch.
3. Write `public/episodes/<slug>/research.md` with source URLs + exact URLs for screenshots, logos, and official video clips.
4. Write `public/episodes/<slug>/packaging.md` containing:
   - **Angle / Why Now** (the hook conflict)
   - **3 Viral Title Options** (curiosity-gap Fireship style, never dry encyclopedia titles)
   - **Thumbnail Concept** (≤3 words, unmistakable visual contrast)

## Stage 2 — Two-Column A/V Comedy Script (`script.md`) + **USER APPROVAL GATE**
Read [scriptwriting-bible.md](./references/scriptwriting-bible.md).
1. Draft narration at **~185 WPM** (~480–650 words for 2:45–3:45), grouped into **14–22 natural multi-sentence voice chunks** (2–4 flowing sentences per chunk so Qwen3-TTS keeps natural prosody instead of resetting every line!).
2. Write `public/episodes/<slug>/script.md` as a **Two-Column A/V Script**:
   - **Left column:** Spoken narration (`[tone]`, phonetic TTS hygiene — `"D Q N"` not `"D-Q-N"`, natural contractions).
   - **Right column:** **2–5 rapid word-bound visual beats per chunk** (`@word` → exact visual primitive, meme slug from `public/library/memes/catalog.json`, clip, tight `ui_zoom` receipt, or contrast gag text that adds a *second joke* instead of parroting narration!).
3. **STOP AND GET USER APPROVAL:** Present `packaging.md` + `script.md` to the user. Do NOT spend GPU/render compute until the user signs off on the script and humor!

## Stage 3 — Voice-First GPU TTS (`scripts/colab_tts.py`) — *~3–4 min, ~0.15 units*
Generate and lock the voiceover **BEFORE** finalizing beat timing!
1. Create a lightweight starter `episode.json` with the approved narration chunks (`scenes[]` + `voice.speed: 1.13`, `music.track: "lofi-groove.wav"` or `"dark-pulse.wav"`), commit & push.
2. Run ONLY the GPU voice job and **immediately shut down the GPU**:
   ```powershell
   colab new --gpu T4 --high-mem -s ai-vid-tts
   colab exec -s ai-vid-tts --timeout 600 --env EPISODE_SLUG=<slug> -f scripts/colab_tts.py
   colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/voiceover.mp3 public/episodes/<slug>/voiceover.mp3
   colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/timing.json public/episodes/<slug>/timing.json
   colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/words.json public/episodes/<slug>/words.json
   colab download -s ai-vid-tts /content/ai-vid-studio/public/episodes/<slug>/tts_qa_report.json public/episodes/<slug>/tts_qa_report.json
   colab stop -s ai-vid-tts
   ```
3. Listen to `public/episodes/<slug>/voiceover.mp3` via `read_file` and inspect `tts_qa_report.json` to confirm crisp pronunciation & energetic ~175–190 WPM cadence right away.
   - Every scene supports an optional `ttsText` phonetic override (e.g. `"YAH-koob pah-HOT-skee"`) while keeping clean `narration` for QA/display. `generate_voice_and_captions.py` v5.1 automatically tightens internal pauses `>0.30s` down to `~0.20s` and normalizes EVERY scene into `~173–190 WPM` (two-sided tempo cap `[0.89, 1.16]`) so adjacent scenes never jump speed.
   - Set the final scene's `pauseAfterMs: 1400–1600` so the video ends with a clean musical ring-out instead of clipping after the last syllable.

## Stage 4 — Media, Footage, Startup Logos, Founder Faces & Memes
Collect real visual fuel — NEVER build a slideshow out of AI art!
1. **Live Screenshots + Real Startup Logos (`assets-manifest.json`):** Running `capture_screenshot.mjs "<url>" "<out.png>"` automatically saves the target startup's real `<svg>`/PNG logo alongside the screenshot (`<out>_logo.<ext>`, opt-out with `--no-logo`), and `--founder-out` extracts JSON-LD/DOM founder portraits from `/about` or `/team` pages. In `assets-manifest.json`, set `"logoName": "<company>_logo"` / `"founderName": "<founder>_portrait"` (or `"logos": [...]`) so `npm run collect:assets -- <slug>` pulls them alongside full screenshots. You can also fetch any startup logo anytime with:
   ```powershell
   node scripts/capture_screenshot.mjs "https://example.com" --logo-only --logo-out="public/episodes/<slug>/media/real/<company>_logo"
   node scripts/fetch_logo.mjs github openai <company>=https://example.com
   ```
2. **Real Video Clips & Founder Faces / Interviews (Mandatory 3–6 clips + real founder visual):** Search and trim 1.5–4s muted HD segments + crisp portrait frames (`frame:<name>:<sec>[:crop]`) from official demos AND real founder YouTube interviews/podcasts (or verified Wikimedia/press portraits):
   ```powershell
   node scripts/clip_video.mjs --search "<Founder Name> podcast interview"
   node scripts/clip_video.mjs <slug> "<youtube-url>" <clip_name>:<start>:<dur> frame:<founder>_portrait:<sec>[:left|right]
   ```
   You can also put YouTube URLs + clip/frame specs in `assets-manifest.json` under `videoSources[]` so `npm run collect:assets -- <slug>` pulls everything in one pass. Visually verify every saved asset in `media/real/` via `read_file`!
3. **Logos:** Saved automatically in `media/real/` or `public/library/logos/` (reusable library grows with every episode!).
4. **Memes & Moving Reactions (Static + Animated MP4s):**
   - Pick static templates from `public/library/memes/catalog.json` (`drake`, `two_buttons`, `distracted_boyfriend`, `this_is_fine`, `disaster_girl`, `always_has_been`, `grus_plan`, `panik_kalm`, `clown_makeup`, `trade_offer`, `anakin_padme`, `monkey_puppet`, `surprised_pikachu`, `hide_the_pain_harold`, `laughing_leo`, etc.).
   - Pick looping muted MP4 reaction clips from `public/library/reactions/catalog.json` (`no_god_please_no`, `walter_white_falling`, `spiderman_pointing`, `homer_bush`, `leo_laugh`) and expand anytime with:
     ```powershell
     node scripts/fetch_reaction.mjs --search "<reaction meme>"
     node scripts/fetch_reaction.mjs <slug> "<url>" [startSec] [durSec] --tags=shock,panic
     ```
5. **Custom AI Visuals (Optional, MAX ≤3):** Generate ONLY when an absurd bespoke gag is itself the punchline. Never AI-fake a real founder's face.

## Stage 5 — Word-Bound Beat Storyboard (`episode.json`)
Read [visual-director-guide.md](./references/visual-director-guide.md).
1. Wire **60–100+ rapid visual beats** using `scene.beats[]` with `atWord` bound to exact spoken words in `words.json`!
2. Alternate: **Tight `ui_zoom` receipt → `meme_template` / `reaction_cut` punchline → `video_clip` real footage → `logo_slam` / `headline_stack` / `collage` → `annotated_chart` / `flow_diagram`**.
3. Run strict preflight validation:
   ```powershell
   npm run typecheck
   npm run validate -- <slug>
   ```

## Stage 6 — Fast Local Proxy Contact-Sheet Review (`npm run proxy`)
Bundle once and visually inspect every beat locally in ~1–2 minutes BEFORE final render:
```powershell
npm run proxy -- <slug>
```
Open `out/proxy/<slug>/proxy_sheet_*.jpg` via `read_file`. Fix any unreadable crop, empty frame, or bad alignment immediately (zero GPU cost!).

## Stage 7 — Zero-GPU Parallel CPU Render (GitHub Actions Matrix)
1. Commit `public/episodes/<slug>/` (including compact `voiceover.mp3`, `timing.json`, `words.json`, `media/`) and `git push origin main`.
2. Trigger the **free 4-way parallel CPU render** (`0.00` Colab units, ~2.5–3.5 min!):
   ```powershell
   gh workflow run render-episode.yml -f slug=<slug> -f chunks=4
   ```
   *(Fallback if repo is private: run `scripts/colab_render.py` on a cheap CPU-only Colab session `colab new -s ai-vid-cpu` and `colab stop` after downloading.)*
3. Download the merged 1080p MP4 artifact to `out/<slug>.mp4` via `gh run download`.

## Stage 8 — Automated Fireship Taste Scorecard & Audio/Visual Audit
Before presenting the video as done:
1. Run the automated empirical scorecard:
   ```powershell
   npm run score -- <slug> out/<slug>.mp4
   ```
2. Extract contact sheets + audio and inspect both via `read_file`. Report the exact scorecard numbers honestly alongside the embedded `out/<slug>.mp4`.
