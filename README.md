# AI Vid Studio

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/viaiex/ai-vid-studio/blob/main/notebooks/produce_episode.ipynb)

A 100% open-source, zero-paid-API, Fireship-style programmatic video pipeline designed for lightweight local laptops + cloud rendering on Google Colab.

## Architecture

- **Local (lightweight):** Author & validate `public/episodes/<slug>/episode.json` (strict Zod schema), optionally preview frames in Remotion Studio (`npm run studio`), and `git push`.
- **Cloud (Google Colab):** Run [`notebooks/produce_episode.ipynb`](notebooks/produce_episode.ipynb) to:
  1. Generate scene-by-scene natural voiceover via **Kokoro-82M** (Apache 2.0) with exact sample-accurate scene durations (0ms drift).
  2. Extract word-level timestamps via **faster-whisper** (MIT) for animated highlighted captions.
  3. Render the final **1920×1080 H.264 MP4** with **Remotion v4**, auto-ducked background music, and UI transition SFX.

## Built-in Fireship Scene Kit

Every scene in `episode.json` picks from 9 validated visual components:

| Visual `type` | Best Used For |
| --- | --- |
| `kinetic_hook` | High-impact word-slam video hooks & punchlines |
| `headline_card` | News headlines with animated marker highlight sweep |
| `big_stat` | Giant animated numbers (`$100M+`, `400% YoY`) |
| `metric_chart` | Animated SVG bar or line growth charts |
| `versus_split` | Company A vs. Company B / Old vs. New comparisons |
| `timeline_steps` | 2–4 step startup playbook / breakdown cards |
| `quote_card` | Founder quotes & social post callouts |
| `terminal_card` | Dark-mode terminal / product / tech spec callouts |
| `media_cut` | Full-frame screenshots, product UI, or memes with Ken Burns zoom |

## Quick Commands (Local)

```bash
npm install
npm run gen:audio               # Generate copyright-free SFX + music bed
npm run validate -- cursor-pilot # Validate episode JSON + assets
npm run typecheck               # TypeScript check
npm run studio                  # Optional lightweight browser preview
```

## Cloud Production (Google Colab)

1. Push your repo to GitHub (`git push`).
2. Open `notebooks/produce_episode.ipynb` in Google Colab (`Runtime → T4 GPU`).
3. Set `REPO_URL` and `EPISODE_SLUG` (e.g. `cursor-pilot`) and run all cells.
4. Download your finished 1080p MP4 (or save straight to Google Drive).
