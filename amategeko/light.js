/* light.js: what ground3d.js needs to light the Kigali drive cheaply. No WebGL in here, so all of it can be tried without a browser.
     Light.sort(v)          puts the large triangles of a tile's buffer first: v.n1 corners are enough far away, v.n2 at middle distance and for the shadows
     Light.shops(l)         where a lit shop opens to the street, read from the finished walls (cells of facades.webp and yards.webp, houses.js)
     Light.plan(W, tiles)   a picture from above of the 256 m round the vehicle, painted a little at a time. By day: shade that buildings and walls throw
                            on the ground, and the darker ground at the foot of walls. When it is dark: light of the street lamps and of the shops.
                            One look-up in the shader takes the place of any number of lamps
     Light.level()          which quality suits this device, from the time between pictures
   Where lamps stand is invented (world.js), and so is who is at home and which shop is open; the same place always gets the same lights. */
(function (f) { if (typeof module === 'object') module.exports = f(); else window.Light = f(); })(function () {
  'use strict';
  var SIZE = 256, HALF = SIZE / 2, SX = 0.525, SZ = -0.45, MOVE = 22;               /* metres; SX, SZ: how far the sun throws the shade of one metre (SUN in ground3d.js) */
  /* cells with an open or glazed front, and how much light comes out */
  var SHOP = { 9: 1, 10: 1.15, 11: 0.8, 14: 0.7, 12: 0.3, 27: 0.4, 28: 0.7, 31: 0.6, 35: 0.6, 36: 0.8, 113: 0.5, 119: 0.7, 130: 1, 131: 1 };

  function sort(v) {
    if (!v || v.n1 != null) return v; var n = v.n / 3, f = new Float32Array(v.b), w = new Uint32Array(v.b), k = new Uint8Array(n), c = [0, 0, 0], i, j;
    for (i = 0; i < n; i++) {
      var o = i * 21, ax = f[o + 7] - f[o], ay = f[o + 8] - f[o + 1], az = f[o + 9] - f[o + 2], bx = f[o + 14] - f[o], by = f[o + 15] - f[o + 1], bz = f[o + 16] - f[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, A = Math.sqrt(x * x + y * y + z * z), l = Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, (ax - bx) * (ax - bx) + (ay - by) * (ay - by) + (az - bz) * (az - bz));
      j = A < 0.09 || A * A < l * 0.0016 ? 2 : A < 0.55 ? 1 : 0; k[i] = j; c[j]++;           /* A = twice the area; the second test: thinner than 4 cm, a cable */
    }
    v.n1 = c[0] * 3; v.n2 = (c[0] + c[1]) * 3; if (!c[1] && !c[2]) return v; var out = new Uint32Array(w.length), at = [0, c[0], c[0] + c[1]];
    for (i = 0; i < n; i++) { var p = at[k[i]]++ * 21, q = i * 21; for (j = 0; j < 21; j++) out[p + j] = w[q + j]; } v.b = out.buffer; return v;
  }

  /* l: [buffer, 0 facades or 100 yards]. A shop is one bay whose opening comes down to the floor; answer [x, y, z, normal x, normal z, width, how bright] */
  function LT() { return typeof window === 'object' && window.Lots; }
  function shops(l) {
    var o = []; l.forEach(function (e) {
      var v = e[0]; if (!v) return; var f = new Float32Array(v.b), c = new Int8Array(v.b), u = new Uint8Array(v.b), rows = e[1] ? 4 : 8;
      for (var i = 0; i + 5 < v.n; i += 3) {
        var h = i * 28, g = i * 7; if (c[h + 15] !== 32 || u[h + 27] < 128) continue; var U = (f[g + 4] + f[g + 11] + f[g + 18]) / 3, V = (f[g + 5] + f[g + 12] + f[g + 19]) / 3, id = Math.floor(U * 8) + 8 * Math.floor(V * rows) + e[1], k = SHOP[id]; if (!k) continue;
        var y1 = Math.min(f[g + 1], f[g + 8], f[g + 15]), y2 = Math.max(f[g + 1], f[g + 8], f[g + 15]), ax = f[g + 7] - f[g], az = f[g + 9] - f[g + 2], bx = f[g + 14] - f[g], bz = f[g + 16] - f[g + 2], w = Math.sqrt(Math.max(ax * ax + az * az, bx * bx + bz * bz)), low = Math.max(f[g + 5], f[g + 12], f[g + 19]) * rows; low -= Math.floor(low - 1e-4);
        if (w < 1.3 || y2 - y1 < 1.9 || low < 0.9) continue; var x = f[g] + (w === 0 ? 0 : (ax * ax + az * az > bx * bx + bz * bz ? ax : bx) / 2), z = f[g + 2] + (ax * ax + az * az > bx * bx + bz * bz ? az : bz) / 2, nx = c[h + 12] / 127, nz = c[h + 14] / 127;
        if (!o.some(function (q) { return Math.abs(q[0] - x) + Math.abs(q[2] - z) + Math.abs(q[1] - y1) < 0.8; })) o.push([x, y1, z, nx, nz, w, k]);
      }
    }); return o;
  }

  function fill(P, n, x0, z0, m, p, ch, val) {                                       /* a polygon into channel ch of the picture; m cells a metre */
    var y1 = 1e9, y2 = -1e9, i, k = p.length; for (i = 0; i < k; i++) { y1 = Math.min(y1, p[i][1]); y2 = Math.max(y2, p[i][1]); } var a = Math.max(1, Math.ceil((y1 - z0) * m - 0.5)), b = Math.min(n - 2, Math.floor((y2 - z0) * m - 0.5));
    for (var j = a; j <= b; j++) { var z = (j + 0.5) / m + z0, X = []; for (i = 0; i < k; i++) { var q = p[i], r = p[(i + 1) % k]; if (q[1] > z !== r[1] > z) X.push(q[0] + (r[0] - q[0]) * (z - q[1]) / (r[1] - q[1])); } X.sort(function (s, t) { return s - t; });
      for (i = 0; i + 1 < X.length; i += 2) { var s = Math.max(1, Math.ceil((X[i] - x0) * m - 0.5)), e = Math.min(n - 2, Math.floor((X[i + 1] - x0) * m - 0.5)); for (; s <= e; s++) { var c = (j * n + s) * 2 + ch; if (P[c] < val) P[c] = val; } } }
  }
  function box(p, w) { var o = [], n = p.length, i; for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; o.push([a, b, [b[0] + w[0], b[1] + w[1]], [a[0] + w[0], a[1] + w[1]]]); } o.push(p.map(function (a) { return [a[0] + w[0], a[1] + w[1]]; })); return o; }
  /* the mean over 2r+1 cells along rows or columns */
  function soft(P, T, n, ch, r, down) { var st = down ? n : 1, ot = down ? 1 : n, k = 1 / (2 * r + 1); for (var a = 0; a < n; a++) { var s = 0, i, o = a * ot; for (i = -r; i <= r; i++) s += P[(o + Math.max(0, i) * st) * 2 + ch]; for (i = 0; i < n; i++) { T[i] = s * k; s += P[(o + Math.min(n - 1, i + r + 1) * st) * 2 + ch] - P[(o + Math.max(0, i - r) * st) * 2 + ch]; } for (i = 0; i < n; i++) P[(o + i * st) * 2 + ch] = T[i]; } }

  /* H: height of the ground; gone(q): a building that is not there. Answer of step(): true when there is a new picture in plan.pic */
  function plan(W, gone) {
    var M = { pic: null, x: 0, z: 0, y: 0, dark: null, n: 0, gen: 0 }, job = null;
    function begin(x, z, dark, shopsOf) {
      var n = dark ? SIZE : SIZE * 2, l = [], seen = {}, i, j; x = Math.round(x / 8) * 8; z = Math.round(z / 8) * 8; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { var t = W.at(x + i * HALF, z + j * HALF); if (t >= 0 && !seen[t]) { seen[t] = 1; l.push(t); } }
      job = { n: n, x: x, z: z, dark: dark, P: dark ? null : new Uint8Array(n * n * 2), F: dark ? new Float32Array(n * n * 2) : null, l: [], k: 0, y: W.H(x, z) }; l.forEach(function (t) { var q = W.tile(t); if (dark) { q.th.forEach(function (e) { if (e.k === 1 || e.k === 2) job.l.push([1, e]); }); if (LT()) LT().FUEL.forEach(function (f) { if (W.at(f[0], f[1]) === t) [-3, 3].forEach(function (d) { job.l.push([1, { k: 1, x: f[0] + Math.cos(f[2]) * d, y: f[1] + Math.sin(f[2]) * d, a: f[2] }]); }); });          /* the lamps under the canopy of a petrol station */ (shopsOf && shopsOf(t) || []).forEach(function (e) { job.l.push([2, e]); }); } else { q.b.forEach(function (e) { job.l.push([3, e]); }); q.l.forEach(function (e) { if (e.k === 3 || e.k === 7) job.l.push([4, e]); }); } });
      if (dark) for (i = 0; i < 16; i++) job.l.push([5, i]); else for (i = 0; i < 4; i++) job.l.push([6, i]);
    }
    function lamp(q) { var c = Math.cos(q.a), s = Math.sin(q.a); (q.k === 1 ? [-1, 1] : [-1]).forEach(function (k) { spot(q.x - s * k * 2.2, q.y + c * k * 2.2, 27, function (dx, dz) { var d = (dx * dx + dz * dz) / 90; return d > 8 ? 0 : Math.pow(1 + d, -1.35) * (1 - d / 8); }, 0); }); }
    function shop(q) { spot(q[0] + q[3] * 1.5, q[2] + q[4] * 1.5, 7, function (dx, dz) { dx += q[3] * 1.5; dz += q[4] * 1.5; var out = dx * q[3] + dz * q[4], al = Math.abs(dz * q[3] - dx * q[4]) / (q[5] / 2 + Math.max(0, out) * 0.55 + 0.5); return out < -0.5 || out > 6.5 || al > 1.6 ? 0 : Math.min(1, out + 0.5) * (1 - out / 6.5) * Math.max(0, 1 - al * al / 2.56) / (1 + out * 0.35) * q[6]; }, 1); }
    function spot(x, z, r, f, ch) { var n = job.n, F = job.F, cx = x - job.x + HALF - 0.5, cz = z - job.z + HALF - 0.5; for (var j = Math.max(1, Math.ceil(cz - r)); j <= Math.min(n - 2, cz + r); j++) for (var i = Math.max(1, Math.ceil(cx - r)); i <= Math.min(n - 2, cx + r); i++) F[(j * n + i) * 2 + ch] += f(i - cx, j - cz); }
    function house(q) { if (gone && gone(q)) return; var p = q.p, a = job.x - HALF, b = job.z - HALF, far = p[0], h = (q.z2 - q.z > 0 ? q.z2 - q.z : 0) + q.f * 3.1 + 0.4; if (Math.abs(far[0] - job.x) > HALF + 60 || Math.abs(far[1] - job.z) > HALF + 60) return; box(p, [SX * h, SZ * h]).concat([p]).forEach(function (e) { fill(job.P, job.n, a, b, 2, e, 0, 255); }); fill(job.P, job.n, a, b, 2, p, 1, 255); }
    function wall(q) { var l = q.p, h = q.k === 7 ? 1.5 : 1.9; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], d = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1, x = (b[1] - a[1]) / d * 0.3, z = -(b[0] - a[0]) / d * 0.3, w = [SX * h, SZ * h]; fill(job.P, job.n, job.x - HALF, job.z - HALF, 2, [a, b, [b[0] + w[0], b[1] + w[1]], [a[0] + w[0], a[1] + w[1]]], 0, 255); fill(job.P, job.n, job.x - HALF, job.z - HALF, 2, [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], 1, 150); } }
    /* dark: red lamps, green shops, blue height of the ground round the middle (0.25 m steps); 16 strips */
    function strip(i) { var n = job.n, P = job.P || (job.P = new Uint8Array(n * n * 4)), F = job.F; for (var j = i * n / 16; j < (i + 1) * n / 16; j++) { var h0 = 0, h1 = 0; for (var k = 0; k < n; k++) { if (k % 4 === 0) { h0 = W.H(job.x - HALF + k, job.z - HALF + j) - job.y; h1 = W.H(job.x - HALF + k + 4, job.z - HALF + j) - job.y; } var c = (j * n + k) * 4, e = edge(k, j, n); P[c] = Math.min(255, F[c / 2] * 170 * e); P[c + 1] = Math.min(255, F[c / 2 + 1] * 230 * e); P[c + 2] = Math.max(0, Math.min(255, 128 + (h0 + (h1 - h0) * (k % 4) / 4) * 4)); P[c + 3] = 255; } } }
    function edge(i, j, n) { return Math.min(1, Math.min(i, j, n - 1 - i, n - 1 - j) / n * 8); }
    function finish(i) { var n = job.n, P = job.P, T = job.T || (job.T = new Float32Array(n)); if (i < 2) { soft(P, T, n, 0, 1, i); soft(P, T, n, 1, 3, i); return; } if (i === 3) return; for (var j = 0; j < n; j++) for (var k = 0, m = n >> 3; k < n; k++) { if (j >= m && j < n - m && k === m) k = n - m; var c = (j * n + k) * 2, e = edge(k, j, n); P[c] *= e; P[c + 1] *= e; } }
    M.step = function (x, z, dark, shopsOf, ms, stamp) {
      if (!job && (M.dark !== dark || !M.pic || Math.abs(x - M.x) > MOVE || Math.abs(z - M.z) > MOVE || M.stamp !== stamp)) { begin(x, z, dark, shopsOf); job.stamp = stamp; } if (!job) return false; var t = now(); do { var q = job.l[job.k++]; if (!q) break; [0, lamp, shop, house, wall, strip, finish][q[0]](q[1]); } while (now() - t < ms);
      if (job.k < job.l.length) return false; M.pic = job.P; M.n = job.n; M.x = job.x; M.z = job.z; M.y = job.y; M.dark = job.dark; M.stamp = job.stamp; M.gen++; job = null; return true;
    };
    return M;
  }
  function now() { return typeof performance === 'object' ? performance.now() : Date.now(); }

  /* the pace: the first pictures of a drive say nothing (things still arrive). After that the middle of 20 times between two pictures decides, so one slow
     picture changes nothing; far too slow: two steps at once. Down only, never up during a drive, so the picture does not jump to and fro */
  var STEPS = ['high', 'balanced', 'low', 'least'];
  function pacer() { var l = [], wait = 12; return function (level, d, busy) { if (d <= 0 || d > 1500) return null; if (busy) { wait = Math.max(wait, 6); if (d < 220) return null; } else if (wait > 0) { wait--; return null; } l.push(d); if (l.length < 20 && !(l.length >= 6 && l.every(function (x) { return x > 130; }))) return null; var s = l.slice().sort(function (a, b) { return a - b; }), m = s[s.length >> 1], i = STEPS.indexOf(level); l = []; if (m < 41 || i < 0 || i > 2) return null; wait = 12; return STEPS[Math.min(3, i + (m > 95 ? 2 : 1))]; }; }
  return { sort: sort, shops: shops, plan: plan, pacer: pacer, SIZE: SIZE, SHOP: SHOP };
});
