/* atlas.js: the whole map as one: every road from Musanze to Kayonza and from Muhanga to Nyamata is one network, and the ground comes in blocks while the vehicle drives.
   Made by tools/amategeko/world (network.py, build.py, join.py) from open map data. No drawing (world3d.js, ground3d.js) and no driving (world.js) here.
   Metres of the first map: x to the east, y to the south, 0 0 is in Kimihurura. Heights in metres above 1358.
   REAL: where the roads run and how they join (Overture Maps, OpenStreetMap), heights to about 30 m (Copernicus). ESTIMATED: widths, cuttings and banks.
     M = Atlas.make(net, land)        net: net.json, land: land.bin (ArrayBuffer). The roads are there at once, the near ground not yet
     M.blocks                         [{ f file, x0, y0, x1, y1, kb, on }]       M.put(block, buffer)    M.drop(block)
     M.near(x, y, R)                  edges near a place      M.beside(t, m)     edges near a tile     M.nearest  M.on  M.lane
     M.at(x, y)                       number of the tile whose ground is here, or -1.  M.covers(x, y): there is near ground, here or still to be fetched
     M.H(x, y)  M.grade  M.far        height, slope, height of the far ground
     M.deck  M.over  M.rise  M.rim     bridges: a second height above the ground */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Atlas = T; })(function () {
  'use strict';
  var T = 200, CELL = 40, WIDE = 400;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function key(i, j) { return (i + 4096) * 8192 + j + 4096; }

  /* ---------- the roads ---------- */
  function roads(M, N) {
    var i, j, big = {}, fine = {};
    M.names = N.names; M.nodes = []; for (i = 0; i < N.nodes.length; i += 2) M.nodes.push({ p: [N.nodes[i] / 10, N.nodes[i + 1] / 10], e: [] });
    M.box = [1e9, 1e9, -1e9, -1e9];
    M.edges = N.edges.map(function (e, n) {
      var l = e[9], x = l[0], y = l[1], q = { n: n, a: e[0], b: e[1], c: e[2], w: e[3], ow: e[4], paved: e[5], name: N.names[e[6]], lim: e[7], out: e[8] & 1, ring: e[8] >> 1, p: [[x / 10, y / 10]], s: [0], bb: [x / 10, y / 10, x / 10, y / 10] }, b = q.bb;
      for (i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; var p = [x / 10, y / 10], w = q.p[q.p.length - 1]; q.p.push(p); q.s.push(q.s[q.s.length - 1] + hyp(p[0] - w[0], p[1] - w[1])); if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; }
      q.L = q.s[q.s.length - 1]; M.nodes[q.a].e.push(q); M.nodes[q.b].e.push(q); if (b[0] < M.box[0]) M.box[0] = b[0]; if (b[1] < M.box[1]) M.box[1] = b[1]; if (b[2] > M.box[2]) M.box[2] = b[2]; if (b[3] > M.box[3]) M.box[3] = b[3];
      /* large squares first; the fine net of 40 m is made only where somebody asks */
      for (i = Math.floor(b[0] / WIDE); i <= Math.floor(b[2] / WIDE); i++) for (j = Math.floor(b[1] / WIDE); j <= Math.floor(b[3] / WIDE); j++) { var k = key(i, j); (big[k] = big[k] || []).push(q); } return q;
    });
    M.near = function (x, y, R) { return within(x - R, y - R, x + R, y + R); };
    function within(x0, y0, x1, y1) { var o = [], i0 = Math.floor(x0 / WIDE), i1 = Math.floor(x1 / WIDE), j0 = Math.floor(y0 / WIDE), j1 = Math.floor(y1 / WIDE); for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) (big[key(i, j)] || []).forEach(function (e) { var b = e.bb; if (b[0] > x1 || b[2] < x0 || b[1] > y1 || b[3] < y0) return; if (i === Math.max(i0, Math.floor(b[0] / WIDE)) && j === Math.max(j0, Math.floor(b[1] / WIDE))) o.push(e); }); return o.sort(function (a, b) { return a.n - b.n; }); }
    M.within = within;
    M.beside = function (t, m) { var h = T / 2 + (m || 0); return within(t.ox - h, t.oy - h, t.ox + h, t.oy + h); };
    M.cell = function (x, y) {
      var i = Math.floor(x / CELL), j = Math.floor(y / CELL), k = key(i, j), l = fine[k]; if (l) return l; l = fine[k] = []; var x0 = i * CELL - CELL, y0 = j * CELL - CELL, x1 = x0 + 3 * CELL, y1 = y0 + 3 * CELL;
      within(x0, y0, x1, y1).forEach(function (e) { for (var i = 1; i < e.p.length; i++) { var a = e.p[i - 1], b = e.p[i]; if (Math.min(a[0], b[0]) <= x1 && Math.max(a[0], b[0]) >= x0 && Math.min(a[1], b[1]) <= y1 && Math.max(a[1], b[1]) >= y0) l.push([e, i]); } }); return l;
    };
    /* the nearest road: {e, s along it, d metres to the right of the middle, h direction of the line}; with a heading, roads that run that way come first */
    M.nearest = function (x, y, head, ok) {
      var l = M.cell(x, y), best = null, bd = 1e9; for (var i = 0; i < l.length; i++) {
        var q = l[i], e = q[0], a = e.p[q[1] - 1], b = e.p[q[1]]; if (ok && !ok(e)) continue; var dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy; if (!n) continue; var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)), d = hyp(x - a[0] - dx * t, y - a[1] - dy * t), h = Math.atan2(dy, dx), z = head == null ? d : d + 5 * Math.abs(Math.sin(head - h));
        if (z < bd) { bd = z; var r = Math.sqrt(n); best = { e: e, s: e.s[q[1] - 1] + t * r, d: ((y - a[1]) * dx - (x - a[0]) * dy) / r, off: d, h: h }; } } return best;
    };
    M.on = function (e, s, d) { s = Math.max(0, Math.min(e.L, s)); var i = 1, hi = e.s.length - 1; if (hi > 12) { var lo = 1; while (lo < hi) { var m = (lo + hi) >> 1; if (e.s[m] < s) lo = m + 1; else hi = m; } i = lo; } else while (i < hi && e.s[i] < s) i++; var a = e.p[i - 1], b = e.p[i], l = e.s[i] - e.s[i - 1] || 1, t = (s - e.s[i - 1]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * t - dy * (d || 0), y: a[1] + (b[1] - a[1]) * t + dx * (d || 0), h: Math.atan2(dy, dx) }; };
    /* the middle of the lane for someone who drives along the line (k 1) or against it (-1): the right-hand side */
    M.lane = function (e, k) { return e.ow ? (e.w > 6.4 ? e.w / 4 : 0) : (k || 1) * e.w / 4; };
    /* walls where the map ends, found by the large squares */
    var ends = {}; N.wall.forEach(function (w) { var k = key(Math.floor(w[0] / WIDE), Math.floor(w[1] / WIDE)); (ends[k] = ends[k] || []).push(w); });
    M.ends = function (x, y, R) { var o = [], i0 = Math.floor((x - R) / WIDE), i1 = Math.floor((x + R) / WIDE), j0 = Math.floor((y - R) / WIDE), j1 = Math.floor((y + R) / WIDE); for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) (ends[key(i, j)] || []).forEach(function (w) { if (Math.abs(w[0] - x) < R && Math.abs(w[1] - y) < R) o.push(w); }); return o; };
  }

  /* ---------- the ground ---------- */
  function make(N, buf) {
    var L = N.land, LU = new Uint16Array(buf), S = L.step * L.n, W1 = L.n + 1, sheets = {}, M = { J: { tile: T, zebra: N.zebra, wall: N.wall, cams: N.cams, rails: N.rails, data: N.data, dem: N.dem, origin: N.origin }, half: [1e7, 1e7], cache: {}, blocks: [], sheets: [], pieces: N.pieces, v: 3 }, base = 0, strips = {}, last = null, lastS = null;
    L.cells.forEach(function (c, i) { var s = { i: c[0], j: c[1], o: i * W1 * W1, x: c[0] * S, y: c[1] * S, n: i }; sheets[key(c[0], c[1])] = s; M.sheets.push(s); }); M.land = { S: S, step: L.step, n: L.n, of: function (x, y) { return sheets[key(Math.floor(x / S), Math.floor(y / S))] || null; }, at: function (s, i, j) { return LU[s.o + j * W1 + i] / 10 + L.low - N.z0; } };
    roads(M, N);
    M.far = function (x, y) {
      var s = sheets[key(Math.floor(x / S), Math.floor(y / S))] || lastS; if (!s) s = M.sheets[0]; lastS = s; var a = Math.max(0, Math.min(L.n - 1e-6, (x - s.x) / L.step)), b = Math.max(0, Math.min(L.n - 1e-6, (y - s.y) / L.step)), i = Math.floor(a), j = Math.floor(b), k = s.o + j * W1 + i; a -= i; b -= j;
      return (a > b ? LU[k] * (1 - a) + LU[k + 1] * (a - b) + LU[k + W1 + 1] * b : LU[k] * (1 - b) + LU[k + W1] * (b - a) + LU[k + W1 + 1] * a) / 10 + L.low - N.z0;
    };
    N.pieces.forEach(function (p) {
      p.x0 = p.at[0] - p.half[0]; p.y0 = p.at[1] - p.half[1]; p.nx = Math.round(2 * p.half[0] / T); p.ny = Math.round(2 * p.half[1] / T); p.base = base; base += p.nx * p.ny; p.by = {}; p.town = !p.grid;
      for (var i = 0; i < p.blocks.length; i += 3) { var bx = p.blocks[i], by = p.blocks[i + 1], b = { p: p, f: p.f + '-' + bx + '-' + by, x0: p.x0 + bx * p.size * T, y0: p.y0 + by * p.size * T, kb: p.blocks[i + 2], on: false, has: [] }; b.x1 = Math.min(p.x0 + p.nx * T, b.x0 + p.size * T); b.y1 = Math.min(p.y0 + p.ny * T, b.y0 + p.size * T); p.by[bx + ',' + by] = b; M.blocks.push(b); }
      if (p.grid) for (i = 0; i < p.grid.length; i += 2) { var k = key(Math.round(p.x0 / T) + p.grid[i], Math.round(p.y0 / T) + p.grid[i + 1]), B = p.by[Math.floor(p.grid[i] / p.size) + ',' + Math.floor(p.grid[i + 1] / p.size)]; if (!strips[k]) strips[k] = { b: B, i: p.grid[i], j: p.grid[i + 1] }; B.has.push([p.grid[i], p.grid[i + 1]]); }
    });
    var towns = N.pieces.filter(function (p) { return p.town; }), SQ = { b: null, i: 0, j: 0 };
    /* the square of 200 m here: a town comes before a piece of road */
    function square(x, y) {
      for (var n = 0; n < towns.length; n++) { var p = towns[n], a = x - p.x0, b = y - p.y0; if (a >= 0 && b >= 0 && a < p.nx * T && b < p.ny * T) { SQ.i = Math.floor(a / T); SQ.j = Math.floor(b / T); SQ.b = p.by[Math.floor(SQ.i / p.size) + ',' + Math.floor(SQ.j / p.size)]; return SQ; } }
      return strips[key(Math.floor(x / T), Math.floor(y / T))] || null;
    }
    M.covers = function (x, y) { return !!square(x, y); };
    /* the ground of a tile and all round it is here (or there is none to come): only then is it drawn, so that nothing is thought out with a neighbour missing */
    M.whole = function (t) { for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var q = square(t.x + i * T, t.y + j * T); if (q && !q.b.on) return false; } return true; };
    M.block = function (x, y) { var q = square(x, y); return q && q.b; };
    M.at = function (x, y) { var q = square(x, y); return q && q.b.on ? q.b.p.base + q.j * q.b.p.nx + q.i : -1; };
    /* heights of a block: one grid, or 51 x 51 for each square */
    function read(b, x, y) {
      var U = b.U, a, c, n, o, m; if (b.mode) { var i = Math.floor((x - b.p.x0) / T), j = Math.floor((y - b.p.y0) / T), k = b.no[i + ',' + j]; if (k == null) return null; n = m = 51; o = b.h + k * 2601; a = (x - b.p.x0 - i * T) / 4; c = (y - b.p.y0 - j * T) / 4; } else { n = b.gn; m = b.gm; o = b.h; a = (x - b.gx) / 4; c = (y - b.gy) / 4; if (a < 0 || c < 0 || a > n - 1 || c > m - 1) return null; }
      var p = Math.min(n - 2, Math.floor(a)), q = Math.min(m - 2, Math.floor(c)), z = o + q * n + p; a -= p; c -= q; return ((U[z] * (1 - a) + U[z + 1] * a) * (1 - c) + (U[z + n] * (1 - a) + U[z + n + 1] * a) * c) / 100 + b.dz;
    }
    M.H = function (x, y) {
      if (last && last.on && x >= last.x0 && x < last.x1 && y >= last.y0 && y < last.y1 && last.p.town) { var z = read(last, x, y); if (z !== null) return z; }
      var q = square(x, y), h, i, b; if (q && q.b.on) { last = q.b; h = read(q.b, x, y); if (h !== null) return h; }
      /* just beyond the last ground that is here: a town knows 8 m more; else the nearest point of a square of road */
      for (i = 0; i < M.blocks.length; i++) { b = M.blocks[i]; if (!b.on || x < b.x0 - 8 || y < b.y0 - 8 || x > b.x1 + 8 || y > b.y1 + 8) continue; if (b.p.town) { h = read(b, x, y); if (h !== null) return h; } else for (var d = 0; d < 8; d++) { var X = x + [6, -6, 0, 0, 6, 6, -6, -6][d], Y = y + [0, 0, 6, -6, 6, -6, 6, -6][d]; h = read(b, X, Y); if (h !== null) return h; } }
      return M.far(x, y);
    };
    M.grade = function (x, y) { return [(M.H(x + 1.5, y) - M.H(x - 1.5, y)) / 3, (M.H(x, y + 1.5) - M.H(x, y - 1.5)) / 3]; };
    /* bridges: the second height of a place, where one road runs over another. deck: what is above (x, y), m metres wider than the road, or null. over: the height for somebody there who looks along h:
       on the deck when he goes its way, else on the ground. rise: for a vehicle that keeps its level from one moment to the next (L.D the deck it is on), as nobody jumps on or off a bridge */
    M.decks = (N.decks || []).map(function (d, n) { var D = { n: n, w: d.w, p: d.p, s: [0], es: {}, bb: [1e9, 1e9, -1e9, -1e9] }, i; d.e.forEach(function (k) { D.es[k] = 1; }); for (i = 0; i < d.p.length; i++) { var p = d.p[i], b = D.bb; if (i) D.s.push(D.s[i - 1] + hyp(p[0] - d.p[i - 1][0], p[1] - d.p[i - 1][1])); b[0] = Math.min(b[0], p[0] - 6); b[1] = Math.min(b[1], p[1] - 6); b[2] = Math.max(b[2], p[0] + 6); b[3] = Math.max(b[3], p[1] + 6); } D.L = D.s[D.s.length - 1]; return D; });
    M.deck = function (x, y, m, h, D0) {
      var best = null, bd = 1e9, out; for (var n = 0; n < M.decks.length; n++) { var D = M.decks[n], b = D.bb; if (x < b[0] || y < b[1] || x > b[2] || y > b[3] || D0 && D !== D0) continue;
        for (var i = 1; i < D.p.length; i++) { var p = D.p[i - 1], q = D.p[i], dx = q[0] - p[0], dy = q[1] - p[1], l = D.s[i] - D.s[i - 1], t = ((x - p[0]) * dx + (y - p[1]) * dy) / l / l; out = t < 0 && i === 1 || t > 1 && i === D.p.length - 1; t = Math.max(0, Math.min(1, t)); var d = hyp(x - p[0] - dx * t, y - p[1] - dy * t); if (d > D.w / 2 + (m || 0) || d >= bd) continue; var a = Math.atan2(dy, dx); if (h != null && Math.abs(Math.cos(h - a)) < 0.8) continue;
          bd = d; best = out ? null : { D: D, s: D.s[i - 1] + t * l, d: ((y - p[1]) * dx - (x - p[0]) * dy) / l, h: a, z: p[2] + (q[2] - p[2]) * t }; } }
      if (best) { var e = Math.min(best.s, best.D.L - best.s); if (e < 8) { var g = M.H(x, y); best.z = g + (best.z - g) * e / 8; } } return best;
    };
    M.over = function (x, y, h) { var q = M.decks.length ? M.deck(x, y, 0.6, h) : null; return q ? q.z : M.H(x, y); };
    M.rise = function (L, x, y, h) { var q = M.decks.length ? M.deck(x, y, 0.9, L.D === undefined ? h : null) : null; if (!q) L.D = null; else if (L.D !== q.D) L.D = L.D === undefined || q.z - M.H(x, y) < 0.9 ? q.D : null; return L.D; };
    /* the walls at both sides of the decks near a place: for somebody on deck D, or for everybody below */
    M.rim = function (x, y, R, D) { var o = []; M.decks.forEach(function (d) { var b = d.bb; if (D && d !== D || x + R < b[0] || y + R < b[1] || x - R > b[2] || y - R > b[3]) return; for (var i = 1; i < d.p.length; i++) { var p = d.p[i - 1], q = d.p[i]; if (hyp(p[0] - x, p[1] - y) > R + 4) continue; var u = Math.min(p[2] - M.H(p[0], p[1]), q[2] - M.H(q[0], q[1])); if (u < 0.35 || !D && u > 4.3) continue; var l = d.s[i] - d.s[i - 1], nx = -(q[1] - p[1]) / l * (d.w / 2 + 0.25), ny = (q[0] - p[0]) / l * (d.w / 2 + 0.25); o.push([[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny]], [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny]]); } }); return o; };
    /* a block has come */
    M.put = function (b, buf) {
      var U = b.U = new Uint16Array(buf), n = U[1], p = 8, k; b.I = new Int16Array(buf); b.mode = U[0]; b.dz = b.p.z0 - N.z0; b.gx = b.x0 - U[2] / 100; b.gy = b.y0 - U[3] / 100; b.gn = U[4]; b.gm = U[5]; b.no = {}; b.tl = []; var o = 8 + n * 4; b.h = o; o += b.mode ? n * 2601 : b.gn * b.gm;
      for (k = 0; k < n; k++, p += 4) { b.no[U[p] + ',' + U[p + 1]] = k; b.tl.push({ n: b.p.base + U[p + 1] * b.p.nx + U[p], x: b.p.x0 + U[p] * T + T / 2, y: b.p.y0 + U[p + 1] * T + T / 2, o: o + U[p + 2] * 65536 + U[p + 3], b: b }); }
      b.tl.forEach(function (t) { M.tiles[t.n] = t; }); b.on = true; b.wait = null; M.gen = (M.gen || 0) + 1; within_(b); return b;
    };
    /* what was worked out for a whole road while a part of its ground was missing is worked out again */
    function within_(b) { M.within(b.x0, b.y0, b.x1, b.y1).forEach(function (e) { if (e.poles) e.poles = null; }); }
    M.tiles = {};
    /* and is let go again; everything that was thought out for its tiles goes with it */
    M.drop = function (b) { if (!b.on) return; b.tl.forEach(function (t) { delete M.tiles[t.n]; delete M.cache[t.n]; ['nets', 'yards', 'pcs'].forEach(function (k) { if (M[k]) delete M[k][t.n]; }); }); b.on = false; b.U = b.I = b.tl = b.no = null; if (last === b) last = null; M.gen++; };
    /* a tile, taken apart: surfaces, edge lines, houses, standing things (metres from the middle ox, oy) */
    M.tile = function (n) {
      if (M.cache[n]) return M.cache[n]; var z = M.tiles[n], U = z.b.U, I = z.b.I, p = z.o, dz = z.b.dz, t = { n: n, ox: z.x, oy: z.y, s: [], l: [], b: [], th: [] }, k, c, q, j; k = U[p++];
      while (k--) { q = { k: U[p], nv: U[p + 1], nt: U[p + 2] }; p += 3; q.v = I.subarray(p, p += q.nv * 2); q.i = U.subarray(p, p += q.nt * 3); t.s.push(q); }
      function pts(c) { var o = []; for (j = 0; j < c; j++, p += 2) o.push([I[p] / 100 + t.ox, I[p + 1] / 100 + t.oy]); return o; }
      k = U[p++]; while (k--) { q = { k: U[p] }; c = U[p + 1]; p += 2; q.p = pts(c); t.l.push(q); }
      k = U[p++]; while (k--) { c = U[p]; q = { z: U[p + 1] / 100 + dz, z2: U[p + 2] / 100 + dz, f: U[p + 3], s: U[p + 4] & 15, m: U[p + 4] >> 4 }; p += 5; q.p = pts(c); t.b.push(q); }
      k = U[p++]; while (k--) { t.th.push({ k: U[p], x: I[p + 1] / 100 + t.ox, y: I[p + 2] / 100 + t.oy, a: U[p + 3] / 10000, b: U[p + 4] }); p += 5; }
      (N.isles || []).forEach(function (q) { if (Math.abs(q[0] - t.ox) > 100 || Math.abs(q[1] - t.oy) > 100) return; var v = [0, 1].map(function (i) { return Math.round((q[i] - [t.ox, t.oy][i]) * 100); }), ix = [], l = []; for (j = 0; j <= 28; j++) { var a = -j / 28 * 2 * Math.PI, x = q[0] + q[2] * Math.cos(a), y = q[1] + q[2] * Math.sin(a); l.push([x, y]); if (j < 28) v.push(Math.round((x - t.ox) * 100), Math.round((y - t.oy) * 100)); if (j) ix.push(0, j % 28 + 1, j); } t.s.push({ k: 4, nv: 29, nt: 28, v: v, i: ix }); t.l.push({ k: 1, p: l }); });      /* islands that the ground of a town lacks (finish.js) */
      if (M.dress) M.dress(t, n); return M.cache[n] = t;
    };
    /* how far a block is from a place: to its nearest square */
    M.away = function (b, x, y) { var d; if (b.p.town) return hyp(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)); d = 1e9; b.has.forEach(function (q) { var X = b.p.x0 + q[0] * T, Y = b.p.y0 + q[1] * T; d = Math.min(d, hyp(Math.max(X - x, 0, x - X - T), Math.max(Y - y, 0, y - Y - T))); }); return d; };
    /* the blocks that are missing within R of these places [x, y, R], the nearest first */
    M.lack = function (l) { var o = []; M.blocks.forEach(function (b) { if (b.on) return; var d = 1e9; l.forEach(function (q, i) { if (q[0] < b.x0 - q[2] || q[0] > b.x1 + q[2] || q[1] < b.y0 - q[2] || q[1] > b.y1 + q[2]) return; var a = M.away(b, q[0], q[1]); if (a <= q[2]) d = Math.min(d, a + i * 200); }); if (d < 1e9) o.push([d, b]); }); return o.sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { return q[1]; }); };
    return M;
  }
  return { make: make, T: T };
});
