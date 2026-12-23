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
