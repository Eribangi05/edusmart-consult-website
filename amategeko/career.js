/* career.js: the rules of Career Mode: simulated money, fines with their deadlines, the condition of the vehicles, immobilising and impounding, reputation and stages. No drawing here.
   Nothing but EVENTS is kept ({v, e: [{i: id, t: time, k: kind, ...}]}). Money, fines and vehicles are worked out from them every time, in order, so the balance can never differ from the
   ledger, a fine cannot be paid twice, and two devices can be put together by joining their events (engine.js, mergeCareer). An event that is not allowed is not kept.
   All amounts and days come from data/career.json, which says for each one whether it comes from the law, from the owner, or is our own game value. No real money, no real fine.
     Career.use(J)   Career.fresh()   Career.state(C)   Career.add(C, kind, data, now) -> {ok, why, st}   Career.offers(st, places)   Career.quote(kind, m)
     Career.cause(st, v)   Career.may(st, id)   Career.free(st, id) what getting a vehicle back costs   Career.price(st, what, id)   Career.next(st)   Career.status(st, id) */
(function (f) { if (typeof module === 'object') module.exports = f(); else window.Career = f(); })(function () {
  'use strict';
  var J = null, MEMO = { c: null, n: -1, last: '', s: null };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r100(v) { return Math.round(v / 100) * 100; }
  function fresh() { return { v: 1, e: [] }; }
  function blank() { return { on: 0, day: 1, cash: 0, tx: [], fines: [], veh: {}, use: null, rep: J.start.rep, jobs: 0, paid: 0, marks: [], kinds: {}, stage: 1, news: [], mis: {}, clean: 0, earned: 0, spent: 0 }; }
  /* the only place where money moves */
  function money(st, ev, cat, amt, more) { amt = Math.round(amt); if (!amt) return; var q = Object.assign({ id: ev.i + (st.tx.length && st.tx[st.tx.length - 1].ev === ev.i ? '.' + st.tx.length : ''), ev: ev.i, t: ev.t, day: st.day, cat: cat, amt: amt, from: st.cash, to: st.cash + amt }, more || {}); st.cash += amt; if (amt > 0) st.earned += amt; else st.spent -= amt; st.tx.push(q); }
  function news(st, k, o) { st.news.push(Object.assign({ day: st.day, k: k }, o || {})); }
  function car(type, cat, o) { var q = J.vehicles[type] || {}; return Object.assign({ id: type, cat: cat, cond: 100, tyres: 100, fuel: q.tank || 40, svc: 0, km: 0, ins: 0, insp: 0, st: 'ok' }, o || {}); }
  function open_(st) { return st.fines.filter(function (f) { return f.st === 'open' || f.st === 'late' || f.st === 'review'; }); }
  function owed(st, id) { return open_(st).filter(function (f) { return !id || f.veh === id; }).reduce(function (a, f) { return a + f.amt + (f.more || 0); }, 0); }
  /* why the police may hold this vehicle (Law 014/2026, Article 12): no insurance, no inspection, a defect that makes it unsafe */
  function cause(st, v) { var l = []; if (st.day > v.ins) l.push('ins'); if (st.day > v.insp) l.push('insp'); if (v.cond < J.care.defect || v.tyres < J.care.bald) l.push('defect'); return l; }
  function may(st, id) { var v = st.veh[id || st.use]; if (!st.on || !v) return 'none'; if (v.st !== 'ok') return v.st; if (v.cond < J.care.dead) return 'broken'; if (v.fuel < J.care.dry) return 'fuel'; return ''; }
  function impound(st, v, why) { v.st = 'impound'; v.why = why; v.since = st.day; news(st, 'impound', { veh: v.id, why: why }); }

  /* days go by: deadlines of the fines, answers to reviews, vehicles that were not put right */
  function clock(st, n, ev) {
    for (; n > 0; n--) {
      st.day++; open_(st).forEach(function (f) {
        if (f.st === 'review') { if (st.day < f.rev) return; f.seen = 1; if (f.r === 'speed' && f.v - f.lim <= J.fine.clear) { f.st = 'cleared'; news(st, 'cleared', { f: f.id }); return; } f.st = f.was; f.due += J.fine.answer; news(st, 'upheld', { f: f.id }); return; }
        if (f.st === 'open' && st.day > f.due) { f.st = 'late'; f.more = Math.round(f.amt * J.fine.extra / 100); f.due = f.due + J.fine.days2; news(st, 'late', { f: f.id }); }
        else if (f.st === 'late' && st.day > f.due) { var v = st.veh[f.veh]; if (v && v.st !== 'impound') impound(st, v, 'fine'); }
        else if (f.due - st.day === J.fine.warn) news(st, 'soon', { f: f.id });
      });
      Object.keys(st.veh).forEach(function (k) { var v = st.veh[k]; if (v.st === 'held' && !cause(st, v).length) v.st = 'ok'; if (v.st === 'held' && st.day > v.until) impound(st, v, v.why); if (st.day === v.ins - J.care.warn) news(st, 'ins', { veh: k }); if (st.day === v.insp - J.care.warn) news(st, 'insp', { veh: k }); });
    }
  }
  /* what a drive does to the vehicle. One drive stands for a day's work: scale */
  function wear(st, v, q) {
    var km = (q.m || 0) / 1000 * J.work.scale, a = J.vehicles[v.id] || {}, h = q.hit || [0, 0, 0]; v.km += km; v.svc += km; v.fuel = Math.max(0, v.fuel - (q.l != null ? q.l : km * (a.use || 8) / 100 * (1 + 0.02 * (q.jerk || 0))));      /* l: the litres that were really burnt (fuel-view.js); older events have none */
    var w = J.care.wear; v.cond = clamp(v.cond - km * w.km * (v.svc > J.care.service ? 2 : 1) - h[0] * w.crash - h[1] * w.tap, 0, 100); v.tyres = clamp(v.tyres - km * w.tyre - (q.jerk || 0) * w.jerk - h[2] * w.kerb, 0, 100);
  }
  function kind(id) { return J.jobs.find(function (q) { return q.id === id; }); }
  function quote(id, m) { var k = kind(id); return r100(k.base + k.km * m / 1000 * J.work.scale); }
  /* the pay of a finished job: for reaching the place and for how it was driven. Nothing is paid for speed */
  function bill(st, q) {
    var k = kind(q.j), all = quote(q.j, q.d), l = [['fee', all]], h = q.hit || [0, 0, 0], g = J.work.bonus; if (!q.cr && !q.fined) { if (q.sc >= g[1][0]) l.push(['safe', r100(all * g[1][1] / 100)]); else if (q.sc >= g[0][0]) l.push(['safe', r100(all * g[0][1] / 100)]); }
    if (st.rep >= J.work.trust[0]) l.push(['trust', r100(all * J.work.trust[1] / 100)]); if (k.soft && q.jerk > 1) l.push(['rough', -r100(all * Math.min(J.work.rough[1], J.work.rough[0] * (q.jerk - 1)) / 100)]); if (h[0]) l.push(['damage', -r100(all * Math.min(100, 50 * h[0]) / 100)]); if (q.sc < J.work.low[0]) l.push(['poor', -r100(all * J.work.low[1] / 100)]);
    var sum = l.reduce(function (a, x) { return a + x[1]; }, 0); return { l: l, sum: Math.max(0, sum) };
  }
  function avg(st) { var l = st.marks.slice(-J.work.last); return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length) : 0; }
  /* what the next stage asks for: [[what, have, need]] */
  function next(st) { var q = J.stages[st.stage]; if (!q) return null; var n = q.need; return [['jobs', st.paid, n.jobs], ['avg', avg(st), n.avg], ['mis', Object.keys(st.mis).length, n.mis], ['rep', Math.round(st.rep), n.rep], ['late', st.fines.filter(function (f) { return f.st === 'late'; }).length ? 0 : 1, 1]]; }
  function rise(st) { var l = next(st); if (l && l.every(function (q) { return q[1] >= q[2]; })) { st.stage++; news(st, 'stage', { n: st.stage }); } }
  function trust(st, n) { st.rep = clamp(st.rep + n, 0, 100); }

  /* what a litre costs for this vehicle: petrol or diesel */
  function litre(id) { return J.price[(J.vehicles[id] || {}).ft || 'petrol']; }
  function price(st, w, id) {
    var v = st.veh[id || st.use], a = v && J.vehicles[v.id], p = J.price; if (!v) return 0; if (w === 'fuel') return Math.round((a.tank - v.fuel) * litre(v.id)); if (w === 'repair') return r100((100 - v.cond) * p.repair * a.size); if (w === 'tyres') return v.tyres > 95 ? 0 : r100(p.tyres * a.size); if (w === 'service') return r100(p.service * a.size); if (w === 'ins') return r100(p.ins * a.size); if (w === 'insp') return p.insp; return 0;
  }
  /* getting an impounded vehicle back: its fines, the tow, the days in the yard; and what made them take it has to be put right first */
  function free(st, id) { var v = st.veh[id], d = clamp(st.day - v.since, 1, J.yard.most), c = cause(st, v); return { fines: owed(st, id), tow: J.yard.tow, days: d, yard: d * J.yard.day, sum: owed(st, id) + J.yard.tow + d * J.yard.day, fix: c }; }
  function settle(st, ev, l) { l.forEach(function (f) { money(st, ev, 'fine', -(f.amt + (f.more || 0)), { f: f.id, veh: f.veh }); f.st = 'paid'; f.paid = st.day; }); }

  /* an amount is written into its event when it happens: a later change in data/career.json never changes the past */
  function fix(ev, k, v) { if (ev[k] == null) ev[k] = v; return ev[k]; }
  /* one purchase at a pump has one key: the same one is never taken a second time */
  function twice(st, q) { return q.key != null && st.tx.some(function (t) { return t.key === q.key; }); }
  function pumped(q) { var o = { veh: q.veh, n: q.n }; ['pl', 'ft', 'at', 'had', 'key'].forEach(function (k) { if (q[k] != null) o[k] = q[k]; }); return o; }
  /* every kind of event: changes the state, or says in a word why it cannot be */
  var DO = {
    open: function (st, q, ev) { if (st.on) return 'on'; if (!J.vehicles[q.veh] || J.start.cars.indexOf(q.veh) < 0) return 'veh'; st.on = 1; st.t0 = ev.t; (q.had || []).forEach(function (k) { st.mis[k] = 1; }); money(st, ev, 'start', fix(ev, 'p', J.start.cash)); var s = J.start; st.veh[q.veh] = car(q.veh, q.cat, { cond: s.cond, tyres: s.tyres, fuel: J.vehicles[q.veh].tank * s.fuel / 100, ins: s.ins, insp: s.insp }); st.use = q.veh; },
    reset: function (st) { if (!st.on) return 'off'; var b = blank(); Object.keys(st).forEach(function (k) { delete st[k]; }); Object.assign(st, b); },
    job: function (st, q, ev) {
      var k = kind(q.j), v = st.veh[q.veh]; if (!k || !v) return 'job'; if (!k.emp && v.st !== 'ok' && v.st !== 'held') return 'veh'; if (!k.emp) wear(st, v, q); st.jobs++; ev.bill = null;
      if (q.ok) { var b = bill(st, q); ev.bill = b; money(st, ev, 'job', fix(ev, 'p', b.sum), { j: q.j, a: q.a, b: q.b, sc: q.sc }); st.paid++; st.kinds[q.j] = (st.kinds[q.j] || 0) + 1; st.marks.push(q.sc); trust(st, (q.sc - 70) / 8 - 5 * (q.cr || 0)); st.clean = q.sc >= 85 && !q.cr && !q.fined ? st.clean + 1 : 0; } else { trust(st, -J.work.quit); st.clean = 0; }
      clock(st, J.work.days, ev); rise(st);
    },
    fine: function (st, q, ev) { var a = J.fines[q.r]; if (!a || !st.veh[q.veh]) return 'rule'; st.fines.push({ id: ev.i, r: q.r, day: st.day, t: ev.t, rd: q.rd || '', by: q.by, v: q.v, lim: q.lim, veh: q.veh, amt: fix(ev, 'p', q.moto ? a.moto : a.car), src: fix(ev, 'src', a.src), more: 0, due: st.day + J.fine.days, st: 'open' }); trust(st, -J.fine.trust); st.clean = 0; news(st, 'fine', { f: ev.i }); },
    pay: function (st, q, ev) { var l = open_(st).filter(function (f) { return q.f.indexOf(f.id) >= 0; }), s = l.reduce(function (a, f) { return a + f.amt + (f.more || 0); }, 0); if (!l.length) return 'paid'; if (s > st.cash) return 'cash'; settle(st, ev, l); rise(st); },
    review: function (st, q) { var f = st.fines.find(function (x) { return x.id === q.f; }); if (!f || f.st !== 'open' || f.seen) return 'late'; if (st.day > f.day + J.fine.ask) return 'late'; f.was = f.st; f.st = 'review'; f.rev = st.day + J.fine.answer; },
    stop: function (st, q) { var v = st.veh[q.veh]; if (!v || v.st !== 'ok') return 'veh'; var c = cause(st, v); if (!c.length) return 'none'; v.st = 'held'; v.why = c[0]; v.until = st.day + J.work.days + J.care.hold; news(st, 'held', { veh: v.id, why: c[0] }); },
    buy: function (st, q, ev) {
      if (twice(st, q)) return 'twice'; var v = st.veh[q.veh], p = ev.p != null ? ev.p : price(st, q.w, q.veh); if (!v) return 'veh'; if (v.st === 'impound' && q.w === 'fuel') return 'impound'; if (p <= 0) return 'full'; if (q.w === 'insp' && (v.cond < J.care.pass || v.tyres < J.care.bald)) return 'cond';
      if (q.w === 'fuel' && p > st.cash) { var n = Math.floor(st.cash / litre(q.veh)); if (ev.n || n < 1) return 'cash'; fix(ev, 'n', n); p = n * litre(q.veh); } fix(ev, 'p', p); if (ev.n) { if (p > st.cash) return 'cash'; if (q.had != null) v.fuel = Math.min(J.vehicles[v.id].tank, q.had + ev.n); else v.fuel += ev.n; money(st, ev, 'fuel', -p, pumped(q)); return; }
      if (p > st.cash) return 'cash'; money(st, ev, q.w, -p, { veh: v.id }); if (q.w === 'fuel') v.fuel = J.vehicles[v.id].tank; if (q.w === 'repair') v.cond = 100; if (q.w === 'tyres') v.tyres = 100; if (q.w === 'service') { v.svc = 0; v.cond = Math.min(100, v.cond + 4); } if (q.w === 'ins') v.ins = Math.max(v.ins, st.day) + J.care.ins; if (q.w === 'insp') v.insp = Math.max(v.insp, st.day) + J.care.insp;
      if (v.st === 'held' && !cause(st, v).length) { v.st = 'ok'; news(st, 'back', { veh: v.id }); }
    },
    /* fuel brought to a vehicle that stands on the road with an empty tank: the fuel and the help are paid together or not at all */
    help: function (st, q, ev) { var v = st.veh[q.veh]; if (!v) return 'veh'; if (twice(st, q)) return 'twice'; if (!(q.n > 0) || q.p + fix(ev, 'fee', J.price.help) > st.cash) return 'cash'; v.fuel = Math.min(J.vehicles[v.id].tank, q.had + q.n); money(st, ev, 'fuel', -q.p, pumped(q)); money(st, ev, 'help', -ev.fee, { veh: v.id, key: q.key }); },
    get: function (st, q, ev) { var a = J.vehicles[q.veh]; if (!a || !a.cost) return 'veh'; if (st.veh[q.veh]) return 'have'; if (st.stage < a.st) return 'stage'; if (fix(ev, 'p', a.cost) > st.cash) return 'cash'; money(st, ev, 'buy', -ev.p, { veh: q.veh }); st.veh[q.veh] = car(q.veh, q.cat, { ins: st.day + J.care.ins, insp: st.day + J.care.insp }); st.use = q.veh; },
    use: function (st, q) { if (!st.veh[q.veh]) return 'veh'; st.use = q.veh; },
    free: function (st, q, ev) { var v = st.veh[q.veh]; if (!v || v.st !== 'impound') return 'veh'; var f = free(st, q.veh); if (f.fix.length) return 'fix'; if (f.fines + fix(ev, 'tow', f.tow) + fix(ev, 'yard', f.yard) > st.cash) return 'cash'; settle(st, ev, open_(st).filter(function (x) { return x.veh === q.veh; })); money(st, ev, 'tow', -ev.tow, { veh: v.id }); money(st, ev, 'yard', -ev.yard, { veh: v.id, n: f.days }); v.st = 'ok'; v.why = null; news(st, 'back', { veh: v.id }); rise(st); },
    /* days without work: the deadlines go on */
    rest: function (st, q, ev) { clock(st, clamp(q.n | 0, 1, 7), ev); },
    /* a training reward: once for each mission that is driven well enough. It works without a vehicle of one's own, so nobody is ever stuck */
    train: function (st, q, ev) { if (st.mis[q.m]) return 'had'; st.mis[q.m] = 1; money(st, ev, 'train', fix(ev, 'p', J.train[clamp(q.lv, 1, 4) - 1]), { m: q.m }); trust(st, 1); rise(st); }
  };
  /* where a vehicle stands with the law and the fines, as one word: '' in order, fines, soon, late, held, impound, ready (may leave the yard now) */
  function status(st, id) {
    var v = st.veh[id], l = open_(st).filter(function (f) { return f.veh === id; }); if (!v) return ''; if (v.st === 'impound') { var f = free(st, id); return !f.fix.length && f.sum <= st.cash ? 'ready' : 'impound'; } if (v.st === 'held') return 'held';
    return l.some(function (f) { return f.st === 'late'; }) ? 'late' : l.some(function (f) { return f.due - st.day <= J.fine.warn; }) ? 'soon' : l.length ? 'fines' : '';
  }
  /* a long history becomes one event with the state it led to, so that the progress stays small */
  function pack(C) { if (C.e.length < 1500) return; var cut = C.e.length - 300, st = state({ e: C.e.slice(0, cut) }), l = C.e[cut - 1]; st = JSON.parse(JSON.stringify(st)); st.tx = st.tx.slice(-200); st.news = []; st.fines = st.fines.filter(function (f) { return f.st !== 'paid' && f.st !== 'cleared'; }).concat(st.fines.filter(function (f) { return f.st === 'paid' || f.st === 'cleared'; }).slice(-40)); C.e = [{ i: l.i, t: l.t, k: 'base', s: st }].concat(C.e.slice(cut)); MEMO.n = -1; }
  function apply(st, ev) { if (ev.k === 'base') { Object.keys(st).forEach(function (k) { delete st[k]; }); Object.assign(st, blank(), JSON.parse(JSON.stringify(ev.s))); return ''; } if (!DO[ev.k]) return 'kind'; if (!st.on && ev.k !== 'open') return 'off'; return DO[ev.k](st, ev, ev) || ''; }
  function state(C) { var e = C.e, l = e.length ? e[e.length - 1].i : ''; if (MEMO.c === C && MEMO.n === e.length && MEMO.last === l) return MEMO.s; var st = blank(); e.forEach(function (ev) { apply(st, ev); }); MEMO = { c: C, n: e.length, last: l, s: st }; return st; }
  /* tries the event on a fresh copy of the state; only what is allowed is kept */
  function add(C, k, o, now) {
    now = now || Date.now(); var last = C.e[C.e.length - 1]; if (last && now <= last.t) now = last.t + 1; var ev = Object.assign({ i: now.toString(36) + Math.floor(Math.random() * 1296).toString(36), t: now, k: k }, o || {}); MEMO.n = -1; var st = state(C), why = apply(st, ev); if (why) { MEMO.n = -1; return { ok: 0, why: why, st: state(C) }; } var b = ev.bill; delete ev.bill; C.e.push(ev); MEMO.n = C.e.length; MEMO.last = ev.i; pack(C); return { ok: 1, st: st, ev: ev, bill: b };
  }
  /* the work on offer today: the same list until a day has passed. places: [{id, x, y, far}] of the map */
  function offers(st, places) {
    var n = st.day * 7919 + st.jobs * 104729 + 17, rnd = function () { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; }, l = [], ks = J.jobs.filter(function (k) { return k.st <= st.stage && (!k.cat || Object.keys(st.veh).some(function (c) { return st.veh[c].cat === k.cat; })); }), i, tries = 0; for (i = 0; i < 6; i++) rnd();
    while (l.length < J.work.offers && tries++ < 300) { var k = l.length < 1 ? J.jobs[0] : l.length < 2 && tries < 100 ? ks[ks.length - 1] : ks[1 + Math.floor(rnd() * (ks.length - 1))], a = places[Math.floor(rnd() * places.length)], b = places[Math.floor(rnd() * places.length)]; if (!a || !b || a === b || !a.far !== !k.far || !b.far !== !k.far) continue; var d = Math.hypot(a.x - b.x, a.y - b.y); if (d < k.min || d > k.max || l.some(function (q) { return q.a === a.id && q.b === b.id || q.j === k.id && ks.length > 3; })) continue; l.push({ id: st.day + '-' + l.length, j: k.id, a: a.id, b: b.id, m: d * 1.35, pay: quote(k.id, d * 1.35), wx: k.wx || (rnd() < 0.18 ? 'rain' : 'day'), traf: k.traf || null }); }
    return l;
  }
  return { use: function (j) { J = j; MEMO.n = -1; }, data: function () { return J; }, fresh: fresh, state: state, add: add, offers: offers, quote: quote, kind: kind, cause: cause, may: may, free: free, price: price, litre: litre, next: next, avg: avg, owed: owed, open: open_, status: status };
});
