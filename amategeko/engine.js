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
  function blank(o) { return !o.image && !texts(o).join('').trim(); }      // the answers are printed inside the picture, next to their letters
  function orderOptions(q, rnd) {
    if (refersToLetters(q) || q.options.some(blank) || q.options.some(function (o) { return /^\s*[A-D]\s*$/.test(o.rw || ''); })) return q.options.slice();   // also pictures labelled A, B, C, D
    return shuffle(q.options.filter(function (o) { return !isClosing(o); }), rnd).concat(q.options.filter(isClosing));
  }

  /* ---------- question status: held questions wait for a reviewer and are never used for marks ---------- */
  function usable(q) {
    return !!(q && q.options && q.options.some(function (o) { return o.correct; }) && !(q.review && q.review.status === 'hold')
      && ((q.media && q.media.assetId) || !q.options.some(blank)));                // an empty answer with no picture cannot be answered
  }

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
  /** simulator results, one record per scenario: the later record counts, the best score of both is kept */
  function mergeSims(a, b) {
    var out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(function (k) {
      var x = out[k], y = b[k]; if (!x) { out[k] = y; return; }
      var z = Object.assign({}, (y.t || 0) > (x.t || 0) ? y : x), p = function (v) { return v && v.best && v.best[1] ? v.best[0] / v.best[1] : -1; }, top = p(x) >= p(y) ? x.best : y.best;
      if (top) z.best = top; if (x.n || y.n) z.n = Math.max(x.n || 0, y.n || 0);
      if (x.h || y.h) { var seen = {}; z.h = (x.h || []).concat(y.h || []).filter(function (e) { return seen[e[0]] ? false : seen[e[0]] = true; }).sort(function (e, f) { return e[0] - f[0]; }).slice(-12); } out[k] = z;
    });
    return out;
  }
  function afterReset(p, at) {
    if (!at || (p.resetAt || 0) >= at) return p;
    var since = since2(at), q = {}; Object.keys(p.qstats || {}).forEach(function (k) { if ((p.qstats[k].t || 0) > at) q[k] = p.qstats[k]; });
    return Object.assign({}, p, { qstats: q, history: (p.history || []).filter(function (h) { return (h.date || 0) > at; }),
      cards: since(p.cards, function (c) { return c[1]; }), marks: since(p.marks, Math.abs), sims: since(p.sims, function (x) { return x.t || 0; }) }, p.career ? { career: { v: 1, e: (p.career.e || []).filter(function (e) { return e.t > at; }) } } : {}, p.roam ? { roam: p.roam.filter(function (e) { return e.t > at; }) } : {});
  }
  function mergeMarks(a, b) {        // bookmarks: +time when set, -time when removed; the later one counts
    var out = Object.assign({}, a || {}); Object.keys(b || {}).forEach(function (k) { if (!out[k] || Math.abs(b[k]) > Math.abs(out[k])) out[k] = b[k]; }); return out;
  }
  /* Career Mode keeps events (career.js): both copies together, each event once, in the order of time. A 'base' stands for everything before it, and the later base counts */
  function mergeCareer(a, b) {
    var seen = {}, l = ((a && a.e) || []).concat((b && b.e) || []).filter(function (e) { var k = e.i + e.k; return seen[k] ? false : seen[k] = true; }).sort(function (x, y) { return x.t - y.t || (x.i < y.i ? -1 : 1); }), c = l.filter(function (e) { return e.k === 'base'; }).pop();
    return { v: 1, e: c ? [c].concat(l.filter(function (e) { return e.t > c.t; })) : l };
  }
  function mergeRoam(a, b) { var seen = {}; return (a || []).concat(b || []).filter(function (e) { return seen[e.t] ? false : seen[e.t] = true; }).sort(function (x, y) { return x.t - y.t; }).slice(-30); }
  /** newerIsB: settings such as the test date come from the newer copy. Answers, exams and bookmarks from both copies are kept. */
  function mergeProgress(a, b, newerIsB) {
    a = a || {}; b = b || {};
    var at = Math.max(a.resetAt || 0, b.resetAt || 0); a = afterReset(a, at); b = afterReset(b, at);
    var out = Object.assign({}, newerIsB ? a : b, newerIsB ? b : a), qs = {}, x = a.qstats || {}, y = b.qstats || {};
    Object.keys(Object.assign({}, x, y)).forEach(function (id) { qs[id] = mergeStat(x[id], y[id]); });
    out.qstats = qs; out.history = mergeHistory(a.history || [], b.history || []);
    if (a.marks || b.marks) out.marks = mergeMarks(a.marks, b.marks);
    if (a.cards || b.cards) { out.cards = Object.assign({}, a.cards); Object.keys(b.cards || {}).forEach(function (k) { var m = out.cards[k]; if (!m || b.cards[k][1] > m[1]) out.cards[k] = b.cards[k]; }); }   // [box, time] per sign
    if (a.sims || b.sims) out.sims = mergeSims(a.sims, b.sims);
    if (a.career || b.career) out.career = mergeCareer(a.career, b.career); if (a.roam || b.roam) out.roam = mergeRoam(a.roam, b.roam);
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
      if (mode === 'focus') return !st || !st.seen || st.box < 3 || dueAt(st) <= now;      // leaves out what is already known and not due yet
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

  /* ---------- the study plan: what to do next, from this learner's own results only, and why ----------
     x = { questions, qstats, history, marks, now, sims:[{id,cats,lvl}], book:{id:{miss,last,t}} }. Every step says its kind and the numbers behind it;
     the wording is on the screen side. Nothing is suggested without a reason in the learner's record. */
  function topics(questions, qstats) {
    var by = {};
    questions.filter(usable).forEach(function (q) {
      var c = q.category || 'rusange', r = by[c] = by[c] || { cat: c, n: 0, seen: 0, known: 0, right: 0, asked: 0 }, st = qstats[q.id]; r.n++;
      if (st && st.seen) { r.seen++; r.right += st.correct || 0; r.asked += st.seen; if (st.box >= 2) r.known++; }
    });
    return Object.keys(by).map(function (c) { var r = by[c]; r.acc = r.asked ? r.right / r.asked : null; return r; });
  }
  function weakTopics(questions, qstats) {       // at least four different questions answered, under 70% right, and something left to learn
    return topics(questions, qstats).filter(function (r) { return r.seen >= 4 && r.acc < 0.7 && r.known < r.n; }).sort(function (a, b) { return a.acc - b.acc; });
  }
  function plan(x) {
    var qs = x.questions.filter(usable), st = x.qstats || {}, book = x.book || {}, sims = x.sims || [], out = [], now = x.now, hist = x.history || [];
    var bad = qs.filter(function (q) { return isMistake(st[q.id]); }), seen = qs.filter(function (q) { return st[q.id] && st[q.id].seen; }), weak = weakTopics(qs, st);
    if (!seen.length) {
      out.push({ kind: 'first', n: 10 }); out.push({ kind: 'lesson', cat: 'rusange' });
      var easy = sims.filter(function (s) { return !book[s.id]; }).sort(function (a, b) { return a.lvl - b.lvl; })[0]; if (easy) out.push({ kind: 'sim', id: easy.id, why: 'start' });
      return out;
    }
    if (bad.length) out.push({ kind: 'mistakes', n: bad.length });
    var redo = sims.map(function (s) { return { s: s, m: ((book[s.id] || {}).miss || []).length }; }).filter(function (v) { return v.m; }).sort(function (a, b) { return b.m - a.m; })[0];
    if (redo) out.push({ kind: 'sim', id: redo.s.id, why: 'missed', n: redo.m });
    if (weak[0]) out.push({ kind: 'topic', cat: weak[0].cat, right: weak[0].right, asked: weak[0].asked });
    var codes = {}; bad.forEach(function (q) { if (q.sign) codes[q.sign] = (codes[q.sign] || 0) + 1; });
    var list = Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; }); if (list.length) out.push({ kind: 'signs', codes: list.slice(0, 4), n: list.length });
    var due = qs.filter(function (q) { return st[q.id] && dueAt(st[q.id]) <= now && !isMistake(st[q.id]); }).length; if (due) out.push({ kind: 'due', n: due });
    if (!redo) weak.some(function (w) {
      var s = sims.filter(function (v) { return !book[v.id] && v.cats.indexOf(w.cat) >= 0; }).sort(function (a, b) { return a.cats.indexOf(w.cat) - b.cats.indexOf(w.cat) || a.lvl - b.lvl; })[0];
      if (s) out.push({ kind: 'sim', id: s.id, why: 'topic', cat: w.cat }); return !!s;
    });
    var arts = {}; bad.forEach(function (q) { if (q.ref) { var k = q.ref.doc + '|' + q.ref.article; (arts[k] = arts[k] || { ref: q.ref, n: 0 }).n++; } });
    var art = Object.keys(arts).map(function (k) { return arts[k]; }).sort(function (a, b) { return b.n - a.n; })[0]; if (art && art.n >= 2) out.push({ kind: 'law', doc: art.ref.doc, article: art.ref.article, page: art.ref.page, n: art.n });
    var fresh = qs.length - seen.length, last = hist[0], days = last ? Math.floor((now - last.date) / DAY) : null, ready = seen.length >= Math.min(60, qs.length * 0.5);
    if (ready && (days === null || days >= 3)) out.push({ kind: 'exam', days: days, seen: seen.length });
    if (fresh) out.push({ kind: 'new', n: fresh, total: qs.length });
    if (!out.length) out.push({ kind: 'exam', days: days, seen: seen.length });
    return out;
  }

  /* ---------- one learner at a glance, for the teacher ---------- */
  function overview(p, questions, now) {
    p = p || {}; var st = p.qstats || {}, h = p.history || [], sims = p.sims || {}, last = 0, week = 0, seen = 0;
    Object.keys(st).forEach(function (k) { var s = st[k]; if (!s.seen) return; seen++; if (s.t > last) last = s.t; if (now - s.t < 7 * DAY) week++; });
    h.forEach(function (e) { if (e.date > last) last = e.date; }); Object.keys(sims).forEach(function (k) { if (sims[k].t > last) last = sims[k].t; });
    var three = h.slice(0, 3), r = readiness(questions, st, h), weak = weakTopics(questions, st);
    return { exams: h.length, best: h.length ? Math.max.apply(null, h.map(function (e) { return e.pct; })) : 0, avg: h.length ? Math.round(h.reduce(function (a, e) { return a + e.pct; }, 0) / h.length) : 0,
      seen: seen, week: week, last: last, known: r.known, total: r.total, pct: r.pct, sims: Object.keys(sims).filter(function (k) { return k[0] !== '_'; }).length, weak: weak,
      ready: three.filter(function (e) { return e.passed; }).length >= 2, passed: h.some(function (e) { return e.passed; }), quiet: now - last > 14 * DAY };
  }

  /* ---------- milestones: only what was learned. Nothing for speed, streaks or time spent, so there is no reason to rush ---------- */
  function milestones(x) {
    var qs = x.questions.filter(usable), st = x.qstats || {}, book = x.book || {}, sims = x.sims || [], cards = x.cards || {}, by = {};
    var seen = 0, known = 0, fixed = 0;
    qs.forEach(function (q) {
      var s = st[q.id], c = by[q.category] = by[q.category] || { n: 0, seen: 0 }; c.n++; if (!s || !s.seen) return;
      seen++; c.seen++; if ((s.box | 0) >= 2) { known++; if (s.wrong > 0) fixed++; }
    });
    var cats = Object.keys(by), full = function (r) { return !!r && !!r.best && r.best[1] > 0 && r.best[0] === r.best[1]; }, out = [], add = function (id, n, of) { if (of > 0) out.push({ id: id, n: Math.min(n, of), of: of }); };
    add('start', seen, Math.min(10, qs.length)); add('topics', cats.filter(function (c) { return by[c].seen >= Math.min(5, by[c].n); }).length, cats.length); add('fixed', fixed, 10);
    add('pass', (x.history || []).some(function (h) { return h.passed; }) ? 1 : 0, 1);
    add('sims', sims.filter(function (s) { return book[s.id]; }).length, sims.length); add('safe', sims.filter(function (s) { return full(book[s.id]); }).length, sims.length);
    add('signs', Object.keys(cards).filter(function (k) { return cards[k][0] >= 3; }).length, x.signs || 0);
    add('half', known, Math.ceil(qs.length / 2)); add('known', known, qs.length);
    return out;
  }

  /* ---------- search in three languages: accents, capitals and apostrophes do not matter ---------- */
  function fold(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  /** items: [{ head, body }] already folded. Every word must be found; a match in the head counts more. */
  function find(items, query) {
    var words = fold(query).split(' ').filter(Boolean); if (!words.length) return [];
    var whole = words.join(' '), code = whole.replace(/ /g, '');
    return items.map(function (it) {
      var score = 0, all = ' ' + it.head + ' ' + it.body;
      if (it.code && it.code === code) score = 100;
      else if (words.every(function (w) { return all.indexOf(w.length < 3 ? ' ' + w : w) >= 0; })) {
        score = 1; words.forEach(function (w) { if ((' ' + it.head).indexOf(' ' + w) >= 0) score += 5; else if (it.head.indexOf(w) >= 0) score += 2; else if (all.indexOf(' ' + w) >= 0) score += 1; });
        if (words.length > 1 && all.indexOf(whole) >= 0) score += 4; if (it.head === whole) score += 20;
      }
      return { it: it, score: score };
    }).filter(function (x) { return x.score; }).sort(function (a, b) { return b.score - a.score; }).map(function (x) { return x.it; });
  }

  /* ---------- backup files ---------- */
  var isObj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
  var str = function (v, n) { return String(v == null ? '' : v).slice(0, n || 200); };
  var picture = function (v) { return typeof v === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null; };
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v : 0; };
  /* plain values only: numbers, short words, lists and objects with simple names, a few levels deep */
  function plain(v, n) { if (typeof v === 'number') return num(v); if (typeof v === 'boolean') return v; if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 80); if (!v || n < 1) return null; if (Array.isArray(v)) return v.slice(0, 400).map(function (x) { return plain(x, n - 1); }); if (!isObj(v)) return null; var o = {}; Object.keys(v).slice(0, 200).forEach(function (k) { if (/^\w{1,30}$/.test(k) && k !== '__proto__') o[k] = plain(v[k], n - 1); }); return o; }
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
    if (isObj(p.sims)) { out.sims = {}; Object.keys(p.sims).forEach(function (k) {
      var x = p.sims[k], two = function (v) { return Array.isArray(v) && num(v[1]) > 0 ? [num(v[0]), num(v[1])] : null; }; if (!/^\w{1,30}$/.test(k) || !isObj(x) || !two(x.last)) return;
      out.sims[k] = { n: num(x.n), t: num(x.t), last: two(x.last), best: two(x.best) || two(x.last), miss: (Array.isArray(x.miss) ? x.miss : []).map(function (m) { return typeof m === 'string' && /^[a-z][\w.]{0,19}$/i.test(m) ? m : num(m); }).slice(0, 30), ok: num(x.ok), all: num(x.all), hf: num(x.hf), ha: num(x.ha) };
      if (Array.isArray(x.h)) out.sims[k].h = x.h.filter(function (e) { return Array.isArray(e) && num(e[0]) > 0 && num(e[2]) > 0; }).slice(-12).map(function (e) { return [0, 1, 2, 3, 4].map(function (i) { return num(e[i]); }); });
    }); }
    if (isObj(p.career) && Array.isArray(p.career.e)) out.career = { v: 1, e: p.career.e.filter(function (e) { return isObj(e) && /^[\w.]{1,20}$/.test(e.i) && /^\w{1,12}$/.test(e.k) && num(e.t) > 0; }).slice(-4000).map(function (e) { return plain(e, 6); }) };
    if (Array.isArray(p.roam)) out.roam = p.roam.filter(function (e) { return isObj(e) && num(e.t) > 0; }).slice(-30).map(function (e) { return plain(e, 3); });
    if (isObj(p.marks)) { out.marks = {}; Object.keys(p.marks).forEach(function (k) { if (/^[\w.-]{1,40}$/.test(k) && num(p.marks[k])) out.marks[k] = p.marks[k]; }); }
    if (isObj(p.assignment) && Array.isArray(p.assignment.cats)) out.assignment = { cats: p.assignment.cats.filter(function (c) { return /^\w{1,30}$/.test(c); }), sims: (Array.isArray(p.assignment.sims) ? p.assignment.sims : []).filter(function (c) { return /^\w{1,30}$/.test(c); }).slice(0, 40), note: str(p.assignment.note), date: num(p.assignment.date), by: str(p.assignment.by, 80) };
    return out;
  }
  /** { ok, data } with only known, safe fields, or { ok:false, reason }. Nothing is changed on the device by this check. */
  function checkBackup(text) {
    var d; try { d = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not_json' }; }
    if (!isObj(d) || (d.format !== 'amategeko-backup-v1' && d.format !== 'amategeko-backup-v2')) return { ok: false, reason: 'format' };
    if (!Array.isArray(d.accounts) || !isObj(d.progress) || !isObj(d.school)) return { ok: false, reason: 'incomplete' };
    var seen = {}, accounts = [];
    for (var i = 0; i < d.accounts.length; i++) {
      var a = d.accounts[i]; if (!isObj(a) || !/^(\d{10}|\+\d{8,15})$/.test(a.phone) || seen[a.phone]) return { ok: false, reason: 'account' };
      seen[a.phone] = 1; accounts.push({ phone: a.phone, name: str(a.name, 80) || a.phone, createdAt: num(a.createdAt) });
    }
    if (d.counts && d.counts.accounts !== accounts.length) return { ok: false, reason: 'incomplete' };
    var progress = {}; Object.keys(d.progress).forEach(function (k) { if ((seen[k] || k === '__owner__') && isObj(d.progress[k])) progress[k] = cleanProgress(d.progress[k]); });
    return { ok: true, data: { date: num(d.date), accounts: accounts, progress: progress,
      school: { name: str(d.school.name, 120), location: str(d.school.location, 160), contact: str(d.school.contact, 160), logo: picture(d.school.logo), stamp: picture(d.school.stamp) },
      reports: (Array.isArray(d.reports) ? d.reports : []).filter(isObj).map(function (r) { return { qid: str(r.qid, 40), stem: str(r.stem), reason: str(r.reason, 20), note: str(r.note, 500), by: str(r.by, 80), phone: str(r.phone, 15), date: num(r.date), kind: str(r.kind, 12) || 'question', lang: str(r.lang, 2), at: str(r.at, 60), done: num(r.done) }; }) } };
  }

  return { EXAM_SIZE: EXAM_SIZE, PASS_MARK: PASS_MARK, EXAM_MS: EXAM_MS, shuffle: shuffle, refersToLetters: refersToLetters, isClosing: isClosing, orderOptions: orderOptions, usable: usable,
    newExam: newExam, reviveExam: reviveExam, packExam: packExam, scoreExam: scoreExam, norm: norm, record: record, mergeStat: mergeStat, mergeHistory: mergeHistory, mergeProgress: mergeProgress,
    dueAt: dueAt, isMistake: isMistake, pick: pick, readiness: readiness, topics: topics, weakTopics: weakTopics, plan: plan, overview: overview, milestones: milestones, fold: fold, find: find, checkBackup: checkBackup };
});
