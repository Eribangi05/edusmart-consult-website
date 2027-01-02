/* impact.js: what happens when two vehicles touch in the Kigali drive (world.js, traffic.js). No drawing here.
   Both are bodies with a mass that can be pushed and turned: momentum passes from one to the other at the place of the touch, a little of it
   springs back, sheet metal and tyres take the rest. The masses are usual ones for each kind; this is for practice, not for the study of accidents.
     Impact.of(type, veh)              { m, I, hl, hw, mid } mass, turning mass, half length and width, from the rear axle to the middle
     Impact.outline(b)                 eight corners: the ends are narrower than the middle, as bumpers and handlebars are
     Impact.meet(A, B)                 null or { n: from A to B, d: how deep, p: where }     A, B { x, y (the middle), h, hl, hw }
     Impact.push(A, B, t, limit)       changes vx, vy, w of both; gives back how fast they met */
(function (f) { if (typeof module === 'object') module.exports = f(); else window.Impact = f(); })(function () {
  'use strict';
  var MASS = { bike: 95, moto: 285, pmoto: 390, police: 1500, hatch: 1080, car: 1250, wagon: 1550, carrier: 1500, suv: 1750, pickup: 1950, lorry: 4600, coaster: 5400, bus: 11500 }, SPRING = 0.12, GRIP = 0.35;
  function of(t, v, m) { var M = MASS[t] || m || 1300; return { m: M, I: M * (v.L * v.L + v.W * v.W) / 12, hl: v.L / 2, hw: v.W / 2, mid: v.L / 2 - v.ro }; }
  function corners(b) { var c = Math.cos(b.h), s = Math.sin(b.h); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (q) { return [b.x + c * b.hl * q[0] - s * b.hw * q[1], b.y + s * b.hl * q[0] + c * b.hw * q[1]]; }); }
  function within(p, b) { var c = Math.cos(b.h), s = Math.sin(b.h), x = p[0] - b.x, y = p[1] - b.y; return Math.abs(x * c + y * s) <= b.hl + 0.001 && Math.abs(-x * s + y * c) <= b.hw + 0.001; }
  /* the ends of a vehicle are rounded: cut is how far from the end it reaches its full width, end how wide the end itself is */
  function outline(b) {
    if (b.out && b.ox === b.x && b.oy === b.y && b.oh === b.h) return b.out; var c = Math.cos(b.h), s = Math.sin(b.h), two = b.hw < 0.5, u = b.hl - (two ? b.hl * 0.55 : Math.min(0.55, b.hl * 0.2)), e = b.hw * (two ? 0.3 : 0.72); b.ox = b.x; b.oy = b.y; b.oh = b.h;
    return b.out = [[b.hl, e], [u, b.hw], [-u, b.hw], [-b.hl, e], [-b.hl, -e], [-u, -b.hw], [u, -b.hw], [b.hl, -e]].map(function (q) { return [b.x + c * q[0] - s * q[1], b.y + s * q[0] + c * q[1]]; });
  }
  function meet(A, B) {
    var dx = B.x - A.x, dy = B.y - A.y, best = null; if (dx * dx + dy * dy > Math.pow(A.hl + B.hl + A.hw + B.hw, 2)) return null;
    var P = outline(A), Q = outline(B);
    for (var i = 0; i < 16; i++) {
      var W = i < 8 ? P : Q, e = W[i % 8], f = W[(i + 1) % 8], nx = f[1] - e[1], ny = e[0] - f[0], l0 = Math.sqrt(nx * nx + ny * ny), q = dx * nx + dy * ny, k, a1 = -1e9, b0 = 1e9; nx /= l0; ny /= l0; if (q < 0) { nx = -nx; ny = -ny; }
      for (k = 0; k < 8; k++) { a1 = Math.max(a1, P[k][0] * nx + P[k][1] * ny); b0 = Math.min(b0, Q[k][0] * nx + Q[k][1] * ny); }
      var d = a1 - b0; if (d <= 0) return null; if (!best || d < best.d - 0.01) best = { d: d, n: [nx, ny] };
    }
    var l = P.filter(function (p) { return within(p, B); }).concat(Q.filter(function (p) { return within(p, A); })); if (!l.length) l = [[(A.x + B.x) / 2, (A.y + B.y) / 2]];
    best.p = [0, 0]; l.forEach(function (p) { best.p[0] += p[0] / l.length; best.p[1] += p[1] / l.length; }); return best;
  }
  function push(A, B, t, limit) {
    var ax = t.p[0] - A.x, ay = t.p[1] - A.y, bx = t.p[0] - B.x, by = t.p[1] - B.y, nx = t.n[0], ny = t.n[1], tx = -ny, ty = nx;
    var rx = B.vx - B.w * by - A.vx + A.w * ay, ry = B.vy + B.w * bx - A.vy - A.w * ax, vn = rx * nx + ry * ny; if (vn >= 0) return 0; if (limit && -vn < limit) return -vn;
    function k(x, y) { var a = ax * y - ay * x, b = bx * y - by * x; return 1 / A.m + 1 / B.m + a * a / A.I + b * b / B.I; }
    function give(j, x, y) { A.vx -= j * x / A.m; A.vy -= j * y / A.m; A.w -= (ax * y - ay * x) * j / A.I; B.vx += j * x / B.m; B.vy += j * y / B.m; B.w += (bx * y - by * x) * j / B.I; }
    var j = -(1 + (vn < -1 ? SPRING : 0)) * vn / k(nx, ny), vt = rx * tx + ry * ty, f = -vt / k(tx, ty); f = Math.max(-GRIP * j, Math.min(GRIP * j, f)); give(j, nx, ny); give(f, tx, ty); return -vn;
  }
  /* tyres on the road: rolling with the brake on takes speed, sliding sideways takes more, turning on the spot stops soon */
  function rub(b, dt, along, across, spin) { var c = Math.cos(b.h), s = Math.sin(b.h), u = b.vx * c + b.vy * s, v = -b.vx * s + b.vy * c; u = u > 0 ? Math.max(0, u - along * dt) : Math.min(0, u + along * dt); v = v > 0 ? Math.max(0, v - across * dt) : Math.min(0, v + across * dt); b.vx = u * c - v * s; b.vy = u * s + v * c; b.w = b.w > 0 ? Math.max(0, b.w - spin * dt) : Math.min(0, b.w + spin * dt); return u; }
  return { of: of, meet: meet, push: push, rub: rub, corners: corners, MASS: MASS };
});
