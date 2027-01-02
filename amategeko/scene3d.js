/* scene3d.js: the road scenes of Play and Learn in 3D. It takes the same plain data as sim.js and drive.js (data/sims.json and the games)
   and shows them with the renderer of the driving academy (ground3d.js): the same roads, the same vehicles and the same test car everywhere.
   One graphics context is shared by all scenes of a page; each scene has its own canvas and gets a copy of the picture.
   A scene is seen from above, from the driver's seat or from behind; the traffic is the same in every view, because it is one and the same scene.

   Scene3D.on()                       true when this device can show 3D
   Scene3D.top(box, sc, v, tools)     a round with `road` (sim.js, seen from above): {hits, zones, draw, stop, cams, set}
   Scene3D.drive(box, sc, v, curve)   a round with `drive` (drive.js, seen from the seat): the same kind of object
   Metres: x along the road, y to the right of it. Houses, trees and people are invented. */
(function () {
  'use strict';
  var KT = window.Ground3D && Ground3D.kit, U = 0.115, PI = Math.PI, SIDE = { S: 1, W: 2, N: 3, E: 0 }, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], ENG = null, dead = false;
  if (!KT) return;
  var hex = KT.hex, LINE = hex('#f1f0ea'), YEL = hex('#ffc21a'), ASPH = hex('#5b5c5e'), LAT = hex('#8c5636'), CONC = hex('#b4b0a6'), DARK = hex('#15171b');
  Object.assign(KT.COATS, { orange: '#d9681c', purple: '#5b3f8c', yellow: '#e2ad1d', silver: '#c3c8ce' });
  var CLOTH = { red: '#b3262e', orange: '#d9741f', green: '#2f7d4b', blue: '#2c5fa3', purple: '#6b4796', grey: '#7d858f', white: '#e6e3da', yellow: '#dba51f' };
  function still() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function rng(n) { n = n * 7919 % 2147483647 || 77; return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- the one renderer ---------- */
  function engine() {
    if (ENG || dead) return ENG; var cv = document.createElement('canvas'), g = null; cv.width = cv.height = 16; try { g = Ground3D.create(cv); } catch (e) { }
    if (!g || !g.ok) { dead = true; return null; } ENG = { cv: cv, g: g, key: '', of: null }; return ENG;
  }
  function on() { return !Ground3D.off && !!engine(); }

  /* ---------- building the place ---------- */
  function lineAt(l, s, o) { var d = l.d, r = (d + 1) % 4; o = o || 0; return [l.a[0] + DX[d] * s + DX[r] * o, l.a[1] + DY[d] * s + DY[r] * o]; }
  function polyAt(l, s, o) { var P = l.pts, i = 1; while (i < P.length - 1 && P[i][2] < s) i++; var a = P[i - 1], b = P[i], k = (s - a[2]) / ((b[2] - a[2]) || 1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.sqrt(dx * dx + dy * dy) || 1; o = o || 0; return [a[0] + dx * k - dy / n * o, a[1] + dy * k + dx / n * o]; }
  function world(hw, look, rad) {
    var M = { hw: hw, q: { look: look }, rad: rad || 3, paint: 1, H: function () { return 0; }, humps: [], roads: [], nodes: [], kerbs: [], stops: [], zebras: [], signs: [], lights: [], houses: [], trees: [], legs: [], way: { p: [] }, box: [-60, -40, 60, 40], bay: null };
    M.at = function (l, s, o) { return l.pts ? polyAt(l, s, o) : lineAt(l, s, o); };
    M.road = function (l, c1, c2) { var R = { l: l, p: [], c1: c1, c2: c2, lft: [], rgt: [] }, j, n = Math.ceil(l.n / 4), m = Math.max(1, Math.ceil((l.n - c1 - c2) / (l.pts ? 1.2 : 4))); for (j = 0; j <= n; j++) R.p.push(M.at(l, l.n * j / n, 0)); for (j = 0; j <= m; j++) { var s = c1 + (l.n - c1 - c2) * j / m; R.lft.push(M.at(l, s, -hw)); R.rgt.push(M.at(l, s, hw)); } M.kerbs.push(R.lft, R.rgt); M.roads.push(R); return R; };
    M.node = function (p, arms) {
      M.nodes.push({ p: p, arms: arms }); var cr = hw + M.rad; for (var d = 0; d < 4; d++) { var e = (d + 1) % 4, a = arms.indexOf(d) >= 0, b = arms.indexOf(e) >= 0, Q = function (f, g) { return [p[0] + DX[d] * f + DX[e] * g, p[1] + DY[d] * f + DY[e] * g]; }, l = [], j;
        if (a && b) { for (j = 0; j <= 10; j++) { var t = PI / 2 * j / 10; l.push(Q(cr - M.rad * Math.sin(t), cr - M.rad * Math.cos(t))); } M.kerbs.push(l); } if (!a) M.kerbs.push([Q(hw, arms.indexOf((d + 3) % 4) >= 0 ? -cr : -hw), Q(hw, b ? cr : hw)]); }
    };
    M.off = function (x, y, r) { return M.roads.every(function (R) { return R.p.every(function (p) { return Math.abs(p[0] - x) > hw + r || Math.abs(p[1] - y) > hw + r || Math.pow(p[0] - x, 2) + Math.pow(p[1] - y, 2) > (hw + r) * (hw + r); }); }); };
    M.free = function (x, y, r) { return M.roads.every(function (R) { return R.p.every(function (p, i) { var q = R.p[i + 1] || p, dx = q[0] - p[0], dy = q[1] - p[1], k = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = p[0] + dx * k - x, ey = p[1] + dy * k - y; return Math.sqrt(ex * ex + ey * ey) > hw + r; }); }) && M.houses.every(function (h) { return Math.abs(h.x - x) + Math.abs(h.y - y) > r + (h.w + h.d) / 2; }) && (M.keep || []).every(function (q) { return x < q[0] - r || x > q[2] + r || y < q[1] - r || y > q[3] + r; }); };
    return M;
  }
  /* painted lines along a road: o = {c: centre kind, lanes, edge, from, to} */
  function strip(T, M, l, s0, s1, off, w, dash, gap, col) { for (var s = s0; s < s1 - 0.05; s += dash ? dash + gap : 3) { var e = Math.min(s1, s + (dash || 3)), a = M.at(l, s, off - w / 2), b = M.at(l, e, off - w / 2), c = M.at(l, e, off + w / 2), d = M.at(l, s, off + w / 2); T.quad([a[0], 0.05, a[1]], [b[0], 0.05, b[1]], [c[0], 0.05, c[1]], [d[0], 0.05, d[1]], col || LINE, 7); } }
  function centre(T, M, l, s0, s1, c, lanes) {
    var P = function (off, w, d, g, col) { strip(T, M, l, s0, s1, off, w, d, g, col); }, h = M.hw;
    if (lanes === 4) { P(-0.1, 0.1, 0, 0); P(0.1, 0.1, 0, 0); P(-h / 2, 0.12, 3, 3); P(h / 2, 0.12, 3, 3); return; }
    if (c === 'solid') P(0, 0.14, 0, 0); else if (c === 'short') P(0, 0.15, 1.1, 0.7); else if (c === 'mineSolid') { P(0.12, 0.12, 0, 0); P(-0.12, 0.12, 3, 3); } else if (c === 'mixed' || c === 'mineDash') { P(-0.12, 0.12, 0, 0); P(0.12, 0.12, 3, 3); } else if (c === 'three') { P(-h / 3, 0.13, 3, 4); P(h / 3, 0.13, 3, 4); } else if (c !== 'none') P(0, 0.14, 3, 3.6);
  }
  function edges(T, M, l, s0, s1, yellow) { strip(T, M, l, s0, s1, -(M.hw - 0.2), 0.12); if (yellow) strip(T, M, l, s0, s1, M.hw - 0.2, 0.2, 1.6, 1.6, YEL); else strip(T, M, l, s0, s1, M.hw - 0.2, 0.12); }
  function slab(T, x1, y1, x2, y2, h, col, m) { T.quad([x1, h, y1], [x2, h, y1], [x2, h, y2], [x1, h, y2], col, m); }

  /* the official pictures of the signs, on one sheet: 4 beside each other, the grey back of each one below it */
  var PIX = {};
  function pix(code, f) { var p = PIX[code]; if (!p) { p = PIX[code] = { im: new Image(), st: 0, l: [] }; p.im.onload = function () { p.st = 1; p.l.splice(0).forEach(function (q) { q(); }); }; p.im.onerror = function () { p.st = -1; p.l.splice(0).forEach(function (q) { q(); }); }; p.im.src = 'assets/signs/images/' + code + '.png'; } if (f && !p.st) p.l.push(f); return p; }
  /* some pictures stand on white paper: what is white and reaches the edge is cut away, the sign itself stays as it is */
  function cut(im, w, h) {
    var c = document.createElement('canvas'), g; c.width = c.height = 256; g = c.getContext('2d'); g.drawImage(im, 128 - w / 2, 128 - h / 2, w, h); try { var D = g.getImageData(0, 0, 256, 256), d = D.data, q = [], seen = new Uint8Array(65536), x1 = Math.ceil(128 - w / 2) + 1, x2 = Math.floor(128 + w / 2) - 2, y1 = Math.ceil(128 - h / 2) + 1, y2 = Math.floor(128 + h / 2) - 2, i, put = function (x, y) { var k = y * 256 + x; if (x < x1 || x > x2 || y < y1 || y > y2 || seen[k]) return; var j = k * 4; if (d[j + 3] > 40 && Math.min(d[j], d[j + 1], d[j + 2]) < 205) return; seen[k] = 1; q.push(k); };
      for (i = x1; i <= x2; i++) { put(i, y1); put(i, y2); } for (i = y1; i <= y2; i++) { put(x1, i); put(x2, i); } if (!q.length) return c; while (q.length) { i = q.pop(); put((i & 255) + 1, i >> 8); put((i & 255) - 1, i >> 8); put(i & 255, (i >> 8) + 1); put(i & 255, (i >> 8) - 1); } for (i = 0; i < 65536; i++) { var X = i & 255, Y = i >> 8; if (seen[i] || X < x1 || X > x2 || Y < y1 || Y > y2) d[i * 4 + 3] = 0; } g.putImageData(D, 0, 0); } catch (e) { } return c;
  }
  function sheet(codes, again) {
    var c = document.createElement('canvas'), n = Math.max(1, Math.ceil(codes.length / 4)); c.width = 1024; c.height = n <= 1 ? 512 : n <= 2 ? 1024 : 2048; var g = c.getContext('2d');
    c.cell = function (i) { return [(i % 4) / 4, (i >> 2) * 512 / c.height, 0.25, 256 / c.height]; };
    codes.forEach(function (k, i) { var put = function (now) { var p = PIX[k], x = i % 4 * 256, y = (i >> 2) * 512; if (p.st !== 1) return; var w = p.im.naturalWidth, h = p.im.naturalHeight, q = 240 / Math.max(w, h); var a = cut(p.im, w * q, h * q); g.drawImage(a, x, y); var a2 = a.getContext('2d'); a2.globalCompositeOperation = 'source-atop'; a2.fillStyle = '#878d93'; a2.fillRect(0, 0, 256, 256); g.drawImage(a, x, y + 256); c.dirty = true; if (again && now !== 1) again(); }; if (pix(k, put).st === 1) put(1); });
    return c;
  }
  /* a sign on its post. h: the way it faces */
  function post(pl, x, y, h, i, size, up) {
    var c = Math.cos(h), s = Math.sin(h), R = size || 0.42, y0 = (up || 2.2), q = pl.sheet.cell(i), F = function (b, a, e) { return [x + c * b - s * a * R, y0 + e * R, y + s * b + c * a * R]; }, uv = [q[0], q[1], q[0] + q[2], q[1] + q[3]], back = [q[0], q[1] + q[3], q[0] + q[2], q[1] + 2 * q[3]];
    pl.props.tube([x, -0.1, y], [x, y0 + R * 0.7, y], 0.032, hex('#9aa1a7'), 3, 8);
    KT.uvq(pl.board, F(0.05, 1, -1), F(0.05, -1, -1), F(0.05, -1, 1), F(0.05, 1, 1), uv); KT.uvq(pl.board, F(0.035, -1, -1), F(0.035, 1, -1), F(0.035, 1, 1), F(0.035, -1, 1), back);
  }

  /* ---------- people, bicycles, animals: built here, with legs and wheels that move ---------- */
  function cap(m, a, b, r, col, r2) { m.tube(a, b, r, col, 0, 9, r2); m.ball(a, r, col, 0, null, 8); m.ball(b, r2 == null ? r : r2, col, 0, null, 8); }
  var BUILT = {};
  function mesh(k, f) { if (!BUILT[k]) BUILT[k] = f(); return k; }
  function bikeMesh() { var m = new KT.Mesh(), F = hex('#1f4f80'), B = DARK, G = hex('#a9afb6'); [[[0, 0.33, 0], [0.42, 0.29, 0]], [[0, 0.33, 0], [0.3, 0.78, 0]], [[0.42, 0.29, 0], [0.28, 0.83, 0]], [[0.42, 0.29, 0], [0.86, 0.74, 0]], [[0.3, 0.76, 0], [0.84, 0.82, 0]], [[0.82, 0.92, 0], [1.05, 0.33, 0]]].forEach(function (q) { m.tube(q[0], q[1], 0.019, F, 1, 7); }); m.tube([0.82, 0.9, 0], [0.8, 1.02, 0], 0.016, G, 3, 6); m.tube([0.78, 1.03, -0.27], [0.78, 1.03, 0.27], 0.015, B, 0, 6); m.ball([0.26, 0.88, 0], 0.07, B, 0, [2, 0.6, 1.1], 9); m.box(-0.28, 0.7, -0.08, 0.16, 0.73, 0.08, G, 3); m.tube([0.42, 0.29, -0.05], [0.42, 0.29, 0.05], 0.1, G, 3, 12); return m; }
  function bikeWheel() { var m = new KT.Mesh(), i; m.torus([0, 0, 0], [1, 0, 0], [0, 1, 0], 0.315, 0.02, DARK, 0, 26, 6); for (i = 0; i < 12; i++) { var a = i / 12 * 2 * PI; m.tube([0, 0, i % 2 ? 0.03 : -0.03], [0.3 * Math.cos(a), 0.3 * Math.sin(a), 0], 0.004, hex('#c9ced6'), 3, 3); } return m; }
  function ballMesh() { var m = new KT.Mesh(); m.ball([0, 0.13, 0], 0.13, hex('#eceae2'), 0, null, 14); m.torus([0, 0.13, 0], [1, 0, 0], [0, 1, 0], 0.128, 0.012, hex('#22252b'), 0, 16, 5); return m; }
  function triMesh() { var m = new KT.Mesh(), R = hex('#d3141c'), W = hex('#f4f4f0'), a = [0.08, 0.05, -0.25], b = [0.08, 0.05, 0.25], c = [0.0, 0.48, 0], k = function (p, f) { var o = [0.055, 0.19, 0]; return [o[0] + (p[0] - o[0]) * f + 0.004, o[1] + (p[1] - o[1]) * f, o[2] + (p[2] - o[2]) * f]; }; [[a, b], [b, c], [c, a]].forEach(function (e) { m.quad(e[0], e[1], k(e[1], 0.62), k(e[0], 0.62), R, 0); }); m.tri(k(a, 0.6), k(b, 0.6), k(c, 0.6), W, 0); m.tube([0, 0.03, -0.2], [0, 0.03, 0.2], 0.012, DARK, 0, 5); m.tube([0, 0.4, 0], [-0.2, 0.02, 0], 0.012, DARK, 0, 5); return m; }
  function cowMesh() { var m = new KT.Mesh(), C = hex('#7a3c1e'), D = hex('#5a2a15'), H = hex('#e6ddc9'); m.ball([0, 1.02, 0], 0.36, C, 0, [2.1, 0.95, 0.86], 16); m.ball([0.45, 1.08, 0], 0.32, C, 0, [1.25, 1, 0.8], 14); m.ball([-0.52, 1.1, 0], 0.3, C, 0, [1.1, 0.95, 0.9], 14); cap(m, [0.7, 1.15, 0], [1.08, 1.42, 0], 0.17, C, 0.12); m.ball([1.2, 1.4, 0], 0.12, C, 0, [1.7, 0.95, 0.85], 12); m.ball([1.38, 1.35, 0], 0.075, D, 0, [1, 0.9, 1], 9); [-1, 1].forEach(function (k) { m.ball([1.08, 1.47, k * 0.17], 0.06, C, 0, [0.6, 0.5, 1.7], 7); var p = [[1.08, 1.52, k * 0.07], [1.04, 1.7, k * 0.26], [1.02, 1.98, k * 0.38], [1.05, 2.24, k * 0.34]]; for (var i = 0; i < 3; i++) cap(m, p[i], p[i + 1], [0.045, 0.036, 0.022][i], H, [0.036, 0.022, 0.006][i]); }); m.tube([-0.82, 1.28, 0], [-0.93, 0.62, 0], 0.025, D, 0, 6); m.ball([-0.93, 0.56, 0], 0.05, D, 0, [0.8, 1.7, 0.8], 7); return m; }
  function cowLeg() { var m = new KT.Mesh(), C = hex('#6d351a'); cap(m, [0, 0, 0], [0, -0.42, 0], 0.095, C, 0.055); cap(m, [0, -0.42, 0], [0.01, -0.8, 0], 0.052, C, 0.042); m.ball([0.02, -0.85, 0], 0.055, DARK, 0, [1.2, 0.8, 1], 7); return m; }
  function beacon(k) { var m = new KT.Mesh(), q = { amb: [2.4, 2.62], pol: [0.95, 1.46] }[k]; m.box(q[0] - 0.12, q[1], -0.55, q[0] + 0.12, q[1] + 0.05, 0.55, DARK, 0); m.box(q[0] - 0.1, q[1] + 0.05, -0.53, q[0] + 0.1, q[1] + 0.16, -0.06, hex(k === 'amb' ? '#1a49c8' : '#1a49c8'), 12); m.box(q[0] - 0.1, q[1] + 0.05, 0.06, q[0] + 0.1, q[1] + 0.16, 0.53, hex(k === 'amb' ? '#1a49c8' : '#b8141c'), 13); return m; }
  function crossMesh() { var m = new KT.Mesh(), R = hex('#c8141c'); [-1.035, 1.035].forEach(function (z) { m.quad([-1.6, 1.18, z], [4.6, 1.18, z], [4.6, 1.32, z], [-1.6, 1.32, z], R, 1); var z2 = z * 1.004; m.quad([0.3, 1.55, z2], [0.62, 1.55, z2], [0.62, 2.35, z2], [0.3, 2.35, z2], R, 1); m.quad([0.06, 1.79, z2], [0.86, 1.79, z2], [0.86, 2.11, z2], [0.06, 2.11, z2], R, 1); }); m.quad([1.1, 2.665, -0.16], [1.5, 2.665, -0.16], [1.5, 2.665, 0.16], [1.1, 2.665, 0.16], R, 1); return m; }

  /* what a person wears comes from the colour in the data */
  function person(n, child) {
    var m = new KT.Mesh(), SK = hex('#5b3a27'), T = hex(CLOTH[n] || CLOTH.blue), ell = function (y, a, b) { var o = []; for (var i = 0; i < 14; i++) { var t = i / 14 * 2 * PI; o.push([b * Math.cos(t), y, a * Math.sin(t)]); } return o; }; m.loft([ell(0.86, 0.15, 0.105), ell(1, 0.148, 0.103), ell(1.25, 0.188, 0.118), ell(1.38, 0.175, 0.1), ell(1.44, 0.09, 0.07), ell(1.46, 0.05, 0.05)], T, 0); m.tube([0, 1.43, 0], [0.012, 1.54, 0], 0.048, SK, 0, 9); m.ball([0.016, 1.62, 0], 0.1, SK, 0, [1, 1.2, 0.86], 14); m.ball([-0.012, 1.655, 0], 0.104, hex('#15110e'), 0, [1, 1.02, 0.92], 14);
    if (child) m.box(-0.24, 1.0, -0.13, -0.1, 1.38, 0.13, hex('#2d4f86'), 0); return m;
  }
  function arm(n) { var m = new KT.Mesh(), SK = hex('#5b3a27'), T = hex(CLOTH[n] || CLOTH.blue); cap(m, [0, 0, 0], [0, -0.17, 0], 0.052, T, 0.05); cap(m, [0, -0.15, 0], [-0.01, -0.29, 0], 0.041, SK, 0.036); cap(m, [-0.01, -0.29, 0], [0.05, -0.53, 0], 0.035, SK, 0.028); m.ball([0.065, -0.58, 0], 0.04, SK, 0, [0.9, 1.3, 0.6], 8); return m; }
  function legMesh(low, child) { var m = new KT.Mesh(), L = hex(child ? '#27406b' : '#2b3140'), SK = hex('#5b3a27'); if (!low) cap(m, [0, 0, 0], [0.005, -0.4, 0], 0.075, L, 0.054); else { cap(m, [0, 0, 0], [0, -0.38, 0], 0.052, child ? SK : L, 0.036); m.ball([0.05, -0.43, 0], 0.055, DARK, 0, [2, 0.7, 0.85], 9); } return m; }
  var tr = KT.tr, rz = KT.rz, mm = KT.mm, ry = KT.ry;
  function scaled(k) { return new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]); }
  function bodyParts(n) {
    if (figures()) return human(n);
    var c = n.c || 'blue', kid = n.mesh === 'child', sc = kid ? 0.74 : 1, S = scaled(sc), out = [], w = n.v > 0.15, ph = n.spin * (kid ? 5.2 : 3.9), a = w ? Math.sin(ph) * (n.v > 2.2 ? 0.75 : 0.42) : 0, K = kid ? 'k' : 'a'; out.push([mesh('p_' + K + c, function () { return person(c, kid); }), S]);
    mesh('p_' + K + 'th', function () { return legMesh(0, kid); }); mesh('p_' + K + 'sh', function () { return legMesh(1, kid); }); mesh('p_arm' + c, function () { return arm(c); });
    [-1, 1].forEach(function (k) { var t = a * k, kn = w ? Math.max(0, -Math.cos(ph) * k) * (n.v > 2.2 ? 1.1 : 0.7) : 0, H = mm(S, mm(tr(0, 0.88, k * 0.085), rz(t))); out.push(['p_' + K + 'th', H], ['p_' + K + 'sh', mm(H, mm(tr(0.005, -0.4, 0), rz(-kn)))]); out.push(['p_arm' + c, mm(S, mm(tr(0, 1.37, k * 0.205), mm(KT.rx(k * 0.08), rz(n.hold ? 1.35 : -t * 0.8))))]); });
    return out;
  }
  /* more things, by name: scene3d-show.js adds loads, a tractor, a trailer, ... */
  var THINGS = {};
  /* somebody who sits: H the hip, lean of the back, foot(s) where the feet are, arms(s) [shoulder, elbow, spread] */
  function sitter(n, H, lean, foot, arms) {
    var B = mm(tr(H[0], H[1], 0), mm(rz(lean), tr(0, -0.93, 0))); return human(Object.assign({ mesh: 'ped', woman: 0 }, n, { v: 0, spin: 0, pose: null }), { body: B, arms: arms, legs: function (s) { var f = foot(s), dx = f[0] - H[0], dy = f[1] - H[1], d = Math.min(0.83, Math.sqrt(dx * dx + dy * dy)), l1 = 0.43, l2 = 0.415, al = Math.atan2(dx, -dy), be = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ga = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); return [al + be - lean, PI - ga]; } }).concat(n.helmet ? [[mesh('t_helmet' + (n.helmet || ''), function () { return helmetMesh(n.helmet); }), mm(B, tr(0.01, 1.66, 0))]] : []);
  }
  function helmetMesh(c) { var m = new KT.Mesh(); m.ball([0, 0, 0], 0.155, hex(c === true ? '#e9e7e0' : c), 1, [1.06, 0.98, 0.9], 16); m.ball([0.035, -0.02, 0], 0.142, DARK, 2, [1.06, 0.55, 0.86], 14); return m; }
  function parts(n) {
    var k = n.mesh; if (k === 'ped' || k === 'child') return bodyParts(n);
    if (k === 'bike') { mesh('bike', bikeMesh); mesh('bikew', bikeWheel); var w = rz(-(n.spin || 0) / 0.335), c = n.c || 'green', o = [['bike', null], ['bikew', mm(tr(0, 0.335, 0), w)], ['bikew', mm(tr(1.05, 0.335, 0), w)]], q = -(n.spin || 0) * 1.3; if (n.empty) return o; if (figures()) { var lean = -0.30, H0 = [0.24, 0.90], Bd = mm(tr(H0[0], H0[1], 0), mm(rz(lean), tr(0, -0.93, 0))); return o.concat(human({ mesh: 'ped', c: c, v: 0, spin: 0, woman: 0 }, { body: Bd, arms: function (s) { return n.arms === 'off' ? [2.35, 0.5, 0.55] : n.arms === 'hold' && s < 0 ? [1.62, 0.05, 0.1] : [1.02, 0.30, 0.02]; }, legs: function (s) { var a = q + (s > 0 ? PI : 0), dx = 0.40 + 0.15 * Math.cos(a) - H0[0], dy = 0.29 + 0.15 * Math.sin(a) + 0.11 - H0[1], d = Math.min(0.83, Math.sqrt(dx * dx + dy * dy)), l1 = 0.43, l2 = 0.415, al = Math.atan2(dx, -dy), be = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ga = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); return [al + be - lean, PI - ga]; } })); }
      mesh('p_a' + c, function () { return person(c); }); mesh('p_ath', function () { return legMesh(0); }); mesh('p_ash', function () { return legMesh(1); }); mesh('p_arm' + c, function () { return arm(c); }); var B = mm(tr(0.26, 0.86, 0), mm(rz(-0.3), tr(0, -0.86, 0))); o.push(['p_a' + c, B]);
      [-1, 1].forEach(function (s) { var a = q + (s > 0 ? PI : 0), fx = 0.42 + 0.15 * Math.cos(a) - 0.02, fy = 0.29 + 0.15 * Math.sin(a) + 0.09, hx = 0.26, hy = 0.9, dx = fx - hx, dy = fy - hy, d = Math.min(0.79, Math.sqrt(dx * dx + dy * dy)), al = Math.atan2(dx, -dy), be = Math.acos(clamp((0.16 + d * d - 0.1521) / (0.8 * d), -1, 1)), ga = Math.acos(clamp((0.16 + 0.1521 - d * d) / (2 * 0.4 * 0.39), -1, 1)), H = mm(tr(hx, hy, s * 0.085), rz(al + be)); o.push(['p_ath', H], ['p_ash', mm(H, mm(tr(0.005, -0.4, 0), rz(-(PI - ga))))]); o.push(['p_arm' + c, mm(tr(0.41, 1.36, s * 0.2), rz(0.72))]); }); return o; }
    if (k === 'cow' && figures()) { var zz = n.v > 0.1 ? Math.sin(n.spin * 2.6) * 0.36 : 0; return [[limb('fig_cow_body', '#ffffff'), null]].concat([[1, 0.52, -0.13, 1], [2, 0.52, 0.13, -1], [3, -0.60, -0.13, -1], [4, -0.60, 0.13, 1]].map(function (e) { return [limb('fig_cow_l' + e[0], '#ffffff'), mm(tr(e[1], 0.95, e[2]), rz(zz * e[3]))]; })); }
    if (k === 'cow') { mesh('cow', cowMesh); mesh('cowleg', cowLeg); var z = n.v > 0.1 ? Math.sin(n.spin * 3) * 0.35 : 0; return [['cow', null], ['cowleg', mm(tr(0.55, 0.9, 0.16), rz(z))], ['cowleg', mm(tr(0.55, 0.9, -0.16), rz(-z))], ['cowleg', mm(tr(-0.6, 0.9, 0.17), rz(-z))], ['cowleg', mm(tr(-0.6, 0.9, -0.17), rz(z))]]; }
    if (k === 'ball') { mesh('ball', ballMesh); return [['ball', mm(tr(0, 0.13, 0), mm(rz(-n.spin / 0.13), tr(0, -0.13, 0)))]]; }
    if (k === 'tri') { mesh('tri', triMesh); return [['tri', scaled(1.25)]]; }
    if (k === 'cone') return [['cone', null]];
    return THINGS[k] ? THINGS[k](n) : [];
  }
  /* the figures of assets/world/people.glb (tools/amategeko/models/world_people.py): every limb is a mesh of its own; the coat takes the colour of the data */
  var FIG = null, JNT = { up: [-0.012, 1.405, 0.19], fo: [-0.008, -0.27, 0.025], th: [0, 0.93, 0.092], sh: [0.012, -0.43, 0.010] };
  function figures() {
    if (FIG) return FIG; var m = KT.model('people', 'world/'); if (KT.here(m) !== 1) return null; FIG = {};
    m.batches.forEach(function (b) { var k = b.part.name; (FIG[k] = FIG[k] || []).push(b); }); return FIG;
  }
  function limb(part, col) {
    var k = part + ':' + col; if (BUILT[k]) return k; var l = FIG[part], n = 0; l.forEach(function (b) { n += b.I.length; }); var d = KT.vbuf(n), out = new Uint8Array(d.b), q = 0, c = hex(CLOTH[col] || col || '#888888').map(function (x) { return Math.min(1, x * 1.02); });
    l.forEach(function (b) { var src = new Uint8Array(b.v.b); for (var i = 0; i < b.I.length; i++, q++) { out.set(src.subarray(b.I[i] * 28, b.I[i] * 28 + 28), q * 28); out[q * 28 + 15] = 0; if (b.kind === 'coat') for (var j = 0; j < 3; j++) out[q * 28 + 24 + j] = Math.round(out[q * 28 + 24 + j] * c[j]); out[q * 28 + 27] = 255; } }); BUILT[k] = d; return k;
  }
  function human(n, o) {
    var kid = n.mesh === 'child', who = kid ? 'child' : n.woman != null ? n.woman ? 'woman' : 'man' : /^(red|purple|orange)$/.test(n.c) ? 'woman' : 'man', c = kid ? 'white' : n.c || 'blue', S = kid ? scaled(0.75) : null, out = [], w = n.v > 0.15, run = n.v > 2.2, ph = n.spin * (kid ? 5.0 : 3.75), a = w ? Math.sin(ph) * (run ? 0.8 : who === 'woman' ? 0.34 : 0.44) : 0, P = function (k, M) { out.push([limb('fig_' + who + '_' + k, c), S ? mm(S, M) : M]); }, B = o && o.body || tr(0, w ? Math.abs(Math.cos(ph)) * 0.025 - 0.02 : 0, 0); P('body', B);
    [['R', 1], ['L', -1]].forEach(function (e) { var k = e[1], up = JNT.up, fo = JNT.fo, th = JNT.th, sh = JNT.sh, t = a * k, kn = w ? Math.max(0, -Math.cos(ph) * k) * (run ? 1.3 : 0.75) + 0.05 : 0, q = o && o.legs ? o.legs(k) : [t, kn], r = o && o.arms ? o.arms(k) : [-t * 0.85, 0.18 + (w ? Math.max(0, -t) * 0.7 : 0) + (run ? 0.9 : 0), 0.04]; if (n.pose === 'wave' && k > 0) r = [2.6, 0.5, 0.25]; if (n.pose === 'phone' && k > 0) r = [0.7, 2.1, 0.05]; if (n.pose === 'hold' && k > 0) r = [1.45, 0.1, 0.1];
      var T = mm(B, mm(tr(th[0], th[1], k * th[2]), rz(q[0]))), A = mm(B, mm(tr(up[0], up[1], k * up[2]), mm(KT.rx(-k * r[2]), rz(r[0])))); P('th' + e[0], T); P('sh' + e[0], mm(T, mm(tr(sh[0], sh[1], k * sh[2]), rz(-q[1])))); P('up' + e[0], A); P('fo' + e[0], mm(A, mm(tr(fo[0], fo[1], k * fo[2]), rz(r[1])))); });
    return out;
  }
  function names(n) { parts(Object.assign({}, n, { spin: 0, v: 0 })); }

  /* ---------- weather and light ---------- */
  function weather(sc, o) {
    var w = sc.wx; if (!w) return null; var q = { wp: [0, 0, 0, 34], wd: [1, 0, 0, 0], street: 0, face: 1, cab: [1, 1, 1], cabsun: [1, 1, 1] };
    if (w === 'night') return Object.assign(q, { amb: [0.075, 0.095, 0.15], sun: [0.018, 0.024, 0.045], fogc: [0.045, 0.062, 0.105], haze: [25, 0.006, 0.7, 0], sky: [0.05, 0.07, 0.14, 0], hills: [0.05, 0.07, 0.12, 0], cab: [0.36, 0.38, 0.46], cabsun: [0.03, 0.03, 0.04], street: o && o.street ? 1.25 : 0, dark: 1, face: 3.4 });
    if (w === 'fog') return Object.assign(q, { amb: [0.95, 0.95, 0.95], sun: [0.16, 0.16, 0.16], fogc: [0.80, 0.825, 0.845], haze: [3, 0.034, 1, 0.12], sky: [1, 1, 1, 1], hills: [1, 1, 1, 1], cab: [0.8, 0.8, 0.8], cabsun: [0.12, 0.12, 0.12] });
    return Object.assign(q, { amb: [0.72, 0.76, 0.82], sun: [0.10, 0.10, 0.11], fogc: [0.60, 0.645, 0.69], haze: [12, 0.0085, 0.96, 1], sky: [0.5, 0.52, 0.56, 0.55], hills: [0.5, 0.54, 0.58, 0.5], cab: [0.72, 0.74, 0.78], cabsun: [0.08, 0.08, 0.08] });
  }
  function rainOn(g, t, w, h, seat) { if (seat) return; var i, r = function (n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, k = w / 400; g.strokeStyle = 'rgba(225,235,248,.42)'; g.lineWidth = Math.max(0.7, k); g.beginPath(); for (i = 0; i < 90; i++) { var x = (r(i) * 420 + t * 20) % 420 * k, y = (r(i + 200) * 1.1 + t * (1.3 + r(i + 90) * 0.4)) % 1.1 * h; g.moveTo(x, y); g.lineTo(x - 2.4 * k, y + 12 * k); } g.stroke(); if (!seat) return; for (i = 0; i < 40; i++) { var a = 1 - (t * 0.35 + r(i + 7)) % 1, X = r(i + 300 + Math.floor(t * 0.35 + r(i + 7))) * w, Y = r(i + 350) * h * 0.55, R = (1 + r(i) * 2) * k; g.fillStyle = 'rgba(235,243,255,' + 0.3 * a + ')'; g.beginPath(); g.ellipse(X, Y, R, R * 1.25, 0, 0, 7); g.fill(); } }

  /* ---------- a scene: draws the shared renderer into its own canvas ---------- */
  function stage(box, set, wx) {
    var E = engine(), cv = document.createElement('canvas'), g = cv.getContext('2d'), st = { cv: cv, g: g, set: set, cam: set.cam, gone: false, last: null }; cv.className = 'sm-canvas s3-canvas'; cv.setAttribute('aria-hidden', 'true');
    function mount() { var G = E.g; if (E.key === set.key && E.of) { if (E.of !== st) { E.course.set = set; G.set(''); } } else { E.course = { id: 'set', set: set }; G.load(E.course, set.type); E.key = set.key; } if (E.of !== st) { E.of = st; st.pose = null; if (set.K) { G.cluster(set.K); set.K.dirty = true; } if (set.scr) { G.screen(set.scr); set.scr.dirty = true; } } }
    st.size = function () { var r = box.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); st.w = Math.max(40, r.width || 360); st.h = Math.max(30, r.height || st.w * 0.75); var W = Math.round(st.w * d), H = Math.round(st.h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } st.d = d; };
    st.ready = function (f) { mount(); E.g.ready(function () { if (!st.gone && E.of === st) E.g.extra(); f(); }); };
    st.render = function (s, o) {
      if (st.gone) return; st.size(); mount(); var G = E.g; G.wx = wx ? wx(s, o, st.cam) : null; G.pad = { b: 0, t: 0 }; if (G.cam !== st.cam) { G.set(st.cam); G.jump(); G.cam = st.cam; } if (set.K && st.cam === 'driver') { Cockpit.dials(set.K, s, set.veh, { eng: set.eng, blink: (o.time * 1.45 % 1) < 0.55, lights: o.lights }); set.K.dirty = true; }
      G.yaw = st.yaw || 0; G.size({ left: 0, top: 0, width: st.w, height: st.h }); st.last = [s, o]; if (o.pose_) { if (G.acting() !== o.pose_ || st.pose !== o.pose_) { G.act(o.pose_, !st.pose || o.still); st.pose = o.pose_; } } G.still(s, o); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(E.cv, 0, 0, cv.width, cv.height); st.vp = G.vp; st.eye = G.eye;
    };
    /* a second look at one thing, in a round window at the top of the picture */
    st.inset = function (cam, at, s, o) { var G = E.g, vp = st.vp, eye = st.eye, r = cv.height * 0.2, x = cv.width * at, y = r + cv.height * 0.03, H = E.cv.height, W = E.cv.width, q = Math.min(W, H); G.set(cam); G.jump(); G.cam = cam; G.still(s, o); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(E.cv, (W - q) / 2, (H - q) / 2, q, q, x - r, y - r, 2 * r, 2 * r); g.restore(); g.lineWidth = r * 0.06; g.strokeStyle = '#ffd24a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); st.vp = vp; st.eye = eye; };
    /* a point of the scene on the canvas, 0 to 1; null when it is behind the eye */
    st.at = function (x, h, y) { var m = st.vp; if (!m) return null; var w = m[3] * x + m[7] * h + m[11] * y + m[15]; if (w < 0.2) return null; return [(m[0] * x + m[4] * h + m[8] * y + m[12]) / w * 0.5 + 0.5, 0.5 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / w * 0.5, w]; };
    return st;
  }
  function meshesInto(set) { return function (up, B) { set.actors.forEach(names); if (set.kinds.indexOf('coaster') >= 0 || set.amb) { mesh('x_amb', function () { return beacon('amb'); }); mesh('x_cross', crossMesh); } mesh('x_pol', function () { return beacon('pol'); }); Object.keys(BUILT).forEach(function (k) { if (!B[k]) up(k, BUILT[k]); }); if (!B.cone && set.cones) up('cone', coneMesh()); if (!B.soft) { var m = new KT.Mesh(); for (var i = 0; i < 24; i++) { var a = i / 12 * PI, b = (i + 1) / 12 * PI; m.tri([0, 0, 0], [Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [0, 0, 0, 0], 0); } var d = m.data(); for (i = 0; i < d.n; i += 3) new Uint8Array(d.b)[i * 28 + 27] = 255; up('soft', d); up('halo', haloMesh()); up('rain', rainMesh(420, 1)); } }; }
  /* a light that shines: bright in the middle, then quickly fainter */
  function haloMesh() { var R = [[0, 1], [0.07, 0.8], [0.16, 0.36], [0.34, 0.13], [0.62, 0.04], [1, 0]], n = 20, v = KT.vbuf((R.length - 1) * n * 6), q = 0, p = function (r, a, c) { v.put(q++, r * Math.cos(a), 0, r * Math.sin(a), 0, 1, 0, 0, 0, 0, 0, 0, 0, c); }; for (var i = 1; i < R.length; i++) for (var j = 0; j < n; j++) { var a = j / n * 2 * PI, b = (j + 1) / n * 2 * PI, x = R[i - 1], y = R[i]; p(x[0], a, x[1]); p(y[0], a, y[1]); p(y[0], b, y[1]); p(x[0], a, x[1]); p(y[0], b, y[1]); p(x[0], b, x[1]); } return v; }
  /* rain: thin streaks in a box round the eye */
  function rainMesh(n, k) { var r = rng(11), v = KT.vbuf(n * 6), q = 0; for (var i = 0; i < n; i++) { var a = r() * 2 * PI, d = 1.6 + r() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d, y = r() * 8, w = (0.0035 + d * 0.0011) * (0.5 + k / 2), l = (0.35 + r() * 0.3) * k, c = Math.cos(a + PI / 2) * w, s = Math.sin(a + PI / 2) * w, P = [[x - c, y, z - s], [x + c, y, z + s], [x + c, y + l, z + s], [x - c, y, z - s], [x + c, y + l, z + s], [x - c, y + l, z - s]]; P.forEach(function (e) { v.put(q++, e[0], e[1], e[2], 0, 1, 0, 0, 0, 0, 1, 1, 1, 1); }); } return v; }
  function coneMesh() { var m = new KT.Mesh(), O = hex('#ee5a16'), W = hex('#f4f4f0'), R = [[0.035, 0.18], [0.16, 0.148], [0.27, 0.115], [0.36, 0.09], [0.46, 0.06], [0.7, 0.022]]; m.box(-0.2, 0, -0.2, 0.2, 0.04, 0.2, DARK, 0); R.slice(1).forEach(function (q, i) { m.tube([0, R[i][0], 0], [0, q[0], 0], R[i][1], i === 1 || i === 3 ? W : O, 0, 16, q[1]); }); return m; }

  /* ---------- moving vehicles ---------- */
  var VK = { car: 'car', carside: 'car', taxi: 'car', bus: 'bus', truck: 'truck', moto: 'moto', motoside: 'moto', amb: 'coaster', coaster: 'coaster', van: 'coaster', police: 'car' };
  function VEH(k) { return Vehicle.VEH[k]; }
  function actor(a) { var k = VK[a.k]; if (k) { var add = a.k === 'amb' || a.amb ? ['x_cross', 'x_amb'] : a.k === 'police' ? ['x_pol'] : null; if (a.amb) k = 'coaster'; return { k: k, c: add && add[0] === 'x_cross' ? 'white' : a.c, add: add, siren: !!add, v: 0, spin: 0, max: 1, h: 0 }; } return { mesh: a.k === 'cones' ? 'cone' : a.k, k: a.k === 'cones' ? 'cone' : a.k, c: a.c, v: 0, spin: 0, h: 0, fa: a.k === 'cow' ? 1.1 : a.k === 'bike' ? 0.9 : 0.4, fb: a.k === 'cow' ? 0.5 : 0.35 }; }
  function setOf(key, type, actors, cams, place) { var s = { key: key, type: type, veh: VEH(type), actors: actors.filter(function (n) { return n.mesh; }), kinds: actors.filter(function (n) { return !n.mesh; }).map(function (n) { return n.k; }).filter(function (k, i, l) { return l.indexOf(k) === i; }), cams: cams, place: place, parts: parts, cones: actors.some(function (n) { return n.mesh === 'cone'; }) }; s.people = s.actors.some(function (n) { return /^(ped|child|bike|cow)$/.test(n.mesh); }); s.meshes = meshesInto(s); if (type === 'car') s.eyes = { w: [1.02, 0.10, -0.105, -0.12], t: [1.12, 0.15, -0.09, -0.1] }; return s; }
  function dash(set) { if (!window.Cockpit || set.K) return; set.K = Cockpit.canvas(1024, 512); set.scr = Cockpit.canvas(512, 256); var c = set.scr.getContext('2d'); c.fillStyle = '#0a1a33'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#cfe0fb'; c.font = '700 40px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('Amategeko', 256, 122); c.font = '600 24px Inter, Arial, sans-serif'; c.fillStyle = '#8fa9d4'; c.fillText('y’umuhanda', 256, 160); set.eng = Cockpit.life(null, state(set.type), 1); }
  function state(type) { var s = Vehicle.make(type); s.on = true; s.hand = 0; s.belt = true; s.gear = Vehicle.VEH[type].auto ? 'D' : 1; s.foot = false; return s; }
  /* the ego vehicle as the dashboard shows it: real speed of the scene, the gear a driver would use at that speed, brake and accelerator from the change of speed */
  function driveState(s, set, v, a, sig) { var V = set.veh, k = Math.abs(v) * 3.6; s.v = v; s.a = a; s.brake = a < -0.7 || k < 0.6 ? clamp(-a / 5, 0.3, 1) : 0; s.gas = a > -0.2 && k > 0.6 ? clamp(0.18 + a / 5, 0.1, 0.8) : 0; s.left = sig === 'L'; s.right = sig === 'R'; s.gear = v < -0.1 ? 'R' : V.auto ? 'D' : k < 0.6 ? 1 : V.moto ? clamp(1 + Math.floor(k / 16), 1, 5) : clamp(1 + Math.floor(k / 17), 1, 5); s.clutch = k < 0.6 && !V.auto ? 1 : 0; var r = V.auto || k < 0.6 ? V.idle + (k > 1 ? k * 28 : 0) : Math.max(V.idle, Math.abs(v) * (s.gear === 'R' ? V.kr : V.k[s.gear])); s.w = r * PI / 30; return s; }

  window.Scene3D = { air: function (up, B) { if (!B.halo) up('halo', haloMesh()); if (!B.rain) { up('rain', rainMesh(760, 1)); up('drizzle', rainMesh(330, 0.6)); } }, free: function () { if (ENG) { ENG.g.free(); ENG = null; } }, on: on, U: U, engine: engine, world: world, stage: stage, setOf: setOf, dash: dash, state: state, driveState: driveState, actor: actor, sheet: sheet, pix: pix, post: post, weather: weather, rainOn: rainOn, strip: strip, things: THINGS, parts: parts, mesh: mesh, sitter: sitter, human: human, figures: figures, scaled: scaled, centre: centre, edges: edges, slab: slab, rng: rng, SIDE: SIDE, VK: VK, clamp: clamp, still: still, meshes: BUILT, C: { LINE: LINE, YEL: YEL, ASPH: ASPH, LAT: LAT, CONC: CONC, DARK: DARK }, free: function () { if (ENG) { ENG.g.free(); ENG = null; } } };
})();
