'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const DATA = require('../data/presets.js');
const charts = require('../js/charts.js');
const planner = require('../js/planner.js');
const prompts = require('../js/prompts.js');
const exportPlan = require('../js/export.js');
const storage = require('../js/storage.js');

function baseRatings(overrides = {}) {
  const ratings = {};
  for (const d of DATA.DOMAINS) {
    ratings[d.id] = { score: 6, trend: 'flat' };
  }
  return { ...ratings, ...overrides };
}

function baseConfigs(overrides = {}) {
  const configs = {};
  for (const d of DATA.DOMAINS) {
    configs[d.id] = {
      stageId: d.stages[0].id,
      presetId: d.presets[0].id,
      frictionId: d.frictions[0].id,
      targetText: ''
    };
  }
  return { ...configs, ...overrides };
}

function baseAnswers(overrides = {}) {
  return {
    year2025Rating: 3,
    year2026Rating: 4,
    domainRatings: baseRatings({
      money: { score: 4, trend: 'slipped' },
      health: { score: 5, trend: 'flat' },
      career: { score: 7, trend: 'improved' },
      fun: { score: 3, trend: 'slipped' }
    }),
    focusDomainIds: ['money', 'health', 'career', 'fun'],
    anchorDomainId: 'money',
    domainConfigs: baseConfigs({
      money: {
        stageId: 'tight',
        presetId: 'fin-emergency-fund',
        frictionId: 'impulse-leaks',
        targetText: 'Save ₹2L buffer by Oct'
      }
    }),
    weeklyHours: '6-9',
    pace: 'steady',
    targetCount: 12,
    theme: 'build-compound',
    customTheme: '',
    strengths: ['consistency', 'analytical'],
    blockers: ['too-many-goals'],
    haveNote: 'Steady salary, home workspace',
    horizonNote: 'Calm reserves and strong energy by 2029',
    ...overrides
  };
}

test('catalog defines all 9 domains with concrete stages, frictions, and preset playbooks', () => {
  const ids = DATA.DOMAINS.map((d) => d.id);
  assert.deepEqual(ids, [
    'career', 'money', 'health', 'family', 'relationships', 'growth', 'fun', 'home', 'purpose'
  ]);
  for (const d of DATA.DOMAINS) {
    assert.ok(d.stages.length >= 3, `${d.id} needs stages`);
    assert.ok(d.frictions.length >= 3, `${d.id} needs frictions`);
    assert.ok(d.presets.length >= 3, `${d.id} needs presets`);
    for (const f of d.frictions) {
      assert.ok(f.stopDoing && f.tacticalFix, `${d.id}/${f.id} needs stopDoing & tacticalFix`);
    }
    for (const p of d.presets) {
      assert.ok(p.stopDoing && p.successMetric && p.firstWeekMove && p.quarterPlan, `${p.id} needs full playbook`);
      assert.equal(p.actions.length, 3, `${p.id} should have 3 concrete actions`);
    }
  }
});

test('recommendFocusDomains prioritizes low and slipped domains', () => {
  const ratings = baseRatings({
    money: { score: 3, trend: 'slipped' },
    fun: { score: 4, trend: 'slipped' },
    health: { score: 5, trend: 'flat' },
    career: { score: 9, trend: 'improved' },
    purpose: { score: 6, trend: 'flat' }
  });
  const recs = planner.recommendFocusDomains(ratings, 3);
  assert.equal(recs.length, 3);
  assert.equal(recs[0].domainId, 'money');
  assert.equal(recs[1].domainId, 'fun');
  assert.ok(!recs.some((r) => r.domainId === 'career'));
});

test('validateAnswers enforces 2..4 focus domains and valid targetCount', () => {
  const tooFew = planner.validateAnswers(baseAnswers({ focusDomainIds: ['money'] }));
  assert.equal(tooFew.valid, false);
  assert.ok(tooFew.byStep[2].length > 0);

  const tooMany = planner.validateAnswers(baseAnswers({
    focusDomainIds: ['money', 'health', 'career', 'fun', 'home']
  }));
  assert.equal(tooMany.valid, false);
  assert.ok(tooMany.byStep[2][0].includes('Cap'));

  const badCount = planner.validateAnswers(baseAnswers({ targetCount: 15 }));
  assert.equal(badCount.valid, false);
  assert.ok(badCount.byStep[4].length > 0);
});

test('generatePlan emits 10-12 unique concrete points, full playbooks, and Q1-Q4 roadmap across 2, 3, and 4 domains', () => {
  const sets = [
    ['money', 'health'],
    ['money', 'health', 'career'],
    ['money', 'health', 'career', 'fun']
  ];
  for (const focusDomainIds of sets) {
    for (const targetCount of [10, 11, 12]) {
      const plan = planner.generatePlan(baseAnswers({
        focusDomainIds,
        anchorDomainId: focusDomainIds[0],
        targetCount
      }));

      assert.equal(plan.items.length, targetCount);
      assert.equal(plan.playbooks.length, focusDomainIds.length);
      assert.equal(plan.playbooks[0].isAnchor, true);
      assert.equal(plan.balance.targetAvg >= plan.balance.currentAvg, true);

      const headlines = new Set(plan.items.map((i) => i.headline.toLowerCase()));
      assert.equal(headlines.size, plan.items.length);

      const roadmapTotal = ['Q1', 'Q2', 'Q3', 'Q4'].reduce((acc, q) => acc + plan.roadmap[q].length, 0);
      assert.equal(roadmapTotal, targetCount);
      assert.equal(plan.tierCounts.P1 + plan.tierCounts.P2 + plan.tierCounts.P3, targetCount);
    }
  }
});

test('custom concrete targetText weaves into playbook and action headlines and escapes in Markdown', () => {
  const plan = planner.generatePlan(baseAnswers({
    domainConfigs: baseConfigs({
      money: {
        stageId: 'tight',
        presetId: 'fin-emergency-fund',
        frictionId: 'impulse-leaks',
        targetText: 'Save [₹2L] *cash* #1 by Oct',
        whyText: 'Sleep *well* at night'
      }
    })
  }));

  const moneyPB = plan.playbooks.find((p) => p.domainId === 'money');
  assert.ok(moneyPB);
  assert.equal(moneyPB.successMetric, 'Save [₹2L] *cash* #1 by Oct');
  assert.ok(plan.items.some((it) => it.domainId === 'money' && it.headline.includes('Save [₹2L] *cash* #1 by Oct')));

  const md = exportPlan.toMarkdown(plan);
  assert.ok(md.includes('## Wheel of Life (2026 vs 2027 Target)'));
  assert.ok(md.includes('## Domain Strategy Playbooks'));
  assert.ok(md.includes('## Q1–Q4 Roadmap'));
  assert.ok(md.includes('## 2027 Priority Actions'));
  assert.ok(md.includes('\\[₹2L\\] \\*cash\\*'));
  assert.equal(moneyPB.whyText, 'Sleep *well* at night');
  assert.ok(md.includes('**Why it matters to me:** Sleep \\*well\\* at night'));
});

test('charts.computeRadarPoints returns bounded polar coordinates', () => {
  const pts = charts.computeRadarPoints([0, 5, 10, 12], 100, 150, 150, 10);
  assert.equal(pts.length, 4);
  // Value 0 at center
  assert.equal(pts[0].x, 150);
  assert.equal(pts[0].y, 150);
  // Value 10 hits full radius
  assert.ok(Math.abs(pts[2].y - 250) < 0.01);
  // Clamped above maxVal
  assert.equal(pts[3].value, 10);
  assert.ok(Math.abs(pts[3].x - 50) < 0.01);
});

test('storage v3 safely handles corruption and ignores older v1/v2 schemas', () => {
  const map = new Map();
  const mockStore = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };

  assert.equal(storage.SCHEMA_VERSION, 3);
  assert.equal(storage.STORAGE_KEY, 'rp_2027_v3');
  assert.equal(storage.saveState({ view: 'dashboard' }, mockStore), true);
  assert.deepEqual(storage.loadState(mockStore), { view: 'dashboard' });

  map.set(storage.STORAGE_KEY, '{broken');
  assert.equal(storage.loadState(mockStore), null);

  map.set(storage.STORAGE_KEY, JSON.stringify({ schemaVersion: 2, data: { old: true } }));
  assert.equal(storage.loadState(mockStore), null);
});

test('prompts.buildPrompts creates 5 tailored prompts filled with real plan details', () => {
  const plan = planner.generatePlan(baseAnswers());
  const list = prompts.buildPrompts(plan);

  assert.deepEqual(
    list.map((p) => p.id),
    ['context', 'weekly', 'research', 'busy', 'quarterly']
  );

  const ctx = list.find((p) => p.id === 'context');
  assert.ok(ctx.text.includes('Build & Compound'));
  assert.ok(ctx.text.includes('Save ₹2L buffer by Oct'));
  assert.ok(ctx.text.includes('6–9 hrs / week'));
  assert.ok(ctx.text.includes('progress tracker'));
  assert.ok(ctx.text.includes('weekly reminder'));
  assert.ok(plan.items.every((it) => ctx.text.includes(it.headline)));
  assert.ok(!ctx.text.includes('null'));
  assert.ok(list.find((p) => p.id === 'weekly').text.includes('Progress summary'));

  const research = list.find((p) => p.id === 'research');
  assert.equal(research.byDomain.length, plan.playbooks.length);
  assert.ok(research.byDomain.some((d) => d.domainId === 'money' && d.text.includes('Save ₹2L buffer by Oct')));

  const md = exportPlan.toMarkdown(plan);
  assert.ok(md.includes('## AI Prompts'));
  assert.ok(md.includes('### Coach Setup'));
  assert.ok(md.includes('### Research Goal'));

  const namedPlan = planner.generatePlan(baseAnswers({ userName: 'Keval' }));
  assert.equal(namedPlan.meta.userName, 'Keval');
  const namedPrompts = prompts.buildPrompts(namedPlan);
  assert.ok(namedPrompts[0].text.includes("Keval's practical 2027 coach"));
  assert.ok(exportPlan.toMarkdown(namedPlan).startsWith("# Keval's 2027 Plan"));
});


test('balanceQuarters returns [] for empty input', () => {
  assert.deepEqual(planner.balanceQuarters([]), []);
});

test('balanceQuarters spreads 12 Q1 foundation items evenly across quarters', () => {
  const items = [];
  for (let i = 0; i < 12; i++) {
    items.push({ id: 'a' + i, quarter: 'Q1', kind: 'foundation' });
  }
  const out = planner.balanceQuarters(items);
  const counts = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
  for (const it of out) counts[it.quarter]++;
  assert.deepEqual(counts, { Q1: 3, Q2: 3, Q3: 3, Q4: 3 });
});

test('balanceQuarters uses 3/3/2/2 for 10 items and 3/3/3/2 for 11 items', () => {
  const make = (n) => {
    const arr = [];
    for (let i = 0; i < n; i++) arr.push({ id: 'x' + i, quarter: 'Q1', kind: 'foundation' });
    return arr;
  };
  const count = (out) => {
    const c = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    for (const it of out) c[it.quarter]++;
    return c;
  };
  assert.deepEqual(count(planner.balanceQuarters(make(10))), { Q1: 3, Q2: 3, Q3: 2, Q4: 2 });
  assert.deepEqual(count(planner.balanceQuarters(make(11))), { Q1: 3, Q2: 3, Q3: 3, Q4: 2 });
});

test('balanceQuarters never places a Q3 item in Q1 or Q2 when Q3 or Q4 has room', () => {
  const items = [
    { id: 'q1a', quarter: 'Q1', kind: 'foundation' },
    { id: 'q1b', quarter: 'Q1', kind: 'foundation' },
    { id: 'q3a', quarter: 'Q3', kind: 'milestone' },
    { id: 'q3b', quarter: 'Q3', kind: 'milestone' }
  ];
  const out = planner.balanceQuarters(items);
  const byId = {};
  for (const it of out) byId[it.id] = it.quarter;
  assert.notEqual(byId.q3a, 'Q1');
  assert.notEqual(byId.q3a, 'Q2');
  assert.notEqual(byId.q3b, 'Q1');
  assert.notEqual(byId.q3b, 'Q2');
  assert.ok(byId.q3a === 'Q3' || byId.q3a === 'Q4');
  assert.ok(byId.q3b === 'Q3' || byId.q3b === 'Q4');
});

test('balanceQuarters preserves output order and does not mutate input', () => {
  const items = [
    { id: 'first', quarter: 'Q4', kind: 'milestone' },
    { id: 'second', quarter: 'Q1', kind: 'foundation' },
    { id: 'third', quarter: 'Q2', kind: 'execution' }
  ];
  const snapshot = JSON.parse(JSON.stringify(items));
  const out = planner.balanceQuarters(items);
  assert.deepEqual(out.map((it) => it.id), ['first', 'second', 'third']);
  assert.deepEqual(items, snapshot);
  assert.equal(out[0].naturalQuarter, 'Q4');
  assert.equal(out[1].naturalQuarter, 'Q1');
  // original objects not same references as output
  assert.notEqual(out[0], items[0]);
});

test('getFrictionIds supports legacy frictionId, capped valid frictionIds, and fallback', () => {
  const money = DATA.DOMAINS.find((d) => d.id === 'money');
  const first = money.frictions[0].id;
  const second = money.frictions[1].id;
  const third = money.frictions[2].id;

  assert.deepEqual(planner.getFrictionIds({ frictionId: 'impulse-leaks' }, money), ['impulse-leaks']);
  assert.deepEqual(planner.getFrictionIds({ frictionIds: [first, second, third] }, money), [first, second]);
  assert.deepEqual(planner.getFrictionIds({}, money), [first]);
  assert.deepEqual(planner.getFrictionIds({ frictionIds: [] }, money), [first]);
  assert.deepEqual(planner.getFrictionIds(null, money), [first]);
  assert.deepEqual(
    planner.getFrictionIds({ frictionIds: ['bogus', second, second, third, 'also-bogus'] }, money),
    [second, third]
  );
  assert.deepEqual(planner.getFrictionIds({ frictionIds: ['bogus'], frictionId: third }, money), [third]);
  assert.deepEqual(planner.getFrictionIds({ frictionIds: ['bogus'], frictionId: 'bogus' }, money), [first]);
});

test('two obstacles combine into the playbook stopDoing and add one extra friction action', () => {
  const money = DATA.DOMAINS.find((d) => d.id === 'money');
  const f1 = money.frictions[0];
  const f2 = money.frictions[1];
  const plan = planner.generatePlan(baseAnswers({
    focusDomainIds: ['money', 'health'],
    anchorDomainId: 'money',
    targetCount: 12,
    domainConfigs: baseConfigs({
      money: {
        stageId: 'tight',
        presetId: 'fin-emergency-fund',
        frictionId: f1.id,
        frictionIds: [f1.id, f2.id, money.frictions[2].id],
        targetText: 'Save ₹2L buffer by Oct'
      }
    })
  }));

  assert.equal(plan.items.length, 12);
  const moneyPB = plan.playbooks.find((p) => p.domainId === 'money');
  assert.ok(moneyPB);
  assert.equal(moneyPB.stopDoing, f1.stopDoing + ' Also: ' + f2.stopDoing);
  assert.ok(moneyPB.stopDoing.includes(f1.stopDoing));
  assert.ok(moneyPB.stopDoing.includes(f2.stopDoing));
  assert.equal(moneyPB.frictionLabel, f1.label + ' + ' + f2.label);
  assert.equal(moneyPB.tacticalFix, f1.tacticalFix);
  assert.equal(plan.foundation.topStopDoing, moneyPB.stopDoing);
  assert.deepEqual(moneyPB.extraFriction, f2);

  const extra = plan.items.find((it) => it.id === 'fix2-money');
  assert.ok(extra);
  assert.equal(extra.headline, f2.tacticalFix);
  assert.equal(extra.kind, 'execution');
  assert.equal(extra.cadence, 'Friction rule');
  assert.equal(extra.metric, 'Stops: ' + f2.label);
  assert.equal(extra.whyItFits, 'Stop doing: ' + f2.stopDoing);
  assert.equal(extra.isGuardrail, false);
  assert.equal(extra.naturalQuarter, 'Q2');
  assert.equal(extra.domainId, 'money');
  assert.equal(extra.domainLabel, money.shortLabel);
  assert.equal(extra.domainFullLabel, money.label);
  assert.equal(extra.tag, money.tag);
  assert.equal(new Set(plan.items.map((it) => it.headline.toLowerCase())).size, 12);
});

test('old-style config with only frictionId keeps the single-obstacle stopDoing', () => {
  const money = DATA.DOMAINS.find((d) => d.id === 'money');
  const f1 = money.frictions.find((f) => f.id === 'impulse-leaks');
  const plan = planner.generatePlan(baseAnswers({
    domainConfigs: baseConfigs({
      money: {
        stageId: 'tight',
        presetId: 'fin-emergency-fund',
        frictionId: 'impulse-leaks',
        targetText: 'Save ₹2L buffer by Oct'
      }
    })
  }));

  const moneyPB = plan.playbooks.find((p) => p.domainId === 'money');
  assert.equal(moneyPB.stopDoing, f1.stopDoing);
  assert.equal(moneyPB.frictionLabel, f1.label);
  assert.equal(moneyPB.extraFriction, null);
  assert.ok(!plan.items.some((it) => it.id === 'fix2-money'));
});

test('generatePlan balances roadmap to 3/3/3/3 for targetCount 12 and 3/3/2/2 for 10', () => {
  const plan12 = planner.generatePlan(baseAnswers({ targetCount: 12 }));
  const counts12 = {
    Q1: plan12.roadmap.Q1.length,
    Q2: plan12.roadmap.Q2.length,
    Q3: plan12.roadmap.Q3.length,
    Q4: plan12.roadmap.Q4.length
  };
  assert.deepEqual(counts12, { Q1: 3, Q2: 3, Q3: 3, Q4: 3 });

  const plan10 = planner.generatePlan(baseAnswers({ targetCount: 10 }));
  const counts10 = {
    Q1: plan10.roadmap.Q1.length,
    Q2: plan10.roadmap.Q2.length,
    Q3: plan10.roadmap.Q3.length,
    Q4: plan10.roadmap.Q4.length
  };
  assert.deepEqual(counts10, { Q1: 3, Q2: 3, Q3: 2, Q4: 2 });
});
