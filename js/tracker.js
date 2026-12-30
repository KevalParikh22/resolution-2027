(function (root) {
  'use strict';

  // Day-to-day tracking that turns the 2027 plan into daily steps.
  // Pure data helpers; the pages that use them live in tracker-ui.js.

  var MOODS = [
    { value: 1, label: 'Hard', color: '#C2410C' },
    { value: 2, label: 'So-so', color: '#E9A23B' },
    { value: 3, label: 'Steady', color: '#C9B48A' },
    { value: 4, label: 'Good', color: '#6B9AC4' },
    { value: 5, label: 'Great', color: '#2F7D5B' }
  ];

  var DEFAULT_HABITS = [
    { id: 'h-water', name: 'Water', unit: 'glasses', perDay: 8 },
    { id: 'h-move', name: 'Move or workout', unit: 'session', perDay: 1 },
    { id: 'h-calm', name: 'Quiet minutes', unit: 'session', perDay: 1 }
  ];

  var QUARTER_NAMES = { Q1: 'Launch', Q2: 'Build', Q3: 'Push', Q4: 'Lock in' };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseKey(key) {
    var p = String(key).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function addDays(key, n) {
    var d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }

  function monthKey(key) { return String(key).slice(0, 7); }

  // Before 2027 you are preparing for Q1; after 2027 the plan stays on Q4.
  function quarterFor(key) {
    var d = parseKey(key);
    if (d.getFullYear() < 2027) return 'Q1';
    if (d.getFullYear() > 2027) return 'Q4';
    return 'Q' + (Math.floor(d.getMonth() / 3) + 1);
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function clampInt(v, min, max) {
    var n = Math.round(Number(v));
    if (isNaN(n)) n = min;
    return Math.max(min, Math.min(max, n));
  }

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  // Creates or repairs the tracker for a plan, keeping everything already logged.
  function ensureTracker(saved, plan, ratings, todayKey) {
    var t = isObj(saved) ? saved : {};
    if (!t.startedAt) t.startedAt = todayKey;
    if (!isObj(t.goals)) t.goals = {};
    if (!isObj(t.done)) t.done = {};
    if (!Array.isArray(t.tasks)) t.tasks = [];
    if (!Array.isArray(t.habits)) t.habits = DEFAULT_HABITS.map(function (h) { return { id: h.id, name: h.name, unit: h.unit, perDay: h.perDay }; });
    if (!isObj(t.habitLog)) t.habitLog = {};
    if (!isObj(t.top5)) t.top5 = {};
    if (!isObj(t.moods)) t.moods = {};
    if (!isObj(t.notes)) t.notes = {};
    if (!Array.isArray(t.ratingHistory)) t.ratingHistory = [];
    if (!t.ratingHistory.length && ratings) {
      var scores = {};
      for (var id in ratings) {
        if (Object.prototype.hasOwnProperty.call(ratings, id)) scores[id] = ratings[id].score;
      }
      t.ratingHistory.push({ date: todayKey, scores: scores });
    }
    var pbs = plan && Array.isArray(plan.playbooks) ? plan.playbooks : [];
    for (var i = 0; i < pbs.length; i++) {
      var g = t.goals[pbs[i].domainId];
      if (!isObj(g)) t.goals[pbs[i].domainId] = { count: 0, target: 12, unit: 'steps' };
    }
    return t;
  }

  // Plan actions for the quarter that holds this day, with whether each is ticked off.
  function stepsFor(plan, tracker, key) {
    var q = quarterFor(key);
    var items = plan && Array.isArray(plan.items) ? plan.items : [];
    return items.filter(function (it) { return it.quarter === q; }).map(function (it) {
      return { item: it, done: Boolean(tracker.done[it.id]) };
    });
  }

  function tasksOn(tracker, key) {
    return tracker.tasks.filter(function (t) { return t.date === key; });
  }

  function addTask(tracker, text, key) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!clean) return null;
    var task = { id: uid('t'), text: clean, date: key, done: false };
    tracker.tasks.push(task);
    return task;
  }

  function habitCount(tracker, habitId, key) {
    var day = tracker.habitLog[key];
    return day && day[habitId] ? day[habitId] : 0;
  }

  function stepHabit(tracker, habitId, key, delta) {
    var habit = tracker.habits.filter(function (h) { return h.id === habitId; })[0];
    if (!habit) return 0;
    if (!isObj(tracker.habitLog[key])) tracker.habitLog[key] = {};
    var next = clampInt(habitCount(tracker, habitId, key) + delta, 0, Math.max(habit.perDay * 3, 20));
    tracker.habitLog[key][habitId] = next;
    return next;
  }

  function habitMet(tracker, habit, key) {
    return habitCount(tracker, habit.id, key) >= habit.perDay;
  }

  // Share of the day's tasks and habits that are done.
  function dayProgress(tracker, key) {
    var tasks = tasksOn(tracker, key);
    var total = tasks.length + tracker.habits.length;
    var done = tasks.filter(function (t) { return t.done; }).length;
    for (var i = 0; i < tracker.habits.length; i++) {
      if (habitMet(tracker, tracker.habits[i], key)) done++;
    }
    return total ? Math.round((done / total) * 100) : 0;
  }

  function stepGoal(tracker, domainId, delta) {
    var g = tracker.goals[domainId];
    if (!g) return 0;
    g.count = clampInt(g.count + delta, 0, Math.max(g.target, 1) * 2);
    return g.count;
  }

  function goalPercent(goal) {
    if (!goal || !goal.target) return 0;
    return Math.min(100, Math.round((goal.count / goal.target) * 100));
  }

  // Last N days ending on endKey, oldest first.
  function moodStrip(tracker, endKey, days) {
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var k = addDays(endKey, -i);
      out.push({ date: k, mood: tracker.moods[k] || null });
    }
    return out;
  }

  function moodAverage(strip) {
    var sum = 0;
    var n = 0;
    for (var i = 0; i < strip.length; i++) {
      if (strip[i].mood) { sum += strip[i].mood; n++; }
    }
    return n ? { avg: Math.round((sum / n) * 10) / 10, days: n } : { avg: null, days: 0 };
  }

  // Average mood on days a habit was met vs days it was not, for days with a mood logged.
  function whatLiftsYou(tracker) {
    return tracker.habits.map(function (h) {
      var withSum = 0, withN = 0, withoutSum = 0, withoutN = 0;
      for (var key in tracker.moods) {
        if (!Object.prototype.hasOwnProperty.call(tracker.moods, key)) continue;
        var m = tracker.moods[key];
        if (!m) continue;
        if (habitMet(tracker, h, key)) { withSum += m; withN++; } else { withoutSum += m; withoutN++; }
      }
      return {
        habit: h,
        withAvg: withN ? Math.round((withSum / withN) * 10) / 10 : null,
        withoutAvg: withoutN ? Math.round((withoutSum / withoutN) * 10) / 10 : null,
        withDays: withN,
        withoutDays: withoutN
      };
    });
  }

  // Monday-first weeks covering the month; days outside it have inMonth false.
  function monthGrid(year, month) {
    var first = new Date(year, month, 1);
    var start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
    var weeks = [];
    var cur = start;
    do {
      var week = [];
      for (var i = 0; i < 7; i++) {
        week.push({ date: dateKey(cur), day: cur.getDate(), inMonth: cur.getMonth() === month });
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
      }
      weeks.push(week);
    } while (cur.getMonth() === month);
    return weeks;
  }

  function top5For(tracker, key) {
    var mk = monthKey(key);
    if (!Array.isArray(tracker.top5[mk])) tracker.top5[mk] = [];
    return tracker.top5[mk];
  }

  var tracker = {
    MOODS: MOODS,
    DEFAULT_HABITS: DEFAULT_HABITS,
    QUARTER_NAMES: QUARTER_NAMES,
    dateKey: dateKey,
    parseKey: parseKey,
    addDays: addDays,
    monthKey: monthKey,
    quarterFor: quarterFor,
    uid: uid,
    ensureTracker: ensureTracker,
    stepsFor: stepsFor,
    tasksOn: tasksOn,
    addTask: addTask,
    habitCount: habitCount,
    stepHabit: stepHabit,
    habitMet: habitMet,
    dayProgress: dayProgress,
    stepGoal: stepGoal,
    goalPercent: goalPercent,
    moodStrip: moodStrip,
    moodAverage: moodAverage,
    whatLiftsYou: whatLiftsYou,
    monthGrid: monthGrid,
    top5For: top5For
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = tracker;
  } else {
    root.RP = root.RP || {};
    root.RP.tracker = tracker;
  }
})(typeof window !== 'undefined' ? window : globalThis);
