# Research & Data Collection Protocol

Great startup channels earn trust through **lethal, verifiable receipts**. Never invent a valuation, ARR number, growth curve, date, or quote.

## 1. The 5 Research Queries to Run First
Before writing a single line of narration, run targeted `search_web` queries covering:
1. **The Core Metrics & Timeline:** Founding year, team size, revenue/ARR milestones, funding/valuation history, user counts.
2. **The Incumbent / Villain:** Who owned the market before, their market cap/ARR, and why customers hated them.
3. **The Specific Unfair Tactic:** Exact product architecture, distribution hack, pricing wedge, or growth loop (avoid generic PR fluff).
4. **Primary Receipts (Quotes, Tweets, Blog Posts):** Exact wording from founders, competitors, or notable Hacker News / X threads with dates.
5. **The Catch / Counter-Narrative (Beat 3 Twist):** Critics, burn rate, lawsuits, incumbent retaliation, margin squeeze, or strategic risk.

## 2. Mandatory Dossier Format (`public/episodes/<slug>/research.md`)
Every episode must have a saved `research.md` structured like this:

```markdown
# Research Dossier: <Episode Title>

## Core Paradox / Hook Angle
- One-sentence summary of the most surprising tension.

## Verified Numbers & Chart Data
| Metric | Value | Date | Source URL |
| --- | --- | --- | --- |
| Example ARR | $100M | Dec 2024 | https://... |

## Exact Quotes / Social Posts
- **Author (`@handle`, Date):** "Exact verified quote..." — [Source](https://...)

## The Mid-Video Twist / Catch
- What complicated the story or surprised the market?

## Real URLs for Screenshots / Visual Receipts
- https://github.com/... (repo README / stars)
- https://... (pricing page / blog post)
```

## 3. Hard Fact-Integrity Rules
- **Chart Data:** Every bar in `annotated_chart` MUST come from `research.md`. If a number is reported by press rather than audited filings, label the chart subtitle `(Reported / Estimated)` and say *"reportedly"* in narration.
- **Quotes in `real_x_post`:** Only put a real person's name & handle on a post if the quote is verbatim from a verified source. For synthesized takeaways/rules, attribute them to `@startupreport` ("Startup Playbook"), never fabricate a tweet from a real founder.
- **Dates & Currency:** Always specify the year when citing a fast-moving metric (e.g., *"by late 2024"* instead of *"today"*).
