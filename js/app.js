(function (root) {
  'use strict';

  var DATA = root.RP && root.RP.DATA;
  var charts = root.RP && root.RP.charts;
  var planner = root.RP && root.RP.planner;
  var prompts = root.RP && root.RP.prompts;
  var exportPlan = root.RP && root.RP.exportPlan;
  var storage = root.RP && root.RP.storage;
  var trackerLib = root.RP && root.RP.tracker;

  // Daily pages that open once a plan exists (built in tracker-ui.js).
  var TRACK_VIEWS = [
    { id: 'today', label: 'Today', icon: '☀' },
    { id: 'goals', label: 'My goals', icon: '◎' },
    { id: 'month', label: 'Month', icon: '▦' },
    { id: 'reflect', label: 'Reflect', icon: '✎' }
  ];

  function isTrackView(view) {
    return TRACK_VIEWS.some(function (v) { return v.id === view; });
  }

  function todayKey() { return trackerLib.dateKey(new Date()); }

  var STEPS = [
    { id: 'pulse', num: 1, label: 'Your Year', short: 'Year' },
    { id: 'focus', num: 2, label: 'Pick Focus', short: 'Focus' },
    { id: 'calibrate', num: 3, label: 'Your Goals', short: 'Goals' },
    { id: 'reality', num: 4, label: 'Your Time', short: 'Time' }
  ];

  function infoTip(text) {
    return el('button', {
      type: 'button',
      className: 'tip no-print',
      'data-tip': text,
      'aria-label': text,
      'aria-expanded': 'false',
      text: '?',
      onClick: function (ev) {
        ev.stopPropagation();
        var btn = ev.currentTarget;
        var willOpen = !btn.classList.contains('is-open');
        var all = document.querySelectorAll('.tip.is-open');
        for (var i = 0; i < all.length; i++) {
          all[i].classList.remove('is-open');
          all[i].setAttribute('aria-expanded', 'false');
        }
        if (willOpen) {
          btn.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      }
    });
  }

  function brandPlanTitle() {
    var nm = planner.cleanText(state.answers && state.answers.userName, 40);
    return nm ? nm + '\'s 2027 Plan' : '2027 Plan';
  }

  function createDefaultRatings() {
    var map = {};
    for (var i = 0; i < DATA.DOMAINS.length; i++) {
      var d = DATA.DOMAINS[i];
      map[d.id] = { score: d.defaultScore || 6, trend: 'flat' };
    }
    return map;
  }

  function createDefaultDomainConfig(domain) {
    var stageId = domain.stages[0].id;
    var frictionId = planner.forStage(domain.frictions, stageId)[0].id;
    return {
      stageId: stageId,
      presetId: planner.forStage(domain.presets, stageId)[0].id,
      frictionId: frictionId,
      frictionIds: [frictionId],
      targetText: '',
      whyText: ''
    };
  }

  function createDefaultAnswers() {
    var ratings = createDefaultRatings();
    var recs = planner.recommendFocusDomains(ratings, 4);
    var focusIds = recs.map(function (r) { return r.domainId; });
    var configs = {};
    for (var i = 0; i < DATA.DOMAINS.length; i++) {
      configs[DATA.DOMAINS[i].id] = createDefaultDomainConfig(DATA.DOMAINS[i]);
    }
    return {
      userName: '',
      year2025Rating: 3,
      year2026Rating: 3,
      domainRatings: ratings,
      focusDomainIds: focusIds,
      anchorDomainId: focusIds[0],
      domainConfigs: configs,
      weeklyHours: '6-9',
      pace: 'steady',
      targetCount: planner.defaultTargetCount(focusIds.length),
      targetManuallySet: false,
      focusManuallySet: false,
      theme: 'build-compound',
      customTheme: '',
      strengths: [],
      blockers: [],
      ownActions: [],
      haveNote: '',
      horizonNote: ''
    };
  }

  var state = {
    view: 'step', // 'step' | 'dashboard'
    stepId: 'pulse',
    maxStepIndex: 0,
    activeCalibrateId: null,
    activePlaybookId: null,
    activePromptId: 'context',
    activePromptDomainId: null,
    tierFilter: 'ALL',
    domainFilter: 'ALL',
    answers: createDefaultAnswers(),
    plan: null,
    tracker: null,
    selectedDate: null,
    monthCursor: null,
    goalEditId: null,
    editingItemId: null,
    editingText: '',
    ownDraft: '',
    ownDomainDraft: 'general',
    ownQuarterDraft: 'Q1',
    errors: []
  };

  var refs = {
    sidebar: null,
    mobileHeader: null,
    root: null,
    modalBackdrop: null,
    modalTitle: null,
    modalBody: null,
    modalFooter: null,
    modalClose: null,
    toastRegion: null
  };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var key in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
        var val = attrs[key];
        if (val === undefined || val === null || val === false) continue;
        if (key === 'className') node.className = val;
        else if (key === 'text') node.textContent = String(val);
        else if (key === 'checked' || key === 'disabled' || key === 'hidden' || key === 'selected') {
          node[key] = Boolean(val);
        } else if (key.indexOf('on') === 0 && typeof val === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else {
          node.setAttribute(key, String(val));
        }
      }
    }
    if (children !== undefined && children !== null) {
      if (!Array.isArray(children)) children = [children];
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        if (child === undefined || child === null || child === false) continue;
        if (typeof child === 'string' || typeof child === 'number') {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      }
    }
    return node;
  }

  function stepIndexOf(id) {
    for (var i = 0; i < STEPS.length; i++) {
      if (STEPS[i].id === id) return i;
    }
    return 0;
  }

  function getDomain(id) {
    for (var i = 0; i < DATA.DOMAINS.length; i++) {
      if (DATA.DOMAINS[i].id === id) return DATA.DOMAINS[i];
    }
    return null;
  }

  // Puts a group heading (Work, Relationships, Health, Fun) before each group's first item.
  function withGroupHeads(nodes) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var g = DATA.DOMAINS[i].group;
      if (g && (i === 0 || DATA.DOMAINS[i - 1].group !== g)) {
        out.push(el('div', { className: 'area-group-head', text: g }));
      }
      out.push(nodes[i]);
    }
    return out;
  }

  // Replaces a goal or obstacles that do not fit the chosen starting stage.
  function fitChoicesToStage(cfg, d) {
    var presets = planner.forStage(d.presets, cfg.stageId);
    if (cfg.presetId !== 'custom' && !presets.some(function (p) { return p.id === cfg.presetId; })) cfg.presetId = presets[0].id;
    cfg.frictionIds = planner.getFrictionIds(cfg, d);
    cfg.frictionId = cfg.frictionIds[0];
  }

  // Drops areas that no longer exist (e.g. Home) and choices that moved to another area.
  function migrateAnswers(a) {
    var valid = function (id) { return Boolean(getDomain(id)); };
    a.focusDomainIds = a.focusDomainIds.filter(valid);
    if (!valid(a.anchorDomainId)) a.anchorDomainId = a.focusDomainIds[0];
    a.ownActions = a.ownActions.map(function (act) {
      if (act && act.domainId && act.domainId !== 'general' && !valid(act.domainId)) act.domainId = 'general';
      return act;
    });
    for (var id in a.domainConfigs) {
      if (!Object.prototype.hasOwnProperty.call(a.domainConfigs, id)) continue;
      var d = getDomain(id);
      var cfg = a.domainConfigs[id];
      if (!d || !cfg) { delete a.domainConfigs[id]; continue; }
      if (!d.stages.some(function (st) { return st.id === cfg.stageId; })) cfg.stageId = d.stages[0].id;
      fitChoicesToStage(cfg, d);
    }
    return a;
  }

  function ensureDomainConfig(domainId) {
    if (!state.answers.domainConfigs[domainId]) {
      var d = getDomain(domainId);
      if (d) state.answers.domainConfigs[domainId] = createDefaultDomainConfig(d);
    }
    return state.answers.domainConfigs[domainId];
  }

  function showToast(msg) {
    if (!refs.toastRegion) return;
    var node = el('div', { className: 'toast', text: msg });
    refs.toastRegion.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 2400);
  }

  function openModal(title, bodyNodes, footerNodes) {
    refs.modalTitle.textContent = title;
    refs.modalBody.innerHTML = '';
    refs.modalFooter.innerHTML = '';
    bodyNodes.forEach(function (n) { refs.modalBody.appendChild(n); });
    footerNodes.forEach(function (n) { refs.modalFooter.appendChild(n); });
    refs.modalBackdrop.hidden = false;
    refs.modalClose.focus();
  }

  function closeModal() {
    refs.modalBackdrop.hidden = true;
  }

  function persist() {
    storage.saveState({
      view: state.view,
      stepId: state.stepId,
      maxStepIndex: state.maxStepIndex,
      answers: state.answers,
      plan: state.plan,
      tracker: state.tracker
    });
  }

  function resetAll() {
    openModal(
      'Start over?',
      [el('p', { text: 'This clears your current ratings, goals, and 2027 plan from this browser.' })],
      [
        el('button', { type: 'button', className: 'btn', text: 'Cancel', onClick: closeModal }),
        el('button', {
          type: 'button',
          className: 'btn btn-danger',
          text: 'Clear & Reset',
          onClick: function () {
            closeModal();
            storage.clearState();
            state.answers = createDefaultAnswers();
            state.plan = null;
            state.tracker = null;
            state.view = 'step';
            state.stepId = 'pulse';
            state.maxStepIndex = 0;
            state.activeCalibrateId = null;
            state.activePlaybookId = null;
            state.tierFilter = 'ALL';
            state.domainFilter = 'ALL';
            state.editingItemId = null;
            state.ownDraft = '';
            state.ownDomainDraft = 'general';
            state.ownQuarterDraft = 'Q1';
            state.errors = [];
            persist();
            render();
            window.scrollTo({ top: 0, behavior: 'auto' });
            showToast('Workspace reset.');
          }
        })
      ]
    );
  }

  function goToStep(stepId) {
    var idx = stepIndexOf(stepId);
    state.view = 'step';
    state.stepId = STEPS[idx].id;
    if (idx > state.maxStepIndex) state.maxStepIndex = idx;
    state.errors = [];
    persist();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function celebrate() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var colors = ['#D4AF37', '#E2C25A', '#1D3461', '#FFFFFF', '#C2410C'];
    var layer = el('div', { className: 'confetti-layer', 'aria-hidden': 'true' });
    for (var i = 0; i < 48; i++) {
      layer.appendChild(el('span', {
        className: 'confetti-piece',
        style: 'left:' + Math.round(Math.random() * 100) + '%; background:' + colors[i % colors.length] +
          '; animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's; transform: rotate(' + Math.round(Math.random() * 360) + 'deg);'
      }));
    }
    document.body.appendChild(layer);
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 3200);
  }

  function buildDashboardAndShow() {
    var check = planner.validateAnswers(state.answers);
    if (!check.valid) {
      state.errors = check.byStep[2].concat(check.byStep[3], check.byStep[4]);
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    state.plan = planner.generatePlan(state.answers);
    state.tracker = trackerLib.ensureTracker(state.tracker, state.plan, state.answers.domainRatings, todayKey());
    state.activePlaybookId = state.plan.playbooks[0] ? state.plan.playbooks[0].domainId : null;
    state.tierFilter = 'ALL';
    state.domainFilter = 'ALL';
    state.view = 'dashboard';
    state.editingItemId = null;
    state.errors = [];
    persist();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast('Your 2027 plan is ready (' + state.plan.items.length + ' priorities).');
    celebrate();
  }

  function showView(view) {
    if (!state.plan) return;
    state.view = view;
    state.goalEditId = null;
    persist();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toggleValue(arr, value, maxCount) {
    var idx = arr.indexOf(value);
    if (idx !== -1) {
      arr.splice(idx, 1);
      return true;
    }
    if (maxCount && arr.length >= maxCount) {
      showToast('Pick up to ' + maxCount + ' so focus stays sharp.');
      return false;
    }
    arr.push(value);
    return true;
  }

  function renderSidebarAndMobile() {
    var curIdx = (state.view === 'dashboard' || isTrackView(state.view)) ? STEPS.length : stepIndexOf(state.stepId);

    // Desktop Sidebar
    refs.sidebar.innerHTML = '';
    refs.sidebar.appendChild(el('button', {
      type: 'button',
      className: 'brand-btn',
      'aria-label': 'Open the welcome screen',
      onClick: function () { state.view = 'welcome'; render(); window.scrollTo({ top: 0, behavior: 'auto' }); }
    }, [
      el('span', { className: 'brand-mark', text: '27' }),
      el('span', { className: 'brand-copy' }, [
        el('strong', { text: brandPlanTitle() }),
        el('span', { text: 'Personal resolution guide' })
      ])
    ]));

    var navItems = STEPS.map(function (st, idx) {
      var isActive = state.view === 'step' && state.stepId === st.id;
      var isDone = idx < curIdx;
      var enabled = idx <= Math.max(state.maxStepIndex, state.plan ? 3 : 0);
      return el('button', {
        type: 'button',
        className: 'sb-nav-item' + (isActive ? ' is-active' : (isDone ? ' is-done' : '')),
        disabled: !enabled,
        'aria-current': isActive ? 'step' : null,
        onClick: function () { if (enabled) goToStep(st.id); }
      }, [
        el('span', { className: 'sb-step-dot', text: isDone && !isActive ? '✓' : st.num }),
        st.label
      ]);
    });

    navItems.push(el('button', {
      type: 'button',
      className: 'sb-nav-item' + (state.view === 'dashboard' ? ' is-active' : ''),
      disabled: !state.plan,
      onClick: function () {
        if (state.plan) {
          state.view = 'dashboard';
          persist();
          render();
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    }, [
      el('span', { className: 'sb-step-dot', text: '★' }),
      'Your 2027 Plan'
    ]));

    refs.sidebar.appendChild(el('div', {}, [
      el('div', { className: 'sb-section-label', text: 'Steps' }),
      el('nav', { className: 'sb-nav' }, navItems)
    ]));

    refs.sidebar.appendChild(el('div', {}, [
      el('div', { className: 'sb-section-label', text: 'Every day' }),
      el('nav', { className: 'sb-nav' }, TRACK_VIEWS.map(function (v) {
        return el('button', {
          type: 'button',
          className: 'sb-nav-item' + (state.view === v.id ? ' is-active' : ''),
          disabled: !state.plan,
          'aria-current': state.view === v.id ? 'page' : null,
          onClick: function () { showView(v.id); }
        }, [el('span', { className: 'sb-step-dot', 'aria-hidden': 'true', text: v.icon }), v.label]);
      }))
    ]));

    // Live selected domains snapshot
    var focusIds = state.answers.focusDomainIds || [];
    if (focusIds.length) {
      refs.sidebar.appendChild(el('div', {}, [
        el('div', { className: 'sb-section-label', text: 'Selected Focus (' + focusIds.length + '/4)' }),
        el('div', { className: 'sb-focus-list' }, focusIds.map(function (id) {
          var d = getDomain(id);
          var r = state.answers.domainRatings[id] || { score: 6 };
          var isAnchor = state.answers.anchorDomainId === id;
          return el('div', { className: 'sb-focus-pill' }, [
            el('strong', { text: (isAnchor ? '★ ' : '') + (d ? d.shortLabel : id) }),
            el('span', { className: 'sb-focus-score tabular', text: r.score + '/10' })
          ]);
        }))
      ]));
    }

    var footerBtns = [];
    if (state.plan && state.view === 'dashboard') {
      footerBtns.push(el('button', {
        type: 'button',
        className: 'btn btn-primary btn-sm btn-full',
        text: 'Print / Save PDF',
        onClick: function () { window.print(); }
      }));
      footerBtns.push(el('button', {
        type: 'button',
        className: 'btn btn-sm btn-full',
        text: 'Download Markdown',
        onClick: function () {
          exportPlan.downloadMarkdown(state.plan);
          showToast('Downloaded 2027-strategy-dashboard.md');
        }
      }));
    }
    footerBtns.push(el('button', {
      type: 'button',
      className: 'btn btn-ghost btn-sm btn-full',
      text: 'Start Over',
      onClick: resetAll
    }));
    refs.sidebar.appendChild(el('div', { className: 'sb-footer' }, footerBtns));

    // Mobile Header
    refs.mobileHeader.innerHTML = '';
    refs.mobileHeader.appendChild(el('div', { className: 'mh-top' }, [
      el('button', {
        type: 'button',
        className: 'brand-btn',
        style: 'width:auto;',
        onClick: function () { goToStep('pulse'); }
      }, [
        el('span', { className: 'brand-mark', text: '27' }),
        el('strong', { style: 'font-size:0.95rem;', text: brandPlanTitle() })
      ]),
      el('button', { type: 'button', className: 'btn btn-ghost btn-sm', text: 'Start Over', onClick: resetAll })
    ]));
    var mhPills = STEPS.map(function (st, idx) {
      var active = state.view === 'step' && state.stepId === st.id;
      var enabled = idx <= Math.max(state.maxStepIndex, state.plan ? 3 : 0);
      return el('button', {
        type: 'button',
        className: 'mh-pill' + (active ? ' is-active' : ''),
        disabled: !enabled,
        text: st.num + '. ' + st.short,
        onClick: function () { if (enabled) goToStep(st.id); }
      });
    });
    if (state.plan) {
      mhPills.push(el('button', {
        type: 'button',
        className: 'mh-pill' + (state.view === 'dashboard' ? ' is-active' : ''),
        text: 'Plan',
        onClick: function () { showView('dashboard'); }
      }));
      TRACK_VIEWS.forEach(function (v) {
        mhPills.push(el('button', {
          type: 'button',
          className: 'mh-pill' + (state.view === v.id ? ' is-active' : ''),
          text: v.label,
          onClick: function () { showView(v.id); }
        }));
      });
    }
    var pillRow = el('div', { className: 'mh-steps' }, mhPills);
    refs.mobileHeader.appendChild(pillRow);
    // Keep the current page's pill visible in the scrolling row.
    var activePill = pillRow.querySelector('.mh-pill.is-active');
    if (activePill) {
      pillRow.scrollLeft += activePill.getBoundingClientRect().left - pillRow.getBoundingClientRect().left - 12;
    }
  }

  function renderErrors() {
    if (!state.errors || !state.errors.length) return null;
    return el('div', { className: 'alert alert-error', role: 'alert', text: state.errors.join(' ') });
  }

  /* ---- Step 1: Life Pulse + Live SVG Wheel of Life ---- */
  function renderPulseStep() {
    var radarContainer = el('div', { className: 'radar-wrap' });
    var avgNode = el('strong', { className: 'tabular' });

    function refreshLiveRadar() {
      var stats = planner.computeBalanceStats(state.answers.domainRatings, state.answers.focusDomainIds);
      radarContainer.innerHTML = '';
      radarContainer.appendChild(charts.renderWheelOfLife(DATA.DOMAINS, stats.currentScores, null, { size: 340, radius: 96, labelOffset: 28 }));
      avgNode.textContent = stats.currentAvg + ' / 10';
    }
    refreshLiveRadar();

    var rows = DATA.DOMAINS.map(function (domain) {
      var r = state.answers.domainRatings[domain.id] || { score: domain.defaultScore, trend: 'flat' };
      var valBadge = el('span', { className: 'slider-val tabular', text: r.score });
      var slider = el('input', {
        type: 'range',
        min: '1',
        max: '10',
        step: '1',
        value: String(r.score),
        className: 'range-input',
        'aria-label': domain.label + ' score out of 10',
        onInput: function (ev) {
          var v = Number(ev.target.value);
          state.answers.domainRatings[domain.id].score = v;
          valBadge.textContent = String(v);
          refreshLiveRadar();
          persist();
        },
        onChange: function () {
          syncSuggestedFocus();
          renderSidebarAndMobile();
          persist();
        }
      });

      var trendBtns = DATA.TRENDS.map(function (t) {
        return el('button', {
          type: 'button',
          className: 'trend-btn is-' + t.id + (r.trend === t.id ? ' is-active' : ''),
          title: t.label,
          'aria-label': domain.label + ' ' + t.label,
          text: t.symbol,
          onClick: function () {
            state.answers.domainRatings[domain.id].trend = t.id;
            persist();
            render();
          }
        });
      });

      return el('div', { className: 'slider-row' }, [
        el('div', { className: 'slider-name' }, [
          el('strong', { text: domain.shortLabel + (domain.optional ? ' (optional)' : '') }),
          el('span', { text: domain.label })
        ]),
        slider,
        valBadge,
        el('div', { className: 'trend-pills', role: 'group', 'aria-label': domain.label + ' 2026 trend' }, trendBtns)
      ]);
    });

    var greetingName = planner.cleanText(state.answers.userName, 40);
    var pulseTitleNode = el('span', { text: greetingName ? 'Hi ' + greetingName + ', how was your 2026?' : 'How was your 2026?' });
    var nameInput = el('input', {
      id: 'user-name-input',
      type: 'text',
      className: 'text-input',
      maxlength: '40',
      autocomplete: 'given-name',
      placeholder: 'e.g. Keval',
      value: state.answers.userName || '',
      onInput: function (ev) {
        state.answers.userName = ev.target.value;
        var nm = planner.cleanText(ev.target.value, 40);
        pulseTitleNode.textContent = nm ? 'Hi ' + nm + ', how was your 2026?' : 'How was your 2026?';
        var brandStrong = refs.sidebar.querySelector('.brand-copy strong');
        if (brandStrong) brandStrong.textContent = brandPlanTitle();
        var mobileStrong = refs.mobileHeader.querySelector('strong');
        if (mobileStrong) mobileStrong.textContent = brandPlanTitle();
        persist();
      }
    });

    return el('div', {}, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', {}, [pulseTitleNode, infoTip('Rate each area from 1 to 10, then tap ↓ got worse, → about the same, or ↑ got better in 2026.')]),
          el('p', { text: 'Be honest — your answers stay in this browser and only you see them. The areas that need you most will stand out.' })
        ])
      ]),
      el('div', { className: 'name-bar' }, [
        el('label', { for: 'user-name-input', text: 'Your name' }),
        nameInput,
        el('span', { className: 'name-bar-hint', text: 'Optional — personalizes your 2027 plan & AI prompts.' })
      ]),
      el('div', { className: 'pulse-grid' }, [
        el('section', { className: 'panel' }, [
          el('p', { className: 'pulse-question', text: 'Overall, how did each year feel? (1 = rough, 5 = great)' }),
          el('div', { className: 'year-pulse-bar' }, [
            el('div', { className: 'year-pair' }, [
              el('div', { className: 'year-group' }, [
                el('label', { text: '2025' }),
                el('div', { className: 'mini-scale' }, [1, 2, 3, 4, 5].map(function (n) {
                  return el('button', {
                    type: 'button',
                    className: 'mini-scale-btn' + (state.answers.year2025Rating === n ? ' is-active' : ''),
                    text: n,
                    onClick: function () {
                      state.answers.year2025Rating = n;
                      persist();
                      render();
                    }
                  });
                }))
              ]),
              el('div', { className: 'year-group' }, [
                el('label', { text: '2026' }),
                el('div', { className: 'mini-scale' }, [1, 2, 3, 4, 5].map(function (n) {
                  return el('button', {
                    type: 'button',
                    className: 'mini-scale-btn' + (state.answers.year2026Rating === n ? ' is-active' : ''),
                    text: n,
                    onClick: function () {
                      state.answers.year2026Rating = n;
                      persist();
                      render();
                    }
                  });
                }))
              ])
            ]),
            el('span', { className: 'badge badge-accent tabular', text: planner.formatTrendLabel(state.answers.year2025Rating, state.answers.year2026Rating) })
          ]),
          el('p', { className: 'pulse-question', style: 'margin-top:14px;' }, [
            'Now each area: how satisfied are you today (1–10)? Then mark if it ',
            el('strong', { text: '↓ got worse' }), ', ', el('strong', { text: '→ stayed the same' }), ' or ', el('strong', { text: '↑ got better' }), ' in 2026.'
          ]),
          el('div', { className: 'slider-list' }, withGroupHeads(rows))
        ]),
        el('aside', { className: 'panel radar-sticky' }, [
          el('div', { className: 'section-top', style: 'margin-bottom:6px;' }, [
            el('h2', { text: 'Wheel of Life' }),
            avgNode
          ]),
          radarContainer
        ])
      ]),
      el('div', { className: 'step-footer' }, [
        el('span', { style: 'font-size:0.82rem; color:var(--ink-muted);', text: 'Next: pick 3 or 4 areas to focus on' }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Next: Pick Focus →',
          onClick: function () { goToStep('focus'); }
        })
      ])
    ]);
  }

  /* ---- Step 2: Focus 3–4 Domains ---- */
  function renderFocusStep() {
    var recs = planner.recommendFocusDomains(state.answers.domainRatings, 4);
    var recIds = recs.map(function (r) { return r.domainId; });
    var recMap = {};
    recs.forEach(function (r) { recMap[r.domainId] = r; });

    var focusIds = state.answers.focusDomainIds;
    var matchesSuggested = focusIds.length === recIds.length &&
      recIds.every(function (id) { return focusIds.indexOf(id) !== -1; });
    var cards = DATA.DOMAINS.map(function (domain) {
      var rating = state.answers.domainRatings[domain.id] || { score: domain.defaultScore, trend: 'flat' };
      var isSelected = focusIds.indexOf(domain.id) !== -1;
      var isRec = recIds.indexOf(domain.id) !== -1;
      var isAnchor = state.answers.anchorDomainId === domain.id;

      var trendText = rating.trend === 'slipped' ? '↓ Got worse' : (rating.trend === 'improved' ? '↑ Got better' : '→ Same');

      return el('article', {
        className: 'focus-card' + (isSelected ? ' is-selected' : '') + (isRec ? ' is-recommended' : '')
      }, [
        el('div', { className: 'focus-card-top' }, [
          el('div', {}, [
            el('div', { style: 'display:flex; align-items:center; gap:6px; margin-bottom:4px;' }, [
              el('span', { className: 'tag-code', text: domain.tag }),
              isRec ? el('span', { className: 'badge badge-accent', text: 'Recommended' }) : null
            ]),
            el('div', { className: 'focus-card-title', text: domain.label + (domain.optional ? ' (Optional)' : '') })
          ]),
          el('span', { className: 'badge badge-muted tabular', text: rating.score + '/10' })
        ]),
        el('p', { className: 'focus-card-desc', text: recMap[domain.id] ? recMap[domain.id].reason : domain.description }),
        el('div', { className: 'focus-card-meta' }, [
          el('span', { className: 'badge ' + (rating.trend === 'slipped' ? 'badge-P1' : 'badge-muted'), text: trendText })
        ]),
        el('div', { className: 'focus-card-actions' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-sm ' + (isSelected ? 'btn-primary' : ''),
            text: isSelected ? 'Selected ✓' : 'Select',
            onClick: function () {
              state.answers.focusManuallySet = true;
              if (isSelected) {
                state.answers.focusDomainIds = focusIds.filter(function (x) { return x !== domain.id; });
                if (state.answers.anchorDomainId === domain.id) {
                  state.answers.anchorDomainId = state.answers.focusDomainIds[0] || null;
                }
              } else {
                var swapped = null;
                if (focusIds.length >= 4) {
                  // Swap out the oldest pick, never the #1 focus.
                  for (var k = 0; k < focusIds.length && !swapped; k++) {
                    if (focusIds[k] !== state.answers.anchorDomainId) swapped = focusIds[k];
                  }
                  state.answers.focusDomainIds = focusIds.filter(function (x) { return x !== swapped; });
                }
                state.answers.focusDomainIds.push(domain.id);
                if (swapped) showToast('Swapped ' + getDomain(swapped).shortLabel + ' for ' + domain.shortLabel + ' (max 4).');
                ensureDomainConfig(domain.id);
                if (!state.answers.anchorDomainId) state.answers.anchorDomainId = domain.id;
              }
              if (!state.answers.targetManuallySet) {
                state.answers.targetCount = planner.defaultTargetCount(state.answers.focusDomainIds.length);
              }
              state.errors = [];
              persist();
              render();
            }
          }),
          isSelected
            ? el('button', {
                type: 'button',
                className: 'anchor-btn' + (isAnchor ? ' is-anchor' : ''),
                text: isAnchor ? '★ #1 Focus' : 'Set #1',
                onClick: function () {
                  state.answers.anchorDomainId = domain.id;
                  state.answers.focusManuallySet = true;
                  persist();
                  render();
                }
              })
            : null
        ])
      ]);
    });

    return el('div', {}, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', {}, ['Pick 3 or 4 areas to focus on', infoTip('Areas with lower scores or a drop in 2026 are highlighted as strong starting picks.')]),
          el('p', { text: 'A few clear priorities beat trying to fix everything at once.' })
        ]),
        el('span', { className: 'badge badge-accent tabular', text: focusIds.length + ' / 4 picked' })
      ]),
      el('div', { className: 'alert alert-info' }, [
        el('span', {}, [
          el('strong', { text: matchesSuggested ? 'Picked for you: ' : 'Suggested picks: ' }),
          recs.map(function (r) { return r.label; }).join(', '),
          matchesSuggested ? ' (your lowest or slipping areas). Change any you like.' : null
        ]),
        matchesSuggested ? null : el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: 'Use Suggested 4',
          onClick: function () {
            state.answers.focusManuallySet = false;
            state.answers.focusDomainIds = recIds.slice();
            state.answers.anchorDomainId = recIds[0];
            recIds.forEach(ensureDomainConfig);
            if (!state.answers.targetManuallySet) {
              state.answers.targetCount = planner.defaultTargetCount(recIds.length);
            }
            state.errors = [];
            persist();
            render();
            showToast('Selected the 4 suggested areas.');
          }
        })
      ]),
      renderErrors(),
      el('div', { className: 'focus-grid' }, withGroupHeads(cards)),
      el('div', { className: 'step-footer' }, [
        el('button', { type: 'button', className: 'btn', text: '← Back', onClick: function () { goToStep('pulse'); } }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Next: Shape Goals →',
          onClick: function () {
            var check = planner.validateAnswers(state.answers);
            if (check.byStep[2].length) {
              state.errors = check.byStep[2];
              render();
              return;
            }
            state.activeCalibrateId = state.answers.focusDomainIds[0];
            goToStep('calibrate');
          }
        })
      ])
    ]);
  }

  /* ---- Step 3: Domain-Specific Playbook Setup ---- */
  function renderCalibrateStep() {
    var focusIds = state.answers.focusDomainIds;
    if (!focusIds.length) {
      goToStep('focus');
      return renderFocusStep();
    }
    if (focusIds.indexOf(state.activeCalibrateId) === -1) {
      state.activeCalibrateId = focusIds[0];
    }

    var domainId = state.activeCalibrateId;
    var domain = getDomain(domainId);
    var cfg = ensureDomainConfig(domainId);
    var selectedFrictionIds = planner.getFrictionIds(cfg, domain);
    var activePreset = domain.presets.filter(function (p) { return p.id === cfg.presetId; })[0];

    var tabs = focusIds.map(function (id) {
      var d = getDomain(id);
      var isAnchor = state.answers.anchorDomainId === id;
      return el('button', {
        type: 'button',
        className: 'tab-btn' + (id === domainId ? ' is-active' : ''),
        text: (isAnchor ? '★ ' : '') + (d ? d.shortLabel : id),
        onClick: function () {
          state.activeCalibrateId = id;
          persist();
          render();
        }
      });
    });

    var stageRadios = domain.stages.map(function (st) {
      var checked = cfg.stageId === st.id;
      return el('label', { className: 'choice-row' + (checked ? ' is-selected' : '') }, [
        el('input', {
          type: 'radio',
          name: 'stage-' + domain.id,
          className: 'choice-input',
          checked: checked,
          onChange: function () {
            cfg.stageId = st.id;
            fitChoicesToStage(cfg, domain);
            persist();
            render();
          }
        }),
        el('span', { className: 'choice-box choice-radio' }),
        el('span', { className: 'choice-copy' }, [
          el('strong', { text: st.label }),
          el('span', { text: st.hint })
        ])
      ]);
    });

    var presetRadios = planner.forStage(domain.presets, cfg.stageId).map(function (pr) {
      var checked = cfg.presetId === pr.id;
      return el('label', { className: 'choice-row' + (checked ? ' is-selected' : '') }, [
        el('input', {
          type: 'radio',
          name: 'preset-' + domain.id,
          className: 'choice-input',
          checked: checked,
          onChange: function () {
            cfg.presetId = pr.id;
            state.errors = [];
            persist();
            render();
          }
        }),
        el('span', { className: 'choice-box choice-radio' }),
        el('span', { className: 'choice-copy' }, [
          el('strong', { text: pr.label }),
          el('span', { text: pr.summary })
        ])
      ]);
    });

    presetRadios.push(el('label', { className: 'choice-row' + (cfg.presetId === 'custom' ? ' is-selected' : '') }, [
      el('input', {
        type: 'radio',
        name: 'preset-' + domain.id,
        className: 'choice-input',
        checked: cfg.presetId === 'custom',
        onChange: function () {
          cfg.presetId = 'custom';
          state.errors = [];
          persist();
          render();
        }
      }),
      el('span', { className: 'choice-box choice-radio' }),
      el('span', { className: 'choice-copy' }, [
        el('strong', { text: 'Custom goal for ' + domain.shortLabel }),
        el('span', { text: 'Type your exact concrete target below.' })
      ])
    ]));

    var frictionRows = planner.forStage(domain.frictions, cfg.stageId).map(function (fr) {
      var on = selectedFrictionIds.indexOf(fr.id) !== -1;
      var full = selectedFrictionIds.length >= 2;
      return el('div', { className: 'friction-row' + (on ? ' is-on' : '') }, [
        el('button', {
          type: 'button',
          className: 'friction-toggle',
          'aria-pressed': on ? 'true' : 'false',
          onClick: function () {
            var next = selectedFrictionIds.filter(function (id) { return id !== fr.id; });
            // a 3rd pick replaces the oldest, so no option is ever locked out
            if (!on) {
              next.push(fr.id);
              if (next.length > 2) next = next.slice(1);
            }
            if (!next.length) return;
            cfg.frictionIds = next;
            cfg.frictionId = next[0];
            persist();
            render();
          }
        }, [
          el('span', { className: 'friction-switch', 'aria-hidden': 'true' }),
          el('span', { className: 'friction-label' }, [
            fr.quote ? '“' + fr.quote + '”' : fr.label,
            fr.quote ? el('small', { text: fr.label }) : null
          ]),
          el('span', { className: 'friction-hint', text: on ? 'In your plan' : (full ? 'Swap in' : '') })
        ]),
        on ? el('div', { className: 'friction-fix' }, [
          el('div', { className: 'friction-stop' }, [
            el('span', { className: 'friction-kicker', text: 'Stop doing' }),
            el('p', { text: fr.stopDoing })
          ]),
          el('div', { className: 'friction-instead' }, [
            el('span', { className: 'friction-kicker', text: 'Do this instead' }),
            el('p', { text: fr.tacticalFix })
          ])
        ]) : null
      ]);
    });

    var domainIdx = focusIds.indexOf(domainId);
    var hasNextDomain = domainIdx < focusIds.length - 1;

    return el('div', {}, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', {}, ['Shape each goal', infoTip('Switch tabs above to set one clear goal and main obstacle for each chosen area.')]),
          el('p', { text: 'Be specific about where you are starting from and what you want to finish.' })
        ])
      ]),
      el('div', { className: 'domain-tabs', role: 'tablist' }, tabs),
      renderErrors(),
      el('section', { className: 'panel' }, [
        el('div', { className: 'calibrate-grid' }, [
          el('div', { className: 'field-block' }, [
            el('span', { className: 'field-title', text: '1. Where are you today?' }),
            el('div', { className: 'choice-list' }, stageRadios)
          ]),
          el('div', { className: 'field-block' }, [
            el('span', { className: 'field-title', text: '2. Main goal for 2027' }),
            el('div', { className: 'choice-list' }, presetRadios)
          ])
        ]),
        el('div', { className: 'field-block', style: 'margin-top:18px; padding-top:16px; border-top:1px solid var(--border);' }, [
          el('span', { className: 'field-title' }, ['3. Specific target (optional)', infoTip('Adding a number or date makes your final plan concrete — for example: "Save ₹2L by October".')]),
          el('input', {
            type: 'text',
            className: 'text-input',
            maxlength: '90',
            placeholder: activePreset ? activePreset.targetPlaceholder : 'e.g. Clear specific milestone by Q3',
            value: cfg.targetText || '',
            'aria-label': domain.label + ' concrete target',
            onInput: function (ev) {
              cfg.targetText = ev.target.value;
              persist();
            }
          })
        ]),
        el('div', { className: 'field-block', style: 'margin-top:18px; padding-top:16px; border-top:1px solid var(--border);' }, [
          el('span', { className: 'field-title' }, ['4. Why does this matter to you? (optional)', infoTip('One honest line you will want to read again in March when motivation dips.')]),
          el('input', {
            type: 'text',
            className: 'text-input',
            maxlength: '120',
            placeholder: 'e.g. So I feel calmer and proud of myself by December',
            value: cfg.whyText || '',
            'aria-label': 'Why ' + domain.label + ' matters to you',
            onInput: function (ev) {
              cfg.whyText = ev.target.value;
              persist();
            }
          })
        ]),
        el('div', { className: 'field-block', style: 'margin-top:18px; padding-top:16px; border-top:1px solid var(--border);' }, [
          el('span', { className: 'field-title', text: '5. Which of these sounds like you? (up to 2)' }),
          el('div', { className: 'friction-list' }, frictionRows),
          el('p', { className: 'friction-note', text: selectedFrictionIds.length >= 2 ? 'Two is the limit, so your plan stays doable. Switching another on replaces the older one.' : 'Switch on one more if it also fits, or keep just this one.' })
        ])
      ]),
      el('div', { className: 'step-footer' }, [
        el('button', { type: 'button', className: 'btn', text: '← Back', onClick: function () { goToStep('focus'); } }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: hasNextDomain ? 'Next: ' + getDomain(focusIds[domainIdx + 1]).shortLabel + ' →' : 'Next: Your Time →',
          onClick: function () {
            if (cfg.presetId === 'custom' && !planner.cleanText(cfg.targetText, 90)) {
              state.errors = ['Enter a short concrete target for your custom ' + domain.label + ' focus.'];
              render();
              return;
            }
            if (hasNextDomain) {
              state.activeCalibrateId = focusIds[domainIdx + 1];
              state.errors = [];
              persist();
              render();
              window.scrollTo({ top: 0, behavior: 'auto' });
            } else {
              goToStep('reality');
            }
          }
        })
      ])
    ]);
  }

  /* ---- Step 4: Reality & Edge (Single Crisp Screen) ---- */
  function renderRealityStep() {
    var strengthChecks = DATA.STRENGTHS.map(function (s) {
      var checked = state.answers.strengths.indexOf(s.id) !== -1;
      return el('label', { className: 'choice-row' + (checked ? ' is-selected' : ''), style: 'padding:8px 11px;' }, [
        el('input', {
          type: 'checkbox',
          className: 'choice-input',
          checked: checked,
          onChange: function () {
            toggleValue(state.answers.strengths, s.id, 4);
            persist();
            render();
          }
        }),
        el('span', { className: 'choice-box choice-checkbox' }),
        el('span', { className: 'choice-copy' }, [el('strong', { text: s.label })])
      ]);
    });

    var blockerChecks = DATA.OVERALL_BLOCKERS.map(function (b) {
      var checked = state.answers.blockers.indexOf(b.id) !== -1;
      return el('label', { className: 'choice-row' + (checked ? ' is-selected' : ''), style: 'padding:8px 11px;' }, [
        el('input', {
          type: 'checkbox',
          className: 'choice-input',
          checked: checked,
          onChange: function () {
            toggleValue(state.answers.blockers, b.id, 2);
            persist();
            render();
          }
        }),
        el('span', { className: 'choice-box choice-checkbox' }),
        el('span', { className: 'choice-copy' }, [el('strong', { text: b.label })])
      ]);
    });

    var themeBtns = DATA.THEMES_2027.map(function (t) {
      return el('button', {
        type: 'button',
        className: 'seg-btn' + (state.answers.theme === t.id && !state.answers.customTheme ? ' is-active' : ''),
        text: t.label,
        onClick: function () {
          state.answers.theme = t.id;
          state.answers.customTheme = '';
          persist();
          render();
        }
      });
    });

    if (!Array.isArray(state.answers.ownActions)) state.answers.ownActions = [];
    var ownActions = state.answers.ownActions;
    var targetCount = Math.max(10, Math.min(12, Number(state.answers.targetCount) || 10));
    var ownAllowed = planner.MAX_TOTAL_ACTIONS - targetCount;

    function addOwnAction() {
      var clean = planner.cleanText(state.ownDraft, 160);
      if (!clean) return;
      if (ownActions.length >= ownAllowed) {
        showToast('Limit reached: 20 actions in total.');
        return;
      }
      ownActions.push({
        id: 'own-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        headline: clean,
        domainId: state.ownDomainDraft,
        quarter: state.ownQuarterDraft
      });
      state.ownDraft = '';
      persist();
      render();
    }

    var ownDomainOptions = [el('option', {
      value: 'general',
      selected: state.ownDomainDraft === 'general',
      text: 'General'
    })].concat(state.answers.focusDomainIds.map(function (id) {
      var d = getDomain(id);
      return d ? el('option', {
        value: d.id,
        selected: state.ownDomainDraft === d.id,
        text: d.shortLabel
      }) : null;
    }));

    var ownRows = ownActions.map(function (act, idx) {
      var actDomain = getDomain(act.domainId);
      return el('div', {
        className: 'choice-row',
        style: 'padding:8px 11px; align-items:center; justify-content:space-between;'
      }, [
        el('span', { className: 'choice-copy' }, [
          el('strong', { text: act.headline }),
          el('span', { text: (actDomain ? actDomain.shortLabel : 'Personal') + ' · ' + (act.quarter || 'Q1') })
        ]),
        el('button', {
          type: 'button',
          className: 'icon-btn',
          text: '×',
          'aria-label': 'Remove ' + act.headline,
          onClick: function () {
            ownActions.splice(idx, 1);
            persist();
            render();
          }
        })
      ]);
    });

    return el('div', {}, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { text: 'Set your pace for 2027' }),
          el('p', { text: 'Keep your plan realistic for the time and energy you actually have.' })
        ])
      ]),
      renderErrors(),
      el('section', { className: 'panel' }, [
        el('div', { className: 'calibrate-grid' }, [
          el('div', { className: 'field-block' }, [
            el('span', { className: 'field-title', text: 'Weekly time available' }),
            el('div', { className: 'segmented' }, DATA.WEEKLY_HOURS.map(function (h) {
              return el('button', {
                type: 'button',
                className: 'seg-btn' + (state.answers.weeklyHours === h.id ? ' is-active' : ''),
                text: h.label,
                onClick: function () { state.answers.weeklyHours = h.id; persist(); render(); }
              });
            })),
            el('span', { className: 'field-title', style: 'margin-top:10px;', text: 'Pace & number of points' }),
            el('div', { style: 'display:flex; flex-wrap:wrap; gap:10px; align-items:center;' }, [
              el('div', { className: 'segmented' }, [
                el('button', {
                  type: 'button',
                  className: 'seg-btn' + (state.answers.pace === 'steady' ? ' is-active' : ''),
                  text: 'Steady',
                  onClick: function () { state.answers.pace = 'steady'; persist(); render(); }
                }),
                el('button', {
                  type: 'button',
                  className: 'seg-btn' + (state.answers.pace === 'ambitious' ? ' is-active' : ''),
                  text: 'Ambitious',
                  onClick: function () { state.answers.pace = 'ambitious'; persist(); render(); }
                })
              ]),
              el('div', { className: 'segmented' }, [10, 11, 12].map(function (cnt) {
                return el('button', {
                  type: 'button',
                  className: 'seg-btn tabular' + (state.answers.targetCount === cnt ? ' is-active' : ''),
                  text: cnt + ' pts',
                  onClick: function () {
                    if (ownActions.length > planner.MAX_TOTAL_ACTIONS - cnt) {
                      showToast('Limit reached: 20 actions in total.');
                      return;
                    }
                    state.answers.targetCount = cnt;
                    state.answers.targetManuallySet = true;
                    persist();
                    render();
                  }
                });
              }))
            ]),
            el('span', { className: 'field-title', style: 'margin-top:10px;', text: '2027 Theme' }),
            el('div', { className: 'segmented' }, themeBtns),
            el('span', { className: 'field-title', style: 'margin-top:10px;', text: 'What you already have (optional)' }),
            el('input', {
              type: 'text',
              className: 'text-input',
              maxlength: '160',
              placeholder: 'e.g. Steady salary, supportive partner, home gym',
              value: state.answers.haveNote || '',
              onInput: function (ev) { state.answers.haveNote = ev.target.value; persist(); }
            }),
            el('span', { className: 'field-title', style: 'margin-top:8px;', text: 'Where you want to be by 2029 (optional)' }),
            el('input', {
              type: 'text',
              className: 'text-input',
              maxlength: '160',
              placeholder: 'e.g. Debt-free, energetic, taking 2 real trips/yr',
              value: state.answers.horizonNote || '',
              onInput: function (ev) { state.answers.horizonNote = ev.target.value; persist(); }
            })
          ]),
          el('div', { className: 'field-block' }, [
            el('span', { className: 'field-title', text: 'Your top strengths (up to 4)' }),
            el('div', { className: 'choice-grid-2' }, strengthChecks),
            el('span', { className: 'field-title', style: 'margin-top:12px;' }, ['What usually slows you down? (up to 2)', infoTip('Adds simple habits to stop the same problems from repeating in 2027.')]),
            el('div', { className: 'choice-list' }, blockerChecks)
          ])
        ]),
        el('div', { className: 'field-block', style: 'margin-top:18px; padding-top:16px; border-top:1px solid var(--border);' }, [
          el('span', { className: 'field-title', text: 'Add your own actions (optional)' }),
          el('p', { className: 'timeline-note', style: 'margin-bottom:0;', text: 'Anything personal the suggestions missed. They join your plan and timeline.' }),
          el('div', { style: 'display:flex; flex-wrap:wrap; gap:8px; align-items:center;' }, [
            el('input', {
              type: 'text',
              className: 'text-input',
              style: 'flex:1 1 260px;',
              maxlength: '160',
              placeholder: 'e.g. Learn 20 basic Spanish phrases before the Goa trip',
              value: state.ownDraft || '',
              'aria-label': 'Your own action',
              onInput: function (ev) { state.ownDraft = ev.target.value; }
            }),
            el('select', {
              className: 'text-input',
              style: 'width:auto;',
              'aria-label': 'Own action focus area',
              onChange: function (ev) { state.ownDomainDraft = ev.target.value; }
            }, ownDomainOptions),
            el('select', {
              className: 'text-input',
              style: 'width:auto;',
              'aria-label': 'Own action quarter',
              onChange: function (ev) { state.ownQuarterDraft = ev.target.value; }
            }, ['Q1', 'Q2', 'Q3', 'Q4'].map(function (q) {
              return el('option', { value: q, selected: state.ownQuarterDraft === q, text: q });
            })),
            el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: 'Add', onClick: addOwnAction })
          ]),
          ownRows.length ? el('div', { className: 'choice-list' }, ownRows) : null,
          el('span', {
            className: 'field-title',
            style: 'text-transform:none; letter-spacing:0; font-weight:600;',
            text: targetCount + ' suggested + ' + ownActions.length + ' yours = ' + (targetCount + ownActions.length) + ' of ' + planner.MAX_TOTAL_ACTIONS
          })
        ])
      ]),
      el('div', { className: 'step-footer' }, [
        el('button', { type: 'button', className: 'btn', text: '← Back', onClick: function () { goToStep('calibrate'); } }),
        el('button', {
          type: 'button',
          className: 'btn btn-dark',
          text: 'Create My 2027 Plan →',
          onClick: buildDashboardAndShow
        })
      ])
    ]);
  }

  /* ---- Result View: Modern 2027 Command Dashboard ---- */
  function moveItemTo(itemId, newIndex) {
    if (!state.plan) return;
    var items = state.plan.items.slice();
    var idx = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === itemId) { idx = i; break; }
    }
    if (idx === -1) return;
    var target = Math.max(0, Math.min(items.length - 1, newIndex));
    if (target === idx) return;
    var moved = items.splice(idx, 1)[0];
    items.splice(target, 0, moved);
    state.plan.items = planner.recomputeTiers(items);
    state.plan.tierCounts = planner.computeTierCounts(state.plan.items);
    state.plan.roadmap = planner.buildRoadmap(state.plan.items);
    persist();
    render();
  }

  function moveItem(itemId, delta) {
    if (!state.plan) return;
    for (var i = 0; i < state.plan.items.length; i++) {
      if (state.plan.items[i].id === itemId) { moveItemTo(itemId, i + delta); return; }
    }
  }

  function copyRawText(text, successMsg) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () { showToast(successMsg); },
        function () { fallbackCopyText(text, successMsg); }
      );
      return;
    }
    fallbackCopyText(text, successMsg);
  }

  function fallbackCopyText(text, successMsg) {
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
    showToast(ok ? successMsg : 'Select and copy the prompt text manually.');
  }

  // Print gets its own document so the PDF always holds every focus plan and every
  // priority, whatever tab or filter is open on screen.
  function cssString(text) {
    return '"' + String(text).replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ') + '"';
  }

  function renderPrintReport(plan) {
    var title = (plan.meta.userName ? plan.meta.userName + '\'s ' : '') + '2027 Plan';
    var quarterNames = { Q1: 'Jan–Mar', Q2: 'Apr–Jun', Q3: 'Jul–Sep', Q4: 'Oct–Dec' };
    var tierNames = { P1: 'Must do', P2: 'Should do', P3: 'Stretch' };
    var pageStyle = el('style', {
      text: '@page { @top-right { content: ' + cssString(title + ' · ' + plan.meta.theme) + '; }' +
        ' @bottom-left { content: ' + cssString('Generated ' + plan.meta.generatedAt) + '; } }'
    });

    function stat(label, value, sub) {
      return el('div', { className: 'pr-stat' }, [
        el('span', { className: 'pr-label', text: label }),
        el('strong', { text: value }),
        el('span', { text: sub })
      ]);
    }

    function field(label, text) {
      return el('div', { className: 'pr-field' }, [el('span', { className: 'pr-label', text: label }), el('p', { text: text })]);
    }

    var radar = charts.renderWheelOfLife(
      DATA.DOMAINS,
      plan.balance.currentScores,
      plan.balance.targetScores,
      { size: 300, radius: 88, labelOffset: 26, focusIds: plan.playbooks.map(function (p) { return p.domainId; }) }
    );

    var playbooks = plan.playbooks.map(function (pb) {
      return el('article', { className: 'pr-playbook' }, [
        el('div', { className: 'pr-pb-head' }, [
          el('h3', { text: (pb.isAnchor ? '★ ' : '') + pb.domainLabel + ' — ' + pb.presetLabel }),
          el('span', { className: 'pr-score', text: pb.currentScore + ' → ' + pb.targetScore + ' / 10' })
        ]),
        el('p', { className: 'pr-muted', text: pb.stageLabel + (pb.whyText ? ' · “' + pb.whyText + '”' : '') }),
        el('div', { className: 'pr-cols-3' }, [
          field('Stop doing', pb.stopDoing),
          field('How you will know', pb.successMetric),
          field('First step this week', pb.firstWeekMove)
        ]),
        el('div', { className: 'pr-quarters' }, ['q1', 'q2', 'q3', 'q4'].map(function (q, i) {
          return el('div', {}, [el('span', { className: 'pr-label', text: 'Q' + (i + 1) + ' · ' + ['Launch', 'Build', 'Push', 'Lock in'][i] }), el('p', { text: pb.quarterPlan[q] })]);
        }))
      ]);
    });

    var timeline = el('div', { className: 'pr-timeline' }, ['Q1', 'Q2', 'Q3', 'Q4'].map(function (q) {
      var list = (plan.roadmap && plan.roadmap[q]) || [];
      return el('div', { className: 'pr-tl-col' }, [
        el('div', { className: 'pr-tl-head', text: q + ' · ' + quarterNames[q] + ' (' + list.length + ')' })
      ].concat(list.length ? list.map(function (rm) {
        return el('p', {}, [el('strong', { text: '#' + rm.rank + ' ' }), rm.headline, el('span', { className: 'pr-muted', text: ' · ' + rm.domainLabel })]);
      }) : [el('p', { className: 'pr-muted', text: 'Buffer: keep active habits going' })]));
    }));

    var rows = plan.items.map(function (item) {
      return el('tr', {}, [
        el('td', { className: 'pr-rank', text: '#' + item.rank }),
        el('td', {}, [
          el('strong', { text: item.headline }),
          el('div', { className: 'pr-muted', text: 'Goal: ' + item.metric + (item.cadence ? ' · ' + item.cadence : '') })
        ]),
        el('td', { text: item.domainLabel }),
        el('td', { text: item.quarter }),
        el('td', {}, [el('span', { className: 'pr-tier pr-tier-' + item.tier, text: item.tier + ' ' + (tierNames[item.tier] || '') })])
      ]);
    });

    return el('div', { className: 'print-report' }, [
      pageStyle,
      el('header', { className: 'pr-title' }, [
        el('span', { className: 'pr-eyebrow', text: '2027 Resolution Plan' }),
        el('h1', { text: title }),
        el('p', { text: plan.meta.theme + ' · Focused on ' + plan.meta.anchorLabel + ' · ' + plan.meta.pace + ' pace · ' + plan.meta.weeklyHours })
      ]),
      el('div', { className: 'pr-stats' }, [
        stat('Overall score', plan.balance.currentAvg + ' → ' + plan.balance.targetAvg, '+' + plan.balance.deltaAvg + ' point goal'),
        stat('Focus areas', plan.meta.focusCount + ' of ' + DATA.DOMAINS.length, 'Top: ' + plan.meta.anchorLabel),
        stat('Priorities', String(plan.items.length), 'P1 ' + plan.tierCounts.P1 + ' · P2 ' + plan.tierCounts.P2 + ' · P3 ' + plan.tierCounts.P3),
        stat('Weekly time', plan.meta.weeklyHours, plan.meta.pace + ' pace')
      ]),
      el('section', { className: 'pr-overview' }, [
        el('div', { className: 'pr-radar' }, [radar, el('p', { className: 'pr-muted', text: 'Grey dashed: 2026 · Gold: 2027 target' })]),
        el('div', {}, [
          el('h2', { text: 'About you' }),
          field('What you have', plan.foundation.haveNote),
          field('What you are good at', plan.foundation.strengths.length ? plan.foundation.strengths.join(', ') : 'Steady focus and follow-through'),
          field('2025 → 2026', plan.foundation.reflection + (plan.foundation.blockers.length ? ' · Watch for: ' + plan.foundation.blockers.join(', ') : '')),
          field('#1 habit to stop', plan.foundation.topStopDoing)
        ])
      ]),
      el('section', {}, [el('h2', { text: 'Your focus plans' })].concat(playbooks)),
      el('section', { className: 'pr-keep' }, [
        el('h2', { text: 'Year timeline' }),
        el('p', { className: 'pr-muted', text: 'Q1 starts the habits → Q2 builds → Q3 pushes → Q4 hits milestones' }),
        timeline
      ]),
      el('section', { className: 'pr-priorities' }, [
        el('h2', { text: 'Your 2027 priorities (' + plan.items.length + ')' }),
        el('table', { className: 'pr-table' }, [
          el('thead', {}, [el('tr', {}, ['#', 'Action', 'Area', 'When', 'Priority'].map(function (h) { return el('th', { text: h }); }))]),
          el('tbody', {}, rows)
        ])
      ])
    ]);
  }

  function renderDashboard() {
    var plan = state.plan;
    if (!plan) {
      goToStep('pulse');
      return renderPulseStep();
    }

    if (!state.activePlaybookId || !plan.playbooks.some(function (p) { return p.domainId === state.activePlaybookId; })) {
      state.activePlaybookId = plan.playbooks[0].domainId;
    }
    var activePB = plan.playbooks.filter(function (p) { return p.domainId === state.activePlaybookId; })[0] || plan.playbooks[0];

    var dualRadar = charts.renderWheelOfLife(
      DATA.DOMAINS,
      plan.balance.currentScores,
      plan.balance.targetScores,
      { size: 340, radius: 96, labelOffset: 28, focusIds: plan.playbooks.map(function (p) { return p.domainId; }) }
    );

    var filteredItems = plan.items.filter(function (it) {
      if (state.tierFilter !== 'ALL' && it.tier !== state.tierFilter) return false;
      if (state.domainFilter !== 'ALL' && it.domainId !== state.domainFilter) return false;
      return true;
    });

    var playbookTabs = plan.playbooks.map(function (pb) {
      return el('button', {
        type: 'button',
        className: 'tab-btn' + (pb.domainId === activePB.domainId ? ' is-active' : ''),
        text: (pb.isAnchor ? '★ ' : '') + pb.shortLabel + ' (' + pb.currentScore + '→' + pb.targetScore + ')',
        onClick: function () {
          state.activePlaybookId = pb.domainId;
          render();
        }
      });
    });

    var roadmapCols = ['Q1', 'Q2', 'Q3', 'Q4'].map(function (qKey) {
      var list = (plan.roadmap && plan.roadmap[qKey]) || [];
      var qLabel = qKey === 'Q1' ? 'Jan–Mar' : (qKey === 'Q2' ? 'Apr–Jun' : (qKey === 'Q3' ? 'Jul–Sep' : 'Oct–Dec'));
      return el('div', { className: 'roadmap-col' }, [
        el('div', { className: 'roadmap-col-head' }, [
          el('span', { text: qKey + ' · ' + qLabel }),
          el('span', { className: 'badge badge-muted tabular', text: list.length })
        ])
      ].concat(list.length
        ? list.map(function (rm) {
            return el('div', { className: 'roadmap-item' }, [
              el('div', { className: 'roadmap-item-meta' }, [
                el('span', { className: 'tabular', text: '#' + rm.rank }),
                el('span', { text: '· ' + rm.domainLabel })
              ]),
              el('div', { text: rm.headline })
            ]);
          })
        : [el('p', { style: 'font-size:0.78rem; color:var(--ink-subtle);', text: 'Buffer / sustain active habits' })]
      ));
    });

    var filterBar = el('div', { className: 'filter-bar no-print' }, [
      el('button', {
        type: 'button',
        className: 'filter-pill' + (state.tierFilter === 'ALL' ? ' is-active' : ''),
        text: 'All (' + plan.items.length + ')',
        onClick: function () { state.tierFilter = 'ALL'; render(); }
      }),
      el('button', {
        type: 'button',
        className: 'filter-pill' + (state.tierFilter === 'P1' ? ' is-active' : ''),
        text: 'P1 (' + plan.tierCounts.P1 + ')',
        onClick: function () { state.tierFilter = 'P1'; render(); }
      }),
      el('button', {
        type: 'button',
        className: 'filter-pill' + (state.tierFilter === 'P2' ? ' is-active' : ''),
        text: 'P2 (' + plan.tierCounts.P2 + ')',
        onClick: function () { state.tierFilter = 'P2'; render(); }
      }),
      el('button', {
        type: 'button',
        className: 'filter-pill' + (state.tierFilter === 'P3' ? ' is-active' : ''),
        text: 'P3 (' + plan.tierCounts.P3 + ')',
        onClick: function () { state.tierFilter = 'P3'; render(); }
      }),
      el('span', { style: 'width:8px;' }),
      el('button', {
        type: 'button',
        className: 'filter-pill' + (state.domainFilter === 'ALL' ? ' is-active' : ''),
        text: 'All domains',
        onClick: function () { state.domainFilter = 'ALL'; render(); }
      })
    ].concat(plan.playbooks.map(function (pb) {
      return el('button', {
        type: 'button',
        className: 'filter-pill' + (state.domainFilter === pb.domainId ? ' is-active' : ''),
        text: pb.shortLabel,
        onClick: function () { state.domainFilter = pb.domainId; render(); }
      });
    })));

    var actionCards = filteredItems.map(function (item) {
      var fullIndex = plan.items.indexOf(item);
      var isEditing = state.editingItemId === item.id;
      var contentNode;

      if (isEditing) {
        var ta = el('textarea', {
          className: 'text-area',
          rows: '2',
          maxlength: '160',
          'aria-label': 'Edit action headline',
          onInput: function (ev) { state.editingText = ev.target.value; }
        });
        ta.value = state.editingText;
        contentNode = el('div', { className: 'edit-box' }, [
          ta,
          el('div', { style: 'display:flex; gap:6px;' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Save',
              onClick: function () {
                var clean = planner.cleanText(state.editingText, 160);
                if (!clean) { showToast('Headline cannot be empty.'); return; }
                item.headline = clean;
                state.editingItemId = null;
                state.editingText = '';
                plan.roadmap = planner.buildRoadmap(plan.items);
                persist();
                render();
                showToast('Saved edit.');
              }
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              text: 'Cancel',
              onClick: function () { state.editingItemId = null; render(); }
            })
          ])
        ]);
      } else {
        contentNode = el('div', {}, [
          el('div', { className: 'action-headline', text: item.headline }),
          el('div', { className: 'action-sub' }, [
            el('span', { className: 'action-metric', text: 'Goal: ' + item.metric }),
            el('span', { text: '· ' + item.whyItFits })
          ])
        ]);
      }

      return el('article', {
        className: 'action-card tier-' + item.tier,
        draggable: isEditing ? 'false' : 'true',
        'data-item-id': item.id,
        onDragstart: function (ev) {
          ev.dataTransfer.setData('text/plain', item.id);
          ev.dataTransfer.effectAllowed = 'move';
          ev.currentTarget.classList.add('is-dragging');
        },
        onDragover: function (ev) {
          ev.preventDefault();
          ev.dataTransfer.dropEffect = 'move';
          ev.currentTarget.classList.add('is-drop-target');
        },
        onDragleave: function (ev) { ev.currentTarget.classList.remove('is-drop-target'); },
        onDragend: function (ev) { ev.currentTarget.classList.remove('is-dragging'); },
        onDrop: function (ev) {
          ev.preventDefault();
          ev.currentTarget.classList.remove('is-drop-target');
          var draggedId = ev.dataTransfer.getData('text/plain');
          if (draggedId) moveItemTo(draggedId, fullIndex);
        }
      }, [
        el('div', { className: 'action-body' }, [
          el('div', { className: 'action-meta' }, [
            el('span', { className: 'action-rank tabular', text: '#' + item.rank }),
            el('span', { className: 'badge badge-' + item.tier, text: item.tier + ' ' + item.tierLabel }),
            el('span', { className: 'badge badge-muted', text: item.domainLabel }),
            el('span', { className: 'badge badge-Q', text: item.quarter }),
            el('span', { style: 'font-size:0.74rem; color:var(--ink-muted);', text: item.cadence })
          ]),
          contentNode
        ]),
        el('div', { className: 'action-controls no-print' }, [
          el('span', { className: 'drag-handle', 'aria-hidden': 'true', title: 'Drag to reorder', text: '⠿' }),
          el('button', {
            type: 'button',
            className: 'icon-btn',
            disabled: fullIndex <= 0,
            'aria-label': 'Move up',
            text: '↑',
            onClick: function () { moveItem(item.id, -1); }
          }),
          el('button', {
            type: 'button',
            className: 'icon-btn',
            disabled: fullIndex >= plan.items.length - 1,
            'aria-label': 'Move down',
            text: '↓',
            onClick: function () { moveItem(item.id, 1); }
          }),
          el('button', {
            type: 'button',
            className: 'icon-btn',
            text: 'Edit',
            onClick: function () {
              state.editingItemId = item.id;
              state.editingText = item.headline;
              render();
            }
          })
        ])
      ]);
    });

    var promptList = (prompts && typeof prompts.buildPrompts === 'function')
      ? prompts.buildPrompts(plan)
      : [];
    var activePrompt = promptList.filter(function (p) { return p.id === state.activePromptId; })[0] || promptList[0];
    var activeResearchDomain = null;
    var activePromptText = activePrompt ? activePrompt.text : '';

    if (activePrompt && Array.isArray(activePrompt.byDomain) && activePrompt.byDomain.length) {
      activeResearchDomain = activePrompt.byDomain.filter(function (d) {
        return d.domainId === state.activePromptDomainId;
      })[0] || activePrompt.byDomain[0];
      state.activePromptDomainId = activeResearchDomain.domainId;
      activePromptText = activeResearchDomain.text;
    }

    var promptSection = activePrompt
      ? el('section', { className: 'panel prompt-panel no-print', id: 'ai-prompts-section' }, [
          el('div', { className: 'section-top' }, [
            el('h2', {}, [
              'AI Prompts',
              infoTip('Copy these prompts into ChatGPT, Claude, Gemini, or any daily AI so it gives advice tailored to your exact 2027 plan.')
            ]),
            el('div', { className: 'domain-tabs', style: 'margin-bottom:0;' }, promptList.map(function (p) {
              return el('button', {
                type: 'button',
                className: 'tab-btn' + (p.id === activePrompt.id ? ' is-active' : ''),
                text: p.label,
                onClick: function () {
                  state.activePromptId = p.id;
                  render();
                }
              });
            }))
          ]),
          activePrompt.byDomain && activePrompt.byDomain.length > 1
            ? el('div', { className: 'prompt-subtabs' }, activePrompt.byDomain.map(function (d) {
                return el('button', {
                  type: 'button',
                  className: 'filter-pill' + (activeResearchDomain && d.domainId === activeResearchDomain.domainId ? ' is-active' : ''),
                  text: d.label,
                  onClick: function () {
                    state.activePromptDomainId = d.domainId;
                    render();
                  }
                });
              }))
            : null,
          el('div', { className: 'prompt-meta-row' }, [
            el('p', { className: 'prompt-hint', text: activePrompt.hint }),
            el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Copy Prompt',
              onClick: function () {
                copyRawText(activePromptText, 'Copied "' + activePrompt.label + '" prompt.');
              }
            })
          ]),
          el('pre', { className: 'prompt-preview', text: activePromptText })
        ])
      : null;

    return el('div', {}, [renderPrintReport(plan), el('div', { className: 'dash-screen' }, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { text: plan.meta.userName ? plan.meta.userName + '\'s 2027 Plan' : plan.meta.theme }),
          el('p', { text: (plan.meta.userName ? plan.meta.theme + ' · ' : '') + 'Focused on ' + plan.meta.anchorLabel + ' · ' + plan.meta.pace + ' pace · ' + plan.meta.weeklyHours })
        ]),
        el('div', { className: 'dash-toolbar no-print' }, [
          el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: 'Open Today →', onClick: function () { showView('today'); } }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: 'AI Prompts',
            onClick: function () {
              var section = document.getElementById('ai-prompts-section');
              if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }),
          el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: 'Print / PDF', onClick: function () { window.print(); } }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: 'Copy Markdown',
            onClick: function () {
              exportPlan.copyMarkdown(plan).then(function (ok) {
                showToast(ok ? 'Plan copied as Markdown.' : 'Could not copy—use Download .md.');
              });
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: 'Download .md',
            onClick: function () {
              exportPlan.downloadMarkdown(plan);
              showToast('Downloaded 2027-strategy-dashboard.md');
            }
          })
        ])
      ]),
      el('section', { className: 'kpi-grid' }, [
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-label', text: 'Overall Score' }),
          el('div', { className: 'kpi-value tabular', text: plan.balance.currentAvg + ' → ' + plan.balance.targetAvg }),
          el('div', { className: 'kpi-sub', text: '+' + plan.balance.deltaAvg + ' point goal' })
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-label', text: 'Focus Areas' }),
          el('div', { className: 'kpi-value tabular', text: plan.meta.focusCount + ' of ' + DATA.DOMAINS.length }),
          el('div', { className: 'kpi-sub', text: 'Top: ' + plan.meta.anchorLabel.split(' ')[0] })
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-label', text: 'Priorities' }),
          el('div', { className: 'kpi-value tabular', text: plan.items.length + ' pts' }),
          el('div', { className: 'kpi-sub', text: 'P1: ' + plan.tierCounts.P1 + ' · P2: ' + plan.tierCounts.P2 + ' · P3: ' + plan.tierCounts.P3 })
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-label', text: 'Weekly Time' }),
          el('div', { className: 'kpi-value', style: 'font-size:1.15rem;', text: plan.meta.weeklyHours }),
          el('div', { className: 'kpi-sub', text: plan.meta.pace + ' pace' })
        ])
      ]),
      el('section', { className: 'overview-grid' }, [
        el('div', { className: 'panel' }, [
          el('div', { className: 'section-top', style: 'margin-bottom:4px;' }, [
            el('h2', { text: '2026 vs 2027 Wheel of Life' })
          ]),
          el('div', { className: 'radar-wrap', style: 'max-width:300px;' }, [dualRadar]),
          el('div', { className: 'radar-legend' }, [
            el('span', { className: 'legend-dot' }, [
              el('span', { className: 'legend-swatch', style: 'background:rgba(100,116,139,0.28); border:1px dashed #64748B;' }),
              '2026 Current'
            ]),
            el('span', { className: 'legend-dot' }, [
              el('span', { className: 'legend-swatch', style: 'background:rgba(212,175,55,0.3); border:1.5px solid #B8901F;' }),
              '2027 Target'
            ])
          ])
        ]),
        el('div', { className: 'panel' }, [
          el('h2', { style: 'font-size:1.05rem;', text: 'About You' }),
          el('div', { className: 'anchor-list' }, [
            el('div', { className: 'anchor-row' }, [
              el('div', { className: 'a-label', text: 'What you have' }),
              el('p', { text: plan.foundation.haveNote })
            ]),
            el('div', { className: 'anchor-row' }, [
              el('div', { className: 'a-label', text: 'What you are good at' }),
              el('p', { text: plan.foundation.strengths.length ? plan.foundation.strengths.join(', ') : 'Steady focus and follow-through' })
            ]),
            el('div', { className: 'anchor-row' }, [
              el('div', { className: 'a-label', text: '2025 → 2026' }),
              el('p', { text: plan.foundation.reflection + (plan.foundation.blockers.length ? ' · Watch for: ' + plan.foundation.blockers.join(', ') : '') })
            ]),
            el('div', { className: 'anchor-row' }, [
              el('div', { className: 'a-label', text: '#1 Habit to stop' }),
              el('p', { text: plan.foundation.topStopDoing })
            ])
          ])
        ])
      ]),
      el('section', { className: 'panel playbook-section' }, [
        el('div', { className: 'section-top' }, [
          el('h2', { text: 'Your Focus Plans' }),
          el('div', { className: 'domain-tabs no-print', style: 'margin-bottom:0;' }, playbookTabs)
        ]),
        el('div', { className: 'playbook-head' }, [
          el('div', {}, [
            el('div', { style: 'display:flex; align-items:center; gap:8px; margin-bottom:4px;' }, [
              el('span', { className: 'tag-code', text: activePB.tag }),
              activePB.isAnchor ? el('span', { className: 'badge badge-P1', text: '★ #1 Priority' }) : null,
              el('span', { className: 'badge badge-muted', text: activePB.stageLabel })
            ]),
            el('h3', { text: activePB.domainLabel + ' — ' + activePB.presetLabel }),
            el('p', { text: activePB.whyPicked }),
            activePB.whyText ? el('p', { className: 'why-quote', text: '“' + activePB.whyText + '”' }) : null
          ]),
          el('span', { className: 'badge badge-accent tabular', text: activePB.currentScore + '/10 → ' + activePB.targetScore + '/10' })
        ]),
        el('div', { className: 'guidance-boxes' }, [
          el('div', { className: 'g-box g-stop' }, [
            el('div', { className: 'g-label', text: 'Stop Doing' }),
            el('p', { text: activePB.stopDoing })
          ]),
          el('div', { className: 'g-box g-metric' }, [
            el('div', { className: 'g-label', text: 'How You Will Know' }),
            el('p', { text: activePB.successMetric })
          ]),
          el('div', { className: 'g-box g-first' }, [
            el('div', { className: 'g-label', text: 'First Step This Week' }),
            el('p', { text: activePB.firstWeekMove })
          ])
        ]),
        el('div', { className: 'quarter-strip' }, [
          el('div', { className: 'q-step' }, [el('strong', { text: 'Q1 · Launch' }), el('span', { text: activePB.quarterPlan.q1 })]),
          el('div', { className: 'q-step' }, [el('strong', { text: 'Q2 · Build' }), el('span', { text: activePB.quarterPlan.q2 })]),
          el('div', { className: 'q-step' }, [el('strong', { text: 'Q3 · Push' }), el('span', { text: activePB.quarterPlan.q3 })]),
          el('div', { className: 'q-step' }, [el('strong', { text: 'Q4 · Lock In' }), el('span', { text: activePB.quarterPlan.q4 })])
        ])
      ]),
      el('section', { className: 'panel', style: 'margin-bottom:18px;' }, [
        el('div', { className: 'section-top' }, [
          el('h2', {}, ['Year Timeline', infoTip('Q1 starts your habits, Q2–Q3 build them, and Q4 is for milestones. Actions are spread evenly so no quarter is overloaded, and none starts before it makes sense.')])
        ]),
        el('p', { className: 'timeline-note', text: 'Q1 · Start the habits → Q2 · Build → Q3 · Push → Q4 · Hit milestones' }),
        el('div', { className: 'roadmap-grid' }, roadmapCols)
      ]),
      el('section', { className: 'panel' }, [
        el('div', { className: 'section-top' }, [
          el('h2', { text: 'Your 2027 Priorities (' + filteredItems.length + ')' }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm no-print',
            text: 'Restore default order',
            onClick: function () {
              state.plan = planner.generatePlan(state.answers);
              persist();
              render();
              showToast('Restored default priority ranking.');
            }
          })
        ]),
        filterBar,
        el('div', { className: 'action-list' }, actionCards.length
          ? actionCards
          : [el('p', { style: 'font-size:0.88rem; color:var(--ink-muted); padding:8px 0;', text: 'No actions match this filter.' })]
        )
      ]),
      promptSection
    ])]);
  }

  var welcomeTimer = null;

  function countdownText() {
    var ms = new Date(2027, 0, 1, 0, 0, 0).getTime() - Date.now();
    if (ms <= 0) return '2027 is here — let\'s make it count.';
    var days = Math.floor(ms / 86400000);
    var hours = Math.floor((ms % 86400000) / 3600000);
    return days + (days === 1 ? ' day ' : ' days ') + hours + (hours === 1 ? ' hour' : ' hours') + ' to go';
  }

  function renderWelcome() {
    var name = planner.cleanText(state.answers.userName, 40);
    var hasProgress = state.maxStepIndex > 0 || Boolean(state.plan);
    var countdownNode = el('p', { className: 'welcome-countdown tabular', 'aria-live': 'off', text: countdownText() });
    welcomeTimer = setInterval(function () { countdownNode.textContent = countdownText(); }, 60000);

    var stepLines = [
      'Rate ' + DATA.DOMAINS.length + ' life areas in 2 minutes',
      'Choose the 3–4 that matter most',
      'One clear goal and your why',
      'Fit the plan to your real week',
      'Timeline, priorities and AI coach prompts'
    ];
    var pathLabels = STEPS.map(function (st) { return st.label; }).concat(['Your 2027 Plan']);

    return el('section', { className: 'welcome' }, [
      el('div', { className: 'welcome-sky', 'aria-hidden': 'true' }),
      el('p', { className: 'welcome-eyebrow', text: 'Your 2027 starts here' }),
      el('h1', { className: 'welcome-title', text: name ? 'Hi ' + name + ', let\'s plan your 2027' : 'Plan a calmer, more focused 2027' }),
      countdownNode,
      el('ol', { className: 'welcome-path' }, pathLabels.map(function (label, i) {
        return el('li', {}, [
          el('span', { className: 'welcome-num tabular', text: String(i + 1) }),
          el('span', {}, [el('strong', { text: label }), el('span', { text: stepLines[i] })])
        ]);
      })),
      el('div', { className: 'welcome-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-lg',
          text: hasProgress ? 'Continue where you left off →' : 'Start my 2027 →',
          onClick: function () {
            if (hasProgress && state.plan) { state.view = 'dashboard'; persist(); render(); return; }
            goToStep(hasProgress ? state.stepId : 'pulse');
          }
        })
      ]),
      el('p', { className: 'welcome-note', text: 'About 10 minutes · Saved only in this browser · No sign-up' })
    ]);
  }

  // Until the user picks areas themselves, the selection follows the recommendation.
  function syncSuggestedFocus() {
    if (state.answers.focusManuallySet) return;
    var recIds = planner.recommendFocusDomains(state.answers.domainRatings, 4).map(function (r) { return r.domainId; });
    state.answers.focusDomainIds = recIds;
    state.answers.anchorDomainId = recIds[0];
    recIds.forEach(ensureDomainConfig);
    if (!state.answers.targetManuallySet) {
      state.answers.targetCount = planner.defaultTargetCount(recIds.length);
    }
  }

  function render() {
    syncSuggestedFocus();
    if (welcomeTimer) { clearInterval(welcomeTimer); welcomeTimer = null; }
    var shell = document.getElementById('workspace-shell');
    if (shell) shell.classList.toggle('is-welcome', state.view === 'welcome');
    renderSidebarAndMobile();
    refs.root.innerHTML = '';
    if (state.view === 'welcome') {
      refs.root.appendChild(renderWelcome());
    } else if (state.view === 'dashboard') {
      refs.root.appendChild(renderDashboard());
    } else if (isTrackView(state.view) && state.plan) {
      refs.root.appendChild(root.RP.trackerUI.render(state.view));
    } else if (state.stepId === 'focus') {
      refs.root.appendChild(renderFocusStep());
    } else if (state.stepId === 'calibrate') {
      refs.root.appendChild(renderCalibrateStep());
    } else if (state.stepId === 'reality') {
      refs.root.appendChild(renderRealityStep());
    } else {
      refs.root.appendChild(renderPulseStep());
    }
  }

  function hydrate() {
    var saved = storage.loadState();
    if (!saved) { state.view = 'welcome'; return; }
    if (saved.answers && saved.answers.domainRatings && Array.isArray(saved.answers.focusDomainIds)) {
      state.answers = saved.answers;
      if (!Array.isArray(state.answers.strengths)) state.answers.strengths = [];
      if (!Array.isArray(state.answers.blockers)) state.answers.blockers = [];
      if (!Array.isArray(state.answers.ownActions)) state.answers.ownActions = [];
      if (!state.answers.domainConfigs) state.answers.domainConfigs = {};
      // Saved before this flag existed: keep picks of anyone who already got past Pick Focus.
      if (typeof state.answers.focusManuallySet !== 'boolean') {
        state.answers.focusManuallySet = (saved.maxStepIndex || 0) >= 2;
      }
      migrateAnswers(state.answers);
      state.answers.focusDomainIds.forEach(ensureDomainConfig);
    }
    var planStale = saved.plan && Array.isArray(saved.plan.playbooks) && saved.plan.playbooks.some(function (pb) { return !getDomain(pb.domainId); });
    if (planStale) {
      // Built with the old 9 areas: send them back to the area picker to rebuild.
      saved.plan = null;
      saved.view = 'step';
      saved.stepId = 'focus';
    }
    if (saved.plan && Array.isArray(saved.plan.items) && Array.isArray(saved.plan.playbooks)) {
      state.plan = saved.plan;
      state.activePlaybookId = saved.plan.playbooks[0] ? saved.plan.playbooks[0].domainId : null;
    }
    if (typeof saved.stepId === 'string' && STEPS.some(function (s) { return s.id === saved.stepId; })) {
      state.stepId = saved.stepId;
    }
    if (typeof saved.maxStepIndex === 'number') {
      state.maxStepIndex = Math.max(0, Math.min(saved.maxStepIndex, STEPS.length - 1));
    }
    if (state.plan) {
      state.tracker = trackerLib.ensureTracker(saved.tracker, state.plan, state.answers.domainRatings, todayKey());
    }
    if ((saved.view === 'dashboard' || isTrackView(saved.view)) && state.plan) {
      state.view = saved.view;
    } else {
      state.view = 'step';
    }
  }

  function init() {
    refs.sidebar = document.getElementById('sidebar');
    refs.mobileHeader = document.getElementById('mobile-header');
    refs.root = document.getElementById('app-root');
    refs.modalBackdrop = document.getElementById('modal-backdrop');
    refs.modalTitle = document.getElementById('modal-title');
    refs.modalBody = document.getElementById('modal-body');
    refs.modalFooter = document.getElementById('modal-footer');
    refs.modalClose = document.getElementById('modal-close');
    refs.toastRegion = document.getElementById('toast-region');

    refs.modalClose.addEventListener('click', closeModal);
    refs.modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === refs.modalBackdrop) closeModal();
    });
    document.addEventListener('click', function () {
      var openTips = document.querySelectorAll('.tip.is-open');
      for (var i = 0; i < openTips.length; i++) {
        openTips[i].classList.remove('is-open');
        openTips[i].setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (!refs.modalBackdrop.hidden) closeModal();
        var openTips = document.querySelectorAll('.tip.is-open');
        for (var i = 0; i < openTips.length; i++) {
          openTips[i].classList.remove('is-open');
          openTips[i].setAttribute('aria-expanded', 'false');
        }
      }
    });

    hydrate();
    render();
  }

  document.addEventListener('DOMContentLoaded', init);

  root.RP = root.RP || {};
  root.RP.app = { init: init, getState: function () { return state; } };
  // Shared helpers for the daily pages in tracker-ui.js.
  root.RP.ui = {
    el: el,
    persist: persist,
    render: render,
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    getDomain: getDomain,
    showView: showView,
    todayKey: todayKey,
    getState: function () { return state; }
  };
})(window);
