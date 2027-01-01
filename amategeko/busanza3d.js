/* busanza3d.js: draws the examination ground of busanza.js. The same outlines that the wheels feel are drawn here: nothing has a second
   set of measures. What the booklet does not show (lamps, boxes, hedge, houses, trees) follows photographs and is our estimate. */
(function () {
  'use strict';
  var PI = Math.PI;
  /* a flat polygon cut into triangles (ears) */
  function cut(p) {
    var id = p.map(function (q, i) { return i; }), o = [], n, A = 0, i; for (i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) id.reverse();
    function x(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    var guard = 0; i = 0; while (id.length > 3 && guard < id.length + 2) {
      n = id.length; i %= n; var a1 = p[id[(i + n - 1) % n]], b1 = p[id[i]], c1 = p[id[(i + 1) % n]], k = x(a1, b1, c1), ear = k > 1e-9;
      if (Math.abs(k) <= 1e-9) { id.splice(i, 1); guard = 0; continue; }
      if (ear) for (var j = 0; j < n && ear; j++) { var q = p[id[j]]; if (q === a1 || q === b1 || q === c1) continue; if (x(a1, b1, q) > 1e-9 && x(b1, c1, q) > 1e-9 && x(c1, a1, q) > 1e-9) ear = false; }
      if (ear) { o.push([a1, b1, c1]); id.splice(i, 1); guard = 0; i++; } else { i++; guard++; }
    }
    if (id.length === 3) o.push([p[id[0]], p[id[1]], p[id[2]]]); return o;
  }
  /* the same outline a little further out (d > 0) */
  function grow(l, d) {
    var A = 0, n = l.length, i; for (i = 0; i < n; i++) A += l[i][0] * l[(i + 1) % n][1] - l[(i + 1) % n][0] * l[i][1]; var g = A > 0 ? 1 : -1, o = [];
    for (i = 0; i < n; i++) { var a = l[(i + n - 1) % n], p = l[i], b = l[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]], lu = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1, lw = Math.sqrt(w[0] * w[0] + w[1] * w[1]) || 1, m = [u[1] / lu + w[1] / lw, -u[0] / lu - w[0] / lw], q = m[0] * m[0] + m[1] * m[1]; if (q < 0.3) q = 2; o.push([p[0] + g * d * 2 * m[0] / q, p[1] + g * d * 2 * m[1] / q]); } o.push(o[0]); return o;
  }
  function inside(l, p) { var c = false; for (var i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; }

  function boxpost(k, o, x, z, a, h) {                                  /* the small grey boxes on short posts along the islands */
    var c = Math.cos(a), s = Math.sin(a), G = k.hex('#c3c6c6'), D = k.hex('#8d9294'), P = function (f, y, r) { return [x + f * c - r * s, h + y, z + f * s + r * c]; }; o.tube([x, h, z], [x, h + 0.42, z], 0.035, D, 3, 7); o.box(x - 0.12, h, z - 0.12, x + 0.12, h + 0.03, z + 0.12, D, 3);
    var F = [[-0.13, 0.42], [0.13, 0.42], [0.13, 0.72], [-0.13, 0.78]]; [-0.17, 0.17].forEach(function (r) { o.quad(P(F[0][0], F[0][1], r), P(F[1][0], F[1][1], r), P(F[2][0], F[2][1], r), P(F[3][0], F[3][1], r), G, 1); }); for (var i = 0; i < 4; i++) { var e = F[i], g = F[(i + 1) % 4]; o.quad(P(e[0], e[1], -0.17), P(g[0], g[1], -0.17), P(g[0], g[1], 0.17), P(e[0], e[1], 0.17), i === 1 ? D : G, 1); }
  }
  var hex = function (c) { return Ground3D.kit.hex(c); }, WHITE = '#f4f5f7';
  function limit20(o, x, z, a) { var c = Math.cos(a), s = Math.sin(a), F = function (r, y, d) { return [x - s * r + c * d, 2.1 + y, z + c * r + s * d]; }, B = hex('#15171a'), i; o.tube([x, 0, z], [x, 2.45, z], 0.035, hex('#a7adb2'), 3, 8); [[0.32, 0.045, hex('#c4161c')], [0.245, 0.05, hex(WHITE)]].forEach(function (e) { for (i = 0; i < 28; i++) { var t = i / 14 * PI, u = t + PI / 14; o.tri(F(0, 0, e[1]), F(e[0] * Math.cos(t), e[0] * Math.sin(t), e[1]), F(e[0] * Math.cos(u), e[0] * Math.sin(u), e[1]), e[2], 1); } });
    function b(r1, y1, r2, y2) { r1 = -r1; r2 = -r2; o.quad(F(r1, y1, 0.056), F(r2, y1, 0.056), F(r2, y2, 0.056), F(r1, y2, 0.056), B, 1); } b(-0.16, 0.08, -0.03, 0.12); b(-0.065, 0, -0.03, 0.1); b(-0.16, -0.02, -0.03, 0.02); b(-0.16, -0.1, -0.125, 0); b(-0.16, -0.12, -0.03, -0.08); b(0.03, 0.08, 0.16, 0.12); b(0.03, -0.12, 0.16, -0.08); b(0.03, -0.1, 0.065, 0.1); b(0.125, -0.1, 0.16, 0.1); }
  function lamp(k, o, x, z, a, h) {                                     /* tall, two arms, as in the photographs */
    var G = k.hex('#b4b9bd'), al = [Math.cos(a), Math.sin(a)]; o.tube([x, h, z], [x, h + 8.8, z], 0.095, G, 3, 8, 0.055); o.box(x - 0.17, h, z - 0.17, x + 0.17, h + 0.04, z + 0.17, k.col.CONC, 8);
    [-1, 1].forEach(function (e) { var A = function (r, y, w) { return [x + al[0] * r * e - al[1] * (w || 0), h + y, z + al[1] * r * e + al[0] * (w || 0)]; }; o.tube([x, h + 8.6, z], A(1.25, 9.25), 0.035, G, 3, 5); o.quad(A(1.15, 9.22, -0.14), A(1.95, 9.53, -0.14), A(1.95, 9.53, 0.14), A(1.15, 9.22, 0.14), k.hex('#e8e8e2'), 1); o.quad(A(1.15, 9.3, -0.15), A(1.95, 9.62, -0.15), A(1.95, 9.62, 0.15), A(1.15, 9.3, 0.15), k.hex('#7d8489'), 3); [-0.15, 0.15].forEach(function (w) { o.quad(A(1.15, 9.22, w), A(1.95, 9.53, w), A(1.95, 9.62, w), A(1.15, 9.3, w), k.hex('#6d747a'), 3); }); });
  }
  /* a shelter with a blue roof where candidates wait */
  function shelter(k, o, x, z, h) {
    var blue = k.hex('#2461a8'), steel = k.hex('#aab1b7'), z1 = z - 1.5, z2 = z + 1.5; [0, 3.5, 7].forEach(function (d) { [z1, z2].forEach(function (q) { o.tube([x + d, h, q], [x + d, h + (q === z1 ? 2.45 : 2.8), q], 0.045, steel, 3, 8); }); });
    o.quad([x - 0.4, h + 2.4, z1 - 0.4], [x + 7.4, h + 2.4, z1 - 0.4], [x + 7.4, h + 2.88, z2 + 0.4], [x - 0.4, h + 2.88, z2 + 0.4], blue, 1); o.quad([x - 0.4, h + 2.34, z1 - 0.4], [x + 7.4, h + 2.34, z1 - 0.4], [x + 7.4, h + 2.82, z2 + 0.4], [x - 0.4, h + 2.82, z2 + 0.4], k.hex('#8f979d'), 3); o.quad([x - 0.4, h + 2.34, z1 - 0.4], [x + 7.4, h + 2.34, z1 - 0.4], [x + 7.4, h + 2.46, z1 - 0.4], [x - 0.4, h + 2.46, z1 - 0.4], blue, 1);
    o.box(x + 0.4, h + 0.4, z2 - 0.7, x + 6.6, h + 0.46, z2 - 0.3, k.hex('#8a5c34'), 0); [0.8, 3.5, 6.2].forEach(function (d) { o.box(x + d - 0.05, h, z2 - 0.65, x + d + 0.05, h + 0.4, z2 - 0.35, steel, 3); });
  }

  function place(c, v) {
    var k = Ground3D.kit, Mesh = k.Mesh, C = k.col, B = window.Busanza.plan(), Y = c.yard, tar = new Mesh(), green = new Mesh(), o = new Mesh(), cards = new Mesh(), marks = new Mesh(), shade = new Mesh(), crowns = new Mesh(), board = new Mesh(), man = new Mesh(), blobs = [], trees = [], seed = 7, i, j, top = 0.12, g0 = hex('#4a4640'), g1 = hex('#77803f'), pave = hex('#a0866a'), H0 = function () { return 0; }, H = window.Busanza.H; H0.flat = true;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var pad = B.pad, R = 90, f = [pad[0] - 8, pad[1] - 20, pad[2] + 8, pad[3] + 8], gx = B.gate[0][0], gw = B.gate[1];
    [[pad[0] - R, pad[1] - R, pad[2] + R, pad[1]], [pad[0] - R, pad[3], pad[2] + R, pad[3] + R], [pad[0] - R, pad[1], pad[0], pad[3]], [pad[2], pad[1], pad[2] + R, pad[3]]].forEach(function (r) { green.quad([r[0], 0.03, r[1]], [r[2], 0.03, r[1]], [r[2], 0.03, r[3]], [r[0], 0.03, r[3]], g1, 5); });
    tar.quad([pad[0], 0, pad[1]], [pad[2], 0, pad[1]], [pad[2], 0, pad[3]], [pad[0], 0, pad[3]], g0, 4);
    /* the way in from the street */
    tar.quad([gx - gw / 2, 0.045, pad[1] - R], [gx + gw / 2, 0.045, pad[1] - R], [gx + gw / 2, 0.045, pad[1]], [gx - gw / 2, 0.045, pad[1]], g0, 4);
    k.kerb(o, [[gx - gw / 2, f[1] - 4], [gx - gw / 2, pad[1]], [pad[0], pad[1]], [pad[0], pad[3]], [pad[2], pad[3]], [pad[2], pad[1]], [gx + gw / 2, pad[1]], [gx + gw / 2, f[1] - 4]], [C.BLK, C.WHK]);
    /* the islands: brick or grass, painted kerb stones, a white line along the brick ones */
    B.islands.forEach(function (q) {
      var m = q.k === 'pave' ? tar : green, col = q.k === 'pave' ? pave : g1; cut(q.p).forEach(function (t) { m.tri([t[0][0], top, t[0][1]], [t[1][0], top, t[1][1]], [t[2][0], top, t[2][1]], col, 5); });
      k.kerb(o, q.p.concat([q.p[0]]), [C.BLK, C.WHK]); if (q.k === 'pave') k.strip(tar, grow(q.p, 0.3), 0.1, 0.014, H0, C.ROADP, 7);
    });
    /* every part of every category, built in its own measures and set down in its place */
    B.stations.forEach(function (q) {
      var l = [new Mesh(), new Mesh(), new Mesh()], T = q.T, ca = Math.cos(T.a), sa = Math.sin(T.a), P = function (p) { return [T.x + p[0] * ca - p[2] * sa, p[1], T.y + p[0] * sa + p[2] * ca]; }; stage(q.c, window.Vehicle.VEH[window.Vehicle.OF[q.cat]], l[0], l[1], q.use.length ? l[2] : null, q.id === 'round');
      [tar, o, marks].forEach(function (m, n) { l[n].t.forEach(function (t) { var z = t.slice(); z[0] = P(t[0]); z[1] = P(t[1]); z[2] = P(t[2]); m.t.push(z); }); });
    });
    B.lines.forEach(function (l, n) { k.strip(tar, l, 0.12, 0.013, H0, B.yellow.indexOf(n) >= 0 ? C.YEL : C.ROADP, 7); });
    B.arrows.forEach(function (a) { k.arrow(tar, [a[0], a[1], a[2], 0.95], H0, C.ROADP); });
    B.hatch.forEach(function (r) { var s, a = r[2] - r[0], b = r[3] - r[1]; for (s = 0.5; s < a + b; s += 0.95) { var p1 = s < b ? [r[0], r[1] + s] : [r[0] + s - b, r[3]], p2 = s < a ? [r[0] + s, r[1]] : [r[2], r[1] + s - a]; k.strip(tar, [p1, p2], 0.16, 0.014, H0, C.ROADP, 7); } });
    function stage(c, v, tar, o, marks, round) {
      var s = c.slope, w = c.wall, ht = s ? s.b * s.up : 0, H = function (x) { return !s || x <= 0 ? 0 : x < s.b ? x * s.up : x < s.top ? ht : x < s.end ? ht * (1 - (x - s.top) / (s.end - s.top)) : 0; }; H.flat = !s;
      if (s) { var n = Math.ceil(s.end / 0.6), wall; for (i = 0; i < n; i++) { var x1 = s.end * i / n, x2 = s.end * (i + 1) / n, h1 = H(x1), h2 = H(x2); tar.quad([x1, h1 + 0.004, -w], [x2, h2 + 0.004, -w], [x2, h2 + 0.004, w], [x1, h1 + 0.004, w], g0, 4); wall = i >> 1 & 1 ? C.BLK : C.WHK; [-1, 1].forEach(function (e) { if (!i || i === n - 1) { var xe = i ? x2 : x1, he = (i ? h2 : h1) + 0.35; o.quad([xe, 0, w * e], [xe, 0, (w + 0.2) * e], [xe, he, (w + 0.2) * e], [xe, he, w * e], wall, 7); } o.quad([x1, 0, w * e], [x2, 0, w * e], [x2, h2 + 0.35, w * e], [x1, h1 + 0.35, w * e], wall, 7); o.quad([x1, h1 + 0.35, w * e], [x2, h2 + 0.35, w * e], [x2, h2 + 0.35, (w + 0.2) * e], [x1, h1 + 0.35, (w + 0.2) * e], wall, 7); o.quad([x1, 0, (w + 0.2) * e], [x2, 0, (w + 0.2) * e], [x2, h2 + 0.35, (w + 0.2) * e], [x1, h1 + 0.35, (w + 0.2) * e], wall, 7); }); } }
      if (!round) { (c.lines || []).forEach(function (l) { if (l.k === 'kerb') return; k.strip(tar, l.p, l.k === 'sensor' ? 0.3 : l.k === 'bar' ? 0.25 : v.moto ? 0.09 : 0.13, l.k === 'sensor' ? 0.012 : 0.015, H, l.k === 'sensor' ? C.YEL : C.ROADP, 7); });
        (c.arrows || []).forEach(function (a) { k.arrow(tar, v.moto ? [a[0], a[1], a[2], 0.55] : a, H, C.ROADP); }); }
      (c.bars || []).forEach(function (r) { k.flatRect(tar, r, 0.02, H, C.ROADP, 7); });
      /* rubber left by all who practised here before: along the way, faint */
      if (marks) { var tw = v.moto ? [0] : [-v.W / 2 + 0.16, v.W / 2 - 0.16]; (c.path || []).forEach(function (l, n) { var p = l.p; if (p.length > 700) return; tw.forEach(function (off) { for (i = 4; i < p.length; i += 4) { var a = p[i - 4], q = p[i], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.sqrt(dx * dx + dy * dy); if (L < 0.2) continue; var nx = -dy / L, ny = dx / L, hw = v.moto ? 0.05 : 0.085, oo = off + 0.05 * Math.sin(i * 0.13 + n * 2), al = 0.10 + 0.13 * Math.pow(0.5 + 0.5 * Math.sin(i * 0.061 + off + n), 2), P = function (z, r) { return [z[0] + nx * (oo + r), H(z[0]) + 0.012, z[1] + ny * (oo + r)]; }; marks.quad(P(a, -hw), P(q, -hw), P(q, hw), P(a, hw), [0, 0, 0, al], 0); } }); }); }
      /* flags at the start and the finish */
      (c.labels || []).forEach(function (l) { if (l[2] !== 'START' && l[2] !== 'FINISH') return; var col = l[2] === 'START' ? hex('#1a8a4a') : hex('#c42626'), F = function (i, y) { return [l[0] + i * 0.12, y - 0.0036 * i * i + 0.03 * Math.sin(i * 1.3), l[1] + 0.05 * Math.sin(i * 1.1)]; }; o.tube([l[0], 0, l[1]], [l[0], 2.45, l[1]], 0.024, hex('#d9dce0'), 3, 9); o.ball([l[0], 2.47, l[1]], 0.035, C.CHROME, 3, null, 8); o.box(l[0] - 0.16, 0, l[1] - 0.16, l[0] + 0.16, 0.06, l[1] + 0.16, C.CONC, 8); for (i = 0; i < 8; i++) for (j = 0; j < 4; j++) o.quad(F(i, 1.8 + j * 0.15), F(i + 1, 1.8 + j * 0.15), F(i + 1, 1.95 + j * 0.15), F(i, 1.95 + j * 0.15), l[2] === 'FINISH' && (i >> 1) + j & 1 ? C.WHITE : col, 0); });
    }
    /* the middle of the two roundabouts: a low mound with plants */
    B.rounds.forEach(function (m) { var r = 6.9, dome = function (q) { return 0.13 + 0.55 * (1 - q * q); }, n = 40; for (i = 0; i < n; i++) for (j = 0; j < 4; j++) { var t = i / n * 2 * PI, u = (i + 1) / n * 2 * PI, P = function (q, a) { return [m[0] + r * q * Math.cos(a), dome(q), m[1] + r * q * Math.sin(a)]; }; green.quad(P(j / 4, t), P((j + 1) / 4, t), P((j + 1) / 4, u), P(j / 4, u), g1, 5); } for (i = 0; i < 11; i++) { var q = i / 11 * 2 * PI + 0.3, rr = i % 3 ? r * 0.55 : r * 0.28; trees.push([m[0] + rr * Math.cos(q), dome(rr / r) - 0.05, m[1] + rr * Math.sin(q), 3, 0.5 + 0.35 * rnd(), rnd()]); } });
    B.lamps.forEach(function (q) { lamp(k, o, q[0], q[1], q[2], q[3] ? 0 : top); blobs.push([q[0], q[1], 0.25, 0.25]); });
    B.boxes.forEach(function (q) { boxpost(k, o, q[0], q[1], q[2], top); }); B.limits.forEach(function (q) { limit20(o, q[0], q[1], q[2]); });
    B.stations.forEach(function (q) { if (q.id !== 'eight') return; [[-10.4, 0], [10.4, 0], [-5, 5.9], [5, -5.9], [-5, -5.9], [5, 5.9]].forEach(function (p) { p = window.Yard.out(q.T, p); boxpost(k, o, p[0], p[1], Math.atan2(p[1] - q.T.y, p[0] - q.T.x), 0); }); });
    shelter(k, o, B.wait[0], B.wait[1], top); blobs.push([B.wait[0] + 3.6, B.wait[1] + 0.3, 3.4, 1.4]);
    /* our own board at the way in */
    var bp = B.board, bw = 2.1, P3 = function (r, y, d) { return [bp[0] + Math.sin(bp[2]) * r + Math.cos(bp[2]) * (d || 0), y, bp[1] - Math.cos(bp[2]) * r + Math.sin(bp[2]) * (d || 0)]; };
    [-1.55, 1.55].forEach(function (r) { o.tube(P3(r, 0, -0.06), P3(r, 1.1, -0.06), 0.05, hex('#5d6670'), 3, 8); }); o.quad(P3(-bw, 0.95, -0.02), P3(bw, 0.95, -0.02), P3(bw, 2.95, -0.02), P3(-bw, 2.95, -0.02), hex('#8d949b'), 3); [[-bw, 0.95, bw, 0.95], [-bw, 2.95, bw, 2.95], [-bw, 0.95, -bw, 2.95], [bw, 0.95, bw, 2.95]].forEach(function (q) { o.tube(P3(q[0], q[1], 0), P3(q[2], q[3], 0), 0.028, hex('#c9ced3'), 3, 6); });
    k.uvq(board, P3(-bw, 0.97, 0.012), P3(bw, 0.97, 0.012), P3(bw, 2.93, 0.012), P3(-bw, 2.93, 0.012), [0, 0, 1, 1]);
    /* the examiner */
    var sp = Y.spots[0]; k.officer(man, sp[0], sp[1], sp[2]); blobs.push([sp[0] + 0.15, sp[1] + 0.1, 0.34, 0.26]);
    /* a tall clipped hedge all around, open at the way in */
    function hedge(a, b2, e) {
      var dx = b2[0] - a[0], dz = b2[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(L / 4.4)), ux = dx / L, uz = dz / L, q = function (s, y, d) { return [a[0] + ux * s - uz * d, y, a[1] + uz * s + ux * d]; }, dk = [0.60, 0.66, 0.60], tp = [0.86, 0.92, 0.80], G = k.HEDGE;
      for (var i = 0; i < n; i++) { var s0 = L * i / n, s1 = L * (i + 1) / n, T = 2.05 + 0.05 * Math.sin(i * 1.9), u = i % 2 ? G : [G[2], G[1], G[0], G[3]]; k.uvq(cards, q(s0, 0, 0.6 * e), q(s1, 0, 0.6 * e), q(s1, T, 0.6 * e), q(s0, T, 0.6 * e), u, dk); k.uvq(cards, q(s0, T - 0.1, 0.62 * e), q(s1, T - 0.1, 0.62 * e), q(s1, T - 0.1, -0.6 * e), q(s0, T - 0.1, -0.6 * e), [0.5, 0.53, 1, 0.68], tp); k.uvq(cards, q(s0, 0, -0.6 * e), q(s1, 0, -0.6 * e), q(s1, T, -0.6 * e), q(s0, T, -0.6 * e), u, dk); }
    }
    hedge([f[0], f[1]], [gx - gw / 2 - 1, f[1]], 1); hedge([gx + gw / 2 + 1, f[1]], [f[2], f[1]], 1); hedge([f[2], f[1]], [f[2], f[3]], 1); hedge([f[0], f[3]], [f[2], f[3]], -1); hedge([f[0], f[1]], [f[0], f[3]], -1);
    /* gate posts and a raised barrier */
    [-1, 1].forEach(function (e) { var x = gx + e * (gw / 2 + 0.5), z = f[1]; o.box(x - 0.35, 0, z - 0.35, x + 0.35, 2.7, z + 0.35, hex('#e6e2d8'), 8); o.box(x - 0.42, 2.7, z - 0.42, x + 0.42, 2.85, z + 0.42, hex('#2f5fa3'), 1); }); for (i = 0; i < 8; i++) o.tube([gx - gw / 2 + 0.2 + i * 0.12, 1 + i * 0.95, f[1] + 1], [gx - gw / 2 + 0.2 + (i + 1) * 0.12, 1 + (i + 1) * 0.95, f[1] + 1], 0.05, i & 1 ? hex('#c42626') : C.WHITE, 1, 8); o.box(gx - gw / 2 - 0.1, 0, f[1] + 0.75, gx - gw / 2 + 0.4, 1.15, f[1] + 1.25, hex('#d9a21a'), 1);
    /* long grass on the verge, trees behind the hedge, shrubs before it */
    var taken = B.site.map(function (q) { return [q[1], q[2], 13]; }).concat([[gx, f[1], 9], [gx, f[1] - 25, 12], [bp[0], bp[1], 4]]); function free(x, z, r) { return !taken.some(function (q) { var dx = q[0] - x, dz = q[1] - z; return dx * dx + dz * dz < (q[2] + r) * (q[2] + r); }); }
    for (i = 0; i < 170; i++) { var on = i % 4, tx = on < 2 ? f[0] + (f[2] - f[0]) * rnd() : on === 2 ? f[0] + 0.3 + rnd() * (i % 3 ? 0.4 : 6) : f[2] - 0.3 - rnd() * (i % 3 ? 0.4 : 6), tz = on === 0 ? f[1] + 0.35 + rnd() * (i % 3 ? 0.4 : 6) : on === 1 ? f[3] - 0.35 - rnd() * (i % 3 ? 0.4 : 6) : f[1] + (f[3] - f[1]) * rnd(), ta = rnd() * PI, tl = 1 + rnd() * 0.7; if (Math.abs(tx - gx) < gw / 2 + 2 && tz < 0 || !free(tx, tz, 0)) continue; k.uvq(cards, [tx - tl * Math.cos(ta), 0, tz - tl * Math.sin(ta)], [tx + tl * Math.cos(ta), 0, tz + tl * Math.sin(ta)], [tx + tl * Math.cos(ta), 0.62, tz + tl * Math.sin(ta)], [tx - tl * Math.cos(ta), 0.62, tz - tl * Math.sin(ta)], k.TUFT); }
    function plant(x, z, kd, s, y) { if (!free(x, z, 2.2)) return; trees.push([x, y || 0, z, kd, s, rnd()]); taken.push([x, z, kd === 3 ? 0.6 : 1.6]); }
    var w1 = f[2] - f[0], w2 = f[3] - f[1], per = 2 * (w1 + w2), step = per / 80; function along(s, d) { s = (s + per) % per; return s < w1 ? [f[0] + s, f[1] - d] : s < w1 + w2 ? [f[2] + d, f[1] + s - w1] : s < 2 * w1 + w2 ? [f[2] - (s - w1 - w2), f[3] + d] : [f[0] - d, f[3] - (s - 2 * w1 - w2)]; }
    for (i = 0; i * step < per; i++) { var e1 = along(i * step + rnd() * step * 0.7, 2.5 + rnd() * 7), kd = rnd(); plant(e1[0], e1[1], kd < 0.4 ? 0 : 2, 0.75 + rnd() * 0.5); if (i % 2) { e1 = along(i * step + rnd() * step, 11 + rnd() * 26); plant(e1[0], e1[1], i % 3 ? 2 : 0, 0.9 + rnd() * 0.5); } }
    for (i = 0; i * 9 < per; i++) { e1 = along(i * 9 + rnd() * 3, -2.6 - rnd() * 1.6); plant(e1[0], e1[1], i % 5 === 4 ? 3 : 1, i % 5 === 4 ? 0.5 + rnd() * 0.3 : 0.6 + rnd() * 0.35); }
    B.shrubs.forEach(function (q) { trees.push([q[0], top, q[1], q[2] || 1, 0.4 + rnd() * 0.25, rnd()]); });
    trees.forEach(function (t) {
      if (t[3] === 3) { blobs.push([t[0] + 0.3, t[2] - 0.2, 0.9 * t[4], 0.7 * t[4]]); return; } var n = t[3] % 2, r = k.KIND[t[3]][4] * t[4] * 0.5, cy = r * 1.1, S = k.SUN, sx = t[0] - S[0] / S[1] * cy, sz = t[2] - S[2] / S[1] * cy, y = 0.05 + t[1], U = k.CROWN[n];
      k.uvq(shade, [sx - r * 1.1, y, sz - r], [sx + r * 1.1, y, sz - r], [sx + r * 1.1, y, sz + r], [sx - r * 1.1, y, sz + r], U, [0, 0, 0]); k.uvq(crowns, [t[0] - r, cy, t[2] - r], [t[0] + r, cy, t[2] - r], [t[0] + r, cy, t[2] + r], [t[0] - r, cy, t[2] + r], U);
    });
    return { tar: tar, green: green, props: o, cards: cards, marks: marks, shade: shade, crowns: crowns, board: board, trees: k.treeCards(trees), man: man, H: H, blobs: blobs, off: [sp[0], sp[1], sp[2], 0], spots: Y.spots, site: B.site, pad: pad };
  }
  window.Busanza3D = { place: place, cut: cut, grow: grow, inside: inside };
})();
