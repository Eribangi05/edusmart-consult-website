/* enforce.js: who notices a broken rule in the free drives of Kigali, and what follows. No drawing and no page here (enforce-view.js); patrols and officers move in patrol.js.
   1. The detector. Every case begins with something the learner really did: the notes of world.js, walkers.js and cameras.js (speed, lights, officer, one-way road, left side,
      crossings, people, collisions) and the measurements here (parking, overtaking, distance, room beside a cyclist, roundabout). Nothing happens by chance alone.
   2. Cameras: the speed cameras of cameras.js; red-light cameras at junctions with lights and cameras at one-way roads, both placed by rule. Invented for training.
   3. The manager: is an officer or a patrol near enough to have seen it, is the last stop long enough ago, how serious is it, and then a throw of the dice. Often nobody comes.
   4. The stop: signal, pull in behind, walk to the window, talk, warning or training fine, walk back. Who drives on is told so; nobody is chased.
   5. The record of each case, for the history.
   Penalties are points of this app, never money (data/enforce.json). Limits are those of the map and of cameras.js.
     Enforce.use(J)   var F = Enforce.make(r, { level: 'off|low|mid|high', guide: 1 })   F.note(id)  F.step(dt)  F.ev (what the view has to tell)  F.now  F.log   Enforce.flashes(t) */
(function (f) { var N = typeof module === 'object', g = function (a, b) { return N ? require('./' + a + '.js') : window[b]; }, T = f(g('vehicle', 'Vehicle'), g('patrol', 'Patrol'), g('mission', 'Mission'), g('walkers', 'Walkers'), g('order', 'Order'), g('shops', 'Shops')); if (N) module.exports = T; else window.Enforce = T; })(function (V, PT, MS, WK, OR, SP) {
  'use strict';
  var J = null, PI = Math.PI, api = { now: null };
  /* p: the chance that somebody who saw it acts, for small, middle and serious cases; cool: seconds, and way: metres, after a stop before the next one; cars: patrols on the road at most;
     gone: seconds without a patrol [from, to]; lag: seconds until somebody reacts [from, to]; radio: metres by road from which a patrol is called to a serious or repeated case; tol: km/h over the limit before an officer acts */
  var LEVELS = {
    off: null,
    low: { p: [0.1, 0.3, 0.6], cool: 180, way: 500, cars: 1, gone: [70, 160], lag: [1.2, 3], radio: 250, tol: 12 },
    mid: { p: [0.25, 0.55, 0.9], cool: 90, way: 250, cars: 1, gone: [30, 90], lag: [0.8, 2.5], radio: 450, tol: 9 },
    high: { p: [0.6, 0.9, 1], cool: 40, way: 120, cars: 2, gone: [8, 30], lag: [0.6, 1.8], radio: 700, tol: 6 }
  };
  var NOTE = { 'note.limit': 'speed', 'note.light_bad': 'light', 'note.cop_bad': 'cop', 'note.oneway': 'oneway', 'note.right': 'right', 'note.zeb_bad': 'zebra', 'note.ped_close': 'ped', 'note.hitcar': 'hit' };
  var SEE = 60, GIVE = 220, FIRST = 5;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function rule(id) { return J.rules[id]; }

  /* ---------- the cameras that are not for speed ---------- */
  /* at a place where a pole can stand, near the edge of a road and on none */
  function free(W, x, y) { var q = W.nearest(x, y); return q && q.off > q.e.w / 2 + 0.7 && q.off < q.e.w / 2 + 4 && !W.around(x, y, 1.5).solid.some(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)); if (hyp(x - a[0] - dx * t, y - a[1] - dy * t) < 0.5) return true; } return false; }); }
  function pole(W, x, y, h, tx, ty) { return { x: x, y: y, h: Math.atan2(ty - y, tx - x), box: [[[x - 0.14, y - 0.14], [x + 0.14, y + 0.14]], [[x - 0.14, y + 0.14], [x + 0.14, y - 0.14]]] }; }
  /* red light: beyond the junction, on the right, looking back at the stop line: the largest road of each of the two groups */
  /* x, y: only those of the junctions near there whose ground is known; without a place: all */
  function here(W, x, y) { return !W.at || W.at(x, y) >= 0; }
  function reds(W, x, y) {
    var o = []; OR.lights(W).forEach(function (P) { if (x != null && hyp(P.x - x, P.y - y) > 420 || !P.reds && !here(W, P.x, P.y)) return; if (P.reds) { o = o.concat(P.reds); return; } var all = o; o = []; [0].forEach(function () {
      [0, 1].forEach(function (g) { var l = P.legs.filter(function (l) { return l.into && l.g === g && l.e.w > 5; }).sort(function (a, b) { return a.e.c - b.e.c || b.e.w - a.e.w; }), i, u, v; for (i = 0; i < l.length; i++) { var q = l[i], s = q.k > 0 ? q.e.L - q.line : q.line, p = W.on(q.e, s, q.e.ow ? 0 : q.k * q.e.w / 4), c = Math.cos(q.h), n = Math.sin(q.h);
        for (u = 14; u < 46; u += 2) for (v = 3; v < 13; v += 0.5) { var x = p.x + c * u - n * v, y = p.y + n * u + c * v; if (free(W, x, y)) { var z = pole(W, x, y, q.h, p.x, p.y); z.kind = 'red'; z.leg = q; z.P = P; o.push(z); return; } } } }); });
      P.reds = o; o = all.concat(o);
    }); return o;
  }
  /* one-way road: a few of them, at the end where nobody may drive in, looking at who does. Found while driving, round the learner only */
  function ways(W, x, y) {
    var all = W.ways || (W.ways = { l: [], seen: {} }), R = 7, C = 40, i, j; for (i = -R; i <= R; i++) for (j = -R; j <= R; j++) { var a = x + i * C, b = y + j * C, key = Math.floor(a / C) + ',' + Math.floor(b / C); if (all.seen[key] || !here(W, a, b)) continue; all.seen[key] = 1;
      ((W.cell ? W.cell(a, b) : W.net[key]) || []).forEach(function (q) { var e = q[0]; if (e.cway) return; e.cway = 1; if (!e.ow || e.out || e.ring || !e.paved || e.L < 70 || e.w < 3.4) return; var n = W.nodes[e.b], m = W.on(e, e.L / 2); if (n.e.filter(function (z) { return !z.out && !z.ow; }).length < 1 || Math.abs(Math.round(m.x * 3 + m.y * 7)) % 2) return; if (all.l.some(function (z) { return hyp(z.x - m.x, z.y - m.y) < 220; })) return;
        for (var s = 24; s < 44; s += 3) for (var d = e.w / 2 + 0.9; d < e.w / 2 + 3.4; d += 0.5) for (var sg = -1; sg < 2; sg += 2) { var p = W.on(e, e.L - s, d * sg); if (free(W, p.x, p.y)) { var t = W.on(e, e.L - 4), z = pole(W, p.x, p.y, 0, t.x, t.y); z.kind = 'way'; z.e = e; z.s = e.L - s; all.l.push(z); return; } } }); }
    return all.l;
  }

  /* ---------- the flash ---------- */
  /* two lights at most: the flash itself, up at once and gone in less than a third of a second, and once, half a second later, a weaker one. Never more: no strobe */
  function glow(t) { function one(u, up, hold, off) { return u < 0 || u > off ? 0 : u < up ? u / up : u < hold ? 1 : Math.pow(1 - (u - hold) / (off - hold), 1.6); } return Math.max(one(t, 0.02, 0.09, 0.3), 0.45 * one(t - 0.52, 0.02, 0.05, 0.2)); }
  var FL = [];
  function fire(x, y, h, up, t, id) { FL.push({ x: x, y: y, h: h, up: up, t0: t, id: id }); }
  function flashes(t) { FL = FL.filter(function (q) { return t >= q.t0 && t - q.t0 < 1.6; }); return FL.map(function (q) { return { x: q.x, y: q.y, h: q.h, up: q.up, a: glow(t - q.t0), lamp: 1 }; }); }

  /* ---------- one drive ---------- */
  function make(r, o) {
    o = o || {}; FL = []; var c = r.c, W = c.world, v = V.VEH[r.s.type], m = r.m, Z = LEVELS[o.level] || null, rnd = r.o.rand || Math.random, P = PT.make(r), T = c.traf, F = { run: r, ev: [], log: [], now: null, P: P, Z: Z, level: o.level, heat: 0, count: {} }, last = { t: -1e9, odo: -1e9 }, done = {}, pw = { st: 0 }, seen = {}, nap = 12 + rnd() * 20, cams = [], camT = -1, tmp = {};
    function say(k, q) { F.ev.push(Object.assign({ k: k }, q || {})); }
    function place() { var s = r.s; return { x: s.x + Math.cos(s.h) * v.wb / 2, y: s.y + Math.sin(s.h) * v.wb / 2 }; }
    function kmh() { return Math.round(Math.abs(V.kmh(r.s))); }

    /* ---------- a case ---------- */
    /* id: the rule; q: what was measured {v, lim, gap, txt}; cam: the camera that recorded it */
    function found(id, q, cam) {
      if (!J || !J.rules[id]) return null; var R = J.rules[id]; q = q || {}; var C = { r: id, sev: R.sev, t: r.t, odo: r.s.odo, road: m.name || '', v: q.v, lim: q.lim, gap: q.gap, ref: q.ref || R.ref }, p = place(); C.x = Math.round(p.x); C.y = Math.round(p.y);
      if (q.v != null && q.lim && q.v - q.lim > 20) C.sev = 3; F.heat = F.heat + C.sev; F.count[id] = (F.count[id] || 0) + 1; C.n = F.count[id];
      if (cam) { C.by = cam; if (o.level !== 'off') { settle(C, 'fine'); say('notice', { C: C }); } return C; }
      if (!Z || o.guide || F.now && F.now.st !== 'off') { if (F.now && F.now.C && F.now.st !== 'off' && F.now.C.more.indexOf(id) < 0 && F.now.C.r !== id) F.now.C.more.push(id); return C; }
      react(C); return C;
    }
    /* what it ends with. First small mistakes: a word. Badly parked: move on. Serious or repeated: a training fine */
    function outcome(C) { var R = rule(C.r); if (R.park) return C.n > 1 ? 'fine' : 'move'; if (C.sev > 2) return 'fine'; return C.n > (C.sev > 1 ? 1 : 2) || C.more && C.more.length > 1 ? 'fine' : 'word'; }
    function settle(C, out) { C.out = out; C.pts = out === 'fine' ? C.v != null && C.lim ? J.points[C.v - C.lim > 20 ? 3 : C.v - C.lim > 10 ? 2 : 1] : J.points[C.sev] : 0; C.id = F.log.length + 1; F.log.push(C); return C; }

    /* ---------- who comes ---------- */
    function react(C) {
      if (r.t - last.t < Z.cool || r.s.odo - last.odo < Z.way || r.t < FIRST) return; var hot = F.heat >= 6, p = hot ? 1 : Z.p[C.sev - 1], best = null, bz = 1e9, s = r.s, ca = Math.cos(s.h), sa = Math.sin(s.h), q = place();
      if (C.r === 'speed' && C.v - C.lim < Z.tol) return;
      if (c.up && c.up(q.x, q.y) - W.H(q.x, q.y) > 1) return;      /* not on a bridge */
      /* an officer on foot who stands near. One who directs the traffic alone leaves his place only when nobody else can come */
      (c.cops || []).concat(c.cam ? c.cam.people : []).forEach(function (n) { if (n.own || n.busy) return; var dx = n.x - q.x, dy = n.y - q.y, d = hyp(dx, dy), z = d - 25 * (dx * ca + dy * sa) / (d || 1) + (n.P.now && n.P.men && n.P.men[0] === n && !n.P.lights ? 20 : 0); if (d < (n.radar ? 75 : SEE) && z < bz) { bz = z; best = { by: n.radar ? 'rad' : 'foot', o: n }; } });
      P.list.forEach(function (a) { if (a.loose || a.goal) return; var d = P.far(a), see = P.sees(a), call = C.sev > 2 && hot || C.n > 2; if (d == null || d > (see ? 260 : call ? Z.radio : 0)) return; var z = d * 0.35 + (see ? 0 : 30) - (hot && a.t === 'police' ? 35 : 0); if (z < bz) { bz = z; best = { by: a.t === 'pmoto' ? 'moto' : 'car', a: a }; } });
      /* somebody who drives dangerously again and again is looked for: the next patrol is a car, and it is on its way soon */
      if (!best && hot && P.list.length < Z.cars) { F.next = 'police'; nap = Math.min(nap, 3); } if (!best || rnd() > p) return; last = { t: r.t, odo: s.odo }; C.more = []; F.now = { C: C, by: best.by, o: best.o, a: best.a, st: 'lag', t: r.t, lag: Z.lag[0] + rnd() * (Z.lag[1] - Z.lag[0]), odo: s.odo }; C.by = best.by; if (best.o) { best.o.busy = 1; if (best.by === 'rad') best.o.home = [best.o.x, best.o.y, best.o.h]; }
    }
    /* for a fixed order of events (tests, demonstrations) */
    F.force = function (id, by, a, q) { last.t = last.odo = -1e9; F.heat = 9; var C = { r: id, sev: rule(id).sev, t: r.t, road: m.name || '', n: (F.count[id] = (F.count[id] || 0) + 1), ref: rule(id).ref, more: [], by: by }; Object.assign(C, q || {}); F.now = { C: C, by: by, a: a, st: 'lag', t: r.t, lag: 0.4, odo: r.s.odo }; return F.now; };

    /* ---------- the stop, step by step ---------- */
    function to(E, st) { E.st = st; E.t = r.t; }
    function stop(E, dt) {
      var s = r.s, a = E.a, n = E.o, still = Math.abs(s.v) < 0.06, t = r.t - E.t, q = place(), d, w, l; E.still = still ? (E.still || 0) + dt : 0;
      if (a && (a.gone || a.loose) && E.st !== 'off') { if (E.m) P.out(E.m); if (E.st !== 'talk') { end(E); return; } }
      if (E.st === 'lag') { if (t < E.lag) return; E.odo = s.odo; if (a) { P.call(a); to(E, 'come'); if (P.sees(a, 40)) a.warn = 1; } else { to(E, 'sign'); E.from = [n.x, n.y, n.h]; E.px = n.x; E.py = n.y; E.ph = n.h; E.walk = n.walk || 0; say('whistle'); say('pull', { E: E }); } return; }
      /* on the way, by road. It gives up when that takes too long */
      if (E.st === 'come') { var b = P.behind(a); d = P.far(a); if (b != null && b < 110) a.warn = 1; if (b != null && b < (still ? 60 : 38)) { to(E, 'sign'); E.odo = s.odo; say('siren'); say('pull', { E: E }); return; } if (t > 75 || d == null && t > 15) { end(E); } return; }
      if (E.st === 'sign') {
        if (n) { E.ph = norm(E.ph + lim(norm(Math.atan2(q.y - E.py, q.x - E.px) - E.ph), 4 * dt)); hold(E, n); d = hyp(n.x - q.x, n.y - q.y); n.act = d < 70 && t < 14 ? t % 5 < 3.2 ? 'up' : 'point' : 'stand'; n.face = 0; if (n.P.now && n.P.men && n.P.men[0] === n && (n.P.boss || !n.P.lights)) { n.P.now.g = -1; n.P.now.t = 0; } }
        else { if (P.behind(a) == null && !still) { E.lost = (E.lost || 0) + dt; if (E.lost > 20) return fled(E); } else E.lost = 0; if (t > 6 && !E.twice) { E.twice = 1; say('siren'); } }
        if (s.odo - E.odo > GIVE + (a ? 130 : 0)) return fled(E);
        if (E.still > 0.7) { w = MS.place(r, v, W, m.at, q.x, q.y); if (rule(E.C.r).park && hyp(E.C.x - q.x, E.C.y - q.y) < 4) w = null; if (w) { if (E.told !== w) { E.told = w; say('where', { w: w }); } } else { E.told = null; E.sx = s.x; E.sy = s.y; to(E, 'meet'); say('come'); } } return;
      }
      /* from here on the learner stands. Who drives off now has not waited */
      if (E.st !== 'off' && E.st !== 'back' && hyp(s.x - E.sx, s.y - E.sy) > 2.5) { if (E.st === 'talk') return after(E); return fled(E); }
      if (E.st === 'meet') {
        if (a && !E.m) { P.pull(a, P.behind(a) || 8); if (a.halt && a.v < 0.05 || a.v < 0.02 && t > 9) { if (!E.off) { E.off = r.t; } if (r.t - E.off > 0.9) { var dr = P.door(a); E.m = n = P.man(a.t === 'pmoto' ? 'c' : 'b', dr[0], dr[1], a.h); E.own = 1; if (a.k === 'moto') a.pas = false; E.px = n.x; E.py = n.y; E.ph = n.h; E.walk = 0; E.pts = P.round(n, s, v); to(E, 'walk'); } } else if (t > 50) return far(E); return; }
        if (n) { d = hyp(n.x - q.x, n.y - q.y); if (d > 48) return far(E); E.pts = P.round({ x: E.px, y: E.py }, s, v); to(E, 'walk'); } return;
      }
      n = E.m || E.o;
      if (E.st === 'walk') { if (stride(E, n, dt, 1.55)) { to(E, 'face'); } else if (t > 75) far(E); return; }
      if (E.st === 'face') { hold(E, n); w = Math.atan2(q.y - E.py, q.x - E.px); E.ph = norm(E.ph + lim(norm(w - E.ph), 3.4 * dt)); n.act = 'talk'; if (Math.abs(norm(w - E.ph)) < 0.08 || t > 2) { settle(E.C, outcome(E.C)); to(E, 'talk'); say('panel', { E: E, C: E.C }); } return; }
      if (E.st === 'talk') { hold(E, n); n.act = E.C.out === 'fine' ? t % 9 < 4 ? 'write' : 'talk' : E.C.out === 'move' && t % 7 < 2.6 ? 'point' : 'talk'; n.z = t; n.face = 0; return; }
      if (E.st === 'back') { if (!n) return end(E); if (stride(E, n, dt, 1.5) || t > 60) { if (E.m) { P.out(E.m); E.m = null; if (a && a.k === 'moto') a.pas = true; E.up = r.t; to(E, 'in'); } else { if (n.home) { n.x = n.home[0]; n.y = n.home[1]; n.h = n.home[2]; n.act = 'radar'; } end(E); } } return; }
      if (E.st === 'in') { if (t > 1.2) end(E); }
    }
    function lim(a, k) { return Math.max(-k, Math.min(k, a)); }
    /* an officer of a junction is moved by world.js too: what counts here is the place kept in E */
    function hold(E, n) { n.x = E.px; n.y = E.py; n.h = E.ph; n.v = 0; n.walk = E.walk; P.boxed(n); }
    function stride(E, n, dt, pace) { n.x = E.px; n.y = E.py; n.h = E.ph; n.walk = E.walk; n.v = E.sp || 0; var z = P.walk(n, E.pts, dt, pace); E.px = n.x; E.py = n.y; E.ph = n.h; E.walk = n.walk; E.sp = n.v; return z; }
    /* too far to walk: it is told from where he stands, and recorded */
    function far(E) { settle(E.C, outcome(E.C)); to(E, 'talk'); say('panel', { E: E, C: E.C, far: 1 }); }
    function fled(E) { var C = E.C; C.out = 'fled'; C.pts = J.points[3]; C.id = F.log.length + 1; F.log.push(C); say('fled', { C: C }); leave(E); }
    function after(E) { say('left', { E: E }); leave(E); }
    /* the talk is over */
    F.go = function () { var E = F.now; if (!E || E.st !== 'talk') return; say('free', { C: E.C }); if (E.C.out === 'move') { pw.until = r.t + 40; pw.st = 0; } leave(E); };
    function leave(E) { var n = E.m || E.o; last = { t: r.t, odo: r.s.odo }; F.heat = 0; if (E.a) E.a.warn = 0; if (n && E.px != null && (E.m || E.o.home || E.st === 'talk')) { E.sp = 0; E.pts = E.m ? path(E, n) : [[E.from[0], E.from[1]]]; if (!E.m) E.pts = around().concat(E.pts); to(E, 'back'); } else end(E); }
    function path(E, n) { var d = P.door(E.a); return E.a.gone ? [] : around().concat([d]); }
    /* away from the learner's side, behind the vehicle */
    function around() { return [P.beside(r.s, v, -(v.L / 2 + 0.75), -(v.W / 2 + 0.62))]; }
    function end(E) { var n = E.o; if (E.m) P.out(E.m); if (n) { n.busy = 0; if (n.home) { n.x = n.home[0]; n.y = n.home[1]; n.h = n.home[2]; n.act = 'radar'; } } if (E.a && !E.a.gone) { if (E.a.k === 'moto') E.a.pas = true; P.leave(E.a); } E.st = 'off'; F.now = null; }

    /* ---------- the detector: what the drive has already noted ---------- */
    F.note = function (id) {
      var q = m.at, k = NOTE[id], C = m.camn; if (id === 'note.cam_over' && C) { if (C.P.kind === 'hand') { var s = { v: Math.round(C.v), lim: C.lim }; if (s.v <= s.lim) s.v = s.lim + 1; if (Z && !o.guide && !F.now && r.t - last.t > Z.cool / 2 && c.cam.people.some(function (n) { return n.cam === C.P.i; })) { var n = c.cam.people.filter(function (n) { return n.cam === C.P.i; })[0], K = { r: 'speed', sev: s.v - s.lim > 20 ? 3 : 2, t: r.t, road: m.name || C.P.e.name || '', v: s.v, lim: s.lim, by: 'rad', ref: 'limit', more: [], n: F.count.speed = (F.count.speed || 0) + 1 }; last = { t: r.t, odo: r.s.odo }; n.busy = 1; n.home = [n.x, n.y, n.h]; F.now = { C: K, by: 'rad', o: n, st: 'lag', t: r.t, lag: 0.5, odo: r.s.odo }; return K; } return found('speed', s, 'rad'); }
        fire(C.P.x, C.P.y, norm(C.P.h + PI), C.P.kind === 'sophia' ? 2.36 : 1.3, r.t, 'speed' + C.P.i); return found('speed', { v: Math.max(C.lim + 1, Math.round(C.v)), lim: C.lim }, 'cam'); }
      if (!k) return null; if (done[k] != null && r.t - done[k] < (k === 'speed' || k === 'right' ? 20 : 5)) return null; done[k] = r.t;
      if (k === 'light') { var z = reds(W, r.s.x, r.s.y).filter(function (z) { return m.lamp ? z.leg === m.lamp.leg : q && z.leg.e === q.e; })[0]; if (z && o.level !== 'off') { fire(z.x, z.y, z.h, 3.155, r.t, 'red'); return found('light', { v: kmh() }, 'red'); } }
      if (k === 'oneway' && q) { var y = cams.filter(function (z) { return z.kind === 'way' && z.e === q.e && z.s < q.s + 8 && q.s - z.s < 75; })[0]; if (y && o.level !== 'off') { fire(y.x, y.y, y.h, 3.155, r.t, 'way'); return found('oneway', { v: kmh() }, 'way'); } }
      return found(k, k === 'speed' ? { v: kmh(), lim: m.lim } : { v: k === 'hit' ? null : kmh() });
    };

    /* ---------- the detector: what is measured here, ten times a second ---------- */
    function look(dt) {
      var q = m.at, s = r.s, sp = Math.abs(s.v), p = place(), ca = Math.cos(s.h), sa = Math.sin(s.h), l = T ? T.list : []; if (!q) return; if (m.off) { park(dt, q, p); return; }
      var side = q.d * m.k, e = q.e, ahead = null, gap = 1e9, two = !e.ow && e.w > 5;
      /* into a roundabout right before somebody who is in it */
      if (e.ring && tmp.ring === 0 && sp > 1) { var near = l.filter(function (a) { var dx = p.x - a.b.mx, dy = p.y - a.b.my, d = hyp(dx, dy), z; if (d > 11 || a.v < 1.2 || dx * a.b.c + dy * a.b.s < d * 0.4) return false; z = W.nearest(a.b.mx, a.b.my, a.h); return z && z.e.ring; })[0]; if (near) found('ring', { v: kmh() }); } tmp.ring = e.ring ? 1 : 0;
      l.forEach(function (a) {
        var dx = a.b.mx - p.x, dy = a.b.my - p.y; if (Math.abs(dx) > 90 || Math.abs(dy) > 90 || a.loose) return; var al = dx * ca + dy * sa, la = -dx * sa + dy * ca, co = Math.cos(a.h - s.h), L = (v.L + a.veh.L) / 2;
        if (co > 0.9 && al > 0 && Math.abs(la) < (v.W + a.veh.W) / 2 * 0.8 && !a.police && al - L < gap) { gap = al - L; ahead = a; }
        /* past somebody, on the left half of the road, where that is dangerous */
        if (two && side < -0.2 && sp > 5 && co > 0.9 && la > 0 && la < 5 && al < L + 9 && al > -L && !a.park && a.v < s.v - 0.5 && !(tmp.pass && r.t - tmp.pass < 15)) { var ref = null; if (l.some(function (b) { var x = b.b.mx - p.x, y = b.b.my - p.y, f = x * ca + y * sa, g = -x * sa + y * ca; return f > 4 && f < 14 + (sp + b.v) * 2.6 && Math.abs(g) < 2.6 && Math.cos(b.h - s.h) < -0.7 && b.v > 1; })) ref = 'pass'; else if (a.k !== 'moto' && a.k !== 'cycle') { if (WK.zebras(W).some(function (z) { var f = (z.s - q.s) * m.k; return z.e === e && f > -2 && f < 25; })) ref = 'pass_z'; else { var i = m.k > 0 ? e.b : e.a, f = m.k > 0 ? e.L - q.s : q.s; if (f < 22 && W.nodes[i].e.length > 2) ref = 'pass_j'; } } if (ref) { tmp.pass = r.t; found('pass', { v: kmh(), ref: ref }); } }
        /* beside a bicycle */
        if (a.k === 'cycle') { var z = seen[a.id] || (seen[a.id] = { min: 9 }); if (co > 0.8 && Math.abs(al) < L && s.v > a.v + 0.4) z.min = Math.min(z.min, Math.abs(la) - (v.W + a.veh.W) / 2); else if (al < -L && z.min < 9) { if (z.min > 0 && z.min < 0.8) found('metre', { gap: Math.round(z.min * 10) / 10 }); z.min = 9; } }
      });
      tmp.gap = ahead && sp > 7 && gap < sp * 0.55 ? (tmp.gap || 0) + dt : 0; if (tmp.gap > 3.5) { tmp.gap = -25; found('gap', { v: kmh(), gap: Math.round(gap) }); }
      park(dt, q, p);
    }
    /* really parked, and where that is not allowed. Waiting for lights, an officer, people or the one in front is not parking */
    function waits(q, p) {
      var s = r.s, ca = Math.cos(s.h), sa = Math.sin(s.h); if (m.pol || m.lamp && m.lamp.on !== 'green' && m.lamp.f < 30 || WK.zebras(W).some(function (z) { var f = (z.s - q.s) * m.k; return z.e === q.e && f > 0 && f < 14 && (z.cross || z.want); })) return true; if (!T) return false;
      return T.list.some(function (a) { if (a.park || a.pk || a.police) return false; var dx = a.b.mx - p.x, dy = a.b.my - p.y, al = dx * ca + dy * sa, la = Math.abs(-dx * sa + dy * ca); return al > 0 && al < 13 && la < 2; });
    }
    function bad(q, p) {
      var e = q.e, edge = e.w / 2 - q.d * m.k - v.W / 2, i; if (e.c > 5 || e.out) return null; if (q.off > e.w / 2 + 6) return null;
      if (WK.zebras(W).some(function (z) { var f = (z.s - q.s) * (m.k || 1); return z.e === e && f < 5 + v.L / 2 + 1.5 && f > -(v.L / 2 + 1.5); })) return 'p_zebra';
      if (e.ring) return 'p_junc'; for (i = 0; i < 2; i++) { var n = W.nodes[i ? e.b : e.a], o_ = n.e.filter(function (x) { return x !== e && !x.out; }), w = 0; if (o_.length < 2) continue; o_.forEach(function (x) { w = Math.max(w, x.w); }); if (hyp(n.p[0] - p.x, n.p[1] - p.y) < w / 2 + 10 + v.L / 2) return 'p_junc'; }
      if (m.off || edge < -0.45) return e.paved && e.c < 5 ? 'p_walk' : null; if (!e.ow && q.d * m.k < -0.6) return 'p_left'; if (SP && SP.halts(W).some(function (h) { return h.e === e && h.k === m.k && Math.abs(h.s - q.s) < 10 + v.L / 2; })) return 'p_stop'; return edge > 1.5 && !e.ow && e.c < 5 ? 'p_mid' : null;
    }
    function park(dt, q, p) {
      var s = r.s, off = s.hand || !s.on || v.moto && s.foot && s.gear === 0; if (Math.abs(s.v) > 0.06) { pw.t = 0; pw.hint = 0; if (pw.x != null && hyp(p.x - pw.x, p.y - pw.y) > 8) { pw.st = 0; pw.x = null; } if (Math.abs(s.v) > 1) pw.ok = 1; return; }
      if (!pw.ok || pw.st || F.now || r.t < (pw.until || 0)) return; if (waits(q, p)) { pw.t = 0; return; } pw.t = (pw.t || 0) + dt * (off ? 1 : 0.4); var id = pw.t > 3 ? bad(q, p) : null; if (!id) return;
      if (!pw.hint) { pw.hint = 1; say('hint', { r: id }); } if (pw.t > 11) { pw.st = 1; pw.x = p.x; pw.y = p.y; found(id, {}); }
    }
    F.bad = function () { return m.at ? bad(m.at, place()) : null; };

    /* ---------- patrols come and go ---------- */
    function patrols(dt) {
      if (!T || !Z || o.guide) return; P.step(dt); if (T.n < 3) return; nap -= dt; if (nap > 0) return; nap = 4; if (P.list.length < Z.cars) { var w = F.next || (F.next = rnd() < 0.55 ? 'pmoto' : 'police'); if (o.ready && !o.ready(w)) { nap = 1.5; return; } F.next = null; var a = P.add(w); nap = a ? 20 : 5; if (a) a.stay = 60 + rnd() * 120; }
      P.list.forEach(function (a) { if (a.goal || F.now && F.now.a === a) return; if (!a.watched && rnd() < 0.3 && P.watch(a, 25 + rnd() * 35)) a.watched = 1; if (r.t - a.born > a.stay && a.far > 130) { P.end(a); nap = Z.gone[0] + rnd() * (Z.gone[1] - Z.gone[0]); } });
    }

    F.step = function (dt) {
      if (!dt) return; F.heat = Math.max(0, F.heat - dt / 45); if (F.now) stop(F.now, dt); patrols(dt); tmp.dt = (tmp.dt || 0) + dt; if (tmp.dt < 0.1) return; if (!r.done) look(tmp.dt); tmp.dt = 0; if (r.t - camT > 3 || camT < 0) { camT = r.t; var s = r.s; cams = reds(W, s.x, s.y).concat(ways(W, s.x, s.y)).filter(function (z) { return hyp(z.x - s.x, z.y - s.y) < 340; }); }
    };
    F.set = function (k) { o.level = F.level = k; Z = F.Z = LEVELS[k] || null; };
    F.cams = function () { return o.level === 'off' ? [] : cams; };
    /* everything to draw that is not in the traffic */
    F.lamps = function (t, calm) { return P.lamps(t, calm); };
    /* after world.js has moved everybody: the officers who are busy here are put where they really are */
    var check = c.check, was = null; c.check = function (r, dt) { check(r, dt); if (c.still && c.still !== was && cams.length) { var s = r.s; cams.forEach(function (z) { if (hyp(z.x - s.x, z.y - s.y) < 26) c.still = c.still.concat(z.box); }); c.solid = was = c.still; } F.step(dt); }; api.now = F; return F;
  }
  api.use = function (j) { J = j; }; api.data = function () { return J; }; api.rule = rule; api.make = make; api.LEVELS = LEVELS; api.glow = glow; api.flashes = flashes; api.fire = fire; api.reds = reds; api.ways = ways; api.NOTE = NOTE; return api;
});
