# 2027 Resolution Workspace

A clean, offline-friendly, zero-dependency 2027 strategy dashboard built with vanilla HTML, CSS, JavaScript, and pure SVG charts.

## How It Works (4 Focused Steps → Command Dashboard)

1. **Life Pulse:** Rate all 9 life areas (`1–10`) and mark 2026 trends (`↓ / → / ↑`) while watching a live **SVG Wheel of Life** update.
2. **Focus 3–4 Domains:** Use smart leverage recommendations (lowest or slipped areas) to narrow down to **3–4 focused domains** (hard cap of 4) and star your `#1` priority anchor.
3. **Calibrate Playbooks:** For each chosen domain, pick your real starting stage, main focus preset, optional concrete target metric (e.g. *"Save 4 months core expenses by Nov"*), and primary friction (generating your tailored **Stop Doing** rule).
4. **Reality & Edge:** Set weekly capacity, pace, priority count (`10–12`), top strengths, and overall blockers.
5. **2027 Strategy Dashboard:** View your **2026 vs 2027 dual-overlay Radar Chart**, KPI balance lift, **Domain Strategy Playbooks** (*Stop Doing*, *Success Metric*, *First 7-Day Move*, *Q1–Q4 path*), **Q1–Q4 Year Roadmap**, and filterable **10–12 Priority Action Board** with inline editing, Print/PDF, and full Markdown export.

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
node --test /var/www/html/resolution-2027/tests/planner.test.js
```

## File Map

- `index.html` — Sidebar workspace shell and mobile header
- `styles.css` — Clean light Notion/Linear workspace theme, responsive layout, and `@media print` stylesheet
- `data/presets.js` — 9 domains with stages, frictions (*Stop Doing* + tactical fixes), and concrete playbooks
- `js/charts.js` — Pure SVG Wheel of Life radar chart (single & dual-overlay modes)
- `js/planner.js` — Recommendation engine, balance math, target weaving, playbooks, Q1–Q4 roadmap, and tiering
- `js/export.js` — Escaped Markdown export (Wheel table, playbooks, roadmap, numbered priority actions)
- `js/storage.js` — Versioned `localStorage` persistence (`rp_2027_v3`)
- `js/app.js` — 4-step interactive planner and filterable Command Dashboard UI controller
- `tests/planner.test.js` — Automated Node unit tests
