# Research & Credible Asset Collection Protocol (v4)

Great startup/tech channels earn trust through **lethal, verifiable receipts — both in facts AND on screen**. Never invent a valuation, ARR number, date, tweet, or founder face.

## 1. The 5 Research Queries to Run First
Before writing a single line of narration, run targeted `search_web` queries covering:
1. **The Core Metrics & Timeline:** Founding year, founders, team size, revenue/ARR milestones, funding/valuation history, user counts.
2. **The Incumbent / Villain:** Who owned the market before, their costs/bottlenecks, and why creators/customers were frustrated.
3. **The Specific Technical/Product Mechanism:** Exact product UI, open-source repos, architecture, pricing wedge, or growth loop (avoid generic PR fluff).
4. **Primary Receipts (URLs + Quotes):** Official product site, GitHub repo, Hugging Face model card, pricing page, real press coverage, real founder or critic quotes with dates.
5. **The Catch / Counter-Narrative (Beat 3 Twist):** Critics, backlash, burn rate, incumbent retaliation, or moat risk.

## 2. Mandatory Dossier Format (`public/episodes/<slug>/research.md`)
Every episode must have a saved `research.md` containing:
- **Core Paradox / Hook Angle** (plus at least 1 skeptical insider critique so Act 2 never sounds like a press release)
- **Verified Numbers & Chart Data** (table with exact values, dates, and source URLs)
- **Exact Quotes / Social Posts** (verbatim quotes with author, handle/publication, date, URL)
- **The Mid-Video Twist / Catch**
- **Real Visual Asset Targets** (exact URLs for `assets-manifest.json` screenshots, `og:image` scrapes, and press/product photos)

## 3. Mandatory Real Asset Collection (`assets-manifest.json`)
Every full episode MUST create `public/episodes/<slug>/assets-manifest.json` and run:
```powershell
npm run collect:assets -- <slug>
```

Target at least **6–10 real visual assets** per episode in `public/episodes/<slug>/media/real/`:
- Official homepage / product interface screenshot (`ui_zoom` / `web_evidence`) + **real DOM-extracted startup logo** (`logoName` on screenshot or `logos[]` entry)
- GitHub repo / Hugging Face card / technical docs screenshot
- Press coverage / case study / pricing page screenshot
- **Real founder face / human authority:** verified founder press portrait (Wikimedia / official press page) OR crisp portrait still + 2–3s muted interview clip extracted via `scripts/clip_video.mjs` (`frame:<founder>_portrait:<sec>[:left|right]` / `videoSources[]` in `assets-manifest.json`)
- Official `og:image` product stills & demo artwork

**Visual Check Rule:** Open EVERY saved file in `media/real/` with `read_file` before wiring it into `episode.json`. Never ship a blank capture, Cloudflare gate, cookie modal, invisible dark-on-dark logo, or wrong person's photo.

## 4. Hard Fact-Integrity Rules
- **Chart Data:** Every bar in `annotated_chart` MUST come from `research.md` AND carry an explicit `source` line (e.g., `"Industry TV Anime Estimates & Reported AI Studio Pipelines"`). Never ship generic or mismatched source labels.
- **Real X Posts Only:** Only use `real_x_post` when displaying a real verified post with real numeric metrics (`replies`, `reposts`, `likes`). For distilled lessons or code snippets, use `kinetic_slam`, `flow_diagram`, or `web_evidence`.
- **Dates & Currency:** Always specify the timeframe when citing fast-moving metrics and say *"reportedly"* for press estimates.
