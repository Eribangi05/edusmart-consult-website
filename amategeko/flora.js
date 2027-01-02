/* flora.js: trees, palms, shrubs, flower borders, tufts of grass and the worn look of the road in the driving world (world3d.js, ground3d.js).
   Far away a tree is a standing picture; near the vehicle the same tree is a light mesh of leaf twigs, turned so that the change is hardly seen.
   Everything is made in Blender by tools/amategeko/models/world_flora.py: flora2.webp (one picture for all), flora2.bin (the meshes).
   Which plant stands where is INVENTED: the file of the world gives places, pick() chooses a kind that fits the place (middle strip, street, garden, open land).
     Flora.pick(q, W, n)     {k, s, g}: kind, size, tint for a standing thing of tile n; always the same for the same place
     Flora.tile(W, n, o, Buf) puts shade, wear of the road and bare earth into the layers of a tile, returns the standing pictures
     Flora.start(gl)         the near meshes on the graphics card: step(eye, ...) and draw(...) */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(root); else root.Flora = make(root); })(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  /* written by world_flora.py: x, y, w, h on the sheet; H height of the picture in metres, R half breadth of the crown, n corners and at place in flora2.bin */
  var T = {"cell":{"royal":{"at":[0,0,256,384],"H":10.6,"R":2.8,"n":1128,"o":0},"royal2":{"at":[256,0,256,384],"H":10.6,"R":2.7,"n":1032,"o":18048},"date":{"at":[512,0,256,384],"H":8.8,"R":2.45,"n":1600,"o":34560},"grev":{"at":[768,0,256,384],"H":10.15,"R":1.86,"n":2876,"o":60160},"grev2":{"at":[1024,0,256,384],"H":8.95,"R":1.91,"n":2508,"o":106176},"euca":{"at":[1280,0,256,384],"H":11.15,"R":1.93,"n":2396,"o":146304},"euca2":{"at":[1536,0,256,384],"H":9.95,"R":2.15,"n":2088,"o":184640},"norfolk":{"at":[1792,0,256,384],"H":9.5,"R":2.09,"n":1432,"o":218048},"ficus":{"at":[0,384,341,300],"H":6.0,"R":2.32,"n":2080,"o":240960},"mango":{"at":[341,384,341,300],"H":5.7,"R":2.75,"n":2308,"o":274240},"acacia":{"at":[682,384,341,300],"H":6.0,"R":2.93,"n":2720,"o":311168},"flame":{"at":[1023,384,341,300],"H":6.0,"R":2.78,"n":2384,"o":354688},"jaca":{"at":[1364,384,341,300],"H":6.6,"R":2.5,"n":2468,"o":392832},"feather":{"at":[1705,384,341,300],"H":7.2,"R":2.45,"n":2480,"o":432320},"young":{"at":[0,684,256,256],"H":4.0,"R":2.02,"n":568,"o":472000},"young2":{"at":[256,684,256,256],"H":4.0,"R":2.08,"n":488,"o":481088},"banana":{"at":[512,684,256,256],"H":4.0,"R":1.71,"n":1040,"o":488896},"banana2":{"at":[768,684,256,256],"H":4.0,"R":1.58,"n":1360,"o":505536},"boug":{"at":[1024,684,256,256],"H":2.6,"R":1.25,"n":1224,"o":527296},"boug2":{"at":[1280,684,256,256],"H":2.6,"R":1.3,"n":1236,"o":546880},"cypress":{"at":[1536,684,256,256],"H":1.75,"R":0.3,"n":136,"o":566656},"ball":{"at":[1792,684,256,256],"H":1.25,"R":0.71,"n":320,"o":568832}},"strip":{"lily":[0,1452,1024,150],"lily2":[0,1602,1024,150],"strap":[0,1752,1024,90],"hedge":[0,1842,1024,126],"tuft":[0,1968,1024,80]},"shade":{"palm":{"at":[1024,1708,176,176],"R":3.11,"H":10.6},"round":{"at":[1200,1708,176,176],"R":3.17,"H":6.0},"flat":{"at":[1376,1708,176,176],"R":3.71,"H":6.0},"tall":{"at":[1552,1708,176,176],"R":2.98,"H":10.15}},"top":{"palm":{"at":[1024,1884,164,164]},"round":{"at":[1188,1884,164,164]},"flat":{"at":[1352,1884,164,164]},"tall":{"at":[1516,1884,164,164]}},"mark":{"patch":[1792,1452,256,256],"crack":[1728,1708,320,176],"track":[1680,1884,128,164],"oil":[1808,1884,120,164],"crack2":[1928,1884,120,164]}};
  var S = 2048, PI = Math.PI, SUNX = 0.525, SUNZ = -0.45, FOOT = { 0: 2.4, 1: 2.8, 2: 2.2, 3: 2, 4: 1.4, 5: 1.4, 6: 1.4 };
  /* height of the grown plant in metres, from and to; kind of shade; how far the crown may reach over the road */
  var KIND = {
    royal: [8.2, 10.8, 'palm'], royal2: [7.2, 9.4, 'palm'], date: [6.4, 9, 'palm'], young: [3, 4.1, 'palm'], young2: [2.4, 3.4, 'palm'], grev: [8.5, 12.5, 'tall'], grev2: [7.5, 11, 'tall'], euca: [10, 14.5, 'tall'], euca2: [9, 13, 'tall'], norfolk: [6.5, 10.5, 'tall'],
    ficus: [5, 7.6, 'round'], mango: [4.6, 6.8, 'round'], acacia: [4.9, 6.6, 'flat'], flame: [4.7, 6.2, 'flat'], jaca: [5.6, 8.2, 'round'], feather: [6.2, 9.2, 'round'], banana: [2.8, 4.1, 'round'], banana2: [2.6, 3.8, 'round'], boug: [1.5, 2.7, 'round'], boug2: [1.4, 2.4, 'round'], cypress: [1.3, 2.3, 'tall'], ball: [0.75, 1.15, 'round'] };
  function hash(x, y, k) { var v = Math.sin(x * 12.9898 + y * 78.233 + (k || 0) * 37.719) * 43758.5453; return v - Math.floor(v); }
  function of(list, r) { var s = 0, i; for (i = 1; i < list.length; i += 2) s += list[i]; r *= s; for (i = 1; i < list.length; i += 2) { r -= list[i]; if (r < 0) return list[i - 1]; } return list[0]; }
  /* mixes: name, share */
  var STREET = ['jaca', 'grev', 'ficus', 'feather', 'grev2', 'acacia', 'jaca', 'feather'], ROW = ['royal', 'young', 'royal2', 'young', 'date'];
  var MIX = {
    garden: ['mango', 18, 'banana', 9, 'banana2', 8, 'boug', 11, 'boug2', 6, 'ficus', 7, 'jaca', 7, 'grev2', 8, 'young', 7, 'young2', 4, 'cypress', 5, 'flame', 4, 'ball', 5, 'date', 2, 'feather', 4, 'norfolk', 1],
    open: ['euca', 14, 'euca2', 10, 'grev', 14, 'grev2', 8, 'acacia', 9, 'feather', 9, 'ficus', 8, 'mango', 9, 'jaca', 5, 'flame', 3, 'boug', 4, 'banana', 6, 'date', 2, 'norfolk', 1],
    low: ['ball', 48, 'boug', 13, 'boug2', 7, 'cypress', 24, 'young2', 8], small: ['boug', 28, 'banana2', 22, 'ball', 20, 'cypress', 16, 'boug2', 14], park: ['acacia', 3, 'jaca', 3, 'feather', 2, 'flame', 1] };
  function boxes(W, n) { var t = W.tile(n); return t.bb || (t.bb = t.b.map(function (q) { var b = [1e9, 1e9, -1e9, -1e9]; q.p.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b; })); }
  /* metres to the nearest house of the tile (its box) */
  function room(W, n, x, y) { var d = 99; boxes(W, n).forEach(function (b) { var a = Math.max(b[0] - x, x - b[2], 0), c = Math.max(b[1] - y, y - b[3], 0); d = Math.min(d, Math.sqrt(a * a + c * c)); }); return d; }
  function pick(q, W, n) {
    var x = q.x, y = q.y, r = hash(x, y, 1), near = W.nearest(x, y), d = near ? near.off - near.e.w / 2 : 99, free = room(W, n, x, y), k, e = near ? near.e.n : 0, big = near && near.e.c <= 3;
    var park = root.Landmarks && Landmarks.LIST.some(function (L) { return L.ring && Math.abs(L.x - x) < 55 && Math.abs(L.z - y) < 55; });
    if (q.k === 4 || q.k === 7 && d < 9 && big) { k = ROW[Math.floor(hash(e, 3, 2) * 5)]; if (q.k === 4 && /^KN 5 /.test(near.e.name)) k = r < 0.3 ? 'royal' : r < 0.74 ? 'royal2' : 'date';       /* the line of palms in the middle of this avenue: KIG-PAR-ROAD-001 to -003, KIG-PAR-LMK-003 */
      else if (q.k === 7 && k !== 'young') k = r < 0.7 ? 'young' : 'young2'; else if (r > 0.86) k = 'young2'; }
    else if (q.k === 3) k = of(MIX.low, r);
    else if (q.k === 7) k = r < 0.55 ? 'young' : r < 0.8 ? 'date' : 'royal2';
    else if (park) k = of(MIX.park, r);
    else if (big && d < 6.5) k = r < 0.62 ? STREET[Math.floor(hash(e, 5, 3) * 8)] : STREET[Math.floor(hash(x, y, 4) * 8)];
    else { var g = free < 13 ? MIX.garden : MIX.open; k = of(g, hash(Math.floor(x / 45), Math.floor(y / 45), 5) < 0.5 || g === MIX.garden ? r : (r * 0.35 + hash(Math.floor(x / 45), Math.floor(y / 45), 6)) % 1); }
    if (KIND[q.n]) { k = q.n; free = 99; }                               /* asked for by name: landmarks.js */
    var K = KIND[k], C = T.cell[k], u = hash(x, y, 7), h = K[0] + (K[1] - K[0]) * u, lim = Math.min(free + 0.9, d > 0 ? d + 2.6 : 9), R = C ? C.R / C.H : 0.4;
    if (KIND[q.n] && q.b) h *= q.b / 100;
    if (h * R > lim) { h = Math.max(K[0] * 0.8, lim / R); if (h * R > lim + 0.7) { k = q.k === 4 ? 'young2' : of(MIX.small, hash(x, y, 8)); K = KIND[k]; h = K[0] + (K[1] - K[0]) * u * 0.6; } }
    return { k: k, h: h, a: hash(x, y, 9), g: 0.86 + 0.16 * hash(x, y, 10), w: hash(x, y, 11) };
  }

  /* ---- the ground of a tile: which places are green ---- */
  function lawn(W, n) {
    var t = W.tile(n); if (t.lawn) return t.lawn; var N = 20, C = 200 / N, net = {}, at = function (v) { return Math.max(0, Math.min(N - 1, Math.floor((v + 100) / C))); };
    t.s.forEach(function (q) { if (q.k < 4 || q.k > 6) return; for (var i = 0; i < q.i.length; i += 3) { var p = []; for (var j = 0; j < 3; j++) p.push(q.v[q.i[i + j] * 2] / 100, q.v[q.i[i + j] * 2 + 1] / 100); p.push(q.k); for (var a = at(Math.min(p[0], p[2], p[4])); a <= at(Math.max(p[0], p[2], p[4])); a++) for (var b = at(Math.min(p[1], p[3], p[5])); b <= at(Math.max(p[1], p[3], p[5])); b++) (net[a * N + b] = net[a * N + b] || []).push(p); } });
    /* 4 and 6 mown (middle strip, verge), 5 open ground, 0 not green */
    return t.lawn = function (x, y) { x -= t.ox; y -= t.oy; if (Math.abs(x) > 100 || Math.abs(y) > 100) return 0; var l = net[at(x) * N + at(y)] || []; for (var i = 0; i < l.length; i++) { var p = l[i], a = (p[2] - p[0]) * (y - p[1]) - (p[3] - p[1]) * (x - p[0]), b = (p[4] - p[2]) * (y - p[3]) - (p[5] - p[3]) * (x - p[2]), c = (p[0] - p[4]) * (y - p[5]) - (p[1] - p[5]) * (x - p[4]); if (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0) return p[6]; } return 0; };
  }
  /* pieces of road per tile: [edge, s from, s to] */
  function pieces(W, n) { W.pcs = W.pcs || {}; if (W.pcs[n]) return W.pcs[n]; var t = W.tile(n), l = W.pcs[n] = []; W.beside(t, 0).forEach(function (e) { if (!e.paved) return; var m = Math.max(1, Math.round(e.L / 5)); for (var i = 0; i < m; i++) { var c = W.on(e, (i + 0.5) / m * e.L, 0); if (Math.abs(c.x - t.ox) <= 100 && Math.abs(c.y - t.oy) <= 100 && W.at(c.x, c.y) === n) l.push([e, i / m * e.L, (i + 1) / m * e.L]); } }); return l; }
  function uv(c, i) { i = i || 0; return [(c[0] + i) / S, (c[1] + i) / S, (c[0] + c[2] - i) / S, (c[1] + c[3] - i) / S]; }
  function ground(W, n, o) {
    var H = W.H, green = lawn(W, n), M = T.mark, TR = uv(M.track, 4), DUST = [0.42, 0.29, 0.18], EARTH = [0.5, 0.5, 0.5];
    function flat(c, ux, uz, w, l, q, al, turn) { var f = function (a, b) { var x = c.x + ux * a * l - uz * b * w, z = c.y + uz * a * l + ux * b * w; return [x, H(x, z) + 0.027, z]; }, U = [[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]]; if (turn) U = [U[1], U[2], U[3], U[0]]; o.shade.quad(f(-0.5, -0.5), f(0.5, -0.5), f(0.5, 0.5), f(-0.5, 0.5), 0, [0, 0, 0], U, al); }
    pieces(W, n).forEach(function (p) {
      var e = p[0], a = p[1], b = p[2], w = e.w, lanes = e.ow ? Math.max(1, Math.round(w / 3.4)) : w > 11 ? 4 : 2, lw = w / lanes, strong = e.c <= 2 ? 0.13 : e.c === 3 ? 0.11 : 0.07, i, k;
      /* two darker ways of the wheels in every lane, not where roads meet */
      if (a > w * 0.6 && b < e.L - w * 0.6) for (i = 0; i < lanes; i++) for (k = -1; k < 2; k += 2) strip(o.shade, W, e, a, b, -w / 2 + (i + 0.5) * lw + k * 0.78, 0.62, [TR[0], TR[2]], [TR[1] + (TR[3] - TR[1]) * ((a / 21) % 1) * 0.7, 0.3], strong, 0.026);
      /* repaired places, cracks, oil */
      var z = hash(a, e.n, 12), m = W.on(e, (a + b) / 2, (hash(a, e.n, 13) - 0.5) * (w - 2.4)), c = Math.cos(m.h), s = Math.sin(m.h); if (z < 0.022) flat(m, c, s, 1 + z * 28, 1.6 + z * 30, uv(M.patch, 4), 0.62, z * 1000 % 1 < 0.5); else if (z < 0.09) flat(m, c, s, 1.6 + z * 5, 4 + z * 8, uv(z < 0.11 ? M.crack : M.crack2, 3), e.c < 3 ? 0.42 : 0.62, 0); else if (z < 0.13) flat(m, c, s, 1, 1.3, uv(M.oil, 3), 0.75, 0);
      /* bare earth where the grass meets the path */
      var f = w / 2 + (FOOT[e.c] || 0.4); [-1, 1].forEach(function (g) { var q = W.on(e, (a + b) / 2, g * (f + 0.45)); if (!green(q.x, q.y)) return; verge(o.green, W, e, a, b, g * (f - 0.3), g * (f + (e.c < 4 ? 1.9 : 1))); });
    });
  }
  function strip(b, W, e, s0, s1, d, wd, u, v, al, up) { var P = W.on(e, s0, d - wd / 2), Q = W.on(e, s1, d - wd / 2), R_ = W.on(e, s1, d + wd / 2), Z = W.on(e, s0, d + wd / 2), y = function (p) { return [p.x, W.H(p.x, p.y) + up, p.y]; }; b.quad(y(P), y(Q), y(R_), y(Z), 0, [0, 0, 0], [[u[0], v[0]], [u[0], v[0] + v[1] * (T.mark.track[3] / S)], [u[1], v[0] + v[1] * (T.mark.track[3] / S)], [u[1], v[0]]], al); }

  function verge(b, W, e, s0, s1, d0, d1) { var c = [0.467, 0.502, 0.247], m = W.on(e, (s0 + s1) / 2), ax = Math.round(m.x / 1e4) * 1e4, az = Math.round(m.y / 1e4) * 1e4, p = [[s0, d0, 0], [s1, d0, 0], [s1, d1, 1], [s0, d0, 0], [s1, d1, 1], [s0, d1, 1]].map(function (q) { var z = W.on(e, q[0], q[1]), g = W.grade(z.x, z.y), l = Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]); return [z.x, W.H(z.x, z.y) + 0.112, z.y, [-g[0] / l, 1 / l, -g[1] / l], q[2]]; }); p.forEach(function (v) { b.v(v[0], v[1], v[2], v[3], 5, v[0] - ax, v[2] - az, c, v[4]); }); }

  /* ---- a tile ---- */
  var PLANT = { 3: 1, 4: 1, 7: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1, 17: 1 };
  function list(W, n) { var t = W.tile(n); return t.flora || (t.flora = t.th.concat(root.Yards ? root.Yards.plan(W, n).p : []).filter(function (q) { return PLANT[q.k]; }).map(function (q) { var p = pick(q, W, n); p.x = q.x; p.z = q.y; p.y = W.H(q.x, q.y) + 0.06; p.s = p.h / (T.cell[p.k] || { H: 1 }).H; return p; })); }
  function cards(l, vbuf) {
    var b = vbuf(l.length * 6), i = 0; l.forEach(function (p) { var C = T.cell[p.k], c = C.at, u = uv(c, 1), A = c[2] / c[3] / 2, f = p.w > 0.5, u1 = f ? u[2] : u[0], u2 = f ? u[0] : u[2]; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (e) { b.put(i++, p.x, p.y, p.z, e[0] * A, e[1], 0, 0, e[0] < 0 ? u1 : u2, e[1] ? u[1] : u[3], p.g * (0.96 + 0.08 * p.w), p.g, p.g * 0.94, p.h / 16); }); }); return b;
  }
  function shades(W, l, o) {
    l.forEach(function (p) {
      var g = KIND[p.k][2], c = T.shade[g], t = T.top[g], C = T.cell[p.k], s = p.h / c.H * 1, R = c.R * s, E = SUNX * p.h + 2 * R, low = p.h < 3 && g === 'round'; if (low) { R = C.R * p.s; E = 2 * R; }
      var U = low ? uv(t.at, 2) : uv(c.at, 2), f = function (a, b) { var x = p.x - R + E * a + (low ? 0.2 * R : 0), z = p.z + R - E * b; return [x, W.H(x, z) + 0.16, z]; }, m = E > 7 ? 2 : 1, i, j, u = function (a, b) { return [U[0] + (U[2] - U[0]) * a, U[3] + (U[1] - U[3]) * b]; };
      for (i = 0; i < m; i++) for (j = 0; j < m; j++) { var a0 = i / m, a1 = (i + 1) / m, b0 = j / m, b1 = (j + 1) / m; o.shade.quad(f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1), 0, [0, 0, 0], [u(a0, b0), u(a1, b0), u(a1, b1), u(a0, b1)], 1); }
      var r = C.R * p.s * 1.05, y = p.y + p.h * 0.85, V = uv(t.at, 2), q = p.a * 6.28, co = Math.cos(q) * r * 1.414, si = Math.sin(q) * r * 1.414; o.crowns.quad([p.x + co, y, p.z + si], [p.x - si, y, p.z + co], [p.x - co, y, p.z - si], [p.x + si, y, p.z - co], 0, [p.g, p.g, p.g], [[V[0], V[3]], [V[2], V[3]], [V[2], V[1]], [V[0], V[1]]]);
    });
  }
  /* flowers and hedges along a line of 4 m pictures. rows: metres aside, height, how much darker */
  var ROWS = { lily: [[-0.27, 0.62, 0.8], [0, 0.78, 0.92], [0.27, 0.66, 1]], strap: [[-0.24, 0.44, 0.8], [0, 0.52, 0.92], [0.24, 0.46, 1]] };
  function border(o, q, H) {
    var l = q.p, i, k = q.k === 4 ? hash(l[0][0], l[0][1], 15) < 0.55 ? 'lily' : 'lily2' : q.k === 5 ? 'strap' : 'hedge', c = T.strip[k], v0 = (c[1] + 1) / S, v1 = (c[1] + c[3] - 1) / S, s = hash(l[0][0], l[0][1], 16) * 4, UX = c[2] / S / 4, U0 = c[0] / S, rows = ROWS[k === 'lily2' ? 'lily' : k];
    function side(a, nx, ny, dx, dz, t, e, off, h0, h1, g, sh, vv, off2) { var P = function (r, y, w) { var x = a[0] + dx * r + nx * w, z = a[1] + dz * r + ny * w; return [x, H(x, z) + 0.09 + y, z]; }, u = ((s + sh) % 4) * UX, u1 = U0 + u, u2 = u1 + (e - t) * UX, over = u2 - (U0 + 4 * UX), n = o.d ? o.d.length : 0; if (over > 0) { var cut = e - over / UX; if (cut - t > 0.02) part(t, cut, u1, U0 + 4 * UX); part(cut, e, U0, U0 + over); } else part(t, e, u1, u2);
      function part(p, r, a1, a2) { o.quad(P(p, h0, off), P(r, h0, off), P(r, h1, off2 == null ? off : off2), P(p, h1, off2 == null ? off : off2), 0, [g, g, g], [[a1, vv[1]], [a2, vv[1]], [a2, vv[0]], [a1, vv[0]]]); } }
    for (i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.sqrt(dx * dx + dz * dz), t = 0; if (d < 0.05) continue; dx /= d; dz /= d; var nx = -dz, ny = dx;
      while (t < d - 0.01) { var e = Math.min(d, t + 2), sh = t;
        if (k === 'hedge') { var m = v0 + (v1 - v0) * 0.55; side(a, nx, ny, dx, dz, t, e, -0.30, 0, 0.80, 0.86, sh, [v0, v1], -0.24); side(a, nx, ny, dx, dz, t, e, 0.30, 0, 0.80, 0.98, sh + 1.7, [v0, v1], 0.24); side(a, nx, ny, dx, dz, t, e, -0.27, 0.70, 0.71, 1.14, sh + 0.9, [v0 + (v1 - v0) * 0.12, m], 0.27); }
        else rows.forEach(function (r, j) { side(a, nx, ny, dx, dz, t, e, r[0], 0, r[1], r[2], sh + j * 1.37, [v0, v1], r[0] * 1.35); }); t = e; } s = (s + d) % 4; }
  }
  function tile(W, n, o, vbuf) { var l = list(W, n); shades(W, l, o); ground(W, n, o); return l.length ? cards(l, vbuf) : null; }

  /* ---- near the eye: meshes and tufts of grass in one buffer, filled place by place ---- */
  var NEAR = { high: [58, 44, 20], balanced: [46, 34, 17], low: [24, 12, 9], least: [13, 6, 0] }, BAND = 5, CELL = 6, TUFTS = 20;
  function read(buf) { var d = new DataView(buf), out = {}; Object.keys(T.cell).forEach(function (k) { var C = T.cell[k]; out[k] = { n: C.n, d: d, o: C.o }; }); return out; }
  function start(gl, bin) {
    var MESH = read(bin), CAP = 0, F = { r: 0, n: 0, b: null, h: 0 }, slots = [], grass = [], by = {}, cells = {}, lvl = null, tmp; Object.keys(T.cell).forEach(function (k) { CAP = Math.max(CAP, T.cell[k].n / 4 * 6); });
    function setup(level) { lvl = level; F.L = NEAR[level] || NEAR.low; slots = []; grass = []; by = {}; cells = {}; F.r = 0; var i, g = F.L[2] ? Math.ceil(PI * (F.L[2] + 9) * (F.L[2] + 9) / CELL / CELL) : 0; for (i = 0; i < F.L[1]; i++) slots.push({ i: i }); for (i = 0; i < g; i++) grass.push({ i: i }); F.n = slots.length * CAP + g * TUFTS * 12; if (F.b) gl.deleteBuffer(F.b); F.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, F.b); gl.bufferData(gl.ARRAY_BUFFER, F.n * 28, gl.DYNAMIC_DRAW); tmp = new ArrayBuffer(CAP * 28); }
    var LOC = function (x, z) { return Math.floor((x + 16) * 128) * 4096 + Math.floor((z + 16) * 128); }, ORD = [0, 1, 2, 0, 2, 3];
    function plant(s, p, eye) {                                    /* the front of the model towards the eye, as in the picture */
      var m = MESH[p.k], d = m.d, f = new Float32Array(tmp), c = new Int8Array(tmp), u = new Uint8Array(tmp), dx = p.x - eye[0], dz = p.z - eye[2], l = Math.sqrt(dx * dx + dz * dz) || 1, fl = p.w > 0.5 ? -1 : 1, q = 0, rx = -dz / l * fl, rz = dx / l * fl, tx = -dx / l, tz = -dz / l, k = p.s / 2000; u.fill(0);
      for (var i = 0; i < m.n; i += 4) for (var j = 0; j < 6; j++, q++) { var a = m.o + (i + ORD[j]) * 16, x = d.getInt16(a, true) * k, y = d.getInt16(a + 2, true) * k, z = d.getInt16(a + 4, true) * k, nx = d.getInt8(a + 10), ny = d.getInt8(a + 11), nz = d.getInt8(a + 12), ao = d.getUint8(a + 13) / 255, w = q * 7, h = q * 28; f[w] = p.x; f[w + 1] = p.y + y; f[w + 2] = p.z; f[w + 4] = d.getUint16(a + 6, true) * 4096 + d.getUint16(a + 8, true); f[w + 5] = LOC(rx * x + tx * z, rz * x + tz * z); c[h + 12] = Math.round(rx * nx + tx * nz); c[h + 13] = ny; c[h + 14] = Math.round(rz * nx + tz * nz); c[h + 15] = 1; ao *= p.g * 200; u[h + 24] = Math.round(ao * (0.96 + 0.08 * p.w)); u[h + 25] = Math.round(ao); u[h + 26] = Math.round(ao * 0.94); u[h + 27] = d.getUint8(a + 14); }
      gl.bindBuffer(gl.ARRAY_BUFFER, F.b); gl.bufferSubData(gl.ARRAY_BUFFER, s.i * CAP * 28, tmp); s.p = p; p.slot = s;
    }
    function sow(s, W, cx, cy) {
      var b = new ArrayBuffer(TUFTS * 12 * 28), f = new Float32Array(b), c = new Int8Array(b), u = new Uint8Array(b), q = 0, C = T.strip.tuft, g = {}; for (var i = 0; i < TUFTS; i++) { var x = (cx + hash(cx * 7.3 + i, cy, 20)) * CELL, z = (cy + hash(cy * 5.7 + i, cx, 21)) * CELL, n = W.at(x, z), k = n < 0 || root.Landmarks && Landmarks.laid(x, z) ? 0 : lawn(W, n)(x, z); if (!k || W.paved && W.paved[Math.round(x * 2) + ',' + Math.round(z * 2)] || hash(x, z, 22) < (k === 5 ? 0.12 : 0.45)) continue; var y = W.H(x, z) + 0.07, h = (k === 5 ? 0.24 : 0.15) * (0.7 + 0.9 * hash(x, z, 23)), w = 0.24 + 0.2 * hash(x, z, 24), a = hash(x, z, 25) * PI, t = 0.80 + 0.28 * hash(x, z, 26);
        for (var e = 0; e < 2; e++) { var co = Math.cos(a + e * 1.5) * w, si = Math.sin(a + e * 1.5) * w, u0 = Math.floor(hash(x, z, 27 + e) * 2900) / 2 + 8, u1 = u0 + w * 260; if (u1 > 1020) { u0 -= u1 - 1020; u1 = 1020; } [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (v) { var m = q * 7, l = q++ * 28; f[m] = x; f[m + 1] = y; f[m + 2] = z; f[m + 4] = Math.round((v[0] < 0 ? u0 : u1) * 2) * 4096 + (v[1] ? C[1] + 1 : C[1] + C[3] - 1) * 2; f[m + 5] = LOC(co * v[0] * (v[1] ? 1 : 0.35), si * v[0] * (v[1] ? 1 : 0.35)); c[l + 13] = v[1] ? Math.round(h * 127) : 0; c[l + 15] = 2; u[l + 24] = u[l + 25] = u[l + 26] = Math.min(255, Math.round(235 * t)); u[l + 27] = v[1] ? 90 : 0; }); } }
      gl.bindBuffer(gl.ARRAY_BUFFER, F.b); gl.bufferSubData(gl.ARRAY_BUFFER, (slots.length * CAP + s.i * TUFTS * 12) * 28, b); s.k = cx + ',' + cy; cells[s.k] = s;
    }
    /* once a picture: which trees and cells are near now. dt seconds, now: everything at once */
    F.step = function (W, eye, tiles, level, dt, now) {
      if (level !== lvl || F.W !== W) { if (F.W) slots.forEach(function (s) { if (s.p) s.p.slot = null; }); setup(level); F.W = W; } var L = F.L, out = L[0] + BAND + 4, l = [], left = now ? 999 : 2, i;
      tiles.forEach(function (n) { list(W, n).forEach(function (p) { var dx = p.x - eye[0], dz = p.z - eye[2], d = Math.sqrt(dx * dx + dz * dz); p.d = d; if (d < out) l.push(p); }); }); l.sort(function (a, b) { return a.d - b.d; }); var hold = l.slice(0, slots.length), lim = l.length > slots.length ? l[slots.length].d - 0.5 : L[0] + 1; hold.forEach(function (p) { p.seen = F.t; });
      slots.forEach(function (s) { if (s.p && hold.indexOf(s.p) < 0) { s.p.slot = null; s.p = null; s.dead = 1; } }); var free = slots.filter(function (s) { return !s.p; }); hold.forEach(function (p) { if (p.slot) return; if (left > 0 && free.length) { left--; plant(free.shift(), p, eye); } else lim = Math.min(lim, p.d - 0.5); });
      F.top = 0; slots.forEach(function (s) { if (s.p) F.top = Math.max(F.top, (s.i + 1) * CAP); }); F.g0 = slots.length * CAP;                    /* only the part of the buffer that is in use is drawn */
      var want = Math.max(0, Math.min(L[0], lim)); F.r = now || want < F.r ? want : Math.min(want, F.r + dt * 25);
      if (!L[2]) return; var R = L[2] + 4, c0 = Math.floor((eye[0] - R) / CELL), c1 = Math.floor((eye[0] + R) / CELL), r0 = Math.floor((eye[2] - R) / CELL), r1 = Math.floor((eye[2] + R) / CELL), need = []; for (i = c0; i <= c1; i++) for (var j = r0; j <= r1; j++) { var dx = (i + 0.5) * CELL - eye[0], dz = (j + 0.5) * CELL - eye[2], d = Math.sqrt(dx * dx + dz * dz); if (d < L[2] + 3) need.push([d, i, j]); }
      need.sort(function (a, b) { return a[0] - b[0]; }); need = need.slice(0, grass.length); var on = {}; need.forEach(function (q) { on[q[1] + ',' + q[2]] = 1; }); var spare = grass.filter(function (s) { return !s.k || !on[s.k]; }), m = now ? 999 : 3; need.forEach(function (q) { if (m <= 0 || cells[q[1] + ',' + q[2]]) return; m--; var s = spare.shift(); if (!s) return; if (s.k) delete cells[s.k]; sow(s, W, q[1], q[2]); });
    };
    return F;
  }
  /* the meshes, fetched once; without them every tree stays a picture */
  function fetch_(url, then) { if (A.asked) return; A.asked = 1; try { var x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer'; x.onload = function () { if ((!x.status || x.status === 200) && x.response && x.response.byteLength > 1000) A.bin = x.response; then(); }; x.onerror = then; x.send(); } catch (e) { then(); } }
  var A = { fetch: fetch_, bin: null, off: false, T: T, KIND: KIND, pick: pick, list: list, tile: tile, border: border, lawn: lawn, start: start, hash: hash, MIX: MIX };
  return A;
});
