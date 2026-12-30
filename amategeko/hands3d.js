/* hands3d.js: the driver's two hands on the steering wheel. One sculpted hand with bones (assets/models/hand.glb, made by tools/amategeko/models/hand_rig.py)
   is bent here and drawn by ground3d.js, mirrored for the other side.
     var h = Hands3D.make(rig, wheel)      wheel: { r: radius of the rim, t: thickness beyond a car's rim, n: axis towards the driver, v: up along the wheel, u: right }
     h.step(angle, dt, calm)               angle of the wheel in radians, + = clockwise
     h.sides[i].M, .data, .dirty           place of the hand in the space of the wheel, its corners, and whether they changed
   How the hands work. Both hold the rim at about a quarter to three and go along with it. When a hand comes near the top or the bottom it lets go: the
   thumb and the fingers open one after the other, the hand lifts off, reaches back along its own side and closes again. The other hand holds the wheel
   meanwhile, and the arms never cross. While the wheel runs back by itself the rim slides through loose fingers. When the wheel stands still the hands
   come back to a quarter to three, one at a time. */
(function () {
  'use strict';
  var PI = Math.PI, D = PI / 180, HOME = 86 * D, LOW = 146 * D, TOP = 12 * D, FROM = 126 * D, NEAR = 30 * D;
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  /* a turn about an axis through a point: 3 rows of 4 */
  function turn(ax, an, p) { var c = Math.cos(an), s = Math.sin(an), k = 1 - c, x = ax[0], y = ax[1], z = ax[2], m = [c + x * x * k, x * y * k - z * s, x * z * k + y * s, 0, x * y * k + z * s, c + y * y * k, y * z * k - x * s, 0, x * z * k - y * s, y * z * k + x * s, c + z * z * k, 0]; for (var i = 0; i < 3; i++) m[i * 4 + 3] = p[i] - m[i * 4] * p[0] - m[i * 4 + 1] * p[1] - m[i * 4 + 2] * p[2]; return m; }
  function mul(a, b) { var o = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return o; }
  function on(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; }
  var ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

  function make(rig, w) {
    var B = rig.bones, WR = rig.wrist, EL = rig.elbow, AR = unit(add(EL, WR, -1)), n = rig.P.length / 3, was = null, still = 1, clock = 0, spd = 0;
    /* the frame of the grip at a place on the rim: outward, along the rim towards twelve, towards the driver. side: -1 left, 1 right */
    function frame(side, a) { var s = Math.sin(a) * side, c = Math.cos(a), R = add(add([0, 0, 0], w.u, s), w.v, c), T = add(add([0, 0, 0], w.u, -c * side), w.v, Math.sin(a)); return { R: R, T: T, N: w.n, P: add([0, 0, 0], R, w.r + w.t * 0.35) }; }
    function out(F, p) { return add(add(add(F.P, F.R, p[0]), F.T, p[1]), F.N, p[2]); }
    function into(F, p) { var q = add(p, F.P, -1); return [dot(q, F.R), dot(q, F.T), dot(q, F.N)]; }
    /* how the hand rolls about the rim and slants so that the wrist stays as straight as it can, for every 6 degrees; worked out once */
    var F0 = frame(1, HOME), E0 = out(F0, EL), W0 = out(F0, WR), RO = [], N_ = 31;
    function elbow(W) { return add(E0, add(W, W0, -1), 0.42); }
    function lay(r, y) { return mul(turn([0, 1, 0], r, [0, 0, 0]), turn([1, 0, 0], y, [0, 0, 0])); }
    (function () { var i, r, y; for (i = 0; i < N_; i++) { var F = frame(1, i * 6 * D), best = 9e9, b = [0, 0]; for (r = -75; r <= 75; r += 5) for (y = -30; y <= 30; y += 5) { var Q = lay(r * D, y * D), W = out(F, on(Q, WR)), d = unit(into(F, add(F.P, add(elbow(W), W, -1), 1))), q = dot(on(Q, AR), d), c = Math.pow(Math.acos(Math.max(-1, Math.min(1, q))), 2) + r * r * 6e-5 + y * y * 3e-4; if (c < best) { best = c; b = [r * D, y * D]; } } RO.push(b); }
      for (var k = 0; k < 4; k++) RO = RO.map(function (q, j) { var a = RO[Math.max(0, j - 1)], b2 = RO[Math.min(N_ - 1, j + 1)]; return [(a[0] + 2 * q[0] + b2[0]) / 4, (a[1] + 2 * q[1] + b2[1]) / 4]; }); var h = RO[Math.round(HOME / D / 6)].slice(); RO = RO.map(function (q) { return [q[0] - h[0], q[1] - h[1]]; }); })();
    function roll(a) { var x = Math.max(0, Math.min(N_ - 1.001, a / D / 6)), i = Math.floor(x), f = x - i; return [RO[i][0] + (RO[i + 1][0] - RO[i][0]) * f, RO[i][1] + (RO[i + 1][1] - RO[i][1]) * f]; }

    /* a: place on the rim, 0 at the top, always counted down the hand's own side; go: a reach from one place to another */
    var S = [-1, 1].map(function (k) { return { side: k, a: HOME, go: null, loose: 0, curl: [1, 1, 1, 1, 1], M: new Float32Array(16), data: rig.v.slice ? new Float32Array(rig.v.slice(0)) : new Float32Array(rig.v), dirty: true, last: null }; });
    S.forEach(function (h) { h.nb = new Int8Array(h.data.buffer); });
    function reach(h, to, T) { h.go = { a: h.a, to: to, t: 0, T: T }; }
    function step(ang, dt, calm) {
      if (was == null || dt <= 0) was = was == null ? ang : was; var d = ang - was; was = ang; dt = Math.max(1e-4, Math.min(0.1, dt)); clock += dt;
      if (Math.abs(d) > 1.6) { S.forEach(function (h) { h.a = HOME; h.go = null; }); d = 0; spd = 0; }
      spd += (d / dt - spd) * Math.min(1, dt * 12); var v = Math.abs(spd), back = d * ang < 0 && v > 3.2 && Math.abs(ang) > 0.25; still = v < 0.25 ? still + dt : 0;
      S.forEach(function (h, i) {
        var o = S[1 - i], dir = d * h.side, slip = 0;      /* dir > 0: the rim carries this hand down */
        if (h.go) { h.go.t += dt; var q = Math.min(1, h.go.t / h.go.T); h.a = h.go.a + (h.go.to - h.go.a) * sm(0.16, 0.86, q); if (q >= 1) h.go = null; }
        else {
          h.a += back ? dir * 0.3 : dir; if (back) slip = 1; var end = dir > 0 ? LOW - h.a : h.a - TOP;
          if (Math.abs(d) > 1e-5 && end < 0.06 && !back) { if (!o.go) reach(h, dir > 0 ? NEAR : FROM, Math.max(0.2, 0.36 - v * 0.025)); else slip = 1; }
          h.a = Math.max(TOP, Math.min(LOW, h.a)); if (still > 0.55 && !o.go && !h.go && Math.abs(h.a - HOME) > 34 * D) { reach(h, HOME, 0.5); }
        }
        h.loose += (slip - h.loose) * Math.min(1, dt * 14);
      });
      S.forEach(function (h) { pose(h, calm); });
    }
    function pose(h, calm) {
      var F = frame(h.side, h.a), q = h.go ? h.go.t / h.go.T : 0, up = h.go ? sm(0.08, 0.42, q) * (1 - sm(0.58, 0.95, q)) : 0, rl = roll(h.a), G = [], c = [], i;
      /* the thumb opens first and closes last; the fingers follow one another */
      for (i = 0; i < 5; i++) { var l = i === 4 ? 0 : 0.03 + i * 0.022, op = h.go ? sm(l, 0.26 + l, q) * (1 - sm(0.62 + l, 0.94 + l * 0.6, q)) : 0, idle = calm || h.go ? 0 : 0.035 * Math.sin(clock * 0.9 + h.side * 1.7 + i * 0.8) * Math.sin(clock * 0.37 + i); c[i] = 1 - w.t * 9 - op * (i === 4 ? 1.55 : 1.35 + 0.1 * (i & 1)) - h.loose * (i === 4 ? 0.62 : 0.42 + i * 0.05) + Math.min(0, idle); }
      var L = lay(rl[0] - up * 0.16, rl[1]), off = [0.004 * h.loose + 0.030 * up, 0, 0.004 * h.loose + 0.042 * up], P = add(add(F.P, F.R, off[0]), F.N, off[2]), X = function (j) { return add(add(add([0, 0, 0], F.R, L[j]), F.T, L[4 + j]), F.N, L[8 + j]); }, x = X(0), y = X(1), z = X(2), M = h.M;
      M[0] = x[0]; M[1] = x[1]; M[2] = x[2]; M[3] = 0; M[4] = y[0]; M[5] = y[1]; M[6] = y[2]; M[7] = 0; M[8] = z[0]; M[9] = z[1]; M[10] = z[2]; M[11] = 0; M[12] = P[0]; M[13] = P[1]; M[14] = P[2]; M[15] = 1;
      /* the forearm points to the elbow, which itself comes along a little */
      var W = add(add(add(P, x, WR[0]), y, WR[1]), z, WR[2]), E = elbow(W); if (h.side < 0) { var m = 2 * dot(W0, w.u), W2 = add(W, w.u, -2 * dot(W, w.u)); E = elbow(W2); E = add(E, w.u, -2 * dot(E, w.u)); m = 0; }
      var e = add(E, W, -1), g = unit([dot(e, x), dot(e, y), dot(e, z)]), ax = cross(AR, g), sl = Math.sqrt(dot(ax, ax)), an = Math.atan2(sl, dot(AR, g)); an = Math.min(an, 1.15);
      var arm = sl < 1e-5 ? ID : turn(unit(ax), an, WR);
      for (i = 0; i < B.length; i++) { var b = B[i], k, t; if (i === 0) { G[0] = arm; continue; } if (i === 1) { G[1] = ID; continue; } k = i < 14 ? c[Math.floor((i - 2) / 3)] : c[4]; t = b.ax ? turn(b.a0, b.g * k, b.p) : ID; if (b.sx) t = mul(t, turn(b.sx, b.sg * k, b.p)); G[i] = mul(G[b.up], t); }
      var key = arm.concat(c).map(function (f) { return Math.round(f * 2000); }).join(); if (key === h.key) return; h.key = key; h.curl = c; skin(h, G);
    }
    function skin(h, G) {
      var P = rig.P, N = rig.N, J = rig.J, W = rig.W, f = h.data, nb = h.nb, m = new Float32Array(12), i, j, k; G = G.map(function (g) { return new Float32Array(g); });
      for (i = 0; i < n; i++) {
        var a = i * 4, g = G[J[a]], w0 = W[a]; if (w0 > 0.996) m.set(g); else { for (k = 0; k < 12; k++) m[k] = g[k] * w0; for (j = 1; j < 4; j++) { var wj = W[a + j]; if (wj > 0.002) { g = G[J[a + j]]; for (k = 0; k < 12; k++) m[k] += g[k] * wj; } } }
        var x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], o = i * 7, q = i * 28 + 12; f[o] = m[0] * x + m[1] * y + m[2] * z + m[3]; f[o + 1] = m[4] * x + m[5] * y + m[6] * z + m[7]; f[o + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
        x = N[i * 3]; y = N[i * 3 + 1]; z = N[i * 3 + 2]; nb[q] = Math.max(-127, Math.min(127, 127 * (m[0] * x + m[1] * y + m[2] * z))); nb[q + 1] = Math.max(-127, Math.min(127, 127 * (m[4] * x + m[5] * y + m[6] * z))); nb[q + 2] = Math.max(-127, Math.min(127, 127 * (m[8] * x + m[9] * y + m[10] * z)));
      } h.dirty = true;
    }
    /* the axis a finger bends about once its spread has been taken back */
    B.forEach(function (b) { if (b.ax) { b.a0 = b.sx ? on(turn(b.sx, b.sg, [0, 0, 0]), b.ax) : b.ax; } }); S.forEach(function (h) { pose(h, true); });
    return { sides: S, step: step };
  }
  window.Hands3D = { make: make };
})();
