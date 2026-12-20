# AI Vid Studio — Project Rules

This repository powers a 100% open-source, Fireship-style 3–4 minute YouTube startup/tech video pipeline (`channelTag: "TECH BRIEF"` placeholder until finalized — never use `"The Startup Report"`).

## Hard Rules
1. **Cloud-First Compute:** The user's local machine is a lightweight laptop (Ryzen 3, 9.9 GB RAM, no NVIDIA GPU). Never install local Python ML/TTS stacks or run full multi-minute MP4 renders locally. Use the authenticated `colab` CLI (`colab new --gpu T4 --high-mem` or `--gpu L4`) to run `scripts/colab_produce.py`, download the MP4 to `out/`, and **always run `colab stop`** immediately after downloading.
2. **Zero Paid APIs:** Never require paid API keys (no ElevenLabs, OpenAI, HeyGen, etc.). Default TTS is **Qwen3-TTS 1.7B CustomVoice (`Aiden`)** on Colab GPU with cohesive per-scene `tone` control + automated `faster-whisper` QA auto-reroll (`kokoro` is available as a lightweight fallback).
3. **Fireship v4 Visual & Credibility Standard (Anti-AI-Slop):**
   - Always default to `style: "fireship"` and `showCaptions: false`.
   - Never use the legacy SaaS-deck HUD chrome for new episodes. Use the **9 raw/explainer primitives**: `full_bleed`, `web_evidence`, `flow_diagram`, `kinetic_slam`, `raw_versus`, `annotated_chart`, `real_x_post`, `crt_composite`, `punch_title` + timed overlays (`impact_text`, `tape_banner`, `hand_arrow`, `sticker`, `pip_card`, `live_counter`, `kinetic_ticker`).
   - **Credible Real Evidence First:** Every full episode MUST collect real-world visuals into `public/episodes/<slug>/media/real/` via `assets-manifest.json` + `node scripts/collect_assets.mjs <slug>` (live product websites, GitHub repos, Hugging Face cards, press coverage, official stills/founder photos). Visually inspect every collected image via `read_file` before compiling `episode.json`.
   - **Zero Fake Credibility:** Never fabricate founder photos with generic AI faces, never fabricate X post metrics (`"Dev Ready"`, `"26 Cuts"`), and never leave `annotated_chart` without a real `source`.
   - **Fast Cuts & Zero Recycling:** Target **34–46 scenes (~12–18 words / ~4–5s per cut)** for a 3.5–4 minute video. Never repeat the exact same image back-to-back, and never hold an empty `punch_title` for >16 words.
4. **Fact-First Scripts & TTS Hygiene:** Never hallucinate numbers, valuations, ARR milestones, or quotes. Every fact MUST be verified via web search and saved with source URLs in `public/episodes/<slug>/research.md`. Never put hyphenated single-letter acronyms (`D-Q-N`) in narration — write space-separated (`"D Q N"`) and spell tricky proper nouns phonetically if needed.
5. **Preflight & Post-Render Self-Audit:**
   - Before `git push` + Colab: run `npm run typecheck` and `npm run validate -- <slug>` (must pass with 0 errors), plus inspect 2–3 local preview stills if new layouts/charts are introduced.
   - **After downloading the final MP4 from Colab:** ALWAYS extract contact-sheet frames + `audio.mp3` using bundled `ffmpeg` and inspect BOTH visually and aurally before presenting the video as finished.
6. **Skill Activation:** Whenever asked to research, script, storyboard, or produce a new episode, load and follow `.agents/skills/produce-startup-episode/SKILL.md`.
