/* houses.js: the ordinary buildings of the Kigali drive (world3d.js gives the outline, floors and style of the map; landmarks are drawn there).
   REAL: where a building stands and its outline. INVENTED in the manner of Kigali: facades, colours, roofs, signs, heights the map does not know.
   The walls are cut into bays and storeys that fit each side; every piece shows one cell of assets/world/facades.webp (made in Blender,
   tools/amategeko/models/world_facades.py). What stands out of the wall near a road is real shape: roofs, balconies, awnings, steps, tanks.
     Houses.draw(o, q, W, t, level)   puts building q of tile t into the buffers o.bld (seen from far) and o.props (small things)
     Houses.fast(Buf)                 the buffer of world3d.js, writing straight into the bytes for the graphics card */
(function (f) { if (typeof module === 'object') module.exports = f(); else window.Houses = f(); })(function () {
  'use strict';
  var PI = Math.PI, ST = 3.1, BAY = 3.2, FAC = 32, U = 240 / 2048, WHITE = [1, 1, 1];
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function hx(l) { return l.map(hex); }
  function mul(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; }
  /* paint of walls, plinths and roofs as seen in Kigali: mostly cream, sand and off-white, now and then a stronger colour */
  var WALL = hx(['#e9dfc8', '#e3d3b2', '#efe9dc', '#dccaa4', '#e8e6de', '#d9c3a0', '#e6d6bd', '#cfc8ba', '#e2c08f', '#d8a37c', '#c98e6c', '#d5dcdc', '#c4d2d6', '#d3d9bf', '#e7cfc0', '#dcc27a']), OFFICE = hx(['#d6d5cf', '#c9c8c4', '#e4e1d8', '#d9cfbb', '#b9bcbd', '#e9e7e1']);
  var BASE = hx(['#7d776c', '#8b6f57', '#6d6a66', '#8a4f3c', '#5f6a73', '#94897a']), TILE = hx(['#a5583e', '#97503a', '#b0674c', '#8d4a38', '#a9614a']), IRON = hx(['#8f9396', '#8e4438', '#7d3a30', '#9a9c9c', '#a05a44', '#4d6f8c', '#4b6f58', '#a39a8c']), AWN = hx(['#8d2f2a', '#2f5a86', '#3f7050', '#c7a14a', '#d8d5cc', '#7a4a34']);
  var CONC = hex('#b1ada3'), SLAB = hex('#c3bfb5'), TRIM = hex('#ece9e1'), STEEL = hex('#8d9296'), DARK = hex('#3b3e42'), BLACK = hex('#1d1f22'), TANKW = hex('#dfe2e2'), PANEL = hex('#1f2c44'), STONE = hex('#a8947a'), PAVE = hx(['#a89c8c', '#b07a62', '#9b968c']), EARTH = hex('#a3785a');
  /* cells of the atlas by kind: up storeys, ground (g), door (d), short pieces without a window (b), front of a shop (f) */
  var KIT = {
    house: { u: [0, 1, 5, 0], g: [0, 1, 5, 0, 1], s: [0, 2, 4, 5, 0], d: [3, 6], b: 4 }, shop: { u: [16, 0, 16, 19], g: [8, 10, 9, 13, 12, 11, 15, 14, 8, 13], s: [4, 0, 2, 4], d: [11, 14], b: 4 },
    flat: { u: [16, 18, 16, 19], g: [22, 22, 22], s: [16, 18, 21, 16], d: [23], b: 21 }, ribbon: { u: [24, 25, 26, 24], g: [27, 27], s: [24, 26, 25], d: [28], b: 55 }, pil: { u: [29, 30, 29], g: [31, 31], s: [29, 29, 30], d: [23], b: 55 },
    glass: { u: [32, 33, 32], g: [35, 35], s: [32, 33], d: [36], b: 34 }, brick: { u: [37, 38, 37], g: [41, 37, 41], s: [38, 39, 37], d: [40], b: 39 }, band: { u: [51, 51, 51], g: [11, 14, 51], s: [51, 55, 51], d: [23], b: 55 },
    arch: { u: [52, 16, 52], g: [52, 22], s: [16, 21, 52], d: [23], b: 21 }, shed: { u: [42, 45], g: [42, 45, 42, 43], s: [42, 43, 42], d: [44], b: 43 }, net: { u: [48, 49], g: [48, 49], s: [48, 49], d: [50], b: 49 }, raw: { u: [46, 47, 46], g: [46, 50, 46], s: [46, 46, 47], d: [50], b: 46 }
  }, BLANK = { house: 4, shop: 4, flat: 21, arch: 21, band: 55 };
  /* a row of chance numbers that is always the same for the same place */
  function dice(x, y) { var s = Math.abs(Math.round(x * 97 + y * 193) * 7919 + Math.round(y * 31)) % 2147483646 + 1; s = s * 48271 % 2147483647; return function () { s = s * 48271 % 2147483647; return s / 2147483647; }; }
  /* how many bays go on a side, none cut: 0 = too short for a window */
  function bays(l, w) { return l < 1.9 ? 0 : Math.max(1, Math.round(l / (w || BAY))); }
  /* what kind of building: pitched styles of the file are homes; the others depend on size, floors and the road */
  function kind(q, area, gap, main, r) {
    var a = r(), p = q.s < 4 || q.s === 8 || q.s === 9, f = q.f; if (p && f < 3) return gap < 13 && main && a < 0.4 ? 'shop' : a > 0.93 ? 'brick' : 'house';
    if (area > 650 && f < 3 && a < 0.42) return 'shed'; if (f > 4) return a < 0.3 ? 'glass' : a < 0.55 ? 'ribbon' : a < 0.75 ? 'pil' : a < 0.92 ? 'flat' : 'net';
    if (f > 1) return a < 0.28 ? 'flat' : a < 0.46 ? 'ribbon' : a < 0.58 ? 'pil' : a < 0.72 ? 'band' : a < 0.8 ? 'arch' : a < 0.89 ? 'brick' : a < 0.93 ? 'glass' : a < 0.97 ? 'net' : 'raw';
    return gap < 16 ? a < 0.66 ? 'shop' : a < 0.8 ? 'brick' : a < 0.95 ? 'house' : 'raw' : a < 0.66 ? 'house' : a < 0.84 ? 'brick' : a < 0.92 ? 'raw' : 'shop';
  }
  /* smallest rectangle round an outline, one side along a wall: [corners, its area] */
  function boxed(p) {
    var best = null, ba = 1e9; p.forEach(function (a, i) { var b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 1.5) return; dx /= l; dy /= l; var u1 = 1e9, u2 = -1e9, v1 = 1e9, v2 = -1e9; p.forEach(function (e) { var u = e[0] * dx + e[1] * dy, v = e[1] * dx - e[0] * dy; u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v); }); var A = (u2 - u1) * (v2 - v1); if (A < ba) { ba = A; best = [[u1, v1], [u2, v1], [u2, v2], [u1, v2]].map(function (e) { return [e[0] * dx - e[1] * dy, e[0] * dy + e[1] * dx]; }); } }); return [best, ba];
  }
  function convex(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 0.02) continue; if (s && z * s < 0) return false; s = z; } return true; }

  /* the buffer: 28 bytes a corner (position, normal and material, two for the picture, colour), as vbuf of ground3d.js */
  function fast(Buf) {
    function Q() { this.n = 0; this.cap = 3072; this.b = new ArrayBuffer(this.cap * 28); this.view(); }
    var P = Q.prototype = Object.create(Buf ? Buf.prototype : {});
    P.view = function () { this.f = new Float32Array(this.b); this.c = new Int8Array(this.b); this.u = new Uint8Array(this.b); };
    P.more = function () { var old = this.u; this.cap *= 2; this.b = new ArrayBuffer(this.cap * 28); this.view(); this.u.set(old); };
    P.p = function (x, y, z, nx, ny, nz, m, s, t, c, a) { if (this.n >= this.cap) this.more(); var i = this.n++, k = i * 7, h = i * 28, f = this.f, e = this.c, u = this.u; f[k] = x; f[k + 1] = y; f[k + 2] = z; e[h + 12] = nx * 127; e[h + 13] = ny * 127; e[h + 14] = nz * 127; e[h + 15] = m; f[k + 4] = s; f[k + 5] = t; u[h + 24] = c[0] * 255 + 0.5; u[h + 25] = c[1] * 255 + 0.5; u[h + 26] = c[2] * 255 + 0.5; u[h + 27] = a * 255 + 0.5; };
    P.v = function (x, y, z, n, m, s, t, c, a) { this.p(x, y, z, n[0], n[1], n[2], m, s, t, c, a == null ? 1 : a); };
    P.out = function () { return this.n ? { b: this.b.slice(0, this.n * 28), n: this.n } : null; };
    return new Q();
  }
  /* four corners [x, y, z] with one normal */
  function face(o, a, b, c, d, n, m, col, u, al, al2) { al = al == null ? 1 : al; al2 = al2 == null ? al : al2; var x = n[0], y = n[1], z = n[2]; o.p(a[0], a[1], a[2], x, y, z, m, u[0], u[1], col, al); o.p(b[0], b[1], b[2], x, y, z, m, u[2], u[1], col, al); o.p(c[0], c[1], c[2], x, y, z, m, u[2], u[3], col, al2); o.p(a[0], a[1], a[2], x, y, z, m, u[0], u[1], col, al); o.p(c[0], c[1], c[2], x, y, z, m, u[2], u[3], col, al2); o.p(d[0], d[1], d[2], x, y, z, m, u[0], u[3], col, al2); }

  function draw(o, q, W, t, level) {
    var p = q.p, n = p.length, i, j, k, cx = 0, cy = 0, area = 0, B = o.bld, S = o.props; for (i = 0; i < n; i++) { var e = p[i], g = p[(i + 1) % n]; cx += e[0] / n; cy += e[1] / n; area += e[0] * g[1] - g[0] * e[1]; } if (area < 0) { p = p.slice().reverse(); area = -area; } area /= 2;
    var r = dice(cx, cy), nr = W.nearest(cx, cy), off = nr ? nr.off : 99, half = nr ? nr.e.w / 2 : 3, cls = nr ? nr.e.c : 9, rx = 0, rz = 0; if (nr) { rx = Math.sin(nr.h) * nr.d; rz = -Math.cos(nr.h) * nr.d; }     /* from the middle of the house to the road */
    /* the sides, seen from outside: L left end, R right end, (ux, uz) to the right, (nx, nz) outwards */
    var A = [], front = null, bs = -1e9; for (i = 0; i < n; i++) { var R = p[i], L = p[(i + 1) % n], dx = R[0] - L[0], dz = R[1] - L[1], l = Math.sqrt(dx * dx + dz * dz); if (l < 0.05) continue; var s = { L: L, R: R, l: l, ux: dx / l, uz: dz / l, nx: -dz / l, nz: dx / l }, mx = (L[0] + R[0]) / 2 - cx, mz = (L[1] + R[1]) / 2 - cy; A.push(s); s.gap = (rx - mx) * s.nx + (rz - mz) * s.nz - half - 2.1; var sc = off < 90 ? (rx * s.nx + rz * s.nz) / (off || 1) * Math.min(9, l) + 0.35 * (mx * s.nx + mz * s.nz) : l; if (sc > bs) { bs = sc; front = s; } }
    if (!front) return; var big = area > 260, near = off < 62, main = cls < 4, f = q.f, gap = front.gap, K, rich = near && level !== 'least', fine = rich && level !== 'low' && (off < 34 || big) && !(t.b.length > 120 && off > 26);
    /* is there another house before the front? */
    var fx = (front.L[0] + front.R[0]) / 2, fz = (front.L[1] + front.R[1]) / 2, ax = fx + front.nx * 1.7, az = fz + front.nz * 1.7, free = gap > 0.4; if (free) for (i = 0; i < t.b.length; i++) { var h = t.b[i]; if (h === q) continue; var bx = h.box || (h.box = h.p.reduce(function (z, e) { return [Math.min(z[0], e[0]), Math.min(z[1], e[1]), Math.max(z[2], e[0]), Math.max(z[3], e[1])]; }, [1e9, 1e9, -1e9, -1e9])); if (ax > bx[0] && ax < bx[2] && az > bx[1] && az < bx[3]) { free = false; break; } }
    /* along a main road some of the low ones are higher than the map can tell */
    if (main && off < 48 && area > 170 && f < 3 && r() < 0.6) f += area > 420 ? 2 : 1; else if (main && off < 30 && area > 75 && f === 1 && r() < 0.3) f = 2;
    var kd = kind({ s: q.s, f: f }, area, off < 60 ? gap : 99, main, r); K = KIT[kd]; var y0 = q.z2 + 0.16, top = y0 + f * ST, col = kd === 'pil' || kd === 'ribbon' || kd === 'band' ? OFFICE[r() * OFFICE.length | 0] : kd === 'shed' ? OFFICE[(r() * 4 | 0)] : WALL[Math.min(15, r() * (r() < 0.5 ? 9 : 16) | 0)], base = BASE[r() * BASE.length | 0], pick = r() * 7 | 0, ground = kd === 'flat' && main && gap < 14 && free && r() < 0.6 || kd === 'band' ? 'shop' : kd, tall = q.z2 - q.z > 1.3, plm = tall ? 25 : 8, plc = tall ? STONE : base;
    if (kd === 'glass' || kd === 'net' || kd === 'raw') col = WHITE;
    function at(s, u, y, d) { return [s.L[0] + s.ux * u + s.nx * d, y, s.L[1] + s.uz * u + s.nz * d]; }
    function flat(b, s, u1, u2, y1, y2, d, m, c, a) { face(b, at(s, u1, y1, d), at(s, u2, y1, d), at(s, u2, y2, d), at(s, u1, y2, d), [s.nx, 0, s.nz], m, c, [u1, y1, u2, y2], a); }
    /* one piece of the atlas on the wall; u1..u2 metres along the side, w the part of the cell that is used */
    function piece(b, s, u1, u2, y1, cell, a1, lit, w) { var x = (cell % 8 * 256 + 8) / 2048, y = ((cell >> 3) * 256 + 8) / 2048, z = w ? U * (1 - w) / 2 : 0, li = lit ? 0.5 : 0; face(b, at(s, u1, y1, 0), at(s, u2, y1, 0), at(s, u2, y1 + ST, 0), at(s, u1, y1 + ST, 0), [s.nx, 0, s.nz], FAC, col, [x + z, y + U, x + U - z, y], a1 * 0.49 + li, 0.485 + li); }
    /* a box on the wall without the side that touches it: sides, then top and bottom */
    function slab(b, s, u1, u2, y1, y2, d1, d2, m, c, bare) { flat(b, s, u1, u2, y1, y2, d2, m, c); var a = [s.ux, 0, s.uz], z = [-s.ux, 0, -s.uz], w = [0, 0, 1, 1]; face(b, at(s, u1, y1, d1), at(s, u1, y1, d2), at(s, u1, y2, d2), at(s, u1, y2, d1), z, m, c, [d1, y1, d2, y2]); face(b, at(s, u2, y1, d2), at(s, u2, y1, d1), at(s, u2, y2, d1), at(s, u2, y2, d2), a, m, c, [d1, y1, d2, y2]); if (bare !== 1) face(b, at(s, u1, y2, d2), at(s, u2, y2, d2), at(s, u2, y2, d1), at(s, u1, y2, d1), [0, 1, 0], m, c, [u1, d2, u2, d1]); if (bare !== 2) face(b, at(s, u1, y1, d1), at(s, u2, y1, d1), at(s, u2, y1, d2), at(s, u1, y1, d2), [0, -1, 0], m, mul(c, 0.8), [u1, d1, u2, d2]); }
    var doorAt = null, shops = 0, lights = r() < 0.75 ? 0.42 : 0.1;
    A.forEach(function (s) {
      var isF = s === front, w = isF || big ? BAY : 3.7, nb = kd === 'glass' && s.l > 1 ? Math.max(1, Math.round(s.l / BAY)) : bays(s.l, w), b = s.l / (nb || 1), g1 = W.H(s.L[0], s.L[1]), g2 = W.H(s.R[0], s.R[1]), low = Math.min(g1, g2), deep = near && y0 - Math.max(g1, g2, W.H((s.L[0] + s.R[0]) / 2, (s.L[1] + s.R[1]) / 2)) > 2.75 && kd !== 'shed', cells = isF && free ? K.g : K.s, look = isF || kd === 'glass' || kd === 'net' || kd === 'ribbon', yb = deep ? y0 - ST : y0;
      s.nb = nb; s.b = b; s.low = low;
      /* foot of the wall, down into the ground, a little thicker than the wall */
      slabFoot(s, low - 0.7, yb);
      for (j = deep ? -1 : 0; j < f; j++) {
        if (!nb) { piece(B, s, 0, s.l, y0 + j * ST, kd === 'glass' ? 34 : K.b, j < 1 ? 0.8 : 0.95, 0, Math.min(1, s.l / BAY)); continue; }
        var dr = isF && j === 0 ? (kd === 'shop' || ground === 'shop' ? -1 : nb > 2 ? (nb >> 1) : r() * nb | 0) : -1; if (dr >= 0) doorAt = (dr + 0.5) * b;
        for (k = 0; k < nb; k++) { var c, z = pick + k * 5 + j * 3 + (k * k >> 1);
          if (j < 0) c = kd === 'house' ? 7 : 8 + z % 8; else if (j > 0) c = look ? (kd === 'flat' && isF && (k + pick) % 3 === 1 ? (z % 2 ? 17 : 20) : K.u[z % K.u.length]) : K.s[z % K.s.length]; else if (k === dr) c = K.d[pick % K.d.length]; else if (isF && ground === 'shop' && free) { c = KIT.shop.g[z % 10]; shops = 1; } else if (isF && ground === 'shop') c = KIT.house.g[z % 5]; else c = (look && !isF ? K.g : cells)[z % (look && !isF ? K.g : cells).length];
          if (kd === 'house' && !isF && area < 90 && k % 2 && nb > 1) c = z % 3 ? 4 : 2; piece(B, s, k * b, (k + 1) * b, y0 + j * ST, c, j < 1 ? 0.78 : 0.95, r() < lights); } }
    });
    function slabFoot(s, y1, y2) { if (y2 - y1 > 0.05) { flat(B, s, -0.05, s.l + 0.05, y1, y2, 0.05, plm, plc); if (fine && s === front) face(B, at(s, -0.05, y2, 0.05), at(s, s.l + 0.05, y2, 0.05), at(s, s.l, y2, 0), at(s, 0, y2, 0), [0, 1, 0], 8, mul(plc, 1.15), [0, 0, s.l, 0.1]); } }

    /* ---- roof ---- */
    var hip = kd === 'house' || kd === 'shed' || kd === 'brick' && f < 3 && r() < 0.7 || kd === 'shop' && f < 3 && r() < 0.45, rect = null, bo; if (hip) { if (n === 4 && convex(p)) rect = p; else { bo = boxed(p); if (bo[0] && area / bo[1] > 0.74) { rect = bo[0]; var bad = near && rect.some(function (e) { var z = W.nearest(e[0], e[1]); return z && z.off < z.e.w / 2 + 2.4; }); if (bad) rect = null; } } }
    if (rect) roof(); else deck();
    function roof() {
      var iron = kd === 'shed' || kd === 'shop' || r() < 0.42, m = iron ? 23 : 22, c = iron ? IRON[(kd === 'shed' ? [1, 2, 4, 0, 6, 1][r() * 6 | 0] : r() * IRON.length | 0)] : TILE[r() * TILE.length | 0], sh = r(), ov = kd === 'shed' ? 0.4 : 0.55, a = p === rect && 0 || rect, l1 = len(a[0], a[1]), l2 = len(a[1], a[2]), s = l1 >= l2 ? 0 : 1, P = [a[s], a[(s + 1) % 4], a[(s + 2) % 4], a[(s + 3) % 4]], wd = (len(P[1], P[2]) + len(P[3], P[0])) / 2, lg = (len(P[0], P[1]) + len(P[2], P[3])) / 2;
      var type = kd === 'shed' ? 'gable' : area < 34 && iron ? 'lean' : sh < (iron ? 0.5 : 0.24) ? 'gable' : 'hip', mx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, mz = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, ye = top - 0.12, pitch = iron ? 0.3 : 0.46, rise = Math.min(kd === 'shed' ? 3.2 : 3, (wd / 2 + ov) * pitch + 0.1);
      /* the eaves stand out by ov on every side */
      var E = P.map(function (e, i) { var b1 = P[(i + 3) % 4], b2 = P[(i + 1) % 4], u = un(e, b1), v = un(e, b2); return [e[0] + (u[0] + v[0]) * ov, e[1] + (u[1] + v[1]) * ov]; }), md = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, m1 = md(E[1], E[2]), m2 = md(E[3], E[0]), d = un(m1, m2), in_ = type === 'hip' ? Math.min((wd / 2 + ov) * 0.95, (lg / 2 + ov) * 0.86) : 0, r1 = [m1[0] - d[0] * in_, m1[1] - d[1] * in_], r2 = [m2[0] + d[0] * in_, m2[1] + d[1] * in_], yr = ye + rise, X = function (e, y) { return [e[0], y, e[1]]; };
      function tilt(a, b, ya, t, yt, t2) { var l = len(a, b), w = Math.max(0.4, dist(a, b, t)), sl = Math.sqrt(w * w + (yt - ya) * (yt - ya)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, U_ = function (e) { return (e[0] - a[0]) * ux + (e[1] - a[1]) * uz; }, q2 = t2 ? [[a, ya], [b, ya], [t, yt], [a, ya], [t, yt], [t2, yt]] : [[a, ya], [b, ya], [t, yt]], nx = uz, nz = -ux, k = (yt - ya) / w, il = 1 / Math.sqrt(1 + k * k); if ((mx - a[0]) * nx + (mz - a[1]) * nz > 0) { nx = -nx; nz = -nz; } q2.forEach(function (e) { B.p(e[0][0], e[1], e[0][1], nx * k * il, il, nz * k * il, m, U_(e[0]), e[1] === ya ? 0 : sl, c, 1); }); }
      if (type === 'lean') { var hi = 0.5 + wd * 0.13, b1 = P[0], b2 = P[1]; tilt(E[2], E[3], ye, E[0], ye + hi, E[1]); [[E[0], E[1], 1, 1], [E[1], E[2], 1, 0], [E[2], E[3], 0, 0], [E[3], E[0], 0, 1]].forEach(function (z) { edge(z[0], z[1], ye + hi * z[2], ye + hi * z[3]); }); wedge(P[0], P[1], hi, hi); wedge(P[1], P[2], hi, 0); wedge(P[3], P[0], 0, hi); }
      else {
        tilt(E[0], E[1], ye, r1, yr, r2); tilt(E[2], E[3], ye, r2, yr, r1); if (type === 'hip') { tilt(E[1], E[2], ye, r1, yr); tilt(E[3], E[0], ye, r2, yr); E.forEach(function (e, i) { edge(e, E[(i + 1) % 4], ye, ye); }); }
        else { edge(E[0], E[1], ye, ye); edge(E[2], E[3], ye, ye);[[P[1], P[2], E[1], E[2], r1], [P[3], P[0], E[3], E[0], r2]].forEach(function (z) { var g = md(z[0], z[1]), v = un(z[2], z[3]), nn = un(z[4], [mx, mz]), hy = rise - ov * rise / (wd / 2 + ov) + 0.12; tri(B, X(z[0], top), X(z[1], top), X(g, top + hy), [nn[0], 0, nn[1]], 0, col); [z[2], z[3]].forEach(function (e) { var y1 = ye, y2 = yr, a = X(e, y1 - 0.14), b = X(z[4], y2 - 0.14); face(B, a, b, X(z[4], y2 + 0.03), X(e, y1 + 0.03), [nn[0], 0, nn[1]], 0, TRIM, [0, 0, 1, 1]); }); }); }
        if (rich && off < 40) { var cc = mul(c, 0.86); cap(r1, r2, yr, yr, cc); if (type === 'hip' && off < 24 && !iron) { cap(E[1], r1, ye, yr, cc); cap(E[2], r1, ye, yr, cc); cap(E[3], r2, ye, yr, cc); cap(E[0], r2, ye, yr, cc); } } }
      /* board and gutter along the eaves, and what is seen from below */
      function edge(a, b, ya, yb) { var nn = [b[1] - a[1], -(b[0] - a[0])], l = len(a, b), x = nn[0] / l, z = nn[1] / l; if ((mx - a[0]) * x + (mz - a[1]) * z > 0) { x = -x; z = -z; } if (!near && area < 200) return; face(B, X(a, ya - 0.17), X(b, yb - 0.17), X(b, yb + 0.02), X(a, ya + 0.02), [x, 0, z], 0, TRIM, [0, 0, l, 0.2]); if (rich && off < 45) { var w = ov * 1.02, da = un(E[0], E[1]); face(B, X(a, ya - 0.13), X(b, yb - 0.13), [b[0] - x * w, yb - 0.13, b[1] - z * w], [a[0] - x * w, ya - 0.13, a[1] - z * w], [0, -1, 0], 0, mul(TRIM, 0.78), [0, 0, l, 0.5]); } }
      function wedge(a, b, ha, hb) { var nn = [b[1] - a[1], -(b[0] - a[0])], l = len(a, b); face(B, X(a, top - 0.2), X(b, top - 0.2), X(b, top + hb), X(a, top + ha), [nn[0] / l, 0, nn[1] / l], 0, col, [0, 0, l, 1]); }
      function cap(a, b, ya, yb, c) { var l = len(a, b); if (l < 0.3) return; var x = (b[1] - a[1]) / l * 0.13, z = -(b[0] - a[0]) / l * 0.13; [1, -1].forEach(function (k) { face(S, [a[0] + x * k, ya - 0.01, a[1] + z * k], [b[0] + x * k, yb - 0.01, b[1] + z * k], [b[0], yb + 0.08, b[1]], [a[0], ya + 0.08, a[1]], [x * k * 4, 0.85, z * k * 4], 0, c, [0, 0, l, 0.2]); }); }
    }
    function deck() {
      var ph = kd === 'net' || kd === 'raw' ? 0 : kd === 'shop' ? 0.9 : kd === 'glass' ? 1.1 : 0.75, band = kd === 'brick' ? CONC : kd === 'ribbon' || kd === 'glass' ? TRIM : r() < 0.5 ? TRIM : mul(col, 0.88), dark = r() < 0.4; World3D.ears(p).forEach(function (e) { tri(B, [e[0][0], top + 0.05, e[0][1]], [e[1][0], top + 0.05, e[1][1]], [e[2][0], top + 0.05, e[2][1]], [0, 1, 0], kd === 'shop' && !dark ? 23 : 8, kd === 'shop' && !dark ? IRON[pick % 8] : dark ? hex('#8a857b') : SLAB, 1); });
      if (!ph) { if (rich) A.forEach(function (s) { if (kd === 'raw') { for (k = 0; k <= s.nb; k += 1) tube(S, at(s, Math.min(s.l - 0.1, Math.max(0.1, k * s.b)), top, -0.15), at(s, Math.min(s.l - 0.1, Math.max(0.1, k * s.b)), top + 0.9, -0.15), 0.03, 0, hex('#6b4a38'), 3); } else for (k = 0; k < s.nb; k++) tube(S, at(s, (k + 0.2) * s.b, top - 0.3, 0.45), at(s, (k + 0.2) * s.b, top + 1.1 + (k * 7 % 5) * 0.12, 0.45), 0.04, 0, hex('#a08050'), 4); }); return; }
      A.forEach(function (s) { flat(B, s, -0.06, s.l + 0.06, top - 0.02, top + ph, 0.06, 0, band); if (near) { face(B, at(s, -0.1, top + ph, 0.1), at(s, s.l + 0.1, top + ph, 0.1), at(s, s.l, top + ph, -0.16), at(s, 0, top + ph, -0.16), [0, 1, 0], 8, SLAB, [0, 0, s.l, 0.3]); if (big) flat(B, s, -0.1, s.l + 0.1, top + ph - 0.12, top + ph, 0.1, 0, TRIM); } if (rich && big) face(B, at(s, 0, top, -0.16), at(s, s.l, top, -0.16), at(s, s.l, top + ph, -0.16), at(s, 0, top + ph, -0.16), [-s.nx, 0, -s.nz], 0, mul(band, 0.85), [0, 0, s.l, 1]); });
      if (!rich) return;
      /* on the roof: a stair head, water tanks, aerials, a water heater */
      var th = top + 0.05, d = [front.ux, front.uz], m = [front.nx, front.nz], sp = Math.sqrt(area), O = function (a, b) { return [cx + d[0] * a - m[0] * b, cy + d[1] * a - m[1] * b]; }, inn = function (e, g) { for (var i = 0; i < A.length; i++) if ((e[0] - A[i].L[0]) * A[i].nx + (e[1] - A[i].L[1]) * A[i].nz > -g && convexish) return false; return inside(p, e); }, convexish = convex(p), a;
      if (f > 1 && area > 110) { a = O(sp * 0.14, sp * 0.12); if (inn(a, 2.2)) { block(B, a, d, 1.7, 1.4, th, th + 2.5, mul(col, 0.95)); block(B, a, d, 1.9, 1.6, th + 2.5, th + 2.66, SLAB); } }
      if (r() < (f > 1 ? 0.85 : 0.3)) { a = O(-sp * 0.2, sp * 0.16); if (inn(a, 1.1)) tank(a, th, r() < 0.62, f > 1 ? 1.5 : 0.7); if (big && f > 1) { a = O(-sp * 0.2 + 1.7, sp * 0.16); if (inn(a, 1.1)) tank(a, th, r() < 0.62, 1.5); } }
      if (fine && r() < 0.5) { a = O(sp * 0.05, -sp * 0.1); if (inn(a, 0.5)) aerial(a, th, f > 3 ? 5.5 : 2.6); }
      if (fine && kd !== 'shop' && r() < 0.4) { a = O(sp * 0.02, -sp * 0.22); if (inn(a, 1.5)) heater(a, th); }
    }
    /* ---- what stands out of the front ---- */
    if (!rich) return; var s = front, yf = y0;
    if (free && (doorAt != null || shops)) {
      var ug = doorAt == null ? s.l / 2 : doorAt, gd = W.H(at(s, ug, 0, 0.9)[0], at(s, ug, 0, 0.9)[2]) + 0.1, hd = y0 - gd, hs = shops && doorAt == null ? s.l / 2 - 0.1 : 0.85;
      /* steps down to the ground, or for shops a raised walk along the whole front */
      if (hd > 0.12 && hd < 1.5 && gap > 1) { var ns = Math.min(3, Math.max(1, Math.round(hd / 0.2))), dp = shops ? Math.min(1.2, gap) : 0.3, dq = shops && doorAt == null ? 0.28 : 0.28; for (i = 0; i < ns; i++) { if (shops && doorAt == null && i && gap < dp + dq * i + 0.4) break; slab(B, s, ug - hs, ug + hs, gd - 0.5, y0 - 0.02 - hd / ns * i, 0, dp + (shops && doorAt == null ? dq * i : 0.28 * i) + 0.25, 8, SLAB, 2); } }
      if (doorAt != null && fine && gap > 1.3 && kd !== 'raw' && kd !== 'net' && kd !== 'shed') { var yc = y0 + 2.62, dc = kd === 'house' ? 0.8 : 1.15, wc = kd === 'house' ? 0.95 : 1.9; slab(B, s, ug - wc, ug + wc, yc, yc + 0.14, 0, dc, 0, kd === 'house' ? TRIM : SLAB); if (kd !== 'house') [-1, 1].forEach(function (k) { tube(S, at(s, ug + k * (wc - 0.12), y0 - Math.min(0.8, Math.max(0, hd)), dc - 0.12), at(s, ug + k * (wc - 0.12), yc, dc - 0.12), 0.06, 0, TRIM, 5); }); }
    }
    /* a paved or beaten place before shops and offices, down to the footpath */
    if (free && kd !== 'house' && gap > 2 && s.l > 4) { var dep = Math.min(gap - 0.3, 6), nq = Math.max(1, Math.round(s.l / 5)), nd = dep > 3.6 ? 2 : 1, pc = kd === 'raw' || kd === 'net' ? EARTH : PAVE[pick % 3], pm = kd === 'raw' || kd === 'net' ? 26 : 24, G = function (u, d) { var a = at(s, u, 0, d); a[1] = W.H(a[0], a[2]) + 0.15; return a; }; for (i = 0; i < nq; i++) for (j = 0; j < nd; j++) { var u1 = s.l * i / nq, u2 = s.l * (i + 1) / nq, d1 = dep * j / nd, d2 = dep * (j + 1) / nd; face(S, G(u1, d2), G(u2, d2), G(u2, d1), G(u1, d1), [0, 1, 0], pm, pc, [u1, d2, u2, d1]); } }
    if (shops && s.nb) {
      var aw = AWN[r() * AWN.length | 0], sg = r() * 8 | 0; for (k = 0; k < s.nb; k++) { var c1 = k * s.b, c2 = c1 + s.b, q1 = r(); if (gap > 1.4 && q1 < 0.62 && f < 9) { var da = Math.min(1.25, gap), ya = y0 + 2.72, yb = y0 + 2.28, cw = r() < 0.75 ? aw : AWN[r() * 6 | 0]; if (kd !== 'shop' || r() < 0.3) cw = aw; face(B, at(s, c1 + 0.08, yb, da), at(s, c2 - 0.08, yb, da), at(s, c2 - 0.08, ya, 0.02), at(s, c1 + 0.08, ya, 0.02), [s.nx * 0.33, 0.94, s.nz * 0.33], q1 < 0.2 ? 23 : 0, cw, [c1, 0, c2, 1.3]); flat(B, s, c1 + 0.08, c2 - 0.08, yb - 0.2, yb, da, 0, mul(cw, 0.92)); }
        if (r() < 0.55) sign(k * s.b + s.b / 2, y0 + 2.8, Math.min(3, s.b * 0.92), (sg + k * 3) % 8); } }
    if (!fine) return;
    if (kd === 'brick' && main && r() < 0.4 || kd === 'shed') sign(s.l * 0.3, y0 + (kd === 'shed' ? 2.2 : 2.45) + (f - 1) * ST * 0.0, 3, 6 + pick % 2);
    /* floors shown by a band; balconies, one to a door of the picture or a gallery along the whole front */
    if (f > 1 && (kd === 'flat' || kd === 'arch' || kd === 'band' || kd === 'shop')) A.forEach(function (z) { if (z.l > 2) for (j = 1; j < f; j++) slab(B, z, 0, z.l, y0 + j * ST - 0.12, y0 + j * ST + 0.06, 0, 0.07, 0, TRIM); });
    if (f > 1 && free && gap > 1.1 && s.nb && (kd === 'flat' || kd === 'shop' || kd === 'arch' && r() < 0.5)) { var all = kd !== 'flat' || r() < 0.3, solid = r() < 0.4, dpt = 0.95; for (j = 1; j < f; j++) { if (all) balcony(0.1, s.l - 0.1, y0 + j * ST, solid, dpt); else for (k = 0; k < s.nb; k++) if ((k + pick) % 3 === 1) balcony(k * s.b + 0.05, (k + 1) * s.b - 0.05, y0 + j * ST, solid, dpt); } }
    if (f > 1 && (kd === 'pil' || kd === 'ribbon' || kd === 'flat' || kd === 'brick')) A.forEach(function (z) { if (z.nb < 2 || kd === 'flat' && z === s) return; for (j = 1; j < f; j++) for (k = 0; k < z.nb; k++) if (r() < 0.13) slab(S, z, (k + 0.5) * z.b - 0.4, (k + 0.5) * z.b + 0.4, y0 + j * ST + 0.18, y0 + j * ST + 0.72, 0.05, 0.36, 0, TANKW); });
    if (kd === 'house' && area > 60 && r() < 0.22) { var ze = A[(A.indexOf(s) + 1) % A.length], zp = at(ze, ze.l / 2, 0, -1.2); if (inside(p, [zp[0], zp[2]]) && !rect) tank([zp[0], zp[2]], top, r() < 0.6, 0.6); }

    function sign(u, y, w, i) { var x = i % 4 * 512, v = 1792 + (i >> 2) * 128, h = w / 4; face(B, at(s, u - w / 2, y, 0.16), at(s, u + w / 2, y, 0.16), at(s, u + w / 2, y + h, 0.16), at(s, u - w / 2, y + h, 0.16), [s.nx, 0, s.nz], FAC, WHITE, [(x + 3) / 2048, (v + 125) / 2048, (x + 509) / 2048, (v + 3) / 2048], 0.485); face(B, at(s, u - w / 2, y + h, 0.16), at(s, u + w / 2, y + h, 0.16), at(s, u + w / 2, y + h, 0), at(s, u - w / 2, y + h, 0), [0, 1, 0], 0, DARK, [0, 0, 1, 1]); }
    function balcony(u1, u2, y, solid, d) { slab(B, s, u1, u2, y - 0.16, y + 0.03, 0, d, 0, TRIM); if (solid) { slab(B, s, u1, u2, y, y + 0.88, d - 0.1, d, 0, col, 1); side(u1, 0.88); side(u2, 0.88); flat(S, s, u1, u2, y + 0.88, y + 0.95, d + 0.02, 0, TRIM); return; } var nb = Math.max(3, Math.round((u2 - u1) / 0.42)), i, c = pick % 2 ? DARK : hex('#c9ccce'); for (i = 0; i <= nb; i++) { var u = u1 + (u2 - u1 - 0.035) * i / nb; flat(S, s, u, u + 0.035, y, y + 1, d - 0.04, 3, c); } slab(S, s, u1, u2, y + 0.98, y + 1.04, d - 0.07, d - 0.01, 3, c); flat(S, s, u1, u2, y + 0.5, y + 0.53, d - 0.04, 3, c); [u1, u2].forEach(function (u) { face(S, at(s, u, y + 0.98, 0), at(s, u, y + 0.98, d), at(s, u, y + 1.04, d), at(s, u, y + 1.04, 0), [s.ux, 0, s.uz], 3, c, [0, 0, 1, 1]); face(S, at(s, u, y + 0.5, 0), at(s, u, y + 0.5, d), at(s, u, y + 0.53, d), at(s, u, y + 0.53, 0), [s.ux, 0, s.uz], 3, c, [0, 0, 1, 1]); });
      function side(u, h) { face(B, at(s, u, y, 0), at(s, u, y, d), at(s, u, y + h, d), at(s, u, y + h, 0), [s.ux, 0, s.uz], 0, mul(col, 0.92), [0, 0, 1, 1]); } }
    function tank(e, y, black, st) { var c = black ? BLACK : TANKW, R = 0.62, h = 1.35; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (z) { tube(S, [e[0] + z[0] * 0.5, y, e[1] + z[1] * 0.5], [e[0] + z[0] * 0.5, y + st, e[1] + z[1] * 0.5], 0.05, 3, STEEL, 3); }); block(S, e, [1, 0], 0.72, 0.72, y + st, y + st + 0.08, STEEL); y += st + 0.08; tube(B, [e[0], y, e[1]], [e[0], y + h, e[1]], R, 9, c, 9); tube(B, [e[0], y + h, e[1]], [e[0], y + h + 0.2, e[1]], R, 9, c, 9, 0.2); tube(B, [e[0], y + h + 0.2, e[1]], [e[0], y + h + 0.26, e[1]], 0.2, 9, c, 5, 0.02); if (fine) tube(S, [e[0], y + h * 0.5, e[1]], [e[0], y + h * 0.5 + 0.05, e[1]], R + 0.03, 9, mul(c, 1.3), 9); }
    function aerial(e, y, h) { tube(S, [e[0], y, e[1]], [e[0], y + h, e[1]], 0.035, 3, STEEL, 3); for (var i = 0; i < 4; i++) tube(S, [e[0] - 0.55 + i * 0.09, y + h - 0.12 - i * 0.24, e[1]], [e[0] + 0.55 - i * 0.09, y + h - 0.12 - i * 0.24, e[1] + 0.1], 0.02, 3, STEEL, 3); }
    function heater(e, y) { var a = [e[0] - 0.95, e[1] - 0.8], b = [e[0] + 0.95, e[1] - 0.8]; face(S, [a[0], y + 0.25, a[1]], [b[0], y + 0.25, b[1]], [b[0], y + 1.1, b[1] + 1.5], [a[0], y + 1.1, a[1] + 1.5], [0, 0.87, -0.49], 9, PANEL, [0, 0, 2, 2]); tube(S, [a[0], y + 1.28, a[1] + 1.65], [b[0], y + 1.28, b[1] + 1.65], 0.24, 9, TANKW, 7); [a, b].forEach(function (z) { tube(S, [z[0], y, z[1] + 1.5], [z[0], y + 1.1, z[1] + 1.5], 0.03, 3, STEEL, 3); }); }
  }
  function len(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }
  function un(a, b) { var x = a[0] - b[0], y = a[1] - b[1], l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }     /* from b towards a */
  function dist(a, b, t) { var l = len(a, b) || 1; return Math.abs((b[0] - a[0]) * (t[1] - a[1]) - (b[1] - a[1]) * (t[0] - a[0])) / l; }
  function inside(p, e) { var c = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > e[1]) !== (p[j][1] > e[1]) && e[0] < (p[j][0] - p[i][0]) * (e[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  function tri(o, a, b, c, n, m, col) { [a, b, c].forEach(function (e) { o.p(e[0], e[1], e[2], n[0], n[1], n[2], m, m === 8 || m === 23 ? e[0] : e[0] + e[2], m === 8 || m === 23 ? e[2] : e[1], col, 1); }); }
  /* a block standing on a roof: middle, direction, half length and half width */
  function block(o, e, d, a, b, y1, y2, c) { var P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(function (z) { return [e[0] + d[0] * z[0] - d[1] * z[1], e[1] + d[1] * z[0] + d[0] * z[1]]; }), N = [[d[1], -d[0]], [d[0], d[1]], [-d[1], d[0]], [-d[0], -d[1]]]; for (var i = 0; i < 4; i++) { var p = P[i], q = P[(i + 1) % 4]; face(o, [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y2, q[1]], [p[0], y2, p[1]], [N[i][0], 0, N[i][1]], 0, c, [0, y1, 2, y2]); } face(o, [P[0][0], y2, P[0][1]], [P[1][0], y2, P[1][1]], [P[2][0], y2, P[2][1]], [P[3][0], y2, P[3][1]], [0, 1, 0], 8, c, [0, 0, a, b]); }
  /* a round post, tank or pipe of n sides between two points */
  function tube(o, a, b, r, m, col, n, r2) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1, up = Math.abs(d[1]) / l > 0.7, u = up ? [1, 0, 0] : [0, 1, 0], w = up ? [0, 0, 1] : [d[2] / l, 0, -d[0] / l], P, L = null; if (r2 == null) r2 = r; for (var i = 0; i <= n; i++) { var c = Math.cos(i / n * 2 * PI), s = Math.sin(i / n * 2 * PI), x = u[0] * c + w[0] * s, y = u[1] * c + w[1] * s, z = u[2] * c + w[2] * s; P = [x, y, z]; if (L) { [[a, L, r], [a, P, r], [b, P, r2], [a, L, r], [b, P, r2], [b, L, r2]].forEach(function (e) { o.p(e[0][0] + e[1][0] * e[2], e[0][1] + e[1][1] * e[2], e[0][2] + e[1][2] * e[2], e[1][0], e[1][1], e[1][2], m, 0, 0, col, 1); }); } L = P; } }
  var World3D = { ears: function (p) { return window.World3D.ears(p); } };
  return { draw: draw, fast: fast, bays: bays, dice: dice, kind: kind, boxed: boxed, KIT: KIT, CELLS: 56 };
});
