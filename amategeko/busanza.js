/* busanza.js: the examination ground as one piece of land. One plan for every category, in metres (x east, y south).
   Source: the plan on page 4 of the booklet (three grounds: bus and truck, sedan, motor bike; islands, arrows, lanes) and the
   measured drawings on its later pages (sizes of every part). The plan carries no figures of its own, so where the booklet gives none
   the widths and distances here are read off the drawing or chosen by us: SURE says which is which. No drawing in this file.
   route(cat): the way of one category over this ground, with the same shape as the old Yard.build. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./vehicle.js'), require('./yard.js'));
  else root.Busanza = make(root.Vehicle, root.Yard);
})(typeof self !== 'undefined' ? self : this, function (V, Yard) {
  'use strict';
  var PI = Math.PI, E = 0, S = PI / 2, W = PI, N = -PI / 2, SITE = null;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function arc(cx, cy, r, a, b) { var o = [], n = Math.max(4, Math.ceil(Math.abs(b - a) * r / 0.6)); for (var i = 0; i <= n; i++) { var t = a + (b - a) * i / n; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return o; }
  function move(l, d) { return l.map(function (p) { return [p[0] + d[0], p[1] + d[1]]; }); }
  function turn(l, a) { var c = Math.cos(a), s = Math.sin(a); return l.map(function (p) { return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }); }
  /* a closed outline with rounded corners: a point is [x, y] or [x, y, radius]; a list of points is taken as it is */
  function shape(l) {
    var o = [], n = l.length; l.forEach(function (p, i) {
      if (Array.isArray(p[0])) { o = o.concat(p); return; } if (!p[2]) { o.push([p[0], p[1]]); return; }
      var a = l[(i + n - 1) % n], b = l[(i + 1) % n]; if (Array.isArray(a[0])) a = a[a.length - 1]; if (Array.isArray(b[0])) b = b[0];
      var u = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]], lu = hyp(u[0], u[1]), lw = hyp(w[0], w[1]); u = [u[0] / lu, u[1] / lu]; w = [w[0] / lw, w[1] / lw];
      var h = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1]))) / 2, k = p[2] / Math.tan(h), m = [u[0] + w[0], u[1] + w[1]], q = p[2] / Math.sin(h) / hyp(m[0], m[1]), c = [p[0] + m[0] * q, p[1] + m[1] * q], s = [p[0] + u[0] * k, p[1] + u[1] * k], e = [p[0] + w[0] * k, p[1] + w[1] * k], a0 = Math.atan2(s[1] - c[1], s[0] - c[0]), a1 = Math.atan2(e[1] - c[1], e[0] - c[0]), d = a1 - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
      o = o.concat(arc(c[0], c[1], p[2], a0, a0 + d));
    }); return o;
  }
  /* the outline of the roundabout between two roads: q is the rounding of the corner. Frame: the road goes down (+y), kerb on its right side (+x) */
  function corner(q) { var l = 3.5, Ro = 12, cy = Math.sqrt((Ro + q) * (Ro + q) - (l + q) * (l + q)), a0 = Math.atan2(cy, l + q); return arc(l + q, cy, q, PI, PI + a0); }
  function mir(l) { return l.map(function (p) { return [-p[0], p[1]]; }); }
  function rev(l) { return l.slice().reverse(); }

  /* ---------- the plan ---------- */
  var CT = [0, 0], CS = [112, 0], CM = [12, 66];      /* the two roundabouts, the motor bike ground */
  function plan() {
    if (SITE) return SITE; var B = { islands: [], stations: [], lines: [], arrows: [], hatch: [], slopes: [], text: [], lamps: [], boxes: [], limits: [], shrubs: [], rounds: [CT, CS], yellow: [1, 7] }, isl = function (id, k, C, l) { B.islands.push({ id: id, k: k, p: move(shape(l), C) }); };
    function st(id, cat, C, x, y, a, o, use) { var c = V.course(id, cat, o); B.stations.push({ id: id, cat: cat, c: c, o: o, T: { x: C[0] + x, y: C[1] + y, a: a }, use: use || [] }); return c; }
    /* a bay cut into an island: the outline of the booklet, a hand's breadth wider */
    function notch(id, cat, x, y, a) { var c = V.course(id, cat), l = c.lines[0].p, mx = (l[0][0] + l[l.length - 1][0]) / 2; return move(turn([[l[0][0], 0]].concat(l.slice(1, -1), [[l[l.length - 1][0], 0]]).map(function (p) { return [p[0] + (p[0] > mx ? 0.2 : -0.2), p[1] >= c.D - 0.01 ? p[1] + 0.2 : p[1]]; }), a), [x, y]); }
    var ck = corner(10), ct = corner(10.3);

    /* --- small cars --- */
    var C = CS, LX = -40.5, ZX = -17.2, TB = 8.7, TE = 19.5, PW = 8, PE = 18.5;
    isl('s-a', 'pave', C, [[-34.4, -39, 1.5], [-31.5, -39, 1.4], [-31.5, 36, 1.4], [-34.4, 36, 1.4]]);
    isl('s-b', 'pave', C, [[-23.5, -33, 1.1], [-21.2, -33, 1.1], [-21.2, 36, 1.1], [-23.5, 36, 1.1]]);
    /* the long island beside the roundabout; its bulge follows the circle */
    var up = turn(mir(ck), PI).map(function (p) { return p; }), a1 = Math.atan2(ck[ck.length - 1][1], ck[ck.length - 1][0]);
    var westS = mir(ck), westN = westS.map(function (p) { return [p[0], -p[1]]; });
    isl('s-c', 'pave', C, [[-13.2, -45, 4], [-3.5, -45, 4], westN.concat(arc(0, 0, 12, PI + a1, PI - a1).slice(1, -1), rev(westS)), [-3.5, 46, 4], [-3.5, 50.5], [-13.2, 50.5]]);
    /* north-east: the bays for parking backwards, from two sides */
    var ne = rev(turn(ck, -PI / 2)), nN = turn(mir(ck), PI);
    isl('s-t', 'pave', C, [[3.5, -17.6], nN.concat(turn(ck, -PI / 2).slice().reverse()), [20.8, -3.5, 2.5], [20.8, -13], [TE, -13]].concat([-21, -29, -37].map(function (y) { return rev(notch('tpark', 'B', TE, y, S)); }), [[TE, -45, 4], [TB, -45, 4]], [-38.4, -33].map(function (y) { return rev(notch('tpark', 'B', TB, y, N)); }), [[TB, -17.6]]));
    /* south-east: the bays for parking alongside */
    isl('s-p', 'pave', C, [turn(mir(ck), -PI / 2).concat(rev(ck)), [3.5, 21], [PW, 21], rev(notch('parallel', 'B', PW, 33.5, N)), [PW, 39, 3], [PE, 39, 3], rev(notch('parallel', 'B', PE, 27, S)), rev(notch('parallel', 'B', PE, 15.5, S)), [PE, 3.5, 2.2]].map(function (q) { return q; }));
    /* the thin kerb between the inner roads and the road around */
    isl('s-m', 'grass', C, [[-34.4, -53.4, 1], [27.9, -53.4, 5], [27.9, 46.2, 5], [-0.2, 46.2, 3], [-0.2, 24], [0.2, 24], [0.2, 45.6, 2.6], [27.3, 45.6, 4.4], [27.3, 1.2], [23.5, 0.1], [27.3, -1.2], [27.3, -52.8, 4.4], [1.4, -52.8], [0.2, -47], [0.2, -27], [-0.2, -27], [-0.2, -47], [-1.4, -52.8], [-26, -52.8], [-31.5, -47, 3], [-31.5, -40.4], [-34.4, -40.4]]);
    isl('s-o', 'grass', C, arc(0, 0, 7, 0, 2 * PI).slice(0, -1));
    st('start', 'B', C, LX, -16, S, { end: 9.5 }, ['B', 'BA']); st('slope', 'B', C, LX, -0.4, S, null, ['B', 'BA']); st('slope', 'B', C, -36.7, -0.4, S);
    st('zigzag', 'B', C, ZX, 14, N, null, ['B', 'BA']); st('zigzag', 'B', C, -27.5, 14, N);
    st('round', 'B', C, 0, 0, W, { exit: 'left' }, ['B', 'BA']);
    st('parallel', 'B', C, PE, 15.5, S, { short: 1 }, ['B', 'BA']); st('parallel', 'B', C, PE, 27, S); st('parallel', 'B', C, PW, 33.5, N);
    st('tpark', 'B', C, TB, -33, N, null, ['B', 'BA']); st('tpark', 'B', C, TB, -38.4, N); [-21, -29, -37].forEach(function (y) { st('tpark', 'B', C, TE, y, S); });
    st('gears', 'B', C, 30.2, 28.4, N, null, ['B', 'BA']); st('brake', 'B', C, 17.1, -56.1, W, { run: 40 }, ['B', 'BA']); st('finish', 'B', C, LX, -45, S, { n: 8 }, ['B', 'BA']);
    [[[-38.6, -47], [-38.6, 38]], [[-38.6, 38], [-37.6, 41.5], [-34.5, 43.4], [-24, 43.4]], [[3.9, -47], [3.9, -18]], [[23.4, -45], [23.4, -14]], [[23.2, 6], [23.2, 38]], [[3.6, 23], [3.6, 38]]].forEach(function (l) { B.lines.push(move(l, CS)); });

    /* --- buses and lorries --- */
    C = CT; var MB = 30, MT = 9, wS = mir(ct), IY = -60.9;
    isl('t-a', 'pave', C, [[-62, -52.4, 2.9], [44, -52.4, 2.9], [44, -46.5, 2.9], [-62, -46.5, 2.9]]);
    isl('t-b', 'pave', C, [[-62, -34.1, 1.6], [42, -34.1, 1.6], [42, -30.8, 1.6], [-62, -30.8, 1.6]]);
    var tN = turn(ct, PI), bg = turn(mir(ct), PI / 2), eN = rev(turn(ct, -PI / 2)), aT = Math.atan2(ct[ct.length - 1][1], ct[ct.length - 1][0]);
    isl('t-c', 'pave', C, [[-81, -18.4], [43, -18.4, 7], [43, -3.5, 7], turn(ct, -PI / 2).concat(arc(0, 0, 12, aT - PI / 2, -PI / 2 - aT).slice(1, -1), rev(turn(mir(ct), PI / 2))), [-81, -3.5]]);
    isl('t-p', 'pave', C, [rev(turn(ct, PI / 2)).slice().reverse().concat(rev(mir(ct))).slice(), [-3.5, MB, 7]].concat([notch('parallel', 'D', -17.5, MB, W), notch('parallel', 'C', -34, MB, W), notch('parallel', 'D', -50, MB, W)], [[-66, MB, 7.4], [-66, MT, 6]], [notch('parallel', 'D1', -48.5, MT, E), [-22, MT], [-18, 3.6]]));
    isl('t-t', 'pave', C, [ct.slice(), turn(mir(ct), -PI / 2).slice().reverse(), [22, 3.5], [24, MT + 1]].concat([notch('tpark', 'C', 37.5, MT + 1, E)], [[47, MT + 1, 5], [47, MB, 7]], [notch('tpark', 'C', 28, MB, W), notch('tpark', 'D', 19, MB, W)], [[3.5, MB, 7]]));
    isl('t-m', 'grass', C, [[48.6, -52.4], [54, -52.4, 1], [54, 42.6, 6], [-73.6, 42.6, 6], [-73.6, 0, 5], [-46, 0], [-46, 0.4], [-73, 0.6, 4.4], [-73, 42, 5.4], [-2, 42], [-0.2, 39], [0.2, 39], [2, 42], [53.3, 42, 5.4], [53.3, 1.4], [51.2, 0.1], [51.2, -0.1], [53.3, -1.4], [53.3, -46.5], [48.6, -51.6]]);
    isl('t-o', 'grass', C, arc(0, 0, 7, 0, 2 * PI).slice(0, -1));
    st('start', 'D1', C, 8, IY, W, { end: 9.5 }, ['C', 'D', 'D1']); st('slope', 'D1', C, -7.5, IY, W, null, ['C', 'D', 'D1']); st('slope', 'D1', C, -7.5, IY + 5.6, W);
    st('zigzag', 'D', C, -34.7, -40.3, E, null, ['D']); st('zigzag', 'C', C, -40, -24.6, E, null, ['C', 'D1']);
    st('round', 'C', C, 0, 0, N, { exit: 'left' }, ['C', 'D', 'D1']);
    st('parallel', 'D', C, -17.5, MB, W, { short: 1 }, ['D']); st('parallel', 'C', C, -34, MB, W, { short: 1 }, ['C']); st('parallel', 'D', C, -50, MB, W); st('parallel', 'D1', C, -48.5, MT, E, { short: 1 }, ['D1']);
    st('tpark', 'C', C, 28, MB, W, null, ['C', 'D1']); st('tpark', 'D', C, 19, MB, W, null, ['D']); st('tpark', 'C', C, 37.5, MT + 1, E);
    st('gears', 'D1', C, -49.4, 45.4, E, null, ['C', 'D', 'D1']); st('brake', 'D1', C, 57, 24, N, { run: 40 }, ['C', 'D', 'D1']); st('finish', 'D1', C, 35, IY, W, { n: 8 }, ['C', 'D', 'D1']);
    B.lines.push([[46, IY + 2.85], [-66, IY + 2.85]], [[-66, IY + 2.85], [-70, -56.6], [-71.6, -53], [-71.6, -34]], [[-9, 37.6], [-60, 37.6]], [[12, 38.4], [44, 38.4]], [[-60, 3.7], [-24, 3.7]], [[24, 3.7], [44, 3.7]], [[-46, 0.1], [-19, 0.1]], [[19, 0], [51, 0]], [[0, 19], [0, 39]]);

    /* --- motor bikes --- */
    C = CM; var e = V.course('eight', 'A'), P = e.path[0].p, n = P.length, th = Math.atan2(P[n - 1][1] - P[n - 4][1], P[n - 1][0] - P[n - 4][0]);
    st('eight', 'A', C, 0, -4, W - th, null, ['A']); st('mzig', 'A', C, -17, -9.4, W, null, ['A']); st('narrow', 'A', C, -53, -9.4, W, null, ['A']); st('mstop', 'A', C, -66, 6.5, E, null, ['A']);

    /* the arrows of page 4 that are not part of a measured drawing: [ground, x, y, direction] */
    [[CS, -40.5, -26, S], [CS, -36.7, -26, S], [CS, -40.5, 36, S], [CS, -36.7, 36, S], [CS, -30, 41, E], [CS, -20, 45.6, E], [CS, -17.2, -37, N], [CS, -27.3, -37, N], [CS, -8, -49.5, E], [CS, -1.75, -38, S], [CS, -1.75, -23, S], [CS, 1.8, -36, N], [CS, 1.8, -26, N], [CS, 6.2, -23, N], [CS, 14, -49, E], [CS, 21.4, -25, S], [CS, 21.4, -33, S], [CS, 25.4, -30, S], [CS, 24, -6, S], [CS, 20, -1.75, W], [CS, 20, 2, E], [CS, 20.8, 25, S], [CS, 25.2, 14, S], [CS, 20.8, 36, S], [CS, 12, 42.4, W], [CS, 5.8, 30, N], [CS, 1.8, 30, N], [CS, -1.75, 28, S], [CS, -1.75, 40, S], [CS, 12, 48.4, E], [CS, 30.2, 38, N], [CS, 30.2, 0, N], [CS, 30.2, -44, N], [CS, 8, -56.1, W], [CS, -24, -56.1, W],
      [CT, 40, -60.9, W], [CT, 40, -55.3, W], [CT, 0, -60.9, W], [CT, 0, -55.3, W], [CT, -56, -60.9, W], [CT, -56, -55.3, W], [CT, -75.6, -46, S], [CT, -69, -46, S], [CT, 46, -40, E], [CT, 46, -24.5, E], [CT, 49.3, -14, S], [CT, 36, -1.9, W], [CT, 24, -1.9, W], [CT, -1.75, 26, S], [CT, 1.75, 26, N], [CT, -10, 33.5, W], [CT, -30, 40, W], [CT, -50, 33.5, W], [CT, -69.6, 22, N], [CT, -56, 6.4, E], [CT, -28, 6.4, E], [CT, -30, -1.9, W], [CT, -60, -1.9, W], [CT, 30, 1.9, E], [CT, 34, 6.8, E], [CT, 50.2, 20, S], [CT, 40, 34, W], [CT, 10, 34, W], [CT, -77.4, 20, S], [CT, -62, 45.4, E], [CT, 30, 45.4, E], [CT, 57, 14, N], [CT, 57, -20, N], [CT, 57, -46, N]].forEach(function (q) { B.arrows.push([q[0][0] + q[1], q[0][1] + q[2], q[3]]); });
    /* yellow bars where nobody waits (the filled corners of the plan): [x1, y1, x2, y2] */
    B.hatch = [[CS, -34.2, -46.5, -31.7, -40.5], [CS, 23.6, -1, 27.2, 1], [CS, -1.2, -52.6, 1.2, -48.5], [CT, -81, -18.2, -74, -3.7], [CT, 48, -52, 53, -47], [CT, 49.6, -1.2, 53.2, 1.2], [CT, -1.8, 38, 1.8, 42]].map(function (q) { return [q[0][0] + q[1], q[0][1] + q[2], q[0][0] + q[3], q[0][1] + q[4]]; });
    /* the edge of the three grounds, and the road between them */
    B.edge = { truck: [-81, -64, 60, 48.6], sedan: [CS[0] - 42.8, -58.6, CS[0] + 32.6, 50.6], moto: [-76, 53, 28, 79] };
    B.pad = [-81, -76, 145, 80];
    B.gate = [[64.6, -76], 9];                                     /* the way in from the street: open at the top, between the two grounds, as on the plan */
    /* what stands on the islands and around: after photographs, places chosen by us. lamps [x, y, direction of the arms, 1 = on the ground beside] */
    [[CT, -50, -49.4, S], [CT, -24, -49.4, S], [CT, 2, -49.4, S], [CT, 28, -49.4, S], [CT, -50, -32.4, S], [CT, -22, -32.4, S], [CT, 8, -32.4, S], [CT, 34, -32.4, S], [CT, -64, -11, S], [CT, -34, -11, S], [CT, 32, -11, S], [CT, -30, 19, S], [CT, -58, 20, S], [CT, -10, 18, S], [CT, 11, 15, S], [CT, 33.6, 15, S], [CS, -33, -26, E], [CS, -33, 10, E], [CS, -22.3, -10, E], [CS, -22.3, 24, E], [CS, -8.4, -36, E], [CS, -8.4, -18, E], [CS, -8.4, 32, E], [CS, 14, -12, E], [CS, 14, -42.6, E], [CS, 12.5, 10, E], [CS, 13, 31, E]].forEach(function (q) { B.lamps.push([q[0][0] + q[1], q[0][1] + q[2], q[3]]); });
    [-62, -28, 6, 40].forEach(function (x) { B.lamps.push([x, -70, S], [x, 50.9, S]); }); [88, 120].forEach(function (x) { B.lamps.push([x, -66, S], [x, 53.6, S]); }); [-60, -20, 20, 60, 100, 136].forEach(function (x) { B.lamps.push([x, 81.4, S, 1]); });
    B.boxes = [[CT, 40, -49.4, S], [CT, 14, -49.4, S], [CT, -12, -49.4, N], [CT, -58, -49.4, N], [CT, 38, -32.4, S], [CT, -8, -32.4, N], [CT, -36, -32.4, S], [CT, -58, -32.4, N], [CT, 38.5, -11, E], [CT, -21, -8, E], [CT, -44, -15, N], [CT, -5.6, 22, E], [CT, -47, 28.6, S], [CT, -62.5, 24, W], [CT, 6, 24, W], [CT, 44.6, 20, E], [CS, -33, -36, W], [CS, -33, -8, W], [CS, -33, 22, W], [CS, -33, 34, W], [CS, -22.3, -30, E], [CS, -22.3, 6, W], [CS, -22.3, 34, E], [CS, -11.6, -26, W], [CS, -11.6, 36, W], [CS, 17.6, -25, E], [CS, 10.4, -21, W], [CS, 17.3, 24.7, E], [CS, 9.8, 23, W]].map(function (q) { return [q[0][0] + q[1], q[0][1] + q[2], q[3]]; });
    B.limits = [[42.4, -47.6, E], [40.4, -31.5, E], [CS[0] - 33, 34.6, S], [CS[0] - 22.3, 35.2, S]];
    [[-70, 51], [-46, 51], [-10, 51], [24, 51], [50, 51], [78, 54], [104, 54], [132, 54], [-70, -72], [-46, -68], [-14, -72], [20, -68], [50, -71], [84, -73], [110, -64], [138, -72]].forEach(function (q, i) { B.shrubs.push([q[0], q[1], i % 4 === 3 ? 3 : 1]); });
    B.wait = [96, -70]; B.board = [54, -69.5, 0.95];
    B.site = [['site_hall', 104, -86], ['site_tower', 79, -68], ['site_shed', 28, -86]];
    /* the strip between the grounds is a road; grass lies around the motor bike ground */
    B.islands.push({ id: 'g-1', k: 'grass', p: shape([[60, -56, 1], [61.2, -56, 1], [61.2, 52.6, 1], [20, 52.6, 2], [-81, 52.6], [-81, 49.2], [60, 49.2]]) }, { id: 'g-2', k: 'grass', p: shape([[67.8, -50, 0.6], [68.9, -50, 0.6], [68.9, 51.2], [144.6, 51.2], [144.6, 56], [67.8, 56]]) }, { id: 'g-3', k: 'grass', p: shape([[-81, -76], [58, -76, 4], [58, -65.4, 1], [-81, -65.4]]) }, { id: 'g-4', k: 'grass', p: shape([[71.5, -76, 4], [145, -76], [145, -60], [71.5, -60, 1]]) });
    B.stations.forEach(function (q) { if (q.c.slope) { var K = q.c.slope, w = q.c.wall; B.slopes.push({ T: q.T, s: K, w: w }); } });
    /* solid things for the wheels: every outline is a kerb; the slopes have walls */
    B.kerbs = B.islands.map(function (q) { return q.p.concat([q.p[0]]); }); var e2 = B.edge.truck; B.kerbs.push([[-81, -65.4], [-81, 49.2]], [[144.6, -60], [144.6, 51.2]]);
    B.solid = []; B.stations.forEach(function (q) { (q.c.solid || []).forEach(function (l) { B.solid.push(Yard.line(q.T, l)); }); });
    function post(x, y, r, h) { h = h || r; B.solid.push([[x - r, y - h], [x + r, y - h], [x + r, y + h], [x - r, y + h], [x - r, y - h]]); }
    B.lamps.forEach(function (q) { post(q[0], q[1], 0.12); }); B.boxes.forEach(function (q) { post(q[0], q[1], 0.15); }); B.limits.forEach(function (q) { post(q[0], q[1], 0.06); }); post(79, -68, 1.7); post(104, -87, 11.5, 5); post(28, -86, 5.5, 2.7); post(99.5, -70, 3.9, 1.7);
    var g = B.gate[0][0], w2 = B.gate[1] / 2, b = [B.pad[0] - 7.3, B.pad[1] - 19.3, B.pad[2] + 7.3, B.pad[3] + 7.3]; B.solid.push([[g - w2, b[1]], [b[0], b[1]], [b[0], b[3]], [b[2], b[3]], [b[2], b[1]], [g + w2, b[1]]], [[g - w2, b[1]], [g + w2, b[1]]]);
    B.box = B.kerbs.map(function (l) { var b = [1e9, 1e9, -1e9, -1e9]; l.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b; });
    return SITE = B;
  }
  function H(x, y) { var l = plan().slopes; for (var i = 0; i < l.length; i++) { var q = l[i], p = Yard.into(q.T, [x, y]), s = q.s, h = s.b * s.up; if (p[0] <= 0 || p[0] >= s.end || Math.abs(p[1]) > q.w + 0.25) continue; return p[0] < s.b ? p[0] * s.up : p[0] < s.top ? h : h * (1 - (p[0] - s.top) / (s.end - s.top)); } return 0; }

  /* ---------- the ways between the parts ---------- */
  /* through a roundabout, rear axle: in from a road and out by another one (roads: 0 south, 1 east, 2 north, 3 west), anticlockwise */
  function through(C, a, b, v) {
    var lx = v.wb > 3.5 ? 1.45 : 1.75, Ro = 12, Ri = 7, R = (Ri + Ro) / 2 - v.wb * v.wb / ((v.wb > 3.5 ? 6 : 4) * Ri), q = v.wb > 3.5 ? 17 : 6.5, ey = Math.sqrt((R + q) * (R + q) - (lx + q) * (lx + q)), b0 = Math.atan2(ey, lx + q), k = (b - a + 4) % 4;
    var go = arc(lx + q, ey, q, PI, PI + b0), out = turn(arc(lx + q, -ey, q, PI - b0, PI), PI - k * PI / 2), from = b0, to = -b0 + PI - k * PI / 2; if (to > from) to -= 2 * PI;
    return move(turn([[lx, 20]].concat(go, arc(0, 0, R, from, to).slice(1, -1), out, turn([[lx, -20]], PI - k * PI / 2)), -a * PI / 2), C);
  }
  /* the corners of the way after each part, page 4 followed arrow by arrow; 'R' + two roads = through the roundabout */
  function legs(cat, v) {
    var c = CS, t = CT, m = CM, P = function (C, x, y) { return [C[0] + x, C[1] + y]; };
    if (cat === 'A') return { mzig: [], narrow: [P(m, -82, -9.4), P(m, -82, 6.5)], eight: [] };
    if (cat === 'B' || cat === 'BA') return { start: [], slope: [P(c, -40.5, 45.8), P(c, -17.2, 45.8)], zigzag: [P(c, -17.2, -50), P(c, -1.75, -50)], round: [P(c, 20.11, 1.75)],
      parallel: [P(c, 20.11, 42.4), P(c, 1.75, 42.4), ['R', 0, 2], P(c, 1.75, -20.2), P(c, 6.16, -24)], tpark: [P(c, 6.16, -50), P(c, 25.2, -50), P(c, 25.2, -8), P(c, 22, -1.75), ['R', 1, 0], P(c, -1.75, 48.3), P(c, 30.2, 48.3)], gears: [P(c, 30.2, -56.1)], brake: [P(c, -40.5, -56.1)] };
    var y = cat === 'D' ? -40.3 : -24.6, p = 30 - V.course('parallel', cat).start.y, q = 30 - V.course('tpark', cat).start.y, top = 9 + V.course('parallel', cat).start.y, D1 = cat === 'D1';
    return { start: [], slope: [P(t, -76.2, -60.9), P(t, -76.2, y)], zigzag: [P(t, 49.4, y), P(t, 49.4, -1.75)], round: D1 ? [P(t, -1.75, 36), P(t, -69.6, 36), P(t, -69.6, top)] : [P(t, -1.75, p)],
      parallel: (D1 ? [] : [P(t, -69.6, p), P(t, -69.6, 5)]).concat([P(t, -32.5, D1 ? top : 5), P(t, -20.6, 1.75), ['R', 3, 1], P(t, 50.2, 1.75), P(t, 50.2, q)]), tpark: [P(t, 1.75, q), ['R', 0, 3], P(t, -77.4, -1.75), P(t, -77.4, 45.4)], gears: [P(t, 57, 45.4)], brake: [P(t, 57, -60.9)] };
  }
  /* a line through corners, each rounded as widely as there is room, up to R */
  function round(p, R) {
    var o = [p[0]], n = p.length, i, d = [], T = [], A = []; for (i = 1; i < n; i++) d.push(hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    for (i = 1; i < n - 1; i++) { var h1 = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), h2 = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]), t = h2 - h1; while (t > PI) t -= 2 * PI; while (t < -PI) t += 2 * PI; A[i] = [h1, t]; T[i] = Math.abs(t) < 0.02 ? 0 : Math.tan(Math.abs(t) / 2); }
    for (i = 1; i < n - 1; i++) { if (!T[i]) { o.push(p[i]); continue; } var r = Math.min(R, d[i - 1] / (T[i] + (T[i - 1] || 0)) * 0.98, d[i] / (T[i] + (T[i + 1] || 0)) * 0.98), k = r * T[i], g = A[i][1] < 0 ? -1 : 1, u = [Math.cos(A[i][0]), Math.sin(A[i][0])], s = [p[i][0] - u[0] * k, p[i][1] - u[1] * k], c = [s[0] - u[1] * r * g, s[1] + u[0] * r * g], a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); o = o.concat(arc(c[0], c[1], r, a0, a0 + A[i][1])); }
    o.push(p[n - 1]); return o;
  }
  function join(pts, C, v, R) {                                                 /* corners before and after a roundabout are rounded apart, the circle is taken as it is */
    var o = [], run = [pts[0]]; for (var i = 1; i < pts.length; i++) { var q = pts[i]; if (q[0] === 'R') { var c = through(C, q[1], q[2], v); run.push(c[0]); o = o.concat(round(run, R), c.slice(1, -1)); run = [c[c.length - 1]]; } else run.push(q); } return Yard.dense(o.concat(round(run, R)));
  }
  /* where the last leg of a part may be left, in its own measures */
  var LEAVE = { start: function (c, v) { return 9.7 - v.wb - v.fo; }, slope: function (c) { return c.slope.end + 0.8; }, zigzag: function (c, v) { return 3 * c.size + v.ro + 1; }, parallel: function (c, v) { return c.end - v.wb + 0.3; }, tpark: function (c, v) { return c.end - v.wb + 0.3; }, gears: function () { return 65.3; }, brake: function () { return 40; }, mzig: function () { return 27; }, narrow: function () { return 21; } };
  function route(cat) {
    var B = plan(), v = V.VEH[V.OF[cat]], moto = v.moto, C = moto ? CM : cat === 'B' || cat === 'BA' ? CS : CT, ids = V.parts.filter(function (i) { return V.fits(i, cat); }), Y = { cat: cat, site: B, st: [], ways: [], strips: [], signs: [], H: H, solid: B.solid, pad: B.pad.slice(), slope: moto ? null : 1 }, R = moto ? 3.4 : Math.max(6, v.rmin * 1.45), L = legs(cat, v);
    ids.forEach(function (id) {
      var q = B.stations.filter(function (s) { return s.id === id && s.use.indexOf(cat) >= 0; })[0], c = V.course(id, cat, q.o); c.size = c.arrows && c.arrows[1] ? c.arrows[1][0] - c.arrows[0][0] : 0;
      c.lines = c.lines.filter(function (l) { return l.k !== 'kerb' && (l.f || l.k || moto); }); if (id === 'round') c.lines = [];
      var p = c.path[c.path.length - 1].p, x = LEAVE[id] && LEAVE[id](c, v), e; if (id === 'round') { var far = 12 + v.L * 0.6 + 0.4; e = p.filter(function (z) { return hyp(z[0], z[1]) < far || z[0] > -8; }).slice(-1)[0]; } else e = x == null ? p[p.length - 1] : p.filter(function (z) { return z[0] <= x; }).slice(-1)[0];
      Y.st.push({ id: id, c: c, T: q.T, end: e });
    });
    for (var i = 0; i + 1 < Y.st.length; i++) {
      var a = Y.st[i], b = Y.st[i + 1], s = b.c.start, p0 = Yard.out(a.T, a.end), p1 = Yard.out(b.T, [s.x, s.y]), w = join([p0].concat(L[a.id] || [], [p1]), C, v, R), l = a.c.path[a.c.path.length - 1].p, k = l.length - 1; while (k > 0 && hyp(l[k][0] - a.end[0], l[k][1] - a.end[1]) > 0.31) k--;
      Y.ways.push({ p: w, turn: (L[a.id] || []).length > 0, lead: Yard.line(a.T, l.slice(Math.max(0, k - 60), k + 1)) });
    }
    var bx = [1e9, 1e9, -1e9, -1e9]; Y.ways.forEach(function (q) { q.p.forEach(function (p) { bx[0] = Math.min(bx[0], p[0] - 4); bx[1] = Math.min(bx[1], p[1] - 4); bx[2] = Math.max(bx[2], p[0] + 4); bx[3] = Math.max(bx[3], p[1] + 4); }); }); Y.st.forEach(function (q) { q.c.path.forEach(function (l) { Yard.line(q.T, l.p.filter(function (z, i) { return i % 9 === 0; })).forEach(function (p) { if (q.id === 'round' || q.id === 'brake' || q.id === 'slope' || q.id === 'zigzag' || q.id === 'gears') return; bx[0] = Math.min(bx[0], p[0] - 4); bx[1] = Math.min(bx[1], p[1] - 4); bx[2] = Math.max(bx[2], p[0] + 4); bx[3] = Math.max(bx[3], p[1] + 4); }); }); }); Y.view = bx;
    /* where the officer stands: on an island beside the start, the roundabout, the parking and the end */
    Y.spots = moto ? [[C[0] + 12.5, C[1] + 6, -2.4], [C[0] - 30, C[1] - 5, N], [C[0] - 60, C[1] - 1.5, N], [C[0] - 20, C[1] + 2.4, S]] : C === CS ? [[C[0] - 33, C[1] - 14, W], [C[0] - 9, C[1] + 4 - 24, E], [C[0] + 13, C[1] + 9, E], [C[0] - 33, C[1] - 37.6, W]] : [[4, -51.2, N], [20, -8, S], [-30, 14, S], [18, -51.2, N]];
    Y.spots.push([60.6, 30, 0.9], [52, 50.9, 1.3]); Y.spot = function (i, id) { return i < 0 ? id === 'bends' ? 5 : id === 'hill' ? 0 : 4 : moto ? i : i < 2 ? 0 : i < 4 ? 1 : i < 7 ? 2 : 3; };
    /* only what stands near a part or a way can be touched there */
    function near(bb) { return B.kerbs.filter(function (l, i) { var k = B.box[i]; return k[0] < bb[2] && k[2] > bb[0] && k[1] < bb[3] && k[3] > bb[1]; }); }
    Y.kerbsNear = near; Y.kerbs = near([bx[0] - 6, bx[1] - 6, bx[2] + 6, bx[3] + 6]);
    Y.settle = function (q) { var b = [1e9, 1e9, -1e9, -1e9]; q.c.path.forEach(function (l) { Yard.line(q.T, l.p).forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); }); b = [b[0] - 14, b[1] - 14, b[2] + 14, b[3] + 14]; q.c.kerbs = near(b).map(function (l) { return l.map(function (p) { return Yard.into(q.T, p); }); }); q.c.solid = B.solid.map(function (l) { return l.map(function (p) { return Yard.into(q.T, p); }); }); return q; }; Y.st.forEach(Y.settle);
    Y.lines = []; Y.st.forEach(function (q) { q.c.lines.forEach(function (l) { Y.lines.push({ p: Yard.line(q.T, l.p), k: l.k }); }); }); Yard.fresh(Y);
    return Y;
  }
  /* one exercise alone, on the same ground: a part of the examination in its own place; a training exercise (ours, not in the booklet) on the road
     between the grounds, the bends beside the motor bikes, the hill on the second slope */
  function spot(Y, id) {
    for (var i = 0; i < Y.st.length; i++) if (Y.st[i].id === id) return Y.st[i]; Y.more = Y.more || {}; if (Y.more[id]) return Y.more[id];
    var c = V.course(id, Y.cat, { n: 120 }), car = V.VEH[V.OF[Y.cat]].wb < 3.5, T = id === 'hill' ? car ? { x: CS[0] - 36.7, y: -0.4, a: S } : { x: -7.5, y: -55.3, a: W } : id === 'bends' ? { x: 42, y: 67, a: E } : id === 'back' ? { x: 64.4, y: 14, a: N } : { x: 64.4, y: id === 'shift' ? 52 : 46, a: N };
    return Y.more[id] = Y.settle({ id: id, c: c, T: T, own: id !== 'hill' });
  }
  /* the way of a category as plain data: where it begins and ends, every part and every way between two parts in order */
  function sheet(cat) {
    var Y = route(cat), o = { id: 'busanza-' + cat, cat: cat, vehicle: V.OF[cat], steps: [] }, h = function (p, i) { var a = p[Math.max(0, i - 1)], b = p[Math.max(1, i)] || a; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    Y.st.forEach(function (q, i) {
      q.c.path.forEach(function (l, n) { var p = Yard.line(q.T, l.p); o.steps.push({ part: q.id, kind: 'manoeuvre', leg: n, move: l.rev ? 'reverse' : 'forward', from: p[0], to: p[p.length - 1], heading: l.rev ? h(p, 1) + PI : h(p, 1), way: p, zone: q.c.zone || null, judged: 'practical-exam.json: ' + q.id, done: 'course.check' }); });
      if (Y.ways[i]) { var w = Y.ways[i].p; o.steps.push({ part: Y.st[i + 1].id, kind: 'way', move: 'forward', from: w[0], to: w[w.length - 1], heading: h(w, 1), way: w, judged: 'c.skip, note.way', done: 'Yard.link' }); }
    });
    o.start = o.steps[0].from; o.end = o.steps[o.steps.length - 1].to; return o;
  }
  Yard.build = route; Yard.spot = spot;
  /* what is measured, what is read off the drawing, what is ours: shown in the app with the plan */
  var SURE = {
    doc: ['Ingano ya buri gice cy’ikizamini n’uko bikurikirana (urupapuro rwa 9–28 rw’igitabo).', 'The size of every part of the examination and their order (pages 9 to 28 of the booklet).', 'Les dimensions de chaque épreuve et leur ordre (pages 9 à 28 du livret).'],
    plan: ['Uko ibibuga bitatu, amayira, ibirwa n’utwambi bipanze (igishushanyo cyo ku rupapuro rwa 4).', 'How the three grounds, the lanes, the islands and the arrows lie (drawing on page 4).', 'La disposition des trois pistes, des voies, des îlots et des flèches (dessin de la page 4).'],
    own: ['Ubugari bw’amayira ahuza ibice, inyubako, ibiti, amatara n’aho umupolisi ahagarara ni ikigereranyo cyacu.', 'The width of the connecting lanes, the buildings, trees, lamps and the place of the officer are our estimate.', 'La largeur des voies de liaison, les bâtiments, les arbres, les lampadaires et la place de l’agent sont notre estimation.']
  };
  return { plan: plan, spot: spot, sheet: sheet, route: route, build: route, H: H, through: through, SURE: SURE, CT: CT, CS: CS, CM: CM };
});
