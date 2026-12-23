(function (root) {
  'use strict';

  function joinClean(arr, fallback) {
    if (!Array.isArray(arr) || arr.length === 0) return fallback;
    return arr.filter(Boolean).join(', ');
  }

  function formatPlaybookBullets(playbooks) {
    var lines = [];
    for (var i = 0; i < playbooks.length; i++) {
      var pb = playbooks[i];
      var prefix = pb.isAnchor ? '★ #1 Priority — ' : '';
      lines.push(
        '- ' + prefix + pb.domainLabel + ' (' + pb.currentScore + '/10 → ' + pb.targetScore + '/10, ' + pb.stageLabel + '): ' +
        pb.presetLabel +
        (pb.targetText ? ' | Specific target: ' + pb.targetText : '') +
        (pb.whyText ? ' | Why it matters to me: ' + pb.whyText : '') +
        ' | Stop doing: ' + pb.stopDoing +
        ' | Success looks like: ' + pb.successMetric
      );
    }
    return lines.join('\n');
  }

  function formatPriorityBullets(items) {
    var lines = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      lines.push(
        it.rank + '. [' + it.tier + ' · ' + it.domainLabel + ' · ' + it.quarter + '] ' +
        it.headline + ' (Goal: ' + it.metric + ')'
      );
    }
    return lines.join('\n');
  }

  function buildContextPrompt(plan) {
    var f = plan.foundation || {};
    var strengths = joinClean(f.strengths, 'steady focus');
    var blockers = joinClean(f.blockers, 'losing focus when busy');
    var owner = plan.meta.userName ? plan.meta.userName + '\'s' : 'my';
    var ownerCap = plan.meta.userName ? plan.meta.userName + '\'s' : 'My';
    var lines = [
      'You are ' + owner + ' practical 2027 planning assistant. Keep advice concise, specific, and realistic — no long lectures or generic motivation.',
      '',
      ownerCap + ' 2027 snapshot:',
      '- Theme: ' + plan.meta.theme + ' (' + plan.meta.pace + ' pace, ' + plan.meta.weeklyHours + ')',
      '- Life balance goal: ' + plan.balance.currentAvg + '/10 → ' + plan.balance.targetAvg + '/10',
      '- What I already have: ' + (f.haveNote || plan.meta.weeklyHours),
      '- What I am good at: ' + strengths,
      '- 2025 → 2026: ' + (f.reflection || 'Steady'),
      '- What usually slows me down: ' + blockers,
      (f.horizonNote ? '- Where I want to be by 2029: ' + f.horizonNote : null),
      '',
      'My focus areas for 2027:',
      formatPlaybookBullets(plan.playbooks || []),
      '',
      'Rules for helping me:',
      '1. Always fit suggestions inside ' + plan.meta.weeklyHours + '.',
      '2. Prioritize my #1 focus (' + plan.meta.anchorLabel + ') when trade-offs appear.',
      '3. Remind me of my "Stop doing" rules instead of adding new goals.',
      '4. Reply with clear steps, numbers, or next actions I can finish this week.',
      '',
      'Confirm you have my context in 3 short bullets and tell me the single best move to focus on first.'
    ];
    return lines.filter(function (l) { return l !== null; }).join('\n');
  }

  function buildWeeklyPrompt(plan) {
    var f = plan.foundation || {};
    var p1Items = (plan.items || []).filter(function (it) { return it.tier === 'P1'; });
    var owner = plan.meta.userName ? plan.meta.userName + '\'s' : 'my';
    var lines = [
      'Run a quick Sunday check-in for ' + owner + ' 2027 plan (' + plan.meta.theme + ').',
      'Time I have this coming week: ' + plan.meta.weeklyHours + ' (' + plan.meta.pace + ' pace).',
      'Main blocker to watch for: ' + joinClean(f.blockers, 'overcommitting') + '.',
      '',
      'My top P1 priorities:',
      formatPriorityBullets(p1Items.length ? p1Items : (plan.items || []).slice(0, 4)),
      '',
      'Ask me 3 short questions about how this past week went — one at a time or together — covering:',
      '1. What actually got done',
      '2. Where I slipped or felt stuck',
      '3. How realistic next week\'s schedule looks',
      '',
      'After I reply, give me:',
      '- Exactly 3 concrete moves for next week (each under 60 min or a simple daily habit)',
      '- 1 thing to ignore or pause so I stay focused',
      '- Keep the whole reply under 15 lines.'
    ];
    return lines.join('\n');
  }

  function buildResearchPrompt(plan, pb) {
    var f = plan.foundation || {};
    var targetLine = pb.targetText || pb.successMetric;
    var lines = [
      'Help me build a concrete, realistic action plan for my 2027 goal in ' + pb.domainLabel + '.',
      '',
      'My exact situation:',
      '- Main goal: ' + pb.presetLabel,
      '- Specific target: ' + targetLine,
      (pb.whyText ? '- Why it matters to me: ' + pb.whyText : null),
      '- Where I am today: ' + pb.stageLabel + ' (rated ' + pb.currentScore + '/10 → aiming for ' + pb.targetScore + '/10)',
      '- What usually gets in my way: ' + pb.frictionLabel,
      '- Stop doing: ' + pb.stopDoing,
      '- Weekly time available across my whole plan: ' + plan.meta.weeklyHours,
      '- My strengths: ' + joinClean(f.strengths, 'consistency'),
      '',
      'Please research and give me:',
      '1. The best proven approach for someone at my exact starting stage (skip beginner fluff I do not need).',
      '2. A clear 90-day starter schedule broken down by week or month.',
      '3. 2–3 concrete, trustworthy resources, tools, or benchmarks worth using right now.',
      '4. The top 2 mistakes people make when chasing this goal and how I can avoid them.',
      '',
      'Keep everything practical, concise, and tailored to my weekly time limit.'
    ];
    return lines.filter(function (l) { return l !== null; }).join('\n');
  }

  function buildBusyWeekPrompt(plan) {
    var f = plan.foundation || {};
    var lines = [
      'This week is unusually busy and my energy is low. Help me protect momentum on my 2027 plan without burning out or quitting.',
      '',
      'My #1 priority: ' + plan.meta.anchorLabel,
      'My focus goals:',
      formatPlaybookBullets(plan.playbooks || []),
      '',
      'What usually breaks my streak: ' + joinClean(f.blockers, 'trying to do too much on bad weeks'),
      '',
      'Please give me:',
      '1. A bare-minimum 15-minute version for each focus area so I keep the streak alive.',
      '2. Which tasks I should safely skip or push to next week without guilt.',
      '3. One simple rule to restart cleanly next Monday.',
      '',
      'Keep the tone calm and the reply short (under 12 lines).'
    ];
    return lines.join('\n');
  }

  function buildQuarterlyPrompt(plan) {
    var lines = [
      'Help me run an end-of-quarter reset for my 2027 plan (' + plan.meta.theme + ').',
      'Target life balance: ' + plan.balance.currentAvg + '/10 → ' + plan.balance.targetAvg + '/10.',
      '',
      'My planned priorities by quarter:',
      formatPriorityBullets(plan.items || []),
      '',
      'Guide me through a quick 15-minute review:',
      '1. Ask me to score each of my ' + plan.meta.focusCount + ' focus areas (1–10) right now.',
      '2. Ask which 2 actions worked well and which 1 dragged or felt unrealistic.',
      '3. Based on my answers, tell me what to keep, what to simplify, and my exact top 3 priorities for next quarter.',
      '',
      'Do not suggest adding extra domains unless one of my current ones is clearly finished.'
    ];
    return lines.join('\n');
  }

  function buildPrompts(plan) {
    if (!plan || !plan.meta || !Array.isArray(plan.playbooks)) {
      return [];
    }

    var researchByDomain = [];
    for (var i = 0; i < plan.playbooks.length; i++) {
      var pb = plan.playbooks[i];
      researchByDomain.push({
        domainId: pb.domainId,
        label: (pb.isAnchor ? '★ ' : '') + pb.shortLabel,
        domainLabel: pb.domainLabel,
        text: buildResearchPrompt(plan, pb)
      });
    }

    return [
      {
        id: 'context',
        label: 'AI Context',
        hint: 'Paste once into ChatGPT, a Claude Project, or a Gemini Gem so it knows your 2027 plan.',
        text: buildContextPrompt(plan)
      },
      {
        id: 'weekly',
        label: 'Weekly Check-In',
        hint: 'Paste every Sunday for 3 focused moves for the week ahead.',
        text: buildWeeklyPrompt(plan)
      },
      {
        id: 'research',
        label: 'Research Goal',
        hint: 'Pick a focus area to get a tailored 90-day plan, resources, and mistakes to avoid.',
        byDomain: researchByDomain,
        text: researchByDomain[0] ? researchByDomain[0].text : ''
      },
      {
        id: 'busy',
        label: 'Busy Week',
        hint: 'Use when life gets chaotic so you shrink the plan instead of quitting.',
        text: buildBusyWeekPrompt(plan)
      },
      {
        id: 'quarterly',
        label: 'Quarterly Reset',
        hint: 'Use at the end of Q1, Q2, Q3, or Q4 to adjust based on real progress.',
        text: buildQuarterlyPrompt(plan)
      }
    ];
  }

  var prompts = {
    buildPrompts: buildPrompts
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = prompts;
  } else {
    root.RP = root.RP || {};
    root.RP.prompts = prompts;
  }
})(typeof window !== 'undefined' ? window : globalThis);
