/* roadside.js: what the map does not hold about the main roads of the Kigali drive: the colour of the line in the middle, arrows in the
   lanes before junctions, guard rails on the outer side of bends and above a drop, and the open concrete channel for the rain behind the footpath.
   Seen on photographs of KN 5 Road (yellow line, rail of steel on concrete posts between the road and the paved footpath). WHERE each of them stands
   here is chosen by rule from the real bends, slopes and junctions. It is an approximation, and the app says so (docs/amategeko-kigali.md).
     Roadside.yellow(e)            is the line in the middle of this road yellow
     Roadside.find(W, e, M)        the rule for the rails of one road, used when the map is made; the map keeps them (net.json, rails)
     Roadside.rails(W, x, y, R)    the rails near a place: [{e, sd, a, b, p}]      Roadside.arrows(W, e)  the arrows of a road: [{x, y, h, to}]
     Roadside.solid(W, x, y, R)    lines one cannot drive through
     Roadside.draw(T, o, t, W)     the rails and arrows of a tile into its layers; T: the tools of yards.js */
(function (f) { var R = f(); if (typeof module === 'object') module.exports = R; else window.Roadside = R; })(function () {
  'use strict';
  var PI = Math.PI, OFF = 0.46, STEP = 4, STEEL = [0.66, 0.68, 0.69], BACK = [0.6, 0.62, 0.63], POST = [0.62, 0.6, 0.56], WHITE = [0.945, 0.94, 0.918], RED = [0.62, 0.13, 0.1];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* yellow on KN 5 Road, as on a photograph, and on the avenues for both directions; white on the smaller roads and in Kacyiru, as on photographs of 2013 and 2021 */
  function yellow(e) { return !!e && e.paved && !e.ring && (e.name === 'KN 5 Road' || !e.ow && e.c <= 2); }
  function gap(W, e, n) { var l = W.nodes[n].e, w = 0; if (l.length < 3) return 0; l.forEach(function (x) { if (x !== e) w = Math.max(w, x.w); }); return w / 2 + 5; }
  /* ways out of a junction for somebody who comes along e: s straight, l left, r right */
  function ways(W, e, k) {
    var n = k > 0 ? e.b : e.a, p = W.on(e, k > 0 ? e.L - 1 : 1, 0), h = norm(p.h + (k > 0 ? 0 : PI)), o = {}; W.nodes[n].e.forEach(function (x) {
      if (x === e || x.c > 6) return; var out = x.a === n; if (x.ow && !out) return; var q = W.on(x, out ? Math.min(8, x.L / 2) : Math.max(x.L - 8, x.L / 2), 0), d = norm(q.h + (out ? 0 : PI) - h); if (x.ring) o.ring = 1; if (Math.abs(d) < 0.55) o.s = 1; else if (Math.abs(d) < 2.5) { o[d > 0 ? 'r' : 'l'] = 1; if (x.c < 4) o.big = 1; } }); return o;
  }
  function arrows(W, e) {
    if (e.arrows) return e.arrows; var l = e.arrows = [], Z = zeb(W, e); if (!e.paved || e.ring || e.out || e.c > 3 || e.w < 6.4 || e.L < 52) return l;
    (e.ow ? [1] : [1, -1]).forEach(function (k) {
      var n = k > 0 ? e.b : e.a; if (W.nodes[n].e.length < 3) return; var o = ways(W, e, k), g = gap(W, e, n); if (o.ring || !o.big || (o.s ? 1 : 0) + (o.l ? 1 : 0) + (o.r ? 1 : 0) < 2) return; if (e.ow && o.l) return;      /* two lanes and a way to the left: nobody knows who may turn, so nothing is painted */
      var all = (o.l ? 'l' : '') + (o.s ? 's' : '') + (o.r ? 'r' : ''), lanes = e.ow ? [[-e.w / 4, 's'], [e.w / 4, all]] : [[k * e.w / 4, all]];
      [13, 36].forEach(function (d) { var s = k > 0 ? e.L - g - d : g + d; if (s < 12 || s > e.L - 12 || Z.some(function (z) { return Math.abs(z - s) < 6.5; })) return; lanes.forEach(function (q) { var p = W.on(e, s, q[0]); l.push({ x: p.x, y: p.y, h: norm(p.h + (k > 0 ? 0 : PI)), to: q[1], e: e }); }); });
    }); return l;
  }
  function zeb(W, e) { if (!W.zebof) { W.zebof = {}; (W.J.zebra || []).forEach(function (z) { (W.zebof[z[0]] = W.zebof[z[0]] || []).push(z[1]); }); } return W.zebof[e.n] || []; }
  /* guard rails: looked for once for the whole map, when it is made (tools/amategeko/world/finish.js) -> [edge, side, from, to] in metres along the edge */
  function find(W, e, M) {
    var l = [], Z = zeb(W, e), halts = M.halts || [], cams = M.cams || [];
    if (!e.paved || e.ring || e.out || e.c > 2 || e.L < 26) return l; var ga = Math.max(3, gap(W, e, e.a) + 9), gb = Math.max(3, gap(W, e, e.b) + 9);
    halts = halts.filter(function (z) { return z.e === e; }); cams = cams.filter(function (z) { return z.x > e.bb[0] - 20 && z.x < e.bb[2] + 20 && z.y > e.bb[1] - 20 && z.y < e.bb[3] + 20; });
    (e.ow ? [1] : [1, -1]).forEach(function (sd) {
      var run = null, d = sd * (e.w / 2 + OFF), end = function () { if (run && run[3] - run[2] >= 16) l.push(run); run = null; };
      for (var s = Math.ceil(ga); s <= e.L - gb; s += STEP) {
        var p = W.on(e, s, d), q = W.on(e, s, sd * (e.w / 2 + 8)), t = W.on(e, s, 0), h1 = W.on(e, Math.max(0, s - 14), 0).h, h2 = W.on(e, Math.min(e.L, s + 14), 0).h, bend = norm(h2 - h1) / (Math.min(e.L, s + 14) - Math.max(0, s - 14)) * -sd, fall = W.H(t.x, t.y) - W.H(q.x, q.y), u = W.on(e, s, d + sd * 1.1);
        var ok = (bend > 1 / 240 || fall > 1.5) && !Z.some(function (z) { return Math.abs(z - s) < 6; }) && !halts.some(function (z) { return Math.abs(z.s - s) < 17 && (e.ow || z.k === sd); }) && !cams.some(function (z) { return hyp(z.x - p.x, z.y - p.y) < 7; }) && M.free(p.x, p.y) && M.free(u.x, u.y);
        if (ok) { if (!run) run = [e.n, sd, s, s]; run[3] = s; } else end();
      } end();
    }); return l;
  }
  function plan(W) {
    if (W.side) return W.side; var P = W.side = { on: {}, len: 0, n: 0 };
    (W.J.rails || []).forEach(function (r) { (P.on[r[0]] = P.on[r[0]] || []).push({ e: W.edges[r[0]], sd: r[1], a: r[2], b: r[3], p: null }); P.len += r[3] - r[2]; P.n++; }); return P;
  }
  function points(W, r) { if (!r.p) { r.p = []; for (var s = r.a; s <= r.b + 0.01; s += STEP) { var p = W.on(r.e, s, r.sd * (r.e.w / 2 + OFF)), t = W.on(r.e, s, 0); r.p.push([p.x, p.y, t.x, t.y]); } } return r.p; }
  /* the rails of the roads near a place, with their points */
  function rails(W, x, y, R) { var P = plan(W), o = []; W.near(x, y, R + 12).forEach(function (e) { (P.on[e.n] || []).forEach(function (r) { points(W, r); o.push(r); }); }); return o; }
  function solid(W, x, y, R) { var o = []; rails(W, x, y, R).forEach(function (r) { for (var i = 1; i < r.p.length; i++) { var a = r.p[i - 1], b = r.p[i]; if (Math.abs(a[0] - x) < R + 4 && Math.abs(a[1] - y) < R + 4) { var g = [[a[0], a[1]], [b[0], b[1]]]; g.k = 'rail'; o.push(g); } } }); return o; }

  /* ---- drawing ---- */
  function arrow(o, q, H) {
    var c = Math.cos(q.h), s = Math.sin(q.h), up = [0, 1, 0], P = function (u, v) { var x = q.x + c * u - s * v, y = q.y + s * u + c * v; return [x, H(x, y) + 0.02, y]; }, tri = function (a, b, d) { o.tri(P(a[0], a[1]), P(b[0], b[1]), P(d[0], d[1]), 7, WHITE); }, quad = function (a, b, d, e) { tri(a, b, d); tri(a, d, e); };
    var st = q.to.indexOf('s') >= 0, top = st ? 1 : -0.1; quad([-2.5, -0.08], [-0.6, -0.08], [-0.6, 0.08], [-2.5, 0.08]); quad([-0.6, -0.08], [top, -0.08], [top, 0.08], [-0.6, 0.08]); if (st) tri([1, -0.34], [2.5, 0], [1, 0.34]);
    [['l', -1], ['r', 1]].forEach(function (z) { if (q.to.indexOf(z[0]) < 0) return; var k = z[1], a = -1.05; quad([a - 0.1, 0.06 * k], [a + 0.42, 0.34 * k], [a + 0.66, 0.34 * k], [a + 0.24, 0.06 * k]); quad([a + 0.42, 0.34 * k], [a + 0.42, 0.55 * k], [a + 0.66, 0.55 * k], [a + 0.66, 0.34 * k]); tri([a + 0.06, 0.55 * k], [a + 0.54, 1.12 * k], [a + 1.02, 0.55 * k]); });
  }
  /* the wave of the steel: height over the ground, how far it stands out towards the road */
  var WAVE = [[0.47, 0.0], [0.53, 0.075], [0.6, 0.075], [0.635, 0.02], [0.67, 0.075], [0.74, 0.075], [0.8, 0.0]];
  function rail(T, S, r, H, inT, rich) {
    for (var i = 1; i < r.p.length; i++) { var a = r.p[i - 1], b = r.p[i]; if (!inT((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      var N = function (p) { var x = p[2] - p[0], y = p[3] - p[1], l = hyp(x, y) || 1; return [x / l, y / l]; }, na = N(a), nb = N(b), ya = H(a[0], a[1]) + 0.13, yb = H(b[0], b[1]) + 0.13, l = hyp(b[0] - a[0], b[1] - a[1]), fl = r.sd > 0, Q = function (p, n, y, w) { return [p[0] + n[0] * w[1], y + w[0], p[1] + n[1] * w[1]]; };
      var W_ = rich ? WAVE : [WAVE[0], [0.53, 0.06], [0.74, 0.06], WAVE[6]];
      for (var j = 1; j < W_.length; j++) { var u = W_[j - 1], v = W_[j], dy = v[0] - u[0], dz = v[1] - u[1], m = hyp(dy, dz), ny = -dz / m, nh = dy / m, n = [na[0] * nh, ny, na[1] * nh], c = ny < -0.3 ? 0.72 : ny > 0.3 ? 1.08 : 1, col = STEEL.map(function (z) { return z * c; }), A = Q(a, na, ya, u), B = Q(b, nb, yb, u), C = Q(b, nb, yb, v), D = Q(a, na, ya, v); T.face(S, fl ? B : A, fl ? A : B, fl ? D : C, fl ? C : D, n, 3, col, [0, 0, l, 0.1]); }
      /* the back, seen from the footpath */
      T.face(S, fl ? Q(a, na, ya, WAVE[0]) : Q(b, nb, yb, WAVE[0]), fl ? Q(b, nb, yb, WAVE[0]) : Q(a, na, ya, WAVE[0]), fl ? Q(b, nb, yb, WAVE[6]) : Q(a, na, ya, WAVE[6]), fl ? Q(a, na, ya, WAVE[6]) : Q(b, nb, yb, WAVE[6]), [-na[0], 0, -na[1]], 8, BACK, [0, 0, l, 0.3]);
      if (i === 1) stand(T, S, a, na, ya, rich, 1); stand(T, S, b, nb, yb, rich, i % 3 === 0 || i === r.p.length - 1); }
  }
  function stand(T, S, p, n, y, rich, mark) { T.post(S, p[0] - n[0] * 0.12, p[1] - n[1] * 0.12, n[1], -n[0], 0.08, 0.1, y - 0.3, y + 0.74, 8, POST); if (rich && mark) { var x = p[0] + n[0] * 0.085, z = p[1] + n[1] * 0.085, c = n[1] * 0.05, s = -n[0] * 0.05; T.face(S, [x - c, y + 0.6, z - s], [x + c, y + 0.6, z + s], [x + c, y + 0.67, z + s], [x - c, y + 0.67, z - s], [n[0], 0, n[1]], 0, RED, [0, 0, 1, 1]); } }
  function draw(T, o, t, W, level) {
    var Z = W.J.tile / 2, H = W.H, inT = function (x, y) { return x > t.ox - Z && x <= t.ox + Z && y > t.oy - Z && y <= t.oy + Z; }, rich = level !== 'low' && level !== 'least';
    W.beside(t, 2).forEach(function (e) { arrows(W, e).forEach(function (q) { if (inT(q.x, q.y)) arrow(o.tar, q, H); }); }); rails(W, t.ox, t.oy, Z).forEach(function (r) { rail(T, o.goods || o.props, r, H, inT, rich); });
  }
  return { yellow: yellow, plan: plan, find: find, rails: rails, arrows: arrows, solid: solid, draw: draw, ways: ways };
});
