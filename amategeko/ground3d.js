/* ground3d.js: draws the examination ground and the vehicle in 3D with plain WebGL (no library, no picture to download).
   Ground3D.create(canvas) -> scene; scene.load(course, vehicleType); scene.draw(state, options). Every camera shows the
   same model, so the driver's view, the view from above and the outside views always agree. Without WebGL it falls back
   to a drawing from above. Shapes are illustrative: the official booklet gives the ground, not the vehicles. */
(function () {
  'use strict';
  var PI = Math.PI, V = function () { return window.Vehicle; };
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }, subt = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, mul = function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, len = function (a) { return Math.sqrt(dot(a, a)); }, unit = function (a) { var l = len(a) || 1; return mul(a, 1 / l); };
  /* materials: 0 matte, 1 paint, 2 glass, 3 metal, 4 asphalt, 5 grass, 6 leaves, 7 road paint; 10 head, 11 brake, 12 left, 13 right, 14 reverse lamp */
  function Mesh() { this.t = []; }
  Mesh.prototype = {
    tri: function (a, b, c, col, m) { this.t.push([a, b, c, col, m || 0]); return this; },
    quad: function (a, b, c, d, col, m) { return this.tri(a, b, c, col, m).tri(a, c, d, col, m); },
    /* rings of points joined along the length; closed ends */
    loft: function (rings, col, m, open) {
      var n = rings[0].length, i, j, f = typeof col === 'function' ? col : function () { return col; };
      for (i = 0; i < rings.length - 1; i++) for (j = 0; j < n; j++) { if (open && j === n - 1) continue; var k = (j + 1) % n; this.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], f(i, j), m); }
      if (!open) [0, rings.length - 1].forEach(function (e) { var r = rings[e], c = [0, 0, 0]; r.forEach(function (p) { c = add(c, p); }); c = mul(c, 1 / n); for (j = 0; j < n; j++) this.tri(c, r[j], r[(j + 1) % n], f(e, j), m); }, this);
      return this;
    },
    box: function (x1, y1, z1, x2, y2, z2, col, m) {
      var p = function (a, b, c) { return [a ? x2 : x1, b ? y2 : y1, c ? z2 : z1]; };
      [[p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]].forEach(function (q) { this.quad(q[0], q[1], q[2], q[3], col, m); }, this); return this;
    },
    tube: function (a, b, r, col, m, n, r2) {
      n = n || 8; var d = unit(subt(b, a)), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), A = [], B = [];
      for (var i = 0; i < n; i++) { var t = i / n * 2 * PI, o = add(mul(u, Math.cos(t)), mul(w, Math.sin(t))); A.push(add(a, mul(o, r))); B.push(add(b, mul(o, r2 == null ? r : r2))); }
      return this.loft([A, B], col, m);
    },
    ball: function (c, r, col, m, s, n) { n = n || 10; s = s || [1, 1, 1]; var R = []; for (var i = 0; i <= n / 2 + 1; i++) { var f = i / (n / 2 + 1) * PI, g = []; for (var j = 0; j < n; j++) { var t = j / n * 2 * PI; g.push([c[0] + r * s[0] * Math.sin(f) * Math.cos(t), c[1] + r * s[1] * Math.cos(f), c[2] + r * s[2] * Math.sin(f) * Math.sin(t)]); } R.push(g); } return this.loft(R, col, m); },
    torus: function (c, ax, up, R, r, col, m, n, k) { n = n || 24; k = k || 7; var rg = []; for (var i = 0; i <= n; i++) { var t = i / n * 2 * PI, d = add(mul(ax, Math.cos(t)), mul(up, Math.sin(t))), nn = unit(cross(ax, up)), g = []; for (var j = 0; j < k; j++) { var a = j / k * 2 * PI; g.push(add(c, add(mul(d, R + r * Math.cos(a)), mul(nn, r * Math.sin(a))))); } rg.push(g); } for (i = 0; i < n; i++) for (j = 0; j < k; j++) this.quad(rg[i][j], rg[i][(j + 1) % k], rg[i + 1][(j + 1) % k], rg[i + 1][j], col, m); return this; },
    /* smooth normals, but keep hard edges */
    data: function () {
      var map = {}, T = this.t, key = function (p) { return Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500) + ',' + Math.round(p[2] * 500); }, i, j;
      T.forEach(function (t) { t.n = unit(cross(subt(t[1], t[0]), subt(t[2], t[0]))); t.w = len(cross(subt(t[1], t[0]), subt(t[2], t[0]))); for (j = 0; j < 3; j++) { var k = key(t[j]); (map[k] = map[k] || []).push(t); } });
      var o = new Float32Array(T.length * 30), q = 0;
      for (i = 0; i < T.length; i++) { var t = T[i]; if (t.w < 1e-9) { q += 30; continue; } for (j = 0; j < 3; j++) { var s = [0, 0, 0], l = map[key(t[j])]; for (var g = 0; g < l.length; g++) { var d = dot(l[g].n, t.n); if (Math.abs(d) > 0.72 && l[g].w > 1e-9 && l[g][4] === t[4]) s = add(s, mul(l[g].n, (d < 0 ? -1 : 1) * l[g].w)); } s = unit(s); o.set([t[j][0], t[j][1], t[j][2], s[0], s[1], s[2], t[3][0], t[3][1], t[3][2], t[4]], q); q += 10; } }
      return o;
    }
  };

  /* ---------- vehicles: x forward from the rear axle, y up, z to the right ---------- */
  var BLACK = hex('#15171b'), TYRE = hex('#1d1f23'), GLASS = hex('#1c2a36'), CHROME = hex('#c9ced6'), WHITE = hex('#f4f5f7'), HEAD = hex('#eef4ff'), RED = hex('#a5121b'), AMBER = hex('#c9730f'), TRIM = hex('#2a2d33');
  var PAINT = { car: '#1f5fd6', auto: '#c8202f', truck: '#e08a12', coaster: '#f2f4f7', bus: '#f2f4f7', moto: '#c8202f' };
  function sect(x, w, yb, ys, yt) { var h = [[w * 0.86, yb], [w * 0.985, yb + 0.1], [w, yb + (ys - yb) * 0.55], [w * 0.985, ys - 0.03], [w * 0.93, ys + (yt - ys) * 0.5], [w * 0.74, yt], [w * 0.36, yt + 0.02]], o = []; h.forEach(function (p) { o.push([x, p[1], p[0]]); }); h.slice().reverse().forEach(function (p) { o.push([x, p[1], -p[0]]); }); return o; }
  function wheel(R, W, n, twin) {
    var m = new Mesh(), k = 26, i, prof = [[-W / 2, R * 0.62], [-W / 2, R * 0.93], [-W * 0.36, R], [W * 0.36, R], [W / 2, R * 0.93], [W / 2, R * 0.62]];
    for (i = 0; i < k; i++) { var a = i / k * 2 * PI, b = (i + 1) / k * 2 * PI; for (var j = 0; j < prof.length - 1; j++) { var p = prof[j], q = prof[j + 1]; m.quad([p[1] * Math.cos(a), p[1] * Math.sin(a), p[0]], [q[1] * Math.cos(a), q[1] * Math.sin(a), q[0]], [q[1] * Math.cos(b), q[1] * Math.sin(b), q[0]], [p[1] * Math.cos(b), p[1] * Math.sin(b), p[0]], TYRE, 0); } }
    [-1, 1].forEach(function (s) { var z = s * W * 0.4; for (i = 0; i < k; i++) { var a = i / k * 2 * PI, b = (i + 1) / k * 2 * PI, sp = Math.floor(i * n * 2 / k) % 2, r0 = R * 0.16, r1 = R * 0.63, c = sp ? CHROME : BLACK, zz = sp ? z + s * 0.012 : z - s * 0.02;
      m.quad([r0 * Math.cos(a), r0 * Math.sin(a), zz], [r1 * Math.cos(a), r1 * Math.sin(a), zz], [r1 * Math.cos(b), r1 * Math.sin(b), zz], [r0 * Math.cos(b), r0 * Math.sin(b), zz], c, 3); m.quad([r1 * 0.94 * Math.cos(a), r1 * 0.94 * Math.sin(a), z + s * 0.015], [r1 * Math.cos(a), r1 * Math.sin(a), z + s * 0.015], [r1 * Math.cos(b), r1 * Math.sin(b), z + s * 0.015], [r1 * 0.94 * Math.cos(b), r1 * 0.94 * Math.sin(b), z + s * 0.015], CHROME, 3); m.tri([0, 0, z + s * 0.03], [r0 * 1.1 * Math.cos(a), r0 * 1.1 * Math.sin(a), z + s * 0.02], [r0 * 1.1 * Math.cos(b), r0 * 1.1 * Math.sin(b), z + s * 0.02], CHROME, 3); } });
    return m;
  }
  function arch(m, x, y, R, z, s) { for (var i = 0; i < 14; i++) { var a = i / 14 * PI * 1.16 - 0.25, b = (i + 1) / 14 * PI * 1.16 - 0.25; m.tri([x, y, z * s], [x + R * Math.cos(a), y + R * Math.sin(a), z * s], [x + R * Math.cos(b), y + R * Math.sin(b), z * s], BLACK, 0); } }
  function lamp(m, x, y, z, w, h, col, mat, dx) { m.quad([x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x + (dx || 0), y + h / 2, z + w / 2], [x + (dx || 0), y + h / 2, z - w / 2], col, mat); }

  function carMesh(v, paint) {
    var b = new Mesh(), g = new Mesh(), xt = new Mesh(), c = hex(paint), S = [[-0.75, 0.70, 0.34, 0.58, 0.62], [-0.71, 0.79, 0.26, 0.82, 0.9], [-0.6, 0.835, 0.23, 0.93, 0.99], [-0.2, 0.855, 0.21, 0.95, 1.0], [1.2, 0.86, 0.2, 0.93, 0.98], [2.3, 0.86, 0.2, 0.91, 0.985], [2.62, 0.855, 0.21, 0.88, 0.97], [3.0, 0.835, 0.22, 0.82, 0.915], [3.28, 0.78, 0.23, 0.74, 0.83], [3.4, 0.70, 0.25, 0.65, 0.72], [3.45, 0.62, 0.3, 0.55, 0.6]];
    var RG = S.map(function (s) { return sect(s[0], s[1], s[2], s[3], s[4]); });
    /* open above the seats, so that the driver sees the dashboard and not the bodywork */
    for (var q0 = 0; q0 < RG.length - 1; q0++) for (var j0 = 0; j0 < 14; j0++) { if (q0 >= 2 && q0 <= 4 && j0 >= 5 && j0 <= 7) continue; b.quad(RG[q0][j0], RG[q0][(j0 + 1) % 14], RG[q0 + 1][(j0 + 1) % 14], RG[q0 + 1][j0], c, 1); }
    [0, RG.length - 1].forEach(function (e) { for (var j1 = 1; j1 < 13; j1++) b.tri(RG[e][0], RG[e][j1], RG[e][j1 + 1], c, 1); });
    b.box(-0.55, 0.55, -0.7, 0.5, 0.62, 0.7, BLACK, 0); [-1, 1].forEach(function (s) { b.box(0.62, 0.55, s * 0.12, 0.78, 1.0, s * 0.58, hex('#3a3f49'), 0); b.box(0.64, 1.02, s * 0.25, 0.72, 1.17, s * 0.45, hex('#3a3f49'), 0); });
    var A = [2.55, 0.955, 0.70], A2 = [1.62, 1.425, 0.565], C = [-0.56, 0.98, 0.70], C2 = [-0.12, 1.41, 0.555], M = [1.02, 0.96, 0.775], M2 = [0.98, 1.44, 0.60];
    var m = function (p, s) { return [p[0], p[1], p[2] * s]; };
    /* roof with a little crown */
    var rf = []; for (var i = 0; i <= 6; i++) { var t = i / 6, x = C2[0] + (A2[0] - C2[0]) * t, y = 1.415 + Math.sin(t * PI) * 0.055, w = 0.555 + Math.sin(t * PI) * 0.035; rf.push([[x, y - 0.03, w], [x, y + 0.012, w * 0.86], [x, y + 0.03, w * 0.4], [x, y + 0.03, -w * 0.4], [x, y + 0.012, -w * 0.86], [x, y - 0.03, -w]]); }
    b.loft(rf, c, 1);
    [-1, 1].forEach(function (s) {
      b.tube(m(A, s), m(A2, s), 0.032, c, 1, 6); b.tube(m(C, s), m(C2, s), 0.05, c, 1, 6); b.tube(m(M, s), m(M2, s), 0.028, BLACK, 0, 6); b.tube(m(A2, s), m(C2, s), 0.024, c, 1, 6);
      b.quad(m(C, s), m([-0.2, 0.97, 0.775], s), m([0.12, 1.42, 0.585], s), m(C2, s), c, 1);
      g.quad(m([2.42, 0.96, 0.745], s), m(M, s), m(M2, s), m([1.58, 1.42, 0.575], s), GLASS, 2); g.quad(m(M, s), m([-0.2, 0.97, 0.775], s), m([0.12, 1.42, 0.585], s), m(M2, s), GLASS, 2);
      xt.ball(m([2.12, 1.03, 0.93], s), 0.1, c, 1, [0.55, 0.75, 1.1], 12); xt.tube(m([2.14, 1.0, 0.8], s), m([2.13, 1.02, 0.9], s), 0.025, BLACK, 0, 5);
      arch(b, 0, 0.31, 0.385, 0.866, s); arch(b, 2.55, 0.31, 0.385, 0.866, s);
      b.box(0.42, 0.2, 0.845 * s, 2.12, 0.27, 0.868 * s, TRIM, 0); b.box(1.05, 0.79, 0.855 * s, 1.24, 0.815, 0.875 * s, CHROME, 3); b.box(0.05, 0.79, 0.855 * s, 0.24, 0.815, 0.875 * s, CHROME, 3);
      b.quad([1.0, 0.3, 0.869 * s], [1.012, 0.3, 0.869 * s], [1.012, 0.93, 0.866 * s], [1.0, 0.93, 0.866 * s], BLACK, 0);
      /* lamps wrap round the corners */
      b.quad([3.415, 0.55, 0.4 * s], [3.37, 0.55, 0.725 * s], [3.24, 0.765, 0.775 * s], [3.335, 0.735, 0.44 * s], HEAD, 10); b.quad([3.38, 0.56, 0.728 * s], [3.2, 0.6, 0.808 * s], [3.1, 0.755, 0.805 * s], [3.24, 0.765, 0.78 * s], AMBER, s < 0 ? 12 : 13);
      b.quad([-0.765, 0.66, 0.40 * s], [-0.745, 0.66, 0.78 * s], [-0.715, 0.87, 0.80 * s], [-0.745, 0.87, 0.42 * s], RED, 11); b.quad([-0.745, 0.66, 0.785 * s], [-0.52, 0.69, 0.862 * s], [-0.5, 0.85, 0.856 * s], [-0.715, 0.87, 0.805 * s], AMBER, s < 0 ? 12 : 13); b.quad([-0.768, 0.665, 0.62 * s], [-0.752, 0.665, 0.77 * s], [-0.742, 0.735, 0.78 * s], [-0.758, 0.735, 0.62 * s], AMBER, s < 0 ? 12 : 13); b.quad([-0.76, 0.6, 0.42 * s], [-0.745, 0.6, 0.62 * s], [-0.735, 0.67, 0.62 * s], [-0.75, 0.67, 0.42 * s], WHITE, 14);
    });
    g.quad(m(A, 1), m(A, -1), m(A2, -1), m(A2, 1), GLASS, 2); g.quad(m(C, 1), m(C, -1), m(C2, -1), m(C2, 1), GLASS, 2);
    b.box(3.43, 0.36, -0.42, 3.462, 0.52, 0.42, BLACK, 0); b.box(3.455, 0.42, -0.24, 3.475, 0.51, 0.24, hex('#f3d33c'), 0); b.box(-0.775, 0.5, -0.24, -0.755, 0.6, 0.24, hex('#f3d33c'), 0); b.box(3.39, 0.62, -0.34, 3.43, 0.66, 0.34, CHROME, 3);
    return { ext: xt, body: b, glass: g, wheel: wheel(0.31, 0.2, 5), wr: 0.31, wz: 0.76, eye: [1.02, 1.13, -0.34], sw: [1.5, 0.88, -0.34], dash: [1.78, 0.915], cab: 0.79 };
  }
  function boxy(v, o) {          /* bus, coaster, lorry cab: a rounded box with real windows */
    var b = new Mesh(), g = new Mesh(), c = hex(o.paint), W = v.W / 2, x1 = o.x1 == null ? -v.ro : o.x1, x2 = v.wb + v.fo, H = o.H, F = o.floor, gl = o.glass, top = o.top, r = 0.16;
    function ring(x, k, dy) { var w = W * k, h1 = F, h2 = H - (dy || 0); return [[x, h1, w - 0.05], [x, h1 + 0.1, w], [x, gl, w], [x, top, w * 0.985], [x, h2 - r * 0.4, w * 0.95], [x, h2, w * 0.82], [x, h2, -w * 0.82], [x, h2 - r * 0.4, -w * 0.95], [x, top, -w * 0.985], [x, gl, -w], [x, h1 + 0.1, -w], [x, h1, -w + 0.05]]; }
    var rs = [[x1, 0.9, 0.12], [x1 + 0.06, 0.975, 0.03], [x1 + 0.25, 1, 0], [x2 - 0.45, 1, 0], [x2 - 0.12, 0.985, 0.03], [x2, 0.9, 0.16]].map(function (q) { return ring(q[0], q[1], q[2]); });
    /* sides: leave the window band open, then glaze it */
    for (var i = 0; i < rs.length - 1; i++) for (var j = 0; j < 12; j++) { if ((j === 2 || j === 8)) continue; b.quad(rs[i][j], rs[i][(j + 1) % 12], rs[i + 1][(j + 1) % 12], rs[i + 1][j], j === 0 || j === 10 || j === 11 ? TRIM : o.band && (j === 1 || j === 9) ? c : c, 1); }
    var n = o.win, L = x2 - 0.12 - x1; for (i = 0; i <= n; i++) { var x = x1 + 0.1 + (L - 0.1) * i / n; [-1, 1].forEach(function (s) { b.quad([x - 0.05, gl, W * 1.001 * s], [x + 0.05, gl, W * 1.001 * s], [x + 0.05, top, W * 0.987 * s], [x - 0.05, top, W * 0.987 * s], i === n ? c : BLACK, i === n ? 1 : 0); }); }
    [-1, 1].forEach(function (s) {
      g.quad([x1 + 0.05, gl, W * 0.995 * s], [x2 - 0.06, gl, W * 0.985 * s], [x2 - 0.06, top, W * 0.97 * s], [x1 + 0.05, top, W * 0.98 * s], GLASS, 2);
      o.arch.forEach(function (x) { arch(b, x, o.wr, o.wr * 1.2, W * 1.004, s); });
      lamp(b, x2 + 0.012, F + 0.42, s * W * 0.68, 0.34, 0.2, HEAD, 10); lamp(b, x2 + 0.008, F + 0.42, s * W * 0.9, 0.12, 0.2, AMBER, s < 0 ? 12 : 13);
      if (o.x1 == null) { lamp(b, x1 - 0.01, F + 0.5, s * W * 0.78, 0.16, 0.34, RED, 11); lamp(b, x1 - 0.01, F + 0.8, s * W * 0.78, 0.16, 0.16, AMBER, s < 0 ? 12 : 13); lamp(b, x1 - 0.01, F + 0.24, s * W * 0.78, 0.16, 0.12, WHITE, 14); }
      b.box(x2 - 0.1, top - 0.55, s * (W + 0.1), x2 + 0.02, top - 0.12, s * (W + 0.32), BLACK, 0); b.tube([x2 - 0.05, top - 0.2, s * W * 0.95], [x2 - 0.04, top - 0.2, s * (W + 0.12)], 0.02, BLACK, 0, 5);
      if (o.stripe) b.quad([x1 + 0.25, F + 0.35, W * 1.003 * s], [x2 - 0.45, F + 0.35, W * 1.003 * s], [x2 - 0.45, F + 0.62, W * 1.003 * s], [x1 + 0.25, F + 0.5, W * 1.003 * s], hex(o.stripe), 1);
    });
    /* front: skin below the glass, windscreen, skin above */
    var fr = function (y, k) { return [[x2 + 0.004, y, W * k], [x2 + 0.004, y, -W * k]]; }, a = fr(F, 0.86), d = fr(o.ws, 0.9), e = fr(top + 0.02, 0.86), f = fr(H - 0.16, 0.74);
    b.quad(a[0], a[1], d[1], d[0], c, 1); b.quad(e[0], e[1], f[1], f[0], c, 1); g.quad(d[0], d[1], e[1], e[0], GLASS, 2);
    [-1, 1].forEach(function (s) { b.tube([x2 - 0.02, o.ws, W * 0.93 * s], [x2 - 0.02, top, W * 0.9 * s], 0.05, c, 1, 6); });
    var q = [[x1 - 0.002, F, W * 0.86], [x1 - 0.002, F, -W * 0.86], [x1 - 0.002, gl, -W * 0.89], [x1 - 0.002, gl, W * 0.89]]; b.quad(q[0], q[1], q[2], q[3], c, 1);
    var q2 = [[x1 - 0.002, top, W * 0.87], [x1 - 0.002, top, -W * 0.87], [x1 - 0.002, H - 0.12, -W * 0.74], [x1 - 0.002, H - 0.12, W * 0.74]]; b.quad(q2[0], q2[1], q2[2], q2[3], c, 1); (o.x1 == null ? g : b).quad(q[2], q[3], q2[0], q2[1], o.x1 == null ? GLASS : c, o.x1 == null ? 2 : 1);
    b.box(x2 - 0.02, F - 0.05, -W * 0.88, x2 + 0.06, F + 0.22, W * 0.88, TRIM, 0); b.box(x2 + 0.05, F + 0.02, -0.26, x2 + 0.075, F + 0.14, 0.26, hex('#f3d33c'), 0);
    b.box(x1 + 0.1, F - 0.02, -W * 0.9, x2 - 0.1, F + 0.02, W * 0.9, TRIM, 0);
    if (o.stripe) { b.box(x1 + 1.2, H, -0.55, x1 + 2.6, H + 0.16, 0.55, hex('#cfd4da'), 1); b.box(x2 - 2.6, H, -0.35, x2 - 1.9, H + 0.05, 0.35, hex('#aab1ba'), 0); }
    return { body: b, glass: g };
  }
  var MAKE = {
    car: function (v) { return carMesh(v, PAINT.car); }, auto: function (v) { return carMesh(v, PAINT.auto); },
    bus: function (v) { var r = boxy(v, { paint: PAINT.bus, H: 3.05, floor: 0.42, glass: 1.45, top: 2.55, ws: 1.15, win: 7, wr: 0.48, arch: [0, v.wb], stripe: '#1f7a4d' }); r.wheel = wheel(0.48, 0.3, 8); r.wr = 0.48; r.wz = v.W / 2 - 0.2; r.eye = [v.wb + v.fo - 1.0, 2.02, -0.68]; r.sw = [v.wb + v.fo - 0.55, 1.62, -0.68]; r.dash = [v.wb + v.fo - 0.34, 1.52]; r.cab = v.W / 2 - 0.05; return r; },
    coaster: function (v) { var r = boxy(v, { paint: PAINT.coaster, H: 2.6, floor: 0.36, glass: 1.28, top: 2.2, ws: 1.15, win: 6, wr: 0.38, arch: [0, v.wb], stripe: '#1f5fd6' }); r.wheel = wheel(0.38, 0.24, 6); r.wr = 0.38; r.wz = v.W / 2 - 0.18; r.eye = [v.wb + v.fo - 1.05, 1.83, -0.55]; r.sw = [v.wb + v.fo - 0.58, 1.46, -0.55]; r.dash = [v.wb + v.fo - 0.36, 1.4]; r.cab = v.W / 2 - 0.05; return r; },
    truck: function (v) {
      var x2 = v.wb + v.fo, cab = x2 - 1.85, r = boxy(v, { paint: PAINT.truck, x1: cab, H: 2.85, floor: 0.62, glass: 1.72, top: 2.5, ws: 1.62, win: 1, wr: 0.5, arch: [v.wb] }), b = r.body, W = v.W / 2, bed = hex('#39424f'), side = hex('#4a5563');
      b.box(-v.ro, 0.62, -0.42, cab, 0.82, 0.42, BLACK, 0); b.box(-v.ro, 1.0, -W, cab - 0.12, 1.12, W, bed, 0);
      [-1, 1].forEach(function (s) { b.box(-v.ro, 1.12, s * W, cab - 0.12, 1.75, s * (W - 0.06), side, 1); for (var x = -v.ro + 0.5; x < cab - 0.3; x += 0.9) b.box(x, 1.05, s * (W + 0.03), x + 0.08, 1.8, s * W, bed, 0); b.box(0.75, 0.42, s * (W - 0.05), v.wb - 0.8, 0.85, s * (W - 0.12), CHROME, 3);
        lamp(b, -v.ro - 0.02, 0.8, s * W * 0.76, 0.3, 0.16, RED, 11); lamp(b, -v.ro - 0.02, 0.8, s * W * 0.95, 0.12, 0.16, AMBER, s < 0 ? 12 : 13); lamp(b, -v.ro - 0.02, 0.8, s * W * 0.5, 0.14, 0.12, WHITE, 14); });
      b.box(-v.ro, 1.12, -W, -v.ro + 0.06, 1.75, W, side, 1); b.box(cab - 0.18, 1.12, -W, cab - 0.12, 1.95, W, side, 1); b.box(-v.ro - 0.015, 0.7, -W, -v.ro, 0.92, W, TRIM, 0); b.box(-v.ro - 0.03, 0.55, -0.26, -v.ro - 0.01, 0.67, 0.26, hex('#f3d33c'), 0);
      r.wheel = wheel(0.5, 0.3, 8); r.wr = 0.5; r.wz = W - 0.18; r.eye = [x2 - 1.05, 2.18, -0.62]; r.sw = [x2 - 0.6, 1.8, -0.62]; r.dash = [x2 - 0.38, 1.72]; r.cab = W - 0.05; return r;
    },
    moto: function (v) {
      var b = new Mesh(), rd = new Mesh(), st = new Mesh(), c = hex(PAINT.moto), jean = hex('#27364d'), vest = hex('#e8a313'), skin = hex('#6b4530'), wb = v.wb, R = 0.3;
      b.loft([[0.42, 0.10, 0.72, 0.86], [0.55, 0.15, 0.68, 0.96], [0.78, 0.155, 0.7, 1.0], [0.95, 0.1, 0.74, 0.96]].map(function (q) { var o = [], n = 12; for (var i = 0; i < n; i++) { var t = i / n * 2 * PI; o.push([q[0], (q[2] + q[3]) / 2 + (q[3] - q[2]) / 2 * Math.sin(t), q[1] * Math.cos(t)]); } return o; }), c, 1);
      b.loft([[-0.32, 0.07, 0.83, 0.9], [-0.2, 0.12, 0.76, 0.88], [0.2, 0.14, 0.72, 0.84], [0.46, 0.1, 0.74, 0.86]].map(function (q) { return [[q[0], q[2], q[1]], [q[0], q[3], q[1] * 0.8], [q[0], q[3], -q[1] * 0.8], [q[0], q[2], -q[1]]]; }), BLACK, 0);
      b.box(0.42, 0.3, -0.15, 0.86, 0.64, 0.15, hex('#4a4e55'), 3); b.tube([0.6, 0.6, 0], [0.6, 0.72, 0], 0.1, hex('#5b6068'), 3); b.tube([0.95, 0.88, 0], [0.5, 0.35, 0], 0.03, BLACK, 3); b.tube([0.95, 0.88, 0], [0.1, 0.72, 0], 0.028, BLACK, 3);
      [-1, 1].forEach(function (s) { b.tube([0, R, s * 0.09], [0.5, 0.42, s * 0.09], 0.022, BLACK, 3); b.tube([0.02, 0.36, s * 0.13], [-0.08, 0.72, s * 0.13], 0.025, CHROME, 3); b.tube([0.4, 0.3, s * 0.12], [0.4, 0.3, s * 0.3], 0.02, BLACK, 0, 6); b.ball([-0.36, 0.72, s * 0.17], 0.045, AMBER, s < 0 ? 12 : 13, null, 8); });
      b.tube([0.75, 0.32, 0.16], [-0.3, 0.36, 0.19], 0.045, CHROME, 3, 10); b.box(-0.4, 0.62, -0.05, -0.34, 0.74, 0.05, RED, 11); b.loft([[-0.42, 0.06, 0.6], [-0.15, 0.07, 0.68], [0.1, 0.06, 0.66]].map(function (q) { return [[q[0], q[2], q[1]], [q[0], q[2] + 0.02, 0], [q[0], q[2], -q[1]]]; }), c, 1, 1); b.box(-0.44, 0.44, -0.09, -0.42, 0.58, 0.09, hex('#f3d33c'), 0);
      /* the part that turns with the handlebar; origin on the steering axis (x = .98) */
      [-1, 1].forEach(function (s) { st.tube([wb - 0.98, R, s * 0.085], [0.0, 0.92, s * 0.075], 0.024, CHROME, 3); st.tube([-0.02, 1.0, 0], [-0.1, 1.06, s * 0.3], 0.014, CHROME, 3); st.tube([-0.1, 1.06, s * 0.3], [-0.16, 1.05, s * 0.42], 0.022, BLACK, 0); st.tube([-0.06, 1.05, s * 0.24], [-0.04, 1.24, s * 0.32], 0.007, BLACK, 0, 5); st.ball([-0.04, 1.28, s * 0.33], 0.07, BLACK, 0, [0.35, 0.65, 1], 8); st.ball([0.09, 0.84, s * 0.2], 0.04, AMBER, s < 0 ? 12 : 13, null, 8); });
      st.ball([0.09, 0.9, 0], 0.1, BLACK, 1, [0.8, 1, 1]); st.torus([0.165, 0.9, 0], [0, 1, 0], [0, 0, 1], 0.07, 0.008, CHROME, 3, 16, 5); for (var i = 0; i < 14; i++) { var a = i / 14 * 2 * PI, e = (i + 1) / 14 * 2 * PI; st.tri([0.175, 0.9, 0], [0.168, 0.9 + 0.068 * Math.cos(a), 0.068 * Math.sin(a)], [0.168, 0.9 + 0.068 * Math.cos(e), 0.068 * Math.sin(e)], HEAD, 10); }
      st.box(-0.06, 1.0, -0.09, 0.02, 1.06, 0.09, BLACK, 0); st.loft([[wb - 0.98 - 0.26, 0.05, 0.6], [wb - 0.98, 0.06, 0.66], [wb - 0.98 + 0.22, 0.05, 0.56]].map(function (q) { return [[q[0], q[2] - 0.05, q[1]], [q[0], q[2], 0], [q[0], q[2] - 0.05, -q[1]]]; }), c, 1, 1);
      /* rider */
      rd.loft([[0.12, 0.86, 0.15, 0.11], [0.15, 1.05, 0.17, 0.12], [0.24, 1.3, 0.21, 0.13], [0.28, 1.42, 0.16, 0.1], [0.29, 1.47, 0.06, 0.06]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var t = i / 12 * 2 * PI; o.push([q[0] + q[3] * Math.sin(t), q[1], q[2] * Math.cos(t)]); } return o; }), vest, 0);
      [-1, 1].forEach(function (s) { rd.tube([0.18, 0.86, s * 0.1], [0.62, 0.78, s * 0.2], 0.085, jean, 0, 8, 0.065); rd.tube([0.62, 0.78, s * 0.2], [0.42, 0.36, s * 0.2], 0.065, jean, 0, 8, 0.05); rd.ball([0.47, 0.32, s * 0.2], 0.075, BLACK, 0, [1.7, 0.6, 0.7], 8); rd.tube([0.27, 1.36, s * 0.2], [0.52, 1.12, s * 0.34], 0.055, vest, 0, 8, 0.045); rd.tube([0.52, 1.12, s * 0.34], [0.82, 1.07, s * 0.38], 0.045, skin, 0, 8, 0.035); });
      rd.ball([0.33, 1.62, 0], 0.145, hex('#eef0f3'), 1, [1.1, 1.05, 0.95], 14); rd.box(0.42, 1.57, -0.1, 0.49, 1.67, 0.1, BLACK, 2);
      return { body: b, glass: null, rider: rd, steer: st, axis: 0.98, wheel: wheel(R, 0.11, 6), wr: R, wz: 0, moto: 1, eye: [0.3, 1.62, 0], sw: null };
    }
  };
  /* what the driver sees inside: dashboard, doors, steering wheel */
  function cabin(k, v) {
    if (k.moto) return null; var d = new Mesh(), D = hex('#23262c'), D2 = hex('#33373f'), W = k.cab, x = k.dash[0], y = k.dash[1], big = v.id !== 'car' && v.id !== 'auto', x2 = big ? v.wb + v.fo - 0.08 : 2.5, i;
    d.loft([-1, -0.96, -0.5, 0, 0.5, 0.96, 1].map(function (s, i) { var e = i === 0 || i === 6 ? 0.03 : 0; return [[x - 0.02, y - 0.42, W * s], [x - 0.1, y - 0.2 - e, W * s], [x - 0.07, y - 0.05 - e, W * s], [x, y - e, W * s], [x + 0.18, y + 0.02 - e, W * s], [x2, y + 0.005 - e, W * s], [x2, y - 0.42, W * s]]; }), D, 0);
    var z = k.sw[2]; d.loft([-0.2, -0.17, 0, 0.17, 0.2].map(function (s, i) { var h = i === 0 || i === 4 ? 0 : 0.055; return [[x - 0.06, y - 0.05, z + s], [x - 0.04, y + h, z + s], [x + 0.13, y + 0.012 + h * 0.8, z + s], [x + 0.16, y - 0.02, z + s]]; }), D2, 0);
    [-1, 1].forEach(function (s) { d.box(k.eye[0] - 0.9, y - 0.65, s * (W - 0.02), x + 0.1, y + (big ? -0.1 : 0.03), s * (W + 0.01), D, 0); d.box(k.eye[0] - 0.6, y - 0.12, s * (W - 0.07), k.eye[0] + 0.15, y - 0.07, s * (W - 0.01), D2, 0); });
    for (i = -1; i <= 1; i++) d.box(x - 0.108, y - 0.17, i * 0.16 + 0.1, x - 0.1, y - 0.11, i * 0.16 + 0.22, BLACK, 0);
    var w = new Mesh(), R = big ? 0.235 : 0.185; w.torus([0, 0, 0], [0, 0, 1], [0, 1, 0], R, 0.0155, BLACK, 1, 40, 8); w.ball([0.0, 0, 0], 0.062, D2, 0, [0.4, 0.9, 1.1], 12);
    [[0, 0, -1], [0, 0, 1], [0, -1, 0]].forEach(function (p) { w.tube([0, p[1] * 0.04, p[2] * 0.05], [0, p[1] * R, p[2] * R], 0.013, D2, 3, 6); }); w.box(-0.004, R - 0.02, -0.012, 0.02, R + 0.018, 0.012, hex('#e0402e'), 0);
    return { dash: d, wheel: w };
  }

  /* ---------- the place ---------- */
  var ROADP = hex('#f2f2ec'), YEL = hex('#f0c419'), KERB = hex('#b9bcc0');
  function heightAt(c) { var s = c.slope; if (!s) return function () { return 0; }; var h = s.b * s.up; return function (x) { return x <= 0 ? 0 : x < s.b ? x * s.up : x < s.top ? h : x < s.end ? h * (1 - (x - s.top) / (s.end - s.top)) : 0; }; }
  function strip(m, line, w, h, H, col, mat) { for (var i = 1; i < line.length; i++) { var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.max(1, Math.ceil(l / 4)); if (!H.flat && Math.abs(dx) > 1) n = Math.max(n, Math.ceil(l / 0.6)); var nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * 0.4, ey = dy / l * w * 0.4; for (var j = 0; j < n; j++) { var p = [a[0] + dx * j / n - (j ? 0 : ex), a[1] + dy * j / n - (j ? 0 : ey)], q = [a[0] + dx * (j + 1) / n + (j < n - 1 ? 0 : ex), a[1] + dy * (j + 1) / n + (j < n - 1 ? 0 : ey)]; m.quad([p[0] + nx, H(p[0]) + h, p[1] + ny], [q[0] + nx, H(q[0]) + h, q[1] + ny], [q[0] - nx, H(q[0]) + h, q[1] - ny], [p[0] - nx, H(p[0]) + h, p[1] - ny], col, mat); } } }
  function kerb(m, line, H) { for (var i = 1; i < line.length; i++) { var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * 0.09, ny = dx / l * 0.09, y = 0.13; var A = [a[0] + nx, 0, a[1] + ny], B = [b[0] + nx, 0, b[1] + ny], C = [b[0] - nx, 0, b[1] - ny], D = [a[0] - nx, 0, a[1] - ny], u = function (p) { return [p[0], y, p[2]]; }; m.quad(u(A), u(B), u(C), u(D), KERB, 0).quad(A, B, u(B), u(A), KERB, 0).quad(D, C, u(C), u(D), KERB, 0); } }
  function flatRect(m, r, h, H, col, mat) { var n = H.flat ? 1 : Math.max(1, Math.ceil(Math.abs(r[2] - r[0]) / 0.6)); for (var i = 0; i < n; i++) { var x1 = r[0] + (r[2] - r[0]) * i / n, x2 = r[0] + (r[2] - r[0]) * (i + 1) / n; m.quad([x1, H(x1) + h, r[1]], [x2, H(x2) + h, r[1]], [x2, H(x2) + h, r[3]], [x1, H(x1) + h, r[3]], col, mat); } }
  function arrow(m, a, H, col) { var c = Math.cos(a[2]), s = Math.sin(a[2]), k = a[3] || 1, p = function (f, r) { f *= k; r *= k; var x = a[0] + f * c - r * s, y = a[1] + f * s + r * c; return [x, H(x) + 0.018, y]; }; m.quad(p(-1.2, -0.12), p(0.3, -0.12), p(0.3, 0.12), p(-1.2, 0.12), col, 7).tri(p(0.25, -0.42), p(1.2, 0), p(0.25, 0.42), col, 7); }
  function tree(m, x, z, s, seed) { var g = [hex('#3f7a3a'), hex('#4c8a3e'), hex('#356b38')][seed % 3]; m.tube([x, 0, z], [x + 0.1 * s, 2.2 * s, z], 0.16 * s, hex('#6a4a32'), 0, 7, 0.1 * s); m.ball([x, 3.3 * s, z], 1.5 * s, g, 6, [1, 0.82, 1], 9); m.ball([x + 0.9 * s, 2.8 * s, z + 0.5 * s], 0.95 * s, g, 6, [1, 0.8, 1], 8); m.ball([x - 0.8 * s, 2.9 * s, z - 0.5 * s], 0.9 * s, g, 6, [1, 0.8, 1], 8); }
  function officer(m, x, z, h) {                                      /* the simulated examiner: a uniform of our own, no badge or insignia */
    var c = Math.cos(h), s = Math.sin(h), P = function (f, y, r) { return [x + f * c - r * s, y, z + f * s + r * c]; }, navy = hex('#26364f'), vest = hex('#d6e233'), skin = hex('#5d3b29');
    [-1, 1].forEach(function (k) { m.tube(P(0, 0.08, k * 0.1), P(0, 0.88, k * 0.09), 0.075, navy, 0, 8, 0.095); m.ball(P(0.06, 0.05, k * 0.1), 0.1, BLACK, 0, [1.2, 0.55, 1.2], 8); m.tube(P(0, 1.4, k * 0.2), P(0.05, 1.12, k * 0.27), 0.055, navy, 0, 7); m.tube(P(0.05, 1.12, k * 0.27), P(0.28, 1.14, k * 0.1), 0.045, navy, 0, 7, 0.035); m.ball(P(0.3, 1.14, k * 0.09), 0.045, skin, 0, null, 7); });
    var R = [[0.86, 0.17, 0.12], [1.05, 0.18, 0.125], [1.34, 0.22, 0.13], [1.46, 0.17, 0.1], [1.5, 0.07, 0.07]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var t = i / 12 * 2 * PI; o.push(P(q[2] * Math.sin(t), q[0], q[1] * Math.cos(t))); } return o; }); m.loft(R, function (i) { return i === 1 ? WHITE : vest; }, 0);
    m.tube(P(0, 1.48, 0), P(0, 1.56, 0), 0.055, skin, 0, 8); m.ball(P(0.01, 1.66, 0), 0.115, skin, 0, [1, 1.15, 0.95], 12); m.ball(P(0, 1.75, 0), 0.125, navy, 0, [1.05, 0.5, 1.05], 12); m.box(x - 0.001, 0, z - 0.001, x, 0.001, z, BLACK, 0);
    m.quad(P(0.3, 1.05, -0.12), P(0.3, 1.05, 0.12), P(0.42, 1.22, 0.12), P(0.42, 1.22, -0.12), hex('#dfe6ee'), 3);
  }
  function place(c, v) {
    var o = new Mesh(), H = heightAt(c), b = c.view, i, pad = [b[0] - 5, b[1] - 5, b[2] + 5, b[3] + 5], cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, blobs = []; H.flat = !c.slope;
    var R = 150; o.quad([cx - R, -0.03, cz - R], [cx + R, -0.03, cz - R], [cx + R, -0.03, cz + R], [cx - R, -0.03, cz + R], hex('#7d9a5b'), 5);
    o.quad([pad[0], 0, pad[1]], [pad[2], 0, pad[1]], [pad[2], 0, pad[3]], [pad[0], 0, pad[3]], hex('#6f7378'), 4);
    kerb(o, [[pad[0], pad[1]], [pad[2], pad[1]], [pad[2], pad[3]], [pad[0], pad[3]], [pad[0], pad[1]]], H);
    if (c.slope) { var s = c.slope, w = Math.abs(c.bars[0][1]) + 0.35, n = 60, wall = hex('#c2bdb2'); for (i = 0; i < n; i++) { var x1 = s.end * i / n, x2 = s.end * (i + 1) / n, h1 = H(x1), h2 = H(x2); o.quad([x1, h1 + 0.004, -w], [x2, h2 + 0.004, -w], [x2, h2 + 0.004, w], [x1, h1 + 0.004, w], hex('#777b80'), 4); [-1, 1].forEach(function (k) { o.quad([x1, 0, w * k], [x2, 0, w * k], [x2, h2 + 0.35, w * k], [x1, h1 + 0.35, w * k], wall, 0); o.quad([x1, h1 + 0.35, w * k], [x2, h2 + 0.35, w * k], [x2, h2 + 0.35, (w + 0.2) * k], [x1, h1 + 0.35, (w + 0.2) * k], hex('#d8d4ca'), 0); o.quad([x1, 0, (w + 0.2) * k], [x2, 0, (w + 0.2) * k], [x2, h2 + 0.35, (w + 0.2) * k], [x1, h1 + 0.35, (w + 0.2) * k], wall, 0); }); } }
    (c.lines || []).forEach(function (l) { if (l.k === 'kerb') return kerb(o, l.p, H); strip(o, l.p, l.k === 'sensor' ? 0.3 : l.k === 'bar' ? 0.25 : v.moto ? 0.09 : 0.13, l.k === 'sensor' ? 0.012 : 0.015, H, l.k === 'sensor' ? YEL : ROADP, 7); });
    (c.bars || []).forEach(function (r) { flatRect(o, r, 0.02, H, ROADP, 7); });
    (c.arrows || []).forEach(function (a) { arrow(o, v.moto ? [a[0], a[1], a[2], 0.55] : a, H, ROADP); });
    if (c.island) { var g = [], k = 40; for (i = 0; i < k; i++) { var t = i / k * 2 * PI, u = (i + 1) / k * 2 * PI, r = c.island - 0.1; o.tri([0, 0.5, 0], [r * Math.cos(t), 0.13, r * Math.sin(t)], [r * Math.cos(u), 0.13, r * Math.sin(u)], hex('#6f9a4e'), 5); } for (i = 0; i < 9; i++) { var q = i / 9 * 2 * PI; o.ball([2.6 * Math.cos(q), 0.55, 2.6 * Math.sin(q)], 0.55, i % 2 ? hex('#b8403a') : hex('#4c8a3e'), 6, [1, 0.8, 1], 8); } o.tube([0, 0.3, 0], [0, 5, 0], 0.07, CHROME, 3, 8); }
    (c.walls || []).forEach(function (l) { var a = l.p[0], b2 = l.p[1], L = Math.abs(b2[1] - a[1]), n = Math.max(3, Math.round(L / 0.5)), sg = b2[1] > a[1] ? 1 : -1; for (i = 0; i < n; i++) { var z1 = a[1] + sg * L * i / n, z2 = a[1] + sg * L * (i + 1) / n; [[0.72, 0.9], [0.34, 0.5]].forEach(function (y) { o.box(-0.035 + a[0], y[0], z1, a[0] + 0.035, y[1], z2, i % 2 ? WHITE : hex('#d02a2a'), 1); }); } for (i = 0; i <= 2; i++) { var z = a[1] + sg * L * i / 2; o.tube([a[0], 0, z], [a[0], 0.98, z], 0.04, hex('#55595f'), 3, 7); o.box(a[0] - 0.22, 0, z - 0.05, a[0] + 0.22, 0.05, z + 0.05, BLACK, 0); } blobs.push([a[0] + 0.25, a[1] + sg * L / 2 + 0.1, 0.3, L / 2]); });
    (c.cones || []).forEach(function (p) { o.box(p[0] - 0.16, 0, p[1] - 0.16, p[0] + 0.16, 0.03, p[1] + 0.16, BLACK, 0); o.tube([p[0], 0.03, p[1]], [p[0], 0.2, p[1]], 0.12, hex('#ee5a16'), 0, 14, 0.09); o.tube([p[0], 0.2, p[1]], [p[0], 0.32, p[1]], 0.09, WHITE, 0, 14, 0.065); o.tube([p[0], 0.32, p[1]], [p[0], 0.5, p[1]], 0.065, hex('#ee5a16'), 0, 14, 0.025); blobs.push([p[0] + 0.1, p[1] + 0.05, 0.28, 0.2]); });
    /* flags at the start and the finish */
    (c.labels || []).forEach(function (l) { if (l[2] !== 'START' && l[2] !== 'FINISH') return; var col = l[2] === 'START' ? hex('#1f9d55') : hex('#d02a2a'); o.tube([l[0], 0, l[1]], [l[0], 2.4, l[1]], 0.035, WHITE, 3, 8); for (i = 0; i < 4; i++) { var y = [0, 0.06, -0.05, 0.05, 0]; o.quad([l[0] + i * 0.22, 1.75 + y[i], l[1]], [l[0] + (i + 1) * 0.22, 1.75 + y[i + 1], l[1]], [l[0] + (i + 1) * 0.22, 2.35 + y[i + 1], l[1]], [l[0] + i * 0.22, 2.35 + y[i], l[1]], l[2] === 'FINISH' && i % 2 ? WHITE : col, 0); } });
    /* around: fence, trees, the centre's building, hills. Decoration only, not a survey of Busanza */
    var f = [pad[0] - 9, pad[1] - 9, pad[2] + 9, pad[3] + 9], wc = hex('#cfc3a8'); [[f[0], f[1], f[2], f[1]], [f[2], f[1], f[2], f[3]], [f[0], f[3], f[2], f[3]], [f[0], f[1], f[0], f[3]]].forEach(function (e) { var ho = e[1] === e[3]; o.box(e[0] - (ho ? 0 : 0.12), 0, e[1] - (ho ? 0.12 : 0), e[2] + (ho ? 0 : 0.12), 1.5, e[3] + (ho ? 0.12 : 0), wc, 0); o.box(e[0] - (ho ? 0 : 0.2), 1.5, e[1] - (ho ? 0.2 : 0), e[2] + (ho ? 0 : 0.2), 1.62, e[3] + (ho ? 0.2 : 0), hex('#8f4a33'), 0); });
    var sd = 7; function rnd() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    for (i = 0; i < 26; i++) { var side = i % 4, tt = rnd(), x = side < 2 ? f[0] + (f[2] - f[0]) * tt : side === 2 ? f[0] - 3 - rnd() * 8 : f[2] + 3 + rnd() * 8, z = side === 0 ? f[1] - 3 - rnd() * 8 : side === 1 ? f[3] + 3 + rnd() * 8 : f[1] + (f[3] - f[1]) * tt; tree(o, x, z, 0.9 + rnd() * 0.8, i); }
    for (i = 0; i < 6; i++) { var tx = pad[0] + (pad[2] - pad[0]) * (i + 0.5) / 6, tz = pad[1] - 5; if (Math.abs(tx - cx) > 9) { tree(o, tx, tz, 0.75, i); blobs.push([tx + 0.5, tz + 0.3, 1.4, 1.1]); } }
    var bx = cx - 6, bz = f[1] - 9, wl = hex('#eadfca'), rf = hex('#a5462f'); o.box(bx, 0, bz, bx + 18, 3.4, bz + 7, wl, 0); o.quad([bx - 0.6, 3.35, bz + 7.6], [bx + 18.6, 3.35, bz + 7.6], [bx + 18.6, 5.2, bz + 3.5], [bx - 0.6, 5.2, bz + 3.5], rf, 0); o.quad([bx - 0.6, 3.35, bz - 0.6], [bx + 18.6, 3.35, bz - 0.6], [bx + 18.6, 5.2, bz + 3.5], [bx - 0.6, 5.2, bz + 3.5], rf, 0); for (i = 0; i < 7; i++) if (i === 3) o.box(bx + 1 + i * 2.4, 0, bz + 7, bx + 2.4 + i * 2.4, 2.3, bz + 7.05, hex('#5a3a28'), 0); else o.box(bx + 1 + i * 2.4, 1, bz + 7, bx + 2.5 + i * 2.4, 2.4, bz + 7.05, hex('#3d5568'), 3);
    for (i = 0; i < 40; i++) { var a1 = i / 40 * 2 * PI, a2 = (i + 1) / 40 * 2 * PI, hh = function (q) { return 13 + 7 * Math.sin(q * 3 + 1) + 5 * Math.sin(q * 5 + 2.2) + 2.5 * Math.sin(q * 11); }, p1 = [cx + 135 * Math.cos(a1), -1, cz + 135 * Math.sin(a1)], p2 = [cx + 135 * Math.cos(a2), -1, cz + 135 * Math.sin(a2)]; o.quad(p1, p2, [cx + 148 * Math.cos(a2), hh(a2 % (2 * PI)), cz + 148 * Math.sin(a2)], [cx + 148 * Math.cos(a1), hh(a1), cz + 148 * Math.sin(a1)], hex('#5f8560'), 0); }
    var ox = Math.min(pad[2] - 2, Math.max(pad[0] + 2, c.start.x + v.L * 0.6 + 2.5)), oz = c.start.y - Math.max(2.6, v.W + 1.5); if (c.id === 'round') { ox = c.start.x + 6.5; oz = c.start.y - 5; } if (c.id === 'eight') { ox = 1.2; oz = 8.9; } officer(o, ox, oz, Math.atan2(c.start.y - oz, c.start.x + 1 - ox)); blobs.push([ox + 0.15, oz + 0.1, 0.34, 0.26]);
    return { mesh: o, H: H, blobs: blobs, off: [ox, oz] };
  }

  /* ---------- matrices (column major) ---------- */
  function mm(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(fov, as, n, f) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / as; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function look(e, t, up) { var z = unit(subt(e, t)), x = unit(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
  function basis(p, f, u, r) { return new Float32Array([f[0], f[1], f[2], 0, u[0], u[1], u[2], 0, r[0], r[1], r[2], 0, p[0], p[1], p[2], 1]); }
  function tr(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  var ID = tr(0, 0, 0), SUN = unit([-0.42, 0.8, 0.36]);
  function xf(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }

  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float m;uniform mat4 M,VP;uniform vec4 pl;uniform vec3 sun;uniform float sh;varying vec3 w,N,C;varying float T;void main(){vec4 q=M*vec4(p,1.);if(sh>.5){float h=dot(q.xyz,pl.xyz)-pl.w;q.xyz-=sun*(h/dot(sun,pl.xyz));q.xyz+=pl.xyz*.022;}w=q.xyz;N=mat3(M)*n;C=c;T=m;gl_Position=VP*q;}';
  var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 w,N,C;varying float T;uniform vec3 eye,sun,sky;uniform float sh,A,lp[5],fg;uniform vec4 tint;float H(vec2 p){p=mod(p,97.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float Z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}' +
    'void main(){if(sh>.5){gl_FragColor=vec4(.05,.06,.09,A);return;}if(tint.a>0.){gl_FragColor=tint;return;}vec3 v=eye-w;float d=length(v);v/=d;vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 c=C*C;float a=1.,L=max(dot(n,sun),0.),near=clamp(1.-d/45.,0.,1.);' +
    'if(T>3.5&&T<4.5){float g=Z(w.xz*.55)*.5+Z(w.xz*2.3)*.25;float s=mix(.5,H(floor(w.xz*42.)),near*.8);c*=.62+g*.35+s*.24;}else if(T>4.5&&T<5.5){float g=Z(w.xz*.18)*.5+Z(w.xz*1.7)*.35+mix(.5,Z(w.xz*11.),near)*.35;c*=.45+g*.85;c.r*=.9+Z(w.xz*.3)*.35;}else if(T>5.5&&T<6.5){float g=Z(w.xy*3.1+w.z*2.3);c*=.55+g*.8;}else if(T>6.5&&T<7.5){c*=.72+.28*Z(w.xz*7.);}' +
    'vec3 amb=mix(vec3(.26,.25,.21),vec3(.46,.53,.63),n.y*.5+.5);vec3 o=c*(amb+vec3(1.22,1.13,.96)*L);vec3 h=normalize(v+sun);' +
    'if(T>.5&&T<1.5){float f=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 e=mix(vec3(.30,.33,.30),sky,smoothstep(-.15,.35,r.y));o+=e*(.05+.42*f)+vec3(1.)*pow(max(dot(n,h),0.),90.)*.9;}' +
    'else if(T>1.5&&T<2.5){vec3 r=reflect(-v,n);float f=.12+.6*pow(1.-max(dot(n,v),0.),3.);o=mix(c*.6,mix(vec3(.25,.3,.28),sky,smoothstep(-.1,.4,r.y)),f)+vec3(1.)*pow(max(dot(n,h),0.),120.);a=.80;}' +
    'else if(T>2.5&&T<3.5){o+=vec3(1.)*pow(max(dot(n,h),0.),40.)*.55+sky*.08;}' +
    'if(T>9.5){float k=T<10.5?lp[0]:T<11.5?lp[1]:T<12.5?lp[2]:T<13.5?lp[3]:lp[4];vec3 g=T<10.5?vec3(1.,.98,.88):T<11.5?vec3(1.,.10,.06):T<13.5?vec3(1.,.55,.05):vec3(1.);o=mix(o*.9+vec3(.03),g*1.25,k);}' +
    'o=mix(o,sky*sky,clamp((d-55.)/fg,0.,.72));o=sqrt(o);gl_FragColor=vec4(o,a*A);}';

  function create(cv) {
    var gl = null, S = { ok: false, cam: 'chase', zoom: 1, yaw: 0, lookT: 0, low: false }, B = {}, P = {}, prog, course, veh, K, pl, box, cams = { t: 1 }, last = {}, lost = false, spin = 0;
    try { var at = { antialias: true, stencil: true, alpha: false, powerPreference: 'default' }; gl = window.Ground3D.off ? null : cv.getContext('webgl', at) || cv.getContext('experimental-webgl', at); } catch (e) { gl = null; }
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    function init() { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(prog); ['M', 'VP', 'pl', 'sun', 'sh', 'eye', 'sky', 'A', 'lp', 'fg', 'tint'].forEach(function (k) { P[k] = gl.getUniformLocation(prog, k); }); ['p', 'n', 'c', 'm'].forEach(function (k) { P['a' + k] = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(P['a' + k]); }); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform3fv(P.sun, SUN); }
    if (gl) { try { init(); S.ok = true; } catch (e) { gl = null; } }
    var g2 = gl ? null : cv.getContext('2d');
    if (gl) { cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', function () { init(); lost = false; B = {}; if (course) S.load(course, veh.id); }); }
    function up(name, mesh) { if (B[name]) gl.deleteBuffer(B[name].b); if (!mesh) { B[name] = null; return; } var d = mesh.data ? mesh.data() : mesh, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); B[name] = { b: b, n: d.length / 10 }; }
    function dr(name, M) { var b = B[name]; if (!b) return; gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.vertexAttribPointer(P.ap, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(P.an, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(P.ac, 3, gl.FLOAT, false, 40, 24); gl.vertexAttribPointer(P.am, 1, gl.FLOAT, false, 40, 36); gl.uniformMatrix4fv(P.M, false, M || ID); gl.drawArrays(gl.TRIANGLES, 0, b.n); }
    S.load = function (c, type) {
      course = c; veh = V().VEH[type]; cams = { t: 1 }; last = {}; spin = 0; if (!gl) return;
      var same = S.vt === type && B.body; pl = place(c, veh); up('place', pl.mesh);
      var bl = new Mesh(); pl.blobs.forEach(function (q) { for (var i = 0; i < 16; i++) { var a = i / 16 * 2 * PI, b = (i + 1) / 16 * 2 * PI; bl.tri([q[0], 0.024, q[1]], [q[0] + q[2] * Math.cos(a), 0.024, q[1] + q[3] * Math.sin(a)], [q[0] + q[2] * Math.cos(b), 0.024, q[1] + q[3] * Math.sin(b)], BLACK, 0); } }); up('blobs', bl.t.length ? bl : null);
      if (!same) { K = MAKE[type](veh); up('body', K.body); up('glass', K.glass); up('ext', K.ext); up('wheel', K.wheel); up('rider', K.rider); up('steer', K.steer); var k = cabin(K, veh); up('dash', k && k.dash); up('sw', k && k.wheel); S.vt = type; }
      if (c.id === 'round' && !B.npc) { var n = carMesh(V().VEH.car, '#8a939e'); up('npc', n.body); up('npcg', n.glass); up('npce', n.ext); up('npcw', n.wheel); }
      var z = new Mesh(); (c.zones || (c.zone ? [c.zone] : [])).forEach(function (q) { var H = pl.H; for (var i = 0; i < 10; i++) { var x1 = q[0][0] + (q[2][0] - q[0][0]) * i / 10, x2 = q[0][0] + (q[2][0] - q[0][0]) * (i + 1) / 10; z.quad([x1, H(x1) + 0.028, q[0][1]], [x2, H(x2) + 0.028, q[0][1]], [x2, H(x2) + 0.028, q[2][1]], [x1, H(x1) + 0.028, q[2][1]], YEL, 0); } }); up('zone', z.t.length ? z : null); S.guide(null);
    };
    /* a ribbon on the ground: the way to take */
    S.guide = function (pts, rev) { S.gp = pts; if (!gl) return; if (!pts || pts.length < 2) { up('guide', null); return; } var m = new Mesh(), H = pl.H, w = veh.moto ? 0.1 : 0.22, i; for (i = 0; i < pts.length - 2; i += 4) { var a = pts[i], b = pts[Math.min(pts.length - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 0.05) continue; var nx = -dy / l * w, ny = dx / l * w; m.tri([a[0] + nx, H(a[0]) + 0.034, a[1] + ny], [b[0], H(b[0]) + 0.034, b[1]], [a[0] - nx, H(a[0]) + 0.034, a[1] - ny], YEL, 0); } up('guide', m.t.length ? m : null); S.rev = rev; };
    function pose(s) { var H = pl.H, c = Math.cos(s.h), n = Math.sin(s.h), y1 = H(s.x), y2 = H(s.x + c * veh.wb), f = unit([c, (y2 - y1) / veh.wb, n]), r = [-n, 0, c], u = cross(r, f); if (veh.moto) { var l = Math.max(-0.5, Math.min(0.5, s.v * s.v * Math.tan(s.steer * veh.max * PI / 180) / veh.wb / 9.81)); if (s.foot) l = -0.09; last.lean = last.lean == null ? l : last.lean + (l - last.lean) * 0.15; var a = last.lean, r2 = add(mul(r, Math.cos(a)), mul(u, -Math.sin(a))); u = add(mul(u, Math.cos(a)), mul(r, Math.sin(a))); r = r2; } else { var pt = Math.max(-0.03, Math.min(0.03, -(s.a || 0) * 0.005)); if (Math.abs(s.v) < 0.05) pt = 0; last.pt = (last.pt || 0) + (pt - (last.pt || 0)) * 0.12; var f2 = add(mul(f, Math.cos(last.pt)), mul(u, -Math.sin(last.pt))); u = cross(r, f2); last.fr = [f, cross(r, f)]; f = f2; } return { p: [s.x, y1, s.y], f: f, u: u, r: r, n: cross([-n, 0, c], unit([c, (y2 - y1) / veh.wb, n])) }; }
    function wheels(s, M0, npc) {
      if (!s) { [[0, -1], [0, 1], [2.55, -1], [2.55, 1]].forEach(function (q) { dr('npcw', mm(M0, mm(tr(q[0], 0.31, q[1] * 0.76), rz(-npc)))); }); return; }
      var a = s.steer * veh.max * PI / 180;
      if (K.moto) { dr('wheel', mm(M0, mm(tr(0, K.wr, 0), rz(-spin)))); var st = mm(M0, mm(tr(K.axis, 0, 0), ry(-a))); dr('steer', st); dr('wheel', mm(st, mm(tr(veh.wb - K.axis, K.wr, 0), rz(-spin)))); return; }
      [-1, 1].forEach(function (k) { dr('wheel', mm(M0, mm(tr(0, K.wr, k * K.wz), rz(-spin)))); dr('wheel', mm(M0, mm(tr(veh.wb, K.wr, k * K.wz), mm(ry(-a), rz(-spin))))); if (veh.wb > 3.8) dr('wheel', mm(M0, mm(tr(0, K.wr, k * (K.wz - 0.32)), rz(-spin)))); });
    }
    var sky = hex('#bcd6ec');
    function scene(s, o, VP, eye, inside, mirror) {
      gl.uniformMatrix4fv(P.VP, false, VP); gl.uniform3fv(P.eye, eye); gl.uniform3fv(P.sky, sky); gl.uniform1f(P.fg, 110); gl.uniform1f(P.sh, 0); gl.uniform1f(P.A, 1); gl.uniform4f(P.tint, 0, 0, 0, 0);
      var bl = (o.time * 1.45 % 1) < 0.55, L = [o.lights ? 1 : 0, s.brake > 0.05 ? 1 : o.lights ? 0.35 : 0, (s.left || s.haz) && bl ? 1 : 0, (s.right || s.haz) && bl ? 1 : 0, s.gear === 'R' ? 1 : 0]; S.blink = bl;
      gl.uniform1fv(P.lp, new Float32Array([0, 0, 0, 0, 0])); dr('place');
      gl.enable(gl.BLEND); gl.depthMask(false);
      if (o.guide && B.zone) { gl.uniform4f(P.tint, 1, 0.8, 0.1, 0.16 + 0.12 * Math.sin(o.time * 3.4)); dr('zone'); }
      if (o.guide && B.guide) { gl.uniform4f(P.tint, S.rev ? 0.2 : 0.1, S.rev ? 0.65 : 0.85, S.rev ? 1 : 0.45, 0.75); dr('guide'); }
      gl.uniform4f(P.tint, 0.04, 0.05, 0.08, 0.3); dr('blobs'); gl.uniform4f(P.tint, 0, 0, 0, 0);
      /* the vehicle's own shadow, once per point */
      var p = o.pose, M = basis(p.p, p.f, p.u, p.r); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.uniform1f(P.sh, 1); gl.uniform1f(P.A, 0.42); gl.uniform4f(P.pl, p.n[0], p.n[1], p.n[2], dot(p.n, p.p));
      dr('body', M); dr('ext', M); if (K.moto) { dr('rider', M); } wheels(s, M); if (o.npc) { var n = o.npc, Mn = basis([n.x, 0, n.y], [Math.cos(n.h), 0, Math.sin(n.h)], [0, 1, 0], [-Math.sin(n.h), 0, Math.cos(n.h)]); gl.uniform4f(P.pl, 0, 1, 0, 0); dr('npc', Mn); }
      gl.disable(gl.STENCIL_TEST); gl.uniform1f(P.sh, 0); gl.uniform1f(P.A, 1); gl.depthMask(true); gl.disable(gl.BLEND);
      if (o.npc) { gl.uniform1fv(P.lp, new Float32Array([0, 0, 0, n.out || n.a < 1.2 && bl ? 1 : 0, 0])); dr('npc', Mn); dr('npce', Mn); wheels(null, Mn, o.time * 14); gl.enable(gl.BLEND); dr('npcg', Mn); gl.disable(gl.BLEND); }
      gl.uniform1fv(P.lp, new Float32Array(L));
      dr('body', M); wheels(s, M); if (K.moto && !inside) dr('rider', M); if (!inside) dr('ext', M);
      if (inside && !mirror && B.dash) { dr('dash', M); dr('sw', mm(M, mm(tr(K.sw[0], K.sw[1], K.sw[2]), mm(rz(veh.wb > 3.8 ? -0.75 : -0.42), rx(s.steer * 2.6 * PI * (veh.wb > 3.8 ? 1.2 : 1) * 0.6))))); }
      if (!inside || mirror) { gl.enable(gl.BLEND); dr('glass', M); gl.disable(gl.BLEND); }
      /* what touched the line, or the wrong place, shown in red */
      if (o.hot) { gl.enable(gl.BLEND); gl.uniform4f(P.tint, 1, 0.1, 0.1, 0.35 + 0.3 * Math.sin(o.time * 9)); dr('body', M); gl.uniform4f(P.tint, 0, 0, 0, 0); gl.disable(gl.BLEND); }
    }
    function cam(name, s, p, as) {
      var L = veh.L, f = [Math.cos(s.h), 0, Math.sin(s.h)], mid = add(p.p, mul(f, veh.wb / 2)), z = S.zoom, port = as < 1 ? Math.min(1.5, 1 / as) : 1;
      if (name === 'driver') { var M = basis(p.p, p.f, p.u, p.r), e = xf(M, K.eye), y = S.yawNow || 0, d = add(mul(p.f, Math.cos(y)), mul(p.r, Math.sin(y))), dn = K.moto ? -0.3 : veh.wb > 3.8 ? -0.2 : -0.07; if (as < 1.15) dn += K.moto ? 0.06 : 0.13; if (Math.abs(y) > 2) { e = xf(M, [K.eye[0] - (veh.wb > 3.8 ? 0 : 0.25), K.eye[1] + 0.05, K.eye[2] * 0.2]); dn = -0.16; } return { e: e, t: add(e, add(d, [0, dn, 0])), u: p.u, fov: (as < 1.2 ? 1.12 : as < 1.7 ? 0.98 : 0.86) }; }
      if (name === 'top') { var h = (L * 2.4 + 11) * z * Math.min(1.7, Math.max(1, 1.15 / as)); return { e: add(mid, [0, h, h * 0.02]), t: mid, u: [0, 0, -1], fov: 0.85 }; }
      if (name === 'side') { var b = course.view, o = S.obs = S.obs || [0, 0, 0]; o[0] = Math.max(b[0], Math.min(b[2], mid[0] * 0.75 + (b[0] + b[2]) / 2 * 0.25)); o[1] = 3.4 + L * 0.16; o[2] = b[3] + 4.5; var dd = len(subt(o, mid)); return { e: o.slice(), t: add(mid, [0, 0.7, 0]), u: [0, 1, 0], fov: Math.max(0.28, Math.min(1.1, L * 2.7 * z * port / dd)) }; }
      var back = (L * 0.95 + 3.4) * z * (veh.moto ? 0.75 : 1), hy = (L * 0.32 + 1.5) * Math.sqrt(z); if (last.ch == null) last.ch = s.h; var dh = s.h - last.ch; while (dh > PI) dh -= 2 * PI; while (dh < -PI) dh += 2 * PI; last.ch += dh * 0.07; var g = [Math.cos(last.ch + (S.yawNow || 0)), 0, Math.sin(last.ch + (S.yawNow || 0))];
      return { e: add(add(mid, mul(g, -back)), [0, hy, 0]), t: add(add(mid, mul(g, L * 0.35)), [0, 0.7, 0]), u: [0, 1, 0], fov: as < 1.2 ? 1.0 : 0.85 };
    }
    S.set = function (n) { if (S.cam === n) return; cams.from = cams.now; cams.t = 0; S.cam = n; };
    S.size = function () { var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, S.low ? 1 : 2), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } S.r = r; S.d = d; };
    S.draw = function (s, o) {
      if (!course || lost || !cv.width) return; o = o || {}; o.time = o.time || 0;
      if (!gl) return flat(s, o);
      var W = cv.width, H = cv.height, as = W / H, dt = Math.min(0.1, o.dt || 0.016); spin += s.v * dt / K.wr; S.yawNow = (S.yawNow || 0) + (S.yaw - (S.yawNow || 0)) * Math.min(1, dt * 7);
      var p = o.pose = pose(s), c = cam(S.cam, s, p, as), inside = S.cam === 'driver';
      if (cams.from && cams.t < 1) { cams.t = Math.min(1, cams.t + dt / 0.55); var k = cams.t * cams.t * (3 - 2 * cams.t), a = cams.from, mx = function (x, y) { return add(mul(x, 1 - k), mul(y, k)); }; if (k < 0.96) { c = { e: mx(a.e, c.e), t: mx(a.t, c.t), u: unit(mx(a.u, c.u)), fov: a.fov + (c.fov - a.fov) * k }; inside = false; } }
      cams.now = c; gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      var VP = mm(persp(c.fov, as, inside ? 0.12 : 0.3, 330), look(c.e, c.t, c.u)); S.vp = VP; scene(s, o, VP, c.e, inside);
      if (inside && o.mirrors) o.mirrors.forEach(function (q, i) {      /* real mirrors: the scene drawn again, looking back */
        if (!q || S.low && (S.fr = (S.fr || 0) + 1) % 1) return; var x = Math.round(q.x * S.d), w = Math.round(q.w * S.d), h = Math.round(q.h * S.d), y = Math.round(H - (q.y + q.h) * S.d); if (w < 4) return;
        gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.viewport(x, y, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        var M = basis(p.p, p.f, p.u, p.r), side = q.side, e = side ? xf(M, [K.eye[0] + (veh.wb > 3.8 ? 0.95 : 0.95), K.eye[1] - (veh.wb > 3.8 ? 0 : 0.08), side * (veh.W / 2 + 0.18)]) : xf(M, K.moto ? [0.2, 1.5, 0.35] : [-veh.ro - 0.05, K.eye[1] + 0.05, 0]), d = add(mul(p.f, -1), add(mul(p.r, side * 0.13), [0, side ? -0.2 : -0.09, 0]));
        var pr = persp(side ? 0.72 : 0.5, w / h, 0.1, 330); pr[0] = -pr[0]; scene(s, o, mm(pr, look(e, add(e, d), p.u)), e, true, true); gl.disable(gl.SCISSOR_TEST); });
    };
    /* screen position (CSS pixels) of a point on the ground */
    S.spot = function (x, y, up_) { if (!gl) { var q = S.f2; return q ? [q.ox + x * q.k, q.oy + y * q.k] : null; } var m = S.vp; if (!m) return null; var h = pl.H(x) + (up_ || 0), w = m[3] * x + m[7] * h + m[11] * y + m[15]; if (w < 0.2) return null; return [((m[0] * x + m[4] * h + m[8] * y + m[12]) / w * 0.5 + 0.5) * S.r.width, (0.5 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / w * 0.5) * S.r.height]; };
    /* no WebGL: the same ground from above */
    function flat(s, o) {
      var g = g2, d = S.d, W = cv.width / d, H = cv.height / d, k = Math.min(W, H) / (veh.L * 2.2 + 10) / S.zoom, ox = W / 2 - s.x * k, oy = H / 2 - s.y * k; S.f2 = { k: k, ox: ox, oy: oy }; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#7f9a62'; g.fillRect(0, 0, W, H); g.translate(ox, oy); g.scale(k, k); var b = course.view; g.fillStyle = '#6a6e74'; g.fillRect(b[0] - 5, b[1] - 5, b[2] - b[0] + 10, b[3] - b[1] + 10);
      if (course.slope) { g.fillStyle = '#878b90'; var w = Math.abs(course.bars[0][1]); g.fillRect(0, -w, course.slope.end, 2 * w); } if (o.guide && course.zone) { var z = course.zone; g.fillStyle = 'rgba(255,205,40,.35)'; g.fillRect(z[0][0], z[0][1], z[2][0] - z[0][0], z[2][1] - z[0][1]); }
      function ln(p, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
      (course.lines || []).forEach(function (l) { ln(l.p, l.k === 'sensor' ? 0.3 : 0.14, l.k === 'sensor' ? '#f0c419' : l.k === 'kerb' ? '#c9ccd1' : '#fff'); }); (course.walls || []).forEach(function (l) { ln(l.p, 0.2, '#d02a2a'); }); g.fillStyle = '#fff'; (course.bars || []).forEach(function (r) { g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); }); (course.cones || []).forEach(function (p) { g.fillStyle = '#ee5a16'; g.beginPath(); g.arc(p[0], p[1], 0.18, 0, 7); g.fill(); }); if (o.guide && S.gp) ln(S.gp, 0.15, 'rgba(30,220,120,.8)');
      function veh_(x, y, h, v, col) { g.save(); g.translate(x, y); g.rotate(h); g.fillStyle = col; g.fillRect(-v.ro, -v.W / 2, v.L, v.W); g.fillStyle = '#1c2a36'; g.fillRect(v.wb * 0.75, -v.W * 0.4, v.L * 0.1, v.W * 0.8); g.restore(); }
      veh_(s.x, s.y, s.h, veh, o.hot ? '#ff3030' : PAINT[veh.id]); if (o.npc) veh_(o.npc.x, o.npc.y, o.npc.h, V().VEH.car, '#aab');
    }
    S.free = function () { if (gl) { var x = gl.getExtension('WEBGL_lose_context'); Object.keys(B).forEach(function (k) { if (B[k]) gl.deleteBuffer(B[k].b); }); if (x) x.loseContext(); } course = null; };
    S.tris = function () { var n = 0; Object.keys(B).forEach(function (k) { if (B[k]) n += B[k].n / 3; }); return n; };
    return S;
  }
  window.Ground3D = { create: create };
})();
