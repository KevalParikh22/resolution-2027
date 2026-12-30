# 2027 Resolution Workspace

A clean, offline-friendly, zero-dependency 2027 strategy dashboard built with vanilla HTML, CSS, JavaScript, and pure SVG charts.

## How It Works (welcome → 4 short steps → your 2027 plan)

0. **Welcome:** A New Year welcome screen with a countdown to 1 Jan 2027 and the steps at a glance. Returning visitors can continue where they left off.
1. **Your Year:** Rate all 10 life areas from 1 to 10 and mark whether each got worse, stayed the same or got better in 2026. A live **Wheel of Life** updates as you go.
2. **Pick Focus:** Choose **3–4 areas** to work on (the app suggests your lowest or slipping ones) and star your **#1 priority**.
3. **Your Goals:** For each area, pick where you are today, your main goal, an optional specific target (e.g. *"Save 4 months of expenses by Nov"*), **why it matters to you**, and **up to 2 things that usually get in the way**. In Romance, the goals and obstacles follow your stage, so single people get dating actions and couples get couple ones.
4. **Your Time:** Set your weekly hours, pace, number of suggested priorities (10–12), strengths and blockers, and **add your own actions** (up to 20 actions in total).
5. **Your 2027 Plan:** See 2026 vs 2027 on one wheel, a plan for each area (*Stop doing*, *How you will know*, *First step this week*, Q1–Q4 path, and your own "why"), a Q1–Q4 timeline, and your priority actions, which you can filter, edit and **drag to reorder**. Print it, export it as Markdown, or copy the AI coach prompts.

6. **Every day:** Once the plan exists, four pages turn it into daily steps:
   - **Today:** this quarter's plan steps to tick off, a task list, habit trackers (water, movement, quiet minutes; editable) and a one-line note.
   - **My goals:** each focus goal gets a number to reach (e.g. 2 / 60 calm sessions) with + / − buttons, a progress bar and its plan steps.
   - **Month:** a calendar with tasks on their dates and a Top 5 for the month.
   - **Reflect:** one tap a day for your mood, a 35-day colour strip, re-rating your Wheel of Life over time, and which habits go with better days.
   Everything stays in this browser.

### How the timeline is built

Each suggested action starts with a natural quarter (habits early, milestones late). The planner then spreads them evenly, so 12 actions become 3 per quarter (10 become 3/3/2/2). An action only moves later than its natural quarter, never earlier, unless no later quarter has room. Your own actions stay in the quarter you picked.

## 10 Life Areas in 4 Groups

- **Work:** Mission (career or business), Money, Growth
- **Relationships:** Romance, Family, Friends
- **Health:** Body, Mind, Soul (purpose & spirituality)
- **Fun:** travel, hobbies, play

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
- `styles.css` — New Year 2027 theme (midnight navy, gold, cream), welcome screen, responsive layout, and `@media print` stylesheet
- `data/presets.js` — 10 life areas with stages, frictions (*Stop Doing* + tactical fixes), and concrete playbooks
- `js/charts.js` — Pure SVG Wheel of Life radar chart (single & dual-overlay modes)
- `js/planner.js` — Area suggestions, score math, per-area plans, Q1–Q4 timeline, and priority ranking
- `js/export.js` — Escaped Markdown export (Wheel table, playbooks, roadmap, numbered priority actions)
- `js/storage.js` — Versioned `localStorage` persistence (`rp_2027_v3`)
- `js/app.js` — the 4 steps and the final plan page
- `js/tracker.js` — daily tracking logic (tasks, habits, goal counts, moods, ratings over time)
- `js/tracker-ui.js` — the Today, My goals, Month and Reflect pages
- `tests/planner.test.js` — Automated Node unit tests
