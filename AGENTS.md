# AI Vid Studio — Project Rules

This repository powers **The Startup Report**, a 100% open-source, Fireship-style 3–4 minute YouTube video pipeline.

## Hard Rules
1. **Cloud-First Compute:** The user's local machine is a lightweight laptop (Ryzen 3, 9.9 GB RAM, no NVIDIA GPU). Never install local Python ML/TTS stacks or run full multi-minute MP4 renders locally. Use the authenticated `colab` CLI (`colab new --gpu L4` or `--gpu T4 --high-mem`) to run `scripts/colab_produce.py`, download the MP4 to `out/`, and **always run `colab stop`** immediately after downloading.
2. **Zero Paid APIs:** Never require paid API keys (no ElevenLabs, OpenAI, HeyGen, etc.). Default TTS is **Qwen3-TTS 1.7B CustomVoice (`Aiden`)** on Colab GPU with per-scene `tone` / `voiceDirection` control (`kokoro` is available as a lightweight fallback).
3. **Fireship v2 Visual Standard (Anti-AI-Slop):**
   - Always default to `style: "fireship"` and `showCaptions: false`.
   - Never use the legacy SaaS-deck HUD chrome for new episodes. Use the 6 raw visual primitives (`full_bleed`, `raw_versus`, `annotated_chart`, `real_x_post`, `crt_composite`, `punch_title`) + timed overlays (`impact_text`, `tape_banner`, `hand_arrow`, `sticker`).
   - Keep cuts fast: **12–28 words per scene (~3–6s)** with mid-scene overlays hitting every ~2 seconds.
4. **Fact-First Scripts:** Never hallucinate startup numbers, valuations, ARR milestones, or quotes. Every number in a script or chart MUST be verified via web search and saved with source URLs in `public/episodes/<slug>/research.md`.
5. **Preflight Before Cloud Render:** Always run `npm run typecheck` and `npm run validate -- <slug>` locally before `git push` and launching Colab.
6. **Skill Activation:** Whenever asked to research, script, storyboard, or produce a new episode, load and follow `.agents/skills/produce-startup-episode/SKILL.md`.
