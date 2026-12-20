# Research Dossier: Morphic.ai and Its Role in AI Storytelling

## Core Paradox / Hook Angle
- Generative AI video models can conjure a jaw-dropping 5-second shot in seconds, yet fail miserably at actual storytelling because characters morph into strangers by Shot #2. Morphic—founded by Polygon co-founder Jaynti "JD" Kanani—bet that AI cinema won't be won by a better text prompt box, but by giving directors keyframe control, persistent character assets, and a studio-grade infinite canvas.

## Verified Numbers & Chart Data
| Metric | Value | Context / Date | Source |
| --- | --- | --- | --- |
| Traditional 22-min TV anime episode cost | $150,000 – $300,000+ | Standard TV anime production budget | Industry benchmarks (elser.ai, vitrina.ai) |
| Traditional cost per finished minute | $7,000 – $14,000 / min | Derived from 22-min episode ($150k–$300k) | Industry benchmarks |
| AI-assisted animation cost per finished minute | $300 – $750 / min | API/compute + iteration (4–5 takes/shot) | AI production benchmarks (invideo.io) |
| Traditional TV anime timeline | 3 – 6 months per episode | 1–2 years per 12-episode season | Industry benchmarks |
| *DQN* AI anime trailer turnaround | ~3 weeks | Directed by Kushagra Kushwaha + Studio 4861 on Morphic | morphic.com / Animation Magazine |
| Morphic Creator Fund | $1,000,000 ($1M) | Grants for indie features, shorts, anime, manga, games | morphic.com / Animation Magazine |
| Morphic open-source F2V interpolation | Up to 5 keyframes (Wan2.2 LoRA) | `morphic/Wan2.2-frames-to-video` on Hugging Face & `morphicfilms/frames-to-video` on GitHub | huggingface.co / github.com |
| Morphic Studio enterprise traction | Reported 9.3x QoQ surge | Enterprise/studio collaborative workspace adoption | dealroom.co / PR Newswire |

## Key People, Projects & Products
- **Founder & CEO:** Jaynti "JD" Kanani (co-founder of Polygon, stepped down to build Morphic at `morphic.com`).
- **Workspace Stack:**
  - **Infinite Canvas** (side-by-side storyboarding, sketches, character references, timestamped threaded feedback).
  - **Frames-to-Video Interpolation** (start/end + intermediate keyframes with exact timing control; open-sourced LoRA weights on top of Alibaba's `Wan2.2-I2V-A14B`).
  - **Multi-Model Orchestration** (plugs top video models like Kling, Veo, Seedance alongside saved character/element asset libraries).
  - **Compose** (multi-track timeline editor with sound/voice layering for shipping full films in one workspace).
- **Original IP / Dogfooding:**
  - ***DQN*** — cyberpunk anime series built with veteran animator **Kushagra Kushwaha** (*JoJo's Bizarre Adventure: Stone Ocean*, *Vinland Saga*, *Fairy Tail*) and Tokyo-based studio **4861**.
  - Other Morphic Originals shorts: *Pappu Express*, *Lights Out*, *Moonlight Veil*.

## The Mid-Video Twist / Catch
1. **Artist & Fan Backlash:** Marketing *DQN* as an AI-crafted anime ignited fierce pushback from traditional animators and fans over training ethics, loss of hand-crafted *sakuga* soul, and automating away in-betweening jobs where junior animators traditionally learn the craft.
2. **Platform Squeeze Risk:** Foundational model labs (Runway Gen-4/4.5, Kling 3.0 Omni, Google Veo) are rapidly baking character locking ("Elements"), motion brushes, and multi-shot storyboards directly into their base models—pressuring workflow orchestration platforms to prove their moat goes beyond wrapping APIs.

## Real URLs for Screenshots / Visual Receipts
- `https://www.morphic.com` — Official Morphic platform homepage
- `https://github.com/morphicfilms/frames-to-video` — Official open-source Wan2.2 Frames-to-Video repo
- `https://huggingface.co/morphic/Wan2.2-frames-to-video` — Official Hugging Face model card
