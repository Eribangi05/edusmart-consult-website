/* Rules of the app with no screen code: option order, exam scoring, spaced repetition, readiness, merging and backup checks.
   Loaded by the page before app.js, and by the tests in tests/amategeko. */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var EXAM_SIZE = 20, PASS_MARK = 12, EXAM_MS = 20 * 60 * 1000, DAY = 86400000;
  var LANGS = ['rw', 'en', 'fr'];

  function shuffle(a, rnd) {
    a = a.slice(); rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  /* ---------- option order ---------- */
  // "A na B ni ibisubizo by'ukuri", "B and C are correct", "A et B sont corrects"
  var LETTERS = /(^|[^A-Za-z0-9.])[A-Da-d]\s*(?:,|&|na|n’|n'|and|et|cyangwa|or|ou)\s*[A-Da-d](?![A-Za-z0-9.])/;
  // "None of the answers is correct" and "All the answers are correct" only make sense in last place
  var CLOSING = /^\s*(nta\s?gis|(ibi )?i?bisubiz\w* byose|byose ni|none of the|no correct answer|all (the |these )?answers|aucune r|toutes (les|ces) r)/i;
  function texts(o) { return LANGS.map(function (l) { return String(o[l] || ''); }); }
  function refersToLetters(q) { return q.options.some(function (o) { return texts(o).some(function (s) { return LETTERS.test(s); }); }); }
  function isClosing(o) { return !o.image && texts(o).some(function (s) { return CLOSING.test(s); }); }
  function orderOptions(q, rnd) {
    if (refersToLetters(q) || q.options.some(function (o) { return /^\s*[A-D]\s*$/.test(o.rw || ''); })) return q.options.slice();   // also pictures labelled A, B, C, D
    return shuffle(q.options.filter(function (o) { return !isClosing(o); }), rnd).concat(q.options.filter(isClosing));
  }

  /* ---------- question status: held questions wait for a reviewer and are never used for marks ---------- */
  function usable(q) { return !!(q && q.options && q.options.some(function (o) { return o.correct; }) && !(q.review && q.review.status === 'hold')); }

  /* ---------- exam ---------- */
  function newExam(questions, now, rnd) {
    var seen = {}, picked = [];
    shuffle(questions.filter(usable), rnd).forEach(function (q) {
      var key = String(q.stem.rw || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + '|' + ((q.media && q.media.assetId) || '');
      if (picked.length < EXAM_SIZE && !seen[key]) { seen[key] = 1; picked.push(q); }      // the same question is never asked twice in one exam
    });
    return { items: picked.map(function (q) { return { id: q.id, order: orderOptions(q, rnd).map(function (o) { return o.id; }), pick: null, flag: false }; }), i: 0, startedAt: now, endAt: now + EXAM_MS, done: false };
  }
  /** a saved exam, joined to its questions again; null when it cannot be continued */
  function reviveExam(saved, questions) {
    if (!saved || !Array.isArray(saved.items) || !saved.items.length || saved.done || !(saved.endAt > 0)) return null;
    var byId = {}; questions.forEach(function (q) { byId[q.id] = q; });
    var qs = [];
    for (var k = 0; k < saved.items.length; k++) {
      var it = saved.items[k], q = byId[it.id]; if (!q) return null;
      var opts = it.order.map(function (id) { return q.options.find(function (o) { return o.id === id; }); });
      if (opts.length !== q.options.length || opts.some(function (o) { return !o; })) return null;
      qs.push({ q: q, opts: opts, pick: it.pick || null, flag: !!it.flag });
    }
    return { qs: qs, i: Math.min(Math.max(0, saved.i | 0), qs.length - 1), startedAt: saved.startedAt, endAt: saved.endAt, done: false, warned5: !!saved.warned5 };
  }
  function packExam(ex) {
    return { items: ex.qs.map(function (it) { return { id: it.q.id, order: it.opts.map(function (o) { return o.id; }), pick: it.pick, flag: !!it.flag }; }), i: ex.i, startedAt: ex.startedAt, endAt: ex.endAt, done: !!ex.done, warned5: !!ex.warned5 };
  }
  function scoreExam(ex) {
    var r = { score: 0, total: ex.qs.length, cats: {}, missed: [], blank: 0 };
    ex.qs.forEach(function (it) {
      var c = it.q.options.find(function (o) { return o.correct; }), cat = it.q.category || 'rusange';
      var row = r.cats[cat] = r.cats[cat] || { correct: 0, total: 0 }; row.total++;
      if (!it.pick) r.blank++;
      if (c && it.pick === c.id) { r.score++; row.correct++; } else r.missed.push(it.q.id);
    });
    r.pct = r.total ? Math.round(r.score / r.total * 100) : 0;
    r.passed = r.total > 0 && r.score * EXAM_SIZE >= PASS_MARK * r.total;
    return r;
  }

  /* ---------- one learner's record of one question ----------
     { box, seen, correct, wrong, t, b:[c,w], d:{device:[c,w]} }
     b = answers from before devices were counted apart (or from an older app); d = answers per device. Totals are b plus every d, so
     practice done on two devices adds up and syncing twice never counts it twice. */
  function norm(st) {
    st = Object.assign({ box: 0, seen: 0, correct: 0, wrong: 0 }, st || {});
    var d = {}, c = 0, w = 0;
    Object.keys(st.d || {}).forEach(function (k) { var v = st.d[k]; if (Array.isArray(v)) { d[k] = [v[0] | 0, v[1] | 0]; c += v[0] | 0; w += v[1] | 0; } });
    var correct = Math.max(st.correct | 0, 0), wrong = Math.max(st.wrong | 0, (st.seen | 0) - correct, 0);
    var b = Array.isArray(st.b) ? st.b : [0, 0];
    b = [Math.max(b[0] | 0, correct - c), Math.max(b[1] | 0, wrong - w)];
    return total({ box: Math.min(5, Math.max(0, st.box | 0)), t: +st.t || 0, b: b, d: d });
  }
  function total(st) {
    var c = st.b[0], w = st.b[1]; Object.keys(st.d).forEach(function (k) { c += st.d[k][0]; w += st.d[k][1]; });
    st.correct = c; st.wrong = w; st.seen = c + w; return st;
  }
  function record(st, ok, device, now) {
    st = norm(st); var v = st.d[device] || [0, 0];
    st.d[device] = ok ? [v[0] + 1, v[1]] : [v[0], v[1] + 1];
    st.box = ok ? Math.min(5, st.box + 1) : 0;          // a wrong answer goes back to the start, so it is asked again soon
    st.t = now; return total(st);
  }

  /* ---------- merging two copies of a learner's progress ---------- */
  function mergeStat(x, y) {
    if (!x) return norm(y); if (!y) return norm(x);
    x = norm(x); y = norm(y); var d = {}, ks = Object.keys(Object.assign({}, x.d, y.d));
    ks.forEach(function (k) { var p = x.d[k] || [0, 0], q = y.d[k] || [0, 0]; d[k] = (q[0] + q[1] > p[0] + p[1]) ? q : p; });
    var b = (y.b[0] + y.b[1] > x.b[0] + x.b[1] || (y.b[0] + y.b[1] === x.b[0] + x.b[1] && y.b[0] > x.b[0])) ? y.b : x.b;
    var later = y.t > x.t || (y.t === x.t && (y.seen > x.seen || (y.seen === x.seen && y.box > x.box))) ? y : x;
    return total({ box: later.box, t: Math.max(x.t, y.t), b: b, d: d });
  }
  function examKey(h) { return [h.date, h.score, h.total].join('|'); }
  function mergeHistory(a, b) {
    var seen = {}, out = [];
    a.concat(b).forEach(function (h) { if (!h || typeof h !== 'object') return; var k = examKey(h); if (!seen[k]) { seen[k] = 1; out.push(h); } });
    return out.sort(function (x, y) { return (y.date || 0) - (x.date || 0); }).slice(0, 50);
  }
  function since2(at) { return function (o, time) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (time(o[k]) > at) r[k] = o[k]; }); return r; }; }
  function afterReset(p, at) {
    if (!at || (p.resetAt || 0) >= at) return p;
    var since = since2(at), q = {}; Object.keys(p.qstats || {}).forEach(function (k) { if ((p.qstats[k].t || 0) > at) q[k] = p.qstats[k]; });
    return Object.assign({}, p, { qstats: q, history: (p.history || []).filter(function (h) { return (h.date || 0) > at; }),
      cards: since(p.cards, function (c) { return c[1]; }), marks: since(p.marks, Math.abs) });
  }
  function mergeMarks(a, b) {        // bookmarks: +time when set, -time when removed; the later one counts
    var out = Object.assign({}, a || {}); Object.keys(b || {}).forEach(function (k) { if (!out[k] || Math.abs(b[k]) > Math.abs(out[k])) out[k] = b[k]; }); return out;
  }
  /** newerIsB: settings such as the test date come from the newer copy. Answers, exams and bookmarks from both copies are kept. */
  function mergeProgress(a, b, newerIsB) {
    a = a || {}; b = b || {};
    var at = Math.max(a.resetAt || 0, b.resetAt || 0); a = afterReset(a, at); b = afterReset(b, at);
    var out = Object.assign({}, newerIsB ? a : b, newerIsB ? b : a), qs = {}, x = a.qstats || {}, y = b.qstats || {};
    Object.keys(Object.assign({}, x, y)).forEach(function (id) { qs[id] = mergeStat(x[id], y[id]); });
    out.qstats = qs; out.history = mergeHistory(a.history || [], b.history || []);
    if (a.marks || b.marks) out.marks = mergeMarks(a.marks, b.marks);
    if (a.cards || b.cards) { out.cards = Object.assign({}, a.cards); Object.keys(b.cards || {}).forEach(function (k) { var m = out.cards[k]; if (!m || b.cards[k][1] > m[1]) out.cards[k] = b.cards[k]; }); }   // [box, time] per sign
    if (at) out.resetAt = at; else delete out.resetAt;
    if (a.daily && b.daily) out.daily = a.daily.key === b.daily.key ? { key: a.daily.key, count: Math.max(a.daily.count, b.daily.count) } : ((newerIsB ? b : a).daily);
    return out;
  }

  /* ---------- what to practise ---------- */
  var WAIT = [0, 1, 3, 7, 16, 35];                      // days until a question comes back, by box
  function dueAt(st) { return !st || !st.seen ? Infinity : (st.t || 0) + WAIT[Math.min(5, st.box | 0)] * DAY; }
  function isMistake(st) { return !!st && (st.wrong || 0) > 0 && (st.box | 0) < 2; }   // leaves the list after two right answers in a row
  function pick(mode, questions, qstats, marks, now, rnd) {
    rnd = rnd || Math.random; marks = marks || {};
    var list = questions.filter(usable).filter(function (q) {
      var st = qstats[q.id];
      if (mode === 'mistakes') return isMistake(st);
      if (mode === 'marks') return marks[q.id] > 0;
      if (mode === 'due') return !!st && dueAt(st) <= now;
      if (mode === 'new') return !st || !st.seen;
      return true;
    });
    return list.map(function (q) { var st = qstats[q.id]; return { q: q, w: (!st || !st.seen ? 0.5 : st.box) + rnd() * 0.9 }; })
      .sort(function (a, b) { return a.w - b.w; }).map(function (x) { return x.q; });
  }

  /* ---------- readiness: 60% from questions known (two or more right answers in a row count in full), 40% from the last three exams ---------- */
  function readiness(questions, qstats, history) {
    var all = questions.filter(usable), known = 0, seen = 0;
    all.forEach(function (q) { var st = qstats[q.id]; if (st && st.seen) { seen++; known += Math.min(2, st.box | 0) / 2; } });
    var last = (history || []).slice(0, 3), exam = last.length ? last.reduce(function (a, h) { return a + (h.pct || 0); }, 0) / 3 / 100 : 0;
    var k = all.length ? known / all.length : 0;
    return { pct: Math.round(k * 60 + exam * 40), known: Math.round(known), seen: seen, total: all.length, exams: last.length };
  }

  /* ---------- backup files ---------- */
  var isObj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
  var str = function (v, n) { return String(v == null ? '' : v).slice(0, n || 200); };
  var picture = function (v) { return typeof v === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null; };
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v : 0; };
  function cleanProgress(p) {
    var out = { qstats: {}, history: [] };
    Object.keys(isObj(p.qstats) ? p.qstats : {}).forEach(function (k) { if (/^[\w.-]{1,40}$/.test(k) && isObj(p.qstats[k])) out.qstats[k] = norm(p.qstats[k]); });
    (Array.isArray(p.history) ? p.history : []).forEach(function (h) {
      if (!isObj(h) || !num(h.date)) return;
      var cats = {}; Object.keys(isObj(h.cats) ? h.cats : {}).forEach(function (c) { if (/^\w{1,30}$/.test(c) && isObj(h.cats[c])) cats[c] = { correct: num(h.cats[c].correct), total: num(h.cats[c].total) }; });
      out.history.push({ date: h.date, score: num(h.score), total: num(h.total) || EXAM_SIZE, pct: num(h.pct), passed: !!h.passed, cats: cats, missed: (Array.isArray(h.missed) ? h.missed : []).map(function (x) { return str(x, 40); }) });
    });
    if (num(p.testDate)) out.testDate = p.testDate; if (num(p.dailyGoal)) out.dailyGoal = p.dailyGoal; if (num(p.resetAt)) out.resetAt = p.resetAt;
    if (isObj(p.daily)) out.daily = { key: str(p.daily.key, 12), count: num(p.daily.count) };
    if (isObj(p.cards)) { out.cards = {}; Object.keys(p.cards).forEach(function (k) { var c = p.cards[k]; if (/^[\w.-]{1,20}$/.test(k) && Array.isArray(c)) out.cards[k] = [Math.min(5, Math.max(0, num(c[0]))), num(c[1])]; }); }
    if (isObj(p.marks)) { out.marks = {}; Object.keys(p.marks).forEach(function (k) { if (/^[\w.-]{1,40}$/.test(k) && num(p.marks[k])) out.marks[k] = p.marks[k]; }); }
    if (isObj(p.assignment) && Array.isArray(p.assignment.cats)) out.assignment = { cats: p.assignment.cats.filter(function (c) { return /^\w{1,30}$/.test(c); }), note: str(p.assignment.note), date: num(p.assignment.date), by: str(p.assignment.by, 80) };
    return out;
  }
  /** { ok, data } with only known, safe fields, or { ok:false, reason }. Nothing is changed on the device by this check. */
  function checkBackup(text) {
    var d; try { d = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not_json' }; }
    if (!isObj(d) || (d.format !== 'amategeko-backup-v1' && d.format !== 'amategeko-backup-v2')) return { ok: false, reason: 'format' };
    if (!Array.isArray(d.accounts) || !isObj(d.progress) || !isObj(d.school)) return { ok: false, reason: 'incomplete' };
    var seen = {}, accounts = [];
    for (var i = 0; i < d.accounts.length; i++) {
      var a = d.accounts[i]; if (!isObj(a) || !/^\d{10}$/.test(a.phone) || seen[a.phone]) return { ok: false, reason: 'account' };
      seen[a.phone] = 1; accounts.push({ phone: a.phone, name: str(a.name, 80) || a.phone, createdAt: num(a.createdAt) });
    }
    if (d.counts && d.counts.accounts !== accounts.length) return { ok: false, reason: 'incomplete' };
    var progress = {}; Object.keys(d.progress).forEach(function (k) { if ((seen[k] || k === '__owner__') && isObj(d.progress[k])) progress[k] = cleanProgress(d.progress[k]); });
    return { ok: true, data: { date: num(d.date), accounts: accounts, progress: progress,
      school: { name: str(d.school.name, 120), location: str(d.school.location, 160), contact: str(d.school.contact, 160), logo: picture(d.school.logo), stamp: picture(d.school.stamp) },
      reports: (Array.isArray(d.reports) ? d.reports : []).filter(isObj).map(function (r) { return { qid: str(r.qid, 40), stem: str(r.stem), reason: str(r.reason, 20), note: str(r.note, 500), by: str(r.by, 80), phone: str(r.phone, 15), date: num(r.date) }; }) } };
  }

  return { EXAM_SIZE: EXAM_SIZE, PASS_MARK: PASS_MARK, EXAM_MS: EXAM_MS, shuffle: shuffle, refersToLetters: refersToLetters, isClosing: isClosing, orderOptions: orderOptions, usable: usable,
    newExam: newExam, reviveExam: reviveExam, packExam: packExam, scoreExam: scoreExam, norm: norm, record: record, mergeStat: mergeStat, mergeHistory: mergeHistory, mergeProgress: mergeProgress,
    dueAt: dueAt, isMistake: isMistake, pick: pick, readiness: readiness, checkBackup: checkBackup };
});
