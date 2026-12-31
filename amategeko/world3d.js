/* world3d.js: turns one tile of the driving world (world.js) into meshes for ground3d.js. A tile is 200 m; ground3d asks for the
   near ones, one a picture, and forgets the far ones. Every layer is one buffer:
     tar asphalt, slabs, paint · green ground · med planted islands · props kerbs, paving, lamps, palms · bld houses · board signs · trees, shade, crowns
   Own shapes and colours in the manner of Kigali; no logos, no copied buildings. */
(function () {
  'use strict';
  var PI = Math.PI, K = Ground3D.kit, hex = K.hex, SUN = K.SUN, TREE = { 3: 3, 10: 0, 11: 1, 12: 2, 13: 3 };
  /* only when flora.webp cannot be had: royal palm, young palm, pine, conifer, wide tree and bush as the nearest kind of trees.webp */
  var PLANT = { 4: 1, 7: 1, 14: 2, 15: 2, 16: 0, 17: 3 };
  var ASPH = hex('#5b5c5e'), SLAB = hex('#a39c90'), WHITE = hex('#f1f0ea'), REDP = hex('#b5342c'), GR = hex('#77803f'), BRICK = hex('#b07a62'), EARTH = hex('#9a6a48'), CONC = hex('#b4b0a6'), STEEL = hex('#c3c7cb'), POLE = hex('#eceff1'), DARK = hex('#5d6266'), BLUE = hex('#2c5d9c'), HEAD = hex('#f2f3ee'), PILLAR = hex('#b46a4a'), STONE = hex('#a8947a'), GATE = [hex('#7c2f2a'), hex('#2f4b6e'), hex('#3b4a3a')];
  /* houses: [wall, roof, roof material (22 tiles, 23 iron, 0 flat), windows 0 small .. 1 wide] */
  var LOOK = [['#e6d9bf', '#a4553a', 22, 0], ['#d8c7a6', '#93492f', 22, 0], ['#c98f6b', '#7d8790', 23, 0], ['#e9e4d8', '#3f6b92', 23, 0], ['#efeae0', '#b9b5ab', 0, 0.7], ['#cfd6dc', '#a9aca9', 0, 1], ['#d9b48c', '#b5afa2', 0, 0.7], ['#b9593f', '#a8a49b', 0, 0.7], ['#efe9dc', '#b0492f', 22, 0], ['#b7765a', '#9c4a34', 22, 0], ['#d9a43c', '#a39f94', 0, 0.63], ['#e6dfcc', '#aaa79d', 0, 0.63], ['#c99aa8', '#a5a197', 0, 0.63], ['#7fa65a', '#a5a197', 0, 0.7], ['#dfe4e8', '#9ea3a6', 0, 1], ['#5f86b3', '#a0a4a8', 0, 0.7]].map(function (q) { return [hex(q[0]), hex(q[1]), q[2], q[3]]; });

  function Buf() { this.d = []; }
  Buf.prototype = {
    v: function (x, y, z, n, m, s, t, c, a) { this.d.push(x, y, z, n[0], n[1], n[2], m, s, t, c[0], c[1], c[2], a == null ? 1 : a); },
    tri: function (a, b, c, m, col, uv, al) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1, p = [a, b, c]; n = [n[0] / l, n[1] / l, n[2] / l]; for (var i = 0; i < 3; i++) this.v(p[i][0], p[i][1], p[i][2], n, m, uv ? uv[i][0] : p[i][0] + p[i][1] * Math.abs(n[0]), uv ? uv[i][1] : p[i][2], col, al); },
    quad: function (a, b, c, d, m, col, uv, al) { this.tri(a, b, c, m, col, uv && [uv[0], uv[1], uv[2]], al); this.tri(a, c, d, m, col, uv && [uv[0], uv[2], uv[3]], al); },
    tube: function (a, b, r, m, col, n, r2) { var d = K.unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = K.unit([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]), w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], P = []; r2 = r2 == null ? r : r2; for (var i = 0; i <= n; i++) { var c = Math.cos(i / n * 2 * PI), s = Math.sin(i / n * 2 * PI), o = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]; P.push([o, [a[0] + o[0] * r, a[1] + o[1] * r, a[2] + o[2] * r], [b[0] + o[0] * r2, b[1] + o[1] * r2, b[2] + o[2] * r2]]); }
      for (i = 0; i < n; i++) { var p = P[i], q = P[i + 1], self = this; [[p[1], p[0]], [q[1], q[0]], [q[2], q[0]], [p[1], p[0]], [q[2], q[0]], [p[2], p[0]]].forEach(function (e) { self.v(e[0][0], e[0][1], e[0][2], e[1], m, i / n, e[0][1], col); }); } },
    box: function (c, f, u, r, m, col) { var P = function (a, b, d) { return [c[0] + f[0] * a + u[0] * b + r[0] * d, c[1] + f[1] * a + u[1] * b + r[1] * d, c[2] + f[2] * a + u[2] * b + r[2] * d]; }, q = this; [[[1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]].forEach(function (e) { q.quad(P.apply(0, e[0]), P.apply(0, e[1]), P.apply(0, e[2]), P.apply(0, e[3]), m, col); }); },
    out: function () { var n = this.d.length / 13, b = K.vbuf(n), d = this.d; for (var i = 0; i < n; i++) { var k = i * 13; b.put(i, d[k], d[k + 1], d[k + 2], d[k + 3], d[k + 4], d[k + 5], d[k + 6] / 127, d[k + 7], d[k + 8], d[k + 9], d[k + 10], d[k + 11], d[k + 12]); } return n ? b : null; }
  };
  /* ear clipping for a simple outline */
  function ears(p) { var o = [], l = p.map(function (_, i) { return i; }), A = 0, g = 0; p.forEach(function (q, i) { var r = p[(i + 1) % p.length]; A += q[0] * r[1] - r[0] * q[1]; }); var sg = A > 0 ? 1 : -1, cr = function (a, b, c) { return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg; };
    while (l.length > 3 && g++ < 400) { var hit = false; for (var i = 0; i < l.length; i++) { var a = p[l[(i + l.length - 1) % l.length]], b = p[l[i]], c = p[l[(i + 1) % l.length]]; if (cr(a, b, c) <= 1e-6) continue; var clear = l.every(function (k) { var q = p[k]; return q === a || q === b || q === c || !(cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0); }); if (!clear) continue; o.push([a, b, c]); l.splice(i, 1); hit = true; break; } if (!hit) break; } if (l.length === 3) o.push(l.map(function (k) { return p[k]; })); return o; }
  function convex(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 0.02) continue; if (s && z * s < 0) return false; s = z; } return true; }
  function len(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }

  function house(o, q) {
    var L = LOOK[q.s % 16], p = q.p, n = p.length, top = q.z2 + q.f * 3.1 + (L[2] ? 0 : 0.5), i, s = 0, c = [0, 0], area = 0; p.forEach(function (e, k) { var r = p[(k + 1) % n]; c[0] += e[0] / n; c[1] += e[1] / n; area += e[0] * r[1] - r[0] * e[1]; }); area = Math.abs(area / 2);
    if (q.m === 1) return dome(o, q, c, Math.sqrt(area / PI));
    var glass = q.m ? 1 : L[3], wall = q.m === 2 ? hex('#e8e2d4') : q.m === 3 ? hex('#dfe3e6') : L[0];
    for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], l = len(a, b), z0 = q.z - 5, y0 = z0 - q.z2; o.quad([a[0], z0, a[1]], [b[0], z0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], 21, wall, [[s, y0], [s + l, y0], [s + l, top - q.z2], [s, top - q.z2]], glass); s += l; }
    var pitched = L[2] && convex(p) && n <= 8 && area < 520;
    if (!pitched) { var h = L[2] ? 0.12 : -0.35, col = L[1]; ears(p).forEach(function (t) { o.tri([t[0][0], top + h, t[0][1]], [t[1][0], top + h, t[1][1]], [t[2][0], top + h, t[2][1]], L[2] === 23 ? 23 : 0, col); }); return; }
    var big = p.map(function (e) { var d = len(e, c) || 1; return [c[0] + (e[0] - c[0]) * (1 + 0.6 / d), c[1] + (e[1] - c[1]) * (1 + 0.6 / d)]; }), E = function (e, y) { return [e[0], y, e[1]]; }, face = function (a, b, t) { var l = len(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], up = Math.max(0.5, len(m, t[0])); if (t.length === 1) o.tri(E(a, top - 0.1), E(b, top - 0.1), E(t[0], t.y), L[2], L[1], [[0, 0], [l, 0], [l / 2, up]]); else o.quad(E(a, top - 0.1), E(b, top - 0.1), E(t[1], t.y), E(t[0], t.y), L[2], L[1], [[0, 0], [l, 0], [l * 0.8, up], [l * 0.2, up]]); };
    if (n === 4) { var l1 = len(big[0], big[1]), l2 = len(big[1], big[2]), k = l1 >= l2 ? 0 : 1, w = Math.min(l1, l2), mid = function (i) { var a = big[i % 4], b = big[(i + 1) % 4]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, e1 = mid(k + 1), e2 = mid(k + 3), lg = len(e1, e2) || 1, t = Math.min(0.5, w * 0.5 / lg), r1 = [e1[0] + (e2[0] - e1[0]) * t, e1[1] + (e2[1] - e1[1]) * t], r2 = [e2[0] + (e1[0] - e2[0]) * t, e2[1] + (e1[1] - e2[1]) * t], y = top + Math.min(2.8, w * 0.24);
      var F = function (a, b, t) { t.y = y; face(a, b, t); }; F(big[k % 4], big[(k + 1) % 4], [r2, r1]); F(big[(k + 1) % 4], big[(k + 2) % 4], [r1]); F(big[(k + 2) % 4], big[(k + 3) % 4], [r1, r2]); F(big[(k + 3) % 4], big[k % 4], [r2]); return; }
    for (i = 0; i < n; i++) { var tp = [c]; tp.y = top + Math.min(2.6, Math.sqrt(area) * 0.17); face(big[i], big[(i + 1) % n], tp); }
  }
  /* the round hall of the convention centre, much simplified: rings that grow smaller, with coloured bands winding up */
  function dome(o, q, c, R) {
    var n = 40, m = 14, y0 = q.z2 + 6, h = R * 1.02, cols = [hex('#dfe5e8'), hex('#8fb7c9'), hex('#e8ecee'), hex('#5f93ad')], P = function (i, j) { var a = i / n * 2 * PI, t = j / m, r = R * Math.cos(t * PI / 2 * 0.93); return [c[0] + r * Math.cos(a), y0 + h * Math.sin(t * PI / 2), c[1] + r * Math.sin(a)]; };
    for (var i = 0; i < n; i++) { var a = P(i, 0), b = P(i + 1, 0); o.quad([a[0], q.z - 5, a[2]], [b[0], q.z - 5, b[2]], b, a, 21, hex('#dfe3e4'), [[i * 5, 0], [i * 5 + 5, 0], [i * 5 + 5, y0 - q.z2], [i * 5, y0 - q.z2]], 1); for (var j = 0; j < m; j++) { var k = (i + j * 2) % 10; o.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), 1, cols[k < 5 ? j % 2 * 2 : k < 7 ? 1 : 3]); } }
  }
  function lamp(o, q, y, two) { var c = Math.cos(q.a), s = Math.sin(q.a), P = function (r, h) { return [q.x - s * r, y + h, q.y + c * r]; }; o.tube(P(0, -0.2), P(0, 1.3), 0.11, 1, BLUE, 7); o.tube(P(0, 1.3), P(0, 8.6), 0.075, 1, POLE, 6, 0.05); (two ? [-1, 1] : [-1]).forEach(function (k) { o.tube(P(0, 8.5), P(k * 1.9, 9.15), 0.04, 1, POLE, 5); o.box(P(k * 2.2, 9.14), [c * 0.14, 0, s * 0.14], [0, 0.05, 0], [-s * 0.42, 0, c * 0.42], 1, HEAD); }); }
  /* the shade on the ground, where the sun throws it, and the crown for the view from above */
  function shadow(o, q, H, z, up, kd, y) { var sx = up ? -SUN[0] / SUN[1] * up : 0.2, sz = up ? -SUN[2] / SUN[1] * up : -0.2, R = K.CROWN[kd], U = [[R[0], R[3]], [R[2], R[3]], [R[2], R[1]], [R[0], R[1]]], e = [[-1, -1], [1, -1], [1, 1], [-1, 1]], C = e.map(function (e) { var a = q.x + sx + e[0] * z, b = q.y + sz + e[1] * z; return [a, H(a, b) + 0.16, b]; }), D = e.map(function (e) { return [q.x + e[0] * z, y + up + z, q.y + e[1] * z]; }); o.shade.quad(C[0], C[1], C[2], C[3], 0, [0, 0, 0], U); o.crowns.quad(D[0], D[1], D[2], D[3], 0, [1, 1, 1], U); }
  /* the wall of a compound: brick or stone, pillars, and at its end a gate */
  function wall(o, q, H) {
    var st = q.k === 7, l = q.p, h = st ? 1.5 : 1.9, m = st ? 25 : 27, col = st ? STONE : q.p[0][0] % 3 < 1 && q.p[0][0] > 0 ? hex('#e6dcc6') : PILLAR, s = 0; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], d = len(a, b); if (d < 0.05) continue; var c = (b[0] - a[0]) / d, e = (b[1] - a[1]) / d, y1 = H(a[0], a[1]), y2 = H(b[0], b[1]); [-0.1, 0.1].forEach(function (k) { o.quad([a[0] - e * k, y1 - 0.4, a[1] + c * k], [b[0] - e * k, y2 - 0.4, b[1] + c * k], [b[0] - e * k, y2 + h, b[1] + c * k], [a[0] - e * k, y1 + h, a[1] + c * k], m, col, [[s, 0], [s + d, 0], [s + d, h + 0.4], [s, h + 0.4]]); }); o.quad([a[0] + e * 0.15, y1 + h, a[1] - c * 0.15], [b[0] + e * 0.15, y2 + h, b[1] - c * 0.15], [b[0] - e * 0.15, y2 + h, b[1] + c * 0.15], [a[0] - e * 0.15, y1 + h, a[1] + c * 0.15], 8, CONC); o.box([a[0], y1 + h / 2, a[1]], [c * 0.19, 0, e * 0.19], [0, h / 2 + 0.16, 0], [-e * 0.19, 0, c * 0.19], 8, st ? CONC : PILLAR); s += d;
      if (i === l.length - 1 && d > 2) { var x = b[0] + c * 1.75, z = b[1] + e * 1.75, y = H(x, z); o.box([b[0], y2 + h / 2, b[1]], [c * 0.19, 0, e * 0.19], [0, h / 2 + 0.16, 0], [-e * 0.19, 0, c * 0.19], 8, st ? CONC : PILLAR); o.box([x, y + 0.95, z], [c * 1.55, 0, e * 1.55], [0, 0.95, 0], [-e * 0.03, 0, c * 0.03], 23, GATE[Math.abs(Math.round(x)) % 3]); } }
  }
  /* white plate with the name of the street, read from both sides */
  function name(o, pl, q, y) { var c = Math.cos(q.a), s = Math.sin(q.a), n = q.b, u = [(n % 8 + 0.01) / 8, ((n >> 3) * 48 + 1) / 1024, (n % 8 + 0.99) / 8, ((n >> 3) * 48 + 47) / 1024]; o.tube([q.x, y - 0.1, q.y], [q.x, y + 2.5, q.y], 0.035, 3, STEEL, 6); [1, -1].forEach(function (k) { var P = function (e, h) { return [q.x + c * e * k + s * 0.045 * k, y + h, q.y + s * e * k - c * 0.045 * k]; }; pl.quad(P(0.52, 2.18), P(-0.52, 2.18), P(-0.52, 2.38), P(0.52, 2.38), 0, [1, 1, 1], [[u[0], u[3]], [u[2], u[3]], [u[2], u[1]], [u[0], u[1]]]); }); }
  function barrier(o, q, y) { var c = Math.cos(q.a), s = Math.sin(q.a), f = [c * 0.14, 0, s * 0.14], r = [-s * 0.6, 0, c * 0.6]; o.box([q.x, y + 0.42, q.y], f, [0, 0.42, 0], r, 0, Math.round(q.x + q.y) % 2 ? REDP : WHITE); }
  function sign(o, bd, q, y) {
    var k = Object.keys(K.SIGN).find(function (e) { return K.SIGN[e] === (q.b === 5 ? 5 : q.b); }), n = K.SIGN[k], sh = K.signShape(k), c = Math.cos(q.a), s = Math.sin(q.a), F = function (e, b) { return [q.x - c * (0.05 + b) - s * e[0] * 0.38, y + 2.35 + e[1] * 0.38, q.y - s * (0.05 + b) + c * e[0] * 0.38]; }, uv = function (e) { return [(n % 4 + 0.5 + e[0] * 0.49) / 4, ((n >> 2) + 0.5 - e[1] * 0.49) / 2]; };
    o.tube([q.x, y - 0.1, q.y], [q.x, y + 2.7, q.y], 0.035, 3, STEEL, 6); for (var i = 1; i < sh.length - 1; i++) { bd.tri(F(sh[0], 0.02), F(sh[i], 0.02), F(sh[i + 1], 0.02), 0, [1, 1, 1], [uv(sh[0]), uv(sh[i]), uv(sh[i + 1])]); o.tri(F(sh[0], 0), F(sh[i], 0), F(sh[i + 1], 0), 3, DARK); }
  }
  /* surface kinds of the file: [layer, lift, material, colour] */
  var KIND = { 0: ['tar', 0, 6, ASPH], 1: ['props', 0, 26, EARTH], 2: ['props', 0.13, 24, BRICK], 3: ['tar', 0.13, 4, SLAB], 4: ['med', 0.14, 5, GR], 5: ['green', 0.1, 5, GR], 6: ['med', 0.1, 5, GR], 7: ['tar', 0.018, 7, WHITE], 9: ['tar', 0.012, 7, REDP] };
  function tile(W, n, level) {
    var FL = window.Flora && !Flora.off, t = W.tile(n), o = {}, H = W.H; ['tar', 'green', 'med', 'props', 'bld', 'lm', 'board', 'plates', 'border', 'shade', 'crowns'].forEach(function (k) { o[k] = new Buf(); });
    Object.keys(o).forEach(function (k) { if (k !== 'border') o[k] = Houses.fast(Buf); });
    t.s.forEach(function (q) {
      var k = KIND[q.k], b = o[k[0]], P = [], N = [], i; for (i = 0; i < q.nv; i++) { var x = q.v[i * 2] / 100 + t.ox, z = q.v[i * 2 + 1] / 100 + t.oy, g = W.grade(x, z), l = Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]); P.push([x, H(x, z) + k[1], z]); N.push([-g[0] / l, 1 / l, -g[1] / l]); }
      for (i = 0; i < q.i.length; i++) { var e = q.i[i], p = P[e]; b.v(p[0], p[1], p[2], N[e], k[2], p[0], p[2], k[3]); }
    });
    t.l.forEach(function (q) {                                 /* the road lies on the left of the line: the stone stands on the right */
      if (q.k >= 4 && q.k <= 6) return FL ? Flora.border(o.border, q, H) : null; if (q.k === 3 || q.k === 7) return wall(o.props, q, H);
      var s = 0, m = q.k === 1 ? 20 : 8, h = q.k === 2 ? 0.1 : 0.14, w = q.k === 2 ? 0 : 0.2, l = q.p, N = l.map(function (p, i) { var a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = len(a, b) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; }), P = function (i, d, y) { var p = l[i]; return [p[0] + N[i][0] * d, H(p[0], p[1]) + y, p[1] + N[i][1] * d]; }, c = q.k === 2 ? EARTH : CONC;
      for (var i = 1; i < l.length; i++) { var d = len(l[i - 1], l[i]), u = [[s, 0], [s + d, 0], [s + d, 0.2], [s, 0.2]]; o.props.quad(P(i - 1, 0, -0.03), P(i, 0, -0.03), P(i, 0.03, h), P(i - 1, 0.03, h), m, c, u); if (w) o.props.quad(P(i - 1, 0.03, h), P(i, 0.03, h), P(i, w, h), P(i - 1, w, h), m, c, u); s += d; }
    });
    t.b.forEach(function (q) { if (q.m) house(window.Landmarks && Landmarks.of(q) ? o.lm : o.bld, q); });
    t.b.forEach(function (q) { if (!q.m) Houses.draw(o, q, W, t, level); });          /* ordinary buildings: houses.js */
    var trees = []; t.th.forEach(function (q) {
      var y = H(q.x, q.y) + 0.1; if (q.k === 1 || q.k === 2) return lamp(o.props, q, y, q.k === 1); if (q.k === 8) return name(o.props, o.plates, q, y); if (q.k === 5) return sign(o.props, o.board, q, y); if (q.k === 6) return barrier(o.props, q, y - 0.1); if (FL) return; var k = PLANT[q.k]; if (k == null) k = TREE[q.k]; if (k == null) return; trees.push([q.x, y - 0.06, q.y, k, (k === 3 ? 0.9 : 1.15) * q.b / 100, q.a]);
      var z = K.KIND[k][4] * q.b / 100 * 0.5; shadow(o, q, H, z, k === 3 ? 0 : z * 1.1, k % 2, y);
    });
    var standing = FL ? Flora.tile(W, n, o, K.vbuf) : null;                             /* plants, wear of the road, bare edges: flora.js */
    var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k].out(); }); r.trees = FL ? standing : trees.length ? K.treeCards(trees) : null; return r;
  }
  /* the land all around, coarse, a little lower: what is seen when the fine tiles end */
  function land(W) { var f = W.J.far, b = new Buf(), s = f.step, nx = f.n[0], ny = f.n[1], g = function (i, j) { var x = i * s - f.half[0], z = j * s - f.half[1], inn = Math.abs(x) < W.half[0] + 40 && Math.abs(z) < W.half[1] + 40; return [x, W.far(x, z) - (inn ? 4 : 1), z]; }, N = function (p) { var a = (W.far(p[0] + s, p[2]) - W.far(p[0] - s, p[2])) / 2 / s, c = (W.far(p[0], p[2] + s) - W.far(p[0], p[2] - s)) / 2 / s, l = Math.sqrt(1 + a * a + c * c); return [-a / l, 1 / l, -c / l]; }; for (var i = 0; i < nx - 1; i++) for (var j = 0; j < ny - 1; j++) { var q = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]; [0, 1, 2, 0, 2, 3].forEach(function (k) { var p = q[k]; b.v(p[0], p[1], p[2], N(p), 5, p[0], p[2], GR); }); } return b.out(); }
  window.World3D = { tile: tile, land: land, LAYERS: ['tar', 'green', 'med', 'props', 'bld', 'lm', 'board', 'shade', 'crowns', 'trees', 'plates', 'border'], ears: ears };
})();
