/* terminal.js: the bus stations of the drive: Nyabugogo and Remera. Their ground, platforms, shelters, ticket hall, signs, and the life in them: buses that come, load and leave, people who wait, walk and sit.
   REAL (open map): where each station lies, its streets, the outline of the long hall of Nyabugogo and of the houses around it. APPROXIMATE, in the manner of photographs of the place: the hall with its veranda
   and green gables, rows of platforms. INVENTED for training: the number of bays, which bay serves where, the companies, the times.
     Terminal.LIST                    the stations. Local metres: u along the platforms, n across them (Nyabugogo: away from the hall; Remera: away from the lane)
     Terminal.on(S, u, n)             local metres to metres of the whole map · Terminal.of(x, y) the station at a place
     Terminal.lift(x, y)              how much higher than the bare ground wheels stand there · Terminal.foot(x, y) the same for feet
     Terminal.bay(id)                 a bay {S, id, x, y, h (rear axle), dx, dy (its door)} · Terminal.spots(b, n, rnd) places to wait beside it · Terminal.leave(S, p, rnd) the way out on foot
     Terminal.draw(A, o, t, W)        the shapes of tile t, called by yards.js · Terminal.sheet() the words on its boards
     Terminal.life(S, W, o)           the buses and people of a station; .step(dt, me), .list (for the picture), .rings (what can be hit) */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Terminal = T; })(function () {
  'use strict';
  var PI = Math.PI, TR = typeof module === 'object' ? require('./transit.js') : window.Transit, LT = typeof module === 'object' ? require('./lots.js') : window.Lots, UP = 0.112, LIFT = 0.085, CURB = 0.16, FOOT = UP + CURB;
  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ---------- where everything is ---------- */
  /* isles: [u0, n0, u1, n1, k] raised ground for people; k 1 a shelter stands on it. rows: kerb: the n of the kerb a bus stands beside, us: u of the rear axle in each bay, pass: n of the way past the bays */
  var NYA = { id: 'nyabugogo', o: [-6124, -1503], a: Math.atan2(-0.4120, 0.9112), k: -1, r: 105,
    poly: [[-62.5, 12], [-37, 12], [-36.6, 0], [24.6, 0], [24.6, 75.5], [-61.3, 75.6], [-62.7, 72.2], [-65.1, 69.7], [-67.9, 68.4], [-68.6, 66.9], [-62.5, 63.4]], bare: [[-36, -24, 36, 0]],
    isles: [[-36.4, 0, 16, 7, 0], [-36, 16.5, 11, 21, 1], [-36, 30.5, 11, 35, 1], [-36, 44.5, 11, 49, 1]],
    rows: [{ id: 'A', kerb: 7, us: [-31, -14, 3] }, { id: 'B', kerb: 21, us: [-31, -14, 3] }, { id: 'C', kerb: 35, us: [-31, -14, 3] }, { id: 'D', kerb: 49, us: [-31, -14, 3] }], pass: 5.7,
    to: { A1: 'kabuga', A2: 'remera', A3: 'remera', B1: 'kimironko', B2: 'nyanza', B3: 'remera', C1: 'musanze', C2: 'muhanga', C3: 'rwamagana', D1: 'kayonza', D2: 'nyamata', D3: 'in' },
    gone: [[-6155.7, -1551.4], [-6146.3, -1540.6], [-6142.8, -1571.7], [-6140.1, -1564.2], [-6120.6, -1496.5]],
    hall: [-33, -15, 34, 0], gap: [0, 4.6], cross: [8, 10.6], rest: [[-48, 61.3], [-38.5, 61.3], [-29, 61.3], [-19.5, 61.3], [-10, 61.3], [-0.5, 61.3]],
    fence: [[[-62.3, 63.4], [-62.3, 13]], [[24.4, 1], [24.4, 75.3], [-54, 75.3]]],
    /* the small road beside the station (9607 of the map), away from the gate: where the buses of the station turn round, out of sight */
    road: [[-6160.5, -1616.4], [-6187.3, -1609.0], [-6192.3, -1607.2], [-6216.2, -1594.2], [-6219.6, -1590.8], [-6221.8, -1585.7], [-6221.9, -1579.7], [-6212.6, -1548.6]], gate: [-6213.3, -1539.5],
    /* a learner comes from the other end of that road */
    into: [[-97, 71.4], [-78, 70.4], [-59.6, 67.6, 9], [-58.8, 50], [-58.2, 13.2, 9]], lane: {} };
  var REM = { id: 'remera', o: [2120, 404], a: Math.atan2(41, 16), k: 1, r: 70,
    poly: [[-9, 2.3], [39.5, 2.3], [39.5, 26], [-5, 26]], bare: [], isles: [[1, 5.75, 38, 11.5, 1]], rows: [{ id: 'R', kerb: 5.75, us: [13, 30] }], pass: -4.2, side: -1,
    to: { R1: 'nyabugogo', R2: 'nyabugogo' }, gone: [[2124.5, 440.4]], rest: [[4, 21.5], [14, 21.5], [24, 21.5]], fence: [], cross: null, gate: [2120, 404],
    /* from the street through the mouth of the lane, between its kerbs: the middle of a bus that turns in without climbing one */
    into: [[14.5, -28.6], [9.1, -27.9], [4.4, -27.4], [-0.5, -26.6], [-5.8, -23.8], [-10.4, -18.8], [-11.2, -15.2], [-10.5, -13.2], [-9.1, -10.5], [-7.7, -7.9], [-4.9, -4.4], [-2.1, -1.3]],
    lane: { R1: [[-0.5, -0.4], [3.4, 1.9], [6.4, 3.4], [10.1, 3.9]], R2: [[-1.1, -2.3], [0, -0.2], [4.6, 1], [9.5, 1], [14.1, 3]] } };
  var LIST = [NYA, REM], BAYS = {};
  LIST.forEach(function (S) {
    S.c = Math.cos(S.a); S.s = Math.sin(S.a); S.p = S.poly.map(function (q) { return on(S, q[0], q[1]); }); var b = S.b = [1e9, 1e9, -1e9, -1e9]; S.p.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    S.x = (b[0] + b[2]) / 2; S.y = (b[1] + b[3]) / 2; S.ground = { p: S.p.slice(), b: b, all: 1 }; var A = 0; S.p.forEach(function (p, i) { var e = S.p[(i + 1) % S.p.length]; A += p[0] * e[1] - e[0] * p[1]; }); if (A < 0) S.ground.p.reverse();
    S.bays = []; S.rows.forEach(function (r) { var k = S.side || 1; r.us.forEach(function (u, i) { var n = r.kerb + k * 1.40, p = on(S, u, n), d = on(S, u + 3, r.kerb); var q = { S: S, id: r.id + (i + 1), row: r, u: u, n: n, x: p[0], y: p[1], h: S.a, dx: d[0], dy: d[1], to: S.to[r.id + (i + 1)] }; S.bays.push(q); BAYS[q.id] = q; }); });
  });
  function on(S, u, n) { var c = S.c == null ? Math.cos(S.a) : S.c, s = S.s == null ? Math.sin(S.a) : S.s, v = S.k * n; return [S.o[0] + u * c - v * s, S.o[1] + u * s + v * c]; }
  function local(S, x, y) { var a = x - S.o[0], b = y - S.o[1]; return [a * S.c + b * S.s, S.k * (b * S.c - a * S.s)]; }
  function within(p, x, y) { return LT.within(p, x, y); }
  function edge(S, x, y) { var b = 1e9, p = S.p; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { var dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1], t = clamp(((x - p[j][0]) * dx + (y - p[j][1]) * dy) / (dx * dx + dy * dy), 0, 1); b = Math.min(b, hyp(x - p[j][0] - dx * t, y - p[j][1] - dy * t)); } return b; }
  function of(x, y, m) { m = m || 0; for (var i = 0; i < LIST.length; i++) { var S = LIST[i], b = S.b; if (x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m && (within(S.p, x, y) || m && edge(S, x, y) < m)) return S; } return null; }
  function isle(S, q, m) { for (var i = 0; i < S.isles.length; i++) { var e = S.isles[i]; if (q[0] > e[0] - m && q[0] < e[2] + m && q[1] > e[1] - m && q[1] < e[3] + m) return e; } return null; }
  function lift(x, y) { var S = of(x, y, 1.5); return !S ? 0 : within(S.p, x, y) ? LIFT : LIFT * (1 - edge(S, x, y) / 1.5); }
  function foot(x, y) { var S = of(x, y, 0.3); if (!S) return 0.13; return isle(S, local(S, x, y), 0.02) ? FOOT + 0.01 : UP + 0.012; }
  /* no grass, tree, pole or wall there; m metres around it too. The hall with its back side belongs to the station */
  function bare(x, y, m) { if (of(x, y, m) || stopNear(x, y, m || 0)) return true; return LIST.some(function (S) { if (Math.abs(x - S.x) > S.r || Math.abs(y - S.y) > S.r) return false; var q = local(S, x, y); return S.bare.some(function (e) { return q[0] > e[0] && q[0] < e[2] && q[1] > e[1] && q[1] < e[3]; }); }); }
  function gone(x, y) { return LIST.some(function (S) { return S.gone.some(function (g) { return hyp(g[0] - x, g[1] - y) < 2; }); }); }
  /* lines of the map (kerbs, walls) that run over the ground of a station are cut there */
  function lines(l) {
    for (var i = l.length - 1; i >= 0; i--) { var q = l[i], any = q.p.some(function (p) { return LIST.some(function (S) { return Math.abs(p[0] - S.x) < S.r + 30 && Math.abs(p[1] - S.y) < S.r + 30; }); }); if (!any) continue; var o = [], c = null, hit = 0;
      for (var j = 0; j < q.p.length; j++) { var a = q.p[j], b = q.p[j + 1]; if (of(a[0], a[1], 0.25)) { hit = 1; c = null; } else { if (!c) o.push(c = []); c.push(a); } if (!b) break; var n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.5), was = c; for (var k = 1; k < n; k++) { var x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (of(x, y, 0.25)) { if (c) { c.push([x, y]); c = null; } hit = 1; } else if (!c) o.push(c = [[x, y]]); } }
      if (hit) { var R = o.filter(function (e) { return e.length > 1; }).map(function (e) { var z = {}; for (var k in q) z[k] = q[k]; z.p = e; return z; }); l.splice.apply(l, [i, 1].concat(R)); } }
    return l;
  }

  /* ---------- furniture: one list for the picture, for what can be hit, and for who sits where ---------- */
  function furnish(S) {
    if (S.things) return S.things; var F = S.things = { post: [], bench: [], seat: [], sign: [], lamp: [] };
    S.isles.forEach(function (e, i) { var m = (e[1] + e[3]) / 2, L = e[2] - e[0];
      if (e[4]) { var k = Math.round(L / 5.6); for (var j = 0; j <= k; j++) F.post.push([e[0] + 1 + (L - 2) * j / k, m, i]); for (j = 0; j < k; j++) if (j % 3 !== 2) F.bench.push([e[0] + 1 + (L - 2) * (j + 0.5) / k, m, i]); }
      else { for (j = 0; j < 9; j++) F.post.push([e[0] + 1.2 + j * 6.1, e[1] + 4.9, i]); for (j = 0; j < 8; j++) if (j !== 5 && j !== 6) F.bench.push([e[0] + 4.3 + j * 6.1, e[1] + 1.9, i]); } });
    F.bench.forEach(function (b) { var e = S.isles[b[2]]; [-0.62, 0, 0.62].forEach(function (d) { var k = e[4] ? (d === 0 ? -1 : 1) : 1; F.seat.push([b[0] + d, b[1] + k * 0.06, k]); }); });
    S.bays.forEach(function (b) { var k = S.side || 1; F.sign.push([b.u + 5.1, b.row.kerb - k * 0.45, b]); }); return F;
  }
  /* where people wait for the bus of bay b: on benches near it and standing, never in the way of the queue. The nearest first, so that they stand in line first */
  function spots(b, n, rnd) {
    var S = b.S, F = furnish(S), k = S.side || 1, l = [], e = S.isles.filter(function (e) { return Math.abs((k > 0 ? e[3] : e[1]) - b.row.kerb) < 0.1; })[0], far = k > 0 ? -1 : 1, d = e[3] - e[1];
    function add(u, m, h, sit) { var p = on(S, u, m); l.push({ x: p[0], y: p[1], h: h, sit: sit || 0, lift: FOOT + 0.01, d: Math.abs(u - b.u - 3) + (sit ? 1.5 : 0) + rnd() * 2 }); }
    F.seat.forEach(function (q) { if (q[1] < e[1] || q[1] > e[3] || Math.abs(q[0] - b.u) > 11 || rnd() < 0.3) return; add(q[0], q[1] + q[2] * 0.36, S.a + S.k * q[2] * PI / 2, 0.45); });
    for (var t = 0; t < 900 && l.length < n * 1.25 + 3; t++) { var u = clamp(b.u - 7.5 + rnd() * 15, e[0] + 0.5, e[2] - 0.5), m = b.row.kerb + far * (1.55 + rnd() * (d - 2.1)), p = on(S, u, m); if (F.post.some(function (q) { return hyp(q[0] - u, q[1] - m) < 0.45; }) || F.bench.some(function (q) { return Math.abs(q[0] - u) < 1.15 && Math.abs(q[1] - m) < 0.75; }) || l.some(function (q) { return hyp(q.x - p[0], q.y - p[1]) < 0.66; })) continue; add(u, m, S.a + S.k * k * PI / 2 + (rnd() - 0.5) * 1.8); }
    return l.sort(function (a, c) { return a.d - c.d; }).slice(0, n);
  }
  /* on foot from a place beside a bus to the way out: along the platform, over the crossing, through the passage of the hall, and on to the motorcycles behind it */
  function leave(S, p, rnd) {
    var q = local(S, p.x, p.y), e = isle(S, q, 1.2), w = [], j = function () { return rnd() - 0.5; }, P = function (u, n) { w.push(on(S, u, n)); }; if (S.id !== 'nyabugogo') { var far = e ? e[3] - 1.2 : q[1] + 2; P(q[0] + j(), far + j() * 0.8); P(39 + rnd() * 2, far + j()); P(44 + rnd() * 5, far - 3 + j() * 4); return w; }
    var m = e ? e[3] - (e === S.isles[0] ? 2.1 : 1.15) : q[1], x = (S.cross[0] + S.cross[1]) / 2 + j() * 1.6; if (e !== S.isles[0]) { P(q[0] + j() * 0.6, m + j() * 0.5); P(x, m + j() * 0.5); P(x, 5.9); } else P(q[0] + j(), 3.6 + j()); var g = (S.gap[0] + S.gap[1]) / 2 + j() * 2.6; P(g, 3.4 + j()); P(g, -16); P(-27 + rnd() * 34, -16.6 - rnd() * 2); return w;
  }

  /* ---------- words: one sheet, 4 by 8 places of 512 by 128 ---------- */
  var DEST = { kabuga: 'KABUGA', remera: 'REMERA', kimironko: 'KIMIRONKO', nyanza: 'NYANZA', musanze: 'MUSANZE', muhanga: 'MUHANGA', rwamagana: 'RWAMAGANA', kayonza: 'KAYONZA', nyamata: 'NYAMATA', nyabugogo: 'NYABUGOGO', 'in': 'ABAHAGEZE · ARRIVALS' }, DK = Object.keys(DEST);
  var GREEN = '#0f5b3a', WORDS = [['GARE YA NYABUGOGO', 'Nyabugogo Bus Station · Gare routière', GREEN], ['GARE YA REMERA', 'Remera Bus Station · Gare routière', GREEN], ['@0'], ['@1'], ['ITIKE', 'Tickets · Billets', '#123f6d'], ['IMIZIGO', 'Luggage · Bagages', '#6b3b12'], ['AHO BATEGEREREZA', 'Waiting room · Salle d’attente', '#245b4a'], ['UBWIHERERO', 'Toilets · Toilettes', '#1c5fa0'], ['AMAKURU', 'Information', '#1c5fa0'], ['ICYAYI N’IMIGATI', 'Tea and bread · Thé et pain', '#8a3a1c'], ['INJIRA', 'Entrance · Entrée', GREEN], ['SOHOKA', 'Exit · Sortie', '#9a2418'], ['MOTO · TAGISI', 'Motorcycles · Taxis', '#2b2f33']];
  function cell(i) { return [i % 4 * 512, (i >> 2) * 128]; }
  /* the bus stops of the routes (data/transit.json), beside the lane in which the bus comes: x, y 0.9 m behind the kerb, h the way the bus goes. The places come from the open map, the shelters are ours */
  var STOPS = [['gas', 'Kigali Gas', -3434.49, -1539.14, 0.799], ['heights', 'Kigali Heights', -834.61, -256.05, -1.516], ['simba', 'MINIJUST / Simba', -305.77, -120.29, -0.203], ['gishushu', 'Gishushu', 266.99, -102.41, 0.742], ['beausejour', 'Beauséjour', 546.99, 367.72, 0.938], ['godiar', 'Goodyear', 958.82, 913.21, 2.465], ['sonatubes', 'Sonatubes', 176.41, 1485.99, 2.313], ['rwandex', 'Rwandex', -1375.73, 1570.23, 2.708], ['peage', 'Péage', -3711.95, -991.99, -2.774]]
    .map(function (q) { return { id: q[0], t: q[1], x: q[2], y: q[3], h: q[4], c: Math.cos(q[4]), s: Math.sin(q[4]) }; });
  function sat(q, u, n) { return [q.x + u * q.c - n * q.s, q.y + u * q.s + n * q.c]; }
  /* m metres around the shelter and the sign of a stop */
  function stopNear(x, y, m) { return STOPS.some(function (q) { var a = x - q.x, b = y - q.y, u = a * q.c + b * q.s, n = b * q.c - a * q.s; return u > -6 - m && u < 2.4 + m && n > -0.9 - m && n < 2 + m; }); }
  var C_DEST = WORDS.length, C_NUM = C_DEST + DK.length, C_STOP = C_NUM + 4;                     /* then the numbers of the bays, four in a place, and the arrow */
  function uvOf(i, a, b) { var c = cell(i); return [(c[0] + 3 + 506 * (a || 0)) / 2048, (c[1] + 125) / 1024, (c[0] + 3 + 506 * (b == null ? 1 : b)) / 2048, (c[1] + 3) / 1024]; }
  function numUV(i) { return uvOf(C_NUM + (i >> 2), (i % 4) / 4, (i % 4 + 1) / 4); }
  var NUMS = Object.keys(BAYS).concat(['^']);
  function sheet() {
    var c = document.createElement('canvas'), g, F = 'px Inter, Arial, sans-serif'; c.width = 2048; c.height = 1024; g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    function fit(t, w, z, x, y, b) { do { g.font = b + ' ' + z + F; z--; } while (g.measureText(t).width > w && z > 12); g.fillText(t, x, y); }
    WORDS.forEach(function (w, i) { var q = cell(i), x = q[0], y = q[1], co = w[0][0] === '@' ? ((TR && TR.data() || {}).companies || [])[+w[0][1]] : null; g.fillStyle = co ? co.band : w[2] || GREEN; g.fillRect(x, y, 512, 128); if (co) { g.fillStyle = co.trim; g.fillRect(x, y + 108, 512, 20); g.fillRect(x, y, 14, 128); } g.fillStyle = '#fff'; if (co) { fit(co.name, 470, 60, x + 262, y + 44, '800'); fit('Itike · Tickets · Billets', 470, 26, x + 262, y + 88, '600'); } else { fit(w[0], 480, 58, x + 256, y + 50, '800'); fit(w[1] || '', 480, 27, x + 256, y + 99, '600'); } });
    DK.forEach(function (k, i) { var q = cell(C_DEST + i); g.fillStyle = '#f4f4ef'; g.fillRect(q[0], q[1], 512, 128); g.fillStyle = '#14294a'; fit(DEST[k], 470, 78, q[0] + 256, q[1] + 66, '800'); });
    NUMS.forEach(function (k, i) { var q = cell(C_NUM + (i >> 2)), x = q[0] + 3 + i % 4 * 126.5 + 63, y = q[1] + 66; g.fillStyle = '#f0ede2'; if (k === '^') { g.beginPath(); [[0, -56], [34, -14], [12, -14], [12, 54], [-12, 54], [-12, -14], [-34, -14]].forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](x + p[0], y + p[1]); }); g.fill(); } else fit(k, 112, 92, x, y, '800'); });
    /* the stops: four in a place; the sign with the bus stands in the last place of the numbers */
    STOPS.forEach(function (k, i) { var q = cell(C_STOP + (i >> 2)), x = q[0] + i % 2 * 256, y = q[1] + (i >> 1) % 2 * 64; g.fillStyle = '#f4f4ef'; g.fillRect(x, y, 256, 64); g.fillStyle = '#14294a'; fit(k.t, 232, 44, x + 128, y + 34, '800'); });
    (function () { var q = cell(C_NUM + (NUMS.length >> 2)), x = q[0] + 3 + NUMS.length % 4 * 126.5, y = q[1]; g.fillStyle = '#1550a8'; g.fillRect(x, y, 127, 128); g.fillStyle = '#fff'; g.beginPath(); g.rect(x + 18, y + 26, 90, 62); g.rect(x + 28, y + 86, 20, 13); g.rect(x + 78, y + 86, 20, 13); g.fill(); g.fillStyle = '#1550a8'; g.fillRect(x + 27, y + 35, 72, 26); g.fillRect(x + 27, y + 70, 13, 9); g.fillRect(x + 86, y + 70, 13, 9); })(); return c;
  }

  /* ---------- the shapes ---------- */
  var YEL = [0.86, 0.68, 0.10], WHT = [0.84, 0.84, 0.80], STEEL = [0.35, 0.39, 0.40], GRN = hex('#14603f'), PLAS = hex('#e9dfc4'), BASE = hex('#8a5f43'), CONC = [0.60, 0.58, 0.54], EDGE = [0.70, 0.69, 0.65], SLAB = [0.56, 0.47, 0.41], ASPH = [0.5, 0.5, 0.5], TIN = hex('#5c7f6b'), TIN2 = hex('#a9aca6'), DARK = hex('#23282b'), WOOD = hex('#7a5233'), ONE = [1, 1, 1], GLASS = hex('#2e3b44');
  function stops(A, o, t, W) {
    STOPS.forEach(function (S, i) {
      if (W.at(S.x, S.y) !== t.n) return; var G = o.gare || o.props, Y = W.H(S.x, S.y) + 0.13, N = [-S.s, 0, S.c], U = [S.c, 0, S.s], V = function (u, n, y) { var p = sat(S, u, n); return [p[0], y, p[1]]; }, g = function (u, n) { var p = sat(S, u, n); return W.H(p[0], p[1]) + 0.13; }, neg = function (a) { return [-a[0], -a[1], -a[2]]; };
      var box = function (u0, n0, u1, n1, y0, y1, m, col) { [[u0, n0, u1, n0, neg(N)], [u1, n0, u1, n1, U], [u1, n1, u0, n1, N], [u0, n1, u0, n0, neg(U)]].forEach(function (q) { A.face(o.props, V(q[0], q[1], y0), V(q[2], q[3], y0), V(q[2], q[3], y1), V(q[0], q[1], y1), q[4], m, col, [q[0] + q[1], 0, q[2] + q[3], y1 - y0]); }); [[y1, 1], [y0, -1]].forEach(function (z) { A.face(o.props, V(u0, n0, z[0]), V(u1, n0, z[0]), V(u1, n1, z[0]), V(u0, n1, z[0]), [0, z[1], 0], m, col, [u0, n0, u1, n1]); }); };
      var R = Math.max(g(-5.4, 1.6), g(-0.8, 1.6)); [-5.3, -3.1, -0.9].forEach(function (u) { var p = sat(S, u, 1.66); A.post(o.props, p[0], p[1], S.c, S.s, 0.045, 0.045, g(u, 1.66) - 0.1, R + 2.62, 3, GRN); }); box(-5.7, 0.15, -0.5, 1.8, R + 2.6, R + 2.68, 23, TIN); box(-5.7, 0.12, -0.5, 0.17, R + 2.52, R + 2.7, 0, GRN);      /* a roof over the people who wait, the posts behind them */
      [-4.7, -3.5].forEach(function (u) { box(u - 0.03, 1.2, u + 0.03, 1.5, g(u, 1.3), g(u, 1.3) + 0.42, 3, DARK); }); var b = Math.max(g(-5, 1.3), g(-3.2, 1.3)) + 0.42; box(-5, 1.14, -3.2, 1.56, b, b + 0.05, 1, GRN);
      var q = sat(S, 1.7, 0.1), y = g(1.7, 0.1); A.post(o.props, q[0], q[1], S.c, S.s, 0.035, 0.035, y - 0.1, y + 3.0, 3, STEEL); var c = cell(C_STOP + (i >> 2)), x0 = c[0] + i % 2 * 256, y0 = c[1] + (i >> 1) % 2 * 64, k = [(x0 + 3) / 2048, (y0 + 61) / 1024, (x0 + 253) / 2048, (y0 + 3) / 1024], e = numUV(NUMS.length);      /* the sign and the name, seen from both sides */
      [-1, 1].forEach(function (d) { var x = 1.7 + d * 0.045, f = function (n0, n1, y0, y1, uv) { var a = d < 0 ? [n0, n1] : [n1, n0]; A.face(G, V(x, a[0], y + y0), V(x, a[1], y + y0), V(x, a[1], y + y1), V(x, a[0], y + y1), d < 0 ? neg(U) : U, 0, ONE, uv); }; f(-0.3, 0.3, 2.42, 3.02, e); f(-0.5, 0.5, 2.14, 2.39, k); });
    });
  }
  function draw(A, o, t, W) {
    var W3 = typeof window === 'object' && window.World3D; if (!W3) return; stops(A, o, t, W);
    LIST.forEach(function (S) {
      if (Math.abs(S.x - t.ox) > 100 + S.r || Math.abs(S.y - t.oy) > 100 + S.r) return; var rich = !!o.yard, H = W.H, ax = Math.round(t.ox / 1e4) * 1e4, az = Math.round(t.oy / 1e4) * 1e4, F = LT.surface(t, S.ground, W3.ears, W3.fit, W, rich ? 4 : 8), G = o.gare || o.props;
      F.i.forEach(function (i) { var p = F.P[i], g = W.grade(p[0], p[1]), k = Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]); o.tar.v(p[0], H(p[0], p[1]) + UP, p[1], [-g[0] / k, 1 / k, -g[1] / k], 6, p[0] - ax, p[1] - az, ASPH); });
      function mine(u, n) { var p = on(S, u, n); return W.at(p[0], p[1]) === t.n; }
      function P(u, n, y) { var p = on(S, u, n); return [p[0], H(p[0], p[1]) + y, p[1]]; }
      function V(u, n, y) { var p = on(S, u, n); return [p[0], y, p[1]]; }
      function nn(a, b) { return [a * S.c - S.k * b * S.s, 0, a * S.s + S.k * b * S.c]; }
      function flat(b, u0, n0, u1, n1, y, m, col, uv) { A.face(b, P(u0, n0, y), P(u1, n0, y), P(u1, n1, y), P(u0, n1, y), [0, 1, 0], m, col, uv || [u0, n0, u1, n1]); }
      /* a block with level top: u0 n0 u1 n1, y0 to y1 (heights of the map) */
      function box(u0, n0, u1, n1, y0, y1, m, col, top, b) { b = b || o.props; [[u0, n0, u1, n0, 0, -1], [u1, n0, u1, n1, 1, 0], [u1, n1, u0, n1, 0, 1], [u0, n1, u0, n0, -1, 0]].forEach(function (q) { A.face(b, V(q[0], q[1], y0), V(q[2], q[3], y0), V(q[2], q[3], y1), V(q[0], q[1], y1), nn(q[4], q[5]), m, col, [q[0] + q[1], 0, q[2] + q[3], y1 - y0]); }); A.face(b, V(u0, n0, y1), V(u1, n0, y1), V(u1, n1, y1), V(u0, n1, y1), [0, 1, 0], top || m, col, [u0, n0, u1, n1]); }
      function board(i, u0, u1, n, y0, y1, f, uv) { var d = f > 0 ? 1 : -1, a = S.k * d > 0 ? [u0, u1] : [u1, u0]; uv = uv || uvOf(i); A.face(G, V(a[0], n, y0), V(a[1], n, y0), V(a[1], n, y1), V(a[0], n, y1), nn(0, d), 0, ONE, uv); }
      function sideBoard(i, u, n0, n1, y0, y1, d) { var a = S.k * d > 0 ? [n1, n0] : [n0, n1]; A.face(G, V(u, a[0], y0), V(u, a[1], y0), V(u, a[1], y1), V(u, a[0], y1), nn(d, 0), 0, ONE, uvOf(i)); }
      function tin(u0, n0, y0, u1, n1, y1, col) { var k = hyp(n1 - n0, y1 - y0) || 1, N = nn(0, -(y1 - y0) / k * (n1 > n0 ? 1 : -1)); N[1] = Math.abs(n1 - n0) / k; A.face(o.props, V(u0, n0, y0), V(u1, n0, y0), V(u1, n1, y1), V(u0, n1, y1), N, 23, col, [u0, 0, u1, k]); }
      var TH = furnish(S), i, j;
      /* platforms: paving, kerb stones, a yellow line before the edge */
      S.isles.forEach(function (e) { var n = Math.ceil((e[2] - e[0]) / 4), d = (e[2] - e[0]) / n; for (i = 0; i < n; i++) { var a = e[0] + d * i, b = a + d; if (!mine((a + b) / 2, (e[1] + e[3]) / 2)) continue; flat(o.props, a, e[1] + 0.18, b, e[3] - 0.18, UP + CURB, 24, SLAB);
        [[e[1], 1], [e[3], -1]].forEach(function (k) { if (k[0] === 0) return; flat(o.props, a, k[0], b, k[0] + k[1] * 0.18, UP + CURB + 0.004, 8, EDGE); A.face(o.props, P(a, k[0], UP - 0.05), P(b, k[0], UP - 0.05), P(b, k[0], UP + CURB + 0.004), P(a, k[0], UP + CURB + 0.004), nn(0, -k[1]), 8, EDGE, [a, 0, b, 0.2]); flat(o.props, a, k[0] + k[1] * 0.46, b, k[0] + k[1] * 0.60, UP + CURB + 0.008, 0, YEL); });
        [[a, -1, i === 0], [b, 1, i === n - 1]].forEach(function (k) { if (k[2]) A.face(o.props, P(k[0], e[1], UP - 0.05), P(k[0], e[3], UP - 0.05), P(k[0], e[3], UP + CURB), P(k[0], e[1], UP + CURB), nn(k[1], 0), 8, EDGE, [0, 0, e[3] - e[1], 0.2]); }); } });
      /* the bays: their lines, their number on the ground, a post with the number, where the bus goes and whose it is */
      var sd = S.side || 1; S.bays.forEach(function (b, bi) { if (!mine(b.u, b.n)) return; var kb = b.row.kerb, L = function (u0, n0, u1, n1) { flat(o.props, u0, n0, u1, n1, UP + 0.016, 0, WHT); }, n1 = kb + sd * 3.0, c = b.u; L(c - 2.6, n1 - 0.06, c + 6.2, n1 + 0.06); L(c - 2.72, kb + sd * 0.1, c - 2.6, n1); L(c + 6.2, kb + sd * 0.1, c + 6.32, n1);
        var q = numUV(NUMS.indexOf(b.id)), f = kb + sd * 1.5, g = [[c + 7.2, f - sd * 0.8], [c + 7.2, f + sd * 0.8], [c + 9.4, f + sd * 0.8], [c + 9.4, f - sd * 0.8]]; if (c + 9.4 < S.isles[0][2] + 4) A.face(G, P(g[1][0], S.k * sd > 0 ? g[0][1] : g[1][1], UP + 0.02), P(g[1][0], S.k * sd > 0 ? g[1][1] : g[0][1], UP + 0.02), P(g[2][0], S.k * sd > 0 ? g[1][1] : g[0][1], UP + 0.02), P(g[2][0], S.k * sd > 0 ? g[0][1] : g[1][1], UP + 0.02), [0, 1, 0], 0, ONE, q); });
      TH.sign.forEach(function (q) { if (!mine(q[0], q[1])) return; var b = q[2], y = P(q[0], q[1], FOOT)[1], p = on(S, q[0], q[1]), k = DK.indexOf(b.to); A.post(o.props, p[0], p[1], S.c, S.s, 0.035, 0.035, y, y + 3.15, 3, STEEL); var a = on(S, q[0], q[1]); A.post(o.props, a[0], a[1], S.c, S.s, 0.03, 0.86, y + 2.1, y + 3.1, 1, DARK); [-1, 1].forEach(function (d) { var u = q[0] + d * 0.034, N = S.k * d > 0 ? [q[1] + 0.82, q[1] - 0.82] : [q[1] - 0.82, q[1] + 0.82], put = function (a, b, y0, y1, uv) { A.face(G, V(u, N[0] + (N[1] - N[0]) * a, y + y0), V(u, N[0] + (N[1] - N[0]) * b, y + y0), V(u, N[0] + (N[1] - N[0]) * b, y + y1), V(u, N[0] + (N[1] - N[0]) * a, y + y1), nn(d, 0), 0, ONE, uv); }; put(0.27, 1, 2.72, 3.06, uvOf(C_DEST + k)); put(0, 0.25, 2.66, 3.08, numUV(NUMS.indexOf(b.id))); if (b.to !== 'in') put(0.03, 0.97, 2.16, 2.56, uvOf(2 + co(b))); }); });
      /* benches: two long seats with a back between them under the shelters, one seat under the veranda */
      TH.bench.forEach(function (q) { if (!mine(q[0], q[1])) return; var y = P(q[0], q[1], FOOT)[1], two = S.isles[q[2]][4]; [-0.8, 0.8].forEach(function (d) { box(q[0] + d - 0.03, q[1] - 0.22, q[0] + d + 0.03, q[1] + 0.22, y, y + 0.41, 3, DARK); }); [-0.17, 0, 0.17].forEach(function (d) { box(q[0] - 0.95, q[1] + d - 0.07, q[0] + 0.95, q[1] + d + 0.07, y + 0.41, y + 0.45, 1, two ? GRN : WOOD); }); });
      /* shelters: posts, beams, a roof of sheets that falls to the middle, lamps below it */
      S.isles.forEach(function (e, ei) {
        if (!e[4]) return; var l = TH.post.filter(function (q) { return q[2] === ei; }), m = (e[1] + e[3]) / 2, w = (e[3] - e[1]) / 2 - 0.1; l.forEach(function (q, k) { var y = P(q[0], m, FOOT)[1]; if (mine(q[0], m)) { var p = on(S, q[0], m); A.post(o.props, p[0], p[1], S.c, S.s, 0.07, 0.07, y - 0.05, y + 3.06, 3, GRN); A.post(o.props, p[0], p[1], S.c, S.s, 0.17, 0.17, y, y + 0.35, 8, CONC); box(q[0] - 0.05, m - w, q[0] + 0.05, m + w, y + 3.02, y + 3.12, 3, GRN); }
          var r = l[k + 1]; if (!r || !mine((q[0] + r[0]) / 2, m)) return; var y2 = P(r[0], m, FOOT)[1], ym = (y + y2) / 2, a = q[0] - (k ? 0 : 0.8), b = r[0] + (k === l.length - 2 ? 0.8 : 0); [-1, 1].forEach(function (d) { tin(a, m, ym + 3.13, b, m + d * (w + 0.25), ym + 3.46, TIN); box(a, m + d * (w + 0.25) - 0.03, b, m + d * (w + 0.25) + 0.03, ym + 3.34, ym + 3.50, 0, GRN); box((a + b) / 2 - 0.6, m + d * 0.9 - 0.06, (a + b) / 2 + 0.6, m + d * 0.9 + 0.06, ym + 3.06, ym + 3.13, 10, [0.95, 0.95, 0.88]); }); }); });
      if (S.cross) S.isles.forEach(function (e, k) { var f = S.isles[k + 1]; if (!f || !mine(9, (e[3] + f[1]) / 2)) return; for (var z = e[3] + 0.5; z < f[1] - 0.4; z += 1) flat(o.props, S.cross[0], z, S.cross[1], z + 0.5, UP + 0.016, 0, WHT); });
      /* arrows of the way through the yard */
      if (S.id === 'nyabugogo') [[-60.2, 40, 2], [-60.2, 24, 2], [21, 20, 1], [21, 40, 1], [21, 58, 1], [5, 70.7, 3], [-25, 70.7, 3], [-48, 12.9, 0], [-48, 26.7, 0], [-48, 40.7, 0], [-48, 54.7, 0]].forEach(function (q) { if (!mine(q[0], q[1])) return; var d = [[1, 0], [0, 1], [0, -1], [-1, 0]][q[2]], R = function (a, b) { var k = b * S.k; return P(q[0] + d[0] * a - d[1] * b * S.k * S.k, q[1] + d[1] * a + d[0] * b, UP + 0.02); }; A.face(G, R(-1.5, 0.75), R(-1.5, -0.75), R(1.5, -0.75), R(1.5, 0.75), [0, 1, 0], 0, ONE, numUV(NUMS.length - 1)); });
      S.fence.forEach(function (l) { for (i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], L = hyp(b[0] - a[0], b[1] - a[1]), k = Math.round(L / 2.6); for (j = 0; j < k; j++) { var q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], r = [a[0] + (b[0] - a[0]) * (j + 1) / k, a[1] + (b[1] - a[1]) * (j + 1) / k]; if (!mine(q[0], q[1])) continue; var p = on(S, q[0], q[1]), y = P(q[0], q[1], 0)[1], N = Math.abs(b[0] - a[0]) > 1 ? nn(0, 1) : nn(1, 0); A.post(o.props, p[0], p[1], S.c, S.s, 0.06, 0.06, y, y + 1.9, 8, CONC); A.face(o.props, P(q[0], q[1], 0), P(r[0], r[1], 0), P(r[0], r[1], 0.55), P(q[0], q[1], 0.55), N, 28, PLAS, [0, 0, 2.6, 0.55]); [0.95, 1.35, 1.75].forEach(function (h) { A.face(o.props, P(q[0], q[1], h), P(r[0], r[1], h), P(r[0], r[1], h + 0.05), P(q[0], q[1], h + 0.05), N, 3, GRN, [0, 0, 2.6, 0.05]); }); } } });
      if (S.hall) hall();
      function hall() {
        var h = S.hall, B = Math.max(P(h[0], h[3], 0)[1], P(h[2], h[3], 0)[1], P(0, 0, 0)[1]) + FOOT, D0 = B - 1.2, F1 = B + 3.5, F2 = B + 6.9, w = (S.gap[0] - h[0]) / 7, l = [], k; for (k = 0; k < 7; k++) l.push([h[0] + w * k, h[0] + w * (k + 1)]); var w2 = (h[2] - S.gap[1]) / 6; for (k = 0; k < 6; k++) l.push([S.gap[1] + w2 * k, S.gap[1] + w2 * (k + 1)]);
        var KIND = [6, 5, 2, 2, 4, 9, 8, 8, 3, 3, 4, 9, 7];
        l.concat([S.gap]).forEach(function (q, k) {
          var a = q[0], b = q[1], m = (a + b) / 2, pass = k === l.length; if (!mine(m, -7.5)) return; var wd = b - a;
          if (!pass) {
            box(a, h[1], b, -2.2, D0, F1, 28, PLAS); [[a, a + 0.18], [b - 0.18, b]].forEach(function (z) { box(z[0], -2.2, z[1], 0, D0, F1, 28, PLAS); }); A.face(o.props, V(a, -2.2, B + 0.01), V(b, -2.2, B + 0.01), V(b, 0, B + 0.01), V(a, 0, B + 0.01), [0, 1, 0], 24, SLAB, [a, 0, b, 2.2]); box(a + 0.18, -0.16, b - 0.18, 0, B + 2.55, F1, 28, PLAS);
            /* an office: the counter with its glass, a door beside it, lit from inside; its board above */
            var s0 = a + 0.3, s1 = b - 1.35; box(s0, -2.2, s1, -1.62, B, B + 0.98, 27, BASE, 8); box(s0, -2.2, s1, -2.12, B + 1.05, B + 2.35, 1, GLASS); [0, 0.5, 1].forEach(function (z) { var u = s0 + (s1 - s0) * z; box(u - 0.03, -2.12, u + 0.03, -2.06, B + 0.98, B + 2.4, 3, TIN2); }); box(s0 + 0.2, -2.1, s1 - 0.2, -2.0, B + 2.5, B + 2.6, 10, [1, 0.96, 0.84]); box(b - 1.2, -2.2, b - 0.35, -2.13, B, B + 2.1, 1, WOOD); board(KIND[k], a + 0.25, b - 0.25, 0.02, B + 2.62, B + 3.42, 1);
            /* the back, towards the road */
            board(KIND[k], m - 1.5, m + 1.5, h[1] - 0.02, B + 2.5, B + 3.2, -1); box(m - 1.3, h[1] - 0.05, m + 1.3, h[1], B, B + 2.35, 23, TIN2);
          } else { A.face(o.props, V(a, h[1], B + 0.01), V(b, h[1], B + 0.01), V(b, 0, B + 0.01), V(a, 0, B + 0.01), [0, 1, 0], 24, SLAB, [a, 0, b, 15]); A.face(o.props, V(a, h[1], F1 - 0.2), V(b, h[1], F1 - 0.2), V(b, 0, F1 - 0.2), V(a, 0, F1 - 0.2), [0, -1, 0], 28, PLAS, [a, 0, b, 15]); [-4, -8, -12].forEach(function (z) { box(m - 0.6, z - 0.08, m + 0.6, z + 0.08, F1 - 0.3, F1 - 0.2, 10, [1, 0.97, 0.88]); }); board(10, a + 0.1, b - 0.1, h[1] - 0.02, B + 2.55, B + 3.35, -1); board(11, a + 0.1, b - 0.1, 0.02, B + 2.55, B + 3.35, 1); }
          [0, h[1]].forEach(function (z) { A.face(o.props, V(a, z, D0), V(b, z, D0), V(b, z, B + 0.01), V(a, z, B + 0.01), nn(0, z ? -1 : 1), 8, EDGE, [a, 0, b, 1]); });
          /* the floor above, set back, with windows and a railing */
          box(a, h[1], b, 0, F1, F1 + 0.28, 8, CONC); box(a, h[1] + 0.02, b, -1.5, F1 + 0.28, F2, 28, PLAS); [[-1.5, 1], [h[1] + 0.02, -1]].forEach(function (z) { [0.27, 0.73].forEach(function (x) { var u = a + wd * x, d = z[1] * 0.05; box(u - 0.72, Math.min(z[0], z[0] + d), u + 0.72, Math.max(z[0], z[0] + d), F1 + 1.15, F1 + 2.5, 0, ONE); box(u - 0.64, Math.min(z[0], z[0] + d * 1.5), u + 0.64, Math.max(z[0], z[0] + d * 1.5), F1 + 1.23, F1 + 2.42, 1, GLASS); }); });
          [0.55, 0.85, 1.1].forEach(function (y) { box(a, -0.13, b, -0.08, F1 + 0.28 + y, F1 + 0.33 + y, 3, GRN); }); [0, 0.5].forEach(function (x) { box(a + wd * x - 0.03, -0.14, a + wd * x + 0.03, -0.07, F1 + 0.28, F1 + 1.4, 3, GRN); });
          /* roof: two slopes of sheets */
          var my = (h[1] - 0.5) / 2, e0 = h[1] - 0.7, e1 = -0.3; tin(a, e1, F2 - 0.05, b, my, F2 + 2.1, TIN); tin(a, e0, F2 - 0.05, b, my, F2 + 2.1, TIN); box(a, e1 - 0.04, b, e1 + 0.04, F2 - 0.24, F2, 0, GRN); box(a, e0 - 0.04, b, e0 + 0.04, F2 - 0.24, F2, 0, GRN);
          /* the veranda over the walkway */
          var y1 = B + 3.45; tin(a, 0, y1, b, 5.5, B + 2.95, TIN); box(a, 5.46, b, 5.54, B + 2.78, B + 2.98, 0, GRN); box(a, 4.82, b, 4.98, B + 2.82, B + 2.96, 3, GRN); if (k % 2 === 0) box(m - 0.6, 2.3, m + 0.6, 2.42, B + 3.08, B + 3.14, 10, [1, 0.97, 0.88]);
        });
        /* three gables with a green front, the words of the station on the middle one */
        [[-24, 4], [0.5, 7.4], [25, 4]].forEach(function (g, gi) { if (!mine(g[0], -2)) return; var a = g[0] - g[1], b = g[0] + g[1], y = F2 - 0.1, r = 0.34 * g[1] + 0.9, n = -0.2; A.face(o.props, V(a, n, y - 1.1), V(b, n, y - 1.1), V(b, n, y), V(a, n, y), nn(0, 1), 28, PLAS, [a, 0, b, 1.1]); A.face(o.props, V(a, n, y), V(b, n, y), V(g[0], n, y + r), V(g[0], n, y + r), nn(0, 1), 28, GRN, [0, 0, b - a, r]); [[a, b], [b, a]].forEach(function (z) { var d = z[0] < z[1] ? 1 : -1, x = z[0] - d * 0.3; A.face(o.props, V(x, n + 0.45, y - 0.1), V(g[0], n + 0.45, y + r + 0.04), V(g[0], -7.7, y + r + 0.04), V(x, -5.2, y - 0.1), [-d * S.c * 0.3, 0.95, -d * S.s * 0.3], 23, TIN, [0, 0, g[1], 6]); A.face(o.props, V(x, n + 0.45, y - 0.26), V(g[0], n + 0.45, y + r - 0.12), V(g[0], n + 0.45, y + r + 0.06), V(x, n + 0.45, y - 0.08), nn(0, 1), 0, ONE, [0, 0, g[1], 0.2]); }); if (gi === 1) board(0, g[0] - 5.4, g[0] + 5.4, n + 0.03, y - 1.05, y + 1.25, 1); });
        TH.post.forEach(function (q) { if (q[2] || !mine(q[0], q[1])) return; var p = on(S, q[0], q[1]), y = P(q[0], q[1], FOOT)[1]; A.post(o.props, p[0], p[1], S.c, S.s, 0.09, 0.09, y, B + 2.9, 3, GRN); A.post(o.props, p[0], p[1], S.c, S.s, 0.2, 0.2, y, y + 0.4, 8, CONC); });
        /* behind the hall: paving, motorcycles in a row, a board */
        if (mine(0, -19.5)) { for (i = 0; i < 17; i++) flat(o.props, h[0] + i * 4, -19.6, h[0] + i * 4 + 4, h[1], 0.16, 24, SLAB); var SP = typeof window === 'object' && window.Shops; if (o.goods && SP && SP.put) for (i = 0; i < 9; i++) { var p = on(S, 9 + i * 1.05, -18.7); SP.put(o.goods, 'bike', p[0], H(p[0], p[1]) + 0.11, p[1], S.a + PI / 2 - 0.3 + (i * 7 % 5) * 0.03, null, 0); } }
      }
      if (S.id === 'remera' && mine(39, 8.6)) { var yb = P(39, 8.6, FOOT)[1]; [6.4, 10.8].forEach(function (n) { var p = on(S, 38.4, n); A.post(o.props, p[0], p[1], S.c, S.s, 0.05, 0.05, yb - 0.2, yb + 3.6, 3, GRN); }); sideBoard(1, 38.46, 6.2, 11, yb + 2.5, yb + 3.7, 1); sideBoard(1, 38.34, 6.2, 11, yb + 2.5, yb + 3.7, -1); }
    });
  }
  /* which company's buses stand in a bay: the two companies in turn; the bays of the missions come first */
  function co(b) { return { A1: 1, A2: 0, A3: 1, R1: 0, R2: 1 }[b.id] != null ? { A1: 1, A2: 0, A3: 1, R1: 0, R2: 1 }[b.id] : (b.id.charCodeAt(0) + +b.id[1]) % 2; }

  /* ---------- what can be hit ---------- */
  function rect(S, u0, n0, u1, n1) { var p = [on(S, u0, n0), on(S, u1, n0), on(S, u1, n1), on(S, u0, n1)]; p.push(p[0]); return p; }
  function solids(S) {
    if (S.hard) return S.hard; var F = furnish(S), o = S.hard = { solid: [], kerbs: [] }; F.post.forEach(function (q) { o.solid.push(rect(S, q[0] - 0.15, q[1] - 0.15, q[0] + 0.15, q[1] + 0.15)); }); F.sign.forEach(function (q) { o.solid.push(rect(S, q[0] - 0.05, q[1] - 0.05, q[0] + 0.05, q[1] + 0.05)); }); F.bench.forEach(function (q) { o.solid.push(rect(S, q[0] - 0.95, q[1] - 0.25, q[0] + 0.95, q[1] + 0.25)); });
    S.isles.forEach(function (e) { for (var u = e[0]; u < e[2]; u += 6) { var v = Math.min(u + 6, e[2]); if (e[1] !== 0) o.kerbs.push([on(S, u, e[1]), on(S, v, e[1])]); o.kerbs.push([on(S, u, e[3]), on(S, v, e[3])]); } [e[0], e[2]].forEach(function (u) { o.kerbs.push([on(S, u, e[1]), on(S, u, e[3])]); }); }); S.fence.forEach(function (l) { for (var i = 1; i < l.length; i++) { var n = Math.ceil(hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 8); for (var j = 0; j < n; j++) o.solid.push([j, j + 1].map(function (k) { return on(S, l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / n); })); } });
    if (S.hall) { o.solid.push(rect(S, S.hall[0], S.hall[1], S.gap[0], 0), rect(S, S.gap[1], S.hall[1], S.hall[2], 0)); } return o;
  }
  function solid(x, y, R) { var o = { solid: [], kerbs: [] }; STOPS.forEach(function (q) { if (Math.abs(x - q.x) > R + 7 || Math.abs(y - q.y) > R + 7) return; [[-5.35, 1.6, -5.25, 1.7], [-0.95, 1.6, -0.85, 1.7], [-5, 1.14, -3.2, 1.56], [1.65, 0.05, 1.75, 0.15]].forEach(function (b) { o.solid.push([sat(q, b[0], b[1]), sat(q, b[2], b[1]), sat(q, b[2], b[3]), sat(q, b[0], b[3]), sat(q, b[0], b[1])]); }); }); LIST.forEach(function (S) { if (Math.abs(x - S.x) > S.r + R || Math.abs(y - S.y) > S.r + R) return; var h = solids(S); ['solid', 'kerbs'].forEach(function (k) { h[k].forEach(function (q) { var a = 1e9, b = 1e9, c = -1e9, d = -1e9; q.forEach(function (p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }); if (a < x + R && c > x - R && b < y + R && d > y - R) o[k].push(q); }); }); }); return o; }

  /* ---------- ways of the buses of a station: points, corners made round, then a place every half metre ---------- */
  function way(l, r) {
    var o = [], i, P = [l[0]]; for (i = 1; i < l.length - 1; i++) { var a = l[i - 1], b = l[i], c = l[i + 1], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], m = hyp(u[0], u[1]), n = hyp(v[0], v[1]), t = Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / m / n, -1, 1)), d = Math.min((b[2] || r || 7) / Math.tan(t / 2), m * 0.49, n * 0.49); if (t > PI - 0.02) { P.push(b); continue; } var p = [b[0] + u[0] / m * d, b[1] + u[1] / m * d], q = [b[0] + v[0] / n * d, b[1] + v[1] / n * d]; for (var k = 0; k <= 8; k++) { var z = k / 8; P.push([(1 - z) * (1 - z) * p[0] + 2 * z * (1 - z) * b[0] + z * z * q[0], (1 - z) * (1 - z) * p[1] + 2 * z * (1 - z) * b[1] + z * z * q[1]]); } }
    P.push(l[l.length - 1]); var s = 0, next = 0; for (i = 1; i < P.length; i++) { var e = P[i - 1], f = P[i], L = hyp(f[0] - e[0], f[1] - e[1]); while (next <= s + L) { var w = L ? (next - s) / L : 0; o.push([e[0] + (f[0] - e[0]) * w, e[1] + (f[1] - e[1]) * w]); next += 0.5; } s += L; }
    o.forEach(function (p, i) { var a = o[Math.max(0, i - 2)], b = o[Math.min(o.length - 1, i + 2)]; p[2] = Math.atan2(b[1] - a[1], b[0] - a[0]); }); o.forEach(function (p, i) { var b = o[Math.min(o.length - 1, i + 2)]; p[3] = Math.abs(norm(b[2] - p[2])); }); return o;
  }
  function shift(l, d) { return l.map(function (p, i) { var a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], m = hyp(x, y) || 1; return [p[0] - y / m * d, p[1] + x / m * d]; }); }
  function inWay(b) { var S = b.S, k = b.row.kerb + S.pass, P = function (u, n, r) { var p = on(S, u, n); if (r) p[2] = r; return p; }; return way(shift(S.road, 1.5).slice(0, -1).concat([P(-62.9, 75), P(-60.6, 64), P(-60.2, k, 7.5), P(b.u - 9.2, k, 9), P(b.u - 1.6, b.n, 9), P(b.u, b.n)]), 6); }
  /* the last metres of a learner: from the street into bay b, for the middle of the bus */
  function intoBay(b) { var S = b.S, P = function (q) { var p = on(S, q[0], q[1]); if (q[2]) p[2] = q[2]; return p; }; return way(S.into.concat(S.lane[b.id] || [[b.u - 10.5, b.row.kerb + S.pass, 9]], [[b.u - (S.into.length > 8 ? 0.4 : 5), b.n, 9], [b.u + 2, b.n]]).map(P), 9); }
  /* a route of route.js that ends at the gate goes on into the bay; the same route comes back */
  function lead(r, b) {
    if (!r || r.bay === b.id) return r; var A = intoBay(b), l = r.pts, k = -1, bd = 12, i; for (i = l.length - 1; i > 0 && r.len - l[i][2] < 260; i--) { var p = l[i - 1], q = l[i], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((A[0][0] - p[0]) * dx + (A[0][1] - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = hyp(A[0][0] - p[0] - dx * t, A[0][1] - p[1] - dy * t); if (d < bd) { bd = d; k = i; } }
    if (k < 0) return r; l.length = k; A.forEach(function (q) { var z = l[l.length - 1], d = hyp(q[0] - z[0], q[1] - z[1]); if (d > 0.05) l.push([q[0], q[1], z[2] + d]); });
    var e = l[l.length - 1]; r.bay = b.id; r.len = e[2]; r.end.x = r.end.mx = e[0]; r.end.y = r.end.my = e[1]; r.end.h = b.h; r.steps = r.steps.filter(function (s) { return s.at < r.len - 15; }); return r;
  }
  function outWay(b) { var S = b.S, k = b.row.kerb + S.pass, P = function (u, n, r) { var p = on(S, u, n); if (r) p[2] = r; return p; }; return way([P(b.u, b.n), P(b.u + 1.4, b.n, 9), P(b.u + 9, k, 9), P(21, k, 7), P(21, 70.7, 7), P(-52, 70.7, 5), P(-58.9, 75.2, 6)].concat(shift(S.road.slice().reverse(), 1.5).slice(1)), 6); }

  /* ---------- life ---------- */
  var NUM = { high: { buses: 6, pax: 11, walk: 20 }, balanced: { buses: 5, pax: 8, walk: 12 }, low: { buses: 3, pax: 5, walk: 6 }, least: { buses: 2, pax: 3, walk: 3 } }, WB = 3.95;
  /* o: { level, rnd, keep: [ids of bays left free for the learner], load: 0..1 how busy } */
  function life(S, W, o) {
    var rnd = o.rnd || Math.random, N = NUM[o.level] || NUM.balanced, k0 = o.busy || 1, L = { S: S, list: [], rings: [], buses: [], walk: [], old: [], t: 0 }, keep = o.keep || [], free = S.bays.filter(function (b) { return keep.indexOf(b.id) < 0 && b.to !== 'in'; }), D = TR.data(), run = !!S.road, id = 0;
    function make_(c, x, y, h) { var C = D.companies[c]; return { k: 'bus', model: 'pt-coaster', t: 'ptcoaster', pt: { door: 0, fold: TR.plan('coaster').seats.map(function () { return 0; }), co: C, to: null }, co: C, ci: c, x: x, y: y, h: h, v: 0, a: 0, steer: 0, spin: 0, id: 'pt' + (id++), veh: { wb: WB, L: 6.95, w: 2.05, ro: 1.9, l: 6.95, h: 2.63 }, s: 0, st: 'rest' }; }
    function sit(b, need) {                                       /* a bus that is already full of people when it comes */
      var t = trip(b, need, [{ id: 'end', x: 0, y: 0, h: 0, last: 1 }], 0); t.queue.forEach(function (p, i) { var q = t.P.seats[TR.order(t.P, t.P.seats.filter(function (s, j) { return !t.seats[j] && !s.fold; }).map(function (s) { return s.i; }))[0]]; p.st = 'ride'; p.in = 1; p.seat = q.i; p.x = q.x + 0.36; p.y = q.y; p.h = 0; p.hum.sit = t.P.seat; p.hum.sk = 1; p.been = 1; t.seats[q.i] = p; }); t.queue = []; t.ph = 'drive'; return t;
    }
    function trip(b, need, stops, bay) { var t = TR.begin({ mission: { route: D.routes[0].id, bus: 'coaster', company: b.co.id, need: need, part: 1, share: 0 }, W: W, rnd: rnd, spots: bay ? spots(bay, need, rnd) : [], stops: stops || [], out: function (p) { return leave(S, p, rnd); } }); t.people.forEach(function (p) { p.host = b; }); return t; }
    function toBay(b, q) { b.bay = q; q.by = b; b.pt.to = DEST[q.to]; }
    free.slice().sort(function () { return rnd() - 0.5; }).slice(0, Math.max(1, Math.round((run ? N.buses : Math.min(1, N.buses)) * Math.min(1, k0)))).forEach(function (q, i) { var b = make_(co(q), q.x, q.y, q.h); toBay(b, q); b.st = 'bay'; b.T = trip(b, N.pax + Math.floor(rnd() * 3), null, q); b.T.g = ground(b); b.wait = 2 + i * 9 + rnd() * 6; L.buses.push(b); });
    S.rest.forEach(function (q, i) { if (i % 2 && N.buses < 4) return; var p = on(S, q[0], q[1]); L.buses.push(make_(i % 2, p[0], p[1], S.a + (S.id === 'remera' ? 0 : 0))); });
    if (run && N.buses > 2) { var b0 = make_(rnd() < 0.5 ? 0 : 1, 0, 0, 0); b0.st = 'depot'; b0.wait = 5; L.buses.push(b0); }
    function ground(b) { var d = TR.plan('coaster').door, x = b.x + Math.cos(b.h) * d.x - Math.sin(b.h) * 1.6, y = b.y + Math.sin(b.h) * d.x + Math.cos(b.h) * 1.6; return foot(x, y) - lift(b.x, b.y) - 0.03; }
    L.ground = ground;
    /* people who belong to no bus: on benches, standing, walking from one place to another along the platforms */
    var F = furnish(S), POI = []; F.seat.forEach(function (q) { POI.push({ u: q[0], n: q[1] + q[2] * 0.36, h: S.a + S.k * q[2] * PI / 2, sit: 0.45, e: q[1] }); }); S.isles.forEach(function (e, i) { for (var u = e[0] + 2; u < e[2] - 2; u += 3.1) POI.push({ u: u, n: e[1] + (i || S.id === 'remera' ? 1 : 1.05), h: rnd() * 6.3, i: i }); });
    function isleOf(n) { for (var i = 0; i < S.isles.length; i++) if (n > S.isles[i][1] - 0.1 && n < S.isles[i][3] + 0.1) return i; return 0; }
    function pick(w) { for (var z = 0; z < 30; z++) { var q = POI[Math.floor(rnd() * POI.length)]; if (q.by || isleOf(q.n) !== isleOf(w ? local(S, w.x, w.y)[1] : q.n) && rnd() < 0.6) continue; return q; } return null; }
    for (var i = 0; i < Math.round(N.walk * k0); i++) { var q = pick(); if (!q) break; var z = on(S, q.u, q.n), T0 = L.T0 || (L.T0 = { rnd: rnd, ids: 400, people: L.walk }), p = TR.person(T0, { x: z[0], y: z[1], h: q.h }); q.by = p; p.poi = q; p.st = 'free'; p.wait = 5 + rnd() * 40; if (q.sit) { p.hum.sit = q.sit; p.hum.sk = 1; } }
    function stroll(p, dt) {
      var h = p.hum, q = p.poi; if (p.way) { if (h.sit) { h.sk = Math.max(0, h.sk - dt * 1.1); if (!h.sk) h.sit = 0; h.act = 'rise'; return; } h.act = 'walk'; if (TR.along(p, 1.2 * p.slow, dt)) { p.way = null; p.wait = 15 + rnd() * 50; } h.v = p.v; return; }
      TR.still(p, dt); h.v = p.v; if (TR.face(p, q.h, dt, 2.5) < 0.2 && q.sit && p.v < 0.05) { h.sit = q.sit; h.sk = Math.min(1, (h.sk || 0) + dt); } h.act = h.sit ? p.idle === 'phone' ? 'sitphone' : 'sit' : p.idle; if ((p.wait -= dt) > 0) return;
      var to = pick(p); p.wait = 10; if (!to) return; q.by = null; to.by = p; var a = isleOf(q.n), b = isleOf(to.n), m = function (i, k) { var e = S.isles[i]; return S.cross ? e[3] - (i ? 1.1 : 2.2) + k : e[3] - 1 + k; }, j = (rnd() - 0.5) * 0.5, w = []; if (Math.abs(q.u - to.u) > 2 || a !== b) { w.push(on(S, q.u, m(a, j))); if (a !== b && S.cross) { var x = S.cross[0] + 0.5 + rnd() * 1.6; w.push(on(S, x, m(a, j)), on(S, x, m(b, j))); } w.push(on(S, to.u, m(b, j))); } w.push(on(S, to.u, to.n)); p.way = w; p.poi = to;
    }
    /* something in the way of bus b within its stopping distance: metres to it. Bodies as three circles */
    function ahead(b, me) {
      var l = b.path, n = Math.ceil((b.v * b.v / 3 + 7) * 2), i0 = Math.round(b.s * 2), best = 1e9, c = [], k; L.buses.forEach(function (e) { if (e === b || e.st === 'depot') return; var q = [Math.cos(e.h), Math.sin(e.h)]; [-0.9, 1.6, 4.1].forEach(function (d) { c.push([e.x + q[0] * d, e.y + q[1] * d, 1.15, e]); }); }); if (me) { var wb = me.L - 2.2, q = [Math.cos(me.h), Math.sin(me.h)]; for (k = -1; k < wb; k += 2.2) c.push([me.x + q[0] * k, me.y + q[1] * k, me.w / 2 + 0.1, me]); }
      L.near_.forEach(function (p) { c.push([p.x, p.y, 0.35, p]); }); c = c.filter(function (q) { return hyp(q[0] - b.x, q[1] - b.y) < n / 2 + 9; }); if (!c.length) return best;
      for (k = 1; k < n && best > 1e8; k += 2) { var p = l[Math.min(l.length - 1, i0 + k)], f = Math.min(l.length - 1, i0 + k), h = p[2], x = p[0] + Math.cos(h) * 4.9, y = p[1] + Math.sin(h) * 4.9; if (f === l.length - 1 && k > 1) break; for (var j = 0; j < c.length; j++) { var g = c[j], d = hyp(g[0] - x, g[1] - y); if (d < 1.3 + g[2]) { if (g[3].yield === b) continue; best = k / 2; b.by = g[3]; break; } } } return best;
    }
    function drive(b, dt, me) {
      var l = b.path, end = (l.length - 1) / 2, i = Math.round(b.s * 2), left = end - b.s, cur = 0, k; for (k = 0; k < 14; k += 2) cur = Math.max(cur, (l[Math.min(l.length - 1, i + k)] || [0, 0, 0, 0])[3]); var vm = clamp(cur > 0.02 ? Math.sqrt(0.9 / (cur + 0.01)) : 9, 1.7, b.st === 'out' ? 6.2 : 5.6), d = ahead(b, me), by = b.by; vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 0.9 * (b.stop ? left - 0.02 : 1e3)))); if (d < 1e8) { vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 1.1 * (d - 2.8)))); if (vm < 0.1 && by && by.by === b && by.path && b.id < by.id) { by.yield = b; } } else { b.by = null; L.buses.forEach(function (e) { if (b.yield === e && hyp(e.x - b.x, e.y - b.y) > 12) b.yield = null; }); }
      if (b.yield && hyp(b.yield.x - b.x, b.yield.y - b.y) > 14) b.yield = null; var a = clamp((vm - b.v) * 2, -2.4, 0.9), v0 = b.v; b.v = Math.max(0, b.v + a * dt); if (b.stop && left < 0.15 && b.v < 0.35) { b.v = 0; b.s = end; return true; } b.a = (b.v - v0) / dt; b.s = Math.min(end, b.s + b.v * dt); var f = b.s * 2, n = Math.min(l.length - 2, Math.floor(f)), p = l[n], q = l[n + 1], z = f - n; b.x = p[0] + (q[0] - p[0]) * z; b.y = p[1] + (q[1] - p[1]) * z; b.h = norm(p[2] + norm(q[2] - p[2]) * z); b.spin += b.v * dt / 0.38; b.st_ = 0; b.brake = a < -0.3 ? 1 : 0; return left < 0.05;
    }
    function tick(b, dt, me) {
      var T = b.T; if (b.st === 'rest') return; if (b.st === 'depot') { b.off = 1; if ((b.wait -= dt) > 0) return; var q = free.filter(function (e) { return !e.by && co(e) === b.ci; })[0] || free.filter(function (e) { return !e.by; })[0]; if (!q) { b.wait = 4; return; } if (me && hyp(me.x - S.road[0][0], me.y - S.road[0][1]) < 60 || L.buses.some(function (e) { return e.st !== 'depot' && hyp(e.x - S.road[0][0], e.y - S.road[0][1]) < 14; })) { b.wait = 3; return; } toBay(b, q); b.path = inWay(q); b.s = 0; b.v = 4; b.stop = 1; b.st = 'in'; b.off = 0; b.x = b.path[0][0]; b.y = b.path[0][1]; b.h = b.path[0][2]; b.T = sit(b, Math.ceil(N.pax * 0.7)); }
      if (b.st === 'in' || b.st === 'out') { var done = drive(b, dt, me); if (b.st === 'out' && b.bay && b.s > 16) { b.bay.by = null; b.bay = null; } if (done && b.st === 'in') { b.st = 'off'; T = b.T; var e = T.stops[0], g = TR.outBus({ b: { x: b.x, y: b.y, c: Math.cos(b.h), s: Math.sin(b.h) } }, 3, 1.6); e.x = g[0]; e.y = g[1]; e.h = b.h; T.ph = 'stop'; T.at = e; T.want = 1; T.g = ground(b); } else if (done) { b.st = 'depot'; b.wait = 10 + rnd() * 15; b.T = null; return; } }
      if (!T) return; b.slow = (b.slow || 0) + dt; TR.tick(T, dt, b); T.ev.length = 0; b.pt.door = T.door; b.pt.fold = T.fold;
      if (b.st === 'off' && T.ph === 'done') { T.people.forEach(function (p) { if (!p.in) L.old.push(p); }); var d0 = T.door; b.T = trip(b, N.pax + Math.floor(rnd() * 4), null, b.bay); b.T.door = d0; b.T.want = 1; b.T.g = T.g; b.T.fresh = 1; b.st = 'bay'; b.wait = 0; }
      else if (b.st === 'bay') { if ((b.wait -= dt) < 0 && !T.want && !T.gone) { T.want = 1; } if (T.want && TR.load(T) >= T.need && TR.may(T) === 'door') { b.hold = (b.hold || 0) + dt; if (b.hold > 3 && run) { T.want = 0; T.gone = 1; b.hold = 0; } } if (T.gone && T.door === 0 && !TR.may(T) && !L.buses.some(function (e) { return e.st === 'out' && local(S, e.x, e.y)[1] < 64; })) {         /* one after the other into the lane that leads out */
        b.st = 'out'; b.path = outWay(b.bay); b.s = 0; b.stop = 0; b.v = 0; } }
    }
    L.step = function (dt, me) {
      L.t += dt; var far = me ? hyp(me.x - S.x, me.y - S.y) : 0; L.list = []; L.rings = []; if (far > 230) return L; L.near_ = []; L.buses.forEach(function (b) { if (b.T) b.T.people.forEach(function (p) { if (!p.in && (p.st === 'away' || p.st === 'queue')) L.near_.push(p); }); }); L.walk.concat(L.old).forEach(function (p) { if (p.v > 0.1) L.near_.push(p); });
      L.near_ = L.near_.filter(function (p) { var q = local(S, p.x, p.y); return !isle(S, q, 0) && q[1] > 0; }); L.buses.forEach(function (b) { tick(b, dt, me); }); L.walk.forEach(function (p) { p.t += dt; stroll(p, dt); });
      for (var i = L.old.length - 1; i >= 0; i--) { var p = L.old[i]; p.t += dt; if (p.st === 'away') { p.hum.act = 'walk'; if (TR.along(p, 1.25 * p.slow, dt)) p.st = 'gone'; } else { TR.still(p, dt); p.hum.act = p.idle; if (!me || hyp(me.x - p.x, me.y - p.y) > 75 || S.hall && local(S, me.x, me.y)[1] > 4 && local(S, p.x, p.y)[1] < -15.5) { L.old.splice(i, 1); continue; } } p.hum.v = p.v; }
      function add(p) { if (!p.in) p.lift = foot(p.x, p.y); L.list.push(p); } L.buses.forEach(function (b) { if (b.off) return; L.list.push(b); var c = Math.cos(b.h), s = Math.sin(b.h); if (!me || hyp(b.x - me.x, b.y - me.y) < 40) { var r = [[-1.85, -1], [5, -1], [5, 1], [-1.85, 1]].map(function (q) { return [b.x + q[0] * c - q[1] * s, b.y + q[0] * s + q[1] * c]; }); r.push(r[0]); L.rings.push(r); } if (b.T) b.T.people.forEach(add); }); L.walk.forEach(add); L.old.forEach(add); return L;
    };
    return L;
  }
  return { LIST: LIST, STOPS: STOPS, BAYS: BAYS, DEST: DEST, on: on, local: local, of: of, lift: lift, foot: foot, bare: bare, gone: gone, lines: lines, lead: lead, bay: function (i) { return BAYS[i] || null; }, co: co, spots: spots, leave: leave, furnish: furnish, draw: draw, sheet: sheet, solid: solid, inWay: inWay, outWay: outWay, life: life, isle: function (x, y) { var S = of(x, y, 0.3); return S && isle(S, local(S, x, y), 0); } };
});
