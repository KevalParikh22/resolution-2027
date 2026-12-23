# 2027 Resolution Workspace

A clean, offline-friendly, zero-dependency 2027 strategy dashboard built with vanilla HTML, CSS, JavaScript, and pure SVG charts.

## How It Works (4 short steps → your 2027 plan)

1. **Your Year:** Rate all 9 life areas from 1 to 10 and mark whether each got worse, stayed the same or got better in 2026. A live **Wheel of Life** updates as you go.
2. **Pick Focus:** Choose **3–4 areas** to work on (the app suggests your lowest or slipping ones) and star your **#1 priority**.
3. **Your Goals:** For each area, pick where you are today, your main goal, an optional specific target (e.g. *"Save 4 months of expenses by Nov"*), **why it matters to you**, and what usually gets in the way.
4. **Your Time:** Set your weekly hours, pace, number of priorities (10–12), strengths and blockers.
5. **Your 2027 Plan:** See 2026 vs 2027 on one wheel, a plan for each area (*Stop doing*, *How you will know*, *First step this week*, Q1–Q4 path, and your own "why"), a Q1–Q4 timeline, and 10–12 priority actions you can filter and edit. Print it, or export it as Markdown.

## 9 Life Domains

- Career or Business
- Money / Finances
- Health (Physical & Mental)
- Family & Friends
- Romance / Relationships
- Personal Growth
- Fun & Recreation (travel, hobbies, play)
- Physical Environment / Home
- Spirituality, Purpose & Community *(optional)*

## Run Locally

Open `index.html` directly (`file://` works out of the box), or serve locally:

```bash
python3 -m http.server 8777 --bind 127.0.0.1 --directory /var/www/html/resolution-2027
```

## Run Tests

Uses built-in `node:test` (zero npm dependencies):

```bash
node --test tests/planner.test.js
```

## File Map

- `index.html` — Sidebar workspace shell and mobile header
- `styles.css` — Clean light Notion/Linear workspace theme, responsive layout, and `@media print` stylesheet
- `data/presets.js` — 9 domains with stages, frictions (*Stop Doing* + tactical fixes), and concrete playbooks
- `js/charts.js` — Pure SVG Wheel of Life radar chart (single & dual-overlay modes)
- `js/planner.js` — Area suggestions, score math, per-area plans, Q1–Q4 timeline, and priority ranking
- `js/export.js` — Escaped Markdown export (Wheel table, playbooks, roadmap, numbered priority actions)
- `js/storage.js` — Versioned `localStorage` persistence (`rp_2027_v3`)
- `js/app.js` — the 4 steps and the final plan page
- `tests/planner.test.js` — Automated Node unit tests
