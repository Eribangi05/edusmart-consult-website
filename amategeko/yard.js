/* yard.js: the stages of the examination joined into one ground. Every stage keeps its own measures and its own rules
   (vehicle.js); here each one gets a place in the yard, and the ways between them are added. The booklet gives the
   stages and their order. It does not give the ways between them: those, the rows and the strips are our estimate.
   A place is {x, y, a}: where the origin of the stage lies and how far it is turned. No drawing here. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./vehicle.js'));
  else root.Yard = make(root.Vehicle);
})(typeof self !== 'undefined' ? self : this, function (V) {
  'use strict';
  var PI = Math.PI;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function out(T, p) { var c = Math.cos(T.a), s = Math.sin(T.a); return [T.x + p[0] * c - p[1] * s, T.y + p[0] * s + p[1] * c]; }
  function into(T, p) { var c = Math.cos(T.a), s = Math.sin(T.a), x = p[0] - T.x, y = p[1] - T.y; return [x * c + y * s, y * c - x * s]; }
  function line(T, l) { return l.map(function (p) { return out(T, p); }); }
  function back(T, l) { return l.map(function (p) { return into(T, p); }); }
  /* the same vehicle, told in the measures of another place */
  function pose(s, from, to) { var p = [s.x, s.y], h = s.h; if (from) { p = out(from, p); h += from.a; } if (to) { p = into(to, p); h -= to.a; } return { x: p[0], y: p[1], h: norm(h) }; }
  function dense(p) { var o = [p[0]]; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.3)); for (var j = 1; j <= n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return o; }
  /* a way through corners, each one rounded */
  function way(p, R) {
    var o = [p[0]]; for (var i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1], l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]), u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], w = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], t = norm(Math.atan2(w[1], w[0]) - Math.atan2(u[1], u[0])), k = R * Math.tan(Math.abs(t) / 2), sg = t < 0 ? -1 : 1;
      var s = [b[0] - u[0] * k, b[1] - u[1] * k], m = [s[0] - u[1] * R * sg, s[1] + u[0] * R * sg], a0 = Math.atan2(s[1] - m[1], s[0] - m[0]), n = Math.max(6, Math.ceil(Math.abs(t) * R / 0.3)); for (var j = 0; j <= n; j++) { var q = a0 + t * j / n; o.push([m[0] + R * Math.cos(q), m[1] + R * Math.sin(q)]); }
    }
    o.push(p[p.length - 1]); return dense(o);
  }
  /* where the last leg of a stage may be left for the next one, in the measures of the stage */
  function leave(c, v) {
    var P = c.path[c.path.length - 1].p, S = c.slope, id = c.id, x = id === 'start' ? 17 + v.L : id === 'slope' ? S.end + 2 : id === 'zigzag' ? 3.6 * (c.arrows[1][0] - c.arrows[0][0]) + 1 : id === 'parallel' || id === 'tpark' ? c.end + 1 : id === 'gears' ? 66 : id === 'brake' ? 60 : id === 'mzig' ? 28 : id === 'narrow' ? 22 : null;
    if (id === 'round') { var y = -(c.outer + v.L * 0.6 + 1.5); return P.filter(function (p) { return p[1] >= y; }).slice(-1)[0]; }
    return x == null ? P[P.length - 1] : P.filter(function (p) { return p[0] <= x; }).slice(-1)[0];
  }
  function build(cat) {
    var v = V.VEH[V.OF[cat]], moto = v.moto, ids = V.parts.filter(function (i) { return V.fits(i, cat); }), Y = { cat: cat, st: [], ways: [], strips: [], signs: [] }, g = {};
    ids.forEach(function (id) {
      var c = V.course(id, cat); if (id === 'round') { var ym = -(c.outer + v.L * 0.6 + 3); c.lines.forEach(function (l) { l.p = l.p.map(function (p) { return [Math.max(-17, Math.min(17, p[0])), Math.max(ym, p[1])]; }); }); c.kerbs = c.lines.filter(function (l) { return l.k === 'kerb'; }).map(function (l) { return l.p; }); }
      else if (id !== 'eight') { var from = c.start.x + 1, to = leave(c, v)[0] + 2; c.lines.forEach(function (l) { l.p = l.p.map(function (p) { return [Math.max(from, Math.min(to, p[0])), p[1]]; }); }); if (c.kerbs) c.kerbs = c.lines.filter(function (l) { return l.k === 'kerb'; }).map(function (l) { return l.p; }); }   /* no line lies across the way to the next stage */
      Y.st.push(g[id] = { id: id, c: c, T: null, end: leave(c, v) });
    });
    /* put a stage so that its start lies at a point, looking that way */
    function put(id, x, y, h) { var q = g[id], s = q.c.start, a = h - s.h, p = out({ x: 0, y: 0, a: a }, [s.x, s.y]); q.T = { x: x - p[0], y: y - p[1], a: norm(a) }; return q; }
    function end(id) { return out(g[id].T, g[id].end); }
    var gap = moto ? 3 : 5, e, i;
    function row(l, x, y, h) { l.forEach(function (id) { put(id, x, y, h); var p = end(id); x = p[0] + Math.cos(h) * gap; y = p[1]; }); }
    if (moto) {
      var P = g.eight.c.path[0].p, n = P.length, th = Math.atan2(P[n - 1][1] - P[n - 4][1], P[n - 1][0] - P[n - 4][0]); g.eight.T = { x: 0, y: 0, a: -th }; e = end('eight');
      row(['mzig'], e[0] + gap, e[1], 0); var m = end('mzig'), y2 = Math.max(14, m[1] + 11), R = 3.4; row(['narrow', 'mstop'], m[0] + 2, y2, PI);
      Y.strips.push([e[0] + 4, m[1] + 3, m[0] - 8, y2 - 3]); Y.link = 1; Y.signs.push([out(g.eight.T, [2.6, 9.6]), out(g.eight.T, [g.eight.c.start.x, g.eight.c.start.y])]);
    } else {
      row(['start', 'slope', 'zigzag', 'round'], g.start.c.start.x, 0, 0); e = end('round');
      var H = Math.abs(g.zigzag.c.lines[0].p[0][1]), D = Math.max(g.parallel.c.D, g.tpark.c.D), R1 = Math.max(6.5, v.rmin * 1.35), yy = Math.max(17 + g.parallel.c.D + 3, H + 2 + 5 + 2.5 + D) - g.parallel.c.start.y, side = v.W + 3.5;
      row(['parallel', 'tpark', 'gears'], e[0] + 2, yy, PI); var z = end('gears'), y3 = z[1] + side + 3 + v.W + 2.5; y3 = Math.max(y3, z[1] + 2 * R1 + 1); row(['brake', 'finish'], z[0] - 2, y3, 0);
      R = R1; var rx = out(g.round.T, [0, 0]); Y.strips.push([g.slope.T.x + 2, H + 2.2, rx[0] - 19, out(g.tpark.T, [0, D])[1] - 2.2], [z[0] + 6, out(g.parallel.T, [0, g.parallel.c.start.y])[1] + side, end('finish')[0], y3 - v.W - 2]);
    }
    /* the ways: straight on in a row, a wide turn from one row to the next */
    for (i = 0; i + 1 < Y.st.length; i++) {
      var A = Y.st[i], B = Y.st[i + 1], a = out(A.T, A.end), b = out(B.T, [B.c.start.x, B.c.start.y]), h1 = Math.atan2(0, 1), turn_ = Math.abs(norm(B.T.a + B.c.start.h - (moto ? A.id === 'mzig' ? 0 : A.id === 'eight' ? 0 : PI : A.T.a + A.c.start.h))) > 2, dir = Math.cos(moto ? (A.id === 'narrow' ? PI : 0) : A.T.a + A.c.start.h), far = Math.max(a[0] * dir, b[0] * dir) * dir + dir * (R + 1.5);
      var p = turn_ ? way([a, [far, a[1]], [far, b[1]], b], R) : dense([a, b]);
      var L = A.c.path[A.c.path.length - 1].p, k = L.length - 1; while (k > 0 && hyp(L[k][0] - A.end[0], L[k][1] - A.end[1]) > 0.31) k--;
      Y.ways.push({ p: p, turn: turn_, lead: line(A.T, L.slice(Math.max(0, k - 60), k + 1)) });
    }
    /* how much ground it takes */
    var w = [1e9, 1e9, -1e9, -1e9]; function box(p) { w[0] = Math.min(w[0], p[0]); w[1] = Math.min(w[1], p[1]); w[2] = Math.max(w[2], p[0]); w[3] = Math.max(w[3], p[1]); }
    Y.st.forEach(function (q) { var c = q.c.view, u = q.id === 'round' ? [-17, -17, 17, 17] : q.id === 'brake' ? [c[0], c[1], 60, c[3]] : c; [[u[0], u[1]], [u[2], u[3]], [u[0], u[3]], [u[2], u[1]]].forEach(function (p) { box(out(q.T, p)); }); }); Y.ways.forEach(function (q) { q.p.forEach(function (p) { box([p[0] - 3, p[1] - 3]); box([p[0] + 3, p[1] + 3]); }); }); Y.view = w; Y.pad = [w[0] - 3, w[1] - 3, w[2] + 3, w[3] + 3];
    /* where the officer stands: at the start, on the strips beside the rows, and at the finish. Never where a vehicle drives */
    var s0 = Y.st[0], sp = out(s0.T, [s0.c.start.x, s0.c.start.y]), S1 = Y.strips[0], S2 = Y.strips[1], last = Y.st[Y.st.length - 1], fe = out(last.T, last.c.start && [moto ? 41 : 20, moto ? 4.5 : -(v.W + 2.8)]); Y.spots = moto ? [out(s0.T, [2.6, 9.4]).concat(PI / 2), [S1[0] + 3, S1[1] + 0.8, -PI / 2], [S1[0] + 3, S1[3] - 0.8, PI / 2], fe.concat(-PI / 2)] : [[sp[0] + v.L * 0.6 + 17, sp[1] - Math.max(4, v.W + 2.6), PI / 2], [S1[0] + (S1[2] - S1[0]) * 0.55, S1[1] + 0.8, -PI / 2], [S2[0] + (S2[2] - S2[0]) * 0.55, S2[1] + 0.8, -PI / 2], [Math.min(fe[0], S2[2] - 1), S2[3] - 0.8, PI / 2]];
    Y.spot = function (i) { return moto ? i : i === 0 ? 0 : i < 4 ? 1 : i < 7 ? 2 : i < Y.st.length - 1 ? 2 : 3; };
    /* what is solid anywhere in the yard: kerbs of the stages, of the strips and of the edge; the walls of the slope */
    var kerbs = [], solid = [], ring = function (r) { return [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]], [r[0], r[1]]]; };
    Y.strips = Y.strips.filter(function (r) { return r[2] - r[0] > 4 && r[3] - r[1] > 0.8; }); Y.strips.forEach(function (r) { kerbs.push(ring(r)); }); kerbs.push(ring(Y.pad));
    Y.st.forEach(function (q) { (q.c.kerbs || []).forEach(function (l) { kerbs.push(line(q.T, l)); }); (q.c.solid || []).forEach(function (l) { solid.push(line(q.T, l)); }); });
    Y.st.forEach(function (q) { q.c.kerbs = kerbs.map(function (l) { return back(q.T, l); }); q.c.solid = solid.length ? solid.map(function (l) { return back(q.T, l); }) : null; });
    Y.kerbs = kerbs; Y.solid = solid; Y.lines = []; Y.st.forEach(function (q) { q.c.lines.forEach(function (l) { Y.lines.push({ p: line(q.T, l.p), k: l.k }); }); }); fresh(Y);
    var sl = g.slope && g.slope.c.slope; if (sl) { var o = g.slope.T, h0 = sl.b * sl.up; Y.slope = sl; Y.H = function (x, y) { x -= o.x; if (x <= 0 || x >= sl.end || Math.abs(y - o.y) > g.slope.c.wall + 0.25) return 0; return x < sl.b ? x * sl.up : x < sl.top ? h0 : h0 * (1 - (x - sl.top) / (sl.end - sl.top)); }; } else Y.H = function () { return 0; };
    return Y;
  }
  /* the way from stage i to the next one, as a course of its own: the driving rules count, nothing else does */
  function link(Y, i) {
    var w = Y.ways[i], B = Y.st[i + 1], v = V.VEH[V.OF[Y.cat]], S = B.c.start, all = w.lead.concat(w.p.slice(1)), t = [], o;
    for (var k = 14; k < w.p.length - 8; k += w.turn ? 24 : 40) { o = w.p[k + 2]; t.push([w.p[k][0], w.p[k][1], Math.atan2(o[1] - w.p[k][1], o[0] - w.p[k][0])]); }
    return { id: 'link', to: B.id, cat: Y.cat, start: { x: all[0][0], y: all[0][1], h: 0 }, lines: Y.lines, arrows: t, view: Y.view, labels: [], kerbs: Y.kerbs, solid: Y.solid.length ? Y.solid : null, path: [{ p: all, acts: [{ s: 0, left: 0, right: 0 }], v: v.moto ? 3.4 : w.turn ? 3 : 3.6 }],
      grade: Y.slope && function (x, y) { var q = Y.H(x + 0.2, y) - Y.H(x - 0.2, y); return [q / 0.4, 0]; },
      check: function (r) {
        var p = pose(r.s, null, B.T), dx = p.x - S.x, dy = p.y - S.y, u = dx * Math.cos(S.h) + dy * Math.sin(S.h), q = Math.abs(dy * Math.cos(S.h) - dx * Math.sin(S.h)), h = Math.abs(norm(p.h - S.h));
        if (u > -0.15 && u < 6 && q < 5 && h < 0.7) r.done = r.there = true; else if (u > 25 && q < 12 && h < 1) { r.fault('c.skip'); r.done = true; }
      } };
  }
  /* all cones stand again */
  function fresh(Y) { Y.cones = []; Y.st.forEach(function (q) { (q.c.cones || []).forEach(function (p) { p = out(q.T, p); Y.cones.push({ x: p[0], y: p[1], h: 0, k: 0 }); }); }); }
  /* the whole yard as one thing to draw */
  function scene(Y) { var q = Y.st[0], s = q.c.start, p = out(q.T, [s.x, s.y]); return { id: 'yard', yard: Y, start: { x: p[0], y: p[1], h: s.h + q.T.a }, view: Y.view, path: [], lines: [], labels: [], wall: Y.slope && q.c.wall }; }
  return { fresh: fresh, scene: scene, build: build, link: link, pose: pose, out: out, into: into, line: line };
});
