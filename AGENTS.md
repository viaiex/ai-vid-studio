# AI Vid Studio — Project Rules (v5 Pro Fireship Workflow)

This repository powers a 100% open-source, viral Fireship-style tech/startup YouTube pipeline (`channelTag: "TECH BRIEF"` placeholder until finalized — never use `"The Startup Report"`).

## Hard Rules
1. **Compute Efficiency & Split Cloud Pipeline (Zero GPU Waste):**
   - Local machine is a lightweight laptop (Ryzen 3, 9.9 GB RAM, no NVIDIA GPU). Never install local Python ML stacks or render full MP4s locally.
   - **Voice-First GPU Only:** Run `scripts/colab_tts.py` on Colab GPU (`T4` native `fp16` + GPU Whisper + hash cache), download `voiceover.mp3`, `timing.json`, `words.json`, and **immediately `colab stop`** (~3–4 min, ~`0.15` compute units).
   - **CPU-Only Parallel Render:** NEVER use a GPU VM just to render Remotion! Trigger the free 4-way parallel GitHub Actions workflow (`gh workflow run render-episode.yml -f slug=<slug>`) for `0.00` compute units (~2.5–3 min), or fall back to a cheap CPU-only Colab session (`scripts/colab_render.py`, `~0.07/hr`).
2. **Zero Paid APIs:** Never require paid API keys. Default TTS is **Qwen3-TTS 1.7B CustomVoice (`Aiden`)** @ `~1.13x` (`~185 WPM`) with cohesive single-booth `tone` control + GPU Whisper QA auto-reroll. Audio uses our free CC0 music & meme SFX pack (`npm run build:audio`).
3. **Mandatory Packaging & Script Sign-Off Gate:**
   - Before spending ANY compute on a new episode, draft `packaging.md` (3 viral titles + thumbnail concept) and a **two-column A/V `script.md`** (Narration | Beat-by-Beat Visuals & Gags) and wait for the user's approval!
4. **Fireship v5 Visual & Entertainment Standard (Empirical Targets):**
   - Reference [fireship-style-bible.md](.agents/skills/produce-startup-episode/references/fireship-style-bible.md): target **≥20 visual changes/min**, **~2.0–2.5s median shot**, **≤25% shots >4s**, **~185 WPM**, **≥8 recognizable memes/reactions**, and **≥3 real trimmed video clips**.
   - **Edit on Words, Not Sentences:** Use `scene.beats[]` with `atWord` bound to `words.json` so each natural multi-sentence narration chunk drives 2–5 rapid visual cuts.
   - **Fill the Frame & Add a Second Joke:** Use `meme_template` (from `public/library/memes/`), `reaction_cut` (looping MP4s from `public/library/reactions/` via `scripts/fetch_reaction.mjs`), `video_clip` (from `scripts/clip_video.mjs` — official demos AND real founder podcast/interview clips & portrait frames), `ui_zoom` (tight readable crops, never shrunk unreadable full pages), `logo_slam` (from `public/library/logos/` or DOM-extracted startup logos auto-saved alongside `scripts/capture_screenshot.mjs` screenshots), `headline_stack`, `collage`, `annotated_chart`, `flow_diagram`, `whiteboard` (`roughjs` sketches + `sketch_mark` / `hand_arrow` overlays), `kinetic_slam`.
   - **Anti-AI-Slop Rule:** Cap moody AI illustrations to **≤3 per episode** and ONLY when the absurdity *is* the joke. Never fake a real founder's face, never fabricate X post metrics, and never let on-screen text lazily parrot what Aiden is already saying.
5. **Fact-First Scripts & TTS Hygiene:** Verify every fact, number, and quote in `public/episodes/<slug>/research.md` with source URLs. Write acronyms space-separated (`"D Q N"`) and test tricky proper nouns phonetically.
6. **Proxy Preview & Taste Scorecard Gate:**
   - Before final render: run `npm run typecheck`, `npm run validate -- <slug>`, and `npm run proxy -- <slug>` (fast single-bundle local contact sheet) to inspect every beat visually.
   - After final render: ALWAYS run `npm run score -- <slug>` (automated Fireship Taste Scorecard) + listen to extracted audio before declaring an episode done.
7. **Skill Activation:** Whenever asked to research, package, script, storyboard, or produce an episode, load and follow `.agents/skills/produce-startup-episode/SKILL.md`.
