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
  /* the ground itself, the places of the stages and the ways between them: busanza.js, which adds build() here */
  /* the way from stage i to the next one, as a course of its own: the driving rules count, nothing else does. How far the learner has come is
     measured along the way (r.m.k), so that driving past the next stage in the other direction, or cutting the way short, is not "there" */
  function link(Y, i) {
    var w = Y.ways[i], B = Y.st[i + 1], v = V.VEH[V.OF[Y.cat]], S = B.c.start, all = w.lead.concat(w.p.slice(1)), t = [], o, n = all.length;
    for (var k = 14; k < w.p.length - 8; k += 44) { o = w.p[k + 2]; t.push([w.p[k][0], w.p[k][1], Math.atan2(o[1] - w.p[k][1], o[0] - w.p[k][0])]); }
    return { id: 'link', to: B.id, cat: Y.cat, start: { x: all[0][0], y: all[0][1], h: 0 }, lines: Y.lines, arrows: t, view: Y.view, labels: [], kerbs: Y.kerbs, solid: Y.solid.length ? Y.solid : null, path: [{ p: all, acts: [{ s: 0, left: 0, right: 0 }], v: v.moto ? 3.4 : 3.6, bends: 1 }],
      grade: Y.slope && function (x, y) { return [0, 0]; },
      check: function (r) {
        var p = pose(r.s, null, B.T), dx = p.x - S.x, dy = p.y - S.y, u = dx * Math.cos(S.h) + dy * Math.sin(S.h), q = Math.abs(dy * Math.cos(S.h) - dx * Math.sin(S.h)), h = Math.abs(norm(p.h - S.h)), s = r.s, m = r.m, j, b = 1e9, bi;
        if (m.k == null) m.k = 0; bi = m.k; for (j = Math.max(0, m.k - 30); j < Math.min(n, m.k + 60); j++) { var e = hyp(all[j][0] - s.x, all[j][1] - s.y); if (e < b) { b = e; bi = j; } }
        if (b < 7) { if (bi < m.k - 15) { m.back = 1; } else if (bi > m.k) { m.k = bi; m.back = 0; } } m.off = b;
        if (m.back || b > 7 && b < 90) r.note('note.way');
        if (u > -0.15 && u < 6 && q < 5 && h < 0.7 && m.k > n - 24) r.done = r.there = true; else if (m.k > n - 40 && u > 25 && q < 12 && h < 1) { r.fault('c.skip'); r.done = true; }
      } };
  }
  /* all cones stand again */
  function fresh(Y) { Y.cones = []; Y.st.forEach(function (q) { (q.c.cones || []).forEach(function (p) { p = out(q.T, p); Y.cones.push({ x: p[0], y: p[1], h: 0, k: 0 }); }); }); }
  /* the whole yard as one thing to draw */
  function scene(Y) { var q = Y.st[0], s = q.c.start, p = out(q.T, [s.x, s.y]); return { id: 'yard', yard: Y, start: { x: p[0], y: p[1], h: s.h + q.T.a }, view: Y.view, path: [], lines: [], labels: [], wall: Y.slope && q.c.wall }; }
  return { fresh: fresh, scene: scene, dense: dense, link: link, pose: pose, out: out, into: into, line: line };
});
