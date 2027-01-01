/* walkers.js: people on foot in the Kigali drive (world.js): along the footpaths and over the zebra crossings of the map. No drawing here.
   Where the crossings are comes from the open map; the people, how many and where they go, are invented. Nobody is ever run over: when the
   learner comes too close, the vehicle is stopped and the person steps back.
   Each person looks ahead about ten times a second (look): vehicles, walls and posts, other people. Somebody stops for a vehicle that comes, waits a moment
   at one that stands in the way and then goes round it (plan), keeps to the right of who comes the other way, and turns back when there is no way.
     var F = Walkers.make(world, { n: 12, rnd: Math.random });  F.step(dt, run, vehicle, cars)  F.list  F.zebras  F.near(x, y) */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Walkers = T; })(function () {
  'use strict';
  var LEVELS = [0, 10, 16, 24], FAR = 120, COATS = ['red', 'orange', 'green', 'blue', 'purple', 'grey', 'white', 'yellow'];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function mix(a, b, k) { return a + (b - a) * k; }
  /* how somebody looks (figures3d.js), how often, and how fast they walk; always the same for the same number. Without that file hum.woman and hum.c are used */
  var LOOKS = { man: [['young', 4], ['office', 3], ['elder', 2], ['cleaner', 1]], woman: [['kitenge', 3], ['blouse', 3], ['scarf', 2], ['umbrella', 2]], child: [['schoolboy', 1], ['schoolgirl', 1]] }, SLOW = { elder: 0.8, cleaner: 0.9, scarf: 0.92, umbrella: 0.92 };
  function look(id, who) { var l = LOOKS[who], n = 0, x; l.forEach(function (q) { n += q[1]; }); x = (id * 0.618034 % 1) * n; for (var i = 0; i < l.length; i++) { x -= l[i][1]; if (x < 0) return l[i][0]; } return l[0][0]; }
  function norm(a) { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; }
  /* distances: a point to a line, two lines, a point to a vehicle (a line along its middle with half its width round it, as in traffic.js) */
  function pt(x, y, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, t = n ? ((x - ax) * dx + (y - ay) * dy) / n : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return hyp(x - ax - dx * t, y - ay - dy * t); }
  function two(ax, ay, bx, by, cx, cy, dx, dy) { var o = function (px, py, qx, qy, rx, ry) { return (qx - px) * (ry - py) - (qy - py) * (rx - px); }; if (o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0) return 0; return Math.min(pt(ax, ay, cx, cy, dx, dy), pt(bx, by, cx, cy, dx, dy), pt(cx, cy, ax, ay, bx, by), pt(dx, dy, ax, ay, bx, by)); }
  function toBody(x, y, b) { var t = (x - b.ax) * b.c + (y - b.ay) * b.s; t = t < 0 ? 0 : t > b.l ? b.l : t; return hyp(x - b.ax - b.c * t, y - b.ay - b.s * t) - b.hw; }
  function byBody(ax, ay, bx, by, b, more) { var l = b.l + (more || 0); return two(ax, ay, bx, by, b.ax, b.ay, b.ax + b.c * l, b.ay + b.s * l) - b.hw; }
  /* the crossings of the map, with what goes on at each: cross people on it, want people who wait */
  function zebras(M) { return M.zebs || (M.zebs = M.J.zebra.map(function (z, i) { var e = M.edges[z[0]], p = M.on(e, z[1]); return { i: i, e: e, s: z[1], x: p.x, y: p.y, c: Math.cos(p.h), n: Math.sin(p.h), h: p.h, w: e.w, cross: 0, want: 0 }; })); }

  function make(M, o) {
    var rnd = o.rnd || Math.random, list = [], Z = zebras(M), ids = 0, VL = [], MINE = { b: {}, still: 0, me: 1 }, busy = 0, asked = 0, T = { list: list, zebras: Z, n: o.n || 0 };
    Z.forEach(function (z) { z.cross = z.want = 0; });
    /* free ground: not on a road, not in a wall, lamp or house */
    function free(x, y, own) {
      var q = M.nearest(x, y); if (q && q.off < q.e.w / 2 + (q.e === own ? 0.6 : 0.3)) return false; if (Math.abs(x) > M.half[0] - 20 || Math.abs(y) > M.half[1] - 20) return false;
      return !M.around(x, y, 2).solid.some(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)); if (hyp(x - a[0] - dx * t, y - a[1] - dy * t) < 0.42) return true; } return false; });
    }
    /* what stands and where the streets are, round one person; asked again after a few metres. S: lines a b of walls, posts, houses. R: middle of a street a b and half its width */
    function env(q) {
      var E = q.env, i, k; k = E ? hyp(q.x - E.x, q.y - E.y) : 99; if (k < 3.5 || k < 5 && asked) return E; asked = 1; E = q.env = { x: q.x, y: q.y, S: [], R: [] };
      M.around(q.x, q.y, 9).solid.forEach(function (l) { for (i = 1; i < l.length; i++) if (pt(q.x, q.y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]) < 12) E.S.push(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]); });
      for (k = 0; k < 4; k++) { var n = M.at(q.x + (k & 1 ? 9 : -9), q.y + (k & 2 ? 9 : -9)); if (n < 0 || E['t' + n]) continue; E['t' + n] = 1; beds(n).forEach(function (l) { if (pt(q.x, q.y, l[0], l[1], l[2], l[3]) < 10) E.S.push(l[0], l[1], l[2], l[3]); }); }
      (M.net[Math.floor(q.x / 40) + ',' + Math.floor(q.y / 40)] || []).forEach(function (n) { var a = n[0].p[n[1] - 1], b = n[0].p[n[1]]; if (pt(q.x, q.y, a[0], a[1], b[0], b[1]) < 13 + n[0].w / 2) E.R.push(a[0], a[1], b[0], b[1], n[0].w / 2); }); return E;
    }
    /* hedges and flower beds stop no car, but nobody walks through them */
    function beds(n) { var t = M.tile(n), l = t.beds, i; if (!l) { l = t.beds = []; t.l.forEach(function (q) { if (q.k > 3 && q.k < 7) for (i = 1; i < q.p.length; i++) l.push([q.p[i - 1][0], q.p[i - 1][1], q.p[i][0], q.p[i][1]]); }); } return l; }
    function wall(x, y, E) { var S = E.S, d = 9, i, e; for (i = 0; i < S.length; i += 4) { if (Math.min(S[i], S[i + 2]) > x + d || Math.max(S[i], S[i + 2]) < x - d || Math.min(S[i + 1], S[i + 3]) > y + d || Math.max(S[i + 1], S[i + 3]) < y - d) continue; e = pt(x, y, S[i], S[i + 1], S[i + 2], S[i + 3]); if (e < d) d = e; } return d; }
    /* metres inside a street (minus: beside it) */
    function deep(x, y, E) { var R = E.R, d = -9, i, e; for (i = 0; i < R.length; i += 5) { e = R[i + 4] - pt(x, y, R[i], R[i + 1], R[i + 2], R[i + 3]); if (e > d) d = e; } return d; }
    /* may one walk straight from a to b: r metres from walls, not deeper than m into a street */
    function clear(ax, ay, bx, by, E, r, m) { var S = E.S, i, n; for (i = 0; i < S.length; i += 4) if (two(ax, ay, bx, by, S[i], S[i + 1], S[i + 2], S[i + 3]) < r) return false; n = Math.ceil(hyp(bx - ax, by - ay) / 0.5); if (m < 9) for (i = 0; i <= n; i++) if (deep(mix(ax, bx, i / (n || 1)), mix(ay, by, i / (n || 1)), E) > m) return false; return true; }
    /* is this place on the street side of the walls: nothing long stands between it and the edge of its road */
    function before(e, z, sd, p, E) { var S = E.S, a = M.on(e, z, sd * (e.w / 2 + 0.05)), i; for (i = 0; i < S.length; i += 4) if (hyp(S[i + 2] - S[i], S[i + 3] - S[i + 1]) > 0.8 && two(a.x, a.y, p.x, p.y, S[i], S[i + 1], S[i + 2], S[i + 3]) < 0.02) return false; return true; }
    /* a stretch of footpath beside a road, from s on, in steps, as far as the ground is free; everybody has a line of his own on it */
    function along(e, s, k, sd, len) { var l = [], off = null, own = 1.1 + rnd() * 1.2, E = {}; for (var t = 1.5 + rnd(); t < len; t += 2.5) { var z = s + k * t; if (z < 1 || z > e.L - 1) break; var ok = null, tries = off == null ? [own, 1.5, 1.1, 2, 2.4, 0.8] : [off, own, 1.5, 1.1, 2, 2.4, 0.8]; for (var i = 0; i < tries.length; i++) { var p = M.on(e, z, sd * (e.w / 2 + tries[i])), a = l[l.length - 1] || p; if (free(p.x, p.y, e) && (clear(a.x, a.y, p.x, p.y, E = env({ x: a.x, y: a.y, env: E.S && E }), 0.4, 0)) && before(e, z, sd, p, E)) { ok = p; off = tries[i]; break; } } if (!ok) break; l.push({ x: ok.x, y: ok.y }); } return l; }
    function end(z, sd) { for (var i = 0; i < 6; i++) { var p = M.on(z.e, z.s + (rnd() - 0.5) * (i ? 2.6 : 1.6), sd * (z.w / 2 + 0.75)); if (wall(p.x, p.y, env({ x: p.x, y: p.y })) > 0.4) break; } return { x: p.x, y: p.y }; }
    function way(z) {                                                    /* footpath, crossing, middle strip and the crossing of the other half, footpath */
      var l = [], a = end(z, 1), b = end(z, -1), t; along(z.e, z.s, rnd() < 0.5 ? 1 : -1, 1, 24).reverse().forEach(function (p) { l.push(p); }); l.push(a); b.z = z; l.push(b);
      if (z.e.ow) { t = Z.filter(function (q) { return q !== z && q.e.ow && hyp(q.x - z.x, q.y - z.y) < 26 && Math.cos(q.h - z.h) < -0.7; })[0]; if (t) { l.push(end(t, -1)); var c = end(t, 1); c.z = t; l.push(c); along(t.e, t.s, rnd() < 0.5 ? 1 : -1, 1, 24).forEach(function (p) { l.push(p); }); } } else along(z.e, z.s, rnd() < 0.5 ? 1 : -1, -1, 24).forEach(function (p) { l.push(p); });
      return l;
    }
    function add(l, j, zeb) {
      var kid = rnd() < 0.16, w = rnd() < 0.5, c = COATS[Math.floor(rnd() * COATS.length)], p = l[j], q = { id: ++ids, k: 'ped', fig: 1, c: Math.floor(rnd() * 4), x: p.x, y: p.y, h: 0, v: 0, spin: rnd() * 9, way: l, j: j, dir: 1, pace: (kid ? 1.25 : 1.1) + rnd() * 0.35, w: 0, try: 0, rub: 0, th: 0, tv: 0, mx: p.x, my: p.y, mt: 0, st: 'walk', t: 0, lift: 0.13, zeb: zeb, hum: { mesh: kid ? 'child' : 'ped', woman: w ? 1 : 0, c: c, v: 0, spin: 0 } };
      q.hum.id = q.id; q.hum.look = look(q.id, kid ? 'child' : w ? 'woman' : 'man'); q.pace = Math.max(0.9, q.pace * (SLOW[q.hum.look] || 1)); p = l[j + 1] || l[j - 1]; if (p) q.h = q.th = Math.atan2(p.y - q.y, p.x - q.x);
      list.push(q); return q;
    }
    /* room for one more: nobody and no vehicle there */
    function room(p) { return !list.some(function (q) { return hyp(q.x - p.x, q.y - p.y) < 0.9; }) && !VL.some(function (a) { return toBody(p.x, p.y, a.b) < 0.6; }); }
    function spawn(me, first) {
      for (var i = 0; i < 12; i++) {
        var zl = Z.filter(function (z) { var d = hyp(z.x - me.x, z.y - me.y); return d < FAR && !z.e.out && list.filter(function (q) { return q.zeb === z; }).length < 4 && (first || d > 45); }), l, j;
        if (zl.length && rnd() < 0.7) { var z = zl[Math.floor(rnd() * zl.length)]; l = way(z); if (l.length < 4) continue; j = Math.floor(rnd() * l.length); if (l[j].z || l[j + 1] && l[j + 1].z) j = 0; if (!room(l[j])) continue; return add(l, j, z); }
        var a = rnd() * 6.283, r = first ? 12 + rnd() * 90 : 65 + rnd() * 45, n = M.nearest(me.x + Math.cos(a) * r, me.y + Math.sin(a) * r); if (!n || n.e.out || n.e.ring || n.e.c > 5 || n.e.L < 30) continue; l = along(n.e, Math.max(8, Math.min(n.e.L - 8, n.s)), rnd() < 0.5 ? 1 : -1, n.e.ow || rnd() < 0.5 ? 1 : -1, 45); if (l.length < 5) continue; j = Math.floor(rnd() * (l.length - 1)); if (!room(l[j])) continue; return add(l, j, null);
      } return null;
    }
    /* a vehicle and a crossing: metres from its nose to the stripes, or null when it does not come this way or has passed */
    function gap(z, b, nose, tail) { var dx = z.x - b.x, dy = z.y - b.y, c = Math.cos(b.h), s = Math.sin(b.h), al = dx * c + dy * s, road = Math.abs(-(b.x - z.x) * z.n + (b.y - z.y) * z.c); if (Math.abs(c * z.c + s * z.n) < 0.6 || road > z.w / 2 + 1.5 || al < -tail - 1.7 || al > 60) return null; return al - nose - 1.5; }
    /* 1: one can go; 0: a vehicle comes; 2: nothing comes, but a vehicle stands on the stripes */
    function safe(z, me, v, need) {
      var g = gap(z, me, v.L - v.ro, v.ro), sp = Math.abs(me.v), on = 0; if (g != null) { if (sp > 0.4) { if (g < 0.5 + sp * need && !(g > 0 && sp < 2.2 && g > sp * 1.6 + 1)) return 0; } else if (g < 0.2) on = 2; }
      for (var i = 0; i < VL.length; i++) { var a = VL[i].a; if (!a) continue; g = gap(z, a, a.veh.L - a.veh.ro, a.veh.ro); if (g == null) continue; if (a.v > 0.4) { if (g < 0.5 + a.v * need && a.zyield !== z) return 0; } else if (g < 0.2) on = 2; } return on || 1;
    }
    /* ---------- the vehicles of this moment: b body, v speed, still how long it has been standing, to how far it will go at most ---------- */
    function vehicles(dt, s, v, cars) {
      var b = MINE.b, hw = v.W / 2; b.c = Math.cos(s.h); b.s = Math.sin(s.h); b.ax = s.x - b.c * (v.ro - hw); b.ay = s.y - b.s * (v.ro - hw); b.l = v.L - 2 * hw; b.hw = hw; MINE.v = s.v; MINE.acc = 0; MINE.still = Math.abs(s.v) < 0.15 ? MINE.still + dt : 0; VL.length = 0; VL.push(MINE);
      cars.forEach(function (a) { var o = a.foot || (a.foot = { a: a, still: 0 }); o.b = a.b; o.v = a.v || 0; o.acc = a.a || 0; o.still = o.v < 0.15 ? o.still + dt : 0; o.to = 99; if (a.zyield) { var g = gap(a.zyield, a, a.veh.L - a.veh.ro, a.veh.ro); if (g != null) o.to = Math.max(0, g - 0.2); } VL.push(o); });
    }
    function gone(a, t) { var u = a.acc < -0.2 && a.v > 0 ? Math.min(t, -a.v / a.acc) : t; return Math.min(a.to == null ? 99 : a.to, a.v * u + (a.acc < -0.2 || a.v < 1 && a.acc > 0 ? a.acc * u * u / 2 : 0)); }
    /* how near a vehicle comes to somebody who walks with vx, vy from now on: seconds until it is nearer than r, or 9 */
    function meets(a, x, y, vx, vy, r, T1) { for (var t = 0.2; t <= T1; t += 0.3) { var d = gone(a, t); if (toBody(x + vx * t - a.b.c * d, y + vy * t - a.b.s * d, a.b) < r) return t; } return 9; }

    /* ---------- a way round: the shortest one over squares of 0.3 m, then pulled straight. opt: gx gy where to, r room to walls, rv room to vehicles, m how deep into the street, z the crossing one is on ---------- */
    function strip(z, x, y) { return Math.abs((x - z.x) * z.c + (y - z.y) * z.n); }          /* metres from the middle of the stripes, along the street */
    function plan(q, o) {
      var E = env(q), C = 0.3, x0 = q.x, y0 = q.y, B = 8.4, n = 57, h = 28, vs = VL.filter(function (a) { return Math.abs(a.v) < 0.15 && toBody(x0, y0, a.b) < 9; }), ps = list.filter(function (p) { return p !== q && p.v < 0.1 && hyp(p.x - x0, p.y - y0) < 8; }).concat(T.cops || []), seen = {}, cost = {}, from = {}, heap = [], S = E.S, i;
      function vx(a) { return a.me || a.still < 6 && !(a.a && a.a.zyield) ? 1.1 : 0; }                              /* it may drive on: not close before its nose */
      function ok(x, y) { var i; if (o.z) { if (strip(o.z, x, y) > 2.6) return false; } else if (deep(x, y, E) > o.m) return false; for (i = 0; i < S.length; i += 4) if (pt(x, y, S[i], S[i + 1], S[i + 2], S[i + 3]) < o.r) return false; for (i = 0; i < vs.length; i++) if (byBody(x, y, x, y, vs[i].b, vx(vs[i])) < o.rv) return false; for (i = 0; i < ps.length; i++) if (hyp(ps[i].x - x, ps[i].y - y) < 0.5) return false; return true; }
      function straight(a, b) { var i, k; if (!clear(a[0], a[1], b[0], b[1], E, o.r, 9)) return false; for (i = 0; i < vs.length; i++) if (byBody(a[0], a[1], b[0], b[1], vs[i].b, vx(vs[i])) < o.rv) return false; for (i = 0; i < ps.length; i++) if (pt(ps[i].x, ps[i].y, a[0], a[1], b[0], b[1]) < 0.5) return false; k = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.4); for (i = 1; i < k; i++) { var x = mix(a[0], b[0], i / k), y = mix(a[1], b[1], i / k); if (o.z ? strip(o.z, x, y) > 2.6 : deep(x, y, E) > o.m) return false; } return true; }
      function put(k, f) { heap.push([f, k]); var i = heap.length - 1, p, t; while (i && heap[p = i - 1 >> 1][0] > heap[i][0]) { t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } }
      function take() { var r = heap[0], e = heap.pop(), i = 0, c, t; if (heap.length) { heap[0] = e; while ((c = 2 * i + 1) < heap.length) { if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; t = heap[c]; heap[c] = heap[i]; heap[i] = t; i = c; } } return r[1]; }
      if (Math.abs(o.gx - x0) > B || Math.abs(o.gy - y0) > B || !ok(o.gx, o.gy)) return null; var s0 = h * n + h, g = (Math.round((o.gy - y0) / C) + h) * n + Math.round((o.gx - x0) / C) + h; cost[s0] = 0; put(s0, 0);
      while (heap.length) {
        var k = take(); if (seen[k]) continue; seen[k] = 1; if (k === g) break; var cx = k % n, cy = (k - cx) / n;
        for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var X = cx + a, Y = cy + b, k2 = Y * n + X; if (!a && !b || X < 0 || Y < 0 || X >= n || Y >= n || seen[k2]) continue; var c = cost[k] + (a && b ? 0.424 : 0.3); if (cost[k2] != null && cost[k2] <= c) continue; if (cost[k2] == null && k2 !== g && !ok(x0 + (X - h) * C, y0 + (Y - h) * C)) { seen[k2] = 1; continue; } cost[k2] = c; from[k2] = k; put(k2, c + hyp(x0 + (X - h) * C - o.gx, y0 + (Y - h) * C - o.gy)); }
      }
      if (!seen[g]) return null; var l = [[o.gx, o.gy]], w = [], e = from[g]; while (e != null && e !== s0) { l.push([x0 + (e % n - h) * C, y0 + (Math.floor(e / n) - h) * C]); e = from[e]; } l.push([x0, y0]); l.reverse();
      for (i = 0; i < l.length - 1;) { for (e = l.length - 1; e > i + 1 && !straight(l[i], l[e]); e--); w.push({ x: l[e][0], y: l[e][1] }); i = e; } return w;
    }
    /* nothing comes along the street here within the next seconds: a short step into it is safe */
    function quiet(q) { return !VL.some(function (a) { if (Math.abs(a.v) < 0.15) return a.still < 2 && toBody(q.x, q.y, a.b) < 12; var dx = q.x - a.b.ax, dy = q.y - a.b.ay, al = (dx * a.b.c + dy * a.b.s) * (a.v < 0 ? -1 : 1), la = Math.abs(dy * a.b.c - dx * a.b.s); return al > -6 && al < 14 + Math.abs(a.v) * 6 && la < 5 + al * 0.25; }); }
    /* go round what is in the way: first beside the street, then with a short step into it. 1: found, 0: only by the street and somebody comes, -1: no way */
    function round(q) {
      var i, k, p, o = { r: 0.36, rv: 0.36, m: -0.15 }; busy = 1; if (q.zz) { p = q.far || q.way[q.j + q.dir]; o.z = q.zz; o.gx = p.x; o.gy = p.y; q.det = plan(q, o); if (!q.det) { o.r = o.rv = 0.3; q.det = plan(q, o); } return q.det ? 1 : -1; }
      for (k = 0; k < 2; k++) { if (k) { o.m = 1.1; } for (i = 1; i < 5; i++) { p = q.way[q.j + q.dir * i]; if (!p || i > 1 && (q.dir > 0 ? p : q.way[q.j + q.dir * (i - 1)]).z) break; if (hyp(p.x - q.x, p.y - q.y) < 0.6) continue; o.gx = p.x; o.gy = p.y; if (q.det = plan(q, o)) { if (k && !quiet(q)) { q.det = null; return 0; } q.deep = o.m; q.j += q.dir * (i - 1); return 1; } } } return -1;
    }
    /* the other way: back to where one came from */
    function back(q) { q.det = null; q.far = null; q.hold = null; if (q.st !== 'wait') q.j += q.dir; q.dir = -q.dir; q.mx = q.x; q.my = q.y; q.mt = 0; if (q.st === 'wait') q.st = 'walk'; if (++q.back > 2) { q.back = 0; if (!q.zz) { q.st = 'rest'; q.t = 4 + rnd() * 5; } } }
    /* where to stand at a crossing: a place of one's own beside or behind the others, clear of the street and of walls */
    function slot(q, z, p) {
      var E = env(q), sd = (p.x - z.x) * -z.n + (p.y - z.y) * z.c < 0 ? -1 : 1, u0 = (p.x - z.x) * z.c + (p.y - z.y) * z.n, best = null, bd = 1e9; for (var row = 0; row < 3; row++) for (var i = -3; i < 4; i++) { var u = i ? i * 0.42 : u0, w = sd * (z.w / 2 + 0.7 + row * 0.7), x = z.x + z.c * u - z.n * w, y = z.y + z.n * u + z.c * w, d = Math.abs(u - u0) * 0.5 + hyp(x - q.x, y - q.y) + row * 0.8; if (d >= bd || deep(x, y, E) > -0.4 || wall(x, y, E) < 0.4) continue; if (list.some(function (o) { return o !== q && (hyp(o.x - x, o.y - y) < 0.6 || o.slot && hyp(o.slot.x - x, o.slot.y - y) < 0.6); })) continue; bd = d; best = { x: x, y: y, u: u }; } return best || { x: q.x, y: q.y, u: u0 };
    }

    /* ---------- one look ahead: which way and how fast (q.th, q.tv), and what one waits for (q.see) ---------- */
    var ANG = [0, 0.13, -0.13, 0.28, -0.28, 0.55, -0.55, 0.9, -0.9, 1.35, -1.35];
    function look_(q, g, pace, dt) {
      var E = env(q), dx = g.x - q.x, dy = g.y - q.y, l = hyp(dx, dy), th = Math.atan2(dy, dx), S = E.S, sn = [], vs = [], vm = [], ps = [], i, j, k, d, len = Math.min(2.2, Math.max(0.3, l)), z = q.zz, m = z ? 9 : q.det ? q.deep : -0.15, dq = deep(q.x, q.y, E), x = q.x, y = q.y; q.see = null; q.dq = dq;
      for (i = 0; i < S.length; i += 4) if ((d = pt(x, y, S[i], S[i + 1], S[i + 2], S[i + 3])) < 2.7) sn.push(S[i], S[i + 1], S[i + 2], S[i + 3], d);
      VL.forEach(function (a) { var d = toBody(x, y, a.b); if (Math.abs(a.v) < 0.15) { if (d < 2.7) { a.d = d; vs.push(a); } } else if (d < 4 + Math.abs(a.v) * 3 && !(a.me && z)) vm.push(a); });   /* the learner at a crossing: T.step */
      list.forEach(function (p) { if (p !== q && Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4) ps.push(p); }); (T.cops || []).forEach(function (p) { if (Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4) ps.push(p); });
      /* a vehicle that would hit somebody who stands here: out of its way */
      for (i = 0; i < vm.length; i++) if (meets(vm[i], x, y, 0, 0, 0.3, 1.5) < 9) { var bb = null, bs = 0; for (k = 0; k < 12; k++) { var c = Math.cos(k * 0.5236), n = Math.sin(k * 0.5236), sc = 0; if (!clear(x, y, x + c, y + n, E, 0.27, 9)) continue; for (j = 0.3; j < 1.9; j += 0.3) { var w = Math.min(1, j * 1.8), f = gone(vm[i], j); sc += Math.min(1, toBody(x + c * w - vm[i].b.c * f, y + n * w - vm[i].b.s * f, vm[i].b)); } if (vs.some(function (a) { return toBody(x + c, y + n, a.b) < 0.3; }) || ps.some(function (p) { return hyp(p.x - x - c * 0.6, p.y - y - n * 0.6) < 0.45; })) sc -= 6; if (dq < 0 && deep(x + c, y + n, E) > 0) sc -= 1; if (!bb || sc > bs) { bb = [c, n]; bs = sc; } } if (bb) { q.bx = bb[0]; q.by = bb[1]; q.st = 'back'; q.t = 0.45; q.det = null; return; } }
      /* what stands straight in the way */
      var ex = x + dx / l * len, ey = y + dy / l * len, open = [], ok = 0, hit = null, hd = 9; if (l < 0.05) { q.tv = 0; return; }
      for (k = 0; k < ANG.length; k++) {
        var a1 = th + ANG[k], cx = Math.cos(a1), cy = Math.sin(a1), L1 = k ? Math.min(len, 1.5) : len, X = x + cx * L1, Y = y + cy * L1, no = 0, near = 9; for (i = 0; i < sn.length; i += 5) { d = two(x, y, X, Y, sn[i], sn[i + 1], sn[i + 2], sn[i + 3]); if (d < 0.28 && !(d >= sn[i + 4] - 0.01 && pt(X, Y, sn[i], sn[i + 1], sn[i + 2], sn[i + 3]) > sn[i + 4])) { no = 1; if (!k && sn[i + 4] < hd) { hd = sn[i + 4]; hit = { x: X, y: Y }; } } near = Math.min(near, d); }
        for (i = 0; i < vs.length; i++) { d = byBody(x, y, X, Y, vs[i].b); if (d < (q.det ? 0.25 : 0.29) && !(d >= vs[i].d - 0.02 && toBody(X, Y, vs[i].b) > vs[i].d - 0.005)) { no = 1; if (!k && vs[i].d < hd) { hd = vs[i].d; hit = vs[i]; } } near = Math.min(near, d); }
        if (!no && (k || q.det)) { for (d = 0.5; d < 1.1 && !no; d += 0.5) { var u = x + cx * L1 * d, v = y + cy * L1 * d; if (z ? strip(z, u, v) > 2.9 && strip(z, u, v) > strip(z, x, y) : (w = deep(u, v, E)) > m && w > dq) no = 1; } }
        open.push(no ? null : near); if (!no && k < 7) ok = 1;
      }
      if (!ok) {                                                      /* walk up to it, stand, look at it; then round it or back */
        if (!hit) { hit = { x: ex, y: ey }; hd = 0.5; } q.det = null; if (q.hold == null) q.hold = hit.b ? 1.5 + rnd() * 1.5 : 0.2; q.see = hit.b ? { x: hit.b.ax + hit.b.c * hit.b.l / 2, y: hit.b.ay + hit.b.s * hit.b.l / 2 } : null; q.th = th; q.tv = hd > 0.95 && open[0] == null && (hit.b || hd > 1.2) ? pace * Math.min(1, hd - 0.55) : 0; for (i = 0; i < ps.length; i++) if (hyp(ps[i].x - x - dx / l * 0.6, ps[i].y - y - dy / l * 0.6) < 0.55) q.tv = 0;
        if (q.tv < 0.3 || hd < 1.1) q.hold -= dt; if (q.hold <= 0 && !busy) { i = round(q); if (i > 0) { q.hold = null; q.try = 0; return; } q.hold = 1 + rnd(); if (!i && ++q.try < 5) return;                  /* there is a way, by the street: wait for a gap */
          if (!z) { q.try = 0; back(q); } else if (++q.try > 3) { q.try = 0; back(q); } } return;
      }
      if (q.hold != null && !(hit && hit.b)) q.hold = null;
      /* the best of a few ways and speeds; a little rather to the right than to the left */
      var best = 9e9, bk = -1, bv = 0; for (k = 0; k < ANG.length; k++) if (open[k] != null) for (j = 0; j < 2; j++) {
        var sp = pace * (j ? 0.5 : 1), c0 = Math.abs(ANG[k]) + (ANG[k] < 0 ? 0.14 : 0) + j * 0.4 + (open[k] < 0.42 ? 0.2 : 0) + (q.lean * ANG[k] < 0 ? 0.12 : 0), ux = Math.cos(th + ANG[k]) * sp, uy = Math.sin(th + ANG[k]) * sp; if (c0 >= best) continue;
        for (i = 0; i < vm.length; i++) { d = meets(vm[i], x, y, ux, uy, 0.5, 2.9); if (d < 9) c0 += 8 - d; }
        for (i = 0; i < ps.length; i++) { var p = ps[i], px = p.x - x, py = p.y - y, pv = p.st === 'back' ? 0 : p.v || 0, qx = Math.cos(p.h) * pv - ux, qy = Math.sin(p.h) * pv - uy, n2 = qx * qx + qy * qy, tm = n2 > 1e-4 ? Math.max(0, Math.min(2.6, -(px * qx + py * qy) / n2)) : 0, dm = hyp(px + qx * tm, py + qy * tm); if (tm > 0 && dm < 0.62) c0 += (2.9 - tm) * (0.62 - dm) * 2.6 + (dm < 0.45 && tm < 0.9 ? 1.2 : 0); }
        if (c0 < best) { best = c0; bk = k; bv = sp; }
      }
      if (best > 3) {                                                 /* better to stand: for a vehicle that comes, or people in the way */
        q.tv = 0; q.th = th; if (!z && q.mt > 1.8 && !busy && ps.some(function (p) { return p.id < q.id && p.st === 'walk' && p.v < 0.1 && hyp(p.x - x, p.y - y) < 1 && (p.x - x) * dx + (p.y - y) * dy > 0 && Math.cos(p.h - q.h) < 0; })) { back(q); if (q.st === 'walk') { q.hold = 0; } return; }                   /* two in a narrow place: the one who came later goes back */
        for (i = 0; i < vm.length; i++) if (meets(vm[i], x, y, dx / l * pace, dy / l * pace, 0.5, 2.9) < 9) { q.see = { x: vm[i].b.ax + vm[i].b.c * vm[i].b.l / 2, y: vm[i].b.ay + vm[i].b.s * vm[i].b.l / 2 }; q.car = 1; } return;
      }
      q.lean = ANG[bk] || (q.lean || 0) * 0.8; q.th = norm(th + ANG[bk]); q.tv = l < 0.5 && q.st === 'wait' ? Math.min(bv, 0.25 + l) : bv;
    }
    /* may somebody take this small step? Never nearer to a wall, a vehicle or another person than there is room for */
    function step_(q, x, y) {
      var E = env(q), S, i, d, a; if (!q.cl || hyp(q.x - q.cx, q.y - q.cy) > 0.5) { q.cx = q.x; q.cy = q.y; q.cl = []; for (i = 0; i < E.S.length; i += 4) if (pt(q.x, q.y, E.S[i], E.S[i + 1], E.S[i + 2], E.S[i + 3]) < 0.9) q.cl.push(E.S[i], E.S[i + 1], E.S[i + 2], E.S[i + 3]); }                 /* only what is close is looked at each time */
      S = q.cl; for (i = 0; i < S.length; i += 4) if ((d = pt(x, y, S[i], S[i + 1], S[i + 2], S[i + 3])) < 0.26 && d < pt(q.x, q.y, S[i], S[i + 1], S[i + 2], S[i + 3])) return false;
      for (i = 0; i < VL.length; i++) { a = VL[i].b; if (Math.abs(a.ax - x) + Math.abs(a.ay - y) < 26 && (d = toBody(x, y, a)) < 0.24 && d < toBody(q.x, q.y, a)) return false; }
      for (i = 0; i < list.length + (T.cops ? T.cops.length : 0); i++) { a = i < list.length ? list[i] : T.cops[i - list.length]; if (a !== q && Math.abs(a.x - x) < 0.45 && Math.abs(a.y - y) < 0.45 && (d = hyp(a.x - x, a.y - y)) < 0.42 && d < hyp(a.x - q.x, a.y - q.y)) return false; }
      if (q.st === 'walk' && !(q.dq < -0.8) && (d = deep(x, y, E)) > (q.det ? q.deep + 0.1 : -0.05) && d > deep(q.x, q.y, E)) return false; return true;
    }
    /* too close to something to get on: a small step to where there is most room */
    function free_(q) { var best = 0, k, c, n, x, y, d; q.rub = 0; for (k = 0; k < 8; k++) { c = Math.cos(k * 0.785); n = Math.sin(k * 0.785); if (!step_(q, q.x + c * 0.05, q.y + n * 0.05)) continue; x = q.x + c * 0.4; y = q.y + n * 0.4; d = Math.min(0.8, wall(x, y, env(q))); VL.forEach(function (a) { d = Math.min(d, toBody(x, y, a.b)); }); list.forEach(function (p) { if (p !== q) d = Math.min(d, hyp(p.x - x, p.y - y) - 0.15); }); if (!q.zz && deep(x, y, env(q)) > -0.05) d -= 0.5; if (d > best) { best = d; q.bx = c; q.by = n; } } if (best) { q.st = 'back'; q.t = 0.25; q.det = null; } }
    /* a driver brakes hard when somebody is right before the nose: the last safeguard */
    function brakes(dt) { VL.forEach(function (o) { var a = o.a, b = o.b; if (!a || a.v < 0.02 || hyp(b.ax - VL[0].b.ax, b.ay - VL[0].b.ay) > FAR + 45) return; for (var i = 0; i < list.length; i++) { var q = list[i], dx = q.x - b.ax, dy = q.y - b.ay; if (Math.abs(dx) > 24 || Math.abs(dy) > 24) continue; var al = dx * b.c + dy * b.s - b.l - b.hw; if (al > -b.hw && al < 0.7 + a.v * a.v / 12 && Math.abs(-dx * b.s + dy * b.c) < b.hw + 0.25) { a.v = Math.max(0, a.v - 10 * dt); b.v = a.v; return; } } }); }
    T.gap = gap;
    T.step = function (dt, r, v, cars) {
      var s = r.s, m = r.m, i, me = s, ca = Math.cos(s.h), sa = Math.sin(s.h), sp = Math.abs(s.v), each = Math.max(1, Math.round(0.1 / (dt || 1))); T.k = (T.k || 0) + 1; busy = asked = 0; vehicles(dt, s, v, cars); T.cops = r.c && r.c.cops ? r.c.cam && r.c.cam.people ? r.c.cops.concat(r.c.cam.people) : r.c.cops : null; if (T.cops) T.cops = T.cops.filter(function (o) { return hyp(o.x - s.x, o.y - s.y) < FAR + 40; });
      if (!T.on) { T.on = 1; for (i = 0; i < T.n; i++) spawn(me, 1); } else if (T.k % 20 === 0 && list.length < T.n) spawn(me);
      Z.forEach(function (z) { z.cross = z.want = 0; });
      for (i = list.length - 1; i >= 0; i--) {
        var q = list[i], d = hyp(q.x - me.x, q.y - me.y); if (d > FAR + 35) { list.splice(i, 1); continue; } if (!q.det && q.st !== 'rest' && (q.j + q.dir >= q.way.length || q.j + q.dir < 0)) { q.dir = -q.dir; q.st = 'rest'; q.back = 0; q.t = 1 + rnd() * 5; }
        var a = q.way[q.j], b = q.way[q.j + q.dir] || a, z = q.det && !q.zz ? null : (q.dir > 0 ? b : a).z || null, want = 0, face = null, now = (T.k + q.id) % each === 0, slip = 0, g, tx, ty, l; q.see = now ? null : q.see; q.car = now ? 0 : q.car;
        if (q.st === 'rest') { q.t -= dt; q.tv = 0; if (q.t <= 0) { q.st = 'walk'; q.mx = q.x; q.my = q.y; q.mt = 0; } }
        else if (q.st === 'back') { q.t -= dt; want = 2.2; slip = 1; if (q.t <= 0) { q.st = q.zz ? 'cross' : 'walk'; q.tv = 0; } }
        else if (z && q.st !== 'cross') {                            /* at the kerb: a place of one's own, then over when nothing comes */
          if (q.st !== 'wait') { q.st = 'wait'; q.t = 0; q.slot = slot(q, z, a); q.hold = null; } q.t += dt; if (q.t > 0.25) z.want++; l = hyp(q.slot.x - q.x, q.slot.y - q.y); if (l > 0.25 && q.t < 6) { if (now) look_(q, q.slot, Math.min(q.pace, 1), dt * each); } else q.tv = 0; if (q.tv < 0.05) face = Math.atan2(b.y - a.y, b.x - a.x);
          if (now && q.st === 'wait' && q.t > 0.9 && (l < 0.7 || q.t > 5)) { g = safe(z, me, v, z.w / q.pace + 0.9); if (g === 2) { q.t2 = (q.t2 || 0) + dt * each; if (q.t2 > 2 && !busy) { q.zz = z; far(q, z, b); if (round(q) > 0) g = 1; else { q.zz = null; q.t2 = 0.5; } } } if (g === 1) { q.st = 'cross'; q.zz = z; if (!q.det) far(q, z, b); q.slot = null; q.t2 = 0; q.try = 0; q.mx = q.x; q.my = q.y; q.mt = 0; q.back = 0; } else if (q.t > 40) { q.slot = null; back(q); } }
        }
        if (q.st === 'walk' || q.st === 'cross') {
          g = q.det ? q.det[0] : q.zz && q.far || b; q.see0 = null; if (now) { look_(q, g, q.pace, dt * each); if (q.st === 'rest' || q.st === 'back') g = null; else { if (hyp(q.x - q.mx, q.y - q.my) > 0.8) { q.mx = q.x; q.my = q.y; q.mt = 0; q.back = 0; } else q.mt += dt * each;       /* no way made for long: another way, or back */
            if (q.mt > 5 + q.id % 4 && !q.car && !busy && !q.tried) { q.tried = 1; if (!q.det) round(q); } if (q.mt < 1) q.tried = 0; if (q.mt > 9.5 + q.id % 3) { q.tried = 0; back(q); } } }
          want = q.tv;
        } else if (q.st === 'wait') want = q.tv;
        q.run = 0;
        if (q.zz) {
          z = q.zz; z.cross++; if (q.st === 'cross') { b = q.way[q.j + q.dir]; tx = b.x - q.x; ty = b.y - q.y; l = hyp(tx, ty); var gp = gap(z, me, v.L - v.ro, v.ro); if (gp != null && gp > -v.L && sp > 1.2 && gp < sp * 2.4) {                       /* the learner comes anyway: stand still before his way, or hurry out of it */
            var la = -(q.x - me.x) * sa + (q.y - me.y) * ca, vy = (-tx * sa + ty * ca) / (l || 1), into = la * vy < 0; if (Math.abs(la) > v.W / 2 + 0.7) { if (into) { want = 0; m.zf = 1; q.see = { x: me.x + ca, y: me.y + sa }; } } else { m.zf = 1; want = 2.9; q.run = 1; if (!q.det) q.th = Math.atan2(ty, tx); } } }
        }
        /* the body turns first, then the feet carry it; nobody glides sideways and nobody walks on the spot */
        if (q.see && want < 0.05) face = Math.atan2(q.see.y - q.y, q.see.x - q.x); if (want > 0.02 && !slip) face = q.th; if (q.st === 'rest' && !q.see) face = null;
        var df = face == null ? 0 : norm(face - q.h), wt = Math.max(-3.2, Math.min(3.2, df * 4.5)); q.w += Math.max(-22 * dt, Math.min(22 * dt, wt - q.w)); if (Math.abs(df) < 0.02 && Math.abs(q.w) < 0.3) q.w = 0; q.h = norm(q.h + q.w * dt); if (!slip) want *= Math.max(0, Math.min(1, (Math.cos(df) - 0.35) / 0.5));
        q.v += Math.max(-7 * dt, Math.min((q.run || slip ? 6 : 2.6) * dt, want - q.v)); if (q.v < 0.02 && !want) q.v = 0; var mv = q.v * dt, hx = slip ? q.bx / (hyp(q.bx, q.by) || 1) : Math.cos(q.h), hy = slip ? q.by / (hyp(q.bx, q.by) || 1) : Math.sin(q.h);
        if (mv > 0) { if (step_(q, q.x + hx * mv, q.y + hy * mv)) { q.x += hx * mv; q.y += hy * mv; q.spin += mv; q.rub = 0; } else if (!slip && step_(q, q.x + hx * mv * 0.3 - hy * mv * 0.5, q.y + hy * mv * 0.3 + hx * mv * 0.5)) { q.x += hx * mv * 0.3 - hy * mv * 0.5; q.y += hy * mv * 0.3 + hx * mv * 0.5; q.spin += mv * 0.58; q.v *= 0.8; } else { q.v = 0; q.rub += dt; if (q.rub > 0.5 && !slip) free_(q); } }
        /* there: the next point of the way */
        if (q.st === 'walk' || q.st === 'cross') {
          g = q.det ? q.det[0] : q.zz && q.far || q.way[q.j + q.dir]; if (g) { l = hyp(g.x - q.x, g.y - q.y); var in_ = q.zz ? deep(q.x, q.y, env(q)) : -9;
            if (q.det) { if (l < 0.3) { q.det.shift(); if (!q.det.length) { q.det = null; there(q); } } }
            else if (q.zz ? in_ < -0.45 && l < 1.4 || l < 0.3 : l < 0.45) there(q);
            else if (!q.zz && q.way[q.j]) { a = q.way[q.j]; tx = g.x - a.x; ty = g.y - a.y; if (l < 1.3 && (q.x - g.x) * tx + (q.y - g.y) * ty > 0 && !(q.dir > 0 ? q.way[q.j + 2 * q.dir] || {} : g).z) there(q); } }
        }
        var low = q.zz || q.det || q.st === 'back' ? deep(q.x, q.y, env(q)) > -0.1 ? 0.03 : 0.13 : 0.13; q.lift += Math.max(-0.9 * dt, Math.min(0.9 * dt, low - q.lift));
        var turn = Math.abs(q.w) > 0.7 && q.v < 0.2; q.hum.v = turn ? Math.max(q.v, 0.25) : q.v; q.hum.spin = q.spin + (q.ts = (q.ts || 0) + (turn ? Math.abs(q.w) * dt * 0.13 : 0));             /* small steps while turning where one stands */
        q.hum.wait = q.v < 0.1 && (q.st === 'wait' || q.see) ? 1 : 0; q.hum.gaze = q.see && q.v < 0.4 ? norm(Math.atan2(q.see.y - q.y, q.see.x - q.x) - q.h) : null; q.hum.run = q.run && q.v > 1.6 ? 1 : 0;
        /* the vehicle of the learner touches nobody: it is stopped, the person steps back */
        d = hyp(q.x - me.x, q.y - me.y); if (d < v.L + 1) { var ex = q.x - s.x, ey = q.y - s.y, al = ex * ca + ey * sa, lt = -ex * sa + ey * ca, over = Math.min(al + v.ro, v.L - v.ro - al, v.W / 2 - Math.abs(lt)) + 0.35; if (sp <= 0.05) over -= 0.15; if (over > 0) { if (sp > 0.6) { r.last['note.ped_close'] = null; r.note('note.ped_close'); m.foot.bad++; } if (sp > 0.05) s.v = 0; var sg = lt < 0 ? -1 : 1, fwd = Math.abs(lt) < v.W / 2 ? al > v.L - v.ro - 0.35 ? 1 : al < 0.35 - v.ro ? -1 : 0 : 0;   /* before the nose or behind the boot: away from it, not through the corner */
          [[ca * 2 * fwd - sa * sg, sa * 2 * fwd + ca * sg], [-sa * sg, ca * sg], [ca - sa * sg, sa + ca * sg], [sa * sg, -ca * sg], [ca, sa], [-ca, -sa]].some(function (e) { var n = hyp(e[0], e[1]); q.bx = e[0]; q.by = e[1]; return step_(q, q.x + e[0] / n * 0.3, q.y + e[1] / n * 0.3); }); q.st = 'back'; q.det = null; q.t = sp > 0.05 ? 0.8 : 0.3; var k = Math.min(0.05, over); if (step_(q, q.x + q.bx * k, q.y + q.by * k)) { q.x += q.bx * k; q.y += q.by * k; } } }
      }
      brakes(dt); learner(r, v, sp);
    };
    function there(q) { q.j += q.dir; if (q.st === 'cross') { q.st = 'walk'; q.zz = null; q.far = null; q.run = 0; } }
    /* where to come out on the other side: straight on from where one stands, not all at one point */
    function far(q, z, b) { var u = (q.x - z.x) * z.c + (q.y - z.y) * z.n, w = (b.x - z.x) * z.c + (b.y - z.y) * z.n, d = Math.max(-1.25, Math.min(1.25, u)) - w, p = { x: b.x + z.c * d, y: b.y + z.n * d }; q.far = wall(p.x, p.y, env({ x: p.x, y: p.y })) > 0.4 ? p : { x: b.x, y: b.y }; }
    /* what the learner does at a crossing: nothing is marked, it is only said */
    function learner(r, v, sp) {
      var m = r.m, best = null, bg = 1e9; Z.forEach(function (z) { if (Math.abs(z.x - r.s.x) > 60 || Math.abs(z.y - r.s.y) > 60 || Math.cos(r.s.h - z.h) < 0 && z.e.ow) return; var g = gap(z, r.s, v.L - v.ro, v.ro); if (g != null && g > -1.4 && g < bg) { bg = g; best = z; } });
      if (best && bg > 0 && bg < 34 && r.s.v > -0.1) { if (m.zb !== best) { m.zb = best; m.zw = 0; m.zs = 0; m.zf = 0; } if (best.want || best.cross) { if (!m.zs) { m.zs = 1; r.note('note.zeb_see'); } if (sp < 0.3 && bg < 15) { m.zw = 1; m.zf = 0; } } else if (m.zf && bg > sp * 1.2) { m.zf = 0; } }                       /* everybody was over while he could still stop with ease: he did give way */
      else if (m.zb) { var z = m.zb; if (best === z && bg <= 0 && r.s.v > 0.6) { if (m.zf || z.cross && list.some(function (q) { return q.zz === z && ahead(q, r.s, v); })) { m.foot.bad++; r.last['note.zeb_bad'] = null; r.note('note.zeb_bad'); } else if (m.zw) { m.foot.ok++; r.note('note.zeb_ok'); } } if (best !== z || bg <= 0) m.zb = null; }
    }
    function ahead(q, s, v) { var c = Math.cos(s.h), n = Math.sin(s.h), al = (q.x - s.x) * c + (q.y - s.y) * n, la = -(q.x - s.x) * n + (q.y - s.y) * c; return al > v.L - v.ro - 1 && Math.abs(la) < v.W / 2 + 1.6; }
    return T;
  }
  return { make: make, zebras: zebras, LEVELS: LEVELS, look: look, LOOKS: LOOKS };
});
