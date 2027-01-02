/* world3d.js: turns one tile of the driving world (world.js) into meshes for ground3d.js. A tile is 200 m; ground3d asks for the
   near ones, one a picture, and forgets the far ones. Every layer is one buffer:
     tar asphalt, slabs, paint · green ground · med planted islands · props kerbs, paving, lamps, palms · trim small parts of houses, seen from near only · bld houses · board signs · trees, shade, crowns
   Own shapes and colours in the manner of Kigali; no logos, no copied buildings. */
(function () {
  'use strict';
  var PI = Math.PI, K = Ground3D.kit, hex = K.hex, SUN = K.SUN, TREE = { 3: 3, 10: 0, 11: 1, 12: 2, 13: 3 };
  /* only when flora2.webp cannot be had: royal palm, young palm, pine, conifer, wide tree and bush as the nearest kind of trees.webp */
  var PLANT = { 4: 1, 7: 1, 14: 2, 15: 2, 16: 0, 17: 3 };
  var ASPH = hex('#5b5c5e'), SLAB = hex('#a39c90'), WHITE = hex('#f1f0ea'), REDP = hex('#b5342c'), GR = hex('#77803f'), BRICK = hex('#a68a76'), EARTH = hex('#9a6a48'), CONC = hex('#b4b0a6'), STEEL = hex('#c3c7cb'), POLE = hex('#eceff1'), DARK = hex('#5d6266'), BLUE = hex('#2c5d9c'), HEAD = hex('#f2f3ee'), PILLAR = hex('#b46a4a'), STONE = hex('#a8947a'), GATE = [hex('#7c2f2a'), hex('#2f4b6e'), hex('#3b4a3a')];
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
  function wall(o, q, H, W) {
    var st = q.k === 7, l = q.p, h = st ? 1.5 : 1.9, m = st ? 25 : 27, col = st ? STONE : q.p[0][0] % 3 < 1 && q.p[0][0] > 0 ? hex('#e6dcc6') : PILLAR, s = 0; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], d = len(a, b); if (d < 0.05) continue; var c = (b[0] - a[0]) / d, e = (b[1] - a[1]) / d, y1 = H(a[0], a[1]), y2 = H(b[0], b[1]); [-0.1, 0.1].forEach(function (k) { o.quad([a[0] - e * k, y1 - 0.4, a[1] + c * k], [b[0] - e * k, y2 - 0.4, b[1] + c * k], [b[0] - e * k, y2 + h, b[1] + c * k], [a[0] - e * k, y1 + h, a[1] + c * k], m, col, [[s, 0], [s + d, 0], [s + d, h + 0.4], [s, h + 0.4]]); }); o.quad([a[0] + e * 0.15, y1 + h, a[1] - c * 0.15], [b[0] + e * 0.15, y2 + h, b[1] - c * 0.15], [b[0] - e * 0.15, y2 + h, b[1] + c * 0.15], [a[0] - e * 0.15, y1 + h, a[1] + c * 0.15], 8, CONC); o.box([a[0], y1 + h / 2, a[1]], [c * 0.19, 0, e * 0.19], [0, h / 2 + 0.16, 0], [-e * 0.19, 0, c * 0.19], 8, st ? CONC : PILLAR); s += d;
      if (i === l.length - 1 && d > 2 && !(window.Yards && !Yards.gateOf(W, q))) { var x = b[0] + c * 1.75, z = b[1] + e * 1.75, y = H(x, z); o.box([b[0], y2 + h / 2, b[1]], [c * 0.19, 0, e * 0.19], [0, h / 2 + 0.16, 0], [-e * 0.19, 0, c * 0.19], 8, st ? CONC : PILLAR); o.box([x, y + 0.95, z], [c * 1.55, 0, e * 1.55], [0, 0.95, 0], [-e * 0.03, 0, c * 0.03], 23, GATE[Math.abs(Math.round(x)) % 3]); } }
  }
  /* white plate with the name of the street, read from both sides */
  function plates(W, rows) { W.pl = { rows: rows, at: {}, use: [], who: [], todo: [] }; }
  function slot(W, n, l) { var p = W.pl, i = p.at[n]; if (i == null) { for (i = 0; i < p.rows * 8 && p.use[i]; i++); if (i === p.rows * 8) return -1; if (p.who[i] != null) delete p.at[p.who[i]]; p.who[i] = n; p.at[n] = i; p.use[i] = 0; p.todo.push(n); } p.use[i]++; l.push(i); return i; }
  function free(W, l) { (l || []).forEach(function (i) { W.pl.use[i]--; }); }
  function name(o, W, q, y) { var props = o.props, pl = o.plates;  var c = Math.cos(q.a), s = Math.sin(q.a), n = slot(W, q.b, o.names), T = W.pl.rows > 21 ? 2048 : 1024, u = [(n % 8 + 0.01) / 8, ((n >> 3) * 48 + 1) / T, (n % 8 + 0.99) / 8, ((n >> 3) * 48 + 47) / T]; if (n < 0) return; props.tube([q.x, y - 0.1, q.y], [q.x, y + 2.5, q.y], 0.035, 3, STEEL, 6); [1, -1].forEach(function (k) { var P = function (e, h) { return [q.x + c * e * k + s * 0.045 * k, y + h, q.y + s * e * k - c * 0.045 * k]; }; pl.quad(P(0.52, 2.18), P(-0.52, 2.18), P(-0.52, 2.38), P(0.52, 2.38), 0, [1, 1, 1], [[u[0], u[3]], [u[2], u[3]], [u[2], u[1]], [u[0], u[1]]]); }); }
  function barrier(o, q, y) { var c = Math.cos(q.a), s = Math.sin(q.a), f = [c * 0.14, 0, s * 0.14], r = [-s * 0.6, 0, c * 0.6]; o.box([q.x, y + 0.42, q.y], f, [0, 0.42, 0], r, 0, Math.round(q.x + q.y) % 2 ? REDP : WHITE); }
  function sign(o, bd, q, y) {
    var k = Object.keys(K.SIGN).find(function (e) { return K.SIGN[e] === (q.b === 5 ? 5 : q.b); }), n = K.SIGN[k], sh = K.signShape(k), c = Math.cos(q.a), s = Math.sin(q.a), F = function (e, b) { return [q.x - c * (0.05 + b) - s * e[0] * 0.38, y + 2.35 + e[1] * 0.38, q.y - s * (0.05 + b) + c * e[0] * 0.38]; }, uv = function (e) { return [(n % 4 + 0.5 + e[0] * 0.49) / 4, ((n >> 2) + 0.5 - e[1] * 0.49) / 2]; };
    o.tube([q.x, y - 0.1, q.y], [q.x, y + 2.7, q.y], 0.035, 3, STEEL, 6); for (var i = 1; i < sh.length - 1; i++) { bd.tri(F(sh[0], 0.02), F(sh[i], 0.02), F(sh[i + 1], 0.02), 0, [1, 1, 1], [uv(sh[0]), uv(sh[i]), uv(sh[i + 1])]); o.tri(F(sh[0], 0), F(sh[i], 0), F(sh[i + 1], 0), 3, DARK); }
  }
  /* surface kinds of the file: [layer, lift, material, colour] */
  var KIND = { 0: ['tar', 0, 6, ASPH], 1: ['props', 0, 26, EARTH], 2: ['props', 0.13, 24, BRICK], 3: ['tar', 0.13, 4, SLAB], 4: ['med', 0.14, 5, GR], 5: ['green', 0.1, 5, GR], 6: ['med', 0.1, 5, GR], 7: ['tar', 0.018, 7, WHITE], 9: ['tar', 0.012, 7, REDP] };
  /* where a zebra crossing meets the kerb the stones and the paving lie low: 0 as usual .. 1 low (corners.py has cut the paving there) */
  function crossings(W) { return W.lows || (W.lows = (W.J.zebra || []).map(function (z) { var e = W.edges[z[0]], p = W.on(e, z[1], 0); return { x: p.x, z: p.y, c: Math.cos(p.h), s: Math.sin(p.h), w: e.w / 2 }; })); }
  function low(l, x, z) { var k = 0; for (var i = 0; i < l.length; i++) { var q = l[i], a = Math.abs((x - q.x) * q.c + (z - q.z) * q.s), b = Math.abs((z - q.z) * q.c - (x - q.x) * q.s) - q.w; if (a < 2.6 && b < 1.35 && b > -1) k = Math.max(k, Math.min(1, (2.6 - a) / 0.9) * Math.min(1, 1 - (b - 0.35))); } return k; }
  /* a kerb line with a point wherever the stones begin to go down */
  function dips(p, l) { var o = [p[0]]; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], t = []; l.forEach(function (q) { var u = (a[0] - q.x) * q.c + (a[1] - q.z) * q.s, v = (b[0] - q.x) * q.c + (b[1] - q.z) * q.s; if (Math.abs(v - u) > 0.05) [-2.6, -1.7, 1.7, 2.6].forEach(function (m) { var k = (m - u) / (v - u); if (k > 0.02 && k < 0.98) t.push(k); }); }); t.sort(function (x, y) { return x - y; }).forEach(function (k) { o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }); o.push(b); } return o; }
  /* metres along a road and beside its kerb: the paving follows the path. The nearest stretch counts */
  function along(e, x, z) { var bd = 1e9, o = null; for (var i = 1; i < e.p.length; i++) { var a = e.p[i - 1], b = e.p[i], dx = b[0] - a[0], dz = b[1] - a[1], n = dx * dx + dz * dz; if (!n) continue; var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / n)), px = x - a[0] - dx * t, pz = z - a[1] - dz * t, d = px * px + pz * pz; if (d < bd) { bd = d; var r = Math.sqrt(n); o = [e.s[i - 1] + ((x - a[0]) * dx + (z - a[1]) * dz) / r, ((z - a[1]) * dx - (x - a[0]) * dz) / r]; } } o[1] -= (o[1] > 0 ? 1 : -1) * e.w / 2; return o; }
  /* a piece of paint on the middle line of a road with a yellow line (roadside.js) */
  var GOLD = hex('#cb8b1c');
  function middle(W, a, b, c) { var x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3, q = W.nearest(x, z, null, paved); return !!q && Roadside.yellow(q.e) && Math.abs(q.d) < 0.14 && [a, b, c].every(function (p) { var v = along(q.e, p[0], p[2]); return q.e.w / 2 - Math.abs(v[1]) < 0.16; }); }
  /* the flat pieces of the file follow the ground: they are cut along the squares of the height grid (4 m), within which the ground is as good as flat. Neighbours are
     cut at the same places and meet. Without this the road lay up to 30 cm over the hollows and hid its own lines and the feet of the wheels */
  function cut(l, k, v) { var A = [], B = []; for (var i = 0; i < l.length; i++) { var p = l[i], q = l[(i + 1) % l.length], a = p[k] - v, b = q[k] - v; if (a <= 0) A.push(p); if (a >= 0) B.push(p); if (a < 0 && b > 0 || a > 0 && b < 0) { var g = a < 0, f = g ? p : q, h = g ? q : p, t = (v - f[k]) / (h[k] - f[k]), m = [f[0] + (h[0] - f[0]) * t, f[1] + (h[1] - f[1]) * t]; m[k] = v; A.push(m); B.push(m); } } return [A, B]; }
  function slices(l, k, o, st, out) { var a = 1e9, b = -1e9; l.forEach(function (p) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); }); for (var v = (Math.floor((a - o) / st + 1e-6) + 1) * st + o; v < b - 1e-4 && l.length > 2; v += st) { var c = cut(l, k, v); if (c[0].length > 2) out.push(c[0]); l = c[1]; } if (l.length > 2) out.push(l); }
  function root(W, t) { var b = W.tiles[t.n].b; return b.mode ? [b.p.x0, b.p.y0] : [b.gx, b.gy]; }        /* where the height grid of this piece of ground begins */
  function fit(q, t, st, W) {
    if (q.fit && q.fit.st === st) return q.fit; var P = [], O = [], M = {}, gr = root(W, t), ox = gr[0], oy = gr[1], V = function (i) { return [q.v[i * 2] / 100 + t.ox, q.v[i * 2 + 1] / 100 + t.oy]; }, at = function (p) { var k = Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500); return M[k] === undefined ? (M[k] = P.push(p) - 1) : M[k]; };
    for (var i = 0; i < q.i.length; i += 3) { var C = [], R = []; slices([V(q.i[i]), V(q.i[i + 1]), V(q.i[i + 2])], 0, ox, st, C); C.forEach(function (c) { slices(c, 1, oy, st, R); });
      R.forEach(function (c) { var l = c.map(at).filter(function (n, j, w) { return n !== w[(j + 1) % w.length]; }); for (var j = 2; j < l.length; j++) O.push(l[0], l[j - 1], l[j]); }); }
    return q.fit = { P: P, i: O, st: st };
  }
  /* a line along them, with a point wherever it crosses the grid */
  function bend(l, st, O) { var o = [l[0]]; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], T = []; for (var k = 0; k < 2; k++) { var d = b[k] - a[k]; if (Math.abs(d) < 1e-3) continue; var lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]); for (var v = (Math.floor((lo - O[k]) / st + 1e-6) + 1) * st + O[k]; v < hi - 1e-3; v += st) T.push((v - a[k]) / d); } T.sort(function (x, y) { return x - y; }); var was = 0, L = len(a, b); T.forEach(function (t) { if ((t - was) * L > 0.25 && (1 - t) * L > 0.25) { o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); was = t; } }); o.push(b); } return o; }
  function paved(e) { return e.paved && e.c < 7; }
  /* the decks of bridges (tools/amategeko/world/bridges.js): road, lines, walls down to the ground or, where a road runs below, a slab on piers. Each piece of 4 m belongs to the tile it begins in */
  function bridge(o, t, W, ax, az) {
    W.decks.forEach(function (D) {
      if (D.bb[0] > t.ox + 100 || D.bb[2] < t.ox - 100 || D.bb[1] > t.oy + 100 || D.bb[3] < t.oy - 100) return;
      var n = D.p.length, r = D.w / 2 + 0.25, N = D.N || (D.N = D.p.map(function (p, i) { var a = D.p[Math.max(0, i - 1)], b = D.p[Math.min(n - 1, i + 1)], l = len(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; })), g = D.g || (D.g = D.p.map(function (p, i) { return [-1, 1].map(function (k) { return W.H(p[0] + N[i][0] * r * k, p[1] + N[i][1] * r * k); }); }));
      function P(i, d, y) { var p = D.p[i]; return [p[0] + N[i][0] * d, y == null ? p[2] + 0.02 : y, p[1] + N[i][1] * d]; }
      function strip(b, i, d0, d1, y, m, c) { var q = [P(i, d0), P(i + 1, d0), P(i + 1, d1), P(i, d1)]; q.forEach(function (e) { e[1] += y; }); if ((d1 - d0) > 0) b.quad(q[0], q[3], q[2], q[1], m, c, [q[0], q[3], q[2], q[1]].map(function (e) { return [e[0] - ax, e[2] - az]; })); }
      for (var i = 0; i < n - 1; i++) {
        var a = D.p[i], b = D.p[i + 1]; if (Math.abs(a[0] - t.ox) > 100 || Math.abs(a[1] - t.oy) > 100 || a[0] === t.ox + 100 || a[1] === t.oy + 100) continue; var s0 = D.s[i], s1 = D.s[i + 1], low = Math.min(a[2] - Math.max(g[i][0], g[i][1]), b[2] - Math.max(g[i + 1][0], g[i + 1][1])), open = low > 4.6; if (low < -0.3) continue;
        strip(o.tar, i, -D.w / 2 - 0.1, D.w / 2 + 0.1, 0, 6, ASPH); [-1, 1].forEach(function (k) { var d = k * (D.w / 2 - 0.3); strip(o.tar, i, d - 0.06, d + 0.06, 0.02, 7, WHITE); }); if (D.w > 6.4 && i % 3 === 0) strip(o.tar, i, -0.06, 0.06, 0.02, 7, WHITE);
        [-1, 1].forEach(function (k, j) {
          var w0 = a[2] - g[i][j], w1 = b[2] - g[i + 1][j]; if (Math.max(w0, w1) < 0.12) return; var h0 = 0.9 * Math.min(1, Math.max(0, w0) / 0.35), h1 = 0.9 * Math.min(1, Math.max(0, w1) / 0.35), R1 = r + 0.2, y0 = open ? a[2] - 0.62 : g[i][j] - 0.4, y1 = open ? b[2] - 0.62 : g[i + 1][j] - 0.4, u = function (e, f) { return [[s0, e], [s1, e], [s1, f], [s0, f]]; };
          o.props.quad(P(i, k * R1, y0), P(i + 1, k * R1, y1), P(i + 1, k * R1, b[2] + h1), P(i, k * R1, a[2] + h0), 8, CONC, u(0, 2)); o.props.quad(P(i, k * (r - 0.05), a[2]), P(i + 1, k * (r - 0.05), b[2]), P(i + 1, k * (r - 0.05), b[2] + h1), P(i, k * (r - 0.05), a[2] + h0), 8, CONC, u(0, 0.9)); o.props.quad(P(i, k * R1, a[2] + h0), P(i + 1, k * R1, b[2] + h1), P(i + 1, k * (r - 0.05), b[2] + h1), P(i, k * (r - 0.05), a[2] + h0), 8, CONC, u(0, 0.25));
        });
        if (open) o.props.quad(P(i, -r - 0.2, a[2] - 0.62), P(i + 1, -r - 0.2, b[2] - 0.62), P(i + 1, r + 0.2, b[2] - 0.62), P(i, r + 0.2, a[2] - 0.62), 8, CONC, [[s0, 0], [s1, 0], [s1, D.w], [s0, D.w]]);
        /* the end of the walls, where the slab begins */
        [[i, i - 1], [i + 1, i + 2]].forEach(function (q) { if (open || q[1] < 0 || q[1] > n - 1) return; var e = D.p[q[0]], f = D.p[q[1]], z = Math.min(e[2] - Math.max(g[q[0]][0], g[q[0]][1]), f[2] - Math.max(g[q[1]][0], g[q[1]][1])); if (z > 4.6) o.props.quad(P(q[0], -r - 0.2, g[q[0]][0] - 0.4), P(q[0], r + 0.2, g[q[0]][1] - 0.4), P(q[0], r + 0.2, e[2] - 0.3), P(q[0], -r - 0.2, e[2] - 0.3), 8, CONC, [[0, 0], [D.w, 0], [D.w, 5], [0, 5]]); });
      }
    });
  }
  function tile(W, n, level) {
    var FL = window.Flora && !Flora.off, t = W.tile(n), o = {}, H = W.H, ax = Math.round(t.ox / 1e4) * 1e4, az = Math.round(t.oy / 1e4) * 1e4; ['tar', 'green', 'med', 'props', 'trim', 'bld', 'lm', 'board', 'plates', 'tags', 'border', 'shade', 'crowns'].forEach(function (k) { o[k] = new Buf(); });
    Object.keys(o).forEach(function (k) { if (k !== 'border') o[k] = Houses.fast(Buf); });
    if (window.Yards && level !== 'low' && level !== 'least') ['yard', 'signs', 'goods'].forEach(function (k) { o[k] = Houses.fast(Buf); });       /* pieces of yards.webp and words: yards.js */
    o.gare = Houses.fast(Buf);                                                           /* the boards of the bus stations: terminal.js */
    o.names = [];
    var LW = crossings(W).filter(function (q) { return Math.abs(q.x - t.ox) < 116 && Math.abs(q.z - t.oy) < 116; });
    var LIM = level === 'low' || level === 'least' ? 8 : 4;
    t.s.forEach(function (q) {
      var k = KIND[q.k], b = o[k[0]], P = [], N = [], i, foot = q.k === 2 || q.k === 3, dip = LW.length && (foot || q.k === 4), E, v, F = fit(q, t, q.k === 5 ? LIM * 2 : LIM, W); for (i = 0; i < F.P.length; i++) { var x = F.P[i][0], z = F.P[i][1], g = W.grade(x, z), l = Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]); P.push([x, H(x, z) + k[1] - (dip ? 0.105 * low(LW, x, z) : 0), z]); N.push([-g[0] / l, 1 / l, -g[1] / l]); }
      var col = k[3], gold = q.k === 7 && window.Roadside;
      for (i = 0; i < F.i.length; i++) { var e = F.i[i], p = P[e]; if (gold && i % 3 === 0) col = middle(W, p, P[F.i[i + 1]], P[F.i[i + 2]]) ? GOLD : WHITE;
        if (foot) { if (i % 3 === 0) { var p1 = P[F.i[i + 1]], p2 = P[F.i[i + 2]]; v = W.nearest((p[0] + p1[0] + p2[0]) / 3, (p[2] + p1[2] + p2[2]) / 3, null, paved); E = v && v.e; } if (E) { v = along(E, p[0], p[2]); b.v(p[0], p[1], p[2], N[e], k[2], v[0] * (q.k === 3 ? 2.6 : 1), v[1] * (q.k === 3 ? 2.6 : 1), k[3]); continue; } }
        b.v(p[0], p[1], p[2], N[e], k[2], p[0] - ax, p[2] - az, col); }
    });
    t.l.forEach(function (q) {                                 /* the road lies on the left of the line: the stone stands on the right */
      if (q.k >= 4 && q.k <= 6) return window.Yards && Yards.wet(W, q) ? null : FL ? Flora.border(o.border, q, H, level) : null; if (q.k === 3 || q.k === 7) return window.Yards && Yards.wall(o, q, H, W) || wall(o.props, q, H, W);
      var s = 0, m = q.k === 1 ? 20 : q.k === 2 ? 26 : 8, h = q.k === 2 ? 0.1 : 0.14, w = q.k === 2 ? 0 : 0.2, q0 = bend(q.p, LIM, root(W, t)), l = LW.length ? dips(q0, LW) : q0, N = l.map(function (p, i) { var a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], u = len(a, p) || 1, v = len(p, b) || 1, x = i && i < l.length - 1 ? (p[0] - a[0]) / u + (b[0] - p[0]) / v : b[0] - a[0], y = i && i < l.length - 1 ? (p[1] - a[1]) / u + (b[1] - p[1]) / v : b[1] - a[1], d = Math.sqrt(x * x + y * y) || 1, m = i && i < l.length - 1 ? Math.min(1.6, 2 / d) : 1; return [y / d * m, -x / d * m]; }), D = l.map(function (p) { return LW.length && w ? 1 - 0.8 * low(LW, p[0], p[1]) : 1; }), P = function (i, d, y) { var p = l[i]; return [p[0] + N[i][0] * d, H(p[0], p[1]) + (y > 0 ? y * D[i] : y), p[1] + N[i][1] * d]; }, c = q.k === 2 ? EARTH : CONC;
      for (var i = 1; i < l.length; i++) { var d = len(l[i - 1], l[i]), u = [[s, 0], [s + d, 0], [s + d, 0.2], [s, 0.2]]; o.props.quad(P(i - 1, 0, -0.03), P(i, 0, -0.03), P(i, 0.03, h), P(i - 1, 0.03, h), m, c, u); if (w) o.props.quad(P(i - 1, 0.03, h), P(i, 0.03, h), P(i, w, h), P(i - 1, w, h), m, c, u); s += d; }
    });
    t.b.forEach(function (q) { var lm = window.Landmarks && Landmarks.of(q); if (q.m || lm) house(lm ? o.lm : o.bld, q); });
    t.b.forEach(function (q) { if (!q.m && !(window.Landmarks && Landmarks.of(q))) Houses.draw(o, q, W, t, level); });          /* ordinary buildings: houses.js */
    if (FL && window.Yards) Yards.plan(W, n).h.forEach(function (q) { Flora.border(o.border, q, H, level); });
    if (window.Roadside && window.Yards) { Roadside.draw(Yards.TOOLS, o, t, W, level); }
    if (W.decks.length) bridge(o, t, W, ax, az);
    if (window.Yards) Yards.draw(o, t, W, level);                                      /* poles, cables, drains, parked cars, stalls */
    var trees = []; t.th.forEach(function (q) {
      var y = H(q.x, q.y) + 0.1; if (q.k === 1 || q.k === 2) return lamp(o.props, q, y, q.k === 1); if (q.k === 8) return name(o, W, q, y); if (q.k === 5) return sign(o.props, o.board, q, y); if (q.k === 6) return barrier(o.props, q, y - 0.1); if (FL) return; var k = PLANT[q.k]; if (k == null) k = TREE[q.k]; if (k == null) return; trees.push([q.x, y - 0.06, q.y, k, (k === 3 ? 0.9 : 1.15) * q.b / 100, q.a]);
      var z = K.KIND[k][4] * q.b / 100 * 0.5; shadow(o, q, H, z, k === 3 ? 0 : z * 1.1, k % 2, y);
    });
    var standing = FL ? Flora.tile(W, n, o, K.vbuf) : null;                             /* plants, wear of the road, bare edges: flora.js */
    var r = {}; Object.keys(o).forEach(function (k) { r[k] = k === 'names' ? o.names : o[k].out(); }); r.trees = FL ? standing : trees.length ? K.treeCards(trees) : null; return r;
  }
  /* the land all around, coarse, a little lower: what is seen when the fine tiles end. One sheet (land.bin) at a time; neighbours share their edge. Cut into triangles as W.far counts */
  function land(W, s) {
    var b = Houses.fast(Buf), L = W.land, n = L.n, st = L.step, V = [], ax = Math.round((s.x + L.S / 2) / 1e4) * 1e4, az = Math.round((s.y + L.S / 2) / 1e4) * 1e4, i, j, near = function (x, z) { return W.covers(x, z) || W.covers(x - 40, z) || W.covers(x + 40, z) || W.covers(x, z - 40) || W.covers(x, z + 40); };
    for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var x = s.x + i * st, z = s.y + j * st, a = ((i < n ? L.at(s, i + 1, j) : W.far(x + st, z)) - (i ? L.at(s, i - 1, j) : W.far(x - st, z))) / 2 / st, c = ((j < n ? L.at(s, i, j + 1) : W.far(x, z + st)) - (j ? L.at(s, i, j - 1) : W.far(x, z - st))) / 2 / st, l = Math.sqrt(1 + a * a + c * c); V.push([x, L.at(s, i, j) - (near(x, z) ? 4 : 1), z, [-a / l, 1 / l, -c / l]]); }
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var k = j * (n + 1) + i; [k, k + 1, k + n + 2, k, k + n + 2, k + n + 1].forEach(function (q) { var p = V[q]; b.v(p[0], p[1], p[2], p[3], 5, p[0] - ax, p[2] - az, GR); }); } return b.out();
  }
  /* the town goes on beyond its border, and between the towns there are farms: plain houses and trees in the distance, seen from far only and not taken from the map. few: for weak devices */
  function rim(W, s, few) {
    var b = Houses.fast(Buf), gap = few ? 78 : 50, wide = few ? 620 : 1000, S = W.land.S, GREENS = ['#4f6332', '#5d7038', '#46592f', '#6b7a3c'].map(hex), R = function (i, j, k) { var n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); }, towns = W.pieces.filter(function (p) { return p.town; });
    for (var i = Math.ceil(s.x / gap); i * gap < s.x + S; i++) for (var j = Math.ceil(s.y / gap); j * gap < s.y + S; j++) {
      var x = (i + R(i, j, 1) * 0.8) * gap, z = (j + R(i, j, 2) * 0.8) * gap, off = 1e9; towns.forEach(function (p) { off = Math.min(off, Math.max(p.x0 - x, x - p.x0 - p.nx * 200, p.y0 - z, z - p.y0 - p.ny * 200)); }); if (off < 45) continue;
      if (off > wide || R(i, j, 3) < off / wide * 0.35) { if (R(i, j, 3) < (few ? 0.8 : 0.62) || !(W.covers(x - 320, z) || W.covers(x + 320, z) || W.covers(x, z - 320) || W.covers(x, z + 320))) continue; }
      if (W.covers(x, z) || W.covers(x - 30, z - 30) || W.covers(x + 30, z - 30) || W.covers(x - 30, z + 30) || W.covers(x + 30, z + 30)) continue;
      var y = W.far(x, z) - 1, k = R(i, j, 4), t = R(i, j, 5) * 3.14, c = Math.cos(t), n = Math.sin(t), P = function (u, v, h) { return [x + c * u - n * v, y + h, z + n * u + c * v]; };
      if (k < 0.5) {
        var look = LOOK[Math.floor(R(i, j, 6) * LOOK.length)], wall = typeof look[0] === 'string' ? hex(look[0]) : look[0], roof = typeof look[1] === 'string' ? hex(look[1]) : look[1], L = 4 + R(i, j, 7) * 4, D = 3.5 + R(i, j, 8) * 2, h = look[2] ? 3.2 : 3.2 * (1 + Math.floor(R(i, j, 9) * 3)), A = [P(-L, -D, -2), P(L, -D, -2), P(L, D, -2), P(-L, D, -2)], T = [P(-L, -D, h), P(L, -D, h), P(L, D, h), P(-L, D, h)];
        for (var e = 0; e < 4; e++) b.quad(A[(e + 1) % 4], A[e], T[e], T[(e + 1) % 4], 0, wall); if (!look[2]) b.quad(T[3], T[2], T[1], T[0], 0, roof); else { var r0 = P(-L * 0.45, 0, h + 1.9), r1 = P(L * 0.45, 0, h + 1.9); b.quad(r0, r1, T[1], T[0], 0, roof); b.quad(r1, r0, T[3], T[2], 0, roof); b.tri(r0, T[0], T[3], 0, roof); b.tri(r1, T[2], T[1], 0, roof); }
      } else for (var m = few ? 1 : 2; m; m--) {
        var g = GREENS[Math.floor(R(i, j, 10 + m) * 4)], r = 2.6 + R(i, j, 12 + m) * 2.6, tx = (R(i, j, 14 + m) - 0.5) * 24 * (m - 1), up = P(tx, 0, r * 2.3), lo = P(tx, 0, r * 0.3), ring = [P(tx + r, 0, r), P(tx, r, r * 1.2), P(tx - r, 0, r * 0.9), P(tx, -r, r * 1.1)]; for (e = 0; e < 4; e++) { b.tri(up, ring[(e + 1) % 4], ring[e], 0, g); b.tri(lo, ring[e], ring[(e + 1) % 4], 0, g); }
      }
    }
    return b.out();
  }
  window.World3D = { fit: fit, tile: tile, land: land, rim: rim, plates: plates, free: free, LAYERS: ['tar', 'green', 'med', 'props', 'trim', 'bld', 'lm', 'board', 'shade', 'crowns', 'trees', 'plates', 'tags', 'border', 'yard', 'signs', 'goods', 'gare'], ears: ears };
})();
