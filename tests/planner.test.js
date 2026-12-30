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

test('catalog defines all 10 areas in 4 groups with concrete stages, frictions, and preset playbooks', () => {
  assert.deepEqual(DATA.DOMAINS.map((d) => d.shortLabel), [
    'Mission', 'Money', 'Growth', 'Romance', 'Family', 'Friends', 'Body', 'Mind', 'Soul', 'Fun'
  ]);
  assert.deepEqual(DATA.DOMAINS.map((d) => d.group), [
    'Work', 'Work', 'Work', 'Relationships', 'Relationships', 'Relationships', 'Health', 'Health', 'Health', 'Fun'
  ]);
  const presetIds = DATA.DOMAINS.flatMap((d) => d.presets.map((p) => p.id));
  assert.equal(new Set(presetIds).size, presetIds.length, 'preset ids are unique');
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
    focusDomainIds: ['money', 'health', 'career', 'fun', 'mind']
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

test('MAX_TOTAL_ACTIONS is 20 and createDefaultAnswers / hydrate default ownActions to []', () => {
  assert.equal(planner.MAX_TOTAL_ACTIONS, 20);

  const saved = baseAnswers();
  delete saved.ownActions;
  const origWindow = global.window;
  const origDocument = global.document;
  global.window = {
    RP: {
      DATA,
      charts,
      planner,
      prompts,
      exportPlan,
      storage: { loadState: () => ({ answers: saved }) }
    }
  };
  global.document = { addEventListener: () => {} };
  try {
    delete require.cache[require.resolve('../js/app.js')];
    require('../js/app.js');
    assert.deepEqual(global.window.RP.app.getState().answers.ownActions, []);
  } finally {
    global.window = origWindow;
    global.document = origDocument;
  }
});

test('generatePlan appends own actions with their chosen quarter and resolved domain metadata', () => {
  const ownActions = [
    { id: 'own-1', headline: 'Learn 20 basic Spanish phrases', domainId: 'money', quarter: 'Q3' },
    { id: 'own-2', headline: 'Book an annual checkup', domainId: 'general', quarter: 'Q2' },
    { id: 'own-3', headline: 'Declutter the garage', domainId: 'bogus', quarter: 'Q9' }
  ];
  const plan = planner.generatePlan(baseAnswers({ targetCount: 12, ownActions }));
  const money = DATA.DOMAINS.find((d) => d.id === 'money');

  assert.equal(plan.items.length, 15);
  assert.equal(plan.items.slice(0, 12).some((it) => it.isOwn), false);
  const own = plan.items.slice(12);
  assert.deepEqual(own.map((it) => it.id), ['own-1', 'own-2', 'own-3']);
  assert.ok(own.every((it) => it.isOwn === true && it.kind === 'own' && it.isGuardrail === false && it.score === 0));

  assert.equal(own[0].quarter, 'Q3');
  assert.equal(own[0].domainId, 'money');
  assert.equal(own[0].domainLabel, money.shortLabel);
  assert.equal(own[0].domainFullLabel, money.label);
  assert.equal(own[0].tag, money.tag);
  assert.equal(own[0].cadence, 'Your own action');
  assert.equal(own[0].metric, 'Done by end of Q3');
  assert.equal(own[0].whyItFits, 'Added by you');

  assert.equal(own[1].quarter, 'Q2');
  assert.equal(own[1].domainLabel, 'Personal');
  assert.equal(own[1].domainFullLabel, 'Personal');
  assert.equal(own[1].tag, 'OWN');
  assert.equal(own[1].metric, 'Done by end of Q2');

  assert.equal(own[2].quarter, 'Q1');
  assert.equal(own[2].domainLabel, 'Personal');
  assert.equal(own[2].tag, 'OWN');

  assert.ok(plan.roadmap.Q3.some((rm) => rm.id === 'own-1'));
  assert.ok(plan.roadmap.Q2.some((rm) => rm.id === 'own-2'));
  assert.equal(plan.roadmap.Q1.filter((rm) => rm.id === 'own-3').length, 1);
  assert.equal(plan.tierCounts.P1 + plan.tierCounts.P2 + plan.tierCounts.P3, 15);
});

test('generatePlan skips own actions with empty or whitespace headlines and cleans valid ones', () => {
  const ownActions = [
    { id: 'own-blank', headline: '', domainId: 'general', quarter: 'Q1' },
    { id: 'own-spaces', headline: '   \t  ', domainId: 'money', quarter: 'Q2' },
    { id: 'own-null', headline: null, domainId: 'general', quarter: 'Q1' },
    {},
    { id: 'own-ok', headline: '   Learn 20 basic Spanish phrases   ', domainId: 'general', quarter: 'Q4' }
  ];
  const plan = planner.generatePlan(baseAnswers({ targetCount: 12, ownActions }));
  assert.equal(plan.items.length, 13);
  const own = plan.items.filter((it) => it.isOwn);
  assert.equal(own.length, 1);
  assert.equal(own[0].id, 'own-ok');
  assert.equal(own[0].headline, 'Learn 20 basic Spanish phrases');
  assert.equal(own[0].quarter, 'Q4');
});

test('own actions are capped at 20 - targetCount and over-limit answers report the exact step 4 error', () => {
  const ownActions = [];
  for (let i = 1; i <= 9; i++) {
    ownActions.push({ id: 'own-' + i, headline: 'My own action ' + i, domainId: 'general', quarter: 'Q2' });
  }

  const check = planner.validateAnswers(baseAnswers({ targetCount: 12, ownActions }));
  assert.equal(check.valid, false);
  assert.deepEqual(check.byStep[4], [
    'You can have at most 20 actions in total. Remove some of your own actions or pick fewer suggested ones.'
  ]);

  const capped = planner.generatePlan(baseAnswers({ targetCount: 12, ownActions }));
  assert.equal(capped.items.length, 20);
  const own = capped.items.filter((it) => it.isOwn);
  assert.equal(own.length, 8);
  assert.deepEqual(own.map((it) => it.id), ['own-1', 'own-2', 'own-3', 'own-4', 'own-5', 'own-6', 'own-7', 'own-8']);

  const atLimit = planner.validateAnswers(baseAnswers({ targetCount: 12, ownActions: ownActions.slice(0, 8) }));
  assert.equal(atLimit.valid, true);
  assert.equal(planner.generatePlan(baseAnswers({ targetCount: 10, ownActions })).items.length, 19);
  assert.equal(planner.validateAnswers(baseAnswers({ targetCount: 10, ownActions })).valid, true);
  assert.equal(planner.generatePlan(baseAnswers({ targetCount: 11, ownActions })).items.length, 20);
  assert.equal(planner.validateAnswers(baseAnswers({ targetCount: 11, ownActions })).valid, true);

  const blanks = ownActions.slice(0, 7).concat([
    { id: 'blank-1', headline: '  ', domainId: 'general', quarter: 'Q1' },
    { id: 'blank-2', headline: '', domainId: 'general', quarter: 'Q1' }
  ]);
  assert.equal(planner.validateAnswers(baseAnswers({ targetCount: 12, ownActions: blanks })).valid, true);
});

test('answers without ownActions generate the same plan as before and Markdown includes own action headlines', () => {
  const legacy = baseAnswers();
  delete legacy.ownActions;
  const emptyOwn = baseAnswers({ ownActions: [] });
  const without = planner.generatePlan(legacy);
  const withEmpty = planner.generatePlan(emptyOwn);
  assert.deepEqual(without, withEmpty);
  assert.equal(without.items.length, 12);
  assert.equal(without.items.some((it) => it.isOwn), false);

  const plan = planner.generatePlan(baseAnswers({
    targetCount: 12,
    ownActions: [
      { id: 'own-escaped', headline: 'Learn *20* basic Spanish phrases by [Goa]', domainId: 'general', quarter: 'Q4' }
    ]
  }));
  const md = exportPlan.toMarkdown(plan);
  assert.ok(md.includes('Learn \\*20\\* basic Spanish phrases by \\[Goa\\]'));
  assert.ok(prompts.buildPrompts(plan)[0].text.includes('Learn *20* basic Spanish phrases by [Goa]'));
});

test('every obstacle has a short everyday line for the picker', () => {
  for (const d of DATA.DOMAINS) {
    for (const f of d.frictions) {
      assert.ok(typeof f.quote === 'string' && f.quote.trim(), `${d.id}/${f.id} needs a quote`);
      assert.ok(f.quote.length <= 60, `${d.id}/${f.id} quote is too long`);
      assert.ok(!f.quote.includes('"'), `${d.id}/${f.id} quote sits inside curly quotes, so no straight quotes in it`);
    }
  }
});

test('single people get dating goals and obstacles; couples get couple ones', () => {
  const romance = DATA.DOMAINS.find((d) => d.id === 'relationships');
  for (const d of DATA.DOMAINS) {
    const stageIds = d.stages.map((st) => st.id);
    for (const item of [...d.presets, ...d.frictions]) {
      for (const id of item.forStages || []) assert.ok(stageIds.includes(id), `${item.id} names unknown stage ${id}`);
    }
    for (const st of d.stages) {
      assert.ok(planner.forStage(d.presets, st.id).length >= 2, `${d.id}/${st.id} needs 2+ goals`);
      assert.ok(planner.forStage(d.frictions, st.id).length >= 3, `${d.id}/${st.id} needs 3+ obstacles`);
    }
  }

  const planFor = (stageId, presetId, frictionIds) => planner.generatePlan(baseAnswers({
    focusDomainIds: ['relationships', 'money'],
    anchorDomainId: 'relationships',
    domainConfigs: baseConfigs({ relationships: { stageId, presetId, frictionIds, targetText: '' } })
  }));
  const romanceIds = (plan) => plan.items.filter((i) => i.domainId === 'relationships').map((i) => i.id);

  // the reported bug: single, but a couple goal and obstacle were saved
  const single = planFor('dating', 'rel-communication', ['leftover-time']);
  const pb = single.playbooks.find((x) => x.domainId === 'relationships');
  assert.equal(pb.presetLabel, 'Date intentionally without burnout');
  assert.equal(pb.frictionLabel, 'Endless swiping / low-fit dating');
  assert.ok(!romanceIds(single).some((id) => /^rel-(cm|dt)-/.test(id)), 'no couple actions for single people');

  assert.ok(romanceIds(planFor('dating', 'rel-talk', ['nervous-talking'])).includes('rel-tk-1'));
  assert.ok(romanceIds(planFor('friction', 'rel-communication', ['avoided-talks'])).includes('rel-cm-1'));
  assert.ok(!romanceIds(planFor('busy-couple', 'rel-dating', ['app-burnout'])).some((id) => id.startsWith('rel-di-')));
  assert.equal(romance.stages[0].id, 'dating');
});

const tracker = require('../js/tracker.js');

test('tracker turns the plan into daily steps and keeps what was logged', () => {
  const plan = planner.generatePlan(baseAnswers());
  const t = tracker.ensureTracker(null, plan, baseRatings(), '2026-12-30');
  assert.equal(t.habits.length, 3);
  assert.equal(t.ratingHistory.length, 1);
  for (const pb of plan.playbooks) assert.deepEqual(t.goals[pb.domainId], { count: 0, target: 12, unit: 'steps' });

  // before 2027 you prepare for Q1; inside 2027 the quarter follows the month
  assert.equal(tracker.quarterFor('2026-12-30'), 'Q1');
  assert.equal(tracker.quarterFor('2027-05-02'), 'Q2');
  assert.equal(tracker.quarterFor('2027-12-31'), 'Q4');
  assert.equal(tracker.quarterFor('2028-01-01'), 'Q4');
  const steps = tracker.stepsFor(plan, t, '2027-02-01');
  assert.ok(steps.length > 0 && steps.every((s) => s.item.quarter === 'Q1' && !s.done));
  t.done[steps[0].item.id] = '2027-02-01';
  assert.equal(tracker.stepsFor(plan, t, '2027-02-01')[0].done, true);

  // tasks and habits feed the day's progress
  assert.equal(tracker.addTask(t, '   ', '2027-01-05'), null);
  const task = tracker.addTask(t, '  Book  Pilates ', '2027-01-05');
  assert.equal(task.text, 'Book Pilates');
  tracker.addTask(t, 'Call mum', '2027-01-05');
  assert.equal(tracker.dayProgress(t, '2027-01-05'), 0);
  task.done = true;
  for (let i = 0; i < 8; i++) tracker.stepHabit(t, 'h-water', '2027-01-05', 1);
  assert.equal(tracker.stepHabit(t, 'h-water', '2027-01-05', -20), 0);
  for (let i = 0; i < 8; i++) tracker.stepHabit(t, 'h-water', '2027-01-05', 1);
  assert.equal(tracker.dayProgress(t, '2027-01-05'), 40); // 1 of 2 tasks + 1 of 3 habits

  // goals count up and stay within bounds
  const id = plan.playbooks[0].domainId;
  tracker.stepGoal(t, id, -1);
  assert.equal(t.goals[id].count, 0);
  tracker.stepGoal(t, id, 3);
  assert.equal(tracker.goalPercent(t.goals[id]), 25);

  // moods: strip, average and what lifts you
  t.moods['2027-01-05'] = 5;
  t.moods['2027-01-06'] = 3;
  const strip = tracker.moodStrip(t, '2027-01-06', 35);
  assert.equal(strip.length, 35);
  assert.equal(strip[34].date, '2027-01-06');
  assert.deepEqual(tracker.moodAverage(strip), { avg: 4, days: 2 });
  const water = tracker.whatLiftsYou(t).find((x) => x.habit.id === 'h-water');
  assert.equal(water.withAvg, 5);
  assert.equal(water.withoutAvg, 3);

  // a saved tracker keeps its data when the plan is rebuilt
  const again = tracker.ensureTracker(JSON.parse(JSON.stringify(t)), plan, baseRatings(), '2027-03-01');
  assert.equal(again.goals[id].count, 3);
  assert.equal(again.startedAt, '2026-12-30');
  assert.equal(again.tasks.length, 2);
});

test('month grid starts on Monday and covers the whole month', () => {
  const weeks = tracker.monthGrid(2027, 1); // February 2027 starts on a Monday
  assert.equal(weeks[0][0].date, '2027-02-01');
  assert.equal(weeks.length, 4);
  const jan = tracker.monthGrid(2027, 0); // 1 Jan 2027 is a Friday
  assert.equal(jan[0][0].date, '2026-12-28');
  assert.equal(jan[0][4].date, '2027-01-01');
  assert.ok(jan.every((w) => w.length === 7));
  assert.ok(jan.flat().filter((d) => d.inMonth).length === 31);
});
