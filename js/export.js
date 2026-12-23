(function (root) {
  'use strict';

  var promptsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./prompts.js')
    : (root.RP && root.RP.prompts);

  function escapeMd(text) {
    return String(text == null ? '' : text)
      .replace(/\r?\n+/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/([*_`\[\]<>])/g, '\\$1')
      .replace(/^(\s*)(#+)/gm, '$1\\$2')
      .trim();
  }

  function toMarkdown(plan) {
    if (!plan || !plan.meta || !Array.isArray(plan.items)) {
      return '';
    }

    var planHeading = plan.meta.userName
      ? escapeMd(plan.meta.userName) + '\'s 2027 Plan — ' + escapeMd(plan.meta.theme)
      : '2027 Plan — ' + escapeMd(plan.meta.theme);
    var lines = [];
    lines.push('# ' + planHeading);
    lines.push('');
    lines.push(
      'Generated: ' + escapeMd(plan.meta.generatedAt) +
      ' | Life Balance: ' + plan.balance.currentAvg + '/10 → ' + plan.balance.targetAvg + '/10' +
      ' | Focus Domains: ' + plan.meta.focusCount +
      ' | Pace: ' + escapeMd(plan.meta.pace) +
      ' | Capacity: ' + escapeMd(plan.meta.weeklyHours)
    );
    lines.push('');

    // Wheel of Life table
    if (Array.isArray(plan.wheelRows) && plan.wheelRows.length) {
      lines.push('## Wheel of Life (2026 vs 2027 Target)');
      lines.push('');
      lines.push('| Domain | 2026 | Trend | 2027 Target | Focus |');
      lines.push('| --- | :---: | :---: | :---: | :---: |');
      for (var w = 0; w < plan.wheelRows.length; w++) {
        var row = plan.wheelRows[w];
        lines.push(
          '| ' + escapeMd(row.label) +
          ' | ' + row.current + '/10' +
          ' | ' + escapeMd(row.trend) +
          ' | ' + row.target + '/10' +
          ' | ' + (row.isFocus ? 'Yes' : '—') + ' |'
        );
      }
      lines.push('');
    }

    // Foundation snapshot
    var f = plan.foundation || {};
    lines.push('## Your 4 Anchors');
    lines.push('');
    lines.push('- **What I have:** ' + escapeMd(f.haveNote || plan.meta.weeklyHours));
    lines.push('- **What I am good at:** ' + (f.strengths && f.strengths.length ? f.strengths.map(escapeMd).join(', ') : 'Execution & focus'));
    lines.push('- **2025 → 2026:** ' + escapeMd(f.reflection || 'Steady'));
    lines.push('- **2027 & beyond:** ' + escapeMd(f.horizonNote || plan.meta.theme));
    lines.push('');

    // Domain Strategy Playbooks
    if (Array.isArray(plan.playbooks) && plan.playbooks.length) {
      lines.push('## Domain Strategy Playbooks');
      lines.push('');
      for (var p = 0; p < plan.playbooks.length; p++) {
        var pb = plan.playbooks[p];
        lines.push('### ' + (pb.isAnchor ? '★ ' : '') + escapeMd(pb.domainLabel) + ' — ' + escapeMd(pb.presetLabel));
        lines.push('- **Starting stage:** ' + escapeMd(pb.stageLabel) + ' (' + pb.currentScore + '/10 → ' + pb.targetScore + '/10)');
        if (pb.whyText) lines.push('- **Why it matters to me:** ' + escapeMd(pb.whyText));
        lines.push('- **Stop doing:** ' + escapeMd(pb.stopDoing));
        lines.push('- **Success metric:** ' + escapeMd(pb.successMetric));
        lines.push('- **First 7-day move:** ' + escapeMd(pb.firstWeekMove));
        lines.push('- **Quarterly path:** Q1: ' + escapeMd(pb.quarterPlan.q1) + ' | Q2: ' + escapeMd(pb.quarterPlan.q2) + ' | Q3: ' + escapeMd(pb.quarterPlan.q3) + ' | Q4: ' + escapeMd(pb.quarterPlan.q4));
        lines.push('');
      }
    }

    // Quarterly Roadmap
    if (plan.roadmap) {
      lines.push('## Q1–Q4 Roadmap');
      lines.push('');
      var qKeys = ['Q1', 'Q2', 'Q3', 'Q4'];
      for (var q = 0; q < qKeys.length; q++) {
        var key = qKeys[q];
        var group = plan.roadmap[key] || [];
        if (!group.length) continue;
        lines.push('**' + key + ':** ' + group.map(function (item) {
          return '#' + item.rank + ' [' + escapeMd(item.domainLabel) + '] ' + escapeMd(item.headline);
        }).join(' · '));
      }
      lines.push('');
    }

    // Priority Actions (10–12 points)
    lines.push('## 2027 Priority Actions (' + plan.items.length + ' Points)');
    lines.push('');
    var tiers = [
      { code: 'P1', heading: '### P1 — Must Do' },
      { code: 'P2', heading: '### P2 — Should Do' },
      { code: 'P3', heading: '### P3 — Stretch & Sustain' }
    ];
    for (var t = 0; t < tiers.length; t++) {
      var tGroup = plan.items.filter(function (it) { return it.tier === tiers[t].code; });
      if (!tGroup.length) continue;
      lines.push(tiers[t].heading);
      lines.push('');
      for (var g = 0; g < tGroup.length; g++) {
        var item = tGroup[g];
        lines.push(item.rank + '. **[' + escapeMd(item.domainLabel) + ' · ' + escapeMd(item.quarter) + ']** ' + escapeMd(item.headline));
        lines.push('   - *Metric:* ' + escapeMd(item.metric) + ' | *Guidance:* ' + escapeMd(item.whyItFits));
      }
      lines.push('');
    }

    // Personalized AI Prompts
    if (promptsMod && typeof promptsMod.buildPrompts === 'function') {
      var promptList = promptsMod.buildPrompts(plan);
      if (promptList.length) {
        lines.push('## AI Prompts');
        lines.push('');
        for (var pr = 0; pr < promptList.length; pr++) {
          var pObj = promptList[pr];
          lines.push('### ' + escapeMd(pObj.label));
          if (pObj.byDomain && pObj.byDomain.length) {
            for (var bd = 0; bd < pObj.byDomain.length; bd++) {
              var dp = pObj.byDomain[bd];
              lines.push('');
              lines.push('**' + escapeMd(dp.domainLabel) + '**');
              lines.push('```text');
              lines.push(dp.text);
              lines.push('```');
            }
          } else {
            lines.push('```text');
            lines.push(pObj.text);
            lines.push('```');
          }
          lines.push('');
        }
      }
    }

    return lines.join('\n').trim() + '\n';
  }

  function downloadMarkdown(plan, filename) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
    var md = toMarkdown(plan);
    var slugName = plan && plan.meta && plan.meta.userName
      ? plan.meta.userName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : '';
    var defaultName = slugName ? slugName + '-2027-plan.md' : '2027-plan.md';
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || defaultName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    return true;
  }

  function fallbackCopy(text) {
    if (typeof document === 'undefined') return false;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyMarkdown(plan) {
    var md = toMarkdown(plan);
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(md).then(
        function () { return true; },
        function () { return fallbackCopy(md); }
      );
    }
    return Promise.resolve(fallbackCopy(md));
  }

  var exportPlan = {
    escapeMd: escapeMd,
    toMarkdown: toMarkdown,
    downloadMarkdown: downloadMarkdown,
    copyMarkdown: copyMarkdown
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportPlan;
  } else {
    root.RP = root.RP || {};
    root.RP.exportPlan = exportPlan;
  }
})(typeof window !== 'undefined' ? window : globalThis);
