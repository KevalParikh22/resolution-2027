(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('../data/presets.js')
    : (root.RP && root.RP.DATA);

  var MAX_TOTAL_ACTIONS = 20;
  var OWN_LIMIT_ERROR = 'You can have at most 20 actions in total. Remove some of your own actions or pick fewer suggested ones.';

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function cleanText(text, maxLen) {
    var str = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (maxLen && str.length > maxLen) {
      return str.slice(0, maxLen).trim();
    }
    return str;
  }

  function getDomainMap() {
    var map = {};
    for (var i = 0; i < DATA.DOMAINS.length; i++) {
      map[DATA.DOMAINS[i].id] = DATA.DOMAINS[i];
    }
    return map;
  }

  function getLabelMap(list) {
    var map = {};
    for (var i = 0; i < list.length; i++) {
      map[list[i].id] = list[i].label;
    }
    return map;
  }

  function findById(list, id) {
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function getStage(cfg, domain) {
    return findById(domain.stages, cfg && cfg.stageId) || domain.stages[0];
  }

  // Goals or obstacles that fit the chosen starting stage (e.g. no couple advice for single people).
  function forStage(list, stageId) {
    return list.filter(function (item) {
      return !item.forStages || item.forStages.indexOf(stageId) !== -1;
    });
  }

  function getFrictionIds(cfg, domain) {
    var frictions = domain && Array.isArray(domain.frictions) ? forStage(domain.frictions, getStage(cfg, domain).id) : [];
    var ids = [];
    var i;
    if (cfg && Array.isArray(cfg.frictionIds) && cfg.frictionIds.length) {
      for (i = 0; i < cfg.frictionIds.length; i++) {
        var id = cfg.frictionIds[i];
        if (findById(frictions, id) && ids.indexOf(id) === -1) {
          ids.push(id);
          if (ids.length === 2) return ids;
        }
      }
    }
    if (!ids.length && cfg && findById(frictions, cfg.frictionId)) {
      return [cfg.frictionId];
    }
    if (!ids.length && frictions.length) {
      return [frictions[0].id];
    }
    return ids;
  }

  function formatTrendLabel(y25, y26) {
    var a = clamp(Number(y25) || 3, 1, 5);
    var b = clamp(Number(y26) || 3, 1, 5);
    var diff = b - a;
    if (diff >= 1) return a + '/5 → ' + b + '/5 (better year)';
    if (diff <= -1) return a + '/5 → ' + b + '/5 (tougher year)';
    return a + '/5 → ' + b + '/5 (about the same)';
  }

  function getRating(domainRatings, domainId, fallback) {
    var entry = domainRatings && domainRatings[domainId];
    if (!entry) return { score: fallback || 6, trend: 'flat' };
    return {
      score: clamp(Number(entry.score) || fallback || 6, 1, 10),
      trend: entry.trend === 'slipped' || entry.trend === 'improved' ? entry.trend : 'flat'
    };
  }

  function recommendFocusDomains(domainRatings, maxCount) {
    var limit = clamp(Number(maxCount) || 4, 2, 4);
    var ranked = [];
    for (var i = 0; i < DATA.DOMAINS.length; i++) {
      var d = DATA.DOMAINS[i];
      var r = getRating(domainRatings, d.id, d.defaultScore);
      var trendBonus = r.trend === 'slipped' ? 6 : (r.trend === 'flat' ? 2 : -1);
      var optPenalty = d.optional ? -3 : 0;
      var leverage = (10 - r.score) * 2 + trendBonus + optPenalty;

      var reason;
      if (r.trend === 'slipped' && r.score <= 5) {
        reason = 'Low (' + r.score + '/10) & slipped in 2026';
      } else if (r.trend === 'slipped') {
        reason = 'Got worse in 2026 (' + r.score + '/10)';
      } else if (r.score <= 5) {
        reason = 'Biggest balance gap (' + r.score + '/10)';
      } else if (r.trend === 'flat') {
        reason = 'Flat at ' + r.score + '/10 — ready to lift';
      } else {
        reason = 'Score ' + r.score + '/10';
      }

      ranked.push({
        domainId: d.id,
        label: d.label,
        score: r.score,
        trend: r.trend,
        leverage: leverage,
        reason: reason,
        catalogIdx: i
      });
    }

    ranked.sort(function (a, b) {
      if (b.leverage !== a.leverage) return b.leverage - a.leverage;
      if (a.score !== b.score) return a.score - b.score;
      return a.catalogIdx - b.catalogIdx;
    });

    return ranked.slice(0, limit);
  }

  function computeBalanceStats(domainRatings, focusIds) {
    var focusSet = {};
    var i;
    for (i = 0; i < (focusIds || []).length; i++) {
      focusSet[focusIds[i]] = true;
    }

    var currentScores = {};
    var targetScores = {};
    var curSum = 0;
    var tgtSum = 0;

    for (i = 0; i < DATA.DOMAINS.length; i++) {
      var d = DATA.DOMAINS[i];
      var r = getRating(domainRatings, d.id, d.defaultScore);
      currentScores[d.id] = r.score;
      var boost = 0;
      if (focusSet[d.id]) {
        boost = r.score <= 4 ? 3 : (r.score <= 7 ? 2 : 1);
      }
      var target = clamp(r.score + boost, r.score, 10);
      targetScores[d.id] = target;
      curSum += r.score;
      tgtSum += target;
    }

    var count = DATA.DOMAINS.length || 1;
    var currentAvg = Math.round((curSum / count) * 10) / 10;
    var targetAvg = Math.round((tgtSum / count) * 10) / 10;

    return {
      currentScores: currentScores,
      targetScores: targetScores,
      currentAvg: currentAvg,
      targetAvg: targetAvg,
      deltaAvg: Math.round((targetAvg - currentAvg) * 10) / 10
    };
  }

  function validateAnswers(answers) {
    var byStep = { 1: [], 2: [], 3: [], 4: [] };
    var domainMap = getDomainMap();
    var focusIds = answers && Array.isArray(answers.focusDomainIds) ? answers.focusDomainIds : [];

    if (focusIds.length < 2) {
      byStep[2].push('Choose at least 2 domains (3–4 recommended for real focus).');
    } else if (focusIds.length > 4) {
      byStep[2].push('Cap your 2027 focus at 4 domains so every goal gets real traction.');
    }

    var configs = (answers && answers.domainConfigs) || {};
    for (var i = 0; i < focusIds.length; i++) {
      var id = focusIds[i];
      var d = domainMap[id];
      if (!d) {
        byStep[2].push('One selected domain is invalid.');
        continue;
      }
      var cfg = configs[id];
      if (!cfg || !findById(d.presets, cfg.presetId)) {
        if (!cfg || cfg.presetId !== 'custom' || !cleanText(cfg.targetText, 120)) {
          byStep[3].push('Choose a focus preset (or write a target) for ' + d.label + '.');
        }
      }
    }

    var target = Number(answers && answers.targetCount);
    if (isNaN(target) || target < 10 || target > 12) {
      byStep[4].push('Choose between 10 and 12 total priority points.');
    } else {
      var ownActions = Array.isArray(answers && answers.ownActions) ? answers.ownActions : [];
      var ownCount = 0;
      for (var j = 0; j < ownActions.length; j++) {
        if (ownActions[j] && cleanText(ownActions[j].headline, 160)) ownCount++;
      }
      if (ownCount > MAX_TOTAL_ACTIONS - target) {
        byStep[4].push(OWN_LIMIT_ERROR);
      }
    }

    var valid = byStep[1].length === 0 && byStep[2].length === 0 && byStep[3].length === 0 && byStep[4].length === 0;
    return { valid: valid, byStep: byStep };
  }

  function defaultTargetCount(focusCount) {
    if (focusCount === 4) return 12;
    if (focusCount === 3) return 10;
    return 10;
  }

  function recomputeTiers(items) {
    var n = items.length;
    var p1Count = n <= 10 ? 3 : 4;
    var p2Count = 4;
    var out = [];
    for (var i = 0; i < n; i++) {
      var tier = i < p1Count ? 'P1' : (i < p1Count + p2Count ? 'P2' : 'P3');
      var tierLabel = tier === 'P1' ? 'Must Do' : (tier === 'P2' ? 'Should Do' : 'Stretch & Sustain');
      var copy = {};
      for (var k in items[i]) {
        if (Object.prototype.hasOwnProperty.call(items[i], k)) {
          copy[k] = items[i][k];
        }
      }
      copy.rank = i + 1;
      copy.tier = tier;
      copy.tierLabel = tierLabel;
      out.push(copy);
    }
    return out;
  }

  function buildRoadmap(items) {
    var quarters = { Q1: [], Q2: [], Q3: [], Q4: [] };
    for (var i = 0; i < items.length; i++) {
      var q = quarters[items[i].quarter] ? items[i].quarter : 'Q1';
      quarters[q].push({
        id: items[i].id,
        rank: items[i].rank,
        tier: items[i].tier,
        domainLabel: items[i].domainLabel,
        headline: items[i].headline,
        metric: items[i].metric
      });
    }
    return quarters;
  }

  function computeTierCounts(items) {
    var counts = { P1: 0, P2: 0, P3: 0 };
    for (var i = 0; i < items.length; i++) {
      if (counts[items[i].tier] !== undefined) counts[items[i].tier]++;
    }
    return counts;
  }

  function balanceQuarters(items) {
    if (!Array.isArray(items) || items.length === 0) return [];
    var n = items.length;
    var base = Math.floor(n / 4);
    var extra = n % 4;
    var caps = [0, 0, 0, 0];
    var q;
    for (q = 0; q < 4; q++) {
      caps[q] = base + (q < extra ? 1 : 0);
    }
    var qRank = { Q1: 0, Q2: 1, Q3: 2, Q4: 3 };
    function kindRank(kind) {
      if (kind === 'guardrail' || kind === 'foundation') return 0;
      if (kind === 'milestone') return 2;
      return 1;
    }
    var indexes = [];
    for (var i = 0; i < n; i++) {
      indexes.push(i);
    }
    indexes.sort(function (a, b) {
      var qa = qRank[items[a].quarter];
      var qb = qRank[items[b].quarter];
      if (qa === undefined) qa = 0;
      if (qb === undefined) qb = 0;
      if (qa !== qb) return qa - qb;
      var ka = kindRank(items[a].kind);
      var kb = kindRank(items[b].kind);
      if (ka !== kb) return ka - kb;
      return a - b;
    });

    var assigned = [];
    for (var j = 0; j < n; j++) {
      assigned[j] = 'Q1';
    }
    var remaining = caps.slice();
    for (var p = 0; p < indexes.length; p++) {
      var idx = indexes[p];
      var nat = qRank[items[idx].quarter];
      if (nat === undefined) nat = 0;
      var placed = -1;
      for (q = nat; q < 4; q++) {
        if (remaining[q] > 0) {
          placed = q;
          break;
        }
      }
      if (placed === -1) {
        for (q = nat - 1; q >= 0; q--) {
          if (remaining[q] > 0) {
            placed = q;
            break;
          }
        }
      }
      if (placed === -1) {
        placed = 0;
      }
      remaining[placed]--;
      assigned[idx] = 'Q' + (placed + 1);
    }

    var out = [];
    for (var k = 0; k < n; k++) {
      var copy = {};
      var src = items[k];
      for (var key in src) {
        if (Object.prototype.hasOwnProperty.call(src, key)) {
          copy[key] = src[key];
        }
      }
      var natQ = src.quarter;
      if (qRank[natQ] === undefined) natQ = 'Q1';
      copy.naturalQuarter = natQ;
      copy.quarter = assigned[k];
      out.push(copy);
    }
    return out;
  }

  function weaveTarget(headline, targetText, kind, domainLabel) {
    var cleanTarget = cleanText(targetText, 90);
    if (!cleanTarget) return headline;
    if (kind === 'foundation') {
      return headline + ' (Target: ' + cleanTarget + '.)';
    }
    if (kind === 'milestone') {
      return 'Hit your ' + domainLabel.split(' ')[0] + ' target: ' + cleanTarget + '.';
    }
    return headline;
  }

  function generatePlan(rawAnswers) {
    var answers = rawAnswers || {};
    var validation = validateAnswers(answers);
    // Own actions are capped when merging, so an over-limit saved draft must not block plan generation.
    var coreErrors = validation.byStep[2].concat(validation.byStep[3], validation.byStep[4].filter(function (msg) {
      return msg !== OWN_LIMIT_ERROR;
    }));
    if (coreErrors.length) {
      throw new Error(coreErrors[0]);
    }

    var domainMap = getDomainMap();
    var strengthLabels = getLabelMap(DATA.STRENGTHS);
    var hoursLabels = getLabelMap(DATA.WEEKLY_HOURS);
    var themeLabels = getLabelMap(DATA.THEMES_2027);
    var blockerLabels = getLabelMap(DATA.OVERALL_BLOCKERS);

    var focusIds = answers.focusDomainIds.slice();
    var anchorId = focusIds.indexOf(answers.anchorDomainId) !== -1 ? answers.anchorDomainId : focusIds[0];
    var pace = answers.pace === 'ambitious' ? 'ambitious' : 'steady';
    var targetCount = clamp(Number(answers.targetCount) || defaultTargetCount(focusIds.length), 10, 12);
    var balance = computeBalanceStats(answers.domainRatings, focusIds);
    var recs = recommendFocusDomains(answers.domainRatings, DATA.DOMAINS.length);
    var recReasonMap = {};
    var i;
    for (i = 0; i < recs.length; i++) {
      recReasonMap[recs[i].domainId] = recs[i].reason;
    }

    var strengths = Array.isArray(answers.strengths) ? answers.strengths : [];
    var strengthSet = {};
    for (i = 0; i < strengths.length; i++) strengthSet[strengths[i]] = true;

    var resolvedStrengths = [];
    for (i = 0; i < strengths.length; i++) {
      if (strengthLabels[strengths[i]]) resolvedStrengths.push(strengthLabels[strengths[i]]);
    }

    var blockerIds = Array.isArray(answers.blockers) ? answers.blockers : [];
    var resolvedBlockers = [];
    for (i = 0; i < blockerIds.length; i++) {
      if (blockerLabels[blockerIds[i]]) resolvedBlockers.push(blockerLabels[blockerIds[i]]);
    }

    // Build concrete playbooks for each chosen focus domain
    var playbooks = [];
    for (i = 0; i < focusIds.length; i++) {
      var did = focusIds[i];
      var domain = domainMap[did];
      var cfg = (answers.domainConfigs && answers.domainConfigs[did]) || {};
      var rating = getRating(answers.domainRatings, did, domain.defaultScore);
      var stage = getStage(cfg, domain);
      var stagePresets = forStage(domain.presets, stage.id);
      var frictionList = getFrictionIds(cfg, domain).map(function (id) {
        return findById(domain.frictions, id);
      });
      var friction = frictionList[0];
      var preset = findById(stagePresets, cfg.presetId) || stagePresets[0];
      var isCustom = cfg.presetId === 'custom';
      var targetText = cleanText(cfg.targetText, 90);
      var isAnchor = did === anchorId;

      var matchedStrength = null;
      if (!isCustom && preset && Array.isArray(preset.strengthMatches)) {
        for (var s = 0; s < preset.strengthMatches.length; s++) {
          if (strengthSet[preset.strengthMatches[s]]) {
            matchedStrength = strengthLabels[preset.strengthMatches[s]];
            break;
          }
        }
      }

      var curScore = balance.currentScores[did];
      var tgtScore = balance.targetScores[did];
      var whyPicked = isAnchor
        ? '#1 Priority Anchor · ' + (recReasonMap[did] || ('Currently ' + curScore + '/10'))
        : (recReasonMap[did] || ('Selected at ' + curScore + '/10'));

      var stopDoingParts = [];
      var frictionLabels = [];
      for (var fi = 0; fi < frictionList.length; fi++) {
        stopDoingParts.push(frictionList[fi].stopDoing);
        frictionLabels.push(frictionList[fi].label);
      }
      var stopDoing = stopDoingParts.length ? stopDoingParts.join(' Also: ') : preset.stopDoing;
      var tacticalFix = friction ? friction.tacticalFix : preset.firstWeekMove;
      var successMetric = targetText || preset.successMetric;
      var firstWeekMove = isCustom && targetText
        ? 'Block your first 45-min calendar slot this week strictly for: ' + targetText + '.'
        : preset.firstWeekMove;

      var qPlan = isCustom && targetText
        ? {
            q1: 'Set your baseline and start a protected weekly block for: ' + targetText + '.',
            q2: 'Hit 50% progress or review what friction slowed you down and adjust.',
            q3: 'Keep execution steady through busy weeks using your 15-min minimum rule.',
            q4: 'Finalize ' + targetText + ' and lock in the sustainable habit for 2028.'
          }
        : preset.quarterPlan;

      var domainScore = (isAnchor ? 30 : 0) +
        (10 - curScore) * 4 +
        (rating.trend === 'slipped' ? 14 : (rating.trend === 'flat' ? 6 : 2)) +
        (matchedStrength ? 5 : 0);

      playbooks.push({
        domainId: did,
        domainLabel: domain.label,
        shortLabel: domain.shortLabel,
        tag: domain.tag,
        isAnchor: isAnchor,
        currentScore: curScore,
        targetScore: tgtScore,
        trend: rating.trend,
        stageLabel: stage.label,
        frictionLabel: frictionLabels.join(' + '),
        extraFriction: frictionList[1] || null,
        presetLabel: isCustom ? (targetText || 'Custom focus') : preset.label,
        targetText: targetText,
        whyText: cleanText(cfg.whyText, 120),
        whyPicked: whyPicked,
        stopDoing: stopDoing,
        tacticalFix: tacticalFix,
        successMetric: successMetric,
        firstWeekMove: firstWeekMove,
        quarterPlan: qPlan,
        matchedStrength: matchedStrength,
        domainScore: domainScore,
        presetRef: preset,
        isCustom: isCustom
      });
    }

    playbooks.sort(function (a, b) {
      if (b.domainScore !== a.domainScore) return b.domainScore - a.domainScore;
      return focusIds.indexOf(a.domainId) - focusIds.indexOf(b.domainId);
    });

    // Build concrete, non-generic 10-12 action pool
    var candidates = [];
    var usedHeadlines = {};

    function pushAction(item) {
      var key = item.headline.toLowerCase();
      if (usedHeadlines[key]) return false;
      usedHeadlines[key] = true;
      candidates.push(item);
      return true;
    }

    // Pull up to 3 tailored playbook actions per chosen domain
    for (i = 0; i < playbooks.length; i++) {
      var pb = playbooks[i];
      var sourceActions;
      if (pb.isCustom && pb.targetText) {
        sourceActions = [
          {
            id: 'cus-' + pb.domainId + '-1',
            quarter: 'Q1',
            kind: 'foundation',
            headline: 'Lock one recurring weekly calendar block strictly for "' + pb.targetText + '".',
            cadence: 'Weekly · Protected',
            metric: 'Consistent Q1 start'
          },
          {
            id: 'cus-' + pb.domainId + '-2',
            quarter: 'Q2',
            kind: 'execution',
            headline: pb.tacticalFix,
            cadence: 'Q2 · Friction fix',
            metric: 'Removes: ' + pb.frictionLabel
          },
          {
            id: 'cus-' + pb.domainId + '-3',
            quarter: 'Q4',
            kind: 'milestone',
            headline: 'Complete your target: ' + pb.targetText + '.',
            cadence: pace === 'ambitious' ? 'Q3 target' : 'Q4 target',
            metric: pb.targetText
          }
        ];
      } else {
        sourceActions = pb.presetRef.actions.slice();
      }

      for (var a = 0; a < sourceActions.length; a++) {
        var act = sourceActions[a];
        var headline = pb.isCustom
          ? act.headline
          : weaveTarget(act.headline, pb.targetText, act.kind, pb.shortLabel);
        var kindBoost = act.kind === 'foundation' ? 12 : (act.kind === 'execution' ? 6 : 2);
        var whyLine = act.kind === 'foundation'
          ? 'Fixes friction: ' + pb.frictionLabel + (pb.matchedStrength ? ' · Fits: ' + pb.matchedStrength : '')
          : (act.kind === 'execution'
            ? 'Stage: ' + pb.stageLabel + ' · ' + pb.tacticalFix
            : 'Target: ' + pb.successMetric);

        pushAction({
          id: act.id,
          domainId: pb.domainId,
          domainLabel: pb.shortLabel,
          domainFullLabel: pb.domainLabel,
          tag: pb.tag,
          quarter: act.quarter || (a === 0 ? 'Q1' : (a === 1 ? 'Q2' : 'Q4')),
          kind: act.kind,
          headline: headline,
          cadence: act.cadence,
          metric: act.metric,
          whyItFits: whyLine,
          isGuardrail: false,
          score: pb.domainScore + kindBoost
        });
      }

      if (pb.extraFriction) {
        pushAction({
          id: 'fix2-' + pb.domainId,
          domainId: pb.domainId,
          domainLabel: pb.shortLabel,
          domainFullLabel: pb.domainLabel,
          tag: pb.tag,
          quarter: 'Q2',
          kind: 'execution',
          headline: pb.extraFriction.tacticalFix,
          cadence: 'Friction rule',
          metric: 'Stops: ' + pb.extraFriction.label,
          whyItFits: 'Stop doing: ' + pb.extraFriction.stopDoing,
          isGuardrail: false,
          score: pb.domainScore - 2
        });
      }
    }

    // Add targeted friction fix / overall blocker guardrails when slots remain (e.g. 2 or 3 domains)
    for (i = 0; i < blockerIds.length && candidates.length < targetCount; i++) {
      var bObj = findById(DATA.OVERALL_BLOCKERS, blockerIds[i]);
      if (bObj && bObj.guardrail) {
        pushAction({
          id: 'grd-' + bObj.id,
          domainId: 'guardrail',
          domainLabel: bObj.guardrail.domainLabel,
          domainFullLabel: bObj.guardrail.domainLabel,
          tag: 'RULE',
          quarter: bObj.guardrail.quarter,
          kind: 'guardrail',
          headline: bObj.guardrail.headline,
          cadence: bObj.guardrail.cadence,
          metric: bObj.guardrail.metric,
          whyItFits: bObj.guardrail.why,
          isGuardrail: true,
          score: playbooks[0].domainScore - 4 - i * 3
        });
      }
    }

    // If still below targetCount (e.g. 2 domains selected with no blockers), add concrete friction fixes per playbook
    for (i = 0; i < playbooks.length && candidates.length < targetCount; i++) {
      var pFix = playbooks[i];
      pushAction({
        id: 'fix-' + pFix.domainId,
        domainId: pFix.domainId,
        domainLabel: pFix.shortLabel,
        domainFullLabel: pFix.domainLabel,
        tag: pFix.tag,
        quarter: 'Q2',
        kind: 'execution',
        headline: pFix.tacticalFix,
        cadence: 'Friction rule',
        metric: 'Stops: ' + pFix.frictionLabel,
        whyItFits: 'Stop doing: ' + pFix.stopDoing,
        isGuardrail: false,
        score: pFix.domainScore - 8
      });
    }

    // If user chose 2 domains and we still need up to 10, pull top remaining guardrails
    for (i = 0; i < DATA.OVERALL_BLOCKERS.length && candidates.length < targetCount; i++) {
      var fallbackB = DATA.OVERALL_BLOCKERS[i];
      pushAction({
        id: 'grd-fb-' + fallbackB.id,
        domainId: 'guardrail',
        domainLabel: fallbackB.guardrail.domainLabel,
        domainFullLabel: fallbackB.guardrail.domainLabel,
        tag: 'RULE',
        quarter: fallbackB.guardrail.quarter,
        kind: 'guardrail',
        headline: fallbackB.guardrail.headline,
        cadence: fallbackB.guardrail.cadence,
        metric: fallbackB.guardrail.metric,
        whyItFits: fallbackB.guardrail.why,
        isGuardrail: true,
        score: 12 - i
      });
    }

    // Sort deterministically: score desc, then Q1 -> Q4 order
    var qRank = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 };
    candidates.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (qRank[a.quarter] || 1) - (qRank[b.quarter] || 1);
    });

    var finalItems = balanceQuarters(candidates.slice(0, targetCount));
    var ownActions = Array.isArray(answers.ownActions) ? answers.ownActions : [];
    var ownAllowed = MAX_TOTAL_ACTIONS - targetCount;
    var ownAdded = 0;
    for (i = 0; i < ownActions.length && ownAdded < ownAllowed; i++) {
      var own = ownActions[i];
      if (!own) continue;
      var ownHeadline = cleanText(own.headline, 160);
      if (!ownHeadline) continue;
      var ownDomain = focusIds.indexOf(own.domainId) !== -1 ? domainMap[own.domainId] : null;
      var ownQuarter = (own.quarter === 'Q1' || own.quarter === 'Q2' || own.quarter === 'Q3' || own.quarter === 'Q4')
        ? own.quarter
        : 'Q1';
      finalItems.push({
        id: own.id || ('own-' + i),
        domainId: own.domainId,
        domainLabel: ownDomain ? ownDomain.shortLabel : 'Personal',
        domainFullLabel: ownDomain ? ownDomain.label : 'Personal',
        tag: ownDomain ? ownDomain.tag : 'OWN',
        quarter: ownQuarter,
        kind: 'own',
        headline: ownHeadline,
        cadence: 'Your own action',
        metric: 'Done by end of ' + ownQuarter,
        whyItFits: 'Added by you',
        isGuardrail: false,
        isOwn: true,
        score: 0
      });
      ownAdded++;
    }
    finalItems = recomputeTiers(finalItems);
    var tierCounts = computeTierCounts(finalItems);
    var roadmap = buildRoadmap(finalItems);
    var themeText = cleanText(answers.customTheme, 60) || themeLabels[answers.theme] || 'Build & Compound';

    var wheelRows = [];
    for (i = 0; i < DATA.DOMAINS.length; i++) {
      var dom = DATA.DOMAINS[i];
      var r = getRating(answers.domainRatings, dom.id, dom.defaultScore);
      wheelRows.push({
        domainId: dom.id,
        label: dom.label,
        shortLabel: dom.shortLabel,
        current: r.score,
        trend: r.trend,
        target: balance.targetScores[dom.id],
        isFocus: focusIds.indexOf(dom.id) !== -1
      });
    }

    return {
      meta: {
        year: 2027,
        userName: cleanText(answers.userName, 40),
        theme: themeText,
        pace: pace === 'ambitious' ? 'Ambitious' : 'Steady',
        weeklyHours: hoursLabels[answers.weeklyHours] || '6–9 hrs / week',
        focusCount: focusIds.length,
        anchorDomainId: anchorId,
        anchorLabel: domainMap[anchorId] ? domainMap[anchorId].label : '',
        targetCount: finalItems.length,
        generatedAt: new Date().toISOString().slice(0, 10)
      },
      balance: balance,
      wheelRows: wheelRows,
      foundation: {
        haveNote: cleanText(answers.haveNote, 180) || (hoursLabels[answers.weeklyHours] || '6–9 hrs / week') + ' weekly capacity',
        strengths: resolvedStrengths,
        reflection: formatTrendLabel(answers.year2025Rating, answers.year2026Rating),
        blockers: resolvedBlockers,
        horizonNote: cleanText(answers.horizonNote, 180),
        topStopDoing: playbooks[0] ? playbooks[0].stopDoing : ''
      },
      playbooks: playbooks,
      roadmap: roadmap,
      items: finalItems,
      tierCounts: tierCounts
    };
  }

  var planner = {
    recommendFocusDomains: recommendFocusDomains,
    computeBalanceStats: computeBalanceStats,
    defaultTargetCount: defaultTargetCount,
    validateAnswers: validateAnswers,
    generatePlan: generatePlan,
    recomputeTiers: recomputeTiers,
    computeTierCounts: computeTierCounts,
    buildRoadmap: buildRoadmap,
    balanceQuarters: balanceQuarters,
    forStage: forStage,
    getFrictionIds: getFrictionIds,
    MAX_TOTAL_ACTIONS: MAX_TOTAL_ACTIONS,
    formatTrendLabel: formatTrendLabel,
    cleanText: cleanText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = planner;
  } else {
    root.RP = root.RP || {};
    root.RP.planner = planner;
  }
})(typeof window !== 'undefined' ? window : globalThis);
