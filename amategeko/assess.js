/* assess.js: how well somebody drives, measured the whole time: rules, speed, place on the road, signals, smoothness, distance, people on foot, touching things.
   Used by the missions, by Free Roam and by Career Mode alike, so that the same driving gives the same mark everywhere. No drawing here.
   What counts how much stands in data/curriculum.json ("assess"): the weights of the areas, what each mistake costs, and which mistakes are serious.
   An area that could not be seen on a drive (nobody ahead, no turn) is left out and the others share its weight: nothing is given or taken for what did not happen.
     Assess.use(J)   Assess.begin(r)   Assess.tick(S, r)   Assess.note(S, id)   Assess.result(S, {ok, of}) -> {score, areas, crit, minor, facts} */
(function (f) { var N = typeof module === 'object', T = f(N ? require('./vehicle.js') : window.Vehicle); if (N) module.exports = T; else window.Assess = T; })(function (V) {
  'use strict';
  var J = null, PI = Math.PI;
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function begin(r) {
    var m = r.m, c = function (k) { return { ok: m[k] && m[k].ok || 0, bad: m[k] && m[k].bad || 0 }; };
    return { o0: r.s.odo, t0: r.t, last: r.t, move: 0, max: 0, lim: [0, 0], side: [0, 0], turn: [0, 0], off: [0, 0], gap: [0, 0], jerk: { brake: 0, gas: 0, bend: 0 }, j: {}, notes: {}, foot: c('foot'), cop: c('cop'), lamp: c('light_'), rev: 0, sl: -9, sr: -9, was: null, still: 0, fast: 0 };
  }
  /* every step of the drive. The costly part runs ten times a second */
  function tick(S, r) {
    var s = r.s, sp = Math.abs(s.v), dt = r.t - S.last; if (dt <= 0) return; S.last = r.t; if (sp > 0.3) S.move += dt; S.max = Math.max(S.max, sp); if (s.left && !s.haz) S.sl = r.t; if (s.right && !s.haz) S.sr = r.t; if (s.v < -0.3) S.rev += sp * dt;
    /* moving off: a signal within the last seconds. Only after the vehicle has stood a while at the edge with its parking brake on */
    if (sp < 0.05 && s.hand) S.still += dt; else if (sp > 0.6) { if (S.still > 1 && (s.odo - S.o0 > 15 || !r.o.ready)) { S.off[1]++; if (r.t - Math.max(S.sl, S.sr) < 5) S.off[0]++; } S.still = 0; }
    hard(S, 'brake', s.a * (s.v < 0 ? -1 : 1) < -J.assess.smooth.brake && sp > 1, dt, 0.25); hard(S, 'gas', s.a > J.assess.smooth.gas && sp > 1, dt, 0.5); S.w = S.h == null ? 0 : norm(s.h - S.h) / dt; S.h = s.h; hard(S, 'bend', Math.abs(S.w * s.v) > J.assess.smooth.bend, dt, 0.35);
    S.q = (S.q || 0) + dt; if (S.q < 0.1) return; var d = S.q; S.q = 0; place(S, r, sp, d); follow(S, r, sp, d);
  }
  /* one hard moment counts once, and again only after a second of calm */
  function hard(S, k, on, dt, min) { var z = S.j[k] || (S.j[k] = { on: 0, off: 9 }); if (on) { z.off = 0; z.on += dt; if (z.on >= min && !z.hit) { z.hit = 1; S.jerk[k]++; } } else { z.off += dt; if (z.off > 1) { z.on = 0; z.hit = 0; } } }
  function place(S, r, sp, d) {
    var m = r.m, q = m.at, s = r.s, st = sp * d, W = r.c.world; if (!q || !W) return;
    if (m.lim && sp > 1.5) { S.lim[0] += st; if (sp * 3.6 > m.lim + J.assess.over) S.lim[1] += st; if (sp * 3.6 > m.lim) S.fast = Math.max(S.fast, sp * 3.6 - m.lim); }
    if (!m.off && !r.pass && !q.e.ring && !q.e.ow && q.e.w >= 5.5 && s.v > 2 && Math.abs(Math.sin(norm(s.h - q.h))) < 0.25) { var side = q.d * m.k; S.side[0] += st; if (side < -0.4) S.side[1] += st; }
    /* a turn: another road after a junction, more than 45 degrees from the one before. A road that only bends asks for no signal, and a road counts only after
       eight metres on it: in a junction the nearest road may be another one for a moment */
    if (m.off) return; var z = S.on, h = q.h + (m.k < 0 ? PI : 0); if (!z || z.e !== q.e) { if (z && z === S.stab) z.t = r.t; z = S.on = { e: q.e, m: 0, l: S.sl, r: S.sr, t: r.t }; } z.m += st; if (z !== S.stab && z.m < 8) return;
    if (z !== S.stab) { var w = S.stab; S.stab = z; if (w && w.e !== z.e && !w.e.ring && !z.e.ring && r.t - w.t < 12) { var n = [w.e.a, w.e.b].find(function (k) { return k === z.e.a || k === z.e.b; }), a = norm(h - w.h); if ((n == null || W.nodes[n].e.length > 2) && Math.abs(a) > 0.8 && Math.abs(a) < 2.5) { S.turn[1]++; if (w.t - (a > 0 ? w.r : w.l) < 3.5 || z.t - (a > 0 ? z.r : z.l) < 3.5) S.turn[0]++; } } }
    z.h = h; z.l = S.sl; z.r = S.sr;
  }
  /* seconds to the vehicle ahead, when there is one */
  function follow(S, r, sp, d) {
    var s = r.s, T = r.c.traf, v = V.VEH[s.type]; if (!T || s.v < 4 || !r.m.at || r.m.at.e.ring) return; var x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, c = Math.cos(s.h), n = Math.sin(s.h), g = 99;
    T.list.forEach(function (a) { if (a.park || a.k === 'cycle') return; var dx = a.b.mx - x, dy = a.b.my - y, al = dx * c + dy * n, la = -dx * n + dy * c; if (al > 0 && Math.abs(la) < 1.9 && Math.cos(a.h - s.h) > 0.85) g = Math.min(g, al - (v.L + a.veh.L) / 2); });
    if (g < s.v * 4) { S.gap[0] += d; if (g / s.v >= J.assess.gap) S.gap[1] += d; }
  }
  function note(S, id) { S.notes[id] = (S.notes[id] || 0) + 1; }
  function crit(id) { return J.assess.crit.indexOf(id) >= 0; }
  /* steps: {ok, of} of a mission, or nothing for a free drive */
  function result(S, r, steps) {
    var C = J.assess, N = S.notes, n = function () { return [].reduce.call(arguments, function (a, k) { return a + (N[k] || 0); }, 0); }, m = r.m, share = function (a) { return a[0] ? a[1] / a[0] : 0; }, got = {}, way = r.s.odo - S.o0, kmv = Math.max(0.5, way / 1000), cut = function (x) { return Math.max(0, Math.min(1, x)); };
    var loss = {}; Object.keys(N).forEach(function (id) { var q = C.cost[id]; if (q) loss[q[0]] = (loss[q[0]] || 0) + q[1] * N[id]; });
    var good = function (k) { return (m[k] && m[k].ok || 0) - (S[k === 'light_' ? 'lamp' : k].ok); }, L = function (k) { return (loss[k] || 0) / 100; }, jk = S.jerk.brake * C.smooth.each + S.jerk.gas * C.smooth.each / 2 + S.jerk.bend * C.smooth.each;
    got.rules = cut(1 - L('rules')); got.speed = S.lim[0] > 60 ? cut(1 - share(S.lim) * C.share - L('speed')) : loss.speed ? cut(1 - L('speed')) : null; got.lane = S.side[0] > 60 ? cut(1 - Math.max(0, share(S.side) - 0.04) * C.share - L('lane')) : loss.lane ? cut(1 - L('lane')) : null;
    var sg = S.turn[1] + S.off[1]; got.signals = sg ? cut((S.turn[0] + S.off[0]) / sg - L('signals')) : null; got.smooth = way > 80 ? cut(1 - jk / 100 / Math.max(1, Math.sqrt(kmv)) - L('smooth')) : null; got.gap = S.gap[0] > 4 ? cut(S.gap[1] / S.gap[0] / C.gapshare - L('gap')) : loss.gap ? cut(1 - L('gap')) : null;
    got.people = good('foot') > 0 || loss.people ? cut(1 - L('people')) : null; got.safe = cut(1 - L('safe')); if (steps && steps.of) got.task = cut(steps.ok / steps.of);
    var sum = 0, all = 0, areas = []; C.areas.forEach(function (a) { var g = got[a.id]; if (g == null) { if (a.id !== 'task' || steps) areas.push({ id: a.id, p: null }); return; } sum += g * a.w; all += a.w; areas.push({ id: a.id, p: Math.round(g * 100) }); });
    var cr = [], mi = {}; Object.keys(N).forEach(function (id) { if (crit(id)) for (var i = 0; i < N[id]; i++) cr.push(id); else if (C.cost[id]) mi[id] = N[id]; });
    /* a serious mistake caps the mark: a drive with one is never a very good one */
    var sc = all ? Math.round(100 * sum / all) : 0; if (cr.length) sc = Math.min(sc, C.cap[Math.min(cr.length, C.cap.length) - 1]);
    var t = r.t - S.t0; return { score: sc, areas: areas, crit: cr, minor: mi, facts: { way: way, time: t, move: S.move, avg: S.move > 1 ? way / S.move * 3.6 : 0, max: S.max * 3.6, over: Math.round(S.fast), hits: n('note.hitcar', 'note.crash', 'note.tapcar', 'note.kerb'), crash: n('note.hitcar', 'note.crash'), tap: n('note.tapcar'), kerb: n('note.kerb'), brake: S.jerk.brake, gas: S.jerk.gas, bend: S.jerk.bend, gap: S.gap[0] > 4 ? Math.round(100 * S.gap[1] / S.gap[0]) : null, turns: S.turn.slice(), rev: S.rev, waits: Math.max(0, good('foot')) } };
  }
  /* a mark as a word: 0 to repeat, 1 enough, 2 good, 3 very good */
  function grade(p) { var g = J.assess.grades; return p >= g[2] ? 3 : p >= g[1] ? 2 : p >= g[0] ? 1 : 0; }
  return { use: function (j) { J = j; }, begin: begin, tick: tick, note: note, result: result, crit: crit, grade: grade, areas: function () { return J.assess.areas; } };
});
