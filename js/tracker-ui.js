(function (root) {
  'use strict';

  // The daily pages (Today, My goals, Month, Reflect) built on top of the 2027 plan.
  var T = root.RP && root.RP.tracker;
  var DATA = root.RP && root.RP.DATA;
  var charts = root.RP && root.RP.charts;

  function ui() { return root.RP.ui; }
  function S() { return ui().getState(); }
  function el(tag, attrs, children) { return ui().el(tag, attrs, children); }

  // Saves and redraws; keeps keyboard focus on the field with this id, if given.
  function save(focusId) {
    ui().persist();
    ui().render();
    if (focusId) {
      var node = document.getElementById(focusId);
      if (node) node.focus();
    }
  }

  function fmtDay(key, withWeekday) {
    var opts = withWeekday === false ? { day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' };
    return T.parseKey(key).toLocaleDateString('en-GB', opts);
  }

  function fmtMonth(y, m) {
    return new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }

  function pageHeader(title, sub, right) {
    return el('div', { className: 'page-header' }, [
      el('div', {}, [el('h1', { text: title }), sub ? el('p', { text: sub }) : null]),
      right || null
    ]);
  }

  function panel(title, right, body, extraClass) {
    return el('section', { className: 'panel trk-panel' + (extraClass ? ' ' + extraClass : '') }, [
      el('div', { className: 'section-top' }, [el('h2', { text: title }), right || null]),
      el('div', { className: 'trk-panel-body' }, body)
    ]);
  }

  function bar(pct, label) {
    return el('div', {
      className: 'trk-bar',
      role: 'progressbar',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': String(pct),
      'aria-label': label || 'Progress'
    }, [el('span', { style: 'width:' + Math.max(0, Math.min(100, pct)) + '%' })]);
  }

  function checkRow(checked, label, onToggle, sub, onRemove) {
    return el('div', { className: 'trk-check' + (checked ? ' is-done' : '') }, [
      el('label', {}, [
        el('input', { type: 'checkbox', checked: checked, onChange: onToggle }),
        el('span', { className: 'trk-check-text' }, [
          el('span', { text: label }),
          sub ? el('small', { text: sub }) : null
        ])
      ]),
      onRemove ? el('button', { type: 'button', className: 'trk-x', 'aria-label': 'Remove ' + label, text: '×', onClick: onRemove }) : null
    ]);
  }

  // A one-line add form; Enter or the button adds.
  function addForm(inputId, placeholder, onAdd, disabled) {
    var input = el('input', {
      id: inputId,
      type: 'text',
      className: 'text-input',
      maxlength: '140',
      placeholder: placeholder,
      disabled: disabled,
      'aria-label': placeholder
    });
    return el('form', {
      className: 'trk-add',
      onSubmit: function (ev) {
        ev.preventDefault();
        if (input.value.trim()) onAdd(input.value);
      }
    }, [input, el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Add', disabled: disabled })]);
  }

  function moodPicker(key) {
    var t = S().tracker;
    return el('div', { className: 'trk-moods', role: 'group', 'aria-label': 'Mood for ' + fmtDay(key) }, T.MOODS.map(function (m) {
      var on = t.moods[key] === m.value;
      return el('button', {
        type: 'button',
        className: 'trk-mood' + (on ? ' is-on' : ''),
        'aria-pressed': on ? 'true' : 'false',
        onClick: function () {
          if (on) delete t.moods[key]; else t.moods[key] = m.value;
          save();
        }
      }, [el('span', { className: 'trk-dot', style: 'background:' + m.color }), m.label]);
    }));
  }

  function taskList(key, inputId) {
    var t = S().tracker;
    var tasks = T.tasksOn(t, key);
    return el('div', { className: 'trk-list' }, [
      tasks.length ? null : el('p', { className: 'trk-empty', text: 'No tasks yet.' }),
      el('div', {}, tasks.map(function (task) {
        return checkRow(task.done, task.text, function () {
          task.done = !task.done;
          save();
        }, null, function () {
          t.tasks = t.tasks.filter(function (x) { return x.id !== task.id; });
          save();
        });
      })),
      addForm(inputId, 'Add a task', function (text) {
        T.addTask(t, text, key);
        save(inputId);
      })
    ]);
  }

  function editHabits() {
    var t = S().tracker;
    var draft = t.habits.map(function (h) { return { id: h.id, name: h.name, unit: h.unit, perDay: h.perDay }; });
    var list = el('div', { className: 'trk-habit-edit' });

    function draw() {
      list.innerHTML = '';
      draft.forEach(function (h, idx) {
        list.appendChild(el('div', { className: 'trk-habit-edit-row' }, [
          el('input', { type: 'text', className: 'text-input', maxlength: '30', value: h.name, 'aria-label': 'Habit name', onInput: function (ev) { h.name = ev.target.value; } }),
          el('input', { type: 'number', className: 'text-input', min: '1', max: '50', value: String(h.perDay), 'aria-label': h.name + ' per day', onInput: function (ev) { h.perDay = ev.target.value; } }),
          el('input', { type: 'text', className: 'text-input', maxlength: '16', value: h.unit, 'aria-label': h.name + ' unit', onInput: function (ev) { h.unit = ev.target.value; } }),
          el('button', { type: 'button', className: 'trk-x', 'aria-label': 'Remove ' + h.name, text: '×', onClick: function () { draft.splice(idx, 1); draw(); } })
        ]));
      });
      if (draft.length < 6) {
        list.appendChild(el('button', {
          type: 'button',
          className: 'btn btn-sm',
          text: '+ Add a habit',
          onClick: function () { draft.push({ id: T.uid('h'), name: 'New habit', unit: 'times', perDay: 1 }); draw(); }
        }));
      }
    }
    draw();

    ui().openModal('Edit habits', [
      el('p', { className: 'trk-muted', text: 'Name, how many a day counts as done, and the unit. Up to 6 habits.' }),
      el('div', { className: 'trk-habit-edit-head' }, [el('span', { text: 'Habit' }), el('span', { text: 'Per day' }), el('span', { text: 'Unit' }), el('span')]),
      list
    ], [
      el('button', { type: 'button', className: 'btn', text: 'Cancel', onClick: ui().closeModal }),
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        text: 'Save habits',
        onClick: function () {
          t.habits = draft.filter(function (h) { return String(h.name).trim(); }).map(function (h) {
            return {
              id: h.id,
              name: String(h.name).trim().slice(0, 30),
              unit: String(h.unit || 'times').trim().slice(0, 16) || 'times',
              perDay: Math.max(1, Math.min(50, Math.round(Number(h.perDay)) || 1))
            };
          });
          ui().closeModal();
          save();
        }
      })
    ]);
  }

  // ---------- Today ----------
  function renderToday() {
    var st = S();
    var t = st.tracker;
    var key = ui().todayKey();
    var q = T.quarterFor(key);
    var before2027 = T.parseKey(key).getFullYear() < 2027;
    var steps = T.stepsFor(st.plan, t, key);
    var stepsDone = steps.filter(function (s) { return s.done; }).length;
    var tasks = T.tasksOn(t, key);
    var tasksDone = tasks.filter(function (x) { return x.done; }).length;
    var dayPct = T.dayProgress(t, key);

    var stepsPanel = panel('Your plan this quarter', el('span', { className: 'badge badge-muted tabular', text: stepsDone + ' / ' + steps.length + ' done' }), [
      el('p', { className: 'trk-muted', text: (before2027 ? 'Get ready for ' : '') + q + ' · ' + T.QUARTER_NAMES[q] + '. Tick a step off when it is done.' }),
      el('div', {}, steps.map(function (s) {
        return checkRow(s.done, s.item.headline, function () {
          if (s.done) delete t.done[s.item.id]; else t.done[s.item.id] = key;
          save();
        }, s.item.domainLabel + ' · ' + (s.item.cadence || s.item.quarter));
      }))
    ], 'trk-span-2');

    var tasksPanel = panel('Tasks', el('span', { className: 'badge badge-muted tabular', text: tasks.length ? Math.round((tasksDone / tasks.length) * 100) + '%' : '0%' }), [
      bar(tasks.length ? Math.round((tasksDone / tasks.length) * 100) : 0, 'Tasks done today'),
      taskList(key, 'trk-today-task')
    ]);

    var habitsPanel = panel('Habits', el('button', { type: 'button', className: 'btn btn-ghost btn-sm', text: 'Edit habits', onClick: editHabits }), [
      t.habits.length ? null : el('p', { className: 'trk-empty', text: 'No habits yet. Add one with Edit habits.' }),
      el('div', {}, t.habits.map(function (h) {
        var count = T.habitCount(t, h.id, key);
        var met = count >= h.perDay;
        return el('div', { className: 'trk-habit' + (met ? ' is-met' : '') }, [
          el('div', { className: 'trk-habit-top' }, [
            el('div', {}, [
              el('strong', { text: h.name }),
              el('small', { className: 'tabular', text: count + ' / ' + h.perDay + ' ' + h.unit + (met ? ' ✓' : '') })
            ]),
            el('div', { className: 'trk-stepper' }, [
              el('button', { type: 'button', className: 'trk-step-btn', 'aria-label': 'One less ' + h.name, text: '−', disabled: count === 0, onClick: function () { T.stepHabit(t, h.id, key, -1); save(); } }),
              el('button', { type: 'button', className: 'trk-step-btn', 'aria-label': 'One more ' + h.name, text: '+', onClick: function () { T.stepHabit(t, h.id, key, 1); save(); } })
            ])
          ]),
          bar(Math.round((Math.min(count, h.perDay) / h.perDay) * 100), h.name)
        ]);
      }))
    ]);

    var note = el('textarea', {
      className: 'text-input trk-note',
      rows: '3',
      maxlength: '400',
      placeholder: 'One line about today. What went well? What was hard?',
      'aria-label': 'Note for today',
      onInput: function (ev) {
        var v = ev.target.value.trim();
        if (v) t.notes[key] = ev.target.value.slice(0, 400); else delete t.notes[key];
        ui().persist();
      }
    });
    note.value = t.notes[key] || '';

    return el('div', { className: 'trk-page' }, [
      pageHeader('Today', fmtDay(key) + ' · small steps from your 2027 plan.', el('div', { className: 'trk-day-score' }, [
        el('strong', { className: 'tabular', text: dayPct + '%' }),
        el('span', { text: 'of today done' })
      ])),
      el('div', { className: 'trk-grid' }, [
        panel('How do you feel?', null, [moodPicker(key)], 'trk-span-2'),
        stepsPanel,
        tasksPanel,
        habitsPanel,
        panel('Note for today', null, [note], 'trk-span-2')
      ])
    ]);
  }

  // ---------- My goals ----------
  function renderGoals() {
    var st = S();
    var t = st.tracker;
    var key = ui().todayKey();
    var pbs = st.plan.playbooks;

    var cards = pbs.map(function (pb) {
      var g = t.goals[pb.domainId];
      var pct = T.goalPercent(g);
      var items = st.plan.items.filter(function (it) { return it.domainId === pb.domainId; });
      var doneCount = items.filter(function (it) { return t.done[it.id]; }).length;
      var editing = st.goalEditId === pb.domainId;
      var title = pb.isCustom && pb.targetText ? pb.targetText : pb.presetLabel;

      var editor = null;
      if (editing) {
        var targetIn = el('input', { type: 'number', className: 'text-input', min: '1', max: '1000', value: String(g.target), 'aria-label': 'Number to reach', id: 'trk-goal-target' });
        var unitIn = el('input', { type: 'text', className: 'text-input', maxlength: '20', value: g.unit, 'aria-label': 'What you count' });
        editor = el('form', {
          className: 'trk-goal-edit',
          onSubmit: function (ev) {
            ev.preventDefault();
            g.target = Math.max(1, Math.min(1000, Math.round(Number(targetIn.value)) || 1));
            g.unit = unitIn.value.trim().slice(0, 20) || 'steps';
            st.goalEditId = null;
            save();
          }
        }, [
          el('label', {}, [el('span', { text: 'Number to reach' }), targetIn]),
          el('label', {}, [el('span', { text: 'What you count' }), unitIn]),
          el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Save' })
        ]);
      }

      return el('article', { className: 'panel trk-goal' }, [
        el('div', { className: 'trk-goal-kicker' }, [
          el('span', { className: 'tag-code', text: pb.tag }),
          el('span', { text: (pb.isAnchor ? '★ #1 · ' : '') + pb.shortLabel })
        ]),
        el('h3', { text: title }),
        el('p', { className: 'trk-muted', text: 'Done when: ' + pb.successMetric }),
        el('div', { className: 'trk-goal-count' }, [
          el('strong', { className: 'tabular', text: g.count + ' / ' + g.target }),
          el('span', { text: g.unit }),
          el('span', { className: 'trk-goal-pct tabular', text: pct + '%' })
        ]),
        bar(pct, title),
        el('div', { className: 'trk-goal-actions' }, [
          el('div', { className: 'trk-stepper' }, [
            el('button', { type: 'button', className: 'trk-step-btn', 'aria-label': 'One less for ' + title, text: '−', disabled: g.count === 0, onClick: function () { T.stepGoal(t, pb.domainId, -1); save(); } }),
            el('button', { type: 'button', className: 'trk-step-btn', 'aria-label': 'One more for ' + title, text: '+', onClick: function () { T.stepGoal(t, pb.domainId, 1); save(); } })
          ]),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            text: editing ? 'Cancel' : 'Edit number',
            onClick: function () { st.goalEditId = editing ? null : pb.domainId; save(editing ? null : 'trk-goal-target'); }
          })
        ]),
        editor,
        el('details', { className: 'trk-goal-steps' }, [
          el('summary', { text: 'Plan steps · ' + doneCount + ' of ' + items.length + ' done' }),
          el('div', {}, items.map(function (it) {
            var done = Boolean(t.done[it.id]);
            return checkRow(done, it.headline, function () {
              if (done) delete t.done[it.id]; else t.done[it.id] = key;
              save();
            }, it.quarter + ' · ' + (it.cadence || ''));
          }))
        ])
      ]);
    });

    return el('div', { className: 'trk-page' }, [
      pageHeader('My goals', pbs.length + ' goals, each with a number to reach. Tap + every time you move forward.', null),
      el('div', { className: 'trk-goal-grid' }, cards)
    ]);
  }

  // ---------- Month ----------
  function renderMonth() {
    var st = S();
    var t = st.tracker;
    var today = ui().todayKey();
    var todayD = T.parseKey(today);
    if (!st.monthCursor) st.monthCursor = { y: todayD.getFullYear(), m: todayD.getMonth() };
    var cur = st.monthCursor;
    var weeks = T.monthGrid(cur.y, cur.m);
    var monthKey = cur.y + '-' + (cur.m < 9 ? '0' : '') + (cur.m + 1);
    var inThisMonth = function (k) { return T.monthKey(k) === monthKey; };
    if (!st.selectedDate || !inThisMonth(st.selectedDate)) {
      st.selectedDate = inThisMonth(today) ? today : monthKey + '-01';
    }
    var sel = st.selectedDate;

    function moveMonth(delta) {
      var d = new Date(cur.y, cur.m + delta, 1);
      st.monthCursor = { y: d.getFullYear(), m: d.getMonth() };
      st.selectedDate = null;
      ui().render();
    }

    var head = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) {
      return el('div', { className: 'trk-cal-head', text: d });
    });
    var cells = [];
    weeks.forEach(function (week) {
      week.forEach(function (day) {
        var tasks = T.tasksOn(t, day.date);
        var mood = t.moods[day.date];
        var moodInfo = mood ? T.MOODS[mood - 1] : null;
        cells.push(el('button', {
          type: 'button',
          className: 'trk-cal-day' + (day.inMonth ? '' : ' is-out') + (day.date === today ? ' is-today' : '') + (day.date === sel ? ' is-selected' : ''),
          'aria-label': fmtDay(day.date) + (tasks.length ? ', ' + tasks.length + ' tasks' : '') + (moodInfo ? ', mood ' + moodInfo.label : ''),
          'aria-pressed': day.date === sel ? 'true' : 'false',
          onClick: function () {
            // A day from the next or previous month opens that month.
            var d = T.parseKey(day.date);
            st.monthCursor = { y: d.getFullYear(), m: d.getMonth() };
            st.selectedDate = day.date;
            ui().render();
          }
        }, [
          el('span', { className: 'trk-cal-num' }, [
            String(day.day),
            moodInfo ? el('span', { className: 'trk-dot', style: 'background:' + moodInfo.color }) : null
          ])
        ].concat(tasks.slice(0, 2).map(function (x) {
          return el('span', { className: 'trk-chip' + (x.done ? ' is-done' : ''), text: x.text });
        })).concat([
          tasks.length > 2 ? el('span', { className: 'trk-more', text: '+' + (tasks.length - 2) }) : null,
          tasks.length ? el('span', { className: 'trk-count', text: String(tasks.length) }) : null
        ])));
      });
    });

    var top = T.top5For(t, monthKey + '-01');
    var topDone = top.filter(function (x) { return x.done; }).length;
    var topPanel = panel('Top 5 of the month', top.length ? el('span', { className: 'badge badge-muted tabular', text: topDone + ' of ' + top.length + ' done' }) : null, [
      top.length ? null : el('p', { className: 'trk-empty', text: 'Five things that would make this month a good one.' }),
      el('div', {}, top.map(function (x) {
        return checkRow(x.done, x.text, function () { x.done = !x.done; save(); }, null, function () {
          t.top5[monthKey] = top.filter(function (y) { return y.id !== x.id; });
          save();
        });
      })),
      top.length < 5 ? addForm('trk-top5-add', 'Add a priority', function (text) {
        top.push({ id: T.uid('p'), text: text.replace(/\s+/g, ' ').trim().slice(0, 100), done: false });
        save('trk-top5-add');
      }) : null
    ]);

    var dayPanel = panel(fmtDay(sel), sel === today ? el('span', { className: 'badge badge-accent', text: 'Today' }) : null, [
      taskList(sel, 'trk-day-task')
    ]);

    return el('div', { className: 'trk-page' }, [
      pageHeader(fmtMonth(cur.y, cur.m), 'Five priorities for the month and every task on its date. Tap a day to plan it.', el('div', { className: 'trk-month-nav' }, [
        el('button', { type: 'button', className: 'btn btn-sm', 'aria-label': 'Previous month', text: '‹', onClick: function () { moveMonth(-1); } }),
        el('button', { type: 'button', className: 'btn btn-sm', text: 'This month', onClick: function () { st.monthCursor = null; st.selectedDate = null; ui().render(); } }),
        el('button', { type: 'button', className: 'btn btn-sm', 'aria-label': 'Next month', text: '›', onClick: function () { moveMonth(1); } })
      ])),
      el('div', { className: 'trk-month' }, [
        el('section', { className: 'panel trk-cal' }, [el('div', { className: 'trk-cal-grid' }, head.concat(cells))]),
        el('div', { className: 'trk-month-side' }, [topPanel, dayPanel])
      ])
    ]);
  }

  // ---------- Reflect ----------
  function updateRatings() {
    var st = S();
    var t = st.tracker;
    var latest = t.ratingHistory[t.ratingHistory.length - 1].scores;
    var draft = {};
    DATA.DOMAINS.forEach(function (d) { draft[d.id] = latest[d.id] || d.defaultScore; });

    var rows = DATA.DOMAINS.map(function (d) {
      var val = el('span', { className: 'slider-val tabular', text: draft[d.id] });
      return el('div', { className: 'trk-rate-row' }, [
        el('span', { text: d.shortLabel }),
        el('input', {
          type: 'range', min: '1', max: '10', step: '1', value: String(draft[d.id]), className: 'range-input',
          'aria-label': d.label + ' score out of 10',
          onInput: function (ev) { draft[d.id] = Number(ev.target.value); val.textContent = ev.target.value; }
        }),
        val
      ]);
    });

    ui().openModal('Update your life ratings', [
      el('p', { className: 'trk-muted', text: 'How satisfied are you today with each area (1–10)? Do this once a month to see the change.' })
    ].concat(rows), [
      el('button', { type: 'button', className: 'btn', text: 'Cancel', onClick: ui().closeModal }),
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        text: 'Save ratings',
        onClick: function () {
          var key = ui().todayKey();
          var last = t.ratingHistory[t.ratingHistory.length - 1];
          // A second update on the same day replaces that day's ratings.
          if (t.ratingHistory.length > 1 && last.date === key) t.ratingHistory.pop();
          t.ratingHistory.push({ date: key, scores: draft });
          ui().closeModal();
          save();
          ui().showToast('Ratings saved for ' + fmtDay(key, false) + '.');
        }
      })
    ]);
  }

  function renderReflect() {
    var st = S();
    var t = st.tracker;
    var key = ui().todayKey();
    var strip = T.moodStrip(t, key, 35);
    var avg = T.moodAverage(strip);
    var first = t.ratingHistory[0];
    var last = t.ratingHistory[t.ratingHistory.length - 1];
    var hasChange = t.ratingHistory.length > 1;
    var wheel = charts.renderWheelOfLife(DATA.DOMAINS, first.scores, hasChange ? last.scores : null, {
      size: 320, radius: 92, labelOffset: 26, focusIds: st.plan.playbooks.map(function (p) { return p.domainId; })
    });

    var lifts = T.whatLiftsYou(t).filter(function (x) { return x.withDays && x.withoutDays; });
    var notes = Object.keys(t.notes).sort().reverse().slice(0, 10);

    return el('div', { className: 'trk-page' }, [
      pageHeader('Reflect', 'One tap a day for your mood, and your life ratings over time. In a month you will see what lifts you.', null),
      el('div', { className: 'trk-grid' }, [
        panel('How do you feel today?', null, [moodPicker(key)]),
        el('section', { className: 'panel trk-panel trk-avg' }, [
          el('strong', { className: 'tabular', text: avg.avg === null ? '–' : String(avg.avg) }),
          el('span', { text: avg.days ? 'average out of 5 · last 35 days · ' + avg.days + ' days marked' : 'Mark your mood to start your average' })
        ]),
        panel('Last 35 days', el('div', { className: 'trk-legend' }, T.MOODS.map(function (m) {
          return el('span', {}, [el('span', { className: 'trk-dot', style: 'background:' + m.color }), m.label]);
        })), [
          el('div', { className: 'trk-strip' }, strip.map(function (d) {
            var m = d.mood ? T.MOODS[d.mood - 1] : null;
            return el('span', {
              className: 'trk-strip-day' + (m ? '' : ' is-empty') + (d.date === key ? ' is-today' : ''),
              style: m ? 'background:' + m.color : null,
              title: fmtDay(d.date) + (m ? ' · ' + m.label : ' · not marked'),
              'aria-label': fmtDay(d.date) + (m ? ' ' + m.label : ' not marked')
            });
          }))
        ], 'trk-span-2'),
        panel('Life ratings over time', el('button', { type: 'button', className: 'btn btn-sm', text: 'Update ratings', onClick: updateRatings }), [
          el('p', { className: 'trk-muted', text: hasChange
            ? 'Grey dashed: ' + fmtDay(first.date, false) + ' · gold: ' + fmtDay(last.date, false) + '.'
            : 'Your ratings from ' + fmtDay(first.date, false) + '. Update them once a month to see the change.' }),
          el('div', { className: 'trk-wheel' }, [wheel])
        ]),
        panel('What lifts you', null, [
          el('p', { className: 'trk-muted', text: 'Your average mood on days you kept each habit, and days you did not.' }),
          lifts.length ? el('div', {}, lifts.map(function (x) {
            var better = x.withAvg >= x.withoutAvg;
            return el('div', { className: 'trk-lift' }, [
              el('strong', { text: x.habit.name }),
              el('span', { className: 'tabular' + (better ? ' is-up' : ''), text: 'with it ' + x.withAvg + ' · without ' + x.withoutAvg })
            ]);
          })) : el('p', { className: 'trk-empty', text: 'Mark your mood and habits for a few days, including some days without a habit, to see this.' }),
          el('h3', { className: 'trk-sub', text: 'Notes' }),
          notes.length ? el('div', {}, notes.map(function (k) {
            return el('div', { className: 'trk-note-item' }, [el('small', { text: fmtDay(k, false) }), el('p', { text: t.notes[k] })]);
          })) : el('p', { className: 'trk-empty', text: 'Notes you write on the Today page show up here.' })
        ])
      ])
    ]);
  }

  function render(view) {
    if (view === 'goals') return renderGoals();
    if (view === 'month') return renderMonth();
    if (view === 'reflect') return renderReflect();
    return renderToday();
  }

  root.RP = root.RP || {};
  root.RP.trackerUI = { render: render };
})(window);
