/* shops.js: the life at the side of the road in the Kigali drive: open shops with their goods, bus stops, places of the moto-taxis, tables for airtime,
   covered drains, inlets in the kerb, lamps and numbers of gates. yards.js asks for the plan of a tile and for the drawing; this file adds to what stands there.
   REAL: the 26 places of STOPS are bus stops of the open map (OpenStreetMap, ODbL, read 30 December 2026), and whether the map says there is a shelter.
   INVENTED by rule in the manner of Kigali: every shop, name, thing for sale, number on a gate, moto stand, and the look of the shelters and plates.
     Shops.load(base)             shops.bin, small models (tools/amategeko/models/world_shops.py). Without it, and on simple devices, nothing of this is drawn
     Shops.stops(A, W, n, P)      bus stops and moto stands of tile n into the plan P; first, before other things take the place
     Shops.fronts(A, W, n, P)     open shops of tile n and what stands before them
     Shops.draw(A, o, t, W, P)    into o.goods (one layer, one picture shops.webp) and o.signs. A: the tools of yards.js */
(function (f) { var S = f(); if (typeof module === 'object') module.exports = S; else window.Shops = S; })(function () {
  'use strict';
  var PI = Math.PI, ST = null, WAIT = null, FOOT = [2.9, 3, 2.5, 2.3, 1.8, 1.8, 1.8, 0.9], T = 32, LIT = 0.985, SH = 0.485, TEXC = [0.87, 0.87, 0.87], WHITE = [1, 1, 1];
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  /* places on shops.webp, 2048 x 1024: x y w h (CELL in world_shops.py) */
  var CELL = { door0: [1648, 720, 198, 304], door1: [1848, 720, 198, 304], slab: [452, 940, 408, 80], mud: [864, 940, 408, 80] }, i; for (i = 0; i < 10; i++) CELL['in' + i] = [i % 5 * 400, (i / 5 | 0) * 360, 400, 360];
  function uv(k, a, b, c, d) { var q = CELL[k], x = q[0] + 3, y = q[1] + 3, w = q[2] - 6, h = q[3] - 6; return [(x + w * a) / 2048, (y + h * (1 - b)) / 1024, (x + w * c) / 2048, (y + h * (1 - d)) / 1024]; }
  /* bus stops of the map: x, y in metres, shelter 1 yes, 0 no, 2 the map does not say (then one is drawn) */
  var STOPS = [[-1804.8, -516.6, 0], [-1796.1, -536, 1], [-851.4, -674.3, 1], [371.2, -482.4, 1], [352.8, -360, 1], [260.6, -109.5, 1], [156.5, -195.7, 1], [-305, -122.5, 1], [-593.2, -258.1, 2], [-655.7, -352.2, 2], [-694.8, -271.6, 0], [-834.4, -276.5, 1], [-949, -234.7, 1], [547.2, 323.9, 0], [553.8, 370.1, 1], [1791.8, -388, 1], [1739, -357.7, 1], [2000.5, -0.5, 2], [1700.2, 182.3, 1], [1675.9, 210, 1], [1287, 349.6, 2], [1379.9, 546, 2], [1586.3, 639.6, 2], [914.2, 540.1, 2], [1084, 589, 2], [1114.1, 466.1, 0]];
  /* kind of shop: pictures behind the opening, what may stand at the door, which leaf of the shutter */
  var KIND = { food: [['in0', 'in0', 'in1'], ['fruit3', 'sacks', 'fruit2', 'bags', 'jerry'], 'door0'], med: [['in7'], ['bench2'], null], hair: [['in4'], ['bench2', 'ahair'], null], hard: [['in2'], ['brooms', 'basins', 'jerry', 'bags'], 'door0'], elec: [['in5'], ['tele'], null], fone: [['in5'], ['tele'], null], eat: [['in8'], ['amenu', 'bench2'], null], bake: [['in8'], ['aopen', 'bench2'], null], sew: [['in6'], ['tailor', 'rack'], 'door1'], wear: [['in3'], ['rack'], 'door1'], home: [['in9'], ['mattress', 'basins', 'brooms'], 'door0'] };
  /* half length along the wall, how far it reaches from the wall */
  var SIZE = { fruit3: [0.95, 0.85], fruit2: [0.64, 0.5], sacks: [0.68, 0.58], bags: [0.72, 0.54], jerry: [0.6, 0.62], basins: [0.84, 0.64], brooms: [0.3, 0.5], mattress: [1.0, 0.68], rack: [1.02, 0.5], tailor: [0.62, 1.0], bench2: [0.86, 0.38], tele: [0.62, 0.55], amenu: [0.3, 0.26], aopen: [0.3, 0.26], ahair: [0.3, 0.26] };
  var LEAF = ['#35577a', '#3f6a4c', '#7a4a36', '#6c7074', '#8a3a30', '#c3b48a'].map(rgb), BOXC = ['#d9ad27', '#2f7a4e', '#a8322a', '#2d5796'].map(rgb), SUNS = ['#dfae22', '#dfae22', '#c9c4b6', '#a83a30', '#2f6f4c', '#2d5796'].map(rgb), BIKE = ['#8e1f1f', '#1f3f86', '#1d1e21', '#1d1e21', '#8e1f1f', '#3b5a34'].map(rgb), SEAT = ['#b23a30', '#e4e1d8', '#2d5796', '#2f7a4e'].map(rgb), KIOSK = ['#2f6a4c', '#35608c', '#b8862e', '#8c3a30', '#5c7f8a'].map(rgb);
  var CONC = rgb('#aaa59a'), DARK = rgb('#24262a'), STEEL = rgb('#8d9296'), GAP = rgb('#17181a'), PAVE = rgb('#9b7a68'), KERB = rgb('#c9c5ba');

  function use(buf) { var d = new DataView(buf), n = d.getUint32(0, true), h = JSON.parse(String.fromCharCode.apply(null, new Uint8Array(buf, 4, n))), o = 4 + n, k = Object.keys(h), L = h[k[k.length - 1]], c = L[0] + L[1], io = o + c * 20; ST = { h: h, i16: new Int16Array(buf, o, c * 10), u16: new Uint16Array(buf, o, c * 10), u8: new Uint8Array(buf, o, c * 20), i8: new Int8Array(buf, o, c * 20), I: new Uint16Array(buf, io, L[2] + L[3]) }; return ST; }
  function load(base) { return WAIT || (WAIT = fetch((base || 'assets/world/') + 'shops.bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(use).catch(function () { WAIT = null; return null; })); }
  /* a model at x, y, z turned by a: its front looks to a + 90 degrees. paint: parts that take a colour; fr: which fruit lies in its crates */
  function put(o, name, x, y, z, a, paint, slope, fr) {
    var q = ST && ST.h[name]; if (!q) return false; var c = Math.cos(a), s = Math.sin(a), I = ST.I, i16 = ST.i16, u16 = ST.u16, u8 = ST.u8, i8 = ST.i8, C = [0, 0, 0]; slope = slope || 0;
    for (var i = q[2], e = q[2] + q[3]; i < e; i++) { var v = q[0] + I[i], h = v * 10, b = v * 20, px = i16[h] / 500, py = i16[h + 1] / 500, pz = i16[h + 2] / 500, nx = i8[b + 8] / 127, ny = i8[b + 9] / 127, nz = i8[b + 10] / 127, m = u8[b + 6], fl = u8[b + 7], t = m === T, u = t ? u16[h + 8] / 65535 : px + pz, w = t ? u16[h + 9] / 65535 : py; C[0] = u8[b + 12] / 255; C[1] = u8[b + 13] / 255; C[2] = u8[b + 14] / 255; if (fl === 1 && paint) { C[0] *= paint[0]; C[1] *= paint[1]; C[2] *= paint[2]; }
      if (fl === 2 && fr) { var k = Math.floor(u * 12.8); u += ((k + fr) % 7 - k) * 160 / 2048; } o.p(x + px * c - pz * s, y + py + px * slope, z + px * s + pz * c, nx * c - nz * s, ny, nx * s + nz * c, m, u, w, C, t ? SH : 1); } return true;
  }
  function lean(H, x, y, a, l) { var c = Math.cos(a) * l, s = Math.sin(a) * l; return (H(x + c, y + s) - H(x - c, y - s)) / 2 / l; }

  /* ---------- the plan ---------- */
  function thing(A, P, m, x, y, a, l, w, r, z) { P.l.push({ k: 'goods', m: m, x: x, y: y, a: a, r: r || l, z: z }); P.s.push(A.ring(x, y, a, l, w)); }
  /* a row of parked motorcycles, their front to the road; free of everything or none at all */
  function motos(A, W, P, x, y, a, n, foot, r) {
    var l = n * 0.5, c = Math.cos(a), s = Math.sin(a); if (!A.rect(W, x, y, a, l, 1.05, P, foot, true) || A.edge(W, x + Math.sin(a) * 4, y - Math.cos(a) * 4) < 4.5) return false; if (Math.abs(lean(W.H, x, y, a, l)) > 0.14 || Math.abs(lean(W.H, x, y, a + PI / 2, 1)) > 0.16) return false;
    for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * 0.98; P.l.push({ k: 'goods', m: 'bike', x: x + c * u, y: y + s * u, a: a + PI / 2 - 0.3 + r() * 0.12, r: 0.7, z: r(), h: r() < 0.4 }); P.s.push(A.ring(x + c * u, y + s * u, a + PI / 2 - 0.25, 0.92, 0.2)); } return true;
  }
  function stops(A, W, n, P) {
    STOPS.forEach(function (q, k) {
      if (W.at(q[0], q[1]) !== n) return; var N = W.nearest(q[0], q[1], null, function (e) { return !e.out && !e.ring && e.c < 6 && e.paved; }); if (!N) return; var e = N.e, sd = N.d >= 0 ? 1 : -1, r = A.dice(q[0], q[1]), foot = Math.max(FOOT[e.c], 1.95), w = e.w / 2 + foot, H = W.H, done = null, i, j, p, a, z;
      function at(s, d) { p = W.on(e, s, sd * d); a = p.h + (sd > 0 ? PI : 0); return s > 3 && s < e.L - 3 && W.at(p.x, p.y) === n; }
      if (q[2]) for (i = 0; i < 25 && !done; i++) for (j = 0; j < 4 && !done; j++) { z = N.s + (i % 2 ? 1 : -1) * (i + 1 >> 1) * 2.5; if (at(z, w + 1.05 + j * 0.7) && A.rect(W, p.x, p.y, a, 2.35, 0.95, P, foot, true) && Math.abs(lean(H, p.x, p.y, a, 2)) < 0.11) done = { x: p.x, y: p.y, a: a, s: z, d: w + 1.05 + j * 0.7 }; }
      if (done) { P.l.push({ k: 'stop', x: done.x, y: done.y, a: done.a, r: 2.5, z: k, e: e, s: done.s, sd: sd, d: done.d }); P.s.push(A.ring(done.x - Math.sin(done.a) * -0.35, done.y - Math.cos(done.a) * 0.35, done.a, 2.0, 0.5)); }
      z = done ? done.s : N.s; for (i = 0; i < 14; i++) if (at(z + sd * (done ? -3.2 : 0) + (i % 2 ? 1 : -1) * (i >> 1) * (done ? 0.4 : 2.5), w + 0.45) && A.spot(W, p.x, p.y, 0.2, null, foot, true)) { P.l.push({ k: 'goods', m: 'busp', x: p.x, y: p.y, a: a + PI / 2 * (0.75), r: 0.35 }); P.s.push.apply(P.s, A.cross(p.x, p.y, 0.1)); if (!done) { at(z + 2.4, w + 0.75); if (A.rect(W, p.x, p.y, a, 0.9, 0.3, P, foot, true)) thing(A, P, 'bench2', p.x, p.y, a, 0.85, 0.2, 0.95); } break; }
      for (i = 0; i < 24; i++) { var o = (i % 2 ? 1 : -1) * (6.5 + (i >> 1) * 2.2); if (at(z + o, w + 1.25 + (i % 3) * 0.6) && motos(A, W, P, p.x, p.y, a, 3 + (r() * 3 | 0), foot, r)) { for (j = 0; j < 2; j++) if (at(z + o + (j ? 1 : -1) * 3.1, w + 0.5) && A.spot(W, p.x, p.y, 0.15, P, foot, true)) { P.l.push({ k: 'goods', m: 'motop', x: p.x, y: p.y, a: a + PI / 2 * 0.75, r: 0.3 }); P.s.push.apply(P.s, A.cross(p.x, p.y, 0.1)); break; } break; } }
    });
  }
  function fronts(A, W, n, P) {
    var t = W.tile(n), H = W.H, names = A.SIGNS; P.sh = []; P.inl = null; t.b.forEach(function (q) {
      if (q.m || P.sh.length > 13) return; var f = A.facts(q, W, t); if (!f || !f.front || !f.free || !/shop|band|gable/.test(f.kx) || f.off > 50 || f.gap < 0.6 || f.front.l < 2) return;
      var s = f.front, r = A.dice(f.cx + 31, f.cy - 7), nb = Math.max(1, Math.round(s.l / 3.2)), b = s.l / nb, y0 = q.z2 + 0.16, ft = Math.max(FOOT[f.cls] || 1.8, 1.7), any = 0, F = { s: s, b: b, y0: y0, l: [] }, k0 = r() * 40 | 0; if (y0 - H((s.L[0] + s.R[0]) / 2 + s.nx * 0.6, (s.L[1] + s.R[1]) / 2 + s.nz * 0.6) > 1.2) return;
      var at = function (u, d) { return [s.L[0] + s.ux * u + s.nx * d, s.L[1] + s.uz * u + s.nz * d]; }, wa = Math.atan2(s.uz, s.ux), ok = function (u, d, l, e) { return [[-l, -e], [l, -e], [-l, e], [l, e], [0, e]].every(function (z) { var p = at(u + z[0], d + z[1]); return !A.on(W, p[0], p[1]) && A.edge(W, p[0], p[1]) > ft && P.g.every(function (g) { return Math.abs(g.x - p[0]) + Math.abs(g.y - p[1]) > 3; }) && P.l.every(function (g) { return Math.sqrt((g.x - p[0]) * (g.x - p[0]) + (g.y - p[1]) * (g.y - p[1])) > Math.min(g.r || 0.6, 1.2) + 0.2; }); }); };
      for (var k = 0; k < nb && k < 8; k++) {
        if (r() > 0.68 && (any || k < nb - 1)) continue; var pw = Math.min(2.56, b - 0.36), mid = (k + 0.5) * b, i = OPEN(names)[(k0 + k * 11) % OPEN(names).length], K = KIND[names[i][4]], g = at(mid, 0.7), gd = H(g[0], g[1]) + 0.1, hd = y0 - gd, walk = hd > 0.12 && hd < 1.5 && f.gap > 1, fy = walk ? y0 - 0.02 : gd + 0.07, D = walk ? Math.min(1.2, f.gap - 0.2) : Math.min(1.25, f.gap - 0.35); if (pw < 1.5 || hd < -0.25) continue; any = 1;
        var bay = { u: mid, pw: pw, i: i, p: names[i][0].indexOf('IMBOGA') === 0 ? 'in1' : K[0][r() * K[0].length | 0], leaf: K[2], c: LEAF[r() * LEAF.length | 0], g: [], w: b, y: fy, lit: r() < 0.7 }, x1 = mid - b / 2 + 0.12, x2 = mid + b / 2 - 0.12, m = K[1][r() * K[1].length | 0], j; F.l.push(bay);
        for (j = 0; j < 2; j++) { var z = SIZE[m]; if (D > z[1] + 0.08 && x2 - x1 > z[0] * 2 + (j ? 0.75 : 0.1)) { var u = j === (k + k0) % 2 ? x1 + z[0] : x2 - z[0]; if (ok(u, z[1] / 2 + 0.1, z[0], z[1] / 2)) { bay.g.push([m, u, r() * 7 | 0, r() * 6 | 0]); var c = at(u, z[1] / 2 + 0.06); P.s.push(A.ring(c[0], c[1], wa, z[0] * 0.92, z[1] / 2)); if (j === (k + k0) % 2) x1 += z[0] * 2 + 0.1; else x2 -= z[0] * 2 + 0.1; } } m = K[1][r() * K[1].length | 0]; if (bay.g[0] && m === bay.g[0][0]) m = K[1][(K[1].indexOf(m) + 1) % K[1].length]; if (bay.g[0] && m === bay.g[0][0]) break; }
      }
      if (!any) return; P.sh.push(F);
      /* on the ground before the shops: a table for airtime, motorcycles, a bench */
      if (f.gap > 2.6) for (k = 0; k < 2; k++) { var d = Math.min(f.gap - 0.75, 1.9 + r() * 1.6), u2 = 0.8 + r() * (s.l - 1.6), e = at(u2, d), v = r(); if (v < 0.42) { if (d > 1.9 && A.rect(W, e[0], e[1], wa, 0.62, 0.55, P, ft)) thing(A, P, 'tele', e[0], e[1], wa, 0.45, 0.42, 1.25, r()); } else if (v < 0.62) { if (f.gap > 3.6) { e = at(u2, f.gap - 1.35); motos(A, W, P, e[0], e[1], wa, 1 + (r() * 2.4 | 0), ft, r); } } else if (v < 0.78 && A.rect(W, e[0], e[1], wa, 0.9, 0.3, P, ft)) thing(A, P, 'bench2', e[0], e[1], wa, 0.85, 0.2, 0.95); }
    });
  }
  var OP = null; function OPEN(S) { if (!OP) { OP = []; S.forEach(function (s, i) { if (KIND[s[4]] && s[0] !== 'INYAMA') OP.push(i); }); } return OP; }

  /* ---------- the drawing ---------- */
  function front(A, o, F, P, W) {
    var G = o.goods, s = F.s, y0 = F.y0, wa = Math.atan2(s.uz, s.ux), N = [s.nx, 0, s.nz], a1 = [s.ux, 0, s.uz], a2 = [-s.ux, 0, -s.uz]; function at(u, y, d) { return [s.L[0] + s.ux * u + s.nx * d, y, s.L[1] + s.uz * u + s.nz * d]; }
    function flat(u1, u2, y1, y2, d, m, c, q, al) { A.face(G, at(u1, y1, d), at(u2, y1, d), at(u2, y2, d), at(u1, y2, d), N, m, c, q || [u1, y1, u2, y2], al); }
    function box(u1, u2, y1, y2, d1, d2, m, c) { flat(u1, u2, y1, y2, d2, m, c); A.face(G, at(u1, y1, d1), at(u1, y1, d2), at(u1, y2, d2), at(u1, y2, d1), a2, m, c, [d1, y1, d2, y2]); A.face(G, at(u2, y1, d2), at(u2, y1, d1), at(u2, y2, d1), at(u2, y2, d2), a1, m, c, [d1, y1, d2, y2]); A.face(G, at(u1, y1, d1), at(u2, y1, d1), at(u2, y1, d2), at(u1, y1, d2), [0, -1, 0], m, mul(c, 0.6), [u1, 0, u2, 0.2]); A.face(G, at(u1, y2, d2), at(u2, y2, d2), at(u2, y2, d1), at(u1, y2, d1), [0, 1, 0], m, c, [u1, 0, u2, 0.2]); }
    F.l.forEach(function (b) {
      var u1 = b.u - b.pw / 2, u2 = b.u + b.pw / 2, cut = (2.56 - b.pw) / 5.12, h = 2.24, yb = y0 - 0.02;
      /* the opening with what is behind it, darker towards the top; frame, box of the roller, a sill worn by feet */
      flat(u1, u2, yb, yb + h, 0.03, T, TEXC, uv(b.p, cut, 0, 1 - cut, h / 2.3), b.lit ? LIT : SH); box(u1 - 0.09, u1, yb, yb + h, 0, 0.17, 0, mul(b.c, 0.8)); box(u2, u2 + 0.09, yb, yb + h, 0, 0.17, 0, mul(b.c, 0.8)); box(u1 - 0.09, u2 + 0.09, yb + h, yb + h + 0.2, 0, 0.26, 0, mul(b.c, 0.92));
      /* leaves of the steel shutter, folded out, goods hung on them */
      [[u1 - 0.05, -1], [u2 + 0.05, 1]].forEach(function (e, i) { var w = Math.min(0.32, (b.w - b.pw) / 2 + 0.06), d = 0.50, A1 = at(e[0], yb + 0.05, 0.16), B1 = at(e[0] + e[1] * w, yb + 0.05, 0.16 + d), hh = 2.02, ln = Math.sqrt(w * w + d * d), nn = [(s.nx * w - s.ux * e[1] * d) / ln, 0, (s.nz * w - s.uz * e[1] * d) / ln], up = function (p) { return [p[0], p[1] + hh, p[2]]; }; if (b.gap === 0) return; A.face(G, A1, B1, up(B1), up(A1), nn, b.leaf ? T : 23, b.leaf ? TEXC : b.c, b.leaf ? uv(b.leaf, i ? 0 : 1, 0, i ? 1 : 0, 1) : [0, 0, 0.6, 2], b.leaf ? SH : 1);
        var o2 = [-nn[0] * 0.03, 0, -nn[2] * 0.03], sh = function (p) { return [p[0] + o2[0], p[1], p[2] + o2[2]]; }; A.face(G, sh(A1), sh(B1), sh(up(B1)), sh(up(A1)), [-nn[0], 0, -nn[2]], 0, b.c, [0, 0, 0.6, 2]); });
      /* the board, painted by hand on sheet steel */
      if (o.signs) { var w = Math.min(3.1, b.w * 0.95), hh = w / 4.2, y = y0 + 2.60; box(b.u - w / 2 - 0.05, b.u + w / 2 + 0.05, y - 0.05, y + hh + 0.06, 0, 0.19, 3, DARK); var L = at(b.u - w / 2, 0, 0.20), R = at(b.u + w / 2, 0, 0.20); A.picture(o, b.i, [L[0], L[2]], [R[0], R[2]], y, y, hh, N); }
      b.g.forEach(function (g) { var p = at(g[1], b.y, 0.06); put(G, g[0], p[0], p[1], p[2], wa, g[0] === 'tele' ? SUNS[g[3]] : SEAT[g[3] % 4], 0, g[2]); soft(o, W, p[0] + s.nx * 0.35, p[2] + s.nz * 0.35, wa, SIZE[g[0]][0] + 0.15, 0.5, b.y - 0.02); });
    });
  }
  /* a soft shade under a thing; y: on a step, else on the ground */
  function soft(o, W, x, z, a, l, w, y) { if (!o.shade) return; var c = Math.cos(a), s = Math.sin(a), U = 1300 / 2048, V = 1580 / 2048, G = function (u, v) { var X = x + c * u - s * v, Z = z + s * u + c * v; return [X, y == null ? W.H(X, Z) + 0.20 : y + 0.035, Z]; }, I = [G(-l, -w), G(l, -w), G(l, w), G(-l, w)], M = G(0, 0); I.forEach(function (p, i) { [[M, 0.9], [p, 0.05], [I[(i + 1) % 4], 0.05]].forEach(function (e) { o.shade.p(e[0][0], e[0][1], e[0][2], 0, 1, 0, 0, U, V, [0, 0, 0], e[1]); }); }); }
  function stop(A, o, q, W) {
    var H = W.H, y = Math.max(H(q.x - Math.cos(q.a) * 1.8, q.y - Math.sin(q.a) * 1.8), H(q.x + Math.cos(q.a) * 1.8, q.y + Math.sin(q.a) * 1.8)) + 0.12, c = Math.cos(q.a), s = Math.sin(q.a), P = function (u, d) { return [q.x + c * u - s * d, q.y + s * u + c * d]; }; if (!put(o.goods, 'shelter2', q.x, y, q.y, q.a)) return;
    /* boards about safety on the end wall, on both sides */
    if (o.signs) [1, -1].forEach(function (k) { var a = P(1.97 + 0.03 * k, k > 0 ? 0.42 : -0.56), b = P(1.97 + 0.03 * k, k > 0 ? -0.56 : 0.42); A.picture(o, 40 + q.z % 3, a, b, y + 1.12, y + 1.12, 0.49, [c * k, 0, s * k]); });
    /* the paved place where one gets on, from the kerb to the shelter, with an edge stone */
    var e = q.e, n = 5, x0 = q.s - 5.5, g = function (i, d, up) { var p = W.on(e, x0 + i * 11 / n, q.sd * d); return [p.x, H(p.x, p.y) + up, p.y]; }, d1 = e.w / 2 + 0.24, d2 = q.d - 0.9, m = (d1 + d2) / 2; for (var i = 0; i < n; i++) { if (x0 + i * 11 / n < 1 || x0 + (i + 1) * 11 / n > e.L - 1) continue; [[d1, d1 + 0.32, KERB, 8], [d1 + 0.32, m, PAVE, 24], [m, d2, PAVE, 24]].forEach(function (z) { var ga = g(i, z[0], 0.168); if (A.on(W, ga[0], ga[2]) === 1) return; A.face(o.goods, g(i, z[1], 0.172), g(i + 1, z[1], 0.172), g(i + 1, z[0], 0.168), ga, [0, 1, 0], z[3], z[2], [i * 2.2, z[1], i * 2.2 + 2.2, z[0]]); }); }
  }
  /* open drain: raised edges, dirt in the bottom, lids on long parts, always lids before gates and shops. Bridges: a slab with small side walls */
  function drain(A, o, q, P) {
    var G = o.goods, L = q[0], R = q[1], s = q[2], h = Math.abs(Math.sin(s * 0.31 + L[0][0] * 0.13)), lid = q[3] || h < 0.42, up = function (p, z) { return [p[0], p[1] + z, p[2]]; }, U = [s, 0, s + 3.6, 0.1], dx = R[0][0] - L[0][0], dz = R[0][2] - L[0][2], l = Math.sqrt(dx * dx + dz * dz) || 1, sx = L[3][0] - L[0][0], sz = L[3][2] - L[0][2], e = Math.sqrt(sx * sx + sz * sz) || 1, n = [sx / e, 0, sz / e], m = [-n[0], 0, -n[2]];
    A.face(G, up(L[0], 0.05), up(R[0], 0.05), up(R[1], 0.05), up(L[1], 0.05), [0, 1, 0], 8, CONC, U); A.face(G, up(L[2], 0.05), up(R[2], 0.05), up(R[3], 0.05), up(L[3], 0.05), [0, 1, 0], 8, CONC, U); A.face(G, up(L[0], -0.2), up(R[0], -0.2), up(R[0], 0.05), up(L[0], 0.05), m, 8, mul(CONC, 0.85), U); A.face(G, up(L[3], -0.2), up(R[3], -0.2), up(R[3], 0.05), up(L[3], 0.05), n, 8, mul(CONC, 0.85), U);
    if (lid) { A.face(G, up(L[1], 0.052), up(R[1], 0.052), up(R[2], 0.052), up(L[2], 0.052), [0, 1, 0], T, TEXC, uv('slab', 0.004, 0, l / 4.08, 1), SH); if (q[3]) [0, 3].forEach(function (k) { var w = k ? 0.07 : -0.07; A.face(G, up(L[k], 0.05), up(R[k], 0.05), up(R[k], 0.10), up(L[k], 0.10), k ? n : m, 8, KERB, U); }); return; }
    A.face(G, up(L[1], -0.06), up(R[1], -0.06), up(R[2], -0.06), up(L[2], -0.06), [0, 1, 0], T, [0.72, 0.72, 0.72], uv('mud', 0, 0, l / 4.08, 1), SH); A.face(G, up(L[1], -0.06), up(R[1], -0.06), up(R[1], 0.05), up(L[1], 0.05), n, 8, mul(CONC, 0.5), U); A.face(G, up(L[2], -0.06), up(R[2], -0.06), up(R[2], 0.05), up(L[2], 0.05), m, 8, mul(CONC, 0.62), U);
  }
  /* inlets for the rain in the kerb of the larger roads: an iron grate in the gutter and a mouth in the stone */
  function inlets(A, o, t, W, P) {
    var H = W.H, Z = W.J.tile / 2, G = o.goods; if (!P.inl) { P.inl = []; W.edges.forEach(function (e) { if (e.out || e.ring || e.c > 4 || !e.paved || e.L < 26) return; var b = e.bb; if (!b || b[0] > t.ox + Z || b[2] < t.ox - Z || b[1] > t.oy + Z || b[3] < t.oy - Z) return; [1, -1].forEach(function (sd) { for (var s = 11 + e.n % 7; s < e.L - 9; s += 31) { var p = W.on(e, s, sd * (e.w / 2 - 0.3)), q = W.on(e, s, sd * (e.w / 2 + 0.75)); if (Math.abs(p.x - t.ox) > Z || Math.abs(p.y - t.oy) > Z || A.on(W, p.x, p.y) !== 1 || A.on(W, q.x, q.y) === 1) continue; P.inl.push([p.x, p.y, p.h, sd]); } }); }); }
    P.inl.forEach(function (q) { var c = Math.cos(q[2]), s = Math.sin(q[2]), sd = q[3], g = function (u, d, up) { var x = q[0] + c * u - s * d * sd, y = q[1] + s * u + c * d * sd; return [x, H(x, y) + up, y]; }; A.face(G, g(-0.42, -0.2, 0.024), g(0.42, -0.2, 0.024), g(0.42, 0.22, 0.024), g(-0.42, 0.22, 0.024), [0, 1, 0], 0, GAP, [0, 0, 1, 1]); for (var i = 0; i < 8; i++) { var u = -0.40 + i * 0.107; A.face(G, g(u, -0.2, 0.032), g(u + 0.05, -0.2, 0.032), g(u + 0.05, 0.22, 0.032), g(u, 0.22, 0.032), [0, 1, 0], 3, STEEL, [0, 0, 1, 1]); } });
  }
  function draw(A, o, t, W, P) {
    var G = o.goods, H = W.H; (P.sh || []).forEach(function (F) { front(A, o, F, P, W); });
    P.l.forEach(function (q) { var y = H(q.x, q.y) + 0.15, z = q.z || 0, sl; if (q.k === 'stop') return stop(A, o, q, W); if (q.k === 'stall') { put(G, 'stall2', q.x, y, q.y, q.a, SUNS[z * 6 | 0], lean(H, q.x, q.y, q.a, 1), z * 49 % 7 | 0); return soft(o, W, q.x, q.y, q.a, 1.7, 1.6); } if (q.k === 'kiosk') { put(G, 'kiosk2', q.x, y, q.y, q.a, KIOSK[z * 5 | 0]); return soft(o, W, q.x, q.y, q.a, 1.9, 1.5); } if (q.k !== 'goods') return;
      sl = lean(H, q.x, q.y, q.a, 0.8); put(G, q.m, q.x, q.m === 'busp' || q.m === 'motop' ? y - 0.05 : y, q.y, q.a, q.m === 'bike' ? BIKE[z * 6 | 0] : q.m === 'tele' ? SUNS[z * 6 | 0] : BOXC[z * 4 | 0], q.m === 'busp' || q.m === 'motop' ? 0 : sl); if (q.m === 'bike') { soft(o, W, q.x, q.y, q.a, 1.15, 0.42); if (q.h) put(G, 'helm', q.x - Math.cos(q.a) * 0.4, y + 0.85 - 0.4 * sl, q.y - Math.sin(q.a) * 0.4, q.a, SUNS[(z * 31 | 0) % 6]); } else if (q.m === 'tele') soft(o, W, q.x, q.y, q.a, 1.35, 1.3); else soft(o, W, q.x, q.y, q.a, q.r, 0.5); });
    inlets(A, o, t, W, P);
  }
  return { STOPS: STOPS, KIND: KIND, SIZE: SIZE, use: use, load: load, put: put, stops: stops, fronts: fronts, motos: motos, draw: draw, drain: drain, has: function () { return !!ST; }, names: function () { return ST ? Object.keys(ST.h) : []; } };
});
