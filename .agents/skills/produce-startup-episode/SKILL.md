---
name: produce-startup-episode
description: >-
  End-to-end showrunner, researcher, scriptwriter, visual director, credible
  asset collector, and cloud producer for 3–4 minute Fireship-style startup/tech
  YouTube videos. Activate whenever the user gives a startup/business/tech
  topic, asks to write a video script, research an episode, build an episode
  storyboard, or render a new video.
---

# Produce Startup Episode (v4 Pipeline)

Follow this strict **7-stage workflow** whenever the user gives a topic (or Notion idea) to turn into a video. **Never skip Stage 1 (Research), Stage 3 (Real Asset Collection), or Stage 7 (Post-Render Self-Audit).**

## Stage 1 — Source-Backed Research (`research.md`)
Read [research-protocol.md](./references/research-protocol.md).
1. Choose a lowercase kebab-case `slug` (e.g., `linear-vs-jira`).
2. Run targeted `search_web` queries for primary sources (official product sites, pricing/docs, funding/ARR milestones, competitor numbers, real founder tweets/quotes, controversies, and the hidden catch/twist).
3. Write `public/episodes/<slug>/research.md` containing:
   - The core paradox / hook angle + skeptical insider critique
   - Verified numbers & chart series **with exact source URLs**
   - Exact founder/exec/critic quotes & dates
   - The mid-video twist / catch
   - **Verified Real Visual URLs:** official product pages, GitHub repos, Hugging Face cards, press articles (`og:image` targets), and real founder/product press photos.

## Stage 2 — Fast-Cut Scriptwriting & Audit (`script.md`)
Read [scriptwriting-bible.md](./references/scriptwriting-bible.md).
1. Draft a **520–640 word** (~3:20–4:00) script structured across the **6-Beat Tension Curve** (Hook → Fortress → Mechanism → Mid-Video Twist → Scoreboard → Mic-Drop Exit).
2. Break the script into **34–46 rapid micro-scenes (10–20 words each, avg <=17 words/cut)** so visuals snap every **3.5–5.5 seconds** (never 8-second static slides!).
3. Assign each scene a cohesive voice `tone` (`hook`, `punchy`, `deadpan`, `sarcastic`, `hype`, `twist`, `takeaway`) and mark 1–2 big reversal beats with `musicDrop: true` for dramatic audio tension.
4. **TTS Phonetic Check:** Replace hyphenated acronyms (`D-Q-N` → `D Q N`), check tricky proper nouns so Qwen3-TTS pronounces them cleanly, and kill all AI clichés.
5. Save to `public/episodes/<slug>/script.md`. *(If the user asked for script review first, pause here.)*

## Stage 3 — Automated Credible Asset Collection (`assets-manifest.json` → `media/real/`)
**Every full episode MUST ground its story in real visual receipts — never 100% AI illustrations.**
1. Write `public/episodes/<slug>/assets-manifest.json` specifying:
   - `screenshots`: 4–6 live webpage captures (official homepage/product UI, GitHub repo, Hugging Face card, pricing/docs, press headline)
   - `ogScrapes`: 2–4 official article/trailer/press pages to extract real `og:image` hero photos or product stills
   - `downloads`: any direct verified press/founder/product image URLs
2. Run the automated collector:
   ```powershell
   node scripts/collect_assets.mjs <slug>
   ```
3. **Visual Verification Gate:** Inspect every collected asset in `public/episodes/<slug>/media/real/` with `read_file`! Discard any cookie-wall, 404, blank, or low-res capture and re-capture or replace it before building `episode.json`.
4. **Identity Rule:** Never put a generic AI face under a real founder's name. If no clean real press photo is available, use a real webpage screenshot (`web_evidence`) or graphic typography instead.

## Stage 4 — Bespoke Metaphor Visuals (Only Where Real Assets Don't Exist)
1. Reuse staple memes from `public/shared/memes/` (`buff_doge`, `small_doge`, `castle_moat`, `popping_bubble`, `burning_crt`, `stressed_dev`) sparingly.
2. Generate 6–10 bespoke episode-specific metaphors/editorial illustrations (16:9) via `image-generator` for abstract hooks, comedic juxtapositions, and narrative beats — never reusing the same image back-to-back or >2x in one episode.

## Stage 5 — Storyboard Compilation, Validation & Local Still Check (`episode.json`)
Read [visual-director-guide.md](./references/visual-director-guide.md).
1. Compile `public/episodes/<slug>/episode.json` using the **9 Fireship v4 primitives**:
   - `web_evidence` (real screenshots in neo-brutalist browser frames with highlight boxes/callouts — minimum 3–5 per full episode!)
   - `flow_diagram` (animated 2–4 node architecture/mechanism explainers — use whenever explaining *how* a tech works!)
   - `kinetic_slam` (beat-synced stacked typography slams for punch lines)
   - `annotated_chart` (verified data with mandatory `source`, never center `impact_text` blocking bars)
   - `full_bleed`, `raw_versus`, `crt_composite`, `real_x_post` (ONLY for real tweets with real numeric metrics!), `punch_title` (strictly <=16 words!)
2. Run strict preflight checks:
   ```powershell
   npm run typecheck
   npm run validate -- <slug>
   ```
3. Render 2–3 key stills locally (`npx remotion still EpisodeVideo out/<slug>-check.png --frame=<N> --props='{"episodeSlug":"<slug>"}'`) for any charts, `web_evidence`, or `flow_diagram` scenes and visually inspect with `read_file` to guarantee zero overlap or safe-zone clipping.
4. Commit `public/episodes/<slug>/` cleanly and `git push origin main`.

## Stage 6 — Cloud Production on Google Colab
1. Spin up a Colab GPU (`colab new --gpu T4 --high-mem -s ai-vid-prod`, or `--gpu L4` if unqueued).
2. Execute the cloud producer (which now automatically runs Qwen3-TTS Aiden + per-scene **Whisper QA auto-reroll** + Remotion 1080p render):
   ```powershell
   colab exec -s ai-vid-prod --timeout 1200 --env EPISODE_SLUG=<slug> -f scripts/colab_produce.py
   ```
3. Download the MP4 and `tts_qa_report.json`:
   ```powershell
   colab download -s ai-vid-prod /content/ai-vid-studio/out/<slug>.mp4 out/<slug>.mp4
   ```
4. **Immediately terminate the VM** and verify zero burn:
   ```powershell
   colab stop -s ai-vid-prod
   colab usage
   ```

## Stage 7 — Mandatory Post-Render Self-Audit
Before declaring the episode done:
1. Extract timestamped contact sheets (every ~4–5s) and `audio.mp3` from `out/<slug>.mp4` using Remotion's bundled `ffmpeg.exe` into your scratch folder.
2. Visually inspect the contact sheets with `read_file` (confirm zero blank flashes, zero clipped overlays, zero overlapping chart labels, crisp real screenshots).
3. Listen to `audio.mp3` with `read_file` (confirm zero garbled pronunciations, cohesive booth voice, balanced SFX/music drops).
4. Report any subtle findings honestly alongside the embedded `out/<slug>.mp4`, exact duration, file size, and Colab compute units spent.
