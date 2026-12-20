---
name: produce-startup-episode
description: >-
  End-to-end showrunner, researcher, scriptwriter, visual director, and cloud
  producer for 3–4 minute Fireship-style startup/tech YouTube videos. Activate
  whenever the user gives a startup/business/tech topic, asks to write a video
  script, research an episode, build an episode storyboard, or render a new video.
---

# Produce Startup Episode

Follow this strict 6-stage workflow whenever the user gives a topic (or Notion idea) to turn into a video. **Never skip Stage 1 (Research) or Stage 2 (Script Audit).**

## Stage 1 — Source-Backed Research (`research.md`)
Read [research-protocol.md](./references/research-protocol.md).
1. Choose a lowercase kebab-case `slug` (e.g., `linear-vs-jira`).
2. Run targeted `search_web` queries for primary sources (official blogs, funding/ARR milestones, competitor numbers, real founder tweets/quotes, controversies, and the hidden catch/twist).
3. Write `public/episodes/<slug>/research.md` containing:
   - The core paradox / hook angle
   - Verified numbers & chart series **with exact source URLs**
   - Exact founder/exec quotes & dates
   - The mid-video twist / catch
   - Candidate real URLs to screenshot (GitHub repos, landing pages, pricing pages)

## Stage 2 — Scriptwriting & 10-Point Audit (`script.md`)
Read [scriptwriting-bible.md](./references/scriptwriting-bible.md).
1. Draft a **540–660 word** (~3:00–3:40) script structured across the **6-Beat Tension Curve** (Hook → Fortress → Mechanism → Mid-Video Twist → Scoreboard → Mic-Drop Exit).
2. Break the script into **24–38 micro-scenes** (12–28 words each) and assign each scene a voice `tone` (`hook`, `punchy`, `deadpan`, `sarcastic`, `hype`, `twist`, `takeaway`) or custom `voiceDirection` for **Qwen3-TTS Aiden**.
3. Run the **10-Point Pre-Flight Script Audit** (zero AI clichés, every number verified in `research.md`, causal `BUT/THEREFORE` flow).
4. Save the clean script to `public/episodes/<slug>/script.md`. *(If the user asked for script review first, pause here and get their thumbs-up before generating assets and rendering.)*

## Stage 3 — Visual Direction & Asset Collection
Read [visual-director-guide.md](./references/visual-director-guide.md).
1. Plan visual variety across all 6 raw Fireship v2 scene primitives (`full_bleed`, `raw_versus`, `annotated_chart`, `real_x_post`, `crt_composite`, `punch_title`) + timed overlays (`impact_text`, `tape_banner`, `hand_arrow`, `sticker`). Never repeat the same scene type twice in a row.
2. Reuse staple memes from `public/shared/memes/` where appropriate.
3. Capture real web/GitHub screenshots into `public/episodes/<slug>/media/` using:
   ```powershell
   node scripts/capture_screenshot.mjs "<url>" "public/episodes/<slug>/media/<name>.png"
   ```
4. Generate 4–8 bespoke episode-specific images/cutouts (16:9 photos/metaphors or 1:1 dark `#111216` meme illustrations) via the `image-generator` subagent and copy them into `public/episodes/<slug>/media/`.

## Stage 4 — Compile & Validate `episode.json`
1. Write `public/episodes/<slug>/episode.json` matching `EpisodeSchema` (`style: "fireship"`, `showCaptions: false`, `voice.model: "qwen3"`, `voice.voiceId: "Aiden"`, `voice.speed: 1.08`).
2. Run local verification:
   ```powershell
   npm run typecheck
   npm run validate -- <slug>
   ```
3. Optionally render 2–3 quick still frames (`npx remotion still EpisodeVideo out/<slug>-check.png --frame=<N> --props='{"episodeSlug":"<slug>"}'`) and visually inspect them with `read_file` to confirm zero text clipping or overlap.

## Stage 5 — Commit & Push to GitHub
1. Stage `public/episodes/<slug>/` (plus any code/asset additions), commit cleanly, and `git push origin main`.

## Stage 6 — Cloud Production on Google Colab
1. Spin up a Colab GPU (`colab new --gpu L4 -s ai-vid-prod`, falling back to `--gpu T4 --high-mem` if L4 is queued).
2. Execute the cloud producer:
   ```powershell
   colab exec -s ai-vid-prod --timeout 900 --env EPISODE_SLUG=<slug> -f scripts/colab_produce.py
   ```
3. Download the rendered MP4 to `out/<slug>.mp4`:
   ```powershell
   colab download -s ai-vid-prod /content/ai-vid-studio/out/<slug>.mp4 out/<slug>.mp4
   ```
4. **Immediately terminate the VM** and verify zero burn:
   ```powershell
   colab stop -s ai-vid-prod
   colab usage
   ```
5. Embed `out/<slug>.mp4` in your final reply with the exact runtime, file size, and compute units used.
