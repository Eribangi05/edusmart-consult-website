/* order.js: who orders a junction of the Kigali drive (world.js): an officer, or traffic lights. No drawing and no words here.
   Officers: they look who is really there. Nobody near: they rest, look round and change their place. Somebody comes: they turn to him and let him go; when two
   ways want the same place, one is stopped and the other goes, in turn. At busy junctions there are two: one directs, the other watches from the footpath, and
   now and then, when the road is empty, they change places. Where officers stand is invented.
   Presidential Decree 85/01, Art. 5: an arm held up = everybody stops; an arm or arms held out = stop for those whose way crosses the arms.
   Lights: src says how we know of them: 'map' the open map has them at this place, 'news' a newspaper names the junction, 'train' ours, only for training. The seconds are ours.
     Order.lights(W)   Order.lamp(P, t)   Order.legs(...)   Order.begin(P)   Order.step(P, dt, who, rnd)  ->  P.now {g, t, next}: g the group that may go, -1 nobody, null no order */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Order = T; })(function () {
  'use strict';
  var PI = Math.PI, GREEN = [20, 14], AMBER = 3, CLEAR = 2, SEE = 58;
  /* The New Times 30 August 2011: lights at Gishushu and at Kimihurura "commonly known as Ku Kabindi"; a letter in the same newspaper: lights at Giporoso in Remera */
  var PLACES = [
    { id: 'kabindi', src: 'map', at: [[-1680, -425], [-1685, -419], [-1678, -411], [-1672, -417], [-1696, -398]] },
    { id: 'gishushu', src: 'news', at: [[212, -167], [226, -160], [218, -149], [204, -157], [203, -141]] },
    { id: 'giporoso', src: 'news', at: [[2253, 669], [2263, 687]] },
    { id: 'remera', src: 'train', at: [[1232, 384]] },
    { id: 'kacyiru', src: 'train', at: [[366, -447]] }];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function node(W, q) { var b = 0, d = 1e9; W.near(q[0], q[1], 200).forEach(function (e) { [e.a, e.b].forEach(function (i) { var n = W.nodes[i], z = hyp(n.p[0] - q[0], n.p[1] - q[1]); if (n.e.length > 1 && (z < d || z === d && i < b)) { d = z; b = i; } }); }); return b; }

  /* ---------- lights ---------- */
  /* several nodes of the map can be one junction (roads with a middle strip): only ways that come in from outside have a light */
  function lights(W) {
    return W.lights || (W.lights = PLACES.map(function (q, i) {
      var N = q.at.map(function (a) { return node(W, a); }), P = { id: q.id, src: q.src, lights: 1, i: i, nodes: N, node: N[0], legs: [], x: 0, y: 0, shift: i * 13 }, m = null;
      N.forEach(function (n) { P.x += W.nodes[n].p[0] / N.length; P.y += W.nodes[n].p[1] / N.length; W.nodes[n].e.forEach(function (e) { var end = e.b === n; if (N.indexOf(end ? e.a : e.b) >= 0) return; var z = Math.min(12, e.L / 2), p = W.on(e, end ? e.L - z : z), w = 0; W.nodes[n].e.forEach(function (o) { if (o !== e) w = Math.max(w, o.w); }); P.legs.push({ e: e, k: end ? 1 : -1, node: n, h: norm(p.h + (end ? 0 : PI)), into: !e.ow || end, line: Math.min(w / 2 + 3.4, e.L * 0.45) }); }); });
      P.legs.forEach(function (l) { if (l.into && (!m || l.e.c < m.e.c || l.e.c === m.e.c && l.e.w > m.e.w)) m = l; }); P.axis = m.h; [0.7, 0.9].some(function (z) { P.legs.forEach(function (l) { l.g = Math.abs(Math.cos(l.h - m.h)) > z ? 0 : 1; }); return P.legs.some(function (l) { return l.into && l.g; }); }); return P;      /* roads that cross at a flat angle, as at Muhima, do not get green together */
    }));
  }
  /* the lights at a moment. g: the group with green, am: the group with amber; left: seconds of green; to: seconds until each group changes */
  function lamp(P, t) {
    var a = GREEN[0], b = GREEN[1], x = AMBER + CLEAR, c = a + b + 2 * x, z = ((t + P.shift) % c + c) % c, k = z < a + x ? 0 : 1, u = k ? z - a - x : z, gr = GREEN[k], o = { g: u < gr ? k : -1, am: u >= gr && u < gr + AMBER ? k : -1, t: u < gr ? u : u - gr, next: u < gr ? k : 1 - k, to: [] };
    if (u < gr) o.left = gr - u; o.to[k] = u < gr ? gr - u : u < gr + AMBER ? gr + AMBER - u : gr + x - u + GREEN[1 - k] + x; o.to[1 - k] = gr + x - u; return o;
  }
  function shows(o, g) { return o.g === g ? 'green' : o.am === g ? 'amber' : 'red'; }
  /* the posts: on the right-hand edge at the stop line, the lamps towards who comes */
  function posts(W, P) {
    return P.lamps || (P.lamps = P.legs.filter(function (l) { return l.into; }).map(function (l, i) {
      var e = l.e, b = 0, ok = false, o, p, q; for (; b < Math.min(12, e.L - l.line) && !ok; b += 1) for (o = e.w / 2 + 0.8; o < e.w / 2 + 3 && !ok; o += 0.4) { p = W.on(e, l.k > 0 ? e.L - l.line + 0.6 - b : l.line - 0.6 + b, l.k * o); q = W.nearest(p.x, p.y); ok = !q || q.off > q.e.w / 2 + 0.5; }
      return { id: P.id + i, leg: l, x: p.x, y: p.y, h: norm(p.h + (l.k < 0 ? PI : 0)), k: e.c < 3 && e.w > 6.5 ? 'arm' : 'post', side: 1, on: 'red', n: null };
    }));
  }
  /* what the lamps show now, for the picture; the stop lines [x, y, x2, y2] */
  function show(W, P, t) { var o = lamp(P, t); return posts(W, P).map(function (q) { q.on = shows(o, q.leg.g); q.n = q.on === 'amber' ? null : Math.max(1, Math.ceil(o.to[q.leg.g])); return q; }); }
  function stops(W, P) { return P.legs.filter(function (l) { return l.into; }).map(function (l) { var e = l.e, s = l.k > 0 ? e.L - l.line : l.line, a = W.on(e, s, l.k * (e.w / 2 - 0.25)), b = W.on(e, s, e.ow ? -l.k * (e.w / 2 - 0.25) : l.k * 0.15); return [[a.x, a.y], [b.x, b.y]]; }); }

  /* ---------- officers ---------- */
  /* places on the footpath at the corners, free of roads, posts and walls */
  function corners(W, P) {
    if (P.corners) return P.corners; var l = P.legs.map(function (q) { return norm(q.h + PI); }).sort(function (a, b) { return a - b; }), o = P.corners = [];
    l.forEach(function (a, i) { var b = l[(i + 1) % l.length] + (i === l.length - 1 ? 2 * PI : 0), m = (a + b) / 2; for (var r = 4.5; r < 19; r += 0.5) { var x = P.x + Math.cos(m) * r, y = P.y + Math.sin(m) * r; if (open(W, x, y)) { var c = { x: x, y: y, r: r, to: null }; for (var k = 5; k > 2 && !c.to; k -= 1) [a, b].forEach(function (h) { var u = x + Math.cos(h) * k, v = y + Math.sin(h) * k; if (!c.to && open(W, u, v) && open(W, (u + x) / 2, (v + y) / 2)) c.to = { x: u, y: v }; }); o.push(c); break; } } });
    o.sort(function (a, b) { return !b.to - !a.to || a.r - b.r; }); return o;
  }
  function open(W, x, y) {
    var q = W.nearest(x, y); if (q && q.off < q.e.w / 2 + 1.5) return false;
    return !W.around(x, y, 2).solid.some(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)); if (hyp(x - a[0] - dx * t, y - a[1] - dy * t) < 0.6) return true; } return false; });
  }
  function begin(P) { P.now = { g: null, t: 0, next: 0 }; P.quiet = 0; P.idle = 0; P.since = 0; P.blow = null; P.last = null; P.near = [null, null]; }
  /* who: [{x, y, v, leg, d}] vehicles that come to this junction, d metres to its middle; box: somebody is still in the middle; there: the officer stands at his place */
  function step(P, dt, who, box, there) {
    var s = P.now, n = [0, 0], near = [null, null], o, blow = null; who.forEach(function (w) { var g = w.leg.g; if (w.d > SEE || w.d > 30 && Math.abs(w.v) < 0.3) return; n[g]++; if (!near[g] || w.d < near[g].d) near[g] = w; }); P.near = near; P.n = n; s.t += dt; P.since += dt;
    var any = n[0] + n[1]; P.quiet = any ? 0 : P.quiet + dt; function to(g, next) { s.g = g; s.t = 0; if (next != null) s.next = next; }
    if (!there) { if (s.g !== null) to(null); return null; }
    if (s.g === null) { if (any) { o = !near[0] ? 1 : !near[1] ? 0 : near[0].d <= near[1].d ? 0 : 1; if (n[1 - o]) { to(-1, o); blow = 'stop'; } else { to(o, o); if (near[o].v < 1) blow = 'go'; } } }
    else if (s.g < 0) { if (s.t > 2.2 && !box || s.t > 7) { if (!any) to(null); else { if (!n[s.next] && n[1 - s.next]) s.next = 1 - s.next; to(s.next); blow = 'go'; } } }
    else { o = 1 - s.g; var q = near[s.g], late = q && q.v > 2 && q.d < 9 + q.v * q.v / 3.4 && s.t < 24;      /* nobody is stopped who can no longer stop */
      if (n[o] && !late && (!n[s.g] && s.t > 1.6 || s.t > Math.min(16, 7 + 2 * n[s.g]))) { to(-1, o); blow = 'stop'; } else if (!any && P.quiet > 2.5) to(null); }
    return blow;
  }
  return { PLACES: PLACES, SEE: SEE, lights: lights, lamp: lamp, shows: shows, posts: posts, show: show, stops: stops, corners: corners, begin: begin, step: step, norm: norm };
});
