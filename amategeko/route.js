/* route.js: the way from one place of the Kigali drive to another, and the map it is chosen on. No page and no vehicle in here:
   the first half is only sums (works in node too), the second half draws on a canvas it is given.
     Route.PLACES                     known places [metres of the world], Route.AREAS their parts of town
     Route.plan(W, from, to, o)       W world.js map; from {x, y, h} or a place without h; to {x, y}
                                      -> {legs: [{e, k, s0, s1}], len, pts: [[x, y, s]], steps: [{at, kind, exit, turn, name, x, y}], start, end, roads} or null
     Route.follow(route, v)           v {x, y, h, v, t} -> {route, s, left, step, dist, off, again, arrived, say: [kind, step]}
     Route.Chart(canvas, W, o)        the map itself: drag, pinch, wheel, buttons, keys, tap
   k = 1: along the line of the edge, -1: against it. The rules: one-way roads only their way, no road that is closed to the drive (e.out),
   right-hand traffic, turning round on the spot only where the road ends. The way is OUR choice on the open map, not a real navigation service. */
(function (f) { var R = f(); if (typeof module === 'object') module.exports = R; else window.Route = R; })(function () {
  'use strict';
  var PI = Math.PI, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  var AREAS = [['kim', ['Kimihurura na KCC', 'Kimihurura and KCC', 'Kimihurura et KCC']], ['gis', ['Gishushu', 'Gishushu', 'Gishushu']], ['kis', ['Kisimenti', 'Kisimenti', 'Kisimenti']], ['rem', ['Remera na Giporoso', 'Remera and Giporoso', 'Remera et Giporoso']], ['tra', ['Aho kwitoreza', 'Training stops', 'Arrêts d’entraînement']]];
  /* r: how important its name is on the map (1 first) */
  var PLACES = [
    { id: 'p-heights', x: -792, y: -230, a: 'kim', r: 1, t: ['Kigali Heights', 'Kigali Heights', 'Kigali Heights'] },
    { id: 'p-kcc', x: -678, y: -18, a: 'kim', r: 1, t: ['Kigali Convention Centre', 'Kigali Convention Centre', 'Kigali Convention Centre'], s: 'Convention Centre' },
    { id: 'p-radisson', x: -808, y: -17, a: 'kim', r: 3, t: ['Radisson Blu', 'Radisson Blu', 'Radisson Blu'] },
    { id: 'p-kabindi', x: -1680, y: -418, a: 'kim', r: 2, t: ['Amasangano ya Kimihurura (Ku Kabindi)', 'Kimihurura crossing (Ku Kabindi)', 'Carrefour de Kimihurura (Ku Kabindi)'], s: 'Ku Kabindi' },
    { id: 'p-gishushu', x: 215, y: -158, a: 'gis', r: 1, t: ['Amasangano ya Gishushu', 'Gishushu junction', 'Carrefour de Gishushu'], s: 'Gishushu' },
    { id: 'p-parliament', x: -137, y: -270, a: 'gis', r: 2, t: ['Inteko Ishinga Amategeko', 'Parliament', 'Parlement'] },
    { id: 'p-simba', x: -200, y: -115, a: 'gis', r: 3, t: ['Simba Supermarket', 'Simba Supermarket', 'Simba Supermarket'], s: 'Simba' },
    { id: 'p-kisimenti', x: 1001, y: 520, a: 'kis', r: 1, t: ['Kisimenti', 'Kisimenti', 'Kisimenti'] },
    { id: 'p-stadium', x: 1605, y: 26, a: 'rem', r: 1, t: ['Sitade Amahoro', 'Amahoro Stadium', 'Stade Amahoro'] },
    { id: 'p-arena', x: 1738, y: -179, a: 'rem', r: 2, t: ['BK Arena', 'BK Arena', 'BK Arena'] },
    { id: 'p-giporoso', x: 2263, y: 690, a: 'rem', r: 1, t: ['Giporoso, Remera', 'Giporoso, Remera', 'Giporoso, Remera'], s: 'Giporoso' }];

  /* ---------- the graph ---------- */
  function may(e, k) { return !e.out && !(e.ow && k < 0); }
  function begin(e, k) { return k > 0 ? e.a : e.b; }
  function finish(e, k) { return k > 0 ? e.b : e.a; }
  /* where one can go on after edge e in direction k: [[edge, direction]]; the same road back only at its end */
  function after(W, e, k, turn) {
    var n = finish(e, k), l = []; W.nodes[n].e.forEach(function (f) { [1, -1].forEach(function (d) { if (begin(f, d) === n && may(f, d) && !(f === e && d === -k) && !l.some(function (q) { return q[0] === f && q[1] === d; })) l.push([f, d]); }); });
    if ((!l.length || turn) && may(e, -k)) l.push([e, -k]); return l;
  }
  /* the real roundabouts: edges marked as a ring that also close into one */
  function rings(W) {
    if (W.rings) return W.rings; var R = W.rings = {}, l = W.edges.filter(function (e) { return e.ring; });
    l.forEach(function (e) { var seen = {}, q = [e.b], n; while (q.length) { n = q.pop(); if (n === e.a) { R[e.n] = 1; return; } if (seen[n]) continue; seen[n] = 1; l.forEach(function (f) { if (f.a === n) q.push(f.b); }); } }); return R;
  }
  /* the nearest road that may be used, however far it is. o.start: a piece long enough to stand on; o.place: rather a street than a car park */
  function snap(W, x, y, o) {
    o = o || {}; var R = rings(W), far = [90, 250, 800, 3000, 12000, 1e6], best, bd, all, i;
    /* first close by, then wider, until nothing outside can be nearer */
    for (i = 0; i < far.length; i++) { best = null; bd = 1e9; all = []; W.near(x, y, far[i]).forEach(look); if (best && bd + (o.sides || 0) <= far[i]) break; }
    function look(e) { var mine = null, md = 1e9;
      if (e.out || R[e.n] || o.start && e.L < 34 || o.start && !e.paved && o.place) return; var z = o.place ? (e.c === 7 ? 90 : 0) + (e.paved ? 0 : 40) + (e.L < 30 ? 25 : 0) : 0;
      for (var i = 1; i < e.p.length; i++) { var a = e.p[i - 1], b = e.p[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy; if (!n) continue; var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)), d = hyp(x - a[0] - dx * t, y - a[1] - dy * t); if (d + z < md) { md = d + z; mine = { e: e, s: e.s[i - 1] + t * Math.sqrt(n), off: d, z: md }; } }
      if (mine) all.push(mine); if (md < bd) { bd = md; best = mine; }
    } if (!o.sides) return best;
    /* the other carriageway of a divided road is as good: one stops on the side one comes from */
    return best && [best].concat(all.filter(function (q) { return q !== best && q.e.ow && best.e.ow && q.z < bd + o.sides && q.e.c === best.e.c; }).sort(function (a, b) { return a.z - b.z; }).slice(0, 5));
  }
  function side(p) { return p.id && p.id.slice(0, 2) === 'p-' ? 55 : 24; }
  /* standing in the lane of edge e at s, looking along k: the middle of the vehicle */
  function pose(W, e, k, s) { var p = W.on(e, s, e.ow ? Math.max(0, e.w / 2 - 1.75) : k * (e.w / 4 + 0.25)); return { x: p.x, y: p.y, h: norm(p.h + (k < 0 ? PI : 0)), e: e, k: k, s: s }; }
  function clampS(e, s, a, b) { return e.L < a + b + 4 ? e.L / 2 : Math.max(a, Math.min(e.L - b, s)); }
  /* a place to start from: in the lane, away from the junction; both directions where the road has two, both sides of a divided one */
  function starts(W, p) { var o = []; (snap(W, p.x, p.y, { start: 1, place: p.id, sides: side(p) }) || []).forEach(function (q) { var s = clampS(q.e, q.s, 12, 16); [1, -1].forEach(function (k) { if (may(q.e, k)) o.push(pose(W, q.e, k, s)); }); }); return o; }

  /* ---------- planning ---------- */
  var COST = [1, 1, 1.03, 1.1, 1.45, 1.5, 1.8, 2.4];       /* people keep to the large roads; a way over earth is taken only when the paved one is much longer */
  function rate(e) { return (COST[e.c] || 1.3) + (e.paved ? 0 : 1.3); }
  /* the direction of travel at the end (z 1) or at the beginning (0) of a leg, over its last metres */
  function dir(W, e, k, z) { var m = Math.min(9, e.L * 0.8), at = (z ? 1 : 0) === (k > 0 ? 1 : 0) ? e.L : 0, o = at ? e.L - m : m, a = W.on(e, z ? o : at), b = W.on(e, z ? at : o); return Math.atan2(b.y - a.y, b.x - a.x); }
  function bend(W, a, b) { return norm(dir(W, b[0], b[1], 0) - dir(W, a[0], a[1], 1)); }
  function search(W, from, to, turn) {
    var H = [], best = {}, done = {}, prev = {}, key = function (e, k) { return e.n * 2 + (k > 0 ? 1 : 0); }, R = rings(W), g1 = W.on(to[0].e, to[0].s), wide = to.length > 1 ? 140 : 0, n = 0;
    function push(q) { var i = H.length; H.push(q); while (i) { var p = (i - 1) >> 1; if (H[p].f <= H[i].f) break; var t = H[p]; H[p] = H[i]; H[i] = t; i = p; } }
    function pop() { var r = H[0], q = H.pop(); if (H.length) { H[0] = q; for (var i = 0; ;) { var a = 2 * i + 1, b = a + 1, m = i; if (a < H.length && H[a].f < H[m].f) m = a; if (b < H.length && H[b].f < H[m].f) m = b; if (m === i) break; var t = H[m]; H[m] = H[i]; H[i] = t; i = m; } } return r; }
    function far(e, k) { var p = W.nodes[begin(e, k)].p; return Math.max(0, hyp(p[0] - g1.x, p[1] - g1.y) - wide); }
    function goal(e, k, s, g, was) { to.forEach(function (T, i) { if (e !== T.e) return; var d = (T.s - s) * k; if (d < 0) return; d = g + d * rate(e) + i * 6; push({ f: d, g: d, end: 1, was: was, T: T }); }); }
    function spread(e, k, g, was) {
      after(W, e, k, turn).forEach(function (q) {
        var a = Math.abs(bend(W, [e, k], q)), ring = R[e.n] || R[q[0].n], z = q[0] === e ? 700 : ring ? 2 : W.nodes[finish(e, k)].e.length < 3 ? 0 : 4 + (a > 0.7 ? bend(W, [e, k], q) < 0 ? 38 : 20 : 0) + (a > 2.3 ? 160 : 0), i = key(q[0], q[1]), c = g + z;
        if (done[i] || best[i] <= c) return; best[i] = c; prev[i] = was; push({ f: c + far(q[0], q[1]), g: c, e: q[0], k: q[1], i: i });
      });
    }
    from.forEach(function (p, i) { var c = i * 0.01, id = 's' + i; goal(p.e, p.k, p.s, c, id); spread(p.e, p.k, c + rate(p.e) * (p.k > 0 ? p.e.L - p.s : p.s), id); });
    while (H.length && n++ < 3e5) {
      var q = pop(); if (q.end) { var l = [], w = q.was; while (typeof w === 'number') { l.unshift({ e: W.edges[w >> 1], k: w & 1 ? 1 : -1 }); w = prev[w]; } var p = from[+w.slice(1)]; l.unshift({ e: p.e, k: p.k }); return { legs: l, from: p, T: q.T, cost: q.g }; }
      if (done[q.i]) continue; done[q.i] = 1; goal(q.e, q.k, q.k > 0 ? 0 : q.e.L, q.g, q.i); spread(q.e, q.k, q.g + rate(q.e) * q.e.L, q.i);
    }
    return null;
  }
  function plan(W, from, to) {
    if (W && W.get) W = W.get(); if (!W || !from || !to) return null; var S, T = snap(W, to.x, to.y, { place: to.id, sides: side(to) }), q; if (!T) return null; T = T.map(function (t) { return { e: t.e, s: clampS(t.e, t.s, 20, 20) }; });
    if (from.h == null) S = starts(W, from); else {
      /* the vehicle as it stands: the road under it in the direction it looks, else the nearest one */
      q = W.nearest(from.x, from.y, from.h, function (e) { return !e.out; }) || snap(W, from.x, from.y); var k = q.e.ow || Math.cos(from.h - (q.h == null ? W.on(q.e, q.s).h : q.h)) >= 0 ? 1 : -1; S = [{ e: q.e, k: k, s: q.s, x: from.x, y: from.y, h: from.h }];
    }
    var r = search(W, S, T) || search(W, S, T, 1); if (!r) return null; return build(W, r, r.T, from.h == null, to);
  }
  function build(W, r, T, own, to) {
    var l = r.legs, P = [], len = 0, i; l.forEach(function (q, j) { q.s0 = j ? (q.k > 0 ? 0 : q.e.L) : r.from.s; q.s1 = j === l.length - 1 ? T.s : q.k > 0 ? q.e.L : 0; q.at = len; len += Math.abs(q.s1 - q.s0); });
    function put(x, y) { var p = P[P.length - 1], d = p ? hyp(p[0] - x, p[1] - y) : 0; if (!p || d > 0.05) P.push([x, y, p ? p[2] + d : 0]); }
    l.forEach(function (q) { var e = q.e, a = W.on(e, q.s0), b = W.on(e, q.s1); put(a.x, a.y); if (q.k > 0) { for (i = 0; i < e.p.length; i++) if (e.s[i] > q.s0 && e.s[i] < q.s1) put(e.p[i][0], e.p[i][1]); } else for (i = e.p.length - 1; i >= 0; i--) if (e.s[i] < q.s0 && e.s[i] > q.s1) put(e.p[i][0], e.p[i][1]); put(b.x, b.y); });
    var z = P[P.length - 1], f = pose(W, l[0].e, l[0].k, l[0].s0), end = pose(W, T.e, l[l.length - 1].k, T.s), by = {}, roads;
    l.forEach(function (q) { var n = q.e.name; if (n) by[n] = (by[n] || 0) + Math.abs(q.s1 - q.s0); }); roads = Object.keys(by).filter(function (n) { return by[n] > Math.min(250, len * 0.12); }).sort(function (a, b) { return by[b] - by[a]; }).slice(0, 4); roads = Object.keys(by).filter(function (n) { return roads.indexOf(n) >= 0; });
    return { W: W, legs: l, len: z[2], pts: P, steps: steps(W, l), start: { x: own ? f.x : r.from.x, y: own ? f.y : r.from.y, h: own ? f.h : r.from.h, e: f.e }, end: { x: end.x, y: end.y, h: end.h, e: T.e, s: T.s, mx: z[0], my: z[1] }, to: to, roads: roads, by: by };
  }
  /* what has to be said on the way. Only where there is a choice; junctions of two carriageways, a few metres of road between them, are one turn */
  function steps(W, l) {
    var R = rings(W), o = [], i = 0, j; function heads(q, z) { return dir(W, q.e, q.k, z); }
    function name(from) { for (var m = from; m < l.length && m < from + 5; m++) { if (l[m].e.name) return l[m].e.name; if (l[m].e.L > 40) break; } return ''; }
    while (i < l.length - 1) {
      var a = l[i], b = l[i + 1];
      if (!R[a.e.n] && R[b.e.n]) {
        var n = 0, h0 = heads(a, 1), sum = 0; for (j = i + 1; j < l.length && R[l[j].e.n]; j++) { if (after(W, l[j].e, l[j].k).some(function (q) { return !R[q[0].n]; }) || W.nodes[finish(l[j].e, l[j].k)].e.some(function (f) { return f.out && !(f.ow && f.b === finish(l[j].e, l[j].k)); })) n++; }
        if (j < l.length) sum = norm(heads(l[j], 0) - h0); o.push({ at: b.at, kind: 'ring', exit: Math.max(1, n), turn: sum, name: name(j), leg: i + 1, to: l[j] ? l[j].at : b.at }); i = j; continue;
      }
      if (R[a.e.n]) { i++; continue; }
      /* a run of short pieces is taken together */
      for (j = i + 1; j < l.length - 1 && l[j].e.L < 24 && !R[l[j].e.n] && !R[l[j + 1].e.n]; j++); var z = 0, choice = 0, near = 9, worst = 0, at = b.at, u = 0, same;
      for (var m = i; m < j; m++) { var t = norm(heads(l[m + 1], 0) - heads(l[m], 1)); z += t; if (m > i) z += norm(heads(l[m], 1) - heads(l[m], 0)); if (l[m + 1].e === l[m].e) u = 1; if (Math.abs(t) > worst + 0.1) { worst = Math.abs(t); at = l[m + 1].at; }
        after(W, l[m].e, l[m].k).forEach(function (q) { if (q[0] === l[m + 1].e && q[1] === l[m + 1].k) return; choice++; if (q[0].c <= Math.max(3, l[m + 1].e.c)) near = Math.min(near, Math.abs(bend(W, [l[m].e, l[m].k], q)) - Math.abs(t)); }); }
      var A = Math.abs(z), k = u || A > 2.62 ? 'uturn' : A > 0.79 ? z < 0 ? 'left' : 'right' : A > 0.4 ? z < 0 ? 'slightL' : 'slightR' : 'straight'; same = a.e.name && a.e.name === l[j].e.name && a.e.c === l[j].e.c;
      /* the road goes on by itself: nothing to say, unless another one of its kind lies as straight ahead */
      if (choice && (k !== 'straight' && !(same && A < 0.79 && near > 0.2) || k === 'straight' && near < 0.12 && !same) || u) o.push({ at: at, kind: k, turn: z, name: name(j), leg: j });
      i = j;
    }
    o.forEach(function (q) { var p = l.find(function (x) { return x.at >= q.at - 0.01; }) || l[l.length - 1], w = W.nodes[begin(p.e, p.k)].p; q.x = w[0]; q.y = w[1]; }); return o;
  }

  /* ---------- on the way ---------- */
  function project(P, x, y, s, a, b) { var best = null, bd = 1e9; for (var i = 1; i < P.length; i++) { var p = P[i - 1], q = P[i]; if (q[2] < s - a || p[2] > s + b) continue; var dx = q[0] - p[0], dy = q[1] - p[1], n = dx * dx + dy * dy; if (!n) continue; var t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / n)), d = hyp(x - p[0] - dx * t, y - p[1] - dy * t); if (d < bd - 0.01) { bd = d; best = { s: p[2] + t * Math.sqrt(n), d: d, h: Math.atan2(dy, dx) }; } } return best; }
  function leg(r, s) { var l = r.legs, i = 0; while (i < l.length - 1 && l[i + 1].at <= s) i++; return l[i]; }
  function follow(r, v) {
    var F = r.f || (r.f = { s: 0, t: v.t, bad: 0, told: {} }), dt = Math.max(0, Math.min(1, v.t - F.t)), W = r.W, q = project(r.pts, v.x, v.y, F.s, 25, 70 + Math.abs(v.v) * 2), out = { route: r, again: false, arrived: false, say: null }, e; F.t = v.t;
    e = leg(r, F.s).e; var lost = !q || q.d > 25, stray = !lost && Math.abs(v.v) > 0.6 && (q.d > e.w / 2 + 3 || v.v > 0 && Math.cos(v.h - q.h) < -0.4 && !e.ow); F.bad = lost || stray ? F.bad + dt : 0;
    /* another road, not only the edge of ours */
    if (!lost && q.d <= 25) { if (!stray || q.s > F.s) F.s = q.s; }
    var end = r.end, close = Math.min(hyp(v.x - end.x, v.y - end.y), hyp(v.x - end.mx, v.y - end.my)); out.off = F.bad > 0;
    if (close < 18 && r.len - F.s < 40 && Math.abs(v.v) < 5 / 3.6) { out.arrived = true; }
    else if (F.bad > (lost ? 0.8 : 3) && !(F.wait > v.t)) { var n = plan(W, { x: v.x, y: v.y, h: v.h }, r.to); if (n) { n.f = { s: 0, t: v.t, bad: 0, told: {}, wait: v.t + 6, n: (F.n || 0) + 1 }; out.route = r = n; out.again = true; F = n.f; } else F.wait = v.t + 6; }
    out.s = F.s; out.left = Math.max(0, r.len - F.s); var i = 0; while (i < r.steps.length && (r.steps[i].to || r.steps[i].at) < F.s + 1) i++; var st = r.steps[i] || null; out.i = i; out.step = st; out.dist = st ? Math.max(0, st.at - F.s) : out.left; out.next = r.steps[i + 1] && st && r.steps[i + 1].at - (st.to || st.at) < 70 ? r.steps[i + 1] : null;
    /* about 150 m before, and again at 40 m. Close together: only the second one */
    if (!out.arrived) { var T = F.told, d = out.dist, k = st ? i : 'end'; if (d <= 45 && !(T[k] & 2) && !(st && st.at < F.s - 3)) { T[k] = 3; out.say = ['near', st]; } else if (d <= 155 && d > 60 && !T[k]) { T[k] = 1; out.say = ['far', st]; } }
    return out;
  }
  /* metres as a driver reads them: 1.2 km, 350 m, 40 m */
  function metres(d) { return d >= 950 ? [(d / 1000).toFixed(d < 9950 ? 1 : 0), 'km'] : [String(d > 300 ? Math.round(d / 50) * 50 : d > 60 ? Math.round(d / 10) * 10 : Math.max(0, Math.round(d / 5) * 5)), 'm']; }
  /* the arrow of a turn as an SVG path in a square of 48: a grey stem from below, turned to where the road goes */
  function arrow(st) {
    if (!st) return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4a14 14 0 0 0-14 14c0 10 14 26 14 26s14-16 14-26A14 14 0 0 0 24 4m0 19a5.500 5.500 0 1 1 0-11 5.500 5.500 0 0 1 0 11" fill="currentColor"/></svg>';
    var k = st.kind, a = { left: -PI / 2, right: PI / 2, slightL: -PI / 4, slightR: PI / 4, straight: 0 }[k], S = 'fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"', T = function (x, y, h) { var c = Math.cos(h), s = Math.sin(h), p = function (u, w) { return (x + u * c - w * s).toFixed(1) + ' ' + (y + u * s + w * c).toFixed(1); }; return '<path d="M' + p(8, 0) + 'L' + p(-3, -8) + 'L' + p(-3, 8) + 'Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'; }, b = '';
    if (k === 'uturn') b = '<path d="M33 44V19a10 10 0 0 0-20 0V28" ' + S + '/>' + T(13, 30, PI / 2);
    else if (k === 'ring') { var h = st.turn - PI / 2, big = norm(PI / 2 - h), d = 'M24 46V33', n = 16; if (big < 0.3) big += 2 * PI; for (var i = 0; i <= n; i++) { var t = PI / 2 - big * i / n; d += 'L' + (24 + 9 * Math.cos(t)).toFixed(1) + ' ' + (24 + 9 * Math.sin(t)).toFixed(1); } var hx = Math.cos(h), hy = Math.sin(h); b = '<circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="4.500"/><path d="' + d + 'L' + (24 + 13 * hx).toFixed(1) + ' ' + (24 + 13 * hy).toFixed(1) + '" ' + S.replace('5.500', '4.500') + '/>' + T(24 + 15 * hx, 24 + 15 * hy, h).replace('stroke-width="2"', 'stroke-width="1"'); }
    else { var c = Math.cos(a - PI / 2), s = Math.sin(a - PI / 2), ox = 24 - c * 9, oy = Math.abs(a) > 1 ? 20 : 24, ex = ox + c * 20, ey = oy + s * (a ? 20 : 12); b = '<path d="M' + ox.toFixed(1) + ' 44V' + (oy + 5) + 'Q' + ox.toFixed(1) + ' ' + oy + ' ' + (ox + c * 6).toFixed(1) + ' ' + (oy + s * 6).toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" ' + S + '/>' + T(ex, ey, a - PI / 2); }
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' + b + '</svg>';
  }

  /* ---------- the picture of the map ---------- */
  var INK = '#101c31', LAND = '#16263f', FONT = 'Inter, Arial, sans-serif';
  function large(W, c) { var k = 'upto' + c; return W[k] || (W[k] = W.edges.filter(function (e) { return e.c <= c; })); }
  function short(n) { return n.replace(/ Street$/, ' St').replace(/ Avenue$/, ' Ave').replace(/ Road$/, ' Rd'); }
  /* c 2d canvas, w h its size in CSS pixels, d pixels for one of them, v {x, y, k}: middle and pixels for a metre.
     o: {from, to, route, car, pins: [{id, x, y, r, name, kind}], pick} . Returns what lies where, for the finger */
  function paint(c, W, w, h, d, v, o) {
    var k = v.k, x0 = v.x - w / 2 / k, y0 = v.y - h / 2 / k, x1 = x0 + w / k, y1 = y0 + h / k, tn = v.turn || 0, ca = Math.cos(tn) * k, sa = Math.sin(tn) * k, X = function (x, y) { return w / 2 + (x - v.x) * ca - (y - v.y) * sa; }, Y = function (y, x) { return h / 2 + (x - v.x) * sa + (y - v.y) * ca; }, used = [], hits = [], R = o.route; if (tn) { var far = Math.hypot(w, h) / 2 / k; x0 = v.x - far; x1 = v.x + far; y0 = v.y - far; y1 = v.y + far; }
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = LAND; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
    /* from far away only the larger roads */
    var l = k < 0.045 ? large(W, k < 0.02 ? 1 : 3).filter(function (e) { var b = e.bb; return b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0; }) : W.within(x0, y0, x1, y1);
    /* the outlines of the houses, once near enough to know a corner by them */
    if (k > 0.55) { var seen = {}, T = W.J.tile; c.beginPath(); for (var tx = x0; tx < x1 + T; tx += T) for (var ty = y0; ty < y1 + T; ty += T) { var n = W.at(Math.min(tx, x1), Math.min(ty, y1)); if (n < 0 || seen[n]) continue; seen[n] = 1; W.tile(n).b.forEach(function (b) { b.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[1], p[0])); }); c.closePath(); }); } c.fillStyle = '#233652'; c.fill(); }
    function line(list, col, width) { c.beginPath(); list.forEach(function (e) { e.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[1], p[0])); }); }); c.strokeStyle = col; c.lineWidth = width; c.stroke(); }
    var G = [[], [], [], [], []]; l.forEach(function (e) { G[e.out ? 0 : e.c === 7 || e.c === 6 ? 1 : e.c > 3 ? 2 : e.c > 1 ? 3 : 4].push(e); }); var z = Math.min(1, Math.max(0, (k - 0.06) / 0.3));
    line(G[0], '#20324f', Math.max(0.7, 4 * k)); line(G[1], '#3a4f72', Math.max(0.6, 4 * k)); line(G[2], '#5a7096', Math.max(0.8 + z * 0.8, 6 * k)); line(G[3], INK, Math.max(2.6, 8 * k) + 1.8); line(G[4], INK, Math.max(4, 9 * k) + 2.4); line(G[3], '#dfe7f3', Math.max(1.7, 7.5 * k)); line(G[4], '#ffcf6e', Math.max(2.8, 8.500 * k));
    if (R) { var way = function (from, col, width, a) { c.beginPath(); var on = 0; R.pts.forEach(function (p, i) { if (p[2] < from && R.pts[i + 1] && R.pts[i + 1][2] <= from) return; c[on++ ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[1], p[0])); }); c.globalAlpha = a || 1; c.strokeStyle = col; c.lineWidth = width; c.stroke(); c.globalAlpha = 1; }; if (o.done) way(0, '#7c8ba6', Math.max(4, 6 * k)); way(o.done || 0, '#0b2a63', Math.max(7.5, 10 * k)); way(o.done || 0, '#4d9bff', Math.max(4.6, 7 * k)); }
    /* one-way roads: small marks in the way of the traffic, near by only */
    if (k > 0.8) { c.fillStyle = '#41506b'; l.forEach(function (e) { if (!e.ow || e.out || e.L < 40) return; for (var s = 20; s < e.L - 10; s += 90 / k) { var p = W.on(e, s); c.save(); c.translate(X(p.x, p.y), Y(p.y, p.x)); c.rotate(p.h + tn); c.beginPath(); c.moveTo(4.500, 0); c.lineTo(-3, -3); c.lineTo(-3, 3); c.fill(); c.restore(); } }); }
    function free(b, no) { if (b[0] < 4 || b[1] < 4 || b[2] > w - 4 || b[3] > h - 4) return false; return !used.some(function (u) { return u !== no && b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; }); }
    [[0, 0, 38, 46], [0, h - 32, 145, h]].concat(o.keep || []).forEach(function (b) { used.push(b); });
    /* the pins, the chosen ones on top */
    var pins = (o.pins || []).filter(function (p) { return (p.min || 0) <= k && !(p.max < k); }).map(function (p) { return { p: p, x: X(p.x, p.y), y: Y(p.y, p.x) }; }).filter(function (q) { return q.x > -12 && q.y > -4 && q.x < w + 12 && q.y < h + 30; }).sort(function (a, b) { return a.p.r - b.p.r; }), ends = [];
    [['from', o.from, 'A', '#2ecc71', '#06290f'], ['to', o.to, 'B', '#ffb703', '#2a1f00']].forEach(function (q) { if (!q[1]) return; var x = X(q[1].x, q[1].y), y = Y(q[1].y, q[1].x); ends.push([x, y, q]); used.push([x - 15, y - 38, x + 15, y + 5]); });
    pins = pins.filter(function (q) { var near = ends.some(function (e) { return hyp(e[0] - q.x, e[1] - q.y) < 9; }); if (!near) used.push(q.u = [q.x - 8, q.y - 8, q.x + 8, q.y + 8]); return true; });
    c.textBaseline = 'middle'; c.textAlign = 'left';
    pins.forEach(function (q) {
      if (q.x < 0 || q.y < 0 || q.x > w || q.y > h) return; var size = q.p.r === 1 ? 13 : 12, wd, b = null; c.font = '600 ' + size + 'px ' + FONT; wd = c.measureText(q.p.name).width + 4; var g = q.u ? 11 : 17;
      [[g, -9], [-g - wd, -9], [-wd / 2, q.u ? 10 : 7], [-wd / 2, q.u ? -28 : -58], [g, 2], [-g - wd, 2], [g, -22], [-g - wd, -22]].some(function (t) { var z = [q.x + t[0], q.y + t[1], q.x + t[0] + wd, q.y + t[1] + 18]; if (free(z)) b = z; return b; });
      if (b) { used.push(b); q.b = b; q.size = size; }
    });
    /* the names of the main roads, as small plates; each at most once in a while */
    var seenN = {}; if (o.names !== 0) l.filter(function (e) { return e.name && !e.out && (e.c < 4 || k > 0.7) && e.L * k > (e.c < 4 ? 18 : 60); }).sort(function (a, b) { return a.c - b.c || b.L - a.L; }).forEach(function (e) {
      var t = short(e.name), p = W.on(e, e.L / 2), x = X(p.x, p.y), y = Y(p.y, p.x), m = seenN[e.name] || (seenN[e.name] = []); if (m.some(function (a) { return hyp(a[0] - x, a[1] - y) < 230; }) || m.length > 3) return; c.font = '700 10.5px ' + FONT; var wd = c.measureText(t).width / 2 + 5, b = [x - wd, y - 8, x + wd, y + 8]; if (!free([b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3])) return; used.push(b); m.push([x, y]);
      c.beginPath(); if (c.roundRect) c.roundRect(b[0], b[1], 2 * wd, 16, 4); else c.rect(b[0], b[1], 2 * wd, 16); c.fillStyle = e.c < 2 ? '#ffe3a6' : e.c < 4 ? '#eef3fa' : '#2c4061'; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); c.fillStyle = e.c < 4 ? '#1b2536' : '#dbe5f5'; c.textAlign = 'center'; c.fillText(t, x, y + 0.5); c.textAlign = 'left';
    });
    pins.slice().reverse().forEach(function (q) { hits.push([q.x, q.y, q.p]); if (!q.u) return; c.beginPath(); if (q.p.kind === 't') { c.moveTo(q.x, q.y - 7); c.lineTo(q.x + 7, q.y); c.lineTo(q.x, q.y + 7); c.lineTo(q.x - 7, q.y); c.closePath(); } else c.arc(q.x, q.y, q.p.r === 1 ? 6.500 : 5, 0, 7); c.fillStyle = q.p.kind === 't' ? '#c8f03c' : q.p.kind === 's' ? '#7fd0ff' : '#ffffff'; c.fill(); c.lineWidth = 2.500; c.strokeStyle = INK; c.stroke(); });
    pins.forEach(function (q) { if (!q.b) return; c.font = '600 ' + q.size + 'px ' + FONT; c.lineWidth = 3.500; c.strokeStyle = INK; c.strokeText(q.p.name, q.b[0] + 2, q.b[1] + 9.500); c.fillStyle = q.p.kind ? '#dcebff' : '#ffffff'; c.fillText(q.p.name, q.b[0] + 2, q.b[1] + 9.500); });
    ends.forEach(function (e) { var x = e[0], y = e[1], q = e[2]; c.beginPath(); c.moveTo(x, y + 1); c.bezierCurveTo(x - 4, y - 9, x - 13, y - 13, x - 13, y - 22); c.arc(x, y - 22, 13, PI, 0); c.bezierCurveTo(x + 13, y - 13, x + 4, y - 9, x, y + 1); c.fillStyle = q[3]; c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke(); c.font = '800 14px ' + FONT; c.textAlign = 'center'; c.fillStyle = q[4]; c.fillText(q[2], x, y - 21); c.textAlign = 'left'; });
    if (o.car) { var s = o.car; c.save(); c.translate(X(s.x, s.y), Y(s.y, s.x)); c.rotate(s.h + tn); c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, 8.500); c.lineTo(-5, 0); c.lineTo(-9, -8.500); c.closePath(); c.fillStyle = '#ffb703'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1b1500'; c.stroke(); c.restore(); }
    /* the scale: a round number of metres, about 80 pixels */
    var m = 80 / k, q10 = Math.pow(10, Math.floor(Math.log(m) / Math.LN10)), u = (m / q10 >= 5 ? 5 : m / q10 >= 2 ? 2 : 1) * q10, sx = 12, sy = h - 14; c.lineCap = 'butt'; [[INK, 5], ['#ffffff', 2]].forEach(function (a) { c.beginPath(); c.moveTo(sx, sy - 5); c.lineTo(sx, sy); c.lineTo(sx + u * k, sy); c.lineTo(sx + u * k, sy - 5); c.strokeStyle = a[0]; c.lineWidth = a[1]; c.stroke(); }); c.font = '600 11.5px ' + FONT; c.lineWidth = 3; c.strokeStyle = INK; var tt = u >= 1000 ? u / 1000 + ' km' : u + ' m'; c.lineJoin = 'round'; c.strokeText(tt, sx + u * k + 6, sy - 3); c.fillStyle = '#fff'; c.fillText(tt, sx + u * k + 6, sy - 3);
    c.save(); if (tn) { c.translate(20, 24); c.rotate(tn); c.translate(-20, -24); } c.beginPath(); c.moveTo(20, 12); c.lineTo(26, 27); c.lineTo(20, 23.500); c.lineTo(14, 27); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.font = '700 11px ' + FONT; c.textAlign = 'center'; c.lineWidth = 3; c.strokeText('N', 20, 35); c.fillText('N', 20, 35); c.restore(); c.textAlign = 'left';
    return { hits: hits, names: pins.filter(function (q) { return q.b; }).map(function (q) { return { id: q.p.id, b: q.b }; }), used: used };
  }
  /* the map under the finger. o: view (kept by the caller), state() -> what paint wants, pick(place or {x, y, e}), none() nothing there */
  function Chart(cv, W, o) {
    var v = o.view, last = null, P = {}, moved = 0, gap = 0, mid = null, raf = 0, KM = 3.2;
    function size() { return [cv.clientWidth || 320, cv.clientHeight || 300]; }
    function low() { var z = size(); return Math.min(z[0] / (W.box[2] - W.box[0]), z[1] / (W.box[3] - W.box[1])) * 0.94; }
    function tidy() { var z = size(); v.k = Math.max(low(), Math.min(KM, v.k)); [['x', 0], ['y', 1]].forEach(function (a) { var b = W.box, m = (b[a[1]] + b[a[1] + 2]) / 2, r = Math.max(0, (b[a[1] + 2] - b[a[1]]) / 2 - z[a[1]] / 2 / v.k + 30 / v.k); v[a[0]] = Math.max(m - r, Math.min(m + r, v[a[0]])); }); }
    function draw() { raf = 0; var z = size(), d = Math.min(2, window.devicePixelRatio || 1), a = Math.round(z[0] * d), b = Math.round(z[1] * d); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } tidy(); last = paint(cv.getContext('2d'), W, z[0], z[1], d, v, o.state()); }
    function soon() { if (!raf) raf = requestAnimationFrame(draw); }
    function zoom(f, x, y) { var z = size(), k = v.k; if (x == null) { x = z[0] / 2; y = z[1] / 2; } v.k = Math.max(low(), Math.min(KM, k * f)); v.x += (x - z[0] / 2) * (1 / k - 1 / v.k); v.y += (y - z[1] / 2) * (1 / k - 1 / v.k); soon(); }
    /* the whole of a list of points in the picture, with room for the pins and the buttons at the right */
    function fit(l, most) { var z = size(), b = l.reduce(function (q, p) { return [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9]); v.k = Math.min(most || 0.9, (z[0] - 124) / Math.max(1, b[2] - b[0]), (z[1] - 100) / Math.max(1, b[3] - b[1])); v.x = (b[0] + b[2]) / 2 + 20 / v.k; v.y = (b[1] + b[3]) / 2 - 12 / v.k; soon(); }
    function all() { var b = W.box; v.k = low(); v.x = (b[0] + b[2]) / 2; v.y = (b[1] + b[3]) / 2; soon(); }
    function at(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function ids() { return Object.keys(P); } function span() { var l = ids().map(function (i) { return P[i]; }); return [Math.max(12, hyp(l[0][0] - l[1][0], l[0][1] - l[1][1])), (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]; }
    function tap(x, y) {
      var z = size(), best = null, bd = 24; if (last) last.hits.forEach(function (q) { var d = Math.min(hyp(q[0] - x, q[1] - y), 99); if (d < bd) { bd = d; best = q[2]; } }); if (!best && last) last.names.some(function (n) { if (x > n.b[0] - 3 && x < n.b[2] + 3 && y > n.b[1] - 6 && y < n.b[3] + 6) best = o.state().pins.find(function (p) { return p.id === n.id; }); return best; });
      if (best) return o.pick(best); var wx = v.x + (x - z[0] / 2) / v.k, wy = v.y + (y - z[1] / 2) / v.k, s = snap(W, wx, wy); if (!s || s.off * v.k > 26 && s.off > 30) return o.none && o.none(); var p = W.on(s.e, s.s); o.pick({ x: p.x, y: p.y, e: s.e });
    }
    function down(e) { if (e.button) return; e.preventDefault(); cv.focus({ preventScroll: true, focusVisible: false }); P[e.pointerId] = at(e); try { cv.setPointerCapture(e.pointerId); } catch (x) { } if (ids().length === 1) { moved = 0; mid = P[e.pointerId].slice(); } else { moved = 99; mid = span(); gap = mid[0]; } }
    function move(e) {
      if (!P[e.pointerId]) return; var q = at(e), p = P[e.pointerId]; if (ids().length === 1) { moved = Math.max(moved, hyp(q[0] - mid[0], q[1] - mid[1])); if (moved > 7) { v.x -= (q[0] - p[0]) / v.k; v.y -= (q[1] - p[1]) / v.k; soon(); P[e.pointerId] = q; } return; }
      P[e.pointerId] = q; var s = span(); v.x -= (s[1] - mid[1]) / v.k; v.y -= (s[2] - mid[2]) / v.k; zoom(s[0] / gap, s[1], s[2]); gap = s[0]; mid = s;
    }
    function up(e) { if (!P[e.pointerId]) return; var q = P[e.pointerId], one = ids().length === 1; delete P[e.pointerId]; if (one && moved <= 7 && e.type === 'pointerup') tap(q[0], q[1]); else if (!one) moved = 99; }
    function wheel(e) { e.preventDefault(); var q = at(e); zoom(Math.pow(1.0018, -Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 4 : 1)))), q[0], q[1]); }
    function key(e) { var s = 60 / v.k, k = e.key; if (k === 'ArrowLeft') v.x -= s; else if (k === 'ArrowRight') v.x += s; else if (k === 'ArrowUp') v.y -= s; else if (k === 'ArrowDown') v.y += s; else if (k === '+' || k === '=') return e.preventDefault(), zoom(1.4); else if (k === '-') return e.preventDefault(), zoom(1 / 1.4); else return; e.preventDefault(); e.stopPropagation(); soon(); }
    var L = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['wheel', wheel], ['keydown', key]], ro = window.ResizeObserver ? new ResizeObserver(soon) : null; L.forEach(function (q) { cv.addEventListener(q[0], q[1], { passive: false }); }); if (ro) ro.observe(cv);
    return { draw: draw, soon: soon, zoom: zoom, fit: fit, all: all, tap: tap, last: function () { return last; }, view: v, free: function () { if (ro) ro.disconnect(); cancelAnimationFrame(raf); L.forEach(function (q) { cv.removeEventListener(q[0], q[1]); }); } };
  }
  return { AREAS: AREAS, PLACES: PLACES, plan: plan, follow: follow, starts: starts, snap: snap, pose: pose, rings: rings, after: after, metres: metres, arrow: arrow, paint: paint, Chart: Chart };
});
