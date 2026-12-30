/* road.js: the road part of the practical examination, as a training drive. The booklet lists 40 mistakes for the road and says
   nothing about the way to take: the streets, houses, signs' places and the traffic here are invented, in the style of Kigali,
   and are not a real route. Vehicles keep to the right. The learner drives the same vehicle, with the same pedals, as on the ground.
   Everything here is counted in metres, x and y on the map (y to the right of x), directions 0 +x, 1 +y, 2 -x, 3 -y.
   Runs without a browser too; the drawing is in ground3d.js. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./vehicle.js'));
  else root.Road = make(root.Vehicle);
})(typeof self !== 'undefined' ? self : this, function (V) {
  'use strict';
  var PI = Math.PI, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], RPM = 60 / (2 * PI), hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function rng(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }

  /* ---------- the routes ----------
     A leg: d direction, n length, lim km/h, bend how far it swings aside (m), then the junction at its end: turn 'R' 'L' 'S', ctl who decides
     ('stop' and 'give' signs, 'light', 'officer', 'main' the learner is on the main road), arms roads that are there besides the two of the route.
     On the leg, at metres from its beginning: zebra, hump, parked, cross (someone runs onto the road), foot (people on the pavement). */
  var ROUTES = {
    town: { t: ['Umujyi: umuhanda mugufi', 'Town: a short route', 'Ville : un trajet court'], d: ['Icyapa cya STOP, amatara, umupolisi, abanyamaguru n’imodoka ziparitse', 'STOP sign, traffic lights, an officer, pedestrians and parked cars', 'STOP, feux, un policier, des piétons et des voitures garées'], hill: 1.6, look: 'town', w: 3.6, seed: 11,
      legs: [{ d: 0, n: 170, lim: 40, zebra: 112, lead: 'coaster', turn: 'R', ctl: 'stop', arms: [3] }, { d: 1, n: 150, lim: 40, hump: 66, turn: 'S', ctl: 'light', arms: [0, 2] }, { d: 1, n: 170, lim: 40, parked: 78, turn: 'L', ctl: 'main', arms: [1] }, { d: 0, n: 170, lim: 30, cross: 92, turn: 'R', ctl: 'officer', arms: [0, 3] }, { d: 1, n: 130, lim: 40, park: 92 }] },
    home: { t: ['Aho abantu batuye', 'Residential streets', 'Quartier résidentiel'], d: ['Imihanda mito, dodani, moto n’abantu hafi y’umuhanda', 'Narrow streets, speed humps, motorcycles and people near the road', 'Rues étroites, ralentisseurs, motos et piétons près de la route'], hill: 2.6, look: 'home', w: 3.1, seed: 29,
      legs: [{ d: 0, n: 140, lim: 30, hump: 80, turn: 'R', ctl: 'give', arms: [0] }, { d: 1, n: 150, lim: 30, bend: 7, parked: 76, turn: 'L', ctl: 'stop', arms: [2] }, { d: 0, n: 160, lim: 30, zebra: 96, lead: 'moto', turn: 'R', ctl: 'main', arms: [0] }, { d: 1, n: 150, lim: 30, cross: 84, turn: 'R', ctl: 'give', arms: [0] }, { d: 2, n: 120, lim: 30, park: 84 }] },
    rural: { t: ['Umuhanda wo mu cyaro', 'Country road', 'Route de campagne'], d: ['Umuvuduko munini, imisozi, ikamyo igenda buhoro', 'Higher speed, hills and bends, a slow lorry', 'Vitesse plus élevée, collines, virages, un camion lent'], hill: 4.6, look: 'rural', w: 3.5, seed: 53,
      legs: [{ d: 0, n: 330, lim: 60, bend: 16, lead: 'truck', turn: 'L', ctl: 'give', arms: [1] }, { d: 3, n: 300, lim: 60, bend: -14, hump: 150, turn: 'R', ctl: 'main', arms: [3] }, { d: 0, n: 280, lim: 60, bend: 12, cross: 180, turn: 'S', ctl: 'main', arms: [1] }, { d: 0, n: 170, lim: 40, zebra: 60, park: 128 }] }
  };
  /* which of the 40 mistakes of the booklet the simulator can see for itself; the others need a real examiner */
  var JUDGED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 26, 27, 28, 30, 32, 33, 34, 35, 38, 40].map(function (n) { return 'r' + n; });

  /* a line through corners, each rounded with its own radius; points every half metre at most */
  function round(p) {
    var o = [p[0].slice(0, 2)], i, j;
    for (i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1], R = b[2]; if (!R) { o.push(b.slice(0, 2)); continue; }
      var l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]), u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], w = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], t = norm(Math.atan2(w[1], w[0]) - Math.atan2(u[1], u[0])), k = R * Math.tan(Math.abs(t) / 2), g = t > 0 ? 1 : -1;
      var s = [b[0] - u[0] * k, b[1] - u[1] * k], m = [s[0] - u[1] * R * g, s[1] + u[0] * R * g], a0 = Math.atan2(s[1] - m[1], s[0] - m[0]), n = Math.max(8, Math.ceil(Math.abs(t) * R / 0.5)); for (j = 0; j <= n; j++) o.push([m[0] + R * Math.cos(a0 + t * j / n), m[1] + R * Math.sin(a0 + t * j / n)]);
    }
    o.push(p[p.length - 1].slice(0, 2)); var q = [o[0]]; for (i = 1; i < o.length; i++) { var e = o[i - 1], f = o[i], n2 = Math.max(1, Math.ceil(hyp(f[0] - e[0], f[1] - e[1]) / 0.5)); for (j = 1; j <= n2; j++) q.push([e[0] + (f[0] - e[0]) * j / n2, e[1] + (f[1] - e[1]) * j / n2]); } return q;
  }
  /* a way with its length counted along it */
  function Way(p) { var s = [0]; for (var i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p: p, s: s, L: s[s.length - 1] }; }
  function on(w, s) { var a = 0, b = w.s.length - 1; if (s <= 0) return [w.p[0][0], w.p[0][1], dir(w, 0)]; if (s >= w.L) return [w.p[b][0], w.p[b][1], dir(w, b - 1)]; while (b - a > 1) { var m = (a + b) >> 1; if (w.s[m] <= s) a = m; else b = m; } var k = (s - w.s[a]) / (w.s[b] - w.s[a] || 1); return [w.p[a][0] + (w.p[b][0] - w.p[a][0]) * k, w.p[a][1] + (w.p[b][1] - w.p[a][1]) * k, dir(w, a)]; }
  function dir(w, i) { i = clamp(i, 0, w.p.length - 2); return Math.atan2(w.p[i + 1][1] - w.p[i][1], w.p[i + 1][0] - w.p[i][0]); }
  /* nearest point: [metres along, metres to the right of it]. from: only near this length */
  function find(w, x, y, from, span) { var b = 1e9, at = 0, off = 0; for (var i = 1; i < w.p.length; i++) { if (from != null && Math.abs(w.s[i] - from) > (span || 30)) continue; var p = w.p[i - 1], q = w.p[i], dx = q[0] - p[0], dy = q[1] - p[1], l = w.s[i] - w.s[i - 1] || 1e-6, t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (l * l), 0, 1), ex = x - p[0] - dx * t, ey = y - p[1] - dy * t, d = ex * ex + ey * ey; if (d < b) { b = d; at = w.s[i - 1] + l * t; off = (dx * ey - dy * ex) / l; } } return [at, off, Math.sqrt(b)]; }

  /* ---------- the map of one route ---------- */
  function map(id) {
    var Q = ROUTES[id], hw = Q.w, M = { id: id, q: Q, hw: hw, legs: [], nodes: [], roads: [], kerbs: [], lines: [], stops: [], zebras: [], humps: [], signs: [], lights: [], houses: [], trees: [], solid: [], parked: [], walk: [] }, x = 0, y = 0, rnd = rng(Q.seed), STUB = 85, RC = 8, i, j;
    var A = Q.hill, H = M.H = function (px, py) { return A * (Math.sin(px / 61) * Math.cos(py / 73) + 0.45 * Math.sin((px + py) / 47 + 1)); };
    M.grade = function (px, py) { return [(H(px + 0.5, py) - H(px - 0.5, py)), (H(px, py + 0.5) - H(px, py - 0.5))]; };
    function swing(l, s) { if (!l.bend) return 0; var t = clamp((s - 25) / (l.n - 50), 0, 1), k = Math.sin(PI * t); return l.bend * k * k; }
    /* a point of a leg: s along it, o to the right of its middle */
    function at(l, s, o) { var w = swing(l, s) + (o || 0), d = l.d, r = (d + 1) % 4; return [l.a[0] + DX[d] * s + DX[r] * w, l.a[1] + DY[d] * s + DY[r] * w]; }
    M.at = at;
    Q.legs.forEach(function (q, k) { var l = { d: q.d, n: q.n, bend: q.bend || 0, lim: q.lim, q: q, a: [x, y], i: k }; x += DX[q.d] * q.n; y += DY[q.d] * q.n; l.b = [x, y]; M.legs.push(l); });
    M.legs.forEach(function (l, k) { var nx = M.legs[k + 1], arms = [(l.d + 2) % 4]; if (!nx) return; if (arms.indexOf(nx.d) < 0) arms.push(nx.d); (l.q.arms || []).forEach(function (d) { if (arms.indexOf(d) < 0) arms.push(d); }); var N = { p: l.b, arms: arms, ctl: l.q.ctl, i: k, stub: {} }; arms.forEach(function (d) { if (d === (l.d + 2) % 4 || d === nx.d) return; var e = { d: d, n: STUB, bend: 0, lim: 40, q: {}, a: N.p, stub: 1 }; e.b = at(e, STUB); N.stub[d] = e; }); M.nodes.push(N); });
    /* every road once: its middle line, where it is cut by the junctions, its two edges */
    function road(l, c1, c2) { var p = [], n = Math.ceil((l.n) / 4); for (j = 0; j <= n; j++) p.push(at(l, l.n * j / n)); var R = { l: l, p: p, c1: c1, c2: c2, lim: l.lim, stub: !!l.stub }; [-1, 1].forEach(function (sd) { var e = [], m = Math.ceil((l.n - c1 - c2) / 4); for (j = 0; j <= m; j++) e.push(at(l, c1 + (l.n - c1 - c2) * j / m, sd * hw)); R[sd < 0 ? 'lft' : 'rgt'] = e; M.kerbs.push(e); }); M.roads.push(R); return R; }
    M.legs.forEach(function (l, k) { road(l, k ? hw + RC : -14, M.legs[k + 1] ? hw + RC : -30); }); M.nodes.forEach(function (N) { Object.keys(N.stub).forEach(function (d) { road(N.stub[d], hw + RC, 0); }); });
    /* corners of the junctions */
    M.nodes.forEach(function (N) {
      for (var d = 0; d < 4; d++) { var e = (d + 1) % 4, a = N.arms.indexOf(d) >= 0, b = N.arms.indexOf(e) >= 0, P = function (f, g) { return [N.p[0] + DX[d] * f + DX[e] * g, N.p[1] + DY[d] * f + DY[e] * g]; }; if (a && b) { var o = []; for (j = 0; j <= 10; j++) { var t = PI / 2 * j / 10; o.push(P(hw + RC - RC * Math.sin(t), hw + RC - RC * Math.cos(t))); } M.kerbs.push(o); (N.corner = N.corner || []).push(o); } }
      for (d = 0; d < 4; d++) if (N.arms.indexOf(d) < 0) { e = (d + 1) % 4; M.kerbs.push([[N.p[0] + DX[d] * hw - DX[e] * (hw + RC), N.p[1] + DY[d] * hw - DY[e] * (hw + RC)], [N.p[0] + DX[d] * hw + DX[e] * (hw + RC), N.p[1] + DY[d] * hw + DY[e] * (hw + RC)]]); }
    });
    /* the lane line of a drive over these legs: the middle of the right half of the road, corners rounded */
    M.lane = function (ls, o) { o = o == null ? hw / 2 : o; var p = []; ls.forEach(function (l, k) { var pr = ls[k - 1], nx = ls[k + 1], s0 = l.from || 0, s1 = l.to == null ? l.n : l.to, L = l.l || l; if (!pr) p.push(at(L, s0, o)); if (L.bend) for (var s = 25; s <= L.n - 25; s += 2.5) if (s > s0 && s < s1) p.push(at(L, s, o)); if (!nx) { p.push(at(L, s1, o)); return; } var N = nx.l || nx, t = (N.d - L.d + 4) % 4; if (!t) return; var r1 = (L.d + 1) % 4, r2 = (N.d + 1) % 4, c = L.b; p.push([c[0] + DX[r1] * o + DX[r2] * o, c[1] + DY[r1] * o + DY[r2] * o, t === 1 ? RC + hw - o : RC + hw + o]); }); return Way(round(p)); };
    function rev(l) { return { d: (l.d + 2) % 4, n: l.n, bend: -l.bend, lim: l.lim, q: {}, a: l.b, b: l.a }; } M.rev = rev;
    var last = M.legs[M.legs.length - 1]; M.way = M.lane(M.legs.map(function (l) { return l === last ? { l: l, to: l.n + 20, d: l.d, n: l.n, bend: l.bend } : l; }));
    /* what the learner meets, in metres along the way */
    var marks = M.marks = []; function s_(p) { return find(M.way, p[0], p[1])[0]; }
    M.legs.forEach(function (l, k) {
      var q = l.q, N = M.nodes[k], s0 = k ? s_(at(l, hw + RC, hw / 2)) : 0; marks.push({ k: 'leg', s: s0, lim: l.lim, l: l });
      if (N) { var cut = hw + RC, line = cut + 1.2, nx = M.legs[k + 1], big = q.ctl !== 'main'; marks.push({ k: 'turn', t: q.turn, ctl: q.ctl, N: N, line: s_(at(l, l.n - line, hw / 2)), s: s_(at(l, l.n - cut, hw / 2)), e: s_(at(nx, cut, hw / 2)), i: k }); if (big) M.stops.push({ p: at(l, l.n - line, hw / 2), d: l.d, w: hw - 0.35, k: q.ctl });
        if (q.ctl === 'stop' || q.ctl === 'give') M.signs.push({ k: q.ctl, p: at(l, l.n - line - 0.5, hw + 0.8), d: l.d }); if (q.ctl === 'light') { var L4 = [[l, l.n - cut], [rev(nx), nx.n - cut]]; L4.forEach(function (e) { M.lights.push({ p: at(e[0], e[1] - 1.2, hw + 0.8), d: e[0].d }); }); if (q.turn === 'S') M.lights.push({ p: at(nx, cut + 1, hw + 0.8), d: l.d }); Object.keys(N.stub).forEach(function (d) { var z = rev(N.stub[d]); M.lights.push({ p: at(z, z.n - cut - 1.2, hw + 0.8), d: z.d, side: 1 }); M.stops.push({ p: at(z, z.n - line, hw / 2), d: z.d, w: hw - 0.35, k: 'light' }); }); }
        if (q.ctl === 'main') Object.keys(N.stub).forEach(function (d) { if (+d === l.d || nx.d === l.d) { if (nx.d === l.d) { var z = rev(N.stub[d]); M.signs.push({ k: 'give', p: at(z, z.n - line - 0.5, hw + 0.8), d: z.d }); M.stops.push({ p: at(z, z.n - line, hw / 2), d: z.d, w: hw - 0.35, k: 'give' }); } } }); }
      if (!k || M.legs[k - 1].lim !== l.lim) M.signs.push({ k: 'lim', n: l.lim, p: at(l, k ? hw + RC + 9 : 12, hw + 0.8), d: l.d });
      if (q.zebra) { M.zebras.push({ p: at(l, q.zebra), d: l.d, w: 3 }); M.signs.push({ k: 'zebra', p: at(l, q.zebra - 2.6, hw + 0.8), d: l.d }); marks.push({ k: 'zebra', s: s_(at(l, q.zebra, hw / 2)), l: l, x: q.zebra }); }
      if (q.hump) { M.humps.push({ p: at(l, q.hump), d: l.d }); M.signs.push({ k: 'hump', p: at(l, q.hump - 28, hw + 0.8), d: l.d }); marks.push({ k: 'hump', s: s_(at(l, q.hump, hw / 2)) }); }
      if (q.parked) { [0, 6.4].forEach(function (z, n) { var p = at(l, q.parked + z, hw - 0.95), t = Math.atan2(at(l, q.parked + z + 1)[1] - at(l, q.parked + z)[1], at(l, q.parked + z + 1)[0] - at(l, q.parked + z)[0]); M.parked.push({ k: 'car', x: p[0], y: p[1], h: t, c: n ? 'red' : 'grey' }); }); marks.push({ k: 'parked', s: s_(at(l, q.parked, hw / 2)), l: l, x: q.parked }); }
      if (q.cross) marks.push({ k: 'cross', s: s_(at(l, q.cross, hw / 2)), l: l, x: q.cross });
      if (q.park) { marks.push({ k: 'park', s: s_(at(l, q.park, hw / 2)), l: l, x: q.park }); M.signs.push({ k: 'park', p: at(l, q.park + 6, hw + 0.8), d: l.d }); M.bay = [at(l, q.park - 12, hw - 2.7), at(l, q.park + 12, hw - 2.7), at(l, q.park + 12, hw), at(l, q.park - 12, hw)]; }
    });
    marks.sort(function (a, b) { return a.s - b.s; });
    /* round a parked car: a little to the left, then back to the lane */
    M.legs.forEach(function (l) { var q = l.q; if (!q.parked) return; M.way.p.forEach(function (p) { var dx = p[0] - l.a[0], dy = p[1] - l.a[1], s = dx * DX[l.d] + dy * DY[l.d], r = dx * DX[(l.d + 1) % 4] + dy * DY[(l.d + 1) % 4]; if (Math.abs(r) > 20 || s < q.parked - 26 || s > q.parked + 30) return; var a = clamp((s - q.parked + 24) / 15, 0, 1), b = clamp((q.parked + 28 - s) / 15, 0, 1), k = Math.min(a, b); k = k * k * (3 - 2 * k); var e = (l.d + 3) % 4; p[0] += DX[e] * k * 1.9; p[1] += DY[e] * k * 1.9; }); }); M.way = Way(M.way.p);
    /* houses and trees beside the roads, never on them */
    function free(px, py, r) { return M.roads.every(function (R) { for (var n = 0; n < R.p.length; n++) if (hyp(R.p[n][0] - px, R.p[n][1] - py) < hw + r) return false; return true; }) && M.houses.every(function (h) { return hyp(h.x - px, h.y - py) > r + Math.max(h.w, h.d) / 2; }); }
    var gap = { town: [11, 15], home: [15, 21], rural: [46, 80] }[Q.look], back = { town: 7.6, home: 9.5, rural: 13 }[Q.look];
    M.roads.forEach(function (R) { [-1, 1].forEach(function (sd) { for (var s = R.c1 + 9 + rnd() * 5; s < R.l.n - Math.max(R.c2, 0) - 6;) { var w = Q.look === 'town' ? 8 + rnd() * 5 : 7 + rnd() * 4, dp = 6 + rnd() * 4, o = hw + back + rnd() * 2 - 1, p = at(R.l, s + w / 2, sd * (o + dp / 2 - 3)); if (free(p[0], p[1], Math.max(w, dp) / 2 + 2.4)) M.houses.push({ x: p[0], y: p[1], w: w, d: dp, a: (R.l.d + (sd > 0 ? 3 : 1)) % 4, h: Q.look === 'town' ? (rnd() < 0.45 ? 6.6 : 3.6) + (rnd() < 0.15 ? 3 : 0) : 3.1 + rnd() * 0.5, c: Math.floor(rnd() * 6), shop: Q.look === 'town' && rnd() < 0.6 }); s += gap[0] + w / 2 + rnd() * (gap[1] - gap[0]); } }); });
    M.roads.forEach(function (R) { [-1, 1].forEach(function (sd) { for (var s = R.c1 + 4 + rnd() * 9; s < R.l.n - Math.max(0, R.c2) - 3; s += (Q.look === 'rural' ? 12 : 17) + rnd() * 12) { var p = at(R.l, s, sd * (hw + 3.4 + rnd() * (Q.look === 'rural' ? 16 : 1.6))); if (free(p[0], p[1], 2.5)) M.trees.push([p[0], p[1], rnd() < 0.35 ? 1 : rnd() < 0.5 ? 0 : 2, 0.55 + rnd() * 0.5, rnd()]); } }); });
    M.houses.forEach(function (h) { var a = h.a % 2 ? [h.w / 2, h.d / 2] : [h.d / 2, h.w / 2]; M.solid.push([[h.x - a[0], h.y - a[1]], [h.x + a[0], h.y - a[1]], [h.x + a[0], h.y + a[1]], [h.x - a[0], h.y + a[1]], [h.x - a[0], h.y - a[1]]]); });
    var bx = [1e9, 1e9, -1e9, -1e9]; M.roads.forEach(function (R) { R.p.forEach(function (p) { bx = [Math.min(bx[0], p[0]), Math.min(bx[1], p[1]), Math.max(bx[2], p[0]), Math.max(bx[3], p[1])]; }); }); M.box = [bx[0] - 45, bx[1] - 45, bx[2] + 45, bx[3] + 45];
    return M;
  }

  /* ---------- the others on the road ---------- */
  var SIZE = { car: [-1, 3.75, 0.9, 2.8], coaster: [-1.8, 5.2, 1.05, 3.95], bus: [-2.6, 7, 1.25, 5.1], truck: [-2.2, 6.3, 1.25, 4.9], moto: [-0.4, 1.7, 0.4, 1.35] };
  function box(n) { var z = SIZE[n.k], c = Math.cos(n.h), s = Math.sin(n.h); return [[z[0], -z[2]], [z[1], -z[2]], [z[1], z[2]], [z[0], z[2]]].map(function (q) { return [n.x + q[0] * c - q[1] * s, n.y + q[0] * s + q[1] * c]; }); }
  function cross(a, b, c, d) { function o(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); } return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
  function meet(A, B) { for (var i = 0; i < A.length; i++) for (var j = 0; j < B.length; j++) if (cross(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true; return false; }
  function inside(p, P) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }

  /* traffic of a run: everything waits until the learner comes near, so that each drive meets the same things */
  function traffic(M) {
    var L = M.legs, T = [], hw = M.hw, add = function (o) { o.v = o.v || 0; o.s = o.s || 0; o.spin = 0; o.go = !o.when; o.x = 1e5; o.y = 0; o.h = 0; T.push(o); return o; }, mk = function (k, i) { return M.marks.find(function (m) { return m.k === k && (i == null || m.i === i || m.l === L[i]); }); };
    function walk(l, x, when, side, v, c) { var a = M.at(l, x, side * (hw + 1.3)), b = M.at(l, x, -side * (hw + 1.6)); return add({ k: 'ped', w: Way([a, b]), max: v || 1.25, when: when, c: c || 0, cross: 1 }); }
    L.forEach(function (l, i) {
      var q = l.q, N = M.nodes[i], nx = L[i + 1], t = N && mk('turn', i), R = M.rev;
      if (q.zebra) { var z = mk('zebra', i); z.ped = [walk(l, q.zebra - 0.6, function (r) { return r.m.s > z.s - (q.lead ? 62 : 34); }, 1, 1.2, 1), walk(l, q.zebra + 0.7, function (r) { return r.m.s > z.s - (q.lead ? 58 : 31); }, 1, 1.05, 2)]; }
      if (q.lead) { var z0 = mk('zebra', i), out = N.stub[Object.keys(N.stub)[0]], w = M.lane([l, out]), p0 = find(w, M.at(l, 26, hw / 2)[0], M.at(l, 26, hw / 2)[1])[0]; add({ k: q.lead, w: w, s: p0, max: Math.min(l.lim - 5, q.lead === 'truck' ? 38 : 27) / 3.6, when: function (r) { return r.m.s > 3; }, c: 'white', left: ((out.d - l.d + 4) % 4) === 3 ? t.s - 30 : 0, right: ((out.d - l.d + 4) % 4) === 1 ? t.s - 30 : 0, line: N.ctl === 'main' ? 0 : find(w, M.at(l, l.n - hw - 9.2, hw / 2)[0], M.at(l, l.n - hw - 9.2, hw / 2)[1])[0], zeb: z0 && find(w, M.at(l, q.zebra - 3.4, hw / 2)[0], M.at(l, q.zebra - 3.4, hw / 2)[1])[0], ped: z0 && z0.ped }); }
      if (!N) return; var arr = t.line;
      Object.keys(N.stub).forEach(function (d) {
        d = +d; var S = N.stub[d], In = R(S), other = N.arms.filter(function (e) { return e !== d; });
        if (q.ctl === 'stop' || q.ctl === 'give') { /* on the road we join: two that go by, from the side that cuts our way */
          var to = other.indexOf((d + 2) % 4) >= 0 ? (d + 2) % 4 : other[0], tl = to === nx.d ? { l: nx, d: nx.d, n: nx.n, bend: nx.bend, to: nx.n * 0.92 } : N.stub[to] || R(l), wy = M.lane([In, tl]), j = find(wy, N.p[0], N.p[1])[0];
          [['car', 40, 'blue'], ['moto', 58, 'red']].forEach(function (e) { add({ k: e[0], w: wy, s: j - e[1], max: 30 / 3.6, when: function (r) { return r.m.s > arr - 19; }, c: e[2], prio: 'r33', by: j, fade: 1 }); });
        }
        if (q.ctl === 'light' || q.ctl === 'officer') { to = (d + 2) % 4; var tl2 = N.stub[to] || (to === nx.d ? { l: nx, d: nx.d, n: nx.n, bend: nx.bend, to: nx.n * 0.85 } : R(l)), wz = M.lane([In, tl2]), jz = find(wz, N.p[0], N.p[1])[0], c0 = d % 2 === (l.d % 2); if (c0) return; [['car', 50, 'white'], ['moto', 61, 'blue'], ['car', 72, 'red']].forEach(function (e) { add({ k: e[0], w: wz, s: jz - e[1], max: 32 / 3.6, when: function (r) { return r.m.s > arr - 45; }, c: e[2], fade: 1, prio: 'r33', by: jz }); }); }
        if (q.ctl === 'main' && q.turn === 'L' && d === l.d) { var wo = M.lane([In, R(l)]), jo = find(wo, N.p[0], N.p[1])[0]; [['car', 46, 'green'], ['coaster', 60, 'white']].forEach(function (e) { add({ k: e[0], w: wo, s: jo - e[1], max: 32 / 3.6, when: function (r) { return r.m.s > arr - 24; }, c: e[2], prio: 'r25', by: jo, fade: 1 }); }); }
      });
      /* someone from the front while a parked car narrows the road */
      if (q.parked) { var wp = M.lane([{ l: R(l), d: (l.d + 2) % 4, n: l.n, bend: -l.bend, from: 14 }], hw / 2 + 0.5), pk = mk('parked', i), jp = find(wp, M.at(l, q.parked, -hw / 2)[0], M.at(l, q.parked, -hw / 2)[1])[0]; add({ k: 'car', w: wp, s: jp - 62, max: 30 / 3.6, when: function (r) { return r.m.s + r.m.nose > pk.s - 58; }, c: 'white', prio: 'r25', by: jp + 4, fade: 1 }); }
      else if (!q.cross) { var wf = M.lane([{ l: R(l), d: (l.d + 2) % 4, n: l.n, bend: -l.bend, from: 16 }]); add({ k: i % 2 ? 'moto' : 'car', w: wf, s: 0, max: (l.lim - 6) / 3.6, when: function (r) { return r.m.s > t.s - l.n * 0.72; }, c: 'grey', fade: 1 }); }
    });
    /* someone runs onto the road: far enough to stop when the speed is right */
    M.marks.forEach(function (m) { if (m.k !== 'cross') return; m.ped = walk(m.l, m.x, function (r) { return r.m.s + r.m.nose > m.s - Math.max(11, r.s.v * 1.1 + r.s.v * r.s.v / 9 + 3.5) && r.s.v > 2.5; }, 1, 2.6, 3); m.ped.run = 1; });
    /* people on the pavement */
    var rnd = rng(M.q.seed + 5); M.roads.forEach(function (R, n) { if (R.stub && M.q.look === 'rural') return; for (var k = 0; k < (R.stub ? 1 : 2); k++) { var sd = rnd() < 0.5 ? -1 : 1, a = R.c1 + 8 + rnd() * 20, b = R.l.n - Math.max(R.c2, 4) - 8, p = []; for (var s = Math.max(a, 4); s <= b; s += 5) p.push(M.at(R.l, s, sd * (hw + 1.25 + rnd() * 0.3))); if (k % 2) p.reverse(); if (p.length > 2) add({ k: 'ped', w: Way(p), s: rnd() * 30, max: 1.05 + rnd() * 0.35, c: Math.floor(rnd() * 4), stroll: 1 }); } });
    return T;
  }
  function drive(T, r, dt) {
    var s = r.s, me = V.body(s), v0 = V.VEH[s.type], mid = V.at(s, v0.wb / 2, 0), M = r.c.streets;
    T.forEach(function (n) {
      if (n.off) return; if (!n.go) { if (n.when(r)) { n.go = 1; n.v = n.k === 'ped' ? n.max : n.max * (n.line != null ? 0 : 1); } else { if (n.line == null) return; } }
      var p, vt = n.go ? n.max : 0;
      if (n.k === 'ped') { p = on(n.w, n.s); /* nobody walks into a vehicle that stands in the way; a runner stops at the last moment */
        if (n.cross) { var f = on(n.w, n.s + 1.4); if (inside(f, me) || !n.run && n.s < 1.2 && Math.abs(s.v) > 3 && hyp(p[0] - mid[0], p[1] - mid[1]) < 9) vt = 0; if (n.run && n.s > 2.7 && n.s < 3.6 && Math.abs(s.v) > 0.8 && hyp(p[0] - mid[0], p[1] - mid[1]) < 26) vt = 0; /* frozen with fright in the lane */ } n.v = vt; n.s += n.v * dt; if (n.s >= n.w.L) { if (n.stroll) n.s = 0; else n.off = 1; } p = on(n.w, n.s); n.x = p[0]; n.y = p[1]; n.h = p[2]; n.spin += n.v * dt; return; }
      var z = SIZE[n.k], acc = 1.8, held = false;
      /* corners, the line of a sign, a zebra with people on it */
      var a1 = on(n.w, n.s + 3 + z[3])[2], a2 = on(n.w, n.s + 9 + z[3])[2]; if (Math.abs(norm(a2 - on(n.w, n.s)[2])) > 0.12 || Math.abs(norm(a1 - n.h)) > 0.12) vt = Math.min(vt, n.k === 'moto' ? 5 : 4.4);
      if (n.zeb != null && n.ped && n.s + z[1] < n.zeb + 0.5 && n.ped.some(function (q) { return q.go && !q.off && q.s < q.w.L - 1.5; })) vt = Math.min(vt, Math.sqrt(2 * 1.6 * Math.max(0, n.zeb - n.s - z[1])));
      if (n.line && !n.ok && n.s + z[1] < n.line + 0.5) { var dl = n.line - n.s - z[1]; vt = Math.min(vt, Math.sqrt(2 * 1.6 * Math.max(0, dl - 0.3))); if (dl < 1 && n.v < 0.1) { n.t = (n.t || 0) + dt; if (n.t > 1) n.ok = 1; } }
      /* room to whoever is in front: the learner and the others */
      function room(x, y, back) { var q = find(n.w, x, y, n.s + 18, 24); if (q[2] > z[2] + 0.4 || q[0] < n.s + 0.5) return 99; return q[0] - back - n.s - z[1]; }
      var g = 99; me.forEach(function (q) { g = Math.min(g, room(q[0], q[1], 0)); }); var gm = g; T.forEach(function (o) { if (o === n || o.off || !o.go || o.k === 'ped' && !o.cross) return; if (hyp(o.x - n.x, o.y - n.y) > 34) return; var b = room(o.x, o.y, o.k === 'ped' ? 0.6 : -SIZE[o.k][0]); g = Math.min(g, b); });
      if (g < 30) { var lim = Math.sqrt(2 * 2.2 * Math.max(0, g - 2.6)); if (lim < vt) { vt = lim; if (gm <= g) { held = true; acc = 1.8; } } }
      var br = vt < n.v ? Math.min(6.5, Math.max(2.4, g < 14 ? n.v * n.v / (2 * Math.max(0.6, g - 1.6)) : 2.4)) : 0; n.brake = br > 0.1 && n.v > 0.2 || n.v < 0.1; if (n.v > vt) n.v = Math.max(vt, n.v - br * dt); else n.v = Math.min(vt, n.v + acc * dt);
      /* a vehicle with priority had to slow down for the learner */
      if (n.prio && held && n.s < n.by && Math.abs(s.v) > 0.15 && n.v < n.max * 0.6 && !n.told) { n.told = 1; r.fault(n.prio); }
      n.s += n.v * dt; n.spin += n.v * dt; if (n.s >= n.w.L - 0.1) { n.off = 1; n.x = 1e5; return; }
      p = on(n.w, n.s); var ft = on(n.w, n.s + z[3]); n.x = p[0]; n.y = p[1]; n.h = Math.atan2(ft[1] - p[1], ft[0] - p[0]); n.st = norm(on(n.w, n.s + z[3] + 0.5)[2] - n.h); n.blL = n.left && n.s > n.left; n.blR = n.right && n.s > n.right;
      if (hyp(n.x - mid[0], n.y - mid[1]) < 14) { if (meet(me, box(n))) { hit(r); } if (!n.near && Math.abs(s.v - 0) + n.v > 5 && hyp(n.x - mid[0], n.y - mid[1]) < 7) { n.near = 1; r.passed = n.k; } }
    });
    T.forEach(function (n) { if (n.k !== 'ped' || n.off || !n.go) return; if (inside([n.x, n.y], me)) hit(r); });
    M.parked.forEach(function (n) { if (hyp(n.x - mid[0], n.y - mid[1]) < 12 && meet(me, box(n))) hit(r); });
  }
  function hit(r) { if (r.done) return; r.s.ev.push('hit.wall'); r.s.jolt = 1; r.s.v = 0; r.fault('r38'); r.done = true; }

  /* ---------- the drive and its mistakes ---------- */
  var MAPS = {};
  function course(id, cat) {
    var k = id.slice(4), M = MAPS[k] || (MAPS[k] = map(k)), v = V.VEH[V.OF[cat]], l0 = M.legs[0], hw = M.hw, y0 = hw - v.W / 2 - 0.3, st = M.at(l0, 2, y0), way = M.way, end = M.marks[M.marks.length - 1];
    var c = { id: id, cat: cat, streets: M, start: { x: st[0], y: st[1], h: l0.d * PI / 2 }, grade: M.grade, view: M.box, lines: M.kerbs.map(function (p) { return { p: p }; }), bars: [], labels: [], arrows: [], path: [{ p: way.p, v: 8 }], kerbs: M.kerbs, solid: M.solid, zone: M.bay, end: end.s,
      as: { 'c.belt': 'r1', 'c.stall': 'r6', 'm.stall': 'r6', 'c.crash': 'r38', 't.look': 'r27', 't.seat': 'r2', 't.mirror': 'r3', 't.grind': 'r4' } };
    c.begin = function (r) { r.npcs = traffic(M); r.m = { s: 2, nose: v.wb + v.fo, off: 0, leg: M.marks[0], i: 0, at: {}, light: 'red', said: {}, away: 0, act: 'wait' }; };
    c.check = function (r, dt) { judge(r, dt, M, v); };
    return c;
  }
  function judge(r, dt, M, v) {
    var s = r.s, m = r.m, way = M.way, kmh = V.kmh(s), sp = Math.abs(s.v), still = sp < 0.06, c = V.at(s, v.wb / 2, 0), f = find(way, c[0], c[1], m.s, 40), was = m.s, nose = m.nose = v.wb / 2 + v.fo, K = M.marks, i;
    if (f[2] < 7) { m.s = f[0]; m.off = f[1]; m.away = 0; } else { m.away += sp * dt; if (m.away > 150 || hyp(c[0] - (M.box[0] + M.box[2]) / 2, c[1] - (M.box[1] + M.box[3]) / 2) > 2000) { r.fault('r40'); r.done = true; return; } }
    var fr = m.s + nose, back = m.s - v.wb / 2 - v.ro; drive(r.npcs, r, dt); if (r.done) return;
    if (m.go == null && (!r.o.exam || sp > 0.3)) m.go = r.t;
    var ahead = K.find(function (q) { return q.s > m.s + 1 && q.k !== 'leg'; }) || K[K.length - 1], turn = K.find(function (q) { return q.k === 'turn' && q.e > back; }), leg = K.filter(function (q) { return q.k === 'leg' && q.s <= m.s + 3; }).pop() || K[0]; m.leg = leg; m.turn = turn; m.next = ahead;
    function once(id, key) { key = id + (key || ''); if (!m.at[key]) { m.at[key] = 1; r.fault(id, 0); } }
    function say(id, key) { if (!m.said[key]) { m.said[key] = 1; r.voice(id); } }

    /* moving off */
    if (!m.off0 && sp > 0.35) { m.off0 = 1; m.x0 = m.s; if (s.hand) r.fault('r5'); if (!s.left) r.fault('r7'); }
    if (m.off0 && !m.off1 && m.s > m.x0 + 14) { m.off1 = 1; if (s.left && !(turn && turn.t === 'L' && turn.s - m.s < 60)) r.fault('r9'); }
    /* the engine */
    if (m.dead && !s.on) { if (r.t - m.dead > 10) once('r12', m.dead); m.st = m.dead; } else if (m.st && sp > 0.4) m.st = 0; else if (m.st && s.on && r.t - m.st > 10) { once('r11', m.st); m.st = 0; }
    if (!v.auto && s.on && s.gear !== 0) {
      m.lab = s.clutch < 0.2 && s.gas > 0.45 && V.rpm(s) < v.idle * 1.2 && s.gear !== 'R' && s.gear > v.move ? (m.lab || 0) + dt : 0; if (m.lab > 1.3) { m.lab = -4; r.fault('r13', 6); }
      m.foot = sp > 2.5 && s.clutch > 0.06 && !s.easy ? (m.foot || 0) + dt : 0; if (m.foot > 3.2) { m.foot = -4; r.fault(kmh > 30 ? 'r19' : 'r20', 8); }
      if (m.cl > 0.7 && s.clutch < 0.45 || m.rel) { m.rel = m.rel ? m.rel + dt : dt; if (s.clutch < 0.1 && m.rel < 0.35 && Math.abs(s.a) > 3.4 && s.brake < 0.05) { r.fault('r21', 5); m.rel = 0; } if (m.rel > 0.5) m.rel = 0; } m.cl = s.clutch;
    }
    /* speed */
    if (kmh > leg.lim + 1.5) { if (!m.fast) { m.fast = 1; r.fault('r18', 0); r.done = true; return; } } else m.fast = 0;
    var busy = K.some(function (q) { return q.k !== 'leg' && (q.k === 'turn' ? q.line - m.s < 45 && q.e + 25 > m.s : Math.abs(q.s - m.s) < 45); }) || m.s < 45, lead = 99, lv = 0, ldn = null;
    r.npcs.forEach(function (n) { if (n.k === 'ped' || n.off || !n.go) return; if (hyp(n.x - c[0], n.y - c[1]) > 45 || Math.abs(norm(n.h - s.h)) > 0.8) return; var q = find(way, n.x, n.y, m.s + 18, 28); if (q[2] < 1.6 && q[0] > m.s) { var g = q[0] + SIZE[n.k][0] - fr; if (g < lead) { lead = g; lv = n.v; ldn = n; } } });
    m.lead = lead; m.slow = !busy && lead > 40 && kmh < Math.min(18, leg.lim * 0.45) && s.on ? (m.slow || 0) + dt : 0; if (m.slow > 9) { m.slow = -10; r.fault('r14', 15); }
    /* room to the vehicle in front: one second on the move, a metre and a half standing */
    m.tight = sp > 2.5 && lead < Math.max(2.5, sp * 0.9) && lv <= sp + 1 ? (m.tight || 0) + dt : 0; if (m.tight > 1.4) { m.tight = -6; r.fault('r15', 12); } if (still && lead < 1.3 && lv < 0.1) r.fault('r35', 20);
    /* the lane: the left wheels over the middle of the road, or up on the pavement */
    var pk = K.some(function (q) { return q.k === 'parked' && fr > q.s - 30 && back < q.s + 36; }), inJ = turn && fr > turn.line && back < turn.e + 1; if (!inJ && f[2] < 7) { var rp = middle(M, leg.l, c), over = -(rp - v.W / 2); m.wide = !pk && over > 0.35 || rp + v.W / 2 > M.hw + 0.9 || pk && over > 2.4 ? (m.wide || 0) + dt * (sp > 0.5 ? 1 : 0) : 0; if (m.wide > 1.2) { m.wide = -5; r.fault('r26', 8); } }

    /* the junctions */
    for (i = 0; i < K.length; i++) {
      var q = K[i]; if (q.k !== 'turn') continue; var key = '#' + q.i, sig = q.t === 'L' ? 'left' : q.t === 'R' ? 'right' : null, wrong = sig === 'left' ? s.right : sig === 'right' ? s.left : s.left || s.right;
      if (fr > q.line - 75) say('rd.' + q.t, 'v' + q.i); if (fr < q.line - 80) break;
      if (fr > q.s - 10 && fr < q.s && !m.at['ten' + key]) { m.at['ten' + key] = 1; if (wrong) once('r30', key); else if (sig && !s[sig]) once('r8', key); }
      if (sig && s[sig] && fr > q.line - 60 && fr < q.e) m.at['sg' + key] = 1;
      /* who may go: a red light or the officer's hand holds everyone until the learner has stood for a while */
      var hold = q.ctl === 'light' || q.ctl === 'officer'; if (hold) { var G = m['g' + q.i] || (m['g' + q.i] = { red: 1, t: 0 }); if (G.red && fr > q.line - 45) { G.t += dt; if (still && fr > q.line - 9) G.w = (G.w || 0) + dt; if ((G.w > 4.5 || G.t > 40) && !r.npcs.some(function (n) { return n.go && !n.off && n.by && hyp(n.x - q.N.p[0], n.y - q.N.p[1]) < 26 && n.s < n.by + 12 && n.prio === 'r33'; })) { G.red = 0; if (q.ctl === 'officer') { m.act = 'proceed'; r.act = 'proceed'; } } } if (q.ctl === 'light') m.light = G.red ? 'red' : 'green'; if (q.ctl === 'officer' && G.red && fr > q.line - 45 && !G.said) { G.said = 1; m.act = 'stop'; r.act = 'stop'; } if (q.ctl === 'officer' && G.red && G.said) m.act = 'stop'; }
      if (q.ctl !== 'main' && !m.at['in' + key]) { if (still && fr > q.line - 4.5 && fr < q.line + 0.1) m.at['st' + key] = 1; if (still && fr >= q.line + 0.1 && fr < q.line + 1.6) { once('r34', key); m.at['st' + key] = 1; } }
      if (fr > q.line + (q.ctl === 'main' ? 0 : 1.7) && fr < q.e && !m.at['in' + key]) {
        m.at['in' + key] = 1; if (q.ctl === 'stop' && !m.at['st' + key]) once('r33', key); if (hold && m['g' + q.i].red) { r.fault('r33', 0); r.done = true; return; }
        if (sig && !m.at['sg' + key]) once('r28', key); if (kmh >= 30) once('r17', key);
      }
      if (sig && fr > q.s + 2 && back < q.e && kmh > 30) once('r16', key);
      if (sig && back > q.e + 18 && !m.at['x' + key]) { m.at['x' + key] = 1; var nx = K.find(function (z) { return z.k === 'turn' && z.i === q.i + 1; }); if (s[sig] && !(nx && nx.t === q.t && nx.line - fr < 60)) once('r32', key); }
    }
    /* people on a crossing; a vehicle from the front beside a parked car is watched in drive() */
    K.forEach(function (q, n) {
      if (q.k === 'zebra') { if (fr > q.s - 1.4 && was + nose <= q.s - 1.4 + 0.3 && sp > 0.4 && q.ped.some(function (p) { var o = p.s - 1.3; return p.go && !p.off && o > -0.6 && o < 2 * M.hw + 0.3; })) once('r33', 'z' + n); }
      if (q.k === 'cross' && q.ped.go && !m.at['hz' + n]) { if (still && m.halt == null) { m.halt = r.t; m.hx = m.s; } if (m.halt != null) { if (s.haz) m.at['hz' + n] = 1; else if (r.t - m.halt > 3 || m.s > m.hx + 4) { m.at['hz' + n] = 1; r.fault('r22'); } } if (m.s > q.s + 12) m.at['hz' + n] = 1; }
      if (q.k === 'park') { if (m.s > q.s - 48) say('rd.park', 'park'); if (still && s.on !== null && m.s > q.s - 14 && m.s < q.s + 14 && M.hw - (middle(M, q.l, c) + v.W / 2) < 0.75) { m.pk = (m.pk || 0) + dt; if (m.pk > 1) { if (!m.at.sgp) r.fault('r28', 0); r.done = true; } } else m.pk = 0; if (s.right && m.s > q.s - 60) m.at.sgp = 1; if (m.s > q.s + 26) { r.fault('r40'); r.done = true; } }
    });
  }
  /* how far right of the middle of a leg a point lies */
  function middle(M, l, p) { var dx = p[0] - l.a[0], dy = p[1] - l.a[1], s = dx * DX[l.d] + dy * DY[l.d], m = M.at(l, s, 0), r = (l.d + 1) % 4; return (p[0] - m[0]) * DX[r] + (p[1] - m[1]) * DY[r]; }

  function is(id) { return /^road[a-z]/.test(String(id)) && !!ROUTES[id.slice(4)]; }
  function run(id, cat, o) { o = o || {}; var c = course(id, cat), v = V.VEH[V.OF[cat]], s = V.make(V.OF[cat], { x: c.start.x, y: c.start.y, h: c.start.h, easy: !!o.easy }); if (o.ready) { s.on = true; s.w = v.idle / RPM; s.belt = true; s.hand = 1; if (!v.auto) s.clutch = 1; } return V.begin(c, s, o); }

  /* ---------- the instructor drives the route with the same pedals ---------- */
  function Pilot(r) {
    var M = r.c.streets, s = r.s, v = V.VEH[s.type], way = M.way, P = { i: 0, tip: '' }, t = 0, sh = 0, rel = 1, go = 0, prep = 0, big = v.wb > 3.8, look = 0, stand = 0;
    function ratio() { return (s.gear === 'R' ? -v.kr : v.k[s.gear] || 0) / RPM; }
    P.step = function (dt) {
      t += dt; if (r.done) { s.gas = 0; s.brake = 0.6; s.clutch = 1; return; } var m = r.m, sp = s.v, nose = v.wb / 2 + v.fo, fr = m.s + nose, K = M.marks, vt = 1e9, i, dist = function (d) { vt = Math.min(vt, Math.sqrt(2 * (big ? 0.9 : 1.25) * Math.max(0, d))); };
      if (!s.belt || !s.on) { prep += dt; s.brake = 0.5; if (!s.belt) { P.tip = 'belt'; if (prep > 0.9) { s.belt = true; prep = 0; } return; } P.tip = 'engine'; s.clutch = 1; if (prep > 0.9) { V.engine(s, true); prep = 0; } return; }
      if (m.s < 20 && !m.off0 && !P.sig) { s.left = true; s.brake = 0.5; s.clutch = 1; P.tip = 'wait'; if ((look += dt) > 1.6) P.sig = 1; return; }
      var turn = m.turn, end = K[K.length - 1], lim = (m.leg || K[0]).lim / 3.6 - 1.3; vt = lim; K.forEach(function (q) { if (q.k === 'leg' && q.s > m.s && q.lim / 3.6 - 1.3 < vt) { var e = q.lim / 3.6 - 1.3; vt = Math.min(vt, Math.sqrt(e * e + 2 * 0.9 * Math.max(0, q.s - m.s - 3))); } });
      var slowTo = function (x, e) { if (m.s < x + 8) vt = Math.min(vt, Math.sqrt(e * e + 2 * 0.9 * Math.max(0, x - fr))); };
      /* signals */
      var want = null; K.forEach(function (q) { if (q.k !== 'turn') return; if (q.t !== 'S' && fr > q.s - 34 && m.s - v.wb / 2 < q.e + 1) want = q.t === 'L' ? 'left' : 'right'; }); if (fr > end.s - 34) want = 'right'; if (m.s < 11) want = 'left'; s.left = want === 'left'; s.right = want === 'right';
      /* what lies ahead */
      K.forEach(function (q) {
        if (q.k === 'hump' && back_() < q.s + 0.5) slowTo(q.s - 1, 3.6); if (q.k === 'parked' && m.s < q.s + 14) { slowTo(q.s - 12, 4.6); if (fr < q.s - 19 && r.npcs.some(function (n) { return n.by && n.prio === 'r25' && n.go && !n.off && n.s < n.by + 22 && hyp(n.x - s.x, n.y - s.y) < 85 && Math.abs(norm(n.h - s.h)) > 2; })) dist(q.s - 30 - fr); }
        if (q.k === 'zebra' && fr < q.s) { if (q.ped.some(function (p) { return p.go && !p.off && p.s < p.w.L - 1.6; })) dist(q.s - 3.4 - fr); else if (!q.ped[0].go) slowTo(q.s - 3, 6); }
        if (q.k === 'cross') { var p = q.ped; if (p.go && !p.off && fr < q.s + 0.5 || m.halt != null && r.t - m.halt < 2.6) { P.em = 1; } else if (P.em) { P.em = 0; s.haz = false; go = 0; rel = 1; } }
        if (q.k !== 'turn' || m.s > q.e + 4) return; if (q.t !== 'S') slowTo(q.s, big ? 3 : 3.9); else slowTo(q.s, 7); if (q.t !== 'S' && fr > q.s - 1 && back_() < q.e) vt = Math.min(vt, big ? 3.2 : 4.1);
        if (fr > q.line + 1.2) return; var G = m['g' + q.i], ok = true; if (q.ctl === 'light' || q.ctl === 'officer') ok = G && !G.red; else if (q.ctl === 'stop' && !P['st' + q.i]) { ok = false; if (Math.abs(sp) < 0.05 && fr > q.line - 2) { stand += dt; if (stand > 1.2) { P['st' + q.i] = 1; stand = 0; } } }
        if (ok && !(q.ctl === 'light' || q.ctl === 'officer') && fr > q.line - 40 && r.npcs.some(function (n) { return n.by && n.go && !n.off && n.prio && n.s < n.by + (n.prio === 'r25' ? 9 : 11) && hyp(n.x - q.N.p[0], n.y - q.N.p[1]) < 75; })) ok = false;
        if (ok && fr > q.line - 14 && r.npcs.some(function (n) { return n.go && !n.off && n.k !== 'ped' && !n.by && hyp(n.x - q.N.p[0], n.y - q.N.p[1]) < 11 && n.v < 6 && Math.abs(norm(n.h - s.h)) < 2; })) ok = false;
        if (!ok) dist(q.line - (q.ctl === 'main' ? 0.4 : 0.9) - fr);
      });
      function back_() { return m.s - v.wb / 2 - v.ro; }
      if (m.lead < 60) { var gp = m.lead - Math.max(3.4, sp * 1.7); vt = Math.min(vt, gp < 0 ? Math.max(0, sp + gp * 0.5) : Math.sqrt(2 * 0.9 * gp + 0.2)); }
      if (fr > end.s - 40) { vt = Math.min(vt, 5.5); dist(end.s + 4 - fr - 1); }
      /* steering: a point ahead on the way; out of the bay at the beginning, into the bay at the end */
      var la = v.moto ? 1.2 + sp * 0.4 : v.wb * 0.55 + Math.max(1.5, sp * 0.62), a0 = m.s - v.wb / 2, q1 = on(way, a0 + la), o0 = M.hw / 2 - v.W / 2 - 0.28, sh_ = 0; if (a0 + la < 26) sh_ = o0 * (1 - ease((a0 + la - 3) / 20)); if (a0 + la > end.s - 26) sh_ = (o0 - 0.02) * ease((a0 + la - end.s + 26) / 19);
      var hx = q1[0] - Math.sin(q1[2]) * sh_, hy = q1[1] + Math.cos(q1[2]) * sh_, al = norm(Math.atan2(hy - s.y, hx - s.x) - s.h), D = Math.max(0.5, hyp(hx - s.x, hy - s.y)); s.steerT = clamp(Math.atan(2 * v.wb * Math.sin(al) / D) / (v.max * PI / 180), -1, 1);
      if (P.em) { P.tip = Math.abs(sp) < 0.06 ? 'haz' : 'slam'; s.gas = 0; s.brake = 1; s.clutch = 1; if (Math.abs(sp) < 0.06) s.haz = true; if (v.moto) V.brakes(s, 1, 1); return; }
      pedals(dt, vt, sp);
      if (v.moto) s.front = s.rear = s.brake;
    };
    function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
    function pedals(dt, vt, sp) {
      var gr = r.c.grade(s.x, s.y), up = gr[0] * Math.cos(s.h) + gr[1] * Math.sin(s.h), halt = vt < 0.55 && sp < 1.4 || vt < 0.12;
      if (v.auto) { if (s.gear !== 'D') { P.tip = 'gear'; s.brake = 0.6; s.gas = 0; if ((sh += dt) > 0.6) { V.shift(s, 'D'); sh = 0; } return; } if (s.hand) { P.tip = 'hand'; s.brake = 0.5; if ((sh += dt) > 0.6) { s.hand = 0; sh = 0; } return; } var e = vt - sp; if (halt) { s.gas = 0; s.brake = 0.55; P.tip = 'stop'; return; } s.gas = clamp(e * 0.3 + up * 2.4 + 0.03, 0, 0.7); s.brake = e < -0.25 ? clamp(-e * 0.3, 0, 0.8) : 0; if (s.brake) s.gas = 0; P.tip = s.brake > 0.05 ? 'brake' : 'gas'; return; }
      if (halt) { P.tip = 'stop'; s.gas = 0; s.clutch = 1; s.brake = sp > 1 ? 0.5 : 0.6; go = 0; rel = 1; if (sp < 0.05 && s.gear !== v.move) { if ((sh += dt) > 0.5) { V.shift(s, v.move); sh = 0; } } return; }
      var g = s.gear, k = Math.abs(ratio()), n = v.k.length - 1, rp = sp * (v.k[g] || 0), low = v.idle * (v.moto ? 1.9 : big ? 1.25 : 1.75), hi = v.idle + (v.red - v.idle) * (v.moto ? 0.42 : big ? 0.62 : 0.42), w = g; if (!g || g === 'R') w = v.move; else if (go > 1 && rp > hi && g < n && sp < vt + 0.6) w = g + 1; else if (rp < low && g > v.move) w = g - 1; if (sp < 0.4) w = v.move; if (P.w && P.w !== g && sp > 0.4) w = P.w; P.w = w;
      if (w !== g) { P.tip = 'shift'; s.gas = 0; s.clutch = 1; s.brake = sp > vt + 0.3 ? clamp((sp - vt) * 0.25, 0, 0.7) : sp < 0.1 ? 0.5 : 0; if ((sh += dt) > (big && sp > 0.5 ? 0.24 : 0.32) && V.shift(s, w)) { sh = 0; rel = 1; go = sp > 0.8 ? 3 : 0; } return; }
      if (go === 3) { rel = Math.max(0, rel - dt * 2); s.clutch = rel; s.gas = sp > vt + 0.4 ? 0.05 : 0.28; s.brake = sp > vt + 0.5 ? clamp((sp - vt) * 0.25, 0, 0.7) : 0; if (rel <= 0) go = 2; return; }
      if (vt < sp - 0.2 && sp * v.k[g] < v.idle * 1.02) { P.tip = 'clutch'; s.clutch = 1; s.gas = 0; rel = 1; go = 0; s.brake = clamp((sp - vt) * 0.4 + 0.05 - up * 0.8, 0, 0.8); return; }
      if (go <= 1) {
        go = Math.min(1, go + dt + 0.001); s.gas = 0.27 + clamp(up * 3, 0, 0.35) + (v.moto ? 0.04 : 0) + clamp((v.idle * 1.35 - V.rpm(s)) / v.idle, 0, 0.45); rel -= rel > 0.74 ? dt * 0.9 : dt * 0.2 * (sp < 0.2 ? 1.2 : 1); if (V.rpm(s) < v.idle * 0.95 && rel < 0.72) rel += dt * 0.25; rel = Math.max(rel, 0); s.clutch = rel; P.tip = rel > 0.72 ? 'gasready' : 'bite';
        var bt = V.bite(rel) * 1.7 * v.T * k / v.m, need = 0.15 + 9.81 * Math.max(0, up); s.brake = bt > need * 1.2 ? 0 : 0.5; if (!s.brake) s.hand = 0; if (Math.abs(s.w - sp * k) < 8 && sp > 0.4 || rel <= 0.02) { go = 2; rel = 0; } return;
      }
      s.clutch = Math.max(0, s.clutch - dt * 1.8); var er = vt - sp; s.gas = clamp(er * (v.moto ? 0.22 : 0.4) + 0.04 + up * 3, 0, 0.9); s.brake = er < -0.3 ? clamp(-er * 0.22, 0, 0.7) : 0; if (s.brake) s.gas = 0; P.tip = s.brake > 0.05 ? 'brake' : 'gas';
    }
    return P;
  }
  return { ROUTES: ROUTES, JUDGED: JUDGED, is: is, map: map, course: course, run: run, Pilot: Pilot, SIZE: SIZE, box: box, on: on, find: find, list: function () { return Object.keys(ROUTES).map(function (k) { return 'road' + k; }); } };
});
