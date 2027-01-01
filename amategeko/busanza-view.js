/* busanza-view.js: the plan of the examination ground on a canvas (page, small map in the drive), and which camera suits which moment.
   Everything is read from busanza.js: the same outlines, the same ways. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.BusanzaView = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PI = Math.PI;
  /* ---------- the camera for the moment ----------
     q: { id part, link on the way between two parts, demo, gear, v m/s, t s since the part began, turn true shortly before a corner, last near the end of the last part, first whole examination just begun }
     driver A, front B, profile C, high D, plan and top E, tail F, side G (where the examiner stands) */
  function advise(q) {
    if (q.demo && q.first && q.t < 3.5) return 'plan';
    if (q.link) return q.demo && q.turn ? 'front' : 'driver';
    if (/^(zigzag|mzig|narrow|bends)$/.test(q.id)) return 'high';
    if (q.id === 'eight') return q.demo ? 'top' : 'high';
    if (q.id === 'tpark' || q.id === 'back') return q.gear === 'R' ? 'tail' : 'high';
    if (q.id === 'parallel') return q.gear !== 'R' && q.demo && q.t < 4 ? 'profile' : 'high';
    if (q.id === 'round') return q.demo ? 'high' : 'driver';
    if (q.id === 'finish' || q.id === 'mstop') return q.last && (q.demo || Math.abs(q.v) < 0.3) ? 'side' : 'driver';
    if (q.demo && (q.id === 'slope' || q.id === 'hill' || q.id === 'brake')) return 'profile';
    return 'driver';
  }
  /* a corner within the next metres of the way (points 0.3 m apart) */
  function turning(p, k, m) { var a = p[k], b = p[Math.min(p.length - 1, k + 3)], c = p[Math.min(p.length - 1, k + Math.round(m / 0.3))], d = p[Math.min(p.length - 1, k + Math.round(m / 0.3) + 3)]; if (!a || !b || !c || !d || c === d || a === b) return false; var h = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); while (h > PI) h -= 2 * PI; while (h < -PI) h += 2 * PI; return Math.abs(h) > 0.6; }

  /* ---------- the plan ---------- */
  function fit(b, w, h) { var k = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])); return { k: k, x: w / 2 - (b[0] + b[2]) / 2 * k, y: h / 2 - (b[1] + b[3]) / 2 * k }; }
  /* how high the picture must be for this width */
  function box(Y) { var b = Y.view, m = 5; return [b[0] - m, b[1] - m, b[2] + m, b[3] + m]; }
  function lines(g, l) { g.beginPath(); l.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); }
  /* the ground, the way of this category and its numbers. o: { box, route, numbers, names } */
  function paint(g, w, h, Y, o) {
    o = o || {}; var B = Y.site, f = fit(o.box || box(Y), w, h), px = 1 / f.k; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#6f7f4c'; g.fillRect(0, 0, w, h); g.setTransform(f.k, 0, 0, f.k, f.x, f.y);
    var p = B.pad; g.fillStyle = '#6a635b'; g.fillRect(p[0], p[1], p[2] - p[0], p[3] - p[1]); g.fillRect(B.gate[0][0] - B.gate[1] / 2, p[1] - 40, B.gate[1], 41);
    g.lineJoin = 'round'; B.islands.forEach(function (q) { lines(g, q.p); g.closePath(); g.fillStyle = q.k === 'pave' ? '#c2a47c' : '#7d9150'; g.fill(); g.lineWidth = Math.max(0.2, px); g.strokeStyle = '#23262b'; g.stroke(); });
    B.stations.forEach(function (q) {
      g.save(); g.translate(q.T.x, q.T.y); g.rotate(q.T.a); var c = q.c; if (c.slope) { var W = c.wall; g.fillStyle = '#8b8378'; g.fillRect(0, -W, c.slope.end, 2 * W); g.fillStyle = '#a59c8f'; g.fillRect(c.slope.b, -W, c.slope.top - c.slope.b, 2 * W); g.lineWidth = Math.max(0.3, px); g.strokeStyle = '#23262b'; [-W, W].forEach(function (y) { lines(g, [[0, y], [c.slope.end, y]]); g.stroke(); }); }
      if (q.id !== 'round') (c.lines || []).forEach(function (l) { if (l.k === 'kerb') return; g.lineWidth = Math.max(l.k === 'sensor' ? 0.3 : 0.14, px * 0.8); g.strokeStyle = l.k === 'sensor' ? '#f0c419' : '#f4f3ee'; lines(g, l.p); g.stroke(); }); g.fillStyle = '#fff'; (c.bars || []).forEach(function (r) { g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); }); g.restore();
    });
    g.lineWidth = Math.max(0.12, px * 0.7); B.lines.forEach(function (l, i) { g.strokeStyle = B.yellow.indexOf(i) < 0 ? '#e9e6dd' : '#f0c419'; lines(g, l); g.stroke(); });
    if (o.route) way(g, Y, px, o);
    g.restore(); return f;
  }
  function parts(Y) {                                                    /* the way inside every part and between them, in the measures of the ground */
    if (Y.trace) return Y.trace; var o = []; Y.st.forEach(function (q, i) { q.c.path.forEach(function (l, n) { var p = l.p, e = q.end; if (Y.ways[i] && n === q.c.path.length - 1 && e) { var k = 0, b = 1e9; p.forEach(function (z, j) { var d = Math.abs(z[0] - e[0]) + Math.abs(z[1] - e[1]); if (d < b) { b = d; k = j; } }); p = p.slice(0, k + 1); } var c = Math.cos(q.T.a), s = Math.sin(q.T.a); o.push({ i: i, rev: !!l.rev, p: p.map(function (z) { return [q.T.x + z[0] * c - z[1] * s, q.T.y + z[0] * s + z[1] * c]; }) }); }); if (Y.ways[i]) o.push({ i: i, way: 1, p: Y.ways[i].p }); });
    o.forEach(function (q) { q.n = 0; for (var j = 1; j < q.p.length; j++) q.n += Math.hypot(q.p[j][0] - q.p[j - 1][0], q.p[j][1] - q.p[j - 1][1]); }); return Y.trace = o;
  }
  function way(g, Y, px, o) {
    var l = parts(Y).slice().sort(function (a, b) { return (a.rev ? 1 : 0) - (b.rev ? 1 : 0); }), W = Math.max(0.9, px * 2.6); g.lineCap = 'round'; [['rgba(10,20,40,.55)', W + px * 2], [null, W]].forEach(function (s) { l.forEach(function (q) { g.lineWidth = s[1]; g.strokeStyle = s[0] || (q.rev ? '#ff8a3c' : q.way ? '#58b6ff' : '#ffd43b'); lines(g, q.p); g.stroke(); }); });
    /* small arrows along the way */
    l.forEach(function (q) { if (q.n < 14) return; var step = Math.max(16, px * 46), d = step / 2, j, run = 0; for (j = 1; j < q.p.length; j++) { var a = q.p[j - 1], b = q.p[j], n = Math.hypot(b[0] - a[0], b[1] - a[1]); run += n; if (run < d || !n) continue; d += step; g.save(); g.translate(b[0], b[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); var r = Math.max(1.4, px * 5.5); g.fillStyle = '#0d1b33'; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.7, r * 0.75); g.lineTo(-r * 0.7, -r * 0.75); g.closePath(); g.fill(); g.restore(); } });
    if (o.numbers) marks(Y, px).forEach(function (q) { var r = px * 11 * (o.big || 1); g.beginPath(); g.arc(q.x, q.y, r, 0, 2 * PI); g.fillStyle = '#12356b'; g.fill(); g.lineWidth = px * 2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '700 ' + (px * 13 * (o.big || 1)) + 'px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.n, q.x, q.y + px * 0.8); });
  }
  /* where the numbers stand: beside the start of each part, never on top of each other */
  function marks(Y, px) {
    var o = []; Y.st.forEach(function (q, i) { var l = parts(Y).filter(function (z) { return z.i === i && !z.way; })[0].p, m = l[Math.floor(l.length * (q.id === 'start' ? 0.2 : 0.45))], a = q.T.a, best = null; [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]].forEach(function (d) { [15, 26, 40].forEach(function (r, n) { var x = m[0] + (d[0] * Math.cos(a) - d[1] * Math.sin(a)) * r * px, y = m[1] + (d[0] * Math.sin(a) + d[1] * Math.cos(a)) * r * px, bad = n * 4 + (d[0] && d[1] ? 1 : 0); o.forEach(function (e) { if (Math.hypot(e.x - x, e.y - y) < px * 26) bad += 60; }); if (x < Y.view[0] + px * 6 || x > Y.view[2] - px * 6 || y < Y.view[1] + px * 6 || y > Y.view[3] - px * 6) bad += 80; if (!best || bad < best.bad) best = { x: x, y: y, n: i + 1, bad: bad }; }); }); o.push(best); }); return o;
  }
  /* the vehicle on the plan */
  function dot(g, f, s, v, k) { g.save(); g.setTransform(f.k, 0, 0, f.k, f.x, f.y); g.translate(s.x, s.y); g.rotate(s.h); var r = Math.max(v.L * 0.62, 7 * (k || 1) / f.k), m = v.wb / 2; g.translate(m, 0); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.75, r * 0.62); g.lineTo(-r * 0.4, 0); g.lineTo(-r * 0.75, -r * 0.62); g.closePath(); g.fillStyle = '#e02b2b'; g.fill(); g.lineWidth = 2 / f.k; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
  /* metres: of every part and of the way after it, and all together */
  function metres(Y) { var o = Y.st.map(function () { return [0, 0]; }); parts(Y).forEach(function (q) { o[q.i][q.way ? 1 : 0] += q.n; }); return { l: o, all: o.reduce(function (a, q) { return a + q[0] + q[1]; }, 0) }; }
  return { advise: advise, turning: turning, paint: paint, box: box, dot: dot, parts: parts, metres: metres };
});
