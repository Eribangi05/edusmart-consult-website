/* a driver that follows a planned way (route.js) through the whole map, for the tests and for recordings. It uses only the wheel and the pedals, as a learner does.
   Runs in node (require) and in the page (the text of Pilot is handed to page.evaluate).
     p = Pilot(W, V, run, way, { max m/s, limit: 1 keeps to the limits of the map })    p.step() before every tick    p.i, p.P the line    p.done */
'use strict';
function Pilot(W, V, r, way, o) {
  o = o || {}; var s = r.s, v = V.VEH[s.type], P = [], hyp = function (a, b) { return Math.sqrt(a * a + b * b); }, norm = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); }, i, j, me = { i: 0, P: P, done: false };
  /* the line: the middle of the lane on the right */
  way.legs.forEach(function (g, n) {
    var last = n === way.legs.length - 1, len = Math.abs(g.s1 - g.s0), c = Math.abs(W.lane(g.e, g.k)), t = Math.min(g.e.L < 30 ? 1.5 : 6, len / 2 - 0.1); if (g.e.w < 6) c = Math.min(1.1, c);
    for (var z = n ? Math.max(0.1, t) : 0; z <= len - (last ? 0 : Math.max(0.1, t)); z += 1.5) { var q = W.on(g.e, g.s0 + g.k * z, c * g.k); P.push([q.x, q.y, n]); }
  });
  /* round the corners: a smooth curve from one road into the next */
  for (i = P.length - 2; i > 1; i--) if (P[i][2] !== P[i - 1][2] && hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) > 3) {
    var a = P[i - 1], a0 = P[i - 2], b = P[i], b1 = P[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]), ha = Math.atan2(a[1] - a0[1], a[0] - a0[0]), hb = Math.atan2(b1[1] - b[1], b1[0] - b[0]), g = L * 0.42, n = Math.ceil(L / 1.5), add = [];
    for (var k = 1; k < n; k++) { var u = k / n, w = 1 - u; add.push([w * w * w * a[0] + 3 * w * w * u * (a[0] + Math.cos(ha) * g) + 3 * w * u * u * (b[0] - Math.cos(hb) * g) + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * (a[1] + Math.sin(ha) * g) + 3 * w * u * u * (b[1] - Math.sin(hb) * g) + u * u * u * b[1], b[2]]); }
    P.splice.apply(P, [i, 0].concat(add));
  }
  /* how fast each place may be taken: bends, and braking for what comes */
  var S = [0], F = [], max = o.max || 16; for (i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (i = 0; i < P.length; i++) { var d = 4, A = P[Math.max(0, i - d)], B = P[i], C = P[Math.min(P.length - 1, i + d)], t = Math.abs(norm(Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(B[1] - A[1], B[0] - A[0]))), l = (S[Math.min(P.length - 1, i + d)] - S[Math.max(0, i - d)]) / 2 || 1; var lim = o.limit && P[i][2] != null && way.legs[P[i][2]].e.lim; F.push(i < d || i > P.length - d ? 6 : Math.max(2.2, Math.min(lim ? Math.min(max, lim / 3.6 - 0.6) : max, Math.sqrt(1.5 / Math.max(1e-4, t / l))))); }
  F[F.length - 1] = 0; for (i = F.length - 2; i >= 0; i--) F[i] = Math.min(F[i], Math.sqrt(F[i + 1] * F[i + 1] + 2 * 1.6 * (S[i + 1] - S[i])));
  me.S = S; me.step = function () {
    if (me.done) return; var x = s.x, y = s.y, mx = x + Math.cos(s.h) * v.wb / 2, my = y + Math.sin(s.h) * v.wb / 2, sp = Math.abs(s.v), best = 1e9, k = me.i; for (j = me.i; j < Math.min(P.length, me.i + 24); j++) { var q = hyp(P[j][0] - mx, P[j][1] - my); if (q < best) { best = q; k = j; } } me.i = k; me.off = best;
    s.belt = true; s.hand = 0; if (!s.on) { s.brake = 1; V.engine(s, true); return; } if (v.auto && s.gear !== 'D') { s.brake = 1; V.shift(s, 'D'); return; }
    var look = 1.6 + sp * 0.5; j = k; while (j < P.length - 1 && hyp(P[j][0] - x, P[j][1] - y) < look + v.wb / 2) j++;
    var D = Math.max(3, hyp(P[j][0] - x, P[j][1] - y)), an = norm(Math.atan2(P[j][1] - y, P[j][0] - x) - s.h); s.steerT = Math.max(-1, Math.min(1, Math.atan(2 * Math.sin(an) / D * v.wb) / (v.max * Math.PI / 180)));
    var want = F[Math.min(F.length - 1, k + Math.round(sp * 0.25))], e = want - sp; if (e > -0.15) { s.gas = Math.max(0, Math.min(1, 0.12 + e * 0.5 + Math.max(0, W.grade(x, y)[0] * Math.cos(s.h) + W.grade(x, y)[1] * Math.sin(s.h)) * 5)); s.brake = 0; } else { s.gas = 0; s.brake = Math.min(1, -e * 0.3); }
    var t = Math.abs(an) > 0.3 && sp < 9; if (k > P.length - 4) { s.gas = 0; s.brake = 1; if (sp < 0.3) me.done = true; }
  };
  return me;
}
if (typeof module === 'object') module.exports = Pilot;
