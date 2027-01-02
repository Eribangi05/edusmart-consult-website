/* ground3d.js: draws the examination ground and the vehicle in 3D with plain WebGL 1 (no library, no blob: address, works offline).
   Every camera shows the same model, so the driver's view, the view from above and the outside views always agree. Without
   WebGL it falls back to a drawing from above. Pictures and models come from assets/world and assets/models; until they are
   there, or if one is missing, simple built-in shapes are drawn. The booklet gives the ground; vehicles and surroundings are ours.

   var S = Ground3D.create(canvas)     S.ok: WebGL works
   S.load(course, type)                type: car auto truck coaster bus moto. Returns at once; models arrive while driving.
   S.size()                            call every frame or on resize (reads the canvas rectangle, sets the resolution; S.r, S.d)
   S.draw(state, options)              options: time, dt (seconds), guide, lights, npc, hot (vehicle flashes red), hands (false = hide
                                       the driver's hands), mirrors ([{x,y,w,h,side}] old frames over the picture; not needed any
                                       more, the glass of the 3D mirrors is live; add mirrors.auto = true to use the frames only
                                       while there is no 3D cockpit yet)
   S.set(name)                         camera, glides over: 'driver' 'chase' 'over' 'examiner' (old names: 'top' = over, 'side'). S.cam = now
   S.look(where)                       'left' 'right' 'back' or '' (ahead); the same as S.yaw = -1.25, 1.25, Math.PI, 0 radians
   S.zoom                              0.5 to 2.2, outside cameras
   S.near                              0.6 to 1.25, the width of view of the cameras in or on the vehicle
   S.pitch                             up (+) or down (-) in radians
   S.pad = {b: px, t: px}              CSS pixels covered by controls below / above: the picture is composed for the free part
   S.cluster(canvas)  S.screen(canvas) puts a 2D canvas on the dials / the middle screen. Call again whenever it was redrawn; not every
                                       frame. Sizes 1024x384 and 512x256 (powers of two are not required). Same for every vehicle.
   S.panel(name, canvas)               the same for any live face: 'cluster' 'screen' 'knob_face' 'gate_face' (128x128). It is read again
                                       when canvas.dirty is true (then set to false) or when S.panel is called again.
   S.pick(x, y)                        name of the cockpit part under a finger, CSS pixels inside the canvas, or null
   S.project(name)                     {x, y, w, h} of a part on the screen, CSS pixels inside the canvas, or null when not in sight
   S.hot(name)                         makes a part of the cockpit glow (a list of names is fine too); S.hot(null) stops it
   S.names()                           all part names of the present cockpit: steering cluster screen hazard stalk_left stalk_right
                                       handbrake lever_manual selector pedal_clutch pedal_brake pedal_gas mirror_left mirror_mid mirror_right ...
   S.wheelAngle(state)                 turn of the steering wheel in radians, + = clockwise. Also Ground3D.wheelAngle(state)
   S.quality(q)                        'high' 'balanced' 'low' 'auto' (default: steps down by itself when pictures come slowly). Returns the present one
   S.ready(f)                          calls f once when everything for the loaded course is in or known to be missing
   S.still(state, options)             draw once with everything that is in, for a still picture (after S.ready)
   S.has()                             {cockpit, vehicle}: true when the real model is on the screen, false while the simple shapes are
   S.guide(points, reverse)  S.spot(x, y, up)  S.free()  S.tris()  S.calls  S.blink   as before
   Portrait of the examiner for the instruction panel: assets/world/examiner-portrait.webp */
(function () {
  'use strict';
  var PI = Math.PI, V = function () { return window.Vehicle; };
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }, subt = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, mul = function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, len = function (a) { return Math.sqrt(dot(a, a)); }, unit = function (a) { var l = len(a) || 1; return mul(a, 1 / l); };
  /* materials: 0 matte, 1 paint, 2 glass, 3 metal, 4 asphalt, 5 grass, 6 leaves, 7 road paint; 10 head, 11 brake, 12 left, 13 right, 14 reverse lamp */
  function Mesh() { this.t = []; }
  Mesh.prototype = {
    tri: function (a, b, c, col, m) { this.t.push([a, b, c, col, m || 0]); return this; },
    quad: function (a, b, c, d, col, m) { return this.tri(a, b, c, col, m).tri(a, c, d, col, m); },
    /* rings of points joined along the length; closed ends */
    loft: function (rings, col, m, open) {
      var n = rings[0].length, i, j, f = typeof col === 'function' ? col : function () { return col; };
      for (i = 0; i < rings.length - 1; i++) for (j = 0; j < n; j++) { if (open && j === n - 1) continue; var k = (j + 1) % n; this.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], f(i, j), m); }
      if (!open) [0, rings.length - 1].forEach(function (e) { var r = rings[e], c = [0, 0, 0]; r.forEach(function (p) { c = add(c, p); }); c = mul(c, 1 / n); for (j = 0; j < n; j++) this.tri(c, r[j], r[(j + 1) % n], f(e, j), m); }, this);
      return this;
    },
    box: function (x1, y1, z1, x2, y2, z2, col, m) {
      var p = function (a, b, c) { return [a ? x2 : x1, b ? y2 : y1, c ? z2 : z1]; };
      [[p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]].forEach(function (q) { this.quad(q[0], q[1], q[2], q[3], col, m); }, this); return this;
    },
    tube: function (a, b, r, col, m, n, r2) {
      n = n || 8; var d = unit(subt(b, a)), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), A = [], B = [];
      for (var i = 0; i < n; i++) { var t = i / n * 2 * PI, o = add(mul(u, Math.cos(t)), mul(w, Math.sin(t))); A.push(add(a, mul(o, r))); B.push(add(b, mul(o, r2 == null ? r : r2))); }
      return this.loft([A, B], col, m);
    },
    ball: function (c, r, col, m, s, n) { n = n || 10; s = s || [1, 1, 1]; var R = []; for (var i = 0; i <= n / 2 + 1; i++) { var f = i / (n / 2 + 1) * PI, g = []; for (var j = 0; j < n; j++) { var t = j / n * 2 * PI; g.push([c[0] + r * s[0] * Math.sin(f) * Math.cos(t), c[1] + r * s[1] * Math.cos(f), c[2] + r * s[2] * Math.sin(f) * Math.sin(t)]); } R.push(g); } return this.loft(R, col, m); },
    torus: function (c, ax, up, R, r, col, m, n, k) { n = n || 24; k = k || 7; var rg = []; for (var i = 0; i <= n; i++) { var t = i / n * 2 * PI, d = add(mul(ax, Math.cos(t)), mul(up, Math.sin(t))), nn = unit(cross(ax, up)), g = []; for (var j = 0; j < k; j++) { var a = j / k * 2 * PI; g.push(add(c, add(mul(d, R + r * Math.cos(a)), mul(nn, r * Math.sin(a))))); } rg.push(g); } for (i = 0; i < n; i++) for (j = 0; j < k; j++) this.quad(rg[i][j], rg[i][(j + 1) % k], rg[i + 1][(j + 1) % k], rg[i + 1][j], col, m); return this; },    /* smooth normals, but keep hard edges. One corner = 28 bytes: place 3 floats, normal 3 bytes + material, picture place 2 floats, colour 4 bytes */
    data: function () {
      /* the corners that meet at one place, found by whole numbers (words as keys took most of the time) */
      var map = new Map(), T = this.t, i, j, L = new Array(T.length * 3);
      T.forEach(function (t, n) { t.n = cross(subt(t[1], t[0]), subt(t[2], t[0])); t.w = len(t.n); t.n = unit(t.n); for (j = 0; j < 3; j++) { var p = t[j], x = Math.round(p[0] * 500), y = Math.round(p[1] * 500), z = Math.round(p[2] * 500), h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791), l = map.get(h), f = l; while (l && (l.x !== x || l.y !== y || l.z !== z)) l = l.m; if (!l) { l = { x: x, y: y, z: z, l: [], m: f || null }; map.set(h, l); } l.l.push(t); L[n * 3 + j] = l.l; } });
      var v = vbuf(T.length * 3), q = 0;
      for (i = 0; i < T.length; i++) { var t = T[i], tn = t.n, ax = Math.abs(tn[1]) > 0.7 ? 1 : Math.abs(tn[0]) > Math.abs(tn[2]) ? 0 : 2; for (j = 0; j < 3; j++, q++) {
        var s = [0, 0, 0], l = L[q], p = t[j]; for (var g = 0; g < l.length; g++) { var o = l[g], d = dot(o.n, tn); if (Math.abs(d) > 0.72 && o.w > 1e-9 && o[4] === t[4]) { d = (d < 0 ? -1 : 1) * o.w; s[0] += o.n[0] * d; s[1] += o.n[1] * d; s[2] += o.n[2] * d; } } s = unit(s);
        v.put(q, p[0], p[1], p[2], s[0], s[1], s[2], t[4] / 127, t[5] ? t[5][j][0] : p[ax === 0 ? 2 : 0], t[5] ? t[5][j][1] : p[ax === 1 ? 2 : 1], t[3][0], t[3][1], t[3][2], t[3].length > 3 ? t[3][3] : 1); } }
      return v;
    }
  };
  function vbuf(n) {
    var b = new ArrayBuffer(n * 28), f = new Float32Array(b), c = new Int8Array(b), u = new Uint8ClampedArray(b);
    return { b: b, n: n, put: function (i, x, y, z, nx, ny, nz, m, s, t, r, g, bl, a) { var k = i * 7, h = i * 28; f[k] = x; f[k + 1] = y; f[k + 2] = z; c[h + 12] = Math.round(nx * 127); c[h + 13] = Math.round(ny * 127); c[h + 14] = Math.round(nz * 127); c[h + 15] = Math.round(m * 127); f[k + 4] = s; f[k + 5] = t; u[h + 24] = Math.round(r * 255); u[h + 25] = Math.round(g * 255); u[h + 26] = Math.round(bl * 255); u[h + 27] = Math.round(a * 255); } };
  }

  /* ---------- vehicles: x forward from the rear axle, y up, z to the right ---------- */
  var BLACK = hex('#15171b'), TYRE = hex('#1d1f23'), GLASS = hex('#1c2a36'), CHROME = hex('#c9ced6'), WHITE = hex('#f4f5f7'), HEAD = hex('#eef4ff'), RED = hex('#a5121b'), AMBER = hex('#c9730f'), TRIM = hex('#2a2d33');
  var PAINT = { car: '#f0f1f2', auto: '#f0f1f2', truck: '#e08a12', coaster: '#f2f4f7', bus: '#f2f4f7', moto: '#c8202f', jeep: '#eceded', hatch: '#eceded', pickup: '#eceded', jeepA: '#eceded', hatchA: '#eceded', pickupA: '#eceded' };
  function sect(x, w, yb, ys, yt) { var h = [[w * 0.86, yb], [w * 0.985, yb + 0.1], [w, yb + (ys - yb) * 0.55], [w * 0.985, ys - 0.03], [w * 0.93, ys + (yt - ys) * 0.5], [w * 0.74, yt], [w * 0.36, yt + 0.02]], o = []; h.forEach(function (p) { o.push([x, p[1], p[0]]); }); h.slice().reverse().forEach(function (p) { o.push([x, p[1], -p[0]]); }); return o; }
  function wheel(R, W, n, twin) {
    var m = new Mesh(), k = 26, i, prof = [[-W / 2, R * 0.62], [-W / 2, R * 0.93], [-W * 0.36, R], [W * 0.36, R], [W / 2, R * 0.93], [W / 2, R * 0.62]];
    for (i = 0; i < k; i++) { var a = i / k * 2 * PI, b = (i + 1) / k * 2 * PI; for (var j = 0; j < prof.length - 1; j++) { var p = prof[j], q = prof[j + 1]; m.quad([p[1] * Math.cos(a), p[1] * Math.sin(a), p[0]], [q[1] * Math.cos(a), q[1] * Math.sin(a), q[0]], [q[1] * Math.cos(b), q[1] * Math.sin(b), q[0]], [p[1] * Math.cos(b), p[1] * Math.sin(b), p[0]], TYRE, 0); } }
    [-1, 1].forEach(function (s) { var z = s * W * 0.4; for (i = 0; i < k; i++) { var a = i / k * 2 * PI, b = (i + 1) / k * 2 * PI, sp = Math.floor(i * n * 2 / k) % 2, r0 = R * 0.16, r1 = R * 0.63, c = sp ? CHROME : BLACK, zz = sp ? z + s * 0.012 : z - s * 0.02;
      m.quad([r0 * Math.cos(a), r0 * Math.sin(a), zz], [r1 * Math.cos(a), r1 * Math.sin(a), zz], [r1 * Math.cos(b), r1 * Math.sin(b), zz], [r0 * Math.cos(b), r0 * Math.sin(b), zz], c, 3); m.quad([r1 * 0.94 * Math.cos(a), r1 * 0.94 * Math.sin(a), z + s * 0.015], [r1 * Math.cos(a), r1 * Math.sin(a), z + s * 0.015], [r1 * Math.cos(b), r1 * Math.sin(b), z + s * 0.015], [r1 * 0.94 * Math.cos(b), r1 * 0.94 * Math.sin(b), z + s * 0.015], CHROME, 3); m.tri([0, 0, z + s * 0.03], [r0 * 1.1 * Math.cos(a), r0 * 1.1 * Math.sin(a), z + s * 0.02], [r0 * 1.1 * Math.cos(b), r0 * 1.1 * Math.sin(b), z + s * 0.02], CHROME, 3); } });
    return m;
  }
  function arch(m, x, y, R, z, s) { for (var i = 0; i < 14; i++) { var a = i / 14 * PI * 1.16 - 0.25, b = (i + 1) / 14 * PI * 1.16 - 0.25; m.tri([x, y, z * s], [x + R * Math.cos(a), y + R * Math.sin(a), z * s], [x + R * Math.cos(b), y + R * Math.sin(b), z * s], BLACK, 0); } }
  function lamp(m, x, y, z, w, h, col, mat, dx) { m.quad([x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x + (dx || 0), y + h / 2, z + w / 2], [x + (dx || 0), y + h / 2, z - w / 2], col, mat); }

  function carMesh(v, paint) {
    var b = new Mesh(), g = new Mesh(), xt = new Mesh(), c = hex(paint), S = [[-0.75, 0.70, 0.34, 0.58, 0.62], [-0.71, 0.79, 0.26, 0.82, 0.9], [-0.6, 0.835, 0.23, 0.93, 0.99], [-0.2, 0.855, 0.21, 0.95, 1.0], [1.2, 0.86, 0.2, 0.93, 0.98], [2.3, 0.86, 0.2, 0.91, 0.985], [2.62, 0.855, 0.21, 0.88, 0.97], [3.0, 0.835, 0.22, 0.82, 0.915], [3.28, 0.78, 0.23, 0.74, 0.83], [3.4, 0.70, 0.25, 0.65, 0.72], [3.45, 0.62, 0.3, 0.55, 0.6]];
    var RG = S.map(function (s) { return sect(s[0], s[1], s[2], s[3], s[4]); });
    /* open above the seats, so that the driver sees the dashboard and not the bodywork */
    for (var q0 = 0; q0 < RG.length - 1; q0++) for (var j0 = 0; j0 < 14; j0++) { if (q0 >= 2 && q0 <= 4 && j0 >= 5 && j0 <= 7) continue; b.quad(RG[q0][j0], RG[q0][(j0 + 1) % 14], RG[q0 + 1][(j0 + 1) % 14], RG[q0 + 1][j0], c, 1); }
    [0, RG.length - 1].forEach(function (e) { for (var j1 = 1; j1 < 13; j1++) b.tri(RG[e][0], RG[e][j1], RG[e][j1 + 1], c, 1); });
    b.box(-0.55, 0.55, -0.7, 0.5, 0.62, 0.7, BLACK, 0); [-1, 1].forEach(function (s) { b.box(0.62, 0.55, s * 0.12, 0.78, 1.0, s * 0.58, hex('#3a3f49'), 0); b.box(0.64, 1.02, s * 0.25, 0.72, 1.17, s * 0.45, hex('#3a3f49'), 0); });
    var A = [2.55, 0.955, 0.70], A2 = [1.62, 1.425, 0.565], C = [-0.56, 0.98, 0.70], C2 = [-0.12, 1.41, 0.555], M = [1.02, 0.96, 0.775], M2 = [0.98, 1.44, 0.60];
    var m = function (p, s) { return [p[0], p[1], p[2] * s]; };
    /* roof with a little crown */
    var rf = []; for (var i = 0; i <= 6; i++) { var t = i / 6, x = C2[0] + (A2[0] - C2[0]) * t, y = 1.415 + Math.sin(t * PI) * 0.055, w = 0.555 + Math.sin(t * PI) * 0.035; rf.push([[x, y - 0.03, w], [x, y + 0.012, w * 0.86], [x, y + 0.03, w * 0.4], [x, y + 0.03, -w * 0.4], [x, y + 0.012, -w * 0.86], [x, y - 0.03, -w]]); }
    b.loft(rf, c, 1);
    [-1, 1].forEach(function (s) {
      b.tube(m(A, s), m(A2, s), 0.032, c, 1, 6); b.tube(m(C, s), m(C2, s), 0.05, c, 1, 6); b.tube(m(M, s), m(M2, s), 0.028, BLACK, 0, 6); b.tube(m(A2, s), m(C2, s), 0.024, c, 1, 6);
      b.quad(m(C, s), m([-0.2, 0.97, 0.775], s), m([0.12, 1.42, 0.585], s), m(C2, s), c, 1);
      g.quad(m([2.42, 0.96, 0.745], s), m(M, s), m(M2, s), m([1.58, 1.42, 0.575], s), GLASS, 2); g.quad(m(M, s), m([-0.2, 0.97, 0.775], s), m([0.12, 1.42, 0.585], s), m(M2, s), GLASS, 2);
      xt.ball(m([2.12, 1.03, 0.93], s), 0.1, c, 1, [0.55, 0.75, 1.1], 12); xt.tube(m([2.14, 1.0, 0.8], s), m([2.13, 1.02, 0.9], s), 0.025, BLACK, 0, 5);
      arch(b, 0, 0.31, 0.385, 0.866, s); arch(b, 2.55, 0.31, 0.385, 0.866, s);
      b.box(0.42, 0.2, 0.845 * s, 2.12, 0.27, 0.868 * s, TRIM, 0); b.box(1.05, 0.79, 0.855 * s, 1.24, 0.815, 0.875 * s, CHROME, 3); b.box(0.05, 0.79, 0.855 * s, 0.24, 0.815, 0.875 * s, CHROME, 3);
      b.quad([1.0, 0.3, 0.869 * s], [1.012, 0.3, 0.869 * s], [1.012, 0.93, 0.866 * s], [1.0, 0.93, 0.866 * s], BLACK, 0);
      /* lamps wrap round the corners */
      b.quad([3.415, 0.55, 0.4 * s], [3.37, 0.55, 0.725 * s], [3.24, 0.765, 0.775 * s], [3.335, 0.735, 0.44 * s], HEAD, 10); b.quad([3.38, 0.56, 0.728 * s], [3.2, 0.6, 0.808 * s], [3.1, 0.755, 0.805 * s], [3.24, 0.765, 0.78 * s], AMBER, s < 0 ? 12 : 13);
      b.quad([-0.765, 0.66, 0.40 * s], [-0.745, 0.66, 0.78 * s], [-0.715, 0.87, 0.80 * s], [-0.745, 0.87, 0.42 * s], RED, 11); b.quad([-0.745, 0.66, 0.785 * s], [-0.52, 0.69, 0.862 * s], [-0.5, 0.85, 0.856 * s], [-0.715, 0.87, 0.805 * s], AMBER, s < 0 ? 12 : 13); b.quad([-0.768, 0.665, 0.62 * s], [-0.752, 0.665, 0.77 * s], [-0.742, 0.735, 0.78 * s], [-0.758, 0.735, 0.62 * s], AMBER, s < 0 ? 12 : 13); b.quad([-0.76, 0.6, 0.42 * s], [-0.745, 0.6, 0.62 * s], [-0.735, 0.67, 0.62 * s], [-0.75, 0.67, 0.42 * s], WHITE, 14);
    });
    g.quad(m(A, 1), m(A, -1), m(A2, -1), m(A2, 1), GLASS, 2); g.quad(m(C, 1), m(C, -1), m(C2, -1), m(C2, 1), GLASS, 2);
    b.box(3.43, 0.36, -0.42, 3.462, 0.52, 0.42, BLACK, 0); b.box(3.455, 0.42, -0.24, 3.475, 0.51, 0.24, hex('#f3d33c'), 0); b.box(-0.775, 0.5, -0.24, -0.755, 0.6, 0.24, hex('#f3d33c'), 0); b.box(3.39, 0.62, -0.34, 3.43, 0.66, 0.34, CHROME, 3);
    /* drawn for 4.2 x 1.72 m, wheelbase 2.55: stretched to the size the simulator uses */
    [b, g, xt].forEach(function (q) { q.t.forEach(function (t) { for (var i = 0; i < 3; i++) { var p = t[i], x = p[0]; t[i] = [x < 0 ? x * v.ro / 0.75 : x < 2.55 ? x * v.wb / 2.55 : v.wb + (x - 2.55) * v.fo / 0.9, p[1], p[2] * v.W / 1.72]; } }); });
    return { ext: xt, body: b, glass: g, wheel: wheel(0.325, 0.2, 5), wr: 0.325, wz: v.W / 2 - 0.125, eye: [1.17, 1.17, -0.36], sw: [1.67, 0.86, -0.36], dash: [1.93, 0.915], cab: 0.79 };
  }
  function boxy(v, o) {          /* bus, coaster, lorry cab: a rounded box with real windows */
    var b = new Mesh(), g = new Mesh(), c = hex(o.paint), W = v.W / 2, x1 = o.x1 == null ? -v.ro : o.x1, x2 = v.wb + v.fo, H = o.H, F = o.floor, gl = o.glass, top = o.top, r = 0.16;
    function ring(x, k, dy) { var w = W * k, h1 = F, h2 = H - (dy || 0); return [[x, h1, w - 0.05], [x, h1 + 0.1, w], [x, gl, w], [x, top, w * 0.985], [x, h2 - r * 0.4, w * 0.95], [x, h2, w * 0.82], [x, h2, -w * 0.82], [x, h2 - r * 0.4, -w * 0.95], [x, top, -w * 0.985], [x, gl, -w], [x, h1 + 0.1, -w], [x, h1, -w + 0.05]]; }
    var rs = [[x1, 0.9, 0.12], [x1 + 0.06, 0.975, 0.03], [x1 + 0.25, 1, 0], [x2 - 0.45, 1, 0], [x2 - 0.12, 0.985, 0.03], [x2, 0.9, 0.16]].map(function (q) { return ring(q[0], q[1], q[2]); });
    /* sides: leave the window band open, then glaze it */
    for (var i = 0; i < rs.length - 1; i++) for (var j = 0; j < 12; j++) { if ((j === 2 || j === 8)) continue; b.quad(rs[i][j], rs[i][(j + 1) % 12], rs[i + 1][(j + 1) % 12], rs[i + 1][j], j === 0 || j === 10 || j === 11 ? TRIM : o.band && (j === 1 || j === 9) ? c : c, 1); }
    var n = o.win, L = x2 - 0.12 - x1; for (i = 0; i <= n; i++) { var x = x1 + 0.1 + (L - 0.1) * i / n; [-1, 1].forEach(function (s) { b.quad([x - 0.05, gl, W * 1.001 * s], [x + 0.05, gl, W * 1.001 * s], [x + 0.05, top, W * 0.987 * s], [x - 0.05, top, W * 0.987 * s], i === n ? c : BLACK, i === n ? 1 : 0); }); }
    [-1, 1].forEach(function (s) {
      g.quad([x1 + 0.05, gl, W * 0.995 * s], [x2 - 0.06, gl, W * 0.985 * s], [x2 - 0.06, top, W * 0.97 * s], [x1 + 0.05, top, W * 0.98 * s], GLASS, 2);
      o.arch.forEach(function (x) { arch(b, x, o.wr, o.wr * 1.2, W * 1.004, s); });
      lamp(b, x2 + 0.012, F + 0.42, s * W * 0.68, 0.34, 0.2, HEAD, 10); lamp(b, x2 + 0.008, F + 0.42, s * W * 0.9, 0.12, 0.2, AMBER, s < 0 ? 12 : 13);
      if (o.x1 == null) { lamp(b, x1 - 0.01, F + 0.5, s * W * 0.78, 0.16, 0.34, RED, 11); lamp(b, x1 - 0.01, F + 0.8, s * W * 0.78, 0.16, 0.16, AMBER, s < 0 ? 12 : 13); lamp(b, x1 - 0.01, F + 0.24, s * W * 0.78, 0.16, 0.12, WHITE, 14); }
      b.box(x2 - 0.1, top - 0.55, s * (W + 0.1), x2 + 0.02, top - 0.12, s * (W + 0.32), BLACK, 0); b.tube([x2 - 0.05, top - 0.2, s * W * 0.95], [x2 - 0.04, top - 0.2, s * (W + 0.12)], 0.02, BLACK, 0, 5);
      if (o.stripe) b.quad([x1 + 0.25, F + 0.35, W * 1.003 * s], [x2 - 0.45, F + 0.35, W * 1.003 * s], [x2 - 0.45, F + 0.62, W * 1.003 * s], [x1 + 0.25, F + 0.5, W * 1.003 * s], hex(o.stripe), 1);
    });
    /* front: skin below the glass, windscreen, skin above */
    var fr = function (y, k) { return [[x2 + 0.004, y, W * k], [x2 + 0.004, y, -W * k]]; }, a = fr(F, 0.86), d = fr(o.ws, 0.9), e = fr(top + 0.02, 0.86), f = fr(H - 0.16, 0.74);
    b.quad(a[0], a[1], d[1], d[0], c, 1); b.quad(e[0], e[1], f[1], f[0], c, 1); g.quad(d[0], d[1], e[1], e[0], GLASS, 2);
    [-1, 1].forEach(function (s) { b.tube([x2 - 0.02, o.ws, W * 0.93 * s], [x2 - 0.02, top, W * 0.9 * s], 0.05, c, 1, 6); });
    var q = [[x1 - 0.002, F, W * 0.86], [x1 - 0.002, F, -W * 0.86], [x1 - 0.002, gl, -W * 0.89], [x1 - 0.002, gl, W * 0.89]]; b.quad(q[0], q[1], q[2], q[3], c, 1);
    var q2 = [[x1 - 0.002, top, W * 0.87], [x1 - 0.002, top, -W * 0.87], [x1 - 0.002, H - 0.12, -W * 0.74], [x1 - 0.002, H - 0.12, W * 0.74]]; b.quad(q2[0], q2[1], q2[2], q2[3], c, 1); (o.x1 == null ? g : b).quad(q[2], q[3], q2[0], q2[1], o.x1 == null ? GLASS : c, o.x1 == null ? 2 : 1);
    b.box(x2 - 0.02, F - 0.05, -W * 0.88, x2 + 0.06, F + 0.22, W * 0.88, TRIM, 0); b.box(x2 + 0.05, F + 0.02, -0.26, x2 + 0.075, F + 0.14, 0.26, hex('#f3d33c'), 0);
    b.box(x1 + 0.1, F - 0.02, -W * 0.9, x2 - 0.1, F + 0.02, W * 0.9, TRIM, 0);
    if (o.stripe) { b.box(x1 + 1.2, H, -0.55, x1 + 2.6, H + 0.16, 0.55, hex('#cfd4da'), 1); b.box(x2 - 2.6, H, -0.35, x2 - 1.9, H + 0.05, 0.35, hex('#aab1ba'), 0); }
    return { body: b, glass: g };
  }
  var MAKE = {
    car: function (v) { return carMesh(v, PAINT.car); }, auto: function (v) { return carMesh(v, PAINT.auto); },
    bus: function (v) { var r = boxy(v, { paint: PAINT.bus, H: 3.05, floor: 0.42, glass: 1.45, top: 2.55, ws: 1.15, win: 7, wr: 0.48, arch: [0, v.wb], stripe: '#1f7a4d' }); r.wheel = wheel(0.48, 0.3, 8); r.wr = 0.48; r.wz = v.W / 2 - 0.2; r.eye = [v.wb + v.fo - 1.0, 2.02, -0.68]; r.sw = [v.wb + v.fo - 0.55, 1.62, -0.68]; r.dash = [v.wb + v.fo - 0.34, 1.52]; r.cab = v.W / 2 - 0.05; return r; },
    coaster: function (v) { var r = boxy(v, { paint: PAINT.coaster, H: 2.6, floor: 0.36, glass: 1.28, top: 2.2, ws: 1.15, win: 6, wr: 0.38, arch: [0, v.wb], stripe: '#1f5fd6' }); r.wheel = wheel(0.38, 0.24, 6); r.wr = 0.38; r.wz = v.W / 2 - 0.18; r.eye = [v.wb + v.fo - 1.05, 1.83, -0.55]; r.sw = [v.wb + v.fo - 0.58, 1.46, -0.55]; r.dash = [v.wb + v.fo - 0.36, 1.4]; r.cab = v.W / 2 - 0.05; return r; },
    truck: function (v) {
      var x2 = v.wb + v.fo, cab = x2 - 1.85, r = boxy(v, { paint: PAINT.truck, x1: cab, H: 2.85, floor: 0.62, glass: 1.72, top: 2.5, ws: 1.62, win: 1, wr: 0.5, arch: [v.wb] }), b = r.body, W = v.W / 2, bed = hex('#39424f'), side = hex('#4a5563');
      b.box(-v.ro, 0.62, -0.42, cab, 0.82, 0.42, BLACK, 0); b.box(-v.ro, 1.0, -W, cab - 0.12, 1.12, W, bed, 0);
      [-1, 1].forEach(function (s) { b.box(-v.ro, 1.12, s * W, cab - 0.12, 1.75, s * (W - 0.06), side, 1); for (var x = -v.ro + 0.5; x < cab - 0.3; x += 0.9) b.box(x, 1.05, s * (W + 0.03), x + 0.08, 1.8, s * W, bed, 0); b.box(0.75, 0.42, s * (W - 0.05), v.wb - 0.8, 0.85, s * (W - 0.12), CHROME, 3);
        lamp(b, -v.ro - 0.02, 0.8, s * W * 0.76, 0.3, 0.16, RED, 11); lamp(b, -v.ro - 0.02, 0.8, s * W * 0.95, 0.12, 0.16, AMBER, s < 0 ? 12 : 13); lamp(b, -v.ro - 0.02, 0.8, s * W * 0.5, 0.14, 0.12, WHITE, 14); });
      b.box(-v.ro, 1.12, -W, -v.ro + 0.06, 1.75, W, side, 1); b.box(cab - 0.18, 1.12, -W, cab - 0.12, 1.95, W, side, 1); b.box(-v.ro - 0.015, 0.7, -W, -v.ro, 0.92, W, TRIM, 0); b.box(-v.ro - 0.03, 0.55, -0.26, -v.ro - 0.01, 0.67, 0.26, hex('#f3d33c'), 0);
      r.wheel = wheel(0.5, 0.3, 8); r.wr = 0.5; r.wz = W - 0.18; r.eye = [x2 - 1.05, 2.18, -0.62]; r.sw = [x2 - 0.6, 1.8, -0.62]; r.dash = [x2 - 0.38, 1.72]; r.cab = W - 0.05; return r;
    },
    moto: function (v) {
      var b = new Mesh(), rd = new Mesh(), st = new Mesh(), c = hex(PAINT.moto), jean = hex('#27364d'), vest = hex('#e8a313'), skin = hex('#6b4530'), wb = v.wb, R = 0.3;
      b.loft([[0.42, 0.10, 0.72, 0.86], [0.55, 0.15, 0.68, 0.96], [0.78, 0.155, 0.7, 1.0], [0.95, 0.1, 0.74, 0.96]].map(function (q) { var o = [], n = 12; for (var i = 0; i < n; i++) { var t = i / n * 2 * PI; o.push([q[0], (q[2] + q[3]) / 2 + (q[3] - q[2]) / 2 * Math.sin(t), q[1] * Math.cos(t)]); } return o; }), c, 1);
      b.loft([[-0.32, 0.07, 0.83, 0.9], [-0.2, 0.12, 0.76, 0.88], [0.2, 0.14, 0.72, 0.84], [0.46, 0.1, 0.74, 0.86]].map(function (q) { return [[q[0], q[2], q[1]], [q[0], q[3], q[1] * 0.8], [q[0], q[3], -q[1] * 0.8], [q[0], q[2], -q[1]]]; }), BLACK, 0);
      b.box(0.42, 0.3, -0.15, 0.86, 0.64, 0.15, hex('#4a4e55'), 3); b.tube([0.6, 0.6, 0], [0.6, 0.72, 0], 0.1, hex('#5b6068'), 3); b.tube([0.95, 0.88, 0], [0.5, 0.35, 0], 0.03, BLACK, 3); b.tube([0.95, 0.88, 0], [0.1, 0.72, 0], 0.028, BLACK, 3);
      [-1, 1].forEach(function (s) { b.tube([0, R, s * 0.09], [0.5, 0.42, s * 0.09], 0.022, BLACK, 3); b.tube([0.02, 0.36, s * 0.13], [-0.08, 0.72, s * 0.13], 0.025, CHROME, 3); b.tube([0.4, 0.3, s * 0.12], [0.4, 0.3, s * 0.3], 0.02, BLACK, 0, 6); b.ball([-0.36, 0.72, s * 0.17], 0.045, AMBER, s < 0 ? 12 : 13, null, 8); });
      b.tube([0.75, 0.32, 0.16], [-0.3, 0.36, 0.19], 0.045, CHROME, 3, 10); b.box(-0.4, 0.62, -0.05, -0.34, 0.74, 0.05, RED, 11); b.loft([[-0.42, 0.06, 0.6], [-0.15, 0.07, 0.68], [0.1, 0.06, 0.66]].map(function (q) { return [[q[0], q[2], q[1]], [q[0], q[2] + 0.02, 0], [q[0], q[2], -q[1]]]; }), c, 1, 1); b.box(-0.44, 0.44, -0.09, -0.42, 0.58, 0.09, hex('#f3d33c'), 0);
      /* the part that turns with the handlebar; origin on the steering axis (x = .98) */
      [-1, 1].forEach(function (s) { st.tube([wb - 0.98, R, s * 0.085], [0.0, 0.92, s * 0.075], 0.024, CHROME, 3); st.tube([-0.02, 1.0, 0], [-0.1, 1.06, s * 0.3], 0.014, CHROME, 3); st.tube([-0.1, 1.06, s * 0.3], [-0.16, 1.05, s * 0.42], 0.022, BLACK, 0); st.tube([-0.06, 1.05, s * 0.24], [-0.04, 1.24, s * 0.32], 0.007, BLACK, 0, 5); st.ball([-0.04, 1.28, s * 0.33], 0.07, BLACK, 0, [0.35, 0.65, 1], 8); st.ball([0.09, 0.84, s * 0.2], 0.04, AMBER, s < 0 ? 12 : 13, null, 8); });
      st.ball([0.09, 0.9, 0], 0.1, BLACK, 1, [0.8, 1, 1]); st.torus([0.165, 0.9, 0], [0, 1, 0], [0, 0, 1], 0.07, 0.008, CHROME, 3, 16, 5); for (var i = 0; i < 14; i++) { var a = i / 14 * 2 * PI, e = (i + 1) / 14 * 2 * PI; st.tri([0.175, 0.9, 0], [0.168, 0.9 + 0.068 * Math.cos(a), 0.068 * Math.sin(a)], [0.168, 0.9 + 0.068 * Math.cos(e), 0.068 * Math.sin(e)], HEAD, 10); }
      st.box(-0.06, 1.0, -0.09, 0.02, 1.06, 0.09, BLACK, 0); st.loft([[wb - 0.98 - 0.26, 0.05, 0.6], [wb - 0.98, 0.06, 0.66], [wb - 0.98 + 0.22, 0.05, 0.56]].map(function (q) { return [[q[0], q[2] - 0.05, q[1]], [q[0], q[2], 0], [q[0], q[2] - 0.05, -q[1]]]; }), c, 1, 1);
      /* rider */
      rd.loft([[0.12, 0.86, 0.15, 0.11], [0.15, 1.05, 0.17, 0.12], [0.24, 1.3, 0.21, 0.13], [0.28, 1.42, 0.16, 0.1], [0.29, 1.47, 0.06, 0.06]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var t = i / 12 * 2 * PI; o.push([q[0] + q[3] * Math.sin(t), q[1], q[2] * Math.cos(t)]); } return o; }), vest, 0);
      [-1, 1].forEach(function (s) { rd.tube([0.18, 0.86, s * 0.1], [0.62, 0.78, s * 0.2], 0.085, jean, 0, 8, 0.065); rd.tube([0.62, 0.78, s * 0.2], [0.42, 0.36, s * 0.2], 0.065, jean, 0, 8, 0.05); rd.ball([0.47, 0.32, s * 0.2], 0.075, BLACK, 0, [1.7, 0.6, 0.7], 8); rd.tube([0.27, 1.36, s * 0.2], [0.52, 1.12, s * 0.34], 0.055, vest, 0, 8, 0.045); rd.tube([0.52, 1.12, s * 0.34], [0.82, 1.07, s * 0.38], 0.045, skin, 0, 8, 0.035); });
      rd.ball([0.33, 1.62, 0], 0.145, hex('#eef0f3'), 1, [1.1, 1.05, 0.95], 14); rd.box(0.42, 1.57, -0.1, 0.49, 1.67, 0.1, BLACK, 2);
      return { body: b, glass: null, rider: rd, steer: st, axis: 0.98, wheel: wheel(R, 0.11, 6), wr: R, wz: 0, moto: 1, eye: [0.35, 1.45, 0], sw: null };
    }
  };
  /* the other cars: while their models load, the plain body of the car in their size. in: where the inside model sits in this body; eye: the driver's eyes */
  var KIN = { jeep: { r: 0.39, w: 0.25, eye: [1.21, 1.43, -0.36], up: 1.22, inn: [0.19, 0.26, 0] }, hatch: { r: 0.30, w: 0.19, eye: [0.98, 1.19, -0.36], up: 1.01, inn: [-0.04, 0.02, 0] }, pickup: { r: 0.38, w: 0.25, eye: [1.55, 1.42, -0.36], up: 1.18, inn: [0.53, 0.25, 0] } };
  Object.keys(KIN).forEach(function (k) { MAKE[k] = MAKE[k + 'A'] = function (v) { var q = KIN[k], r = carMesh(v, PAINT[k]), dx = q.eye[0] - 1.17, dy = q.eye[1] - 1.17; r.wheel = wheel(q.r, q.w, 6); r.wr = q.r; r.eye = q.eye; r.inn = q.inn; r.sw = [1.67 + dx, 0.86 + dy, -0.36]; r.dash = [1.93 + dx, 0.915 + dy]; [r.body, r.glass, r.ext].forEach(function (m) { m.t.forEach(function (t) { for (var i = 0; i < 3; i++) t[i] = [t[i][0], t[i][1] * q.up, t[i][2]]; }); }); return r; }; });
  MAKE.busA = MAKE.coachA = MAKE.bus;        /* the same outside until the passenger bodies come; the cockpits are models of their own */
  /* what the driver sees inside: dashboard, doors, steering wheel */
  function cabin(k, v) {
    if (k.moto) return null; var d = new Mesh(), D = hex('#23262c'), D2 = hex('#33373f'), W = k.cab, x = k.dash[0], y = k.dash[1], big = v.wb > 3.8, x2 = big ? v.wb + v.fo - 0.08 : 2.65, i;
    d.loft([-1, -0.96, -0.5, 0, 0.5, 0.96, 1].map(function (s, i) { var e = i === 0 || i === 6 ? 0.03 : 0; return [[x - 0.02, y - 0.42, W * s], [x - 0.1, y - 0.2 - e, W * s], [x - 0.07, y - 0.05 - e, W * s], [x, y - e, W * s], [x + 0.18, y + 0.02 - e, W * s], [x2, y + 0.005 - e, W * s], [x2, y - 0.42, W * s]]; }), D, 0);
    var z = k.sw[2]; d.loft([-0.2, -0.17, 0, 0.17, 0.2].map(function (s, i) { var h = i === 0 || i === 4 ? 0 : 0.055; return [[x - 0.06, y - 0.05, z + s], [x - 0.04, y + h, z + s], [x + 0.13, y + 0.012 + h * 0.8, z + s], [x + 0.16, y - 0.02, z + s]]; }), D2, 0);
    [-1, 1].forEach(function (s) { d.box(k.eye[0] - 0.9, y - 0.65, s * (W - 0.02), x + 0.1, y + (big ? -0.1 : 0.03), s * (W + 0.01), D, 0); d.box(k.eye[0] - 0.6, y - 0.12, s * (W - 0.07), k.eye[0] + 0.15, y - 0.07, s * (W - 0.01), D2, 0); });
    for (i = -1; i <= 1; i++) d.box(x - 0.108, y - 0.17, i * 0.16 + 0.1, x - 0.1, y - 0.11, i * 0.16 + 0.22, BLACK, 0);
    var w = new Mesh(), R = big ? 0.235 : 0.185; w.torus([0, 0, 0], [0, 0, 1], [0, 1, 0], R, 0.0155, BLACK, 1, 40, 8); w.ball([0.0, 0, 0], 0.062, D2, 0, [0.4, 0.9, 1.1], 12);
    [[0, 0, -1], [0, 0, 1], [0, -1, 0]].forEach(function (p) { w.tube([0, p[1] * 0.04, p[2] * 0.05], [0, p[1] * R, p[2] * R], 0.013, D2, 3, 6); }); w.box(-0.004, R - 0.02, -0.012, 0.02, R + 0.018, 0.012, hex('#e0402e'), 0);
    return { dash: d, wheel: w };
  }

  /* ---------- the place ---------- */
  /* materials here: 0 matte, 1 gloss, 3 metal, 4 asphalt, 5 grass, 7 road paint, 8 concrete, 9 plastic (cones), 10-14 lamps */
  var ROADP = hex('#f2f2ec'), YEL = hex('#f0c419'), CONC = hex('#b4b0a6'), BLK = hex('#2a2a2b'), WHK = hex('#f0eee8'), ORANGE = hex('#f0561a');
  function heightAt(c) { if (c.yard) return c.yard.H; var s = c.slope; if (!s) return function () { return 0; }; var h = s.b * s.up; return function (x) { return x <= 0 ? 0 : x < s.b ? x * s.up : x < s.top ? h : x < s.end ? h * (1 - (x - s.top) / (s.end - s.top)) : 0; }; }
  function strip(m, line, w, h, H, col, mat) { for (var i = 1; i < line.length; i++) { var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.max(1, Math.ceil(l / 12)); if (!H.flat && Math.abs(dx) > 1) n = Math.max(n, Math.ceil(l / 0.6)); var nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * 0.4, ey = dy / l * w * 0.4; for (var j = 0; j < n; j++) { var p = [a[0] + dx * j / n - (j ? 0 : ex), a[1] + dy * j / n - (j ? 0 : ey)], q = [a[0] + dx * (j + 1) / n + (j < n - 1 ? 0 : ex), a[1] + dy * (j + 1) / n + (j < n - 1 ? 0 : ey)]; m.quad([p[0] + nx, H(p[0]) + h, p[1] + ny], [q[0] + nx, H(q[0]) + h, q[1] + ny], [q[0] - nx, H(q[0]) + h, q[1] - ny], [p[0] - nx, H(p[0]) + h, p[1] - ny], col, mat); } } }
  /* kerb stones with a bevelled edge; cols: the paint of the stones in turn (the border of the ground), none = plain concrete */
  function kerb(m, line, cols) {
    var run = 0, k = 0;
    for (var i = 1; i < line.length; i++) {
      var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 1e-6) continue; dx /= l; dy /= l;
      var at = function (s, o, y) { return [a[0] + dx * s - dy * o, y, a[1] + dy * s + dx * o]; }, s0 = 0;
      while (s0 < l - 1e-6) {
        var s1 = Math.min(l, s0 + 1 - run), c = cols ? cols[k % cols.length] : CONC, mt = cols ? 7 : 8, q = [[-0.1, 0], [-0.1, 0.1], [-0.07, 0.135], [0.07, 0.135], [0.1, 0.1], [0.1, 0]];
        for (var j = 0; j < 5; j++) m.quad(at(s0, q[j][0], q[j][1]), at(s1, q[j][0], q[j][1]), at(s1, q[j + 1][0], q[j + 1][1]), at(s0, q[j + 1][0], q[j + 1][1]), j === 0 || j === 4 ? mul(c, 0.86) : c, mt);
        run += s1 - s0; if (run > 1 - 1e-6) { run = 0; k++; } s0 = s1;
      }
    }
  }
  function flatRect(m, r, h, H, col, mat) { var n = H.flat ? 1 : Math.max(1, Math.ceil(Math.abs(r[2] - r[0]) / 0.6)); for (var i = 0; i < n; i++) { var x1 = r[0] + (r[2] - r[0]) * i / n, x2 = r[0] + (r[2] - r[0]) * (i + 1) / n; m.quad([x1, H(x1) + h, r[1]], [x2, H(x2) + h, r[1]], [x2, H(x2) + h, r[3]], [x1, H(x1) + h, r[3]], col, mat); } }
  function arrow(m, a, H, col) { var c = Math.cos(a[2]), s = Math.sin(a[2]), k = a[3] || 1, p = function (f, r) { f *= k; r *= k; var x = a[0] + f * c - r * s, y = a[1] + f * s + r * c; return [x, H(x) + 0.018, y]; }; m.quad(p(-1.2, -0.12), p(0.3, -0.12), p(0.3, 0.12), p(-1.2, 0.12), col, 7).tri(p(0.25, -0.42), p(1.2, 0), p(0.25, 0.42), col, 7); }
  function turned(m, x, z, prof, n) { for (var j = 0; j < prof.length - 1; j++) { var p = prof[j], q = prof[j + 1]; for (var i = 0; i < n; i++) { var a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = function (r, t) { return [x + r[0] * Math.cos(t), r[1], z + r[0] * Math.sin(t)]; }; m.quad(P(p, a), P(p, b), P(q, b), P(q, a), p[2], 9); } } }
  function cone(m, x, z) {                                             /* 50 cm, two white bands, heavy black foot */
    var B = hex('#1b1b1d'), d = mul(ORANGE, 0.82); m.box(x - 0.17, 0, z - 0.17, x + 0.17, 0.035, z + 0.17, B, 0);
    turned(m, x, z, [[0.135, 0.035, d], [0.118, 0.07, d], [0.108, 0.13, ORANGE], [0.095, 0.2, WHITE], [0.077, 0.29, ORANGE], [0.063, 0.355, WHITE], [0.05, 0.415, ORANGE], [0.032, 0.49, ORANGE], [0.022, 0.5, B], [0.02, 0.44, B]], 18);
  }
  function officer(m, x, z, h) {                                      /* stands in until examiner.glb has come: a uniform of our own, no badge or insignia */
    var c = Math.cos(h), s = Math.sin(h), P = function (f, y, r) { return [x + f * c - r * s, y, z + f * s + r * c]; }, navy = hex('#26364f'), vest = hex('#d6e233'), skin = hex('#5d3b29');
    [-1, 1].forEach(function (k) { m.tube(P(0, 0.08, k * 0.1), P(0, 0.88, k * 0.09), 0.075, navy, 0, 8, 0.095); m.ball(P(0.06, 0.05, k * 0.1), 0.1, BLACK, 0, [1.2, 0.55, 1.2], 8); m.tube(P(0, 1.4, k * 0.2), P(0.05, 1.12, k * 0.27), 0.055, navy, 0, 7); m.tube(P(0.05, 1.12, k * 0.27), P(0.28, 1.14, k * 0.1), 0.045, navy, 0, 7, 0.035); m.ball(P(0.3, 1.14, k * 0.09), 0.045, skin, 0, null, 7); });
    var R = [[0.86, 0.17, 0.12], [1.05, 0.18, 0.125], [1.34, 0.22, 0.13], [1.46, 0.17, 0.1], [1.5, 0.07, 0.07]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var t = i / 12 * 2 * PI; o.push(P(q[2] * Math.sin(t), q[0], q[1] * Math.cos(t))); } return o; }); m.loft(R, function (i) { return i === 1 ? WHITE : vest; }, 0);
    m.tube(P(0, 1.48, 0), P(0, 1.56, 0), 0.055, skin, 0, 8); m.ball(P(0.01, 1.66, 0), 0.115, skin, 0, [1, 1.15, 0.95], 12); m.ball(P(0, 1.75, 0), 0.125, navy, 0, [1.05, 0.5, 1.05], 12);
    m.quad(P(0.3, 1.05, -0.12), P(0.3, 1.05, 0.12), P(0.42, 1.22, 0.12), P(0.42, 1.22, -0.12), hex('#dfe6ee'), 3);
  }
  /* parts of trees.webp: u1, v1, u2, v2, size in metres */
  var KIND_ = [[0, 0, 0.25, 0.5, 6.61], [0.25, 0, 0.5, 0.5, 3.69], [0.5, 0, 0.75, 0.5, 8.79], [0.75, 0, 1, 0.5, 2.1]], CROWN = [[0, 0.5, 0.25, 1], [0.25, 0.5, 0.5, 1]], HEDGE = [0.5, 0.5, 1, 0.75], TUFT = [0.5, 0.75, 1, 1];
  function uvq(m, a, b, c, d, r, col) { var A = [r[0], r[3]], B = [r[2], r[3]], C = [r[2], r[1]], D = [r[0], r[1]]; m.tri(a, b, c, col || [1, 1, 1], 0); m.t[m.t.length - 1][5] = [A, B, C]; m.tri(a, c, d, col || [1, 1, 1], 0); m.t[m.t.length - 1][5] = [A, C, D]; return m; }

  /* standing pictures of trees: they turn towards the eye in the vertex shader. Corner = normal bytes, size in the colour's fourth byte (16 m = 255) */
  function treeCards(trees, KIND) { KIND = KIND || KIND_; var bb = vbuf(trees.length * 6), q0 = 0; trees.forEach(function (t) { var K = KIND[t[3]], sz2 = K[4] * t[4] / 16, g = 0.86 + 0.14 * t[5], flip = t[5] > 0.5, u1 = flip ? K[2] : K[0], u2 = flip ? K[0] : K[2]; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (e) { bb.put(q0++, t[0], t[1], t[2], e[0] * 0.5, e[1], 0, 0, e[0] < 0 ? u1 : u2, e[1] ? K[1] : K[3] - 0.002, g, g, g * (0.94 + 0.06 * t[5]), Math.min(1, sz2)); }); }); return bb; }
  /* someone on foot: clothes of four kinds; the legs are drawn apart, because they walk */
  function person(n) {
    var m = new Mesh(), SK = hex('#5a3a28'), T = hex(['#c9a227', '#2f6fae', '#b23a48', '#e9e6df'][n]), L = hex(['#2b3140', '#3b3f46', '#6d2f55', '#33506e'][n]);
    var R = [[0.84, 0.155, 0.11], [1.0, 0.15, 0.105], [1.25, 0.2, 0.12], [1.4, 0.17, 0.1], [1.45, 0.06, 0.06]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var a = i / 12 * 2 * PI; o.push([q[2] * Math.cos(a), q[0], q[1] * Math.sin(a)]); } return o; }); m.loft(R, T, 0); m.tube([0, 1.43, 0], [0.01, 1.53, 0], 0.05, SK, 0, 8); m.ball([0.015, 1.61, 0], 0.105, SK, 0, [1, 1.18, 0.9], 12); m.ball([-0.012, 1.645, 0], 0.108, hex('#17130f'), 0, [1, 1.05, 0.95], 12);
    [-1, 1].forEach(function (k) { m.tube([0, 1.37, k * 0.19], [-0.02, 1.1, k * 0.24], 0.05, T, 0, 7, 0.042); m.tube([-0.02, 1.1, k * 0.24], [0.09, 0.86, k * 0.24], 0.036, SK, 0, 7, 0.03); m.ball([0.1, 0.83, k * 0.24], 0.043, SK, 0, null, 7); }); if (n === 2) m.loft([[0.5, 0.21, 0.19], [0.88, 0.165, 0.125]].map(function (q) { var o = []; for (var i = 0; i < 12; i++) { var a = i / 12 * 2 * PI; o.push([q[2] * Math.cos(a), q[0], q[1] * Math.sin(a)]); } return o; }), L, 0); if (n === 1) m.box(-0.24, 1.02, -0.13, -0.1, 1.38, 0.13, hex('#2a2d33'), 0);
    var g = new Mesh(); g.tube([0, 0, 0], [0.01, -0.42, 0], 0.075, n === 2 ? SK : L, 0, 8, 0.055); g.tube([0.01, -0.42, 0], [0, -0.8, 0], 0.055, n === 2 ? SK : L, 0, 8, 0.042); g.ball([0.05, -0.835, 0], 0.07, BLACK, 0, [1.7, 0.6, 0.75], 8); return [m, g];
  }
  var COATS = { white: '#eceded', blue: '#2b5f9e', red: '#a8242a', grey: '#7f868d', green: '#3c6b4c' };
  /* ---------- the streets of the road test (road.js): asphalt, pavements, crossings, signs, houses ---------- */
  var SIGN = { stop: 0, give: 1, 30: 2, 40: 3, 60: 4, zebra: 5, hump: 6, park: 7 };
  function signShape(k) { var o = [], i; if (k === 'give' || k === 'hump') return k === 'give' ? [[-0.94, 0.82], [0.94, 0.82], [0, -0.86]] : [[-0.94, -0.82], [0.94, -0.82], [0, 0.86]]; if (k === 'zebra' || k === 'park') return [[-0.86, -0.86], [0.86, -0.86], [0.86, 0.86], [-0.86, 0.86]]; var n = k === 'stop' ? 8 : 26; for (i = 0; i < n; i++) o.push([0.94 * Math.cos((i + 0.5) / n * 2 * PI), 0.94 * Math.sin((i + 0.5) / n * 2 * PI)]); return o; }
  /* our own drawing of the usual signs, in the shapes and colours of the sign list of this site */
  function signSheet() {
    var c = document.createElement('canvas'), g; c.width = 1024; c.height = 512; g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    Object.keys(SIGN).forEach(function (k) {
      var n = SIGN[k], x = 128 + n % 4 * 256, y = 128 + (n >> 2) * 256, p = signShape(k), go = function (f) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](x + q[0] * 126 * f, y - q[1] * 126 * f); }); g.closePath(); }, red = '#c4161c', blue = '#14559c';
      g.fillStyle = k === 'zebra' || k === 'park' ? blue : k === 'stop' ? '#f4f4f1' : red; g.fillRect(x - 128, y - 128, 256, 256); if (k === 'stop') { g.fillStyle = red; go(0.93); g.fill(); g.fillStyle = '#fff'; g.font = '800 84px Inter, Arial, sans-serif'; g.fillText('STOP', x, y + 4, 200); }
      else if (/\d/.test(k)) { g.fillStyle = '#f7f7f4'; go(0.8); g.fill(); g.fillStyle = '#141518'; g.font = '800 126px Inter, Arial, sans-serif'; g.fillText(k, x, y + 8, 160); }
      else if (k === 'give' || k === 'hump') { var f = k === 'give' ? 1 : -1; g.fillStyle = '#f7f7f4'; g.beginPath(); g.moveTo(x - 80, y - 76 * f); g.lineTo(x + 80, y - 76 * f); g.lineTo(x, y + 66 * f); g.closePath(); g.fill(); if (f < 0) { g.fillStyle = '#141518'; g.beginPath(); g.moveTo(x - 58, y + 62); g.quadraticCurveTo(x - 28, y + 8, x, y + 50); g.quadraticCurveTo(x + 28, y + 8, x + 58, y + 62); g.closePath(); g.fill(); } }
      else if (k === 'park') { g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(x - 100, y - 100, 200, 200); g.fillStyle = '#fff'; g.font = '800 170px Inter, Arial, sans-serif'; g.fillText('P', x + 2, y + 10); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 92, y + 80); g.lineTo(x + 92, y + 80); g.lineTo(x, y - 88); g.closePath(); g.fill(); g.fillStyle = g.strokeStyle = '#141518'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(x + 2, y - 36, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x - 3, y + 18); g.lineTo(x - 24, y + 52); g.moveTo(x - 3, y + 18); g.lineTo(x + 22, y + 52); g.moveTo(x - 22, y + 10); g.lineTo(x, y - 12); g.lineTo(x + 24, y + 8); g.stroke(); g.lineWidth = 7; [-60, -30, 0, 30, 60].forEach(function (d) { g.beginPath(); g.moveTo(x + d - 8, y + 68); g.lineTo(x + d + 6, y + 68); g.stroke(); }); }
    }); return c;
  }
  function placeRoad(c, v) {
    var M = c.streets, hw = M.hw, town = M.q.look === 'town', home = M.q.look === 'home', rural = !town && !home, H0 = M.H, tar = new Mesh(), green = new Mesh(), o = new Mesh(), marks = new Mesh(), shade = new Mesh(), board = new Mesh(), ex = [], trees = [], i, j, seed = 13;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var HL = 3.4, HH = 0.09; function hump(x, z) { for (var k = 0; k < M.humps.length; k++) { var q = M.humps[k], a = q.d % 2 ? z - q.p[1] : x - q.p[0], b = q.d % 2 ? x - q.p[0] : z - q.p[1]; if (Math.abs(a) < HL / 2 && Math.abs(b) < hw + 0.2) return HH * 0.5 * (1 + Math.cos(2 * PI * a / HL)); } return 0; }
    function H(x, z) { return H0(x, z || 0) + hump(x, z || 0); } H.flat = false;
    var ASPH = hex('#5b5c5e'), LAT = hex('#8c5636'), SLAB = hex('#a39c90'), LINE = hex('#f1f0ea'), YL = hex('#e9b824'), P = function (p, h) { return [p[0], H0(p[0], p[1]) + (h || 0), p[1]]; };
    /* the land: a net over everything, wide at the edges */
    function net(a, b) { var l = [a - 420, a - 230, a - 110, a - 40]; for (var x = a; x < b; x += 8) l.push(x); return l.concat([b, b + 40, b + 110, b + 230, b + 420]); }
    var X = net(M.box[0], M.box[2]), Z = net(M.box[1], M.box[3]), GR = hex('#77803f'); for (i = 0; i < X.length - 1; i++) for (j = 0; j < Z.length - 1; j++) { var g = function (a, b) { return P([X[a], Z[b]], -0.13); }; green.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1), GR, 5); }
    /* a band beside a line: from f to t metres on the side sg (1 right), lifted by h */
    function band(m, l, sg, f, t, h, h2, col, mat) { var n = l.length, N = l.map(function (p, k) { var a = l[Math.max(0, k - 1)], b = l[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1; return [-dy / L * sg, dx / L * sg]; }); for (var k = 1; k < n; k++) { var a = l[k - 1], b = l[k], A = N[k - 1], B = N[k], q = function (p, e, d, y) { return P([p[0] + e[0] * d, p[1] + e[1] * d], y); }; m.quad(q(a, A, f, h), q(b, B, f, h), q(b, B, t, h2 == null ? h : h2), q(a, A, t, h2 == null ? h : h2), col, mat); } }
    function edge(l, sg) {
      if (rural) { band(o, l, sg, -0.02, 1.5, 0.0, -0.1, LAT, 8); return; }
      band(o, l, sg, 0, 0, 0, 0.14, CONC, 0); band(o, l, sg, 0, 0.2, 0.14, 0.14, CONC, 0); if (town) band(tar, l, sg, 0.2, 2.1, 0.13, 0.13, SLAB, 4); else band(o, l, sg, 0.2, 1.9, 0.12, 0.1, LAT, 8); band(o, l, sg, town ? 2.1 : 1.9, town ? 2.25 : 2.3, town ? 0.13 : 0.1, -0.16, town ? CONC : LAT, 8);
    }
    M.roads.forEach(function (R) {
      var n = R.lft.length; for (i = 1; i < n; i++) { var a = R.lft[i - 1], b = R.lft[i], e = R.rgt[i], d = R.rgt[i - 1], m1 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m2 = [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2]; tar.quad(P(a), P(b), P(m2, 0.04), P(m1, 0.04), ASPH, 6); tar.quad(P(m1, 0.04), P(m2, 0.04), P(e), P(d), ASPH, 6); }
      edge(R.lft, -1); edge(R.rgt, 1); if (R.stub) { var q = M.at(R.l, R.l.n + 0.5, 0); trees.push([q[0], H0(q[0], q[1]), q[1], 0, 0.8, 0.3]); }
      /* lines: broken in the middle, whole near a junction; white edges in the country */
      var s0 = Math.max(R.c1, 0), s1 = R.l.n - Math.max(R.c2, 0), ln = function (from, to, off, w, col) { for (var s = from; s < to - 0.01; s += 4) { var e1 = Math.min(to, s + 4), a = M.at(R.l, s, off - w / 2), b = M.at(R.l, e1, off - w / 2), c1 = M.at(R.l, e1, off + w / 2), d = M.at(R.l, s, off + w / 2); tar.quad(P(a, 0.05), P(b, 0.05), P(c1, 0.05), P(d, 0.05), col, 7); } };
      if (!home && !M.paint) { for (var s = s0 + 0.5; s < s1 - 3; s += 6) { var near = R.c1 > 0 && s < s0 + 18 || R.c2 > 0 && s > s1 - 20; if (M.zebras.concat(M.humps).some(function (z) { var p = M.at(R.l, s + 1.5); return Math.abs(p[0] - z.p[0]) + Math.abs(p[1] - z.p[1]) < 5; })) continue; ln(s, near ? Math.min(s + 6, s1) : s + 3, 0, 0.12, LINE); } }
      if (rural && !M.paint) [-1, 1].forEach(function (k) { ln(s0, s1, k * (hw - 0.18), 0.12, LINE); });
    });
    M.nodes.forEach(function (N) {
      var ring = [], r8 = M.rad || 8, cr = hw + r8, d; for (d = 0; d < 4; d++) { var e = (d + 1) % 4, a = N.arms.indexOf(d) >= 0, b = N.arms.indexOf(e) >= 0, w = N.arms.indexOf((d + 3) % 4) >= 0, U = [[1, 0], [0, 1], [-1, 0], [0, -1]], Q = function (f, g) { return [N.p[0] + U[d][0] * f + U[e][0] * g, N.p[1] + U[d][1] * f + U[e][1] * g]; };
        if (a) { ring.push(Q(cr, -hw), Q(cr, 0), Q(cr, hw)); } else { ring.push(Q(hw, w ? -cr : -hw), Q(hw, 0), Q(hw, b ? cr : hw)); } if (a && b) for (j = 1; j < 10; j++) { var t = PI / 2 * j / 10; ring.push(Q(cr - r8 * Math.sin(t), cr - r8 * Math.cos(t))); } }
      ring.forEach(function (p, k) { var q = ring[(k + 1) % ring.length], m = function (z, f) { return [N.p[0] + (z[0] - N.p[0]) * f, N.p[1] + (z[1] - N.p[1]) * f]; }; tar.tri(P(N.p, 0.04), P(m(p, 0.5), 0.04), P(m(q, 0.5), 0.04), ASPH, 6); tar.quad(P(m(p, 0.5), 0.04), P(p, Math.abs(p[0] - N.p[0]) < 0.1 || Math.abs(p[1] - N.p[1]) < 0.1 ? 0.04 : 0), P(q, Math.abs(q[0] - N.p[0]) < 0.1 || Math.abs(q[1] - N.p[1]) < 0.1 ? 0.04 : 0), P(m(q, 0.5), 0.04), ASPH, 6); });
    });
    M.kerbs.forEach(function (l) { if (M.roads.some(function (R) { return R.lft === l || R.rgt === l; })) return; var m = l[l.length >> 1], N = null, bd = 1e9; if (l.length === 2) m = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]; M.nodes.forEach(function (n) { var d = Math.abs(n.p[0] - m[0]) + Math.abs(n.p[1] - m[1]); if (d < bd) { bd = d; N = n; } }); var a = l[0], b = l[l.length - 1], sg = (-(b[1] - a[1]) * (m[0] - N.p[0]) + (b[0] - a[0]) * (m[1] - N.p[1])) > 0 ? 1 : -1; edge(l, sg); });
    /* across a road: rectangle l long, from a to b sideways, at a place with a direction */
    var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]; function slab(p, d, l1, l2, r1, r2, h, col, mat) { var r = (d + 1) % 4, q = function (f, s) { return P([p[0] + DX[d] * f + DX[r] * s, p[1] + DY[d] * f + DY[r] * s], h); }; tar.quad(q(l1, r1), q(l2, r1), q(l2, r2), q(l1, r2), col || LINE, mat || 7); }
    M.stops.forEach(function (q) { if (q.k === 'give') for (i = 0; i < 5; i++) slab(q.p, q.d, 0, 0.35, -q.w / 2 + i * q.w / 5 + 0.08, -q.w / 2 + (i + 0.62) * q.w / 5 + 0.08, 0.055); else slab(q.p, q.d, 0, 0.42, -q.w / 2, q.w / 2, 0.055); });
    M.zebras.forEach(function (q) { for (var s = -hw + 0.3; s < hw - 0.3; s += 1) slab(q.p, q.d, -1.5, 1.5, s, s + 0.5, 0.055); });
    M.humps.forEach(function (q) { var n = 12, r = (q.d + 1) % 4; for (i = 0; i < n; i++) for (j = 0; j < 8; j++) { var f1 = -HL / 2 + HL * i / n, f2 = f1 + HL / n, s1 = -hw + 0.05 + (2 * hw - 0.1) * j / 8, s2 = s1 + (2 * hw - 0.1) / 8, z = function (f, s) { var p = [q.p[0] + DX[q.d] * f + DX[r] * s, q.p[1] + DY[q.d] * f + DY[r] * s]; return P(p, 0.05 + HH * 0.5 * (1 + Math.cos(2 * PI * f / HL))); }; var pt = i > 1 && i < n - 2 && (Math.floor((i - 2) / 4) + j) % 2 === 0; tar.quad(z(f1, s1), z(f2, s1), z(f2, s2), z(f1, s2), pt ? YL : ASPH, pt ? 7 : 6); } });
    if (M.bay) { var B1 = M.bay; for (i = 0; i < 4; i++) { if (i === 2) continue; strip2(B1[i], B1[(i + 1) % 4], 0.1); } }
    function strip2(a, b, w) { var L = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])), n = Math.ceil(L / 4), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (var k = 0; k < n; k++) { var s = L * k / n, t = L * (k + 1) / n, q = function (f, r) { return P([a[0] + ux * f - uz * r, a[1] + uz * f + ux * r], 0.055); }; tar.quad(q(s, -w), q(t, -w), q(t, w), q(s, w), LINE, 7); } }
    /* signs on posts, facing the traffic */
    var ST = hex('#9aa1a7'), DK = hex('#5d6266'); M.signs.forEach(function (q) { var k = q.k === 'lim' ? q.n : q.k, d = q.d, r = (d + 1) % 4, y = H0(q.p[0], q.p[1]) + 2.25, R = 0.36, n = SIGN[k], sh = signShape(String(k)), F = function (e, b) { return [q.p[0] - DX[d] * (0.05 + b) + DX[r] * e[0] * R, y + e[1] * R, q.p[1] - DY[d] * (0.05 + b) + DY[r] * e[0] * R]; }, uv = function (e) { return [(n % 4 + 0.5 + e[0] * 0.49) / 4, ((n >> 2) + 0.5 - e[1] * 0.49) / 2]; };
      o.tube([q.p[0], y - 2.4, q.p[1]], [q.p[0], y + 0.3, q.p[1]], 0.032, ST, 3, 8); for (i = 1; i < sh.length - 1; i++) { board.tri(F(sh[0], 0), F(sh[i], 0), F(sh[i + 1], 0), [1, 1, 1], 0); board.t[board.t.length - 1][5] = [uv(sh[0]), uv(sh[i]), uv(sh[i + 1])]; o.tri(F(sh[0], -0.012), F(sh[i], -0.012), F(sh[i + 1], -0.012), DK, 0); } });
    var lamps = M.lights.map(function (q) { var d = q.d, r = (d + 1) % 4, y = H0(q.p[0], q.p[1]), W = 0.17, F = function (b, h, s) { return [q.p[0] - DX[d] * b + DX[r] * s, y + h, q.p[1] - DY[d] * b + DY[r] * s]; }; o.tube([q.p[0], y - 0.1, q.p[1]], [q.p[0], y + 2.3, q.p[1]], 0.055, DK, 3, 8); var a = F(0.02, 2.2, -W), b = F(0.2, 3.2, W); o.box(Math.min(a[0], b[0]), a[1], Math.min(a[2], b[2]), Math.max(a[0], b[0]), b[1], Math.max(a[2], b[2]), BLACK, 0); return { side: q.side, d: d, y: [3.03, 2.7, 2.37].map(function (h) { var p = F(0.215, h, 0); return p; }) }; });
    /* houses: walls of the usual colours, sheet roofs, shops with an awning in town */
    var WALL = ['#d9c9a8', '#c98f63', '#e4ded2', '#a8b7bd', '#c9a24e', '#b5654a'], ROOF = ['#7c3b2c', '#5d6d79', '#8d9298', '#3f5f8a', '#7a4a30'], GL_ = hex('#27323b'), DOOR = hex('#5a3a22');
    M.houses.forEach(function (h, n) {
      var a = h.a, r = (a + 1) % 4, y = Math.min(H0(h.x, h.y), H0(h.x - DX[a] * h.d / 2, h.y - DY[a] * h.d / 2)) - 0.1, w = h.w / 2, d = h.d / 2, wall = hex(WALL[h.c]), Q = function (f, y1, s) { return [h.x + DX[a] * f + DX[r] * s, y + y1, h.y + DY[a] * f + DY[r] * s]; }, box = function (f1, y1, s1, f2, y2, s2, col, m) { var p = Q(f1, y1, s1), q = Q(f2, y2, s2); o.box(Math.min(p[0], q[0]), p[1], Math.min(p[2], q[2]), Math.max(p[0], q[0]), q[1], Math.max(p[2], q[2]), col, m || 0); };
      box(-d, -1.2, -w, d, h.h, w, wall); box(d, -1.2, -w, d + 0.04, 0.45, w, mul(wall, 0.72)); var fl = Math.max(1, Math.round((h.h - 0.4) / 3)), rf = hex(ROOF[(n * 7) % 5]);
      if (town && h.h > 5) { box(-d - 0.1, h.h, -w - 0.1, d + 0.25, h.h + 0.55, w + 0.1, mul(wall, 0.86)); } else { var ov = 0.5, k = 1.15; o.quad(Q(d + ov, h.h - 0.12, -w - ov), Q(d + ov, h.h - 0.12, w + ov), Q(0, h.h + k, w + ov), Q(0, h.h + k, -w - ov), rf, 8); o.quad(Q(-d - ov, h.h - 0.12, -w - ov), Q(-d - ov, h.h - 0.12, w + ov), Q(0, h.h + k, w + ov), Q(0, h.h + k, -w - ov), rf, 8); [-w, w].forEach(function (s) { o.tri(Q(d, h.h, s), Q(-d, h.h, s), Q(0, h.h + k - 0.06, s), wall, 0); }); box(d + ov - 0.04, h.h - 0.26, -w - ov, d + ov, h.h - 0.08, w + ov, hex('#e8e4da')); }
      for (var f = 0; f < fl; f++) { var b = f * 3, m = Math.max(2, Math.floor(h.w / 2.6)); for (var t = 0; t < m; t++) { var s = -w + h.w * (t + 0.5) / m; if (!f && h.shop) { box(d, 0.1, s - h.w / m * 0.4, d + 0.05, 2.35, s + h.w / m * 0.4, t % 3 === n % 3 ? GL_ : hex(['#3a6ea5', '#4d7a46', '#a33a2c', '#7c8288'][(t + n) % 4]), 8); } else if (!f && t === (n % m)) { box(d, 0.05, s - 0.5, d + 0.06, 2.15, s + 0.5, DOOR); } else { box(d, b + 0.95, s - 0.62, d + 0.05, b + 2.15, s + 0.62, hex('#ece7dc')); box(d + 0.05, b + 1.02, s - 0.55, d + 0.07, b + 2.08, s + 0.55, GL_, 2); } } if (f) box(d, b - 0.1, -w, d + 0.12, b + 0.08, w, mul(wall, 0.8)); }
      if (h.shop) { var aw = hex(['#c23b2e', '#2f6fae', '#e0a526', '#3f8a55'][n % 4]); o.quad(Q(d, 2.95, -w + 0.2), Q(d, 2.95, w - 0.2), Q(d + 1.35, 2.5, w - 0.2), Q(d + 1.35, 2.5, -w + 0.2), aw, 0); box(d + 1.33, 2.3, -w + 0.2, d + 1.36, 2.52, w - 0.2, aw); }
      if (home) { var wl = hex('#9c5d43'), fr = d + 1.7; box(fr, -0.8, -w - 1.6, fr + 0.16, 1.35, -1.3, wl, 8); box(fr, -0.8, 1.3, fr + 0.16, 1.35, w + 1.6, wl, 8); box(fr - 0.03, -0.8, -w - 1.6, fr + 0.19, -0.79, w + 1.6, CONC); [-1.3, 1.3].forEach(function (s) { box(fr - 0.08, -0.8, s - 0.16, fr + 0.24, 1.7, s + 0.16, CONC); }); box(fr + 0.05, 0.05, -1.14, fr + 0.1, 1.4, 1.14, hex(['#2f5d46', '#3b4f73', '#6d2f2a'][n % 3]), 3); }
    });
    /* poles with wires on one side */
    if (!rural && !M.nopoles) M.roads.forEach(function (R) { if (R.stub) return; var last_ = null; for (var s = R.c1 + 6; s < R.l.n - Math.max(0, R.c2); s += 32) { var p = M.at(R.l, s, -(hw + 1.9)), y = H0(p[0], p[1]); o.tube([p[0], y - 0.3, p[1]], [p[0], y + 7.4, p[1]], 0.11, hex('#6d5a47'), 0, 7, 0.08); var arm = M.at(R.l, s, -(hw + 0.4)); o.tube([p[0], y + 6.7, p[1]], [arm[0], y + 7.1, arm[1]], 0.035, ST, 3, 6); o.box(arm[0] - 0.2, y + 7.02, arm[1] - 0.2, arm[0] + 0.2, y + 7.12, arm[1] + 0.2, ST, 3); if (last_) for (j = 0; j < 4; j++) { var u = function (t) { return [last_[0] + (p[0] - last_[0]) * t, last_[1] + (y + 7.2 - last_[1]) * t - 2.4 * t * (1 - t), last_[2] + (p[1] - last_[2]) * t]; }; o.tube(u(j / 4), u((j + 1) / 4), 0.014, BLACK, 0, 3); } last_ = [p[0], y + 7.2, p[1]]; } });
    /* bananas, bushes and fields away from the road, so that the land is not empty */
    M.trees.forEach(function (t) { trees.push([t[0], H0(t[0], t[1]) - 0.1, t[1], t[2], t[3], t[4]]); }); for (i = 0; i < (rural ? 260 : 150); i++) { var x = M.box[0] - 40 + rnd() * (M.box[2] - M.box[0] + 80), zz = M.box[1] - 40 + rnd() * (M.box[3] - M.box[1] + 80); if (M.roads.some(function (R) { return R.p.some(function (p) { return Math.abs(p[0] - x) + Math.abs(p[1] - zz) < hw + 13; }); }) || M.houses.some(function (h) { return Math.abs(h.x - x) + Math.abs(h.y - zz) < 11; })) continue; trees.push([x, H0(x, zz) - 0.1, zz, rnd() < 0.6 ? 1 : rnd() < 0.6 ? 2 : 0, 0.6 + rnd() * 0.6, rnd()]); }
    trees.forEach(function (t) { var k = t[3] % 2, w = KIND_[t[3]][4] * t[4] * 0.5, cy = w * 1.1, sx = -SUN[0] / SUN[1] * cy, sz = -SUN[2] / SUN[1] * cy, q = function (a, b) { var x = t[0] + sx + a * w, z = t[2] + sz + b * w; return P([x, z], 0.08); }; if (t[3] !== 3) uvq(shade, q(-1.1, -1), q(1.1, -1), q(1.1, 1), q(-1.1, 1), CROWN[k], [0, 0, 0]); });
    var crowns = new Mesh(); if (M.nopoles) trees.forEach(function (t) { if (t[3] === 3) return; var k = t[3] % 2, w = KIND_[t[3]][4] * t[4] * 0.5, y = w * 1.1, q = t[5] * 6.28, a = Math.cos(q) * w * 1.42, b = Math.sin(q) * w * 1.42; uvq(crowns, [t[0] - a, t[1] + y, t[2] - b], [t[0] + b, t[1] + y, t[2] - a], [t[0] + a, t[1] + y, t[2] + b], [t[0] - b, t[1] + y, t[2] + a], CROWN[k]); });
    /* where wheels have gone for years: two darker bands */
    var wp = M.way.p; [-0.75, 0.75].forEach(function (off) { for (i = 8; i < wp.length; i += 8) { var a = wp[i - 8], b = wp[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L, q = function (z, r) { return P([z[0] + nx * (off + r), z[1] + ny * (off + r)], 0.047); }; marks.quad(q(a, -0.2), q(b, -0.2), q(b, 0.2), q(a, 0.2), [0, 0, 0, 0.1], 0); } });
    var man = M.nodes.filter(function (N) { return N.ctl === 'officer'; })[0], off = man ? [man.p[0], man.p[1], Math.atan2(-DY[M.legs[man.i].d], -DX[M.legs[man.i].d]), H0(man.p[0], man.p[1]) + 0.04] : null;
    return { tar: tar, green: green, props: o, cards: new Mesh(), marks: marks, shade: shade, crowns: crowns, board: board, trees: treeCards(trees), man: new Mesh(), H: H, blobs: [], off: off || [1e6, 1e6, 0, 0], hide: !off, site: [], pad: M.box, lamps: lamps };
  }
  function place(c, v) {
    if (c.world) { var e_ = new Mesh(); return { tar: e_, green: e_, props: e_, cards: e_, marks: e_, shade: e_, crowns: e_, board: e_, trees: null, man: null, hide: 1, H: c.world.H, up: c.up, over: c.world.over, blobs: [], off: [0, 0, 0, 0] }; }
    if (c.set) return c.set.place(c, v); if (c.streets) return placeRoad(c, v); return window.Busanza3D.place(c, v);      /* the examination ground: busanza3d.js */
  }

  /* ---------- pictures and models: read once, shared by every scene. Nothing here ever throws: what is missing stays missing ---------- */
  var BASE = 'assets/', PICS = {}, MODELS = {}, WAIT = [];
  function settled() { if (FIRST.length && FIRST.every(here)) later(); var l = WAIT; WAIT = []; l.forEach(function (f) { try { f(); } catch (e) { } }); }
  function pic(url) {
    var p = PICS[url]; if (p) return p; p = PICS[url] = { st: 0, im: new Image() };
    var done = function (ok) { if (p.st) return; p.st = ok ? 1 : -1; settled(); }; p.im.onload = function () { if (p.im.decode) p.im.decode().then(function () { done(1); }, function () { done(1); }); else done(1); }; p.im.onerror = function () { done(0); }; p.im.src = BASE + url; return p;
  }
  /* moto-taxis: the same motorcycle with a coloured vest and helmet; no company name */
  var TAXI = { red: { jacket: [0.52, 0.035, 0.025, 1], strip: [0.80, 0.78, 0.10, 1], helmet: [0.55, 0.03, 0.02, 1] }, gold: { jacket: [0.70, 0.17, 0.02, 1], strip: [0.72, 0.74, 0.76, 1], helmet: [0.78, 0.50, 0.03, 1] } };
  /* On a slow connection everything shares one line. What the learner sits in goes first, with its pictures; other vehicles, people on foot and well-known buildings wait until it is here (60 s at most) */
  var FIRST = [], LATER = [];
  function later() { var l = LATER; FIRST = []; LATER = []; l.forEach(function (x) { x.send(); }); }
  function send(x) { if (FIRST.length) LATER.push(x); else x.send(); }
  function model(name, dir, first) {
    var m = MODELS[name]; if (m) return m; m = MODELS[name] = { name: name, st: 0, pics: [] }; dir = dir || 'models/'; var fail = function () { m.st = -1; settled(); };
    try { var x = m.x = new XMLHttpRequest(); x.onloadend = function () { m.x = null; }; var tn = TAXI[name.slice(5)]; if (tn && name.slice(0, 5) === 'moto-') m.tint = tn; else tn = null; x.onprogress = function (e) { m.got = e.loaded; if (e.lengthComputable && e.total) m.all = e.total; }; x.open('GET', BASE + dir + (tn ? 'moto' : name) + '.glb'); x.responseType = 'arraybuffer'; x.onload = function () { try { if (x.status && x.status !== 200 || !x.response) return fail(); glb(m, x.response, dir); m.st = 1; settled(); } catch (e) { m.why = e; fail(); } }; x.onerror = fail; if (first) x.send(); else send(x); } catch (e) { fail(); }
    return m;
  }
  /* the files of a vehicle (as in vehicle.js): outside, inside, hands. Asked for early, while the learner still chooses, so that it is there when the drive begins */
  function outOf(v) { return v.body || (v.id === 'auto' ? 'car' : v.id); }
  function inOf(v) { return v.cab ? v.cab : v.moto ? 'cockpit-moto' : v.wb > 3 ? 'cockpit-big' : 'cockpit'; }
  function own(v) { [inOf(v), outOf(v)].concat(v.moto ? [] : ['hand']).forEach(function (k) { var m = model(k, null, true), i = m.x ? LATER.indexOf(m.x) : -1; if (i >= 0) LATER.splice(i, 1)[0].send(); if (here(m) === 0 && FIRST.indexOf(m) < 0) { if (!FIRST.length) setTimeout(later, 60000); FIRST.push(m); } }); }
  /* 0 still coming, 1 here with its pictures, -1 not to be had */
  function here(m) { if (m.st !== 1) return m.st; for (var i = 0; i < m.pics.length; i++) if (!m.pics[i].st) return 0; return 1; }
  /* the people on foot (figures3d.js): their file stands in the list of models, so that whoever waits for models waits for it too */
  function folkfile() {
    var F = window.Figures3D, m = MODELS.walkers; if (m || !F) return m || null; m = MODELS.walkers = { name: 'walkers', st: 0, pics: [], parts: {}, batches: [], tris: 0 }; var fail = function () { m.st = -1; settled(); };
    try { var x = new XMLHttpRequest(); x.open('GET', BASE + 'world/walkers.bin'); x.responseType = 'arraybuffer'; x.onload = function () { try { if (x.status && x.status !== 200 || !x.response) return fail(); F.read(x.response); m.pics.push(pic('world/walkers.webp')); m.st = 1; settled(); } catch (e) { m.why = e; fail(); } }; x.onerror = fail; send(x); } catch (e) { fail(); } return m;
  }

  /* where a number plate sits: the outer face of its box, as four corners seen by who reads it */
  function tag(m, pt, Q, rear) {
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], i, c, d = rear ? -1 : 1, top = -1e9, low = -1e9; for (i = 0; i < Q.length; i++) { c = i % 3; if (Q[i] < lo[c]) lo[c] = Q[i]; if (Q[i] > hi[c]) hi[c] = Q[i]; } var y = (lo[1] + hi[1]) / 2;
    for (i = 0; i < Q.length; i += 3) { if (Q[i + 1] > y) top = Math.max(top, Q[i] * d); else low = Math.max(low, Q[i] * d); }
    m.tags = m.tags || []; m.tags.push({ part: pt, rear: rear, top: (top + 0.0025) * d, low: (low + 0.0025) * d, lo: lo, hi: hi, two: hi[2] - lo[2] < 0.3 });
  }
  var MOVES = /^(wheel_|steering$|steer$|needle_|pedal_|lever|selector$|gate_|knob_face$|hand_|stalk_|hazard$|handbrake$|site_|man_|fig_|livery$|roofsign$|rider$|lm_|switch_|wiper_|window_|visor_|glovebox$|belt|horn_pad$|bonnet$|door_f[ab]$)/, LAMP = { head: 0, tail: 1, left: 2, right: 3, reverse: 4, fog: 5 };
  function glb(m, buf, dir) {
    var dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a glb'); var jl = dv.getUint32(12, true), txt = new Uint8Array(buf, 20, jl), str = '', i;
    if (window.TextDecoder) str = new TextDecoder().decode(txt); else { for (i = 0; i < jl; i++) str += String.fromCharCode(txt[i]); }
    var J = JSON.parse(str), bin = 28 + jl, SZ = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, NM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }, RD = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
    function acc(k) {
      var a = J.accessors[k], v = J.bufferViews[a.bufferView], s = SZ[a.componentType], n = NC[a.type], st = v.byteStride || s * n, o0 = bin + (v.byteOffset || 0) + (a.byteOffset || 0), out = new (a.type === 'SCALAR' ? Uint32Array : Float32Array)(a.count * n), g = RD[a.componentType], d = a.normalized ? 1 / NM[a.componentType] : 1;
      for (var i = 0; i < a.count; i++) for (var c = 0; c < n; c++) out[i * n + c] = Math.max(a.normalized ? -1 : -1e30, dv[g](o0 + i * st + c * s, true) * d); return out;
    }
    m.parts = {}; m.nodes = {}; m.batches = []; var groups = {}, tris = 0;
    var mats = (J.materials || []).map(function (q) { var e = q.extras || {}, p = q.pbrMetallicRoughness || {}, r = { name: q.name, kind: e.kind || 'lit', lamp: e.lamp in LAMP ? LAMP[e.lamp] : 0, col: e.color && e.color.length === 3 ? e.color.concat([1]) : p.baseColorFactor || [1, 1, 1, 1], rough: e.rough != null ? e.rough : p.roughnessFactor != null ? p.roughnessFactor : 0.6, metal: e.metal != null ? e.metal : p.metallicFactor != null ? p.metallicFactor : 0, two: q.doubleSided !== false, glow: !!e.glow }; if (m.tint && m.tint[q.name]) r.col = m.tint[q.name]; if (e.map) { r.map = dir + e.map; var x = pic(r.map); if (m.pics.indexOf(x) < 0) m.pics.push(x); } return r; });
    function mt(n) { if (n.matrix) return new Float64Array(n.matrix); var t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], x = q[0], y = q[1], z = q[2], w = q[3]; return new Float64Array([(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]); }
    function part(name, piv, up, ex) { return m.parts[name] = { name: name, piv: piv, up: up, ex: ex || {}, M: new Float64Array(16), lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], on: true }; }
    var root = part('', [0, 0, 0], null), MV = m.name.slice(0, 7) === 'officer' ? /./ : m.name === 'traffic-bike' ? /^(wheel_|crank$|ped_|thigh_|shin_|foot_)/ : MOVES;
    /* M: from the node to its part. A part that moves keeps its own pivot; everything else is melted into the part above it */
    function walk(k, M, pt) {
      var n = J.nodes[k], L = mt(n), nm = (n.name || '').replace(/\.\d+$/, '');
      if (MV.test(nm) || n.extras && n.extras.axis) { var W = mm(M, L), g = part(nm, [W[12], W[13], W[14]], pt, n.extras); W[12] = W[13] = W[14] = 0; M = W; pt = g; } else M = mm(M, L);
      if (n.mesh != null) J.meshes[n.mesh].primitives.forEach(function (p) {
        if (p.mode != null && p.mode !== 4) return; var a = p.attributes, P = acc(a.POSITION), N = a.NORMAL != null ? acc(a.NORMAL) : null, U = a.TEXCOORD_0 != null ? acc(a.TEXCOORD_0) : null, C = a.COLOR_0 != null ? acc(a.COLOR_0) : null, cn = C ? NC[J.accessors[a.COLOR_0].type] : 0, cnt = P.length / 3, I = p.indices != null ? acc(p.indices) : null, i; if (!I) { I = new Uint32Array(cnt); for (i = 0; i < cnt; i++) I[i] = i; }
        var ex = n.extras || {}, q = mats[p.material] || { kind: ex.kind || 'lit', col: [0.5, 0.5, 0.5, 1], rough: 0.6, metal: 0, two: true, lamp: 0 }, kd = q.kind, own = kd === 'face' || kd === 'screen' || kd === 'needle' ? (/^(cluster|screen|knob_face|gate_face|moto_face)$/.test(nm) ? nm : /^panel_/.test(nm) ? 'panel' : kd === 'face' ? 'cluster' : 'screen') : kd === 'mirror' ? (/^mirror_(left|right|mid)$/.test(nm) ? nm : 'env') : '', key = [pt.name, kd, q.map || '', own, q.two ? 1 : 0, kd === 'glass' || kd === 'paint' ? q.name.replace(/\.\d+$/, '') : ''].join('|'), G = groups[key] || (groups[key] = { part: pt, kind: kd, map: q.map, own: own, name: q.name, two: q.two, l: [], n: 0 });
        /* where things are, in the space of the part: for fingers and for S.project */
        var nd = m.nodes[nm] || (m.nodes[nm] = { name: nm, part: pt, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], tri: [], ex: n.extras || {}, own: own }), Q = new Float32Array(cnt * 3); for (i = 0; i < cnt; i++) { var x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (var c = 0; c < 3; c++) { var v = Q[i * 3 + c] = M[c] * x + M[4 + c] * y + M[8 + c] * z + M[12 + c]; if (v < nd.lo[c]) nd.lo[c] = v; if (v > nd.hi[c]) nd.hi[c] = v; if (v < pt.lo[c]) pt.lo[c] = v; if (v > pt.hi[c]) pt.hi[c] = v; } }
        if (m.name === 'cockpit-coach' && nm === 'cabin') aside_(Q, I);
        nd.tri.push([Q, I]); if (nm === 'screen' && U) (nd.uv || (nd.uv = [])).push(U); if (/^plate_[fr]/.test(q.name)) tag(m, pt, Q, q.name.charAt(6) === 'r'); if (ex.bones && a.JOINTS_0 != null) m.rig = { bones: ex.bones, wrist: ex.wrist, elbow: ex.elbow, P: P, N: N, J: acc(a.JOINTS_0), W: acc(a.WEIGHTS_0) }; tris += I.length / 3; G.l.push({ Q: Q, N: N, U: U, C: C, cn: cn, I: I, M: M, q: q, n: cnt }); G.n += cnt;
      });
      (n.children || []).forEach(function (c) { walk(c, M, pt); });
    }
    J.scenes[J.scene || 0].nodes.forEach(function (k) { walk(k, ID, root); }); m.tris = tris;
    Object.keys(groups).forEach(function (k) {
      var G = groups[k], from = 0; while (from < G.l.length) {        /* one buffer for each part and way of drawing; at most 65535 corners */
        var to = from, nv = 0, ni = 0; while (to < G.l.length && (to === from || nv + G.l[to].n <= 65535)) { nv += G.l[to].n; ni += G.l[to].I.length; to++; }
        var v = vbuf(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), a = 0, b = 0, sy = 0, su = 0, y0 = 0, u0 = 0;
        for (; from < to; from++) { var g = G.l[from], q = g.q, M = g.M, sq = function (x) { return Math.sqrt(Math.max(0, Math.min(1, x))); }, code = G.kind === 'lamp' ? q.lamp / 127 : q.rough;
          for (var i = 0; i < g.n; i++) { var nx = g.N ? g.N[i * 3] : 0, ny = g.N ? g.N[i * 3 + 1] : 1, nz = g.N ? g.N[i * 3 + 2] : 0, X = M[0] * nx + M[4] * ny + M[8] * nz, Y = M[1] * nx + M[5] * ny + M[9] * nz, Z = M[2] * nx + M[6] * ny + M[10] * nz, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1, r = 1, gg = 1, bb = 1, k2 = i * g.cn; if (g.C) { r = g.C[k2]; gg = g.C[k2 + 1]; bb = g.C[k2 + 2]; } if (G.kind !== 'paint') { r *= q.col[0]; gg *= q.col[1]; bb *= q.col[2]; }
            var s = g.U ? g.U[i * 2] : 0, t = g.U ? g.U[i * 2 + 1] : 0; v.put(a + i, g.Q[i * 3], g.Q[i * 3 + 1], g.Q[i * 3 + 2], X / l, Y / l, Z / l, code, s, t, sq(r), sq(gg), sq(bb), G.kind === 'glass' ? q.col[3] : q.glow && g.cn === 4 ? g.C[k2 + 3] : q.metal); if (G.own) { y0 += g.Q[i * 3 + 1] / nv; u0 += g.Q[i * 3 + 2] / nv; } }
          if (G.own) for (i = 0; i < g.n; i++) { sy += (g.U[i * 2 + 1] - 0.5) * (g.Q[i * 3 + 1] - y0); su += (g.U[i * 2] - 0.5) * (g.Q[i * 3 + 2] - u0); }
          for (i = 0; i < g.I.length; i++) I[b + i] = g.I[i] + a; a += g.n; b += g.I.length; }
        m.batches.push({ part: G.part, kind: G.kind, map: G.map, own: G.own, two: G.two, v: v, I: I, vdown: sy < 0, uleft: su < 0, base: G.kind === 'paint' ? G.l[0].q.col : null, main: /^(paint|livery_p)(\.\d+)?$/.test(G.name), n: ni });
      }
    });
    if (m.name === 'cockpit-big') unit_(m, root); flat_(m.nodes.screen); faces_(m, root);
    var rank = { baked: 0, lit: 1, paint: 2, chrome: 3, lamp: 4, face: 5, screen: 5, needle: 5, mirror: 6, glass: 9 }; m.batches.sort(function (a, b) { return (rank[a.kind] || 0) - (rank[b.kind] || 0); });
  }

  /* the middle screen as a flat sheet: o the corner (0, 0) of its picture, u and v along it, n towards the driver. From the largest of its triangles */
  function flat_(n) {
    if (!n || !n.uv) return; var best = 0; n.tri.forEach(function (t, k) { var U = n.uv[k]; if (!U) return; for (var i = 0; i < t[1].length; i += 3) {
      var a = t[1][i], b = t[1][i + 1], c = t[1][i + 2], P = function (j) { return [t[0][j * 3], t[0][j * 3 + 1], t[0][j * 3 + 2]]; }, e = subt(P(b), P(a)), f = subt(P(c), P(a)), s1 = U[b * 2] - U[a * 2], t1 = U[b * 2 + 1] - U[a * 2 + 1], s2 = U[c * 2] - U[a * 2], t2 = U[c * 2 + 1] - U[a * 2 + 1], d = s1 * t2 - s2 * t1; if (Math.abs(d) <= best) continue; best = Math.abs(d);
      var u = mul(subt(mul(e, t2), mul(f, t1)), 1 / d), v = mul(subt(mul(f, s1), mul(e, s2)), 1 / d), N = unit(cross(u, v)); if (N[0] > 0) N = mul(N, -1); n.flat = { o: subt(subt(P(a), mul(u, U[a * 2])), mul(v, U[a * 2 + 1])), u: u, v: v, n: N };
    } });
  }
  /* the rail, its post and the half door beside the driver of the coach end some 29 cm earlier than in the model, so that they do not stand before the touch screen */
  function aside_(Q, I) {
    var n = Q.length / 3, up = new Int32Array(n), lo = new Float32Array(n).fill(9), hi = new Float32Array(n).fill(-9), far = new Float32Array(n).fill(-9), i, r, z; for (i = 0; i < n; i++) up[i] = i; function top(k) { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }
    for (i = 0; i < I.length; i += 3) { r = top(I[i]); up[top(I[i + 1])] = r; up[top(I[i + 2])] = r; } for (i = 0; i < n; i++) { r = top(i); z = Q[i * 3 + 2]; if (z < lo[r]) lo[r] = z; if (z > hi[r]) hi[r] = z; far[r] = Math.max(far[r], Q[i * 3]); }
    for (i = 0; i < n; i++) { r = top(i); var x = Q[i * 3]; if (lo[r] > 0.74 && hi[r] < 0.82 && far[r] > 0.36 && far[r] < 0.48 && x > 0.1) Q[i * 3] = x > 0.43 ? x - 0.29 : 0.1 + (x - 0.1) * 0.2; }
  }
  /* small displays that were only painted on: the climate display of the saloon and the radio of the big cab get a live sheet over them (S.panel 'clim_face', 'radio_face') */
  function sheet_(m, root, name, o, R, T, w, h) {
    var P = function (a, b) { return add(add(o, mul(R, a * w / 2)), mul(T, b * h / 2)); }, N = unit(cross(R, T)), q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], v = vbuf(4), I = new Uint16Array([0, 1, 2, 0, 2, 3]); if (N[0] > 0) N = mul(N, -1); q.forEach(function (p, j) { var u = [[0, 1], [1, 1], [1, 0], [0, 0]][j]; v.put(j, p[0], p[1], p[2], N[0], N[1], N[2], 0.3, u[0], u[1], 1, 1, 1, 0); }); m.batches.push({ part: root, kind: 'screen', own: name, two: true, v: v, I: I, vdown: true, uleft: false, base: null, main: false, n: 6 });
  }
  function faces_(m, root) {
    var f = m.nodes.screen && m.nodes.screen.flat; if (m.name === 'cockpit-big') return sheet_(m, root, 'radio_face', [0.6893, -0.7406, 0.4], [0, 0, 1], [0.2149, 0.9766, 0], 0.114, 0.025); if (m.name !== 'cockpit' || !f) return;
    var R = unit(f.u), T = mul(unit(f.v), -1); sheet_(m, root, 'clim_face', add(add(f.o, mul(f.u, 0.5)), add(mul(f.v, 0.5 + 0.105 / 0.110), mul(f.n, -0.0012))), R, T, 0.120, 0.028);
  }
  /* the cab of the lorry, the minibus and the bus with gears has no screen of its own: it gets one that is fitted afterwards, on a foot on the dashboard. Our own drawing */
  var UNIT = { at: [0.72, -0.40, 0.46], w: 0.236, h: 0.132, d: 0.03, turn: 0.50, lean: 0.16 };
  function unit_(m, root) {
    var q = UNIT, c = Math.cos(q.turn), s = Math.sin(q.turn), N = unit([-c, Math.tan(q.lean), -s]), R = unit([-s, 0, c]), T = unit(cross(R, N)); if (T[1] < 0) T = mul(T, -1);
    var P = function (r, t, n) { return add(add(add(q.at, mul(R, r)), mul(T, t)), mul(N, n)); }, l = [], f = function (a, b, e, g, col, rough) { var n = unit(cross(subt(b, a), subt(e, a))), mid = mul(add(a, e), 0.5); if (dot(n, subt(mid, q.at)) < 0) n = mul(n, -1); l.push([[a, b, e, g], n, col, rough]); };
    var box = function (w, h, n0, n1, o, k, col, r) { var z = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (e) { return [P(o[0] + e[0] * w / 2, o[1] + e[1] * h / 2, n1), P(o[0] + e[0] * w / 2 * k, o[1] + e[1] * h / 2 * k, n0)]; }); f(z[0][0], z[1][0], z[2][0], z[3][0], col, r); for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; f(z[i][0], z[j][0], z[j][1], z[i][1], col, r); } };
    box(q.w + 0.022, q.h + 0.022, -q.d, -0.0012, [0, 0], 0.9, [0.045, 0.048, 0.055], 0.5); box(0.05, 0.10, -q.d - 0.02, -q.d + 0.006, [0, -q.h / 2 - 0.02], 1, [0.035, 0.037, 0.042], 0.7);
    var batch = function (kind, own, l) { var v = vbuf(l.length * 4), I = new Uint16Array(l.length * 6), nd = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], Q: new Float32Array(l.length * 12), U: new Float32Array(l.length * 8) }; l.forEach(function (e, i) { e[0].forEach(function (p, j) { var k = i * 4 + j, u = [[0, 1], [1, 1], [1, 0], [0, 0]][j]; v.put(k, p[0], p[1], p[2], e[1][0], e[1][1], e[1][2], e[3], u[0], u[1], e[2][0], e[2][1], e[2][2], 0); nd.U[k * 2] = u[0]; nd.U[k * 2 + 1] = u[1]; for (var c = 0; c < 3; c++) { nd.Q[k * 3 + c] = p[c]; nd.lo[c] = Math.min(nd.lo[c], p[c]); nd.hi[c] = Math.max(nd.hi[c], p[c]); } }); [0, 1, 2, 0, 2, 3].forEach(function (z, j) { I[i * 6 + j] = i * 4 + z; }); });
      m.batches.push({ part: root, kind: kind, own: own, two: true, v: v, I: I, vdown: true, uleft: false, base: null, main: false, n: I.length }); return { name: '', part: root, lo: nd.lo, hi: nd.hi, tri: [[nd.Q, I]], ex: {}, own: own, uv: [nd.U] }; };
    m.nodes.unit_case = batch('lit', '', l); m.nodes.unit_case.name = 'unit_case'; m.nodes.screen = batch('screen', 'screen', [[[P(-q.w / 2, -q.h / 2, 0), P(q.w / 2, -q.h / 2, 0), P(q.w / 2, q.h / 2, 0), P(-q.w / 2, q.h / 2, 0)], N, [1, 1, 1], 0.3]]); m.nodes.screen.name = 'screen';
  }

  /* ---------- matrices (column major) ---------- */
  function mm(a, b, o) { o = o || new Float64Array(16); for (var i = 0; i < 4; i++) { var x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], w = b[i * 4 + 3]; for (var j = 0; j < 4; j++) o[i * 4 + j] = a[j] * x + a[4 + j] * y + a[8 + j] * z + a[12 + j] * w; } return o; }
  /* cy: shift of the middle (-1..1), k: part of the height that is seen; both for S.pad */
  function persp(fov, as, n, f, cy, k) { var t = 1 / Math.tan(fov / 2), o = new Float64Array(16); o[0] = t / as; o[5] = t * (k || 1); o[9] = -(cy || 0); o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function look(e, t, up) { var z = unit(subt(e, t)), x = unit(cross(up, z)), y = cross(z, x); return new Float64Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
  function basis(p, f, u, r) { return new Float64Array([f[0], f[1], f[2], 0, u[0], u[1], u[2], 0, r[0], r[1], r[2], 0, p[0], p[1], p[2], 1]); }
  function tr(x, y, z) { return new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float64Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float64Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(a) { var c = Math.cos(a), s = Math.sin(a); return new Float64Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  /* turn by a about the axis x,y,z, then put the pivot at p; written into o */
  function turn(o, ax, a, p) { var x = ax[0], y = ax[1], z = ax[2], c = Math.cos(a), s = Math.sin(a), t = 1 - c; o[0] = t * x * x + c; o[1] = t * x * y + s * z; o[2] = t * x * z - s * y; o[3] = 0; o[4] = t * x * y - s * z; o[5] = t * y * y + c; o[6] = t * y * z + s * x; o[7] = 0; o[8] = t * x * z + s * y; o[9] = t * y * z - s * x; o[10] = t * z * z + c; o[11] = 0; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o; }
  /* numbers on the graphics card have seven digits: 65 km from the first place that is a few millimetres, and everything near the eye would tremble. So the sums are
     made here with all digits, and what goes to the card is counted from an anchor near the eye. Its steps are 1 km, a whole number of repeats of every picture that is laid out by place (w.xz) */
  var ID = tr(0, 0, 0), SUN = unit([-0.42, 0.8, 0.36]);
  function xf(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  /* the point of the vehicle for a point of the world */
  function inv(m, p, dir) { var x = p[0] - (dir ? 0 : m[12]), y = p[1] - (dir ? 0 : m[13]), z = p[2] - (dir ? 0 : m[14]); return [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]; }

  /* ---------- shaders: one text, a few ways of drawing chosen with #define ---------- */
  var SUNC = 'SUNK', HAZE = '(1.-exp(-max(d-30.,0.)*.0022))*.8';
  var VS = ['attribute vec3 p;attribute vec4 n;attribute vec2 t;attribute vec4 c;uniform mat4 M,VP;uniform vec3 eye,sun;varying vec3 w,N;varying vec2 uv;varying vec4 C;varying float T;',
    '#ifdef SHADOW', 'uniform mat4 SM;varying vec3 sc;', '#endif', '#ifdef FLAT', 'uniform vec4 pl;', '#endif',
    '#ifdef FLORA', 'uniform vec4 fl;varying vec3 fv;', '#endif',
    /* people on foot (figures3d.js): c = two bones, the share of the first, which colour; n.w = the share of the hips */
    '#ifdef SKIN', 'uniform vec4 bo[54],zt[9];vec3 sk(vec4 v,float k){int i=int(k*255.+.5)*3;return vec3(dot(bo[i],v),dot(bo[i+1],v),dot(bo[i+2],v));}vec3 sk3(vec4 v){return mix(mix(sk(v,c.y),sk(v,c.x),c.z),sk(v,0.),n.w);}', '#endif',
    'void main(){vec4 q=M*vec4(p,1.);N=(M*vec4(n.xyz,0.)).xyz;uv=t;C=c;T=n.w*127.;',
    '#ifdef SKIN', 'q=M*vec4(sk3(vec4(p,1.)),1.);N=(M*vec4(sk3(vec4(n.xyz,0.)),0.)).xyz;{vec4 z=zt[int(c.w*255.+.5)];C=vec4(z.rgb,0.);T=z.a;}', '#endif',
    '#ifdef TREE', 'vec2 f=normalize(q.xz-eye.xz);q.xyz+=vec3(-f.y*n.x,n.y,f.x*n.x)*(c.a*16.);T=dot(f,normalize(sun.xz));', '#endif',
    /* the plants of flora.js. 0 a standing picture that turns to the eye, 1 a corner of a near tree (place of the tree, corner packed in t), 2 a tuft of grass. fl: how far the near trees reach, time, wind, how far the tufts reach */
    '#ifdef FLORA', 'vec2 e=q.xz-eye.xz;float D=length(e),gu=(sin(fl.y*1.25+q.x*.21+q.z*.17)+.5*sin(fl.y*2.7+q.y*.9+q.x*1.7))*fl.z;fv=vec3(T,smoothstep(fl.x-4.,fl.x+.01,D),1.);if(T<.5){e/=D;q.xyz+=vec3(-e.y*n.x,n.y,e.x*n.x)*(c.a*16.);q.xz+=vec2(.05,.03)*gu*n.y;fv.z=.99-.17*dot(e,normalize(sun.xz));}else{float a=floor(t.y/4096.),u=floor(t.x/4096.);q.xz+=(vec2(a,t.y-a*4096.)/128.-16.);uv=vec2(u,t.x-u*4096.)/4096.;q.xz+=vec2(.11,.07)*gu*c.a;C.rgb*=1.45;if(T>1.5){float k=smoothstep(fl.w,fl.w*.55,D);q.y+=n.y*(.4+.6*k)-.34*(1.-k);fv.y=0.;}else fv.z=.50+.14*n.y+.58*clamp((dot(normalize(n.xyz),sun)+.35)/1.35,0.,1.);}', '#endif',
    '#ifdef FLAT', 'float h=dot(q.xyz,pl.xyz)-pl.w;q.xyz-=sun*(h/dot(sun,pl.xyz));q.xyz+=pl.xyz*.024;', '#endif',
    '#ifdef SKY', 'q.xyz=eye+p*300.;', '#endif',
    'w=q.xyz;', '#ifdef UPN', 'if(N.y<0.)N=-N;', '#endif', '#ifdef SHADOW', 'sc=(SM*vec4(w+normalize(N)*(dot(N,eye-w)<0.?-.025:.025),1.)).xyz*.5+.5;', '#endif',
    'gl_Position=VP*q;', '#ifdef SKY', 'gl_Position.z=gl_Position.w*.99999;', '#endif', '}'].join('\n');
  var FS = ['#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'varying vec3 w,N;varying vec2 uv;varying vec4 C;varying float T;uniform vec3 eye,sun;uniform sampler2D a,b,e;uniform vec4 tint;uniform vec3 fogc;uniform float inn;',
    /* weather and night (scene3d.js). wa: light of the sky, ws: of the sun, wf: haze (from, thickness, most, wet road), wp/wd: our own headlamps (place, reach; direction, strength), wl: street lamps */
    '#ifdef WX', 'uniform vec3 wa,ws;uniform vec4 wf,wp,wd;uniform float wl;', '#define SUNK (vec3(2.95,2.72,2.30)*ws)',
    /* the picture from above (light.js) when it is dark: lamps, shops, height of the ground. lo: its corner, 1 / its size, the height in its middle */
    '#ifdef GLOWMAP', 'uniform sampler2D lm;uniform vec4 lo;vec3 lamps(vec3 p){vec3 k=texture2D(lm,(p.xz-lo.xy)*lo.z).rgb;float h=p.y-lo.w-(k.b*255.-128.)*.25;return vec3(1.,.80,.54)*k.r*1.5*smoothstep(11.5,7.5,h)+vec3(1.,.83,.58)*k.g*1.35*smoothstep(4.6,1.4,h);}', '#endif',
    'vec3 beam(vec3 p){vec3 o=vec3(0.);if(wd.w>0.){vec3 k=p-wp.xyz;float d=length(k);k/=max(d,.01);float c=dot(k,wd.xyz);float up=k.y-wd.y;o+=vec3(1.,.93,.76)*wd.w*smoothstep(.76,.985,c)*smoothstep(wp.w*1.15,wp.w*.35,d)*smoothstep(.16,-.02,up*step(wp.w,80.))*smoothstep(1.2,5.,d)*2.4/(1.+d*.045);}if(wl>0.){float x1=mod(p.x-12.+15.,30.)-15.,x2=mod(p.x-27.+15.,30.)-15.;float q=exp(-(x1*x1+(p.z-4.2)*(p.z-4.2))*.026)+exp(-(x2*x2+(p.z+4.2)*(p.z+4.2))*.026);o+=vec3(1.,.80,.52)*q*wl*exp(-max(p.y-4.,0.));}', '#ifdef GLOWMAP', 'o+=lamps(p);', '#endif', 'return o;}',
    'float haze(float d){return (1.-exp(-max(d-wf.x,0.)*wf.y))*wf.z;}', '#else', '#define SUNK vec3(3.02,2.64,2.06)', 'float haze(float d){return ' + HAZE + ';}', '#endif',
    /* light to picture: a filmic curve */
    'vec3 tone(vec3 x){x*=.62;x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(.4545));}',
    'vec3 fin(vec3 o,float d){o=tone(o);return mix(o,fogc,haze(d));}',
    /* by day: the shade of buildings and the dark foot of walls, from above (light.js); it goes on where the fine shadows end */
    '#ifdef SHADEMAP', 'uniform sampler2D lm;uniform vec4 lo;vec2 gd=vec2(0.);void ground(){gd=texture2D(lm,(w.xz-lo.xy)*lo.z).ra;}', '#define FARSH (1.-gd.x)', '#else', '#define FARSH 1.', '#endif',
    /* fine shadows round the vehicle. Four looks at the corners first: where they agree (nearly everywhere) that is the answer, else five more. Every look also tells how high the thing stands above the ground that throws the shade: close by the edge is sharp, from high up soft. Nothing depends on the point of the screen, so nothing swims */
    '#ifdef SHADOW', 'varying vec3 sc;uniform sampler2D sm;uniform float SR;vec2 S1(vec2 u){float z=sc.z-texture2D(sm,u).r,l=step(z,.0007);return vec2(l,(1.-l)*z);}',
    'float shd(){vec2 k=abs(sc.xy-.5);float far=smoothstep(.38,.495,max(k.x,k.y));if(far>=1.||sc.z>1.)return FARSH;vec2 u=sc.xy*SR-.5,f=fract(u);u=(floor(u)+.5)/SR;float g=1./SR;vec2 r;',
    '#ifdef SOFT', 'vec2 A=S1(u-g),B=S1(u+vec2(g,-g)),D=S1(u+vec2(-g,g)),E=S1(u+g);float t=A.x+B.x+D.x+E.x;if(t<.5)return mix(0.,FARSH,far);if(t>3.5)return mix(1.,FARSH,far);vec2 q=1.-f;r=q.x*q.y*A+q.y*S1(u+vec2(0,-g))+f.x*q.y*B+q.x*S1(u+vec2(-g,0))+S1(u)+f.x*S1(u+vec2(g,0))+q.x*f.y*D+f.y*S1(u+vec2(0,g))+f.x*f.y*E;r*=.25;',
    '#define NEAR_ 2.', '#else', '#define NEAR_ 1.15', 'r=mix(mix(S1(u),S1(u+vec2(g,0)),f.x),mix(S1(u+vec2(0,g)),S1(u+g),f.x),f.y);', '#endif', 'float s=clamp((r.x-.5)*mix(NEAR_,1.,smoothstep(.008,.05,r.y/max(1.-r.x,.01)))+.5,0.,1.);return mix(s,FARSH,far);}',
    '#else', 'float shd(){return FARSH;}', '#endif',
    /* landmarks by night (LMO.shine): C.a = number * 3 / 255: 1 lamplight, 2 blue, 3 cream, 4 green, 5 pale lilac, 6 fins before lit rooms, 7 light behind the holes of a facade, 8 windows of a far town */
    '#ifdef GLOW', 'vec3 shine(vec3 k){float q=floor(C.a*85.+.5);if(q<.5||q>8.5)return vec3(0.);float g=dot(k,vec3(.34));if(q>7.5)return vec3(1.,.78,.46)*smoothstep(.85,.45,g)*step(.45,fract(sin(dot(floor(uv*80.),vec2(12.9,78.2))+floor(w.z*.02))*43758.5))*.62;if(q>6.5)return vec3(.95,.62,.27)*smoothstep(.55,.20,g)*.80;if(q>5.5)return k*vec3(.50,.38,.22);if(q<1.5)return vec3(1.,.76,.46)*(.06+.98*k);return k*k*(q<2.5?vec3(.27,.40,.90):q<3.5?vec3(.96,.80,.58):q<4.5?vec3(.20,.66,.36):vec3(.60,.62,.92));}', '#endif',
    'vec3 amb(vec3 n){', '#ifdef WX', 'vec3 k=mix(vec3(.30,.28,.24),vec3(.62,.70,.83),n.y*.5+.5);', '#else', 'vec3 k=mix(vec3(.285,.255,.215),vec3(.50,.67,1.00),n.y*.5+.5);', '#endif', '#ifdef SHADEMAP', 'k*=1.-gd.y*(.62-.26*gd.y);', '#endif', '#ifdef WX', 'k=k*wa+(inn>.5?vec3(0.):beam(w)*(.55+.45*abs(dot(n,normalize(eye-w)))));', '#endif', 'return k;}',
    /* leaves in the sun: the sheet holds them dark, as if under a cloud; only what is green is lifted, and a little towards yellow */
    'vec3 leaf(vec3 c){float k=smoothstep(0.,.05,c.g-max(c.r,c.b)*.97);return mix(pow(c,vec3(.96)),pow(c,vec3(.72))*vec3(1.,1.,.74),k);}',
    'vec3 env(vec3 r,float bias){vec3 s=texture2D(e,r.xz/(1.+abs(r.y))*.5+.5,bias).rgb;s*=s*1.7;s=mix(vec3(.17,.17,.165),s,smoothstep(-.10,.03,r.y));', '#ifdef WX', 's=mix(fogc*fogc*1.1,s*wa,.12+.2*(1.-wf.w));', '#endif', 'return s;}',
    'float fres(float c,float f0){float x=1.-c;x*=x*x*x*x;return f0+(1.-f0)*x;}',
    '#if defined(TAR)||defined(SOIL)', 'uniform sampler2D g;', '#endif',
    '#ifdef RAIN', 'uniform vec4 rg0,rg1,rg2;vec3 rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}',
    'float blade(vec2 p){float o=rg2.x+rg2.y,A=o;if(rg2.w<.01||rg0.y<=0.)return o;for(int i=0;i<2;i++){vec2 d=p-vec2(i==0?rg1.y:rg1.z,0.);float r=length(d),t=atan(d.y,d.x)/(i==0?rg2.z:rg2.w);if(r<.07||r>rg1.w||t<-.02||t>1.)continue;float k=acos(1.-2.*clamp(t,0.,1.))/6.2832,x=rg0.y-k,y=rg0.y-1.+k;if(x<0.)continue;float a=fract(x);if(y>=0.)a=min(a,fract(y));A=min(A,a/rg0.z+rg2.y);}return A;}', '#endif',
    '#ifdef FLORA', 'varying vec3 fv;', '#endif',
    '#ifdef TOWN', 'uniform sampler2D fm;', '#endif',
    'void main(){',
    '#ifdef DEPTH', 'gl_FragColor=vec4(1.);',
    /* water on the glass, in metres on the pane (uv): drops that land, grow and go, others that run and leave a trail, and small splashes. A drop is there only if it
       is younger than the last sweep of the blade over that place. rg0: time, sweeps, sweeps a second, how far it has run; rg1: 1 the drops run down, -1 up, where the pivots are
       (2), length of the blade; rg2: how old the water was, standing time, widest angle of the left and of the right blade, 0 = a pane without wipers */
    '#elif defined(RAIN)', 'float A=blade(uv),q=0.;vec3 o=vec3(0.);float al=0.;vec2 n=vec2(0.);',
    'for(int i=0;i<3;i++){float f=float(i),z=i==0?.011:i==1?.021:.036,P=5.+f*3.;vec2 g=uv/z+f*17.3,id=floor(g);vec3 r=rnd(id+f*7.);float t=mod(rg0.x+r.x*P*7.,P);if(r.z<.66-f*.17&&t<A){vec2 v=g-id-.5-(r.xy-.5)*.5;v.y-=smoothstep(P-.5,P,t)*.3;v.x+=v.y*(r.z-.4)*.5;float R=(.13+.26*r.y)*min(1.,.45+t*1.6)*smoothstep(P,P-.35,t),d=length(v*vec2(1.12,.92));float m=smoothstep(R,R*.72,d);if(m>al){al=m;n=v/max(R,.01);}}}',
    '{vec2 c=vec2(.046,.30),g=vec2(uv.x,uv.y+rg0.w*1.)/c;float k=floor(g.x);vec3 r0=rnd(vec2(k,3.));g.y+=r0.x*9.+rg0.w*r0.y*4.;float y=floor(g.y);vec3 r=rnd(vec2(k,y));float up=rg1.x,wv=sin(uv.y*(26.+r0.z*20.)+r0.x*6.)*.13;vec2 v=vec2(fract(g.x)-.5-(r.x-.5)*.4-wv,(fract(g.y)-.3)*up);if(r.z<.62&&A>.8+r.y*2.5){vec2 h=v*c;float d=length(h*vec2(1.15,.85)),R=.0062+.0028*r.y;float m=smoothstep(R,R*.75,d);if(m>al){al=m;n=h/R;}float w=.0021*(1.-v.y*1.3),tr=step(0.,v.y)*smoothstep(w,w*.4,abs(h.x))*smoothstep(.62,.05,v.y)*(.35+.65*step(.45,fract(uv.y*61.+r.x)));if(tr*.55>al){al=tr*.55;n=vec2(h.x/w,.2);}}}',
    '{float s=floor(rg0.x*3.2);vec2 g=uv/.034+s*3.1,id=floor(g);vec3 r=rnd(id+s*.37);if(r.z>.93){float t=fract(rg0.x*3.2),d=length(g-id-.5-(r.xy-.5)*.5),e=.05+.30*t;q=smoothstep(.07,.0,abs(d-e))*(1.-t)*.5;}}',
    'float up=clamp(.5-n.y*.55,0.,1.),e=dot(n,n);vec3 sk=fogc*1.12,gr=fogc*.30;o=mix(gr,sk,smoothstep(.15,.9,up));o*=1.-.45*smoothstep(.55,1.,e)*(1.-up);o+=vec3(.75)*smoothstep(.30,.0,length(n-vec2(-.34,.42)))*(.35+fogc.g);al*=.42+.36*smoothstep(.2,1.,e);',
    'float sm=smoothstep(.30,.0,A)*.13*(.6+.4*sin(length(uv)*420.)),fm=.045*smoothstep(0.,6.,A);float a2=max(max(al,q),max(sm,fm));if(a2>al){o=mix(sk,o,al/max(a2,.001));}gl_FragColor=vec4(clamp(o,0.,1.),a2*C.a);',
    '#elif defined(TINT)', 'gl_FragColor=tint;',
    '#elif defined(BLOB)', 'gl_FragColor=vec4(tint.rgb,tint.a*C.a);',
    /* many soft spots in one drawing. T 0: light that shines, bright in the middle; 1: shade under a vehicle; 2: under somebody on foot */
    '#elif defined(SPOT)', 'float k;if(T<.5){float d=length(uv);k=(1.-d)*(1.-d)/(1.+24.*d*d)*step(d,1.);}else if(T<1.5){vec2 q=1.-smoothstep(.30,1.,abs(uv));k=q.x*q.y;}else k=1.-smoothstep(.1,1.,length(uv));gl_FragColor=vec4(C.rgb,C.a*k);',
    /* what is lit on traffic lights (signals3d.js): a = 1 covers, a = 0 only adds light. It comes through haze better than what is not lit */
    '#elif defined(LED)', 'float h=haze(length(eye-w))*.5;vec4 s=texture2D(a,uv,-.7);gl_FragColor=vec4(C.rgb*s.rgb*(1.-h)+fogc*h*s.a*C.a,s.a*C.a);',
    '#elif defined(MARK)', 'float k=texture2D(b,w.xz*.21).r;gl_FragColor=vec4(.055,.055,.06,C.a*smoothstep(.30,.72,k)*1.5);',
    '#elif defined(CROWNSHADE)', 'float k=texture2D(a,uv,1.).a;gl_FragColor=vec4(.02,.03,.05,k*.50*C.a);', '#ifdef PALE', 'gl_FragColor.a*=.3;', '#endif',
    '#elif defined(PLAIN)', 'gl_FragColor=vec4(texture2D(a,uv).rgb,1.);',
    '#elif defined(SKY)', 'vec4 s=texture2D(a,uv);', '#ifdef HILL', 's.rgb=pow(s.rgb,vec3(.93))*1.04;', '#ifdef WX', 's.rgb=mix(s.rgb*tint.rgb,fogc,tint.a);', '#endif', 'gl_FragColor=s;', '#elif defined(DUSK)', 'float hz=clamp(1.-(w.y-eye.y)/170.,0.,1.),we=.5-.5*normalize(w.xz-eye.xz).x,cl=smoothstep(.45,.95,s.r/max(s.b,.01));vec3 o=mix(vec3(.085,.12,.255),vec3(.34,.35,.50),hz*hz);o=mix(o,vec3(.98,.56,.30),pow(hz,5.)*(.18+.72*we*we));o=mix(o,mix(vec3(.27,.27,.38),vec3(.92,.52,.40),hz*we),cl*.55);gl_FragColor=vec4(o,1.);', '#elif defined(WX)', 'gl_FragColor=vec4(mix(s.rgb*tint.rgb,fogc,tint.a),1.);', '#else', 'gl_FragColor=vec4(s.rgb,1.);', '#endif',
    '#else',
    'vec3 v=eye-w;float d=length(v);v/=d;vec3 n=normalize(N);',
    '#if defined(BAKED)', 'vec3 o=C.rgb*C.rgb;', '#ifdef MAP', 'vec3 k=texture2D(a,uv).rgb;o=k*sqrt(o);', '#else', 'o=sqrt(o);', '#endif', 'o*=tint.rgb;', '#ifdef WX', 'o*=min(vec3(1.35),(wa*.8+ws*.25)+(inn>.5?vec3(0.):beam(w)*.55));', '#endif', '#ifdef SOFT', '{float nv=clamp(dot(n,v),0.,1.);o*=.50+.36*max(n.y+.25,0.)+.30*nv;o+=vec3(.50,.58,.70)*(pow(1.-nv,3.)*.055+pow(max(dot(n,normalize(v+vec3(0.,1.6,0.))),0.),26.)*.05);}', '#endif',
    '#ifdef GLOW', 'o=max(o,shine(k));', '#endif', '#if defined(CITY)', 'gl_FragColor=vec4(mix(o,fogc,haze(d)*.55),1.);', '#elif defined(GLOW)', 'gl_FragColor=vec4(mix(o,fogc,haze(d)*.6),1.);', '#else', 'gl_FragColor=vec4(mix(o,fogc,inn>.5?0.:haze(d)),1.);', '#endif',
    '#elif defined(MIRR)', 'vec2 q=uv;q=mix(q,1.-q,tint.xy);vec3 o=texture2D(a,q).rgb;if(tint.z>0.){vec3 m=(texture2D(a,q+vec2(.07,.05)).rgb+texture2D(a,q-vec2(.07,-.05)).rgb+texture2D(a,q+vec2(.03,-.09)).rgb+texture2D(a,q-vec2(.03,.09)).rgb)*.25;o=mix(o,m*.82+.05,tint.z);}float x=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));gl_FragColor=vec4(o*(.90)*mix(.72,1.,smoothstep(0.,.05,x))+vec3(.012,.018,.022),1.);',
    '#elif defined(FLORA)', 'vec4 s=texture2D(a,uv);s.rgb/=max(s.a,.004);float al=clamp((s.a-.42)/max(fwidth(s.a),.0001)+.5,0.,1.),h=fract(52.98292*fract(dot(gl_FragCoord.xy,vec2(.0671106,.0058372))));if(fv.x<.5?fv.y<=h:fv.y>h)discard;if(al<.06)discard;if(fv.x>1.5)s.rgb*=vec3(.70,.80,.50);', '#ifdef SHADEMAP', 'if(fv.x>1.5){ground();s.rgb*=(1.-.58*gd.x)*(1.-.3*gd.y);}', '#endif',
    'vec3 o=(fv.x>1.5?pow(s.rgb,vec3(.90)):leaf(s.rgb))*C.rgb*fv.z;o=mix(vec3(dot(o,vec3(.3,.6,.1))),o,.92);', '#ifdef WX', 'o*=min(vec3(1.4),(wa*.75+ws*.3)+beam(w)*.6);gl_FragColor=vec4(mix(o,fogc,haze(d)),al);', '#else', 'gl_FragColor=vec4(mix(o,fogc,(1.-exp(-max(d-25.,0.)*.0030))*.8),al);', '#endif',
    '#elif defined(CARD)', 'vec4 s=texture2D(a,uv);s.rgb/=max(s.a,.004);', 'float al=clamp((s.a-.42)/max(fwidth(s.a),.0001)+.5,0.,1.);if(al<.06)discard;',
    '#ifdef TREE', 'float l=.98-.20*T;', '#else', 'float l=mix(.72,1.06,max(dot(n.y<0.?-n:n,sun),0.));', '#endif',
    'vec3 o=leaf(s.rgb)*C.rgb*l;o=mix(vec3(dot(o,vec3(.3,.6,.1))),o,.92);', '#ifdef WX', 'o*=min(vec3(1.4),(wa*.75+ws*.3)+beam(w)*.6);gl_FragColor=vec4(mix(o,fogc,haze(d)),al);', '#else', 'gl_FragColor=vec4(mix(o,fogc,(1.-exp(-max(d-25.,0.)*.0030))*.8),al);', '#endif',
    '#elif defined(TAR)', '#ifdef SHADEMAP', 'ground();', '#endif',
    /* brushed concrete in slabs of 5 m, each a little different; stains, dust; white paint worn a little */
    'vec2 sl=floor(uv*.2);float hs=fract(sin(dot(sl,vec2(12.9,78.2)))*43758.5);vec3 s=vec3(.5),s2=s;', '#ifdef ASPH', 'if(T<5.5||T>6.5)', '#endif', '{s=texture2D(a,uv*.2).rgb;s2=texture2D(a,uv*vec2(.43,.37)+.3).rgb;}float m1=texture2D(b,uv*.041).r,m2=texture2D(b,uv.yx*.0117+.37).r,m4=texture2D(b,uv*.17+.6).r;float g1=mix(s.g,s2.g,.35);vec3 c=mix(s,s2,.35)*1.42;c=mix(vec3(dot(c,vec3(.333))),c,1.05);c*=c;c*=.35*(.70+.52*m1)*(.80+.40*m2)*(.88+.24*m4)*(.93+.14*hs);c=mix(c,vec3(.40,.27,.17)*(.5+g1),smoothstep(.55,.80,m2*.7+m4*.4)*.35);float sp=.25;',
    'if(T<4.5&&C.r<.4){c=mix(vec3(dot(c,vec3(.33))),c,.62)*.40*(.70+.75*m2);c=mix(c,vec3(.23,.155,.10)*(.4+g1),smoothstep(.50,.85,m2*.6+m4*.45)*.30);c*=1.-.35*smoothstep(.60,.72,m1*.6+m4*.4);}', '#ifndef ASPH', 'if(T>5.5&&T<6.5){float as=dot(texture2D(a,uv*1.3).rgb,vec3(.33));c=vec3(.062,.064,.068)*(.62+.9*as)*(.8+.45*m1)*(.86+.3*m4);c=mix(c,vec3(.030,.031,.034),smoothstep(.62,.74,m2*.6+m4*.45)*.5);c=mix(c,vec3(.20,.135,.09),smoothstep(.60,.86,m2*.6+m1*.45)*.18);sp=.35;}else', '#endif', 'if(T>4.5&&T<5.5){vec2 p=uv*9.5,ce=floor(p),f=p-ce;float k4=mod(ce.x-ce.y,4.);vec2 lo=k4<.5?f:k4<1.5?vec2(f.x+1.,f.y):k4<2.5?vec2(f.y+1.,f.x):f.yx,at=k4<.5?ce:k4<1.5?ce-vec2(1.,0.):k4<2.5?ce-vec2(0.,1.):ce;float dj=min(min(lo.x,2.-lo.x),min(lo.y,1.-lo.y)),px=max(fwidth(p.x),fwidth(p.y)),hb=fract(sin(dot(at,vec2(127.1,311.7)))*43758.5),jo=mix(smoothstep(.03,.03+max(.07,px),dj),.80,smoothstep(.35,1.1,px));c=C.rgb*C.rgb*.62*(.72+.5*g1)*(.80+.45*m1)*(.90+.22*m4)*(1.+(hb-.5)*.42*(1.-smoothstep(.4,1.4,px)))*mix(vec3(.40,.38,.36),vec3(1.),jo);c=mix(c,vec3(.34,.25,.17)*(.5+g1),smoothstep(.55,.8,m2*.7+m4*.4)*.30);sp=.2;}else if(T>6.5){float m3=texture2D(b,uv*.33).r;float k=smoothstep(.16,.36,m3+(g1-.45)*.8+.12);vec3 q=C.rgb*C.rgb*(.92+.12*m1)*(.95+.25*(g1-.5));c=mix(c*.8,q,k*.96);sp=.4;}',
    /* asphalt.webp: chippings; paler where many have driven, darker where it was sealed, a breath of red dust */
    '#ifdef ASPH', 'if(T>5.5&&T<6.5){float ag=mix(texture2D(g,uv*.625).g,texture2D(g,uv.yx*.271+.4).g,.42),m5=texture2D(b,uv*.0053+.7).r;c=vec3(.080,.079,.084)*(.68+.64*ag)*(.86+.18*m1+.10*m4);c*=1.+.42*(m2-.5)+.40*(m5-.5);c=mix(c,vec3(.050,.050,.053)*(.5+ag),smoothstep(.62,.70,m1*.55+m4*.45)*.16);c=mix(c,vec3(.17,.125,.092)*(.5+ag),smoothstep(.50,.75,m2*.6+m4*.4)*.08);sp=.3;}', '#endif',
    '#ifdef WX', 'if(T>5.5){c*=1.-.38*wf.w;sp=mix(sp,1.5+1.6*smoothstep(.45,.62,m2*.6+m1*.45),wf.w);}', '#endif', 'float L=max(dot(n,sun),0.)*shd();vec3 o=c*(amb(n)+' + SUNC + '*L);float f=fres(max(dot(n,v),0.),.02);o+=env(reflect(-v,n),4.)*f*sp*.55;vec3 h=normalize(v+sun);o+=vec3(1.,.95,.85)*pow(max(dot(n,h),0.),14.)*.05*L*g1;gl_FragColor=vec4(fin(o,d),1.);',
    '#elif defined(GREEN)', '#ifdef SHADEMAP', 'ground();', '#endif',
    'vec3 s=texture2D(a,uv*.42).rgb,s2=texture2D(a,vec2(uv.y,-uv.x)*.107).rgb;float m1=texture2D(b,uv*.031).r,m2=texture2D(b,uv.yx*.0071+.2).r;vec3 c=mix(s,s2,.42);c*=c;c*=.92*(.50+.62*m1+.38*m2);c=mix(vec3(dot(c,vec3(.33))),c,.74);float dry=smoothstep(.34,.66,m2*.6+m1*.45);c=mix(c,c.g*vec3(1.42,1.08,.56),.18+dry*.62);float bare=smoothstep(.52,.68,m1*.7+(1.-m2)*.36);', '#ifdef LUSH', 'c=mix(c,c.g*vec3(.74,1.16,.42),.55);bare*=.22;', '#endif', 'c=mix(c,vec3(.34,.215,.125)*(.6+s.g),bare*.65);',
    /* soil.webp: grass in quiet shades without a pattern; red earth only at the edges (C.a) and here and there in open ground, its rim broken by the blades */
    '#ifdef SOIL', '{float m3=texture2D(b,uv*.193+.4).r,v=(m1-.5)*1.5+(m2-.5)*1.7;vec3 z=mix(s,s2,.40);z*=z;z=mix(vec3(dot(z,vec3(.33))),z,.74);z*=.74+v*.80;z=mix(z,z.g*vec3(1.10,1.0,.40),clamp(.30+v*1.5,0.,.62));float e=1.-C.a;', '#ifdef LUSH', 'z=mix(z,z.g*vec3(.70,1.06,.30),.42);', '#else', 'e=max(e,smoothstep(.10,.30,(m1-.5)*.75+(m2-.5)*.95)*.50);', '#endif', 'vec3 q=texture2D(g,uv*.45).rgb,q2=texture2D(g,uv.yx*.117+.3).rgb;q=mix(q,q2,.35);q*=q*(.75+.6*m3);q=mix(vec3(dot(q,vec3(.33))),q,.60)*vec3(.80,.76,.74);float k=smoothstep(.34,.70,e+(m3-.5)*1.1+(.36-s.g)*.55)*step(.01,e);c=mix(z,q,k);}', '#endif',
    'float L=max(dot(n,sun),0.)*shd();vec3 o=c*(amb(n)+' + SUNC + '*L);gl_FragColor=vec4(fin(o,d),1.);',
    '#else',
    'if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.);vec3 h=normalize(v+sun),r=reflect(-v,n);vec3 c=C.rgb*C.rgb;float R=.6,mt=0.,al=1.;', '#if defined(SHADEMAP)&&defined(TOWN)', 'if(T>19.5&&T<20.5||T>23.5&&T<24.5||T>25.5&&T<26.5||T>7.5&&T<8.5&&n.y>.9)ground();', '#endif', 'float nl=max(dot(n,sun),0.),L=nl>0.?nl*shd():0.;if(inn>.5)L*=.55;',
    '#if defined(MESH)', 'float k=texture2D(b,uv*.23).r;', '#ifdef TOWN',
    'float GL_=0.;vec3 LI=vec3(0.);',
    /* the town (world3d.js): 20 painted kerb, 21 walls with windows, 22 roof tiles, 23 iron sheets, 24 paving bricks, 26 earth road; fine lines fade out with distance */
    'vec2 FW=vec2(0.)+fwidth(uv);float ff=max(FW.x,FW.y);if(T>19.5){float t1=floor(T+.5);if(t1<20.5){c=mix(vec3(.60,.60,.56),vec3(.028),smoothstep(.485,.515,fract(uv.x*.5)));c=mix(c,vec3(.25),clamp(FW.x*1.4-.4,0.,1.));c*=.6+.7*k;R=.8;}',
    'else if(t1<21.5){float st=C.a;float wd=step(.5,st);float bw=mix(3.5,st>.9?1.6:2.6,wd);vec2 g=vec2(uv.x/bw,uv.y/3.1),f=fract(g);float id=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5);vec2 lo=mix(vec2(.31,.33),vec2(st>.9?.05:.16,.25),wd),hi=mix(vec2(.69,.73),vec2(st>.9?.95:.84,.84),wd);float wn=step(lo.x,f.x)*step(f.x,hi.x)*step(lo.y,f.y)*step(f.y,hi.y),fr=1.-step(lo.x+.03,f.x)*step(f.x,hi.x-.03)*step(lo.y+.025,f.y)*step(f.y,hi.y-.025)*step(.02,abs(f.x-.5));float far=clamp(ff*1.3-.12,0.,1.),up=step(0.,uv.y);wn=mix(wn,(hi.x-lo.x)*(hi.y-lo.y),far)*up;vec3 wl_=c*(.72+.42*k)*mix(.72,1.,smoothstep(-.2,1.4,uv.y));wl_*=1.-.12*wd*step(.93,f.y)*(1.-far);if(st>.6&&st<.66){float bl=step(.30,f.y)*step(f.y,.94)*step(.06,f.x)*step(f.x,.94)*up,rail=step(f.y,.30)*step(.02,f.y)*step(.35,fract(uv.x*7.));wl_=mix(wl_,wl_*.30,bl*(1.-far*.5));wn*=bl;wl_*=1.-.35*rail*(1.-far);}vec3 gs=mix(vec3(.030,.043,.055)*(.6+id),vec3(.42),fr*(1.-far)*.8);c=mix(wl_,gs,wn);R=mix(.85,mix(.12,.4,far),wn*(1.-.7*fr));}',
    'else if(t1<22.5){vec2 g=uv*vec2(3.6,2.9),f=fract(g);float far=clamp(ff*3.4-.15,0.,1.),id=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5),m2=texture2D(b,uv*vec2(.085,.045)).r,m3=texture2D(b,uv*vec2(.31,.11)+.37).r;float pr=(.62+.38*sin(f.x*3.1416))*(.52+.48*smoothstep(.0,.22,1.-f.y))*(.80+.36*id);c=mix(vec3(dot(c,vec3(.33))),c,.76)*mix(pr,.74,far)*(.62+.66*m2)*(.74+.5*m3)*1.02;c=mix(c,vec3(.055,.046,.036),smoothstep(.50,.74,m2*.55+m3*.45)*.50);R=.9;}',
    'else if(t1<23.5){float b1=mix(abs(sin(uv.x*20.)),.64,clamp(ff*8.,0.,1.));vec2 sh=vec2(uv.x*1.18,uv.y*.38);float id=fract(sin(dot(floor(sh),vec2(12.9,78.2)))*43758.5),fa=clamp(ff*5.,0.,1.),lap=max(step(.982,fract(sh.x)),step(.985,fract(sh.y)))*(1.-fa),m2=texture2D(b,uv*vec2(.42,.05)).r,m3=texture2D(b,uv*vec2(.06,.05)+.31).r;c*=(.72+.3*b1)*(.74+.34*k)*(.86+.22*id)*(1.-.5*lap);c=mix(c,vec3(.17,.082,.045),clamp(smoothstep(.50,.74,m2*.6+m3*.45)*.62+.3*smoothstep(.10,.0,fract(sh.y))*step(.4,id),0.,1.)*.8);c=mix(vec3(dot(c,vec3(.33))),c,.85)*.86;R=.74;mt=.03;}',
    'else if(t1<24.5){vec2 g=uv*vec2(5.,10.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float id=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5),j=step(.05,f.x)*step(.09,f.y),far=clamp(ff*9.-.3,0.,1.);c*=mix((.72+.4*id)*mix(.5,1.,j),.88,far)*(.7+.55*k);R=.85;}',
    'else if(t1>25.5&&t1<26.5){vec2 z=w.xz;float m2=texture2D(b,z*.041).r,m3=texture2D(b,z*.53+.3).r,m4=texture2D(b,z.yx*5.7+m3).r,fa=clamp(ff*2.5,0.,1.);c=vec3(.215,.102,.054)*(.35+1.05*m2)*(.55+.80*mix(m3,.5,fa*.6));c*=.82+.36*mix(m4,.5,fa);c=mix(c,vec3(.27,.19,.135),smoothstep(.58,.76,m4)*.38*(1.-fa));c=mix(c,vec3(.13,.078,.05),smoothstep(.50,.70,m2*.55+m3*.45)*.5);R=.95;}',
    'else if(t1<25.5){vec2 g=uv*vec2(3.2,4.7)+(texture2D(b,uv*.19).rg-.5)*.5,ip=floor(g),f=g-ip,wi=vec2(0.);float d1=9.,d2=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 q=vec2(float(i),float(j)),h2=fract(sin(vec2(dot(ip+q,vec2(127.1,311.7)),dot(ip+q,vec2(269.5,183.3))))*43758.5),e=q+.5+(h2-.5)*.62-f;float dd=max(abs(e.x)*.92+abs(e.y)*.38,abs(e.y)*1.04+abs(e.x)*.2);if(dd<d1){d2=d1;d1=dd;wi=h2;}else d2=min(d2,dd);}float far=clamp(ff*3.2-.25,0.,1.),j=smoothstep(.015,.10,d2-d1),m2=texture2D(b,uv*1.7).r;vec3 st=c*mix(vec3(1.),wi.y<.4?vec3(1.12,.95,.76):vec3(.92,.95,1.),.7)*(.62+.55*wi.x)*(.74+.5*m2)*(.80+.30*smoothstep(.0,.35,d2-d1));c=mix(mix(vec3(.20,.175,.145)*(.7+.5*k),st,j),c*.84,far)*(.72+.52*k);R=.92;}',
    /* 32 a piece of facades.webp (houses.js): colour of the wall x picture; C.a = shade, and .5 more where somebody is at home. Without the picture (tint.x 0) windows by sums, as 21 */
    'else if(t1>31.5){float at=C.a*2.,li=step(1.,at);at=fract(at);if(tint.x>.5){vec3 q=texture2D(a,uv).rgb,j=texture2D(fm,uv).rgb;q*=q;float hg=1.-fract(uv.y*tint.y),wx=dot(w.xz,vec2(-n.z,n.x)),lo=1.-at-.03;',
    /* old paint: clouds and long runs over more than one bay; at the foot red earth thrown up by the rain and shade, below eaves shade (both told by C.a: the lower and the upper edge of a storey) */
    'float gr=smoothstep(.45,.95,lo/(.37*max(1.-hg,.05)))*step(hg,.7),ev=smoothstep(.45,.95,lo/(.30*max(hg,.05)))*step(.3,hg),m2=texture2D(b,vec2(wx*.047,w.y*.055)).r,m3=texture2D(b,vec2(wx*.62,w.y*.045)+.3).r,m4=texture2D(b,vec2(wx*.33,w.y*.21)).r;',
    'c=q*mix(vec3(1.),c*1.32,j.r)*mix(.93+.14*k,1.,j.g);{float h=fract((C.r*7.+C.g*13.+C.b*5.)*3.7+floor(uv.x*8.)*.37+floor(uv.y*8.)*.23);c*=mix(vec3(1.),h<.24?vec3(.11,.19,.33):h<.42?vec3(.13,.25,.17):h<.62?vec3(.38,.14,.10):h<.80?vec3(.33,.18,.10):h<.93?vec3(.60):vec3(1.05,.96,.78),j.b);}',
    'float ow=(1.-j.g)*(1.-j.b*.6);c*=mix(1.,(.82+.34*m2)*(1.-.09*smoothstep(.50,.76,m3)*(.35+.65*hg)),ow);float ed=.05+.20*m4;c=mix(c,vec3(.30,.175,.105)*(.6+.6*m2),gr*ow*(smoothstep(ed+.07,ed-.03,hg)*.38+.09*smoothstep(.45,.05,hg)));c*=(1.-.42*gr*smoothstep(.085,.0,hg))*(1.-.12*gr*smoothstep(.5,.0,hg))*(1.-.46*ev*smoothstep(.60,1.,hg));',
    'GL_=j.g*(1.-.6*ev*smoothstep(.55,.95,hg));R=mix(.88,.4,j.g);', '#ifdef WX',
    /* lamplight in the rooms: the same few tones, chosen by the wall and the storey, so a window keeps its light. Shops with an open front (cells 9, 10, 12) show their goods */
    'vec2 g=vec2(fract(uv.x*8.),floor(uv.x*8.)+8.*floor(uv.y*tint.y));if(li>.5&&!(tint.y>7.&&g.y>41.5&&g.y<48.5)){float y0=w.y-hg*3.1,x0=wx-g.x*3.41,z=.5+.5*sin(y0*2.3+x0*.62+C.r*41.+g.y*2.4);vec3 o=mix(mix(vec3(1.,.60,.26),vec3(1.,.76,.45),smoothstep(.12,.45,z)),vec3(.90,.94,1.),smoothstep(.74,.90,z));float in_=tint.y>7.&&(g.y>8.5&&g.y<10.5||g.y>11.5&&g.y<12.5)?(1.-max(j.r,max(j.g,j.b)))*step(hg,.86)*step(.03,hg)*(.25+3.*dot(q,vec3(.4)))+0.:0.;LI=o*(j.g*(.10+.16*fract(z*7.3)+q*3.4)*(.55+.6*hg)+in_*(.08+2.6*q));}', '#endif', '}else{vec2 f=fract(uv*8.);f.y=1.-f.y;float wn=step(.24,f.x)*step(f.x,.76)*step(.31,f.y)*step(f.y,.76)*step(uv.y,.875);c=mix(c*(.72+.42*k),vec3(.03,.043,.055),wn)*at;R=mix(.85,.12,wn);}}',
    /* 27 burnt bricks of 22 x 7 cm, 28 plaster of walls and plinths */
    'else if(t1>27.5){float m2=texture2D(b,uv*.052).r,m3=texture2D(b,uv*vec2(.8,.05)+.3).r;c*=(.70+.36*m2)*(.84+.30*k)*(1.-.16*smoothstep(.52,.76,m3));R=.92;}',
    'else if(t1>26.5){vec2 g=uv*vec2(4.4,13.);float rw=floor(g.y);g.x+=.5*mod(rw,2.)+.05*sin(rw*7.3);vec2 f=fract(g);float id=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5),j=smoothstep(.02,.07,f.x)*smoothstep(.05,.17,f.y),far=clamp(ff*8.-.35,0.,1.),m2=texture2D(b,uv*.11).r,m3=texture2D(b,uv*1.1).r;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.08,.98,.90),.16+.22*step(.72,id));vec3 bk=c*(.77+.38*id)*(.82+.34*m3);c=mix(mix(vec3(.30,.26,.215)*(.75+.4*k),bk,j),c*.80,far)*(.70+.40*m2)*(.84+.32*k);R=.92;}',
    'else{float m2=texture2D(b,uv*.041).r,m3=texture2D(b,uv*.61).r;c*=(.55+.45*k+.45*m2)*(.75+.5*m3);R=.95;}',
    /* walls that stand on the ground: uv.y = metres above it, C.a = height of the wall / 4: earth and shade at the foot, runs below the coping */
    'if(C.a<.995&&t1>24.5&&t1<28.5){float m4=texture2D(b,vec2(uv.x*.33,uv.y*.3)).r,m5=texture2D(b,vec2(uv.x*.95,uv.y*.09)+.2).r,ed=.08+.55*m4,dt=C.a*4.-uv.y;c=mix(c,vec3(.31,.18,.105)*(.65+.5*m4),smoothstep(ed+.16,ed-.10,uv.y)*.50);c*=1.-.36*smoothstep(.18,.0,uv.y);c*=1.-smoothstep(.45,.72,m5)*.42*smoothstep(1.3,.0,dt)-.18*smoothstep(.14,.0,dt);}}else', '#endif',
    'if(T<.5){c*=.86+.28*k;R=.75;}else if(T<1.5)R=.18;else if(T<2.5){R=.05;al=.8;}else if(T<3.5){R=.35;mt=.65;}else if(T<7.5){c*=.72+.5*texture2D(b,uv*.5+.13).r;R=.6;}else if(T<8.5){c*=(.62+.74*k)*(.9+.2*texture2D(b,uv*1.9).r);R=.9;}else if(T<9.5){c*=.9+.2*k;R=.38;}',
    '#else', 'R=max(T/127.,.05);mt=C.a;', '#ifndef PAINT', '#ifdef MAP', '{vec3 k=texture2D(a,uv).rgb;c*=k*k;}', '#endif', '#endif', '#endif',
    '#ifdef TINTC', 'c*=tint.rgb;', '#endif',
    '#ifdef PAINT', 'float ao=C.g*C.g;float du=clamp(1.-C.r/max(C.g,.04),0.,1.)*tint.a;c=mix(tint.rgb,vec3(.27,.185,.115),du);', '#ifdef AO', 'float dt=texture2D(a,uv).g;ao*=dt*dt;', '#endif', '#ifdef MAP', '{vec3 k=texture2D(a,uv).rgb;c*=k*k;}', '#endif',
    'vec3 o=c*(amb(n)*ao+' + SUNC + '*L*mix(1.,ao,.6));float f=fres(nv,.045);o+=env(r,0.)*f*ao*(.4+.6*smoothstep(-.2,.2,r.y))*(inn>.5?.3:1.);o+=c*env(r,3.)*.16*ao;float sp=max(dot(n,h),0.);o+=' + SUNC + '*(pow(sp,900.)*9.+pow(sp,60.)*.10)*step(.001,L)*min(1.,L*3.);gl_FragColor=vec4(fin(o,d),1.);',
    '#elif defined(GLASS)', 'al=C.a;float f=fres(nv,.05);if(inn>.5){gl_FragColor=vec4(tone(env(r,1.)),f*.10);}else{vec3 o=c*(amb(n)+.5*' + SUNC + '*L)*al;vec3 q=env(r,0.)*f+' + SUNC + '*pow(max(dot(n,h),0.),900.)*8.*step(.001,L);float A=clamp(al+f*.9,0.,1.);gl_FragColor=vec4(fin((o+q)/max(A,.05),d),A);}',
    '#elif defined(CHROME)', 'float f=fres(nv,.75);vec3 o=mix(c,vec3(1.),f*.3)*(env(r,R*5.)+.03)+' + SUNC + '*pow(max(dot(n,h),0.),300.)*2.*step(.001,L);gl_FragColor=vec4(fin(o,d),1.);',
    '#else', 'mt=clamp(mt,0.,1.);vec3 f0=mix(vec3(.04),c,mt);', '#ifdef TOWN', 'f0*=1.-.85*smoothstep(.7,.86,R);', '#endif', 'float f=fres(nv,0.)*(1.-R)*(1.-R);vec3 o=c*(1.-mt)*(amb(n)+' + SUNC + '*L);float x=2./max(R*R*R*R,.0008)-1.;o+=' + SUNC + '*f0*min((x+2.)*.125,30.)*pow(max(dot(n,h),0.),x)*L;o+=env(r,R*6.)*(f0*(1.-R*.6)+f)*(inn>.5?.35:1.);', '#if defined(MESH) && !defined(TOWN)', 'if(T>9.5||T>1.5&&T<2.5)o+=env(r,0.)*fres(nv,.05);', '#endif',
    '#ifdef TOWN', 'if(GL_>.01){vec3 g=r;g.y=abs(g.y)*.8+.04;g+=(fract(sin(floor(w.y*.65)*7.+floor(dot(w.xz,vec2(.31,.29)))*3.7)*91.7)-.5)*.13;vec3 rf=env(g,1.);rf=mix(vec3(dot(rf,vec3(.33))),rf,.62);o+=rf*GL_*(.095+.5*fres(nv,0.));}', '#ifdef WX', 'o+=LI*2.3*smoothstep(.74,.56,wa.g);', '#endif', '#endif',
    '#ifdef LIGHTS', 'float q=floor(T+.5)', '#ifdef MESH', '-10.', '#endif', ';if(q>-.5){float k=q<.5?lp[0]:q<1.5?lp[1]:q<2.5?lp[2]:q<3.5?lp[3]:q<4.5?lp[4]:q<5.5?lp[5]:0.;vec3 g=q<.5?vec3(1.,.96,.82):q<1.5?vec3(1.,.05,.03):q<3.5?vec3(1.,.36,.02):vec3(1.);o+=env(r,0.)*fres(nv,.05);o=o+g*k*(2.6+3.*pow(nv,6.));}', '#endif',
    '#ifdef GLOW', 'gl_FragColor=vec4(max(fin(o,d),shine(texture2D(a,uv).rgb)*(1.-haze(d)*.6)),al);', '#else', 'gl_FragColor=vec4(fin(o,d),al);', '#endif', '#endif',
    '#endif', '#endif', '}'].join('\n').replace('void main(){', '#ifdef LIGHTS\nuniform float lp[6];\n#endif\nvoid main(){').replace(/;\n;/g, ';\n');

  var LEVEL = { high: { d: 2, px: 2.8e6, sr: 2048, soft: 1, mir: 1, mk: 1, an: 8 }, balanced: { d: 1.5, px: 1.3e6, sr: 1024, soft: 0, mir: 1, mk: 0.75, an: 4 }, low: { d: 1, px: 6e5, sr: 0, soft: 0, mir: 0.5, mk: 0.5, an: 2 }, least: { d: 0.75, px: 3e5, sr: 0, soft: 0, mir: 0.25, mk: 0.5, an: 1 } };
  function keep_(q) { try { localStorage.setItem('amg-pace', q + ' ' + Date.now()); } catch (e) { /* not kept */ } }
  var AUTO = (function () { try { var q = (localStorage.getItem('amg-pace') || '').split(' '); return Date.now() - q[1] < 2592e5 && /^(balanced|low|least)$/.test(q[0]) ? q[0] : null; } catch (e) { return null; } })();                                                     /* what this device can do, once found out */
  var OTHER = [0.20, 0.235, 0.27];                                      /* paint of the other car on the roundabout; ours keep the colour of their model */
  var FACADES = { facades: 4, 'facades-mask': 4 };                      /* 4 edge, sharpened at a slant: the walls of houses.js */
  var GROUND = { soil: 1, asphalt: 1 }, PLANTS = { flora2: 3, soil: 1, asphalt: 1 }, TEX = { concrete: 1, macro: 1, grass: 1, sky: 2, hills: 2, trees: 3, env: 0 };   /* 0 edge, 1 repeats, 2 repeats sideways only, 3 with transparent parts */
  /* the driving world has its plants from flora2.webp (flora.js); trees.webp is for the other scenes, or when flora2.webp cannot be had */
  function florist() { return !!window.Flora && !Flora.off; }
  function pics_(c) { var l = Object.keys(TEX).concat(Object.keys(GROUND)); if (c.world && florist()) { l = l.filter(function (k) { return k !== 'trees'; }); l.push('flora2'); Flora.fetch(BASE + 'world/flora2.bin', settled); } return l; }
  FACADES.yards = FACADES['yards-mask'] = FACADES.shops = FACADES['shops-mask'] = 4;                          /* newer houses, fences and gates: houses.js, yards.js */
  /* turns of the steering wheel: 1.5 each way in a car, 2 in the big ones; the handlebar turns as far as the front wheel */
  function wheelAngle(s) { var v = V().VEH[s.type] || V().VEH.car; return v.moto ? s.steer * v.max * PI / 180 : s.steer * 2 * PI * (v.wb > 3.8 ? 1.3 : 1.1); }

  function create(cv) {
    var gl = null, S = { ok: false, cam: 'chase', zoom: 1, near: 1, yaw: 0, pitch: 0, lookT: 0, low: false, pad: { b: 0, t: 0 } }, B = {}, course, veh, K, pl, cams = { t: 1 }, last = {}, lost = false, spin = 0, X = {}, PR = {}, TX = {}, GM = {}, PN = {}, RT = [], SM = null, SM_ = null, SHOW = true, ABOVE = null, SPOTS = null, mode = 'auto', lvl, cur = null, pass = 0, dc = 0, LP = new Float32Array(6), OFF5 = new Float32Array(6), NL = new Float32Array(6), VIEW = {}, idxOn = -1;
    try { var at = { antialias: true, stencil: true, alpha: false, powerPreference: 'default' }; gl = window.Ground3D.off ? null : cv.getContext('webgl', at) || cv.getContext('experimental-webgl', at); } catch (e) { gl = null; }
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    /* a program for a list of #defines, made when first needed */
    function prog(defs) {
      var p = PR[defs]; if (p) return p; p = PR[defs] = { u: {}, pass: -1 }; var d = defs.split(' ').map(function (k) { return '#define ' + k + '\n'; }).join('');
      p.p = gl.createProgram(); gl.attachShader(p.p, sh(gl.VERTEX_SHADER, d + VS)); gl.attachShader(p.p, sh(gl.FRAGMENT_SHADER, (X.der ? '#extension GL_OES_standard_derivatives : enable\n' : '#define fwidth(x) .3\n') + d + FS)); ['p', 'n', 't', 'c'].forEach(function (k, i) { gl.bindAttribLocation(p.p, i, k); }); gl.linkProgram(p.p); if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error('link ' + defs + ' ' + gl.getProgramInfoLog(p.p));
      ['M', 'VP', 'eye', 'sun', 'pl', 'SM', 'SR', 'sm', 'a', 'b', 'e', 'tint', 'fogc', 'inn', 'lp', 'wa', 'ws', 'wf', 'wp', 'wd', 'wl', 'rg0', 'rg1', 'rg2', 'lo'].forEach(function (k) { p.u[k] = gl.getUniformLocation(p.p, k); });
      gl.useProgram(p.p); cur = p; gl.uniform1i(p.u.a, 0); gl.uniform1i(p.u.b, 1); gl.uniform1i(p.u.e, 2); gl.uniform1i(p.u.sm, 3); gl.uniform1i(gl.getUniformLocation(p.p, 'fm'), 4); gl.uniform3fv(p.u.sun, SUN); return more(p);
    }
    function more(p) { p.fl = gl.getUniformLocation(p.p, 'fl'); if (p.u.lo) gl.uniform1i(gl.getUniformLocation(p.p, 'lm'), 5); var g = gl.getUniformLocation(p.p, 'g'); if (g) gl.uniform1i(g, 4); return p; }
    var AX = 0, AZ = 0, RM = new Float32Array(16);
    function anchor(e) { if (!TOWN) { AX = AZ = 0; return; } if (Math.abs(e[0] - AX) > 700) AX = Math.round(e[0] / 1000) * 1000; if (Math.abs(e[2] - AZ) > 700) AZ = Math.round(e[2] / 1000) * 1000; }
    function here_(M) { RM.set(M); if (VIEW.VP !== ID) { RM[12] = M[12] - AX; RM[14] = M[14] - AZ; } return RM; }
    function seen_(m) { RM.set(m); if (m !== ID) for (var i = 0; i < 4; i++) RM[12 + i] = m[i] * AX + m[8 + i] * AZ + m[12 + i]; return RM; }
    /* the lamps in the ceiling of a bus light the cockpit too (s.cabinlight, 0 to 1) */
    function roomlit(c) { var k = (S.cabinlit || 0) * 0.55; return k ? [Math.max(c[0], k), Math.max(c[1], k * 0.96), Math.max(c[2], k * 0.88)] : c; }
    /* choose a program; what is the same for the whole view is handed over once */
    function use(defs) { var W_ = S.wx; if (!/^(DEPTH|TINT|FLAT TINT|BLOB|SPOT|MARK|CROWNSHADE|CROWNSHADE PALE|PLAIN|RAIN)$/.test(defs)) { if (W_) defs += ' WX'; if (TOWN && ABOVE && ABOVE.t && !VIEW.inn && (ABOVE.dark ? !/SKY|MIRR/.test(defs) : W_ && W_.sun[0] < 0.3 ? false : /^(TAR|GREEN|MESH TOWN|FLORA)/.test(defs))) defs += ABOVE.dark ? ' GLOWMAP' : ' SHADEMAP'; } var p = prog(defs); if (cur !== p) { gl.useProgram(p.p); cur = p; } if (p.pass !== pass) { p.pass = pass; var u = p.u; gl.uniformMatrix4fv(u.VP, false, seen_(VIEW.VP)); if (u.eye) gl.uniform3f(u.eye, VIEW.eye[0] - AX, VIEW.eye[1], VIEW.eye[2] - AZ); if (u.fogc) { if (W_) gl.uniform3fv(u.fogc, W_.fogc); else gl.uniform3f(u.fogc, 0.782, 0.846, 0.905); } if (u.wa) gl.uniform3fv(u.wa, VIEW.inn ? roomlit(W_.cab) : W_.amb); if (u.ws) gl.uniform3fv(u.ws, VIEW.inn ? W_.cabsun : W_.sun); if (u.wf) gl.uniform4fv(u.wf, W_.haze); if (u.wp) { gl.uniform4f(u.wp, W_.wp[0] - AX, W_.wp[1], W_.wp[2] - AZ, W_.wp[3]); gl.uniform4fv(u.wd, W_.wd); } if (u.wl) gl.uniform1f(u.wl, W_.street || 0); if (u.inn) gl.uniform1f(u.inn, VIEW.inn || 0); if (u.SM && SM) { gl.uniformMatrix4fv(u.SM, false, seen_(SM.M)); gl.uniform1f(u.SR, SM.n); } if (u.lp) gl.uniform1fv(u.lp, VIEW.lp || OFF5); if (u.lo) gl.uniform4f(u.lo, ABOVE.x - 128 - AX, ABOVE.z - 128 - AZ, 1 / 256, ABOVE.y); } return p.u; }
    function init() { X.gen = (X.gen || 0) + 1;
      TOWN = null; ABOVE = null; PR = {}; TX = {}; GM = {}; RT = []; SM = null; B = {}; X.board = null; X.signs = null; cur = null; idxOn = -1; X.der = gl.getExtension('OES_standard_derivatives'); X.dt = gl.getExtension('WEBGL_depth_texture'); X.an = gl.getExtension('EXT_texture_filter_anisotropic'); X.u32 = gl.getExtension('OES_element_index_uint'); X.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      var ri = gl.getExtension('WEBGL_debug_renderer_info'), nm = ri ? String(gl.getParameter(ri.UNMASKED_RENDERER_WEBGL)) : ''; X.soft = /swiftshader|llvmpipe|software|basic render/i.test(nm);
      prog('MESH LIGHTS'); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); for (var i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
      X.white = gl.createTexture(); bind(1, X.white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); X.env0 = gl.createTexture(); bind(2, X.env0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([188, 214, 236, 255]));
      up('dome', dome(0, 90, 10)); up('band', dome(-4, 14, 1)); level();
    }
    function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
    function level() { var q = mode === 'auto' ? AUTO || (S.low ? 'low' : X.soft ? 'least' : (navigator.maxTouchPoints > 0 && (navigator.hardwareConcurrency || 4) < 8 || (navigator.deviceMemory || 8) < 4) ? 'balanced' : 'high') : S.low ? 'low' : mode; if (q !== S.level) { S.level = q; lvl = LEVEL[q]; if (window.Fleet) Fleet.few = Fleet.weak(q); if (SM) { gl.deleteTexture(SM.t); gl.deleteFramebuffer(SM.f); if (SM.c) gl.deleteRenderbuffer(SM.c); SM = null; } RT.forEach(function (r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); gl.deleteRenderbuffer(r.z); } }); RT = []; } }
    S.quality = function (q) { if (LEVEL[q] || q === 'auto') { mode = q; if (gl && !lost) level(); } return mode === 'auto' ? 'auto (' + S.level + ')' : mode; };
    if (gl) { try { init(); S.ok = true; } catch (e) { if (window.console) console.warn('ground3d', e); gl = null; } }
    var g2 = gl ? null : cv.getContext('2d');
    if (gl) { cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', function () { try { S.level = null; init(); lost = false; S.vt = null; Object.keys(PN).forEach(function (k) { PN[k].t = null; }); if (course) { var g = S.gp, r = S.rev; var T = S.T, ac = active; S.load(course, veh.id); if (T) S.stage(ac, T, S.own); if (S.rw) S.route(S.rw); S.T = null; S.guide(g, r); S.T = T; } } catch (e) { } }); }

    /* ---- pictures ---- */
    function pot(im, cap) { var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, W = 1, H = 1; while (W < w && W * 2 <= cap) W *= 2; while (H < h && H * 2 <= cap) H *= 2; if (W === w && H === h) return im; var c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H); return c; }
    function tex(url, how) {
      var t = TX[url]; if (t) return t.t; var p = pic(url); if (p.st !== 1) return null; if (S.budget <= 0 && !S.now) return null; S.budget -= 1; t = TX[url] = { t: gl.createTexture() }; bind(0, t.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, how === 3 ? 1 : 0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      var alpha = how === 3 || /hills/.test(url), cap = Math.min(X.max, lvl.d < 1.5 && !S.now ? 2048 : 4096), f = alpha ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, pot(p.im, cap)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, how === 1 || how === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, how === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (X.an && (how || /lm-/.test(url)) && lvl.an > 1) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(lvl.an, gl.getParameter(X.an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t.t;
    }
    function world(k) { return tex('world/' + k + '.webp', TEX[k] || PLANTS[k] || FACADES[k]); }
    /* the name plates of the streets: one sheet with the names that stand near (World3D.plates keeps the places on it) */
    function plateTex() {
      var W = TOWN.W, p = W.pl; if (!W.pt || W.pg !== X.gen) { W.pt = gl.createTexture(); W.pg = X.gen; bind(0, W.pt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 2048, p.rows > 21 ? 2048 : 1024, 0, gl.RGB, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); p.todo = Object.keys(p.at).map(Number); } if (!p.todo.length) return W.pt;
      var c = W.pc || (W.pc = document.createElement('canvas')), g; c.width = 256; c.height = 48; g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; bind(0, W.pt);
      p.todo.forEach(function (n) { var i = p.at[n]; if (i == null) return; g.fillStyle = '#1a1c20'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#f3f4f2'; g.fillRect(4, 4, 248, 40); g.fillStyle = '#17191d'; g.font = '800 33px Inter, Arial, sans-serif'; g.fillText(World.plate(W.names[n]), 128, 26, 232); gl.texSubImage2D(gl.TEXTURE_2D, 0, i % 8 * 256, (i >> 3) * 48, gl.RGB, gl.UNSIGNED_BYTE, c); }); p.todo = []; gl.generateMipmap(gl.TEXTURE_2D); return W.pt;
    }
    function boardTex() {
      if (X.board) return X.board; var c = document.createElement('canvas'), g; c.width = 1024; c.height = 512; g = c.getContext('2d'); var q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#1f55ae'); q.addColorStop(1, '#17428f'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#eef2f7'; g.lineWidth = 9; g.beginPath(); if (g.roundRect) g.roundRect(26, 26, 972, 460, 26); else g.rect(26, 26, 972, 460); g.stroke(); g.fillStyle = '#f5f7fa'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 190px Inter, "Arial Narrow", Arial, sans-serif'; g.fillText('BUSANZA', 512, 205, 880); g.font = '700 82px Inter, Arial, sans-serif'; g.fillText('Ikibuga cy\u2019imyitozo', 512, 375, 860);
      for (var i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '20,30,45' : '225,220,205') + ',' + (0.02 + (i * 37 % 10) / 220) + ')'; var x = i * 397 % 1024, y = i * 211 % 512; g.fillRect(x, y, 2 + i % 3, 14 + i * 13 % 90); }
      X.board = gl.createTexture(); bind(0, X.board); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return X.board;
    }
    function dome(lo, hi, rows) { var n = 48, v = vbuf(n * rows * 6), q = 0; for (var i = 0; i < rows; i++) for (var j = 0; j < n; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (e) { var u = (j + e[0]) / n, r = (i + e[1]) / rows, el = (lo + (hi - lo) * (rows > 1 ? r * r : r)), a = u * 2 * PI, t = rows > 1 ? 1 - Math.pow(el / 90, 0.6) : 1 - r; if (rows > 1 && i === 0 && !e[1]) el = -8; el *= PI / 180; v.put(q++, Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a), 0, 1, 0, 0, u, Math.min(0.998, Math.max(0.002, t)), 1, 1, 1, 1); }); return v; }

    /* ---- buffers ---- */
    function up(name, mesh) { if (B[name]) gl.deleteBuffer(B[name].b); B[name] = null; if (!mesh || mesh.t && !mesh.t.length) return; var d = mesh.data ? mesh.data() : mesh, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d.b, gl.STATIC_DRAW); B[name] = { b: b, n: d.n, n1: d.n1 == null ? d.n : d.n1, n2: d.n2 == null ? d.n : d.n2 }; }
    function attr(b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24); }
    function dr(name, M, part) { var b = B[name], n; if (!b) return; n = part ? b['n' + part] : b.n; if (!n) return; attr(b.b); gl.uniformMatrix4fv(cur.u.M, false, here_(M || ID)); gl.drawArrays(gl.TRIANGLES, 0, n); dc++; }
    /* a model on the graphics card; null while it is on its way */
    function got(name, dir) {
      var g = GM[name]; if (g) return g; var m = model(name, dir); if (here(m) !== 1) return null; if (S.budget <= 0 && !S.now) return null;
      for (var i = 0; i < m.batches.length; i++) if (m.batches[i].map && !tex(m.batches[i].map, 0) && pic(m.batches[i].map).st === 1) return null; S.budget -= 2;
      g = GM[name] = { m: m, l: m.batches.map(function (b) { var q = gl.createBuffer(), x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, b.v.b, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.I, gl.STATIC_DRAW); return { b: b, v: q, x: x, ty: b.I.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; }) }; return g;
    }
    function put(q, M) { attr(q.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.x); gl.uniformMatrix4fv(cur.u.M, false, here_(M)); gl.drawElements(gl.TRIANGLES, q.b.n, q.ty, 0); dc++; }
    /* put every moving part where the state of the vehicle has it */
    var tmp = new Float64Array(16), t2 = new Float64Array(16), Zz = [0, 0, 1];
    var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* ---- the officer: shoulders, elbows and the neck move. A gesture is a few positions in turn, each giving where the upper arm and the forearm
       point (forward, up, right), how far the hand is rolled, and the head (left/right, nod). It ends in the resting pose with the board. */
    var REST = [[-0.033, -0.275, 0.072], [0.073, -0.245, 0], 0, [-0.008, -0.265, -0.072], [0.225, -0.045, 0.097], 0, 0], DOWNL = [-0.02, -0.27, -0.05], DOWNF = [0.07, -0.24, -0.02];
    var ACTS = {
      wait: [[0, REST]], observe: [[0.5, [REST[0], REST[1], 0, REST[3], REST[4], 0, 0.42]], [2.2, [REST[0], REST[1], 0, REST[3], REST[4], 0, 0.42]], [0.6, REST]],
      welcome: [[0.6, [[0.12, -0.24, 0.12], [0.22, 0.02, 0.12], 1.3, REST[3], REST[4], 0, 0.12]], [1.7, [[0.12, -0.24, 0.12], [0.22, 0.03, 0.16], 1.3, REST[3], REST[4], 0, 0.02]], [0.7, REST]],
      start: [[0.6, [[0.08, 0.08, 0.25], [0.02, 0.25, 0.03], 0, REST[3], REST[4], 0, 0]], [0.5, [[0.08, 0.08, 0.25], [0.02, 0.25, 0.03], 0, REST[3], REST[4], 0, 0]], [0.45, [[0.24, -0.02, 0.12], [0.25, 0.02, -0.02], 0, REST[3], REST[4], 0, 0.06]], [1.1, [[0.24, -0.02, 0.12], [0.25, 0.02, -0.02], 0, REST[3], REST[4], 0, 0]], [0.7, REST]],
      left: [[0.6, [[0.03, 0, 0.27], [0.02, 0.01, 0.25], 0, REST[3], REST[4], 0, 0]], [1.8, [[0.03, 0, 0.27], [0.02, 0.02, 0.25], 0, REST[3], REST[4], 0, 0]], [0.7, REST]],
      right: [[0.6, [[0.25, -0.05, 0.06], [0.08, 0.02, -0.24], 0, DOWNL, DOWNF, 0, 0]], [1.8, [[0.25, -0.04, 0.05], [0.07, 0.03, -0.24], 0, DOWNL, DOWNF, 0, 0]], [0.7, REST]],
      proceed: [[0.5, [[0.1, -0.05, 0.25], [0.12, 0.2, 0.06], 0, REST[3], REST[4], 0, 0]], [0.35, [[0.12, -0.05, 0.24], [0.02, 0.2, -0.13], 0, REST[3], REST[4], 0, 0]], [0.35, [[0.1, -0.05, 0.25], [0.15, 0.19, 0.08], 0, REST[3], REST[4], 0, 0]], [0.35, [[0.12, -0.05, 0.24], [0.02, 0.2, -0.13], 0, REST[3], REST[4], 0, 0]], [0.35, [[0.1, -0.05, 0.25], [0.15, 0.19, 0.08], 0, REST[3], REST[4], 0, 0]], [0.6, REST]],
      stop: [[0.3, [[0.2, 0.09, 0.15], [0.06, 0.24, 0.0], 1.57, REST[3], REST[4], 0, 0]], [2.4, [[0.2, 0.09, 0.15], [0.06, 0.24, 0.0], 1.57, REST[3], REST[4], 0, 0]], [0.7, REST]],
      pass: [[0.5, [[0.08, 0.04, 0.26], [0.04, 0.17, -0.19], 0.5, DOWNL, DOWNF, 0, 0]], [1.7, [[0.08, 0.04, 0.26], [0.04, 0.17, -0.19], 0.5, DOWNL, DOWNF, 0, 0]], [0.6, REST], [0.3, [REST[0], REST[1], 0, REST[3], REST[4], 0, 0.25]], [0.35, REST]],
      fail: [[0.6, [[0.1, -0.25, 0.08], [0.2, -0.08, 0.1], 1.3, REST[3], REST[4], 0, 0.2]], [1.6, [[0.1, -0.25, 0.08], [0.2, -0.08, 0.1], 1.3, REST[3], REST[4], 0, 0.3]], [0.8, REST]]
    };
    /* the signals of a traffic officer (Presidential Decree 85/01, Art. 5), held until the next one; right arm, left arm */
    ACTS.lower = [[0, [REST[0], REST[1], 0, DOWNL, DOWNF, 0, 0]]];
    [['stop_all', [0.03, 0.27, 0.07], [0.02, 0.25, 0.0], 1.57, DOWNL, DOWNF, 0], ['arms_side', [0.0, 0.015, 0.27], [0.0, 0.01, 0.25], 0, [0.0, 0.015, -0.27], [0.0, 0.01, -0.25], 0], ['arm_left', [-0.02, -0.27, 0.05], [0.07, -0.24, 0.02], 0, [0.0, 0.015, -0.27], [0.0, 0.01, -0.25], 0], ['arm_right', [0.0, 0.015, 0.27], [0.0, 0.01, 0.25], 0, DOWNL, DOWNF, 0]].forEach(function (q) { ACTS[q[0]] = [[0.55, q.slice(1).concat(0)], [1e9, q.slice(1).concat(0)]]; }); ACTS.side_arms = ACTS.arms_side;
    ACTS.lamp = [[0.4, [[0.18, -0.16, 0.14], [0.24, -0.02, 0.1], 0, DOWNL, DOWNF, 0, 0]]]; for (var lq = 0; lq < 200; lq++) ACTS.lamp.push([0.75, [[0.18, -0.16, 0.14], [0.2, -0.02, lq % 2 ? 0.2 : -0.16], 0, DOWNL, DOWNF, 0, 0]]);
    var man = { k: 'wait', t: 0, a: null, h: null, head: 0, spot: -1 };
    S.act = function (k, at_once) { if (!ACTS[k]) return; man.k = k; man.t = at_once ? 0.6 : 0; man.a = man.now || REST; }; S.acting = function () { return man.k; };
    function lerpPose(a, b, k) { return a.map(function (x, i) { return typeof x === 'number' ? mix(x, b[i], k) : unit(add(mul(unit(x), 1 - k), mul(unit(b[i]), k))); }); }
    /* the turn that brings one direction onto another, then a roll about it */
    function onto(o, a, b, roll, p) { a = unit(a); b = unit(b); var ax = cross(a, b), l = len(ax), d = dot(a, b); turn(o, l < 1e-5 ? [0, 0, 1] : mul(ax, 1 / l), Math.atan2(l, d), O3); if (roll) { turn(MR, b, roll, O3); mm(MR, o, MQ); o.set(MQ); } o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; return o; }
    var MR = new Float64Array(16), MQ = new Float64Array(16), MP = new Float64Array(16);
    function limb(P, a, f, roll, ra, rf, u, w) {
      var A = P[u], F = P[w]; if (!A || !F) return; onto(MP, ra, a, 0, A.piv); mm(A.up.M, MP, A.M);
      var B = A.up.M, q = xf(A.M, F.piv), R = onto(new Float64Array(16), rf, f, roll, O3); mm(B, R, F.M); F.M[12] = q[0]; F.M[13] = q[1]; F.M[14] = q[2];
    }
    function poseMan(m, s, dt) {
      var P = m.parts, q = (pl.spots && pl.spots[S.spotAt || 0]) || pl.off, dx = s.x - q[0], dz = s.y - q[1], to = dx * dx + dz * dz < 2500 ? Math.atan2(dz, dx) : q[2], n = function (a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
      if (pl.fix != null) { to = man.h = pl.fix; man.spot = q; man.turn = false; } if (man.h == null || man.spot !== q) { man.h = n(to - q[2]) > 1.6 || n(to - q[2]) < -1.6 ? q[2] : to; man.spot = q; } var d = n(to - man.h); if (Math.abs(d) > 0.75 || man.turn) { man.turn = Math.abs(d) > 0.1; man.h += Math.max(-1.6 * dt, Math.min(1.6 * dt, d)); }
      man.t += dt; var l = ACTS[man.k], t = man.t, a = man.a || REST, i = 0; while (i < l.length && t > l[i][0]) { t -= l[i][0]; a = l[i][1]; i++; } if (i >= l.length) { man.now = REST; if (man.k !== 'wait') { man.k = 'wait'; man.a = null; } } else { var k = l[i][0] ? t / l[i][0] : 1; k = k * k * (3 - 2 * k); man.now = lerpPose(a, l[i][1], k); }
      var g = man.now, br = CALM ? 0 : Math.sin((man.clock = (man.clock || 0) + dt) * 1.5), ca = Math.cos(man.h), sa = Math.sin(man.h), M = basis([q[0], q[3] || 0, q[1]], [ca, 0, sa], [0, 1, 0], [-sa, 0, ca]);
      P[''].M.set(M); if (!P.man_body) return; mm(M, turn(MP, Zz, br * 0.004, P.man_body.piv), P.man_body.M);
      var hd = Math.max(-1.0, Math.min(1.0, n(to - man.h))); man.head += (hd - man.head) * Math.min(1, dt * 4); var N = P.man_head; mm(P.man_body.M, mm(turn(new Float64Array(16), [0, 1, 0], -man.head, N.piv), turn(MP, Zz, -g[6], O3)), N.M);
      limb(P, g[0], g[1], g[2], REST[0], REST[1], 'man_upperR', 'man_foreR'); limb(P, g[3], g[4], g[5], REST[3], REST[4], 'man_upperL', 'man_foreL');
    }
    function pose3d(m, M, s, npc) {
      for (var k in m.parts) {
        var p = m.parts[k], base = p.up ? p.up.M : M, ang = 0, ax = p.ex.axis || Zz, q = p.piv, w = k.slice(0, 5); if (!k) { p.M.set(M); continue; }
        p.on = p.up.on && !(k === 'gate_manual' || k === 'lever_manual' || k === 'knob_face' ? veh.auto : k === 'gate_auto' || k === 'selector' || k === 'gate_face' ? !veh.auto : k === 'livery' || k === 'roofsign' ? npc != null : k === 'belt' ? npc == null && !s.belt : k === 'belt_off' ? npc == null && !!s.belt : w === 'hand_' && (S.nohands || G_.hand) || w === 'wiper' && npc == null);
        if (w === 'wheel') {
          turn(t2, Zz, -(npc != null ? npc : spin * K.wr / Math.max(0.1, q[1])), O3);
          if (k.charCodeAt(6) === 102 && npc == null) { var st = m.parts.steer; if (st) { turn(tmp, axis(st), -wheelAngle(s), st.piv); mm(base, tmp, t3); mm(t3, set3(tmp, q[0] - st.piv[0], q[1] - st.piv[1], q[2] - st.piv[2]), t4); mm(t4, t2, p.M); } else { ry2(tmp, -s.steer * veh.max * PI / 180, q); mm(tmp, t2, t3); mm(base, t3, p.M); } } else { set3(tmp, q[0], q[1], q[2]); mm(tmp, t2, t3); mm(base, t3, p.M); }
          continue;
        }
        var cz = npc == null && S.cab && window.Cabin ? Cabin.pose(S.cab, k, s) : null; if (cz && typeof cz === 'object') { set3(tmp, q[0] + cz[0], q[1] + cz[1], q[2] + cz[2]); mm(base, tmp, p.M); continue; }
        if (cz != null) { ang = ease(k, cz, w === 'wiper' ? 1 : 0.35); if (k === 'stalk_right') ax = axis(m.parts.steering) || ax; }
        else if (k === 'steering' || k === 'steer' || p.ex.axis && !p.up.name && (w === 'moto_' || w === 'mirro')) { ax = axis(p); ang = npc != null ? 0 : -wheelAngle(s); }
        else if (w === 'hand_' && p.up.name === 'steering') { ax = axis(p.up); ang = wheelAngle(s); ang -= Math.max(-0.1, Math.min(0.1, ang)); }   /* the hands go along a little, then the rim slides through them */
        else if (w === 'pedal') { ang = ease(k, k === 'pedal_gas' ? s.gas : k === 'pedal_brake' ? s.brake : s.clutch, 0.35) * 0.24 * (Math.abs(p.lo[1]) > Math.abs(p.hi[1]) ? 1 : -1); ax = Zz; }
        else if (k === 'lever_brake') ang = ease(k, s.front, 0.35) * -0.16; else if (k === 'lever_clutch') ang = ease(k, s.clutch, 0.35) * -0.22;
        else if (k === 'lever' || k === 'selector' || k === 'lever_manual' && p.up.name !== 'lever') { mm(base, lever(s, q, k === 'selector'), p.M); continue; }
        else if (k === 'handbrake') ang = ease(k, s.hand ? 1 : 0, 0.2) * 0.38;
        else if (k === 'stalk_left') ang = ease(k, s.right ? 1 : s.left ? -1 : 0, 0.3) * -0.14;
        else if (k === 'hazard') { set3(tmp, q[0] + (s.haz ? 0.003 : 0), q[1], q[2]); mm(base, tmp, p.M); continue; }
        else if (k.slice(0, 7) === 'needle_') ang = needle(k, p, s); else if (w === 'site_') continue;
        turn(tmp, ax, ang, q); if (k === 'steering' && npc == null && S.cab && S.cab.m.column) { tmp[13] += 0.032 * S.cab.m.column; tmp[12] += 0.012 * S.cab.m.column; } mm(base, tmp, p.M);
      }
    }
    /* the axis always points to the driver, so that a minus sign turns clockwise */
    function axis(p) { if (!p.ax) { p.ax = unit(p.ex.axis || [-0.91, 0.41, 0]); if (p.ax[0] > 0) p.ax = mul(p.ax, -1); } return p.ax; }
    function ease(k, to, f) { to = to || 0; return last[k] = last[k] == null || S.now ? to : last[k] + (to - last[k]) * f; }
    var O3 = [0, 0, 0], t3 = new Float64Array(16), t4 = new Float64Array(16), LM = new Float64Array(16);
    function set3(o, x, y, z) { o.set(ID); o[12] = x; o[13] = y; o[14] = z; return o; }
    function ry2(o, a, p) { var c = Math.cos(a), s = Math.sin(a); o.set(ID); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; return o; }
    function needle(k, p, s) { var e = p.ex, f = k === 'needle_speed' ? Math.abs(s.v) * 3.6 / (e.max || 220) : k === 'needle_rpm' ? V().rpm(s) / (e.max || 8000) : k === 'needle_fuel' ? s.tank != null ? s.tank : 0.7 : 0.5, a = e.a0 != null ? e.a0 + (e.a1 - e.a0) * f : f * 4.2; last[k] = (last[k] == null ? a : last[k]) + (a - (last[k] || 0)) * 0.25; return -last[k]; }
    /* the lever leans to the place of the gear: rows across, forwards and backwards; the automatic one slides along its slot */
    function lever(s, piv, auto) {
      var g = s.gear, fw = 0, si = 0; if (auto) fw = ({ P: 1.5, R: 0.5, N: -0.5, D: -1.5 }[g] || 0) * 0.085; else if (g) { var top = veh.k ? veh.k.length - 1 : 5, n = g === 'R' ? (top % 2 ? top + 1 : top + 2) : g, row = Math.ceil(n / 2), rows = Math.ceil((top + 1) / 2); fw = (n % 2 ? 1 : -1) * 0.15; si = (row - (rows + 1) / 2) * 0.13; }
      turn(tmp, Zz, -ease('lf', fw, 0.25), piv); turn(t2, XX, ease('ls', si, 0.25), O3); return mm(tmp, t2, LM);
    }
    var XX = [1, 0, 0];

    /* draw a model. o.coat paint, o.skip(batch) leave out, o.flat 'depth'/'tint' one plain way for all */
    /* the driver's hands: bones, see hands3d.js. Until they are here the still hands of the inside model are shown */
    var G_ = { hand: null, l: {} };
    function grip(inn, s, dt) {
      var g = !K.moto && S.nohands !== true && window.Hands3D && inn.m.parts.steering ? got('hand') : null, k = inn.m.name, h; G_.hand = null; if (!g || !g.m.rig) return;
      if (!(h = G_.l[k])) { var st = inn.m.parts.steering, nx = axis(st), big = veh.wb > 3.8 ? 1.32 : 1; g.m.rig.v = g.m.batches[0].v.b; h = G_.l[k] = Hands3D.make(g.m.rig, { r: 0.169 * big, t: 0.0155 * big - 0.0152, n: nx, v: unit([-nx[1] * (nx[0] < 0 ? -1 : 1), Math.abs(nx[0]), 0]), u: [0, 0, 1] }); h.sides.forEach(function (q) { q.b = gl.createBuffer(); }); }
      h.step(wheelAngle(s), dt, CALM); G_.hand = h; h.g = g; h.steer = inn.m.parts.steering;
    }
    function gloves(M) {
      var h = G_.hand; if (!h) return; var q = h.g.l[0], t = TX[q.b.map] && TX[q.b.map].t; if (!t) return; bind(0, t); var u = use('BAKED MAP SOFT'); gl.uniform4f(u.tint, 1, 1, 1, 1); set3(tmp, h.steer.piv[0], h.steer.piv[1], h.steer.piv[2]); mm(h.steer.up.M, tmp, GM_);
      h.sides.forEach(function (e) { gl.bindBuffer(gl.ARRAY_BUFFER, e.b); if (e.dirty) { gl.bufferData(gl.ARRAY_BUFFER, e.data, gl.DYNAMIC_DRAW); e.dirty = false; } mm(GM_, e.M, t2); put({ v: e.b, x: q.x, b: q.b, ty: q.ty }, t2); });
    }
    var GM_ = new Float64Array(16);
    /* number plates: the layout of Rwanda, series that are not issued. Each sign is taken from one of ten rows of the sheet, so every vehicle has a number of its own. id 0 is the learner */
    var CUT = Fleet.CUT, numberOf = Fleet.number;
    function plateOf(n) { return typeof n.id === 'number' ? 3 + n.id % 197 : 3 + (+n.c || 0); }
    S.numberOf = numberOf; S.plateOf = plateOf;
    function plates(g, id, sw) {
      var l = g.m.tags, t = l && tex('models/plates-own.webp', 4); if (!t) return; bind(0, t); use('LIT MAP' + sw); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2);
      l.forEach(function (q, j) {
        var nm = 'np_' + g.m.name + j + '_' + id; if (!q.part.on) return; if (!B[nm]) {
          var z = q.rear ? [q.lo[2], q.hi[2]] : [q.hi[2], q.lo[2]], N = numberOf(id), v = vbuf(36), at = 0, nx = q.rear ? -1 : 1, sl = (q.top - q.low) / (q.hi[1] - q.lo[1]), n = Math.sqrt(1 + sl * sl), box = q.two ? [860, 160] : [q.rear ? 430 : 2, 424];
          /* a piece from a to b across and c to d down, all from 0 to 1, out of that row */
          var piece = function (a, b, c, d, row) { [[a, c], [b, d], [b, c], [a, c], [a, d], [b, d]].forEach(function (e) { v.put(at++, q.top + (q.low - q.top) * e[1], q.hi[1] + (q.lo[1] - q.hi[1]) * e[1], z[0] + (z[1] - z[0]) * e[0], nx / n, -nx * sl / n, 0, 0.42, (box[0] + box[1] * e[0]) / 1024, (row * 101 + 2 + 98 * e[1]) / 1024, 1, 1, 1, 0); }); };
          if (q.two) { [[0, 0.5, 0, 0], [0.5, 1, 0, N[1]], [0, 0.275, 0.5, N[2]], [0.275, 0.445, 0.5, N[3]], [0.445, 0.645, 0.5, N[4]], [0.645, 1, 0.5, N[5]]].forEach(function (e) { piece(e[0], e[1], e[2], e[2] + 0.5, e[3]); }); } else N.forEach(function (r, i) { piece(CUT[i], CUT[i + 1], 0, 1, r); });
          up(nm, v);
        } dr(nm, q.part.M);
      }); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    function dm(g, o) {
      var sw = SM_ ? ' SHADOW' + (lvl.soft ? ' SOFT' : '') : '', cull = null, l = g.l; for (var i = 0; i < l.length; i++) {
        var q = l[i], b = q.b, kd = b.kind; if (!b.part.on || o.glass !== undefined && (kd === 'glass') !== o.glass || o.skip && o.skip(b)) continue;
        if (o.flat) { if (kd === 'glass' && o.solid) continue; put(q, b.part.M); continue; }
        var t = b.map ? TX[b.map] && TX[b.map].t : null, u; if (t) bind(0, t); var mp = t ? /-ao\./.test(b.map) ? ' AO' : ' MAP' : '';
        if (kd === 'baked') { u = use('BAKED' + mp + (o.shine && t ? ' GLOW' : '') + (o.city ? ' CITY' : '')); gl.uniform4f(u.tint, 1, 1, 1, 1); }
        else if (kd === 'face' || kd === 'screen' || kd === 'needle') { var pn = panel(b.own); if (kd !== 'needle' && !pn) { u = use('TINT'); gl.uniform4f(u.tint, 0.012, 0.014, 0.018, 1); } else { if (pn) bind(0, pn); u = use('BAKED' + (pn ? ' MAP' : mp)); var fk = S.wx ? S.wx.face : 1; gl.uniform4f(u.tint, fk, fk, fk, 1); } }
        else if (kd === 'mirror') { var r = o.inside && RT[b.own === 'mirror_left' ? 0 : b.own === 'mirror_right' ? 1 : b.own === 'mirror_mid' ? 2 : 9]; if (r && r.ok) { bind(0, r.t); u = use('MIRR'); gl.uniform4f(u.tint, b.uleft ? 1 : 0, b.vdown ? 1 : 0, S.cab && b.own !== 'mirror_mid' ? (S.cab.mist || 0) * 0.94 : 0, 0); } else use('CHROME' + sw); }
        else if (kd === 'paint') { u = use('PAINT' + mp + sw); var c = b.main && o.coat || b.base; gl.uniform4f(u.tint, c[0], c[1], c[2], o.dust == null ? 1 : o.dust); if (VIEW.inn && S.wx) { gl.uniform3fv(u.wa, S.wx.amb); gl.uniform3fv(u.ws, S.wx.sun); } }
        else if (kd === 'cloth') { u = use('LIT TINTC' + sw); var cv_ = o.vest || VEST_; gl.uniform4f(u.tint, cv_[0], cv_[1], cv_[2], 1); }
        else if (kd === 'lamp') use('LAMPS LIGHTS' + sw);
        else use((kd === 'glass' ? 'GLASS' : kd === 'chrome' ? 'CHROME' : 'LIT') + mp + (o.shine && t && kd === 'lit' ? ' GLOW' : '') + (kd === 'glass' && VIEW.inn ? '' : sw));
        if (cull !== b.two) { cull = b.two; if (b.two || VIEW.flip == null) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.frontFace(VIEW.flip ? gl.CW : gl.CCW); } }
        /* the live faces lie a hair above their housing: drawn a little nearer, or the two flicker through each other */
        var lay = kd === 'needle' ? 2 : kd === 'face' || kd === 'screen' ? 1 : 0; if (lay) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-lay, -8 * lay); }
        put(q, b.part.M); if (lay) gl.disable(gl.POLYGON_OFFSET_FILL);
      } gl.disable(gl.CULL_FACE);
    }

    /* ---- live pictures of the instruments, from the app ---- */
    S.panel = function (name, canvas) { var p = PN[name] || (PN[name] = { t: null, c: null }); p.c = canvas; p.told = 1; if (name === 'cluster') S.panel('moto_face', canvas); };
    function panel(name) {
      var p = PN[name]; if (!p || !p.c) return null; if (!p.t) { p.t = gl.createTexture(); p.first = 1; } if (p.first || p.told || p.c.dirty) { p.told = 0;
        bind(0, p.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p.c); var w = p.c.width, h = p.c.height, two = !(w & w - 1) && !(h & h - 1); if (two) gl.generateMipmap(gl.TEXTURE_2D);
        if (p.first) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (X.an && two) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); } p.first = 0; p.c.dirty = false; } return p.t;
    }

    /* ---- the course and the vehicle ---- */
    S.load = function (c, type) {
      course = c; veh = V().VEH[type]; cams = { t: 1 }; last = {}; spin = 0; if (!gl) return;
      var same = S.vt === type && B.body; pl = place(c, veh); ['tar', 'green', 'props', 'cards', 'marks', 'shade', 'crowns', 'board', 'trees', 'man'].forEach(function (k) { up(k, pl[k]); });
      var bl = new Mesh(); pl.blobs.forEach(function (q) { for (var i = 0; i < 16; i++) { var a = i / 16 * 2 * PI, b = (i + 1) / 16 * 2 * PI, y = 0.036, e = [0, 0, 0, 0]; bl.tri([q[0], y, q[1]], [q[0] + q[2] * 1.3 * Math.cos(a), y, q[1] + q[3] * 1.3 * Math.sin(a)], [q[0] + q[2] * 1.3 * Math.cos(b), y, q[1] + q[3] * 1.3 * Math.sin(b)], e, 0); } }); var bd = bl.data(); for (var i = 0; i < bd.n; i += 3) new Uint8Array(bd.b)[i * 28 + 27] = 255; up('blobs', bd);
      if (!same) { K = MAKE[type](veh); up('body', K.body); up('glass', K.glass); up('ext', K.ext); up('wheel', K.wheel); up('rider', K.rider); up('steer', K.steer); var k = cabin(K, veh); up('dash', k && k.dash); up('sw', k && k.wheel); S.vt = type; }
      if ((c.id === 'round' || c.yard && !veh.moto) && !B.npc) { var n = carMesh(V().VEH.car, '#8a939e'); up('npc', n.body); up('npcg', n.glass); up('npce', n.ext); up('npcw', n.wheel); }
      if ((c.cones || c.yard) && !B.cone) { var cm = new Mesh(); cone(cm, 0, 0); up('cone', cm); }
      if (c.free && window.Props3D && !B.ev_triangle) Props3D.meshes(up, cone);
      if (c.set) c.set.meshes(up, B);
      if (c.streets || c.set) { ['car', 'moto', 'coaster', 'truck', 'bus'].forEach(function (k) { if (B['n_' + k] || kinds_().indexOf(k) < 0) return; var q = MAKE[k](V().VEH[k]); up('n_' + k, q.body); up('g_' + k, q.glass); up('e_' + k, q.ext); up('w_' + k, q.wheel); up('r_' + k, q.rider); up('s_' + k, q.steer); FAR[k] = q; });
        if (!B.pd0) { for (i = 0; i < 4; i++) { var ps = person(i); up('pd' + i, ps[0]); up('pl' + i, ps[1]); } var dc_ = new Mesh(), sb = new Mesh(); for (i = 0; i < 18; i++) { var a1 = i / 9 * PI, a2 = (i + 1) / 9 * PI; dc_.tri([0, 0, 0], [0, 0.125 * Math.sin(a1), 0.125 * Math.cos(a1)], [0, 0.125 * Math.sin(a2), 0.125 * Math.cos(a2)], WHITE, 0); sb.tri([0, 0, 0], [Math.cos(a1), 0, Math.sin(a1)], [Math.cos(a2), 0, Math.sin(a2)], [0, 0, 0, 0], 0); } up('disc', dc_); var bd2 = sb.data(); for (i = 0; i < bd2.n; i += 3) new Uint8Array(bd2.b)[i * 28 + 27] = 255; up('soft', bd2); } }
      town(c.world || null); S.T = null; S.spotAt = 0; man.h = null; man.k = 'wait'; man.now = null; zones(c); S.guide(null);
      if (c.world) own(veh); need().forEach(function (q) { model(q[0], q[1]); }); pics_(c).forEach(function (k) { pic('world/' + k + '.webp'); });
    };
    /* the driving world: tiles come and go around the vehicle (world.js, world3d.js). near: everything, wide: only the houses and the land */
    var TOWN = null, REACH = { high: [620, 1500, 2], balanced: [460, 1000, 1], low: [300, 560, 1], least: [240, 380, 1] };
    function town(W) {
      if (TOWN && TOWN.W !== W) { Object.keys(TOWN.t).forEach(function (n) { drop(TOWN.t[n]); }); Object.keys(TOWN.s).forEach(clear_); TOWN = null; LMS = {}; }
      if (W && (!TOWN || TOWN.gen !== X.gen)) { TOWN = { W: W, t: {}, s: {}, gen: X.gen, city: 0 }; World3D.plates(W, S.level === 'high' ? 42 : 21); W.pt = null; }
    }
    function drop(t) { World3D.LAYERS.forEach(function (k) { up('w' + t.n + k, null); }); World3D.free(TOWN.W, t.names); }
    function clear_(n) { up('land' + n, null); up('rim' + n, null); }
    /* the land all around in sheets of 3.2 km (land.bin). One a picture is made, the one under the eye at once */
    var SEE = 3300;
    function lands(eye, now) {
      var W = TOWN.W, Z = W.land.S, q, best = null, bd = SEE; for (q in TOWN.s) { var t = TOWN.s[q].s; if (Math.max(t.x - eye[0], eye[0] - t.x - Z, t.y - eye[2], eye[2] - t.y - Z) > SEE + 700) { clear_(q); delete TOWN.s[q]; } }
      for (var x = -1; x < 2; x++) for (var z = -1; z < 2; z++) { var s = W.land.of(eye[0] + x * Z, eye[2] + z * Z); if (!s || TOWN.s[s.n]) continue; var a = Math.max(s.x - eye[0], eye[0] - s.x - Z, 0), b = Math.max(s.y - eye[2], eye[2] - s.y - Z, 0), d = Math.sqrt(a * a + b * b); if (now && d < SEE) { sheet(s); continue; } if (d < bd) { bd = d; best = s; } }
      if (best) sheet(best); return !!best;
      function sheet(s) { TOWN.s[s.n] = { s: s }; up('land' + s.n, World3D.land(W, s)); up('rim' + s.n, World3D.rim(W, s, S.level === 'low' || S.level === 'least' || X.max < 4096)); }
    }
    function dl_(k) { for (var q in TOWN.s) dr(k + q); }
    function grow(eye, now) {
      if (!TOWN) return; var W = TOWN.W, r = REACH[S.level] || REACH.low, all = [], n, q, t, d, made = lands(eye, now); for (n in TOWN.t) if (!W.tiles[n]) { drop(TOWN.t[n]); delete TOWN.t[n]; }
      for (n in W.tiles) { t = W.tiles[n]; d = Math.max(0, Math.sqrt((t.x - eye[0]) * (t.x - eye[0]) + (t.y - eye[2]) * (t.y - eye[2])) - 140); q = TOWN.t[n]; if (q) { q.d = d; if (d > r[1] + 260) { drop(q); delete TOWN.t[n]; } } else if (d < r[1] && (t.ok || (t.ok = W.whole(t)))) all.push([d, +n, t.x, t.y]); }
      all.sort(function (a, b) { return a[0] - b[0]; }); var m = now ? all.length : made && all.length && all[0][0] > 250 ? 0 : r[2]; all.slice(0, m).forEach(function (q) { if (now && q[0] > (now === 2 ? 1e9 : 130)) return; if (!now && window.Yards && !(W.yards && W.yards[q[1]])) { Yards.plan(W, q[1]); return; } var o = World3D.tile(W, q[1], S.level), t = TOWN.t[q[1]] = { n: q[1], d: q[0], x: q[2], z: q[3], y: W.H(q[2], q[3]), names: o.names }; if (window.Light) { t.shops = S.wx && S.wx.dark ? Light.shops([[o.bld, 0], [o.yard, 100]]) : null; ['props', 'bld', 'yard'].forEach(function (k) { Light.sort(o[k]); }); } World3D.LAYERS.forEach(function (k) { up('w' + t.n + k, o[k]); }); if (t.shops && t.shops.length) TOWN.lit = (TOWN.lit || 0) + 1; }); S.towns = Object.keys(TOWN.t).length; S.wait = all.length;
    }
    /* which tiles stand before this eye */
    function insight() {
      var m = VIEW.VP, l = [], e = VIEW.eye; Object.keys(TOWN.t).forEach(function (n) {
        var t = TOWN.t[n], o = [0, 0, 0, 0, 0], i; for (i = 0; i < 8; i++) { var a = t.x + (i & 1 ? 114 : -114), b = t.y + (i & 2 ? 75 : -35), c = t.z + (i & 4 ? 114 : -114), w = m[3] * a + m[7] * b + m[11] * c + m[15], x = m[0] * a + m[4] * b + m[8] * c + m[12], y = m[1] * a + m[5] * b + m[9] * c + m[13]; if (x > w) o[0]++; if (x < -w) o[1]++; if (y > w) o[2]++; if (y < -w) o[3]++; if (w < 0) o[4]++; }
        if (o.indexOf(8) >= 0) return; t.b = Math.max(Math.abs(t.x - e[0]), Math.abs(t.z - e[2])) - 106; l.push(t); }); return l.sort(function (a, b) { return a.d - b.d; });
    }
    function dt_(layer, l, max) { for (var i = 0; i < l.length; i++) if (l[i].d < max) dr('w' + l[i].n + layer); }
    /* houses and small things: far away only the triangles that can still be seen (light.js put the large ones first). In a mirror sooner */
    function ds_(layer, l, max, mir) { for (var i = 0; i < l.length; i++) { var d = l[i].b; if (l[i].d < max) dr('w' + l[i].n + layer, null, d > (mir ? 130 : 290) ? 1 : d > (mir ? 25 : 95) ? 2 : 0); } }
    /* the second sheet of walls (yards.webp: newer houses, fences, gates), then the first one is put back. Not on simple devices */
    function yards_(tl, fr, u, fa, fb, mir) { if (!lvl.sr) return; var a = world('yards'), b = world('yards-mask'); gl.uniform4f(u.tint, a && b ? 1 : 0, 4, 0, 0); if (a && b) { bind(4, b); bind(0, a); } ds_('yard', tl, fr, mir); if (!mir) { a = world('shops'); b = world('shops-mask'); if (a && b) { gl.uniform4f(u.tint, 1, 1, 0, 0); bind(4, b); bind(0, a); dt_('goods', tl, fr < 330 ? 30 : 130); } } gl.uniform4f(u.tint, fa && fb ? 1 : 0, 8, 0, 0); if (fa && fb) { bind(4, fb); bind(0, fa); } else bind(0, X.white); }
    /* boards with words, mesh fences, bars: one sheet drawn as text by yards.js */
    function wordTex() { if (X.words && X.wordsOf === X.gen) return X.words; X.words = gl.createTexture(); X.wordsOf = X.gen; bind(0, X.words); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Yards.sheet()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return X.words; }
    function words_(tl, max) { if (!lvl.sr || !window.Yards || !tl.some(function (t) { return t.d < max && B['w' + t.n + 'signs']; })) return; bind(0, wordTex()); gl.enable(gl.BLEND); use('CARD'); dt_('signs', tl, max); gl.disable(gl.BLEND); }
    /* the landmarks (landmarks.js): fetched when near, a simpler form far away; until a model is here its simple house stands in the layer lm of the tile */
    var LMS = {}, LMO = { glass: false, shine: false }, CITY = { glass: false, shine: false, city: true };
    function marks_(eye) { if (!TOWN || !window.Landmarks) return; Landmarks.LIST.forEach(function (L) { var q = LMS[L.id] || (LMS[L.id] = { L: L }), d = q.d = Math.max(0, Math.sqrt((L.x - eye[0]) * (L.x - eye[0]) + (L.z - eye[2]) * (L.z - eye[2])) - L.r * 0.6); q.g = GM['lm-' + L.id] || (d < (L.see || Landmarks.FAR) ? got('lm-' + L.id, 'world/') : null); }); }
    /* how: 0 depth only, 1 the picture, 2 a mirror, 3 what can be seen through */
    function marked(how, max) {
      if (!TOWN || !window.Landmarks) return; var m = VIEW.VP, kx = Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]), ky = Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]); Object.keys(LMS).forEach(function (id) {
        var q = LMS[id], g = q.g, L = q.L, P; if (!g || q.d > Math.max(max, how === 1 && S.level !== 'least' ? L.see || 0 : 0) || !(P = g.m.parts).lm_near) return; LMO.shine = !!(S.wx && S.wx.dark);
        if (how) { var y = L.y + Math.min(12, L.r * 0.6), w = m[3] * L.x + m[7] * y + m[11] * L.z + m[15]; if (w < -L.r || Math.abs(m[0] * L.x + m[4] * y + m[8] * L.z + m[12]) > w + L.r * (kx + 1) || Math.abs(m[1] * L.x + m[5] * y + m[9] * L.z + m[13]) > w + L.r * (ky + 1)) return; }
        var near = q.d < (how === 2 ? 60 : L.near || 150); if (how === 3 && !near) return; P.lm_near.on = near; if (P.lm_far) P.lm_far.on = !near; [P.lm_both, P.lm_near, P.lm_far].forEach(function (p) { if (p) set3(p.M, L.x, L.y, L.z); }); dm(g, how === 0 ? FLATD : how === 3 ? GLS : LMO);
      });
    }
    /* the hill of the city centre in the west: beyond the far ground and the reach of the picture, so it is drawn smaller and nearer in the same proportion: it covers the same piece of the picture */
    function city_(eye) {
      var L = window.Landmarks && Landmarks.CITY; if (!L || S.level === 'least') return; var dx = L.x - eye[0], dz = L.z - eye[2], d = Math.sqrt(dx * dx + dz * dz), m = VIEW.VP; if (d < L.r + 1200 || d > 9000 || m[3] * L.x + m[7] * 200 + m[11] * L.z + m[15] < -L.r) return;
      var g = S.now || TOWN.city++ > 90 ? got('lm-city', 'world/') : GM['lm-city'], p = g && g.m && g.m.parts.lm_both, k = 2700 / (d + L.r); if (!p) return; set3(p.M, eye[0] + dx * k, eye[1] * (1 - k), eye[2] + dz * k); p.M[0] = p.M[5] = p.M[10] = k; CITY.shine = !!(S.wx && S.wx.dark); dm(g, CITY);
    }
    /* the speed cameras (cameras.js), their signs and the radar in the hand of an officer: assets/world/cameras.glb, one picture sheet, one draw call for each thing.
       how: 0 depth only, 1 the picture, 2 a mirror. Fetched when the first one is near; without the file nothing is drawn */
    var EYE_ = new Float64Array(16), EYF = new Float64Array(16);
    function eyes_(how, o) {
      if (!TOWN || !window.Cameras || !TOWN.W.cams) return; var m = VIEW.VP, e = o.eye || VIEW.eye, max = how === 0 ? 40 : how === 2 ? 110 : S.level === 'least' ? 200 : 330;
      TOWN.W.cams.forEach(function (q) {
        [[q.x, q.y, q.h, q.kind === 'hand' ? '' : q.kind, how === 2 ? 14 : 42], [q.sx, q.sy, q.sh, 'sign' + q.lim, 1e9]].forEach(function (z) {
          var dx = z[0] - e[0], dz = z[1] - e[2], d = Math.sqrt(dx * dx + dz * dz), y, g, p; if (!z[3] || d > max) return; if (!(g = got('cameras', 'world/'))) return; y = pl.H(z[0], z[1]) + 0.1;
          if (how) { var w = m[3] * z[0] + m[7] * (y + 1.5) + m[11] * z[1] + m[15]; if (w < -3 || Math.abs(m[0] * z[0] + m[4] * (y + 1.5) + m[8] * z[1] + m[12]) > w * 1.05 + 4) return; }
          p = g.m.parts[z[3] + (d > z[4] ? '_far' : '_near')]; if (!p) return; var c = -Math.cos(z[2]), s = -Math.sin(z[2]); p.M.set(basis([z[0], y, z[1]], [c, 0, s], [0, 1, 0], [-s, 0, c])); one_(g, p, how);
        });
      });
      (o.crowd || []).forEach(function (q) { var g, B, p; if (!q.n.radar || !q.g || q.d > (how ? 120 : 40) || !(g = got('cameras', 'world/'))) return; B = q.g.m.parts[q.d > (how === 2 ? 14 : 34) ? 'far_body' : 'body']; p = g.m.parts[q.d > 34 ? 'hand_far' : 'hand_near']; if (!B || !p) return; mm(B.M, set3(EYE_, RADAR.at[0] - B.piv[0], RADAR.at[1] - B.piv[1], RADAR.at[2] - B.piv[2]), p.M); one_(g, p, how); });
    }
    /* the cameras at red lights and one-way roads (enforce.js): watch.glb. how: as in eyes_ */
    function watch_(how, o) {
      var l = TOWN && window.EnforceView ? EnforceView.cams() : [], m = VIEW.VP, e = o.eye || VIEW.eye; l.forEach(function (q) {
        var dx = q.x - e[0], dz = q.y - e[2], d = Math.sqrt(dx * dx + dz * dz), g, p, y, w; if (d > (how === 0 ? 40 : how === 2 ? 90 : S.level === 'least' ? 150 : 260) || !(g = got('watch', 'world/'))) return; y = pl.H(q.x, q.y) + 0.1; if (how) { w = m[3] * q.x + m[7] * (y + 2) + m[11] * q.y + m[15]; if (w < -3 || Math.abs(m[0] * q.x + m[4] * (y + 2) + m[8] * q.y + m[12]) > w * 1.05 + 5) return; }
        p = g.m.parts[d > (how === 2 ? 14 : 42) ? 'watch_far' : 'watch_near']; if (!p) return; var c = Math.cos(q.h), s = Math.sin(q.h); p.M.set(basis([q.x, y, q.y], [c, 0, s], [0, 1, 0], [-s, 0, c])); one_(g, p, how);
      });
    }
    /* the traffic lights in course.lamps: the posts from assets/world/signals.glb, one draw call for each; then everything that is lit in one more (signals3d.js). how: as in eyes_.
       Without course.lamps nothing is fetched or drawn */
    var LAMPV = null;
    function sigs_(how, o) {
      var l = course.lamps; if (!TOWN || !l || !l.length || !window.Signals3D) return; var m = VIEW.VP, e = o.eye || VIEW.eye, max = how === 0 ? 30 : how === 2 ? 110 : S.level === 'least' ? 180 : Signals3D.FAR;
      l.forEach(function (q) {
        var dx = q.x - e[0], dz = q.y - e[2], d = Math.sqrt(dx * dx + dz * dz), g, p, y; if (d > max || !(g = got('signals', 'world/'))) return; y = pl.H(q.x, q.y) + 0.1;
        if (how) { var w = m[3] * q.x + m[7] * (y + 3) + m[11] * q.y + m[15]; if (w < -6 || Math.abs(m[0] * q.x + m[4] * (y + 3) + m[8] * q.y + m[12]) > w * 1.05 + 9) return; }
        p = g.m.parts['sig_' + q.k + (d > (how === 2 ? 14 : S.level === 'least' ? 26 : 42) ? '_far' : '_near')]; if (!p) return; var c = -Math.cos(q.h), s = -Math.sin(q.h), k = q.side < 0 ? -1 : 1; p.M.set(basis([q.x, y, q.y], [c, 0, s], [0, 1, 0], [-s * k, 0, c * k])); one_(g, p, how);
      });
    }
    function lit_(eye, mir) {
      var l = course.lamps, g = GM.signals; if (!TOWN || !l || !l.length || !window.Signals3D || !g) return; var P = g.m.parts, m = VIEW.VP, far = mir ? 140 : Signals3D.FAR, see = [], at = { post: P.sig_post_near.ex.at, arm: P.sig_arm_near.ex.at, ped: P.sig_ped_near.ex.at };
      l.forEach(function (q) { var dx = q.x - eye[0], dz = q.y - eye[2], d = Math.sqrt(dx * dx + dz * dz), y; if (d > far) return; y = pl.H(q.x, q.y) + 0.1; if (m[3] * q.x + m[7] * (y + 3) + m[11] * q.y + m[15] < -6) return; see.push({ l: q, x: q.x, y: y, z: q.y, d: d }); });
      if (!see.length) return; see.sort(function (a, b) { return a.d - b.d; }); see.length = Math.min(see.length, Signals3D.MOST); if (!LAMPV) LAMPV = vbuf(Signals3D.MOST * 72); var n = Signals3D.quads(see, at, eye, S.wx, LAMPV.put); if (!n) return;
      if (!X.led || X.ledOf !== X.gen) { X.led = gl.createTexture(); X.ledOf = X.gen; X.ledV = gl.createBuffer(); bind(0, X.led); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Signals3D.sheet()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
      gl.bindBuffer(gl.ARRAY_BUFFER, X.ledV); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(LAMPV.b, 0, n * 28), gl.DYNAMIC_DRAW); bind(0, X.led); var u = use('LED'); attr(X.ledV); gl.uniformMatrix4fv(u.M, false, here_(ID)); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -6);
      gl.drawArrays(gl.TRIANGLES, 0, n); dc++; gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    }
    /* one part of a model */
    function one_(g, p, how) { for (var k in g.m.parts) g.m.parts[k].on = g.m.parts[k] === p; dm(g, how === 0 ? FLATD : LMO); }
    /* the flash: one soft white light at the camera, up at once and gone within half a second. Not shown to who asked for less motion */
    function flash_(eye) {
      var f = window.Cameras && Cameras.now, q = f && TOWN && TOWN.W.cams && TOWN.W.cams[f.i], a; if (!q || window.EnforceView && EnforceView.on() || CALM || q.kind === 'hand' || !B.soft || !(a = Cameras.glow(f.t - f.t0))) return;
      var u = use('BLOB'), p = [q.x - Math.cos(q.h) * 0.4, pl.H(q.x, q.y) + (q.kind === 'sophia' ? 2.36 : 1.3), q.y - Math.sin(q.h) * 0.4], d = unit(subt(eye, p)), r = unit(cross([0, 1, 0], d)), v = cross(d, r); gl.depthMask(false); gl.enable(gl.BLEND);
      [[0.7, 0.95], [2.8, 0.42]].forEach(function (z) { gl.uniform4f(u.tint, 1, 1, 0.97, a * z[1]); dr('soft', basis(p, mul(r, z[0]), d, mul(v, z[0]))); }); gl.depthMask(true);
    }
    /* the simple houses of landmarks that have not come */
    function unmarked(l, max) { l.forEach(function (t) { if (t.d >= max || !B['w' + t.n + 'lm']) return; if (Landmarks.LIST.some(function (L) { return L.own.some(function (o) { return TOWN.W.at(o[0], o[1]) === t.n; }) && !(LMS[L.id] && LMS[L.id].g); })) dr('w' + t.n + 'lm'); }); }
    /* in the yard: the stage that is driven now and its place. States, cones and the way are then given in the measures of that stage */
    S.stage = function (c, T, own) { S.T = T; S.own = own; active = c; zones(c); var m = null; if (own && gl) { m = new Mesh(); var H0 = function () { return 0; }, P = function (l) { return l.map(world_); }; H0.flat = true; (c.lines || []).forEach(function (l) { strip(m, P(l.p), 0.12, 0.022, H0, WHITE, 0); }); (c.bars || []).forEach(function (r) { strip(m, P([[(r[0] + r[2]) / 2, r[1]], [(r[0] + r[2]) / 2, r[3]]]), 0.3, 0.026, H0, WHITE, 0); }); (c.arrows || []).forEach(function (a) { arrow(m, world_(a).concat([a[2] + T.a, 0.8]), function () { return 0.012; }, WHITE); }); } if (gl) up('own', m); };
    var active = null;
    function world_(p) { var T = S.T; if (!T) return p; var a = Math.cos(T.a), b = Math.sin(T.a); return [T.x + p[0] * a - p[1] * b, T.y + p[0] * b + p[1] * a]; }
    function moved_(s) { if (!s || !S.T) return s; var o = Object.create(s), p = world_([s.x, s.y]); o.x = p[0]; o.y = p[1]; o.h = s.h + S.T.a; return o; }
    function zones(c) {
      if (!gl) return; var z = new Mesh(); if (c.set) { up('halt', null); return up('zone', null); } if (c.world) { (c.stops || []).forEach(function (l) { var a = l[0], b = l[1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.ceil(L), at = function (k, s) { var x = a[0] + dx * k / n - dy / L * s, y = a[1] + dy * k / n + dx / L * s; return [x, pl.H(x, y) + 0.05, y]; }; for (var k = 0; k < n; k++) z.quad(at(k, 0.25), at(k + 1, 0.25), at(k + 1, -0.25), at(k, -0.25), hex('#e9e8e2'), 7); }); up('halt', c.stops && c.stops.length ? z : null); return up('zone', null); } up('halt', null); if (c.streets) { var b1 = c.streets.bay, lx = b1[1][0] - b1[0][0], lz = b1[1][1] - b1[0][1], wx = b1[3][0] - b1[0][0], wz = b1[3][1] - b1[0][1]; for (var n = 0; n < 8; n++) { var Q = function (a, b) { var x = b1[0][0] + lx * a + wx * b, y = b1[0][1] + lz * a + wz * b; return [x, pl.H(x, y) + 0.06, y]; }; z.quad(Q(n / 8, 0), Q((n + 1) / 8, 0), Q((n + 1) / 8, 1), Q(n / 8, 1), YEL, 0); } up('zone', z); return; } (c.zones || (c.zone ? [c.zone] : [])).forEach(function (q) { var H = pl.H; if (S.T) { q = q.map(world_); q = [[Math.min(q[0][0], q[2][0]), Math.min(q[0][1], q[2][1])], 0, [Math.max(q[0][0], q[2][0]), Math.max(q[0][1], q[2][1])]]; } for (var i = 0; i < 10; i++) { var x1 = q[0][0] + (q[2][0] - q[0][0]) * i / 10, x2 = q[0][0] + (q[2][0] - q[0][0]) * (i + 1) / 10; var ym = (q[0][1] + q[2][1]) / 2, e1 = H(x1, ym) + 0.03, e2 = H(x2, ym) + 0.03; z.quad([x1, e1, q[0][1]], [x2, e2, q[0][1]], [x2, e2, q[2][1]], [x1, e1, q[2][1]], YEL, 0); } }); up('zone', z);
    }
    /* ---- the others on the road ---- */
    var FAR = {}, GLOW = [1, 0.93, 0.75], FULL = { high: 6, balanced: 4, low: 2, least: 1 }, DIM = [[0.20, 0.03, 0.03], [0.20, 0.13, 0.02], [0.02, 0.16, 0.06]], LIT = [[1, 0.12, 0.08], [1, 0.68, 0.08], [0.15, 1, 0.45]];
    function kinds_() { if (course.world) return course.traf ? ['car', 'moto', 'coaster', 'bus'] : []; if (course.set) return course.set.kinds; var l = ['car', 'moto'], q = course.streets.q.legs; q.forEach(function (e) { if (e.lead && l.indexOf(e.lead) < 0) l.push(e.lead); if (e.ctl === 'main' && e.turn === 'L' && l.indexOf('coaster') < 0) l.push('coaster'); }); return l; }
    /* where everybody is in this picture, the nearest first; only these are drawn with the full models */
    function gather(o, eye) {
      var l = [], full = (course.set ? 4 : 0) + (FULL[S.level] || 2), ev = V().VEH, all = (o.npcs || []).concat(o.props || []); if (course.traf && course.world && window.Yards && !S.T) all = all.concat(Yards.sellers(course.world, eye[0], eye[2], S.level === 'high' ? 90 : S.level === 'balanced' ? 65 : 40)); all.forEach(function (n) { if (n.off || n.x > 9e4 || n.police && !(got(n.model) && (n.t !== 'police' || got('police-kit')))) return; var dx = n.x - eye[0], dz = n.y - eye[2], d = Math.sqrt(dx * dx + dz * dz); if (d > (n.cop ? 190 : n.k === 'ped' ? 130 : 320)) return; if (n.cop) { var co = got(n.cop, 'world/'); if (!co) return; y1 = pl.H(n.x, n.y) + 0.02 + (n.lift || 0); l.push({ n: n, d: d, y: y1, g: co, M: basis([n.x, y1, n.y], [Math.cos(n.h), 0, Math.sin(n.h)], [0, 1, 0], [-Math.sin(n.h), 0, Math.cos(n.h)]) }); return; } if (n.mesh) { y1 = pl.H(n.x, n.y) + (n.up || 0); l.push({ n: n, d: d, y: y1, M: basis([n.x, y1, n.y], [Math.cos(n.h), 0, Math.sin(n.h)], [0, 1, 0], [-Math.sin(n.h), 0, Math.cos(n.h)]) }); return; } var c = Math.cos(n.h), z = Math.sin(n.h), y1, y2, wb;
        if (n.k === 'ped') { y1 = pl.H(n.x, n.y) + (n.lift != null ? n.lift : n.cross && n.s > 1.4 && n.s < n.w.L - 1.8 ? 0.04 : 0.13); l.push({ n: n, d: d, y: y1, M: basis([n.x, y1, n.y], [c, 0, z], [0, 1, 0], [-z, 0, c]) }); return; }
        wb = (n.t && n.veh || ev[n.k]).wb; var Ho = pl.over || pl.H; y1 = Ho(n.x, n.y, n.h) + 0.03; y2 = Ho(n.x + c * wb, n.y + z * wb, n.h) + 0.03; var f = unit([c, (y2 - y1) / wb, z]), r = [-z, 0, c], le = n.k === 'moto' || n.k === 'cycle' ? Math.max(-0.4, Math.min(0.4, (n.st || 0) * n.v * 0.12)) + (n.tip || 0) + (n.k === 'cycle' ? 0.09 * n.foot_ + 0.022 * Math.sin(n.turn) * (1 - n.foot_) : 0) : 0, u = cross(r, f); if (n.tip) y1 += Math.abs(Math.sin(n.tip)) * 0.27; if (le) { var r2 = add(mul(r, Math.cos(le)), mul(u, -Math.sin(le))); u = add(mul(u, Math.cos(le)), mul(r, Math.sin(le))); r = r2; } l.push({ n: n, d: d, y: y1, M: basis([n.x, y1, n.y], f, u, r) }); });
      l.sort(function (a, b) { return a.d - b.d; }); l.forEach(function (q) { if (q.n.k === 'ped' || q.n.mesh) return; if (full > 0 && q.d < (course.traf && S.level !== 'high' ? 48 : 90)) { q.g = got(q.n.model || q.n.k); if (q.g) full--; } }); fleet_(l); return o.crowd = l;
    }
    /* a traffic officer: arms as the signal asks, the hand that fits it, the head after the learner, and steps when walking. The pose glides from one signal to the next */
    /* aiming the hand radar: where it is on the body (m) and how the arms reach it (forward, up, outwards), worked out for officer-a; the turn of the hands */
    var RADAR = { at: [0.290, 1.430, 0.032], ur: [0.580, -0.812, -0.069], fr: [0.390, 0.769, -0.507], rr: 0, ul: [0.811, -0.560, -0.167], fl: [0.536, 0.693, -0.483], rl: 0 };
    var CU = [-0.037, -0.99, 0.176], CF = [0.21, -0.98, 0.05], HANG = [CU, CF, 0], POSES = { arms: [[0, 0.02, 1], [0.02, 0, 1], -1.45, 1, [0, 0.02, 1], [0.02, 0, 1], -1.45, 1], up: [[0.10, 0.98, 0.16], [0.04, 1, 0.02], 1.5, 1, CU, CF, 0, 0], stand: [CU, CF, 0, 0, CU, CF, 0, 0] };
    function mir(a) { return [a[0], a[1], -a[2]]; }
    /* at rest with the hands behind the back; and calling a driver on: the right arm out in front, the forearm swinging in */
    POSES.watch = [[-0.36, -0.90, 0.24], [-0.24, -0.62, -0.75], 0, 0, [-0.36, -0.90, 0.24], [-0.24, -0.62, -0.75], 0, 0]; POSES.beckon = [[0.62, -0.30, 0.72], [0.9, 0.1, 0.5], 1.45, 1, CU, CF, 0, 0];
    /* of a stop (enforce.js): a safe place shown with the arm, a talk at the window, a note written down */
    POSES.point = [[0.45, -0.10, 0.88], [0.55, -0.12, 0.82], 0, 2, CU, CF, 0, 0]; POSES.talk = [[0.20, -0.97, 0.20], [0.80, -0.10, -0.22], 0.6, 1, [-0.02, -0.98, 0.18], [0.45, -0.86, 0.02], 0, 0]; POSES.write = [[0.22, -0.95, 0.20], [0.80, 0.16, -0.46], 0, 0, [0.24, -0.95, 0.16], [0.86, 0.10, -0.40], 0.9, 1];
    POSES.radar = [RADAR.ur, RADAR.fr, RADAR.rr, 0, RADAR.ul, RADAR.fl, RADAR.rl, 0];
    function cop(q, time, how) {
      var n = q.n, P = q.g.m.parts, st = n.st || (n.st = { g: null, t: time }), far = q.d > (how === 2 ? 14 : 34), pre = far ? 'far_' : '', want, w = 0, dt = Math.max(0, Math.min(0.1, time - st.t)), k; st.t = time;
      want = POSES[n.act === 'wave' ? 'arms' : n.act] || POSES.stand; if (n.act === 'wave') { w = CALM ? 0.5 : 0.5 - 0.5 * Math.cos((n.z - 2.5) * 2 * PI / 1.25); want = want.slice(); want[0] = [0.12, -0.02, 1]; want[1] = [0.35 + 0.25 * w, 0.25 + 0.75 * w, 0.75 - 0.95 * w]; want[2] = 1.45; } if (!CALM && (n.act === 'talk' || n.act === 'write')) { want = want.slice(); w = Math.sin(time * (n.act === 'talk' ? 2.3 : 7)) * (n.act === 'talk' ? 0.14 : 0.035); want[1] = [want[1][0], want[1][1] + w, want[1][2] + w * 0.5]; } if (n.act === 'beckon') { w = CALM ? 0.5 : 0.5 - 0.5 * Math.cos(n.z * 2 * PI / 1.15); want = want.slice(); want[1] = [0.85 - 0.75 * w, 0.15 + 0.8 * w, 0.5 - 0.45 * w]; }
      k = st.g ? 1 - Math.exp(-dt * (n.act === 'wave' || n.act === 'beckon' ? 14 : 6)) : 1; st.g = st.g ? st.g.map(function (a, i) { var b = want[i]; return typeof a === 'number' ? mix(a, b, k) : unit(add(mul(a, 1 - k), mul(unit(b), k + 1e-4))); }) : want.map(function (a) { return typeof a === 'number' ? a : unit(a); }); var g = st.g;
      Object.keys(P).forEach(function (e) { if (!e) return; var f = e.slice(0, 4) === 'far_', b = f ? e.slice(4) : e; P[e].on = f === far; if (!far && b !== e) return; if (!far) { var h = b.slice(0, 4), R = b.slice(-1) === 'R' ? g[3] : g[7]; if (h === 'hand') P[e].on = R < 0.5; else if (h === 'palm') P[e].on = R >= 0.5 && R < 1.5; else if (h === 'poin') P[e].on = R >= 1.5; } });
      P[''].M.set(q.M); var br = CALM ? 0 : Math.sin(time * 1.5 + n.P.i) * 0.004, B = P[pre + 'body'], N = P[pre + 'head'], sw = n.v > 0.1 ? Math.sin(n.walk * 4.4) * 0.42 : 0; st.sw = mix(st.sw || 0, sw, Math.min(1, dt * 12 + 0.02)); mm(q.M, turn(MP, Zz, br, B.piv), B.M);
      var hd = Math.max(-1.1, Math.min(1.1, n.face || 0)); st.hd = (st.hd || 0) + (hd - (st.hd || 0)) * Math.min(1, dt * 4); mm(B.M, turn(new Float64Array(16), [0, 1, 0], -st.hd, N.piv), N.M);
      [['R', 1, 0], ['L', -1, 4]].forEach(function (z) {
        var c = z[0], i = z[2], ru = z[1] > 0 ? CU : mir(CU), rf = z[1] > 0 ? CF : mir(CF), up_ = z[1] > 0 ? g[i] : mir(g[i]), fo = z[1] > 0 ? g[i + 1] : mir(g[i + 1]), swing = g[i][1] < -0.8 ? -st.sw * z[1] * 0.5 : 0; if (swing) { up_ = [up_[0] + swing, up_[1], up_[2]]; fo = [fo[0] + swing, fo[1], fo[2]]; }
        limb(P, up_, fo, g[i + 2] * z[1], ru, rf, pre + 'upper' + c, pre + 'fore' + c); ['hand', 'palm', 'point'].forEach(function (h) { var e = P[pre + h + c]; if (e) mm(P[pre + 'fore' + c].M, set3(t4, e.piv[0], e.piv[1], e.piv[2]), e.M); });
        var T = P[pre + 'thigh' + c], K_ = P[pre + 'shin' + c], a = st.sw * z[1]; mm(B.M, turn(t4, Zz, a, T.piv), T.M); mm(T.M, turn(t4, Zz, -Math.max(0, -a) * 1.1 - Math.abs(st.sw) * 0.15, K_.piv), K_.M);
      });
    }
    function legs(q, i) { var n = q.n, a = CALM && n.v < 2 ? Math.sin(n.spin * 4) * 0.3 : Math.sin(n.spin * (n.run ? 2.6 : 4)) * (n.v > 0.1 ? n.run ? 0.75 : 0.45 : 0.04); [-1, 1].forEach(function (k) { dr('pl' + i, mm(q.M, mm(tr(0, 0.88, k * 0.09), rz(a * k)))); }); }
    /* people on foot: one body, one picture, one call; three sizes by distance. false: not here (yet), then the simple figures are drawn */
    var FK = {}, FAR_ = { high: [13, 40], balanced: [9, 28], low: [5, 16], least: [3, 10] };
    function folk(q, how, time, sw) {
      var F = window.Figures3D, h = q.n.hum, m = MODELS.walkers, g, t; if (!F || !h || !h.look || !m || m.st !== 1 || m.pics[0].st !== 1 || !F.look(h.look)) return false; if (!(t = tex('world/walkers.webp', 0))) return false;
      if (FK.gen !== X.gen) FK = { gen: X.gen }; if (!(g = FK[h.look])) { if (S.budget <= 0 && !S.now) return false; S.budget -= 1; var b = F.body(h.look); g = FK[h.look] = { v: gl.createBuffer(), x: gl.createBuffer(), ty: gl.UNSIGNED_SHORT, lod: b.lod }; gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.I, gl.STATIC_DRAW); }
      var z = FAR_[S.level] || FAR_.low, d = how ? q.d / Math.max(0.6, Math.abs(VIEW.VP[5]) / 1.9) : q.d, l = g.lod[how === 1 ? d < z[0] ? 0 : d < z[1] ? 1 : 2 : d < z[0] ? 1 : 2]; if (how === 0 && q.d > z[1]) return true;
      if (how) bind(0, t); use(how ? 'LIT MAP SKIN' + sw : 'DEPTH SKIN'); var p = cur; if (p.bo === undefined) { p.bo = gl.getUniformLocation(p.p, 'bo'); p.zt = gl.getUniformLocation(p.p, 'zt'); } gl.uniform4fv(p.bo, F.pose(h, time)); if (p.zt) gl.uniform4fv(p.zt, F.dress(h));
      attr(g.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.x); gl.uniformMatrix4fv(cur.u.M, false, here_(q.M)); gl.drawElements(gl.TRIANGLES, l[1], g.ty, l[0] * 2); dc++; S.folk = (S.folk || 0) + l[1] / 3; if (!how) use('DEPTH'); return true;
    }
    function crowd(s, o, M, G, how) {                                  /* how: 0 depth only, 1 outside or from the seat, 2 a mirror */
      var l = o.crowd; if (!l || !l.length) return; var sw = SM_ ? ' SHADOW' + (lvl.soft ? ' SOFT' : '') : '', ms = 'MESH LIGHTS' + sw, bl = S.blink, moved = false;
      l.forEach(function (q) {
        var n = q.n, k = n.k, w = -(n.spin || 0) / 0.33; if (!how && q.d > 45) return; if (n.cop) { cop(q, o.time, how); if (how) { VIEW.lp = OFF5; pass++; OUTS.coat = null; dm(q.g, OUTS); } else dm(q.g, FLATD); return; }
        if (n.mesh) { if (how) { VIEW.lp = OFF5; pass++; use(ms); } (n.prop ? Props3D.parts(n) : course.set.parts(n)).forEach(function (e) { dr(e[0], e[1] ? mm(q.M, e[1]) : q.M); }); return; }
        if (n.fig && folk(q, how, o.time, sw)) return;
        if (n.fig && how !== 2 && q.d < (how ? S.level === 'low' || S.level === 'least' ? 20 : 38 : 22) && window.Scene3D && Scene3D.figures()) { if (how) { VIEW.lp = OFF5; pass++; use(ms); } Scene3D.human(n.hum).forEach(function (e) { if (!B[e[0]]) up(e[0], Scene3D.meshes[e[0]]); dr(e[0], e[1] ? mm(q.M, e[1]) : q.M); }); return; }
        if (k === 'ped') { var c = (n.c || 0) % 4; if (how) { VIEW.lp = OFF5; use(ms); } dr('pd' + c, q.M); legs(q, c); return; }
        if (how) { var lp = q.lp = q.lp || new Float32Array(6); lp[0] = n.lit ? 1 : 0; lp[1] = n.brake && n.max ? 1 : n.lit ? 0.4 : 0; lp[2] = n.blL && bl ? 1 : 0; lp[3] = n.blR && bl ? 1 : 0; lp[4] = n.rev ? 1 : 0; if (n.tail != null) lp[1] = n.tail; VIEW.lp = lp; pass++; }
        if (n.t && fleet(q, s, how, w)) { if (q.g === G.ext) moved = true; return; }
        if (q.g && how !== 2) { pose3d(q.g.m, q.M, s, -w); if (q.g === G.ext) moved = true; if (!how) { dm(q.g, FLATD); return; } OUTS.coat = COATS[n.c] && (k === 'car' || course.set) ? mul3(hex(COATS[n.c])) : null; if (n.hide || n.livery) { OUTS.skip = n.hide ? function (b) { return n.hide.indexOf(b.part.name) >= 0; } : null; if (n.livery) ['livery', 'roofsign'].forEach(function (e) { var p = q.g.m.parts[e]; if (p) p.on = true; }); } dm(q.g, OUTS); OUTS.skip = null; if (q.d < 60) plates(q.g, plateOf(n), ''); gl.enable(gl.BLEND); dm(q.g, GLS); gl.disable(gl.BLEND); if (n.add) { VIEW.lp = lp; use(ms); extras(q); } if (n.with) { VIEW.lp = lp; n.with.forEach(function (e) { use(ms); course.set.parts(e).forEach(function (f) { var m0 = e.M ? mm(q.M, e.M) : q.M; dr(f[0], f[1] ? mm(m0, f[1]) : m0); }); }); } return; }
        if (k === 'cycle') k = 'moto'; var K2 = FAR[k], v2 = V().VEH[k]; if (!K2) return; if (how) use(ms); dr('n_' + k, q.M); if (how) extras(q); if (q.d > 120 && how) { dr('g_' + k, q.M); return; } dr('e_' + k, q.M); if (K2.moto) { dr('r_' + k, q.M); dr('w_' + k, mm(q.M, mm(tr(0, K2.wr, 0), rz(w)))); dr('s_' + k, mm(q.M, tr(K2.axis, 0, 0))); dr('w_' + k, mm(q.M, mm(tr(v2.wb, K2.wr, 0), rz(w)))); } else [-1, 1].forEach(function (e) { [0, v2.wb].forEach(function (x) { dr('w_' + k, mm(q.M, mm(tr(x, K2.wr, e * K2.wz), rz(w)))); }); }); if (how) dr('g_' + k, q.M);
      }); if (moved && G.ext) pose3d(G.ext.m, M, s); OUTS.coat = null;
    }
    /* the traffic of the Kigali drive (fleet.js): three forms of each vehicle in one file, or the simpler two in a file of their own. q.g near model, q.f file with the forms, q.lod */
    var VEST_ = [0.5, 0.02, 0.02];
    function fleet_(l) {
      if (!course.traf || !window.Fleet) return; l.forEach(function (q) { var T = q.n.t && Fleet.TYPES[q.n.t]; if (!T) return; q.f = T.far ? got(T.far) : q.g || got(T.model); q.lod = q.g ? 0 : Fleet.form(q.d, S.level); });
    }
    /* the legs of somebody on a bicycle follow the pedals (fleet.js, LEG) */
    function rider(P, M, n) {
      var L = Fleet.LEG, ph = n.turn || 0, u = n.foot_ || 0; if (!P.crank) return; turn(t2, Zz, -ph, O3); mm(tr(L.bb[0], L.bb[1], 0), t2, t3); mm(M, t3, P.crank.M);
      ['l', 'r'].forEach(function (e, i) {
        var g = Fleet.legs(ph, !!i, u), z = i ? 1 : -1, out = i ? u * 0.17 : 0, c = Math.cos(out), s = Math.sin(out), hy = L.hip[1];
        function at(k, x, y, zz, a) { var p = P[k + e]; if (!p) return; var A = mm(M, tr(L.hip[0], hy, z * L.z)), R = new Float64Array([1, 0, 0, 0, 0, c, -s * z, 0, 0, s * z, c, 0, 0, 0, 0, 1]); mm(mm(A, R), mm(tr(x - L.hip[0], y - hy, zz * z), turn(new Float64Array(16), Zz, a, O3)), p.M); }
        var w = L.foot - L.z; at('thigh_', L.hip[0], hy, 0, g.thigh); at('shin_', g.knee[0], g.knee[1], w / 2, g.shin); at('foot_', g.ankle[0], g.ankle[1], w, 0); var p = P['ped_' + e]; if (p) mm(M, tr(g.pedal[0], g.pedal[1], z * L.pedal), p.M);
      });
    }
    function fleet(q, s, how, w) {
      var n = q.n, lod = q.lod, far = how === 0 || how === 2, g = !lod && !far ? q.g : q.f; if (!g) return false; if (far) lod = Math.max(1, lod || 0); var P = g.m.parts; if (lod && !P['lod' + lod]) return false;
      pose3d(g.m, q.M, s, -w); if (P.lod1) for (var k in P) if (k) { P[k].on = k === 'lod' + lod || !lod && k.slice(0, 5) === 'wheel' || n.pas === true && k === 'pas' + lod || n.pas === 'case' && k === 'case' + lod || n.t === 'lorry' && k === (n.pas === 'box' ? 'box' : 'bed') + lod || n.k === 'cycle' && lod < 2 && !/^(lod|pas)/.test(k); if (!lod && n.st && /^wheel_f[lr]$/.test(k)) { ry2(tmp, -n.st * 0.6, P[k].piv); turn(t2, Zz, w, O3); mm(tmp, t2, t3); mm(q.M, t3, P[k].M); } } if (n.k === 'cycle' && lod < 2) rider(P, q.M, n);
      if (!how) { dm(g, FLATD); return true; } if (n.k === 'moto') { OUTS.vest = Fleet.VESTS[n.c] || VEST_; OUTS.coat = Fleet.TANKS[(n.id || 0) % Fleet.TANKS.length]; } else if (n.k === 'cycle') { OUTS.vest = Fleet.SHIRTS[n.c] || VEST_; OUTS.coat = Fleet.FRAMES[(n.id || 0) % Fleet.FRAMES.length]; } else OUTS.coat = Fleet.COATS[n.c] || null; OUTS.dust = n.dust;
      if (n.t === 'coaster' || n.t === 'bus') OUTS.coat = null; if (n.police) { OUTS.vest = null; OUTS.coat = n.t === 'police' ? Fleet.COATS.white : null; } dm(g, OUTS); if (n.t === 'police') kit_(q, lod); if (how !== 2 && lod < 2 && q.d < 60) plates(g, plateOf(n), ''); if (!lod) { gl.enable(gl.BLEND); dm(g, GLS); gl.disable(gl.BLEND); } OUTS.coat = OUTS.dust = null; return true;
    }
    /* the patrol car is the saloon with a kit over it: livery, lamps on the roof (police-kit.glb, vehicles_police.py) */
    function kit_(q, lod) { var g = got('police-kit'), p = g && g.m.parts[lod ? 'kit_far' : 'kit_near']; if (!p) return; OUTS.coat = null; p.M.set(q.M); for (var k in g.m.parts) g.m.parts[k].on = g.m.parts[k] === p; dm(g, OUTS); }
    function extras(q) { (q.n.add || []).forEach(function (k) { dr(k, q.M); }); }
    function mul3(c) { return [c[0] * c[0], c[1] * c[1], c[2] * c[2]]; }
    /* the traffic lights: the learner's road and the road across are never green together */
    function signals(o, eye) { var u = null; (pl.lamps || []).forEach(function (q) { if (Math.abs(q.y[0][0] - eye[0]) + Math.abs(q.y[0][2] - eye[2]) > 260) return; if (!u) u = use('TINT'); var on = q.on ? q.on(o) : (o.signal === 'green') === !q.side ? 2 : 0, a = q.d * PI / 2, B1 = [Math.cos(a), 0, Math.sin(a)]; q.y.forEach(function (p, i) { var c = i === on ? LIT[i] : DIM[i]; gl.uniform4f(u.tint, c[0], c[1], c[2], 1); dr('disc', basis(p, B1, [0, 1, 0], [-B1[2], 0, B1[0]])); }); }); }
    function signTex() { if (X.signs) return X.signs; X.signs = gl.createTexture(); bind(0, X.signs); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, signSheet()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return X.signs; }
    /* the official sign pictures of a set scene, put on one sheet by scene3d.js; read again when it says so */
    function sheetTex() { var q = pl.sheet; if (!q) return null; if (!X.sheet || X.sheetOf !== q || q.dirty) { if (!X.sheet) X.sheet = gl.createTexture(); X.sheetOf = q; q.dirty = false; bind(0, X.sheet); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (X.an) gl.texParameterf(gl.TEXTURE_2D, X.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); } return X.sheet; }
    /* lamps that shine at the eye by night or in fog: soft round lights, hidden by what stands in front of them */
    /* soft spots, all of them in one drawing. l: [middle, half along, half across, colour, strength, kind (0 light, 1 and 2 shade)] */
    function spots(l, glow) {
      if (!l.length) return; var n = Math.min(l.length, 256), i; if (!SPOTS || SPOTS.gen !== X.gen) SPOTS = { gen: X.gen, v: vbuf(256 * 6), b: gl.createBuffer() }; for (i = 0; i < n; i++) { var q = l[i]; UV6.forEach(function (e, j) { SPOTS.v.put(i * 6 + j, q[0][0] + q[1][0] * e[0] + q[2][0] * e[1], q[0][1] + q[1][1] * e[0] + q[2][1] * e[1], q[0][2] + q[1][2] * e[0] + q[2][2] * e[1], 0, 1, 0, q[5] / 127, e[0], e[1], q[3][0], q[3][1], q[3][2], q[4]); }); }
      use('SPOT'); gl.bindBuffer(gl.ARRAY_BUFFER, SPOTS.b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(SPOTS.v.b, 0, n * 168), gl.DYNAMIC_DRAW); attr(SPOTS.b); gl.uniformMatrix4fv(cur.u.M, false, here_(ID)); if (glow) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.drawArrays(gl.TRIANGLES, 0, n * 6); dc++; gl.disable(gl.POLYGON_OFFSET_FILL); if (glow) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    }
    var UV6 = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], DIRT = [0.03, 0.035, 0.05];
    /* the dark under vehicles and people: light from the sky does not get there. Beyond the fine shadows it stands in for them, moved to where the sun throws it */
    function under(s, o, inside) {
      var l = [], R = lvl.soft ? 24 : 14, own = function (p, f, r, y) { l.push([[p[0], p[1] + y, p[2]], f, r, DIRT, SM_ ? 0.42 : 0.46, 1]); }; (o.crowd || []).forEach(function (q) {
        if (q.d > 170 || q.n.k === 'ped' && q.d > 60) return; var z = q.n.k === 'ped' || q.n.mesh ? null : q.n.t && q.n.veh || V().VEH[q.n.k] || q.n.veh, M = q.M, c = Math.cos(q.n.h), n = Math.sin(q.n.h), far = SM_ && (q.n.x - s.x) * (q.n.x - s.x) + (q.n.y - s.y) * (q.n.y - s.y) > R * R, a = z ? z.L * 0.60 : q.n.fa || 0.42, b = z ? Math.max(0.45, z.W * 0.72) : q.n.fb || 0.42, m = z ? z.wb / 2 : 0, h = z ? z.moto || q.n.k === 'cycle' ? 0.5 : z.L > 6 ? 1.5 : 0.8 : 0.5, sh = far ? h : 0;
        l.push([[q.n.x + c * m + sh * 0.42, q.y + 0.05 + M[1] * m, q.n.y + n * m - sh * 0.36], [M[0] * (a + sh * 0.3), M[1] * a, M[2] * (a + sh * 0.3)], [-n * (b + sh * 0.35), 0, c * (b + sh * 0.35)], DIRT, (far ? 0.62 : SM_ ? 0.42 : SHOW ? 0.52 : 0.46) * (z ? 1 : 0.7) * Math.min(1, (190 - q.d) / 60), z ? 1 : 2]); });
      if (!o.ghost && (SM_ || !SHOW)) { var p = o.pose, k = veh.wb / 2; own(add(p.p, mul(p.f, k)), mul(p.f, veh.L * 0.58), mul(p.r, Math.max(0.42, veh.W * 0.66)), 0.03); } spots(l);
    }
    function halos(o, eye) { var l = o.halos; if (!l || !l.length) return; spots(l.map(function (q) { var p = q.p, d = unit(subt(eye, p)), r = unit(cross([0, 1, 0], d)), v = mul(cross(d, r), q.s || 1), k = q.r; return q.flat ? [p, mul(q.f, k), [-q.f[2] * q.w, 0, q.f[0] * q.w], q.c || GLOW, q.a, 0] : [add(p, mul(d, q.z || 0.25)), mul(r, k), mul(v, k), q.c || GLOW, q.a, 0]; }), true); }
    /* the picture from above (light.js), painted while driving, at most two milliseconds a picture */
    function above(s) {
      if (!TOWN || !window.Light) return; var dark = !!(S.wx && S.wx.dark); if (S.level === 'least' && !dark) { if (ABOVE) { gl.deleteTexture(ABOVE.t); ABOVE = null; } return; } if (!ABOVE || ABOVE.W !== TOWN.W) { if (ABOVE) gl.deleteTexture(ABOVE.t); ABOVE = { W: TOWN.W, t: null, p: Light.plan(TOWN.W, window.Landmarks && Landmarks.gone) }; }
      var A = ABOVE, p = A.p; if (!p.step(s.x, s.y, dark, function (n) { return TOWN.t[n] && TOWN.t[n].shops; }, A.t && A.dark === dark && !S.now ? 2 : 1e9, dark ? TOWN.lit || 0 : 0)) return; if (A.t) gl.deleteTexture(A.t); A.t = gl.createTexture(); bind(5, A.t); var f = dark ? gl.RGBA : gl.LUMINANCE_ALPHA; gl.texImage2D(gl.TEXTURE_2D, 0, f, p.n, p.n, 0, f, gl.UNSIGNED_BYTE, p.pic); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      A.x = p.x; A.z = p.z; A.y = p.y; A.dark = p.dark;
    }
    /* the models of this vehicle: outside, inside */
    function outside_() { return outOf(veh); }
    function inside_() { return inOf(veh); }
    var INOFF = [0.15, 0, 0], IM = new Float64Array(16);                /* the cockpit of the car is made 15 cm further back than the body has it */
    function need() { var l = [[outside_()], ['site', 'world/'], ['examiner', 'world/']]; if (inside_()) l.push([inside_()]); if (inside_() && !veh.moto) l.push(['hand']); if (course && (course.id === 'round' || course.yard && !veh.moto)) l.push(['car']); if (course && course.set) { l = course.set.driver ? veh.moto ? [[inside_()]] : [[inside_()], ['hand']] : []; if (!pl.hide) l.push(['examiner', 'world/']); if (course.set.outside) l.push([outside_()]); if (course.set.people) l.push(['people', 'world/']); course.set.kinds.forEach(function (k) { l.push([k]); }); } if (course && course.world) return l.filter(function (q) { return q[0] !== 'site' && q[0] !== 'examiner'; }).concat(course.id === 'free-pol' ? [['officer-c', 'world/']] : [], course.traf ? (window.Fleet ? Fleet.files(Fleet.few) : [['car'], ['moto-red'], ['coaster'], ['bus']]).concat([['people', 'world/']]) : []); if (course && course.streets) { l = l.filter(function (q) { return q[0] !== 'site' && (q[0] !== 'examiner' || pl && !pl.hide); }); kinds_().forEach(function (k) { l.push([k]); }); } return l; }
    /* in the driving world the new people take the place of people.glb, which is only fetched when they cannot be had */
    need = (function (old) { return function () { var l = old(), m; if (course && course.world && course.traf && (m = folkfile()) && m.st >= 0) l = l.filter(function (q) { return q[0] !== 'people'; }).concat([['walkers', 'world/']]); return l; }; })(need);
    S.air = function (f) { if (gl && !lost) f(up, B); };        /* meshes for rain and glowing lamps (scene3d.js) */
    S.extra = function () { if (gl && !lost && course && course.set) course.set.meshes(up, B); };
    /* calls f once, as soon as all pictures and models for the loaded course are in (or known to be missing); for still pictures */
    /* how much of what the learner sits in is there, 0..1: outside, inside, hands, and the ground and house pictures; 1 too when something is known to be missing */
    S.got = function () { if (!gl || !course) return 1; var mine = [outside_(), inside_(), veh.moto ? null : 'hand'], l = need().filter(function (q) { return mine.indexOf(q[0]) >= 0; }).map(function (q) { var m = model(q[0], q[1]); return here(m) ? 1 : m.st ? 0.95 : 0.9 * Math.min(1, (m.got || 0) / (m.all || 2e6)); }), p = pics_(course).concat(course.world ? ['facades', 'facades-mask'] : []).map(function (k) { return pic('world/' + k + '.webp').st ? 1 : 0; }), a = 0, w = 0; l.forEach(function (v) { a += 4 * v; w += 4; }); p.forEach(function (v) { a += v; w++; }); if (course.world && florist() && !Flora.bin) w += 2; return w ? a / w : 1; };
    S.ready = function (f) { if (!gl || !course) { setTimeout(f, 0); return; } function ok() { return need().every(function (q) { return here(model(q[0], q[1])); }) && pics_(course).concat(course.world ? ['facades', 'facades-mask'] : []).every(function (k) { return pic('world/' + k + '.webp').st; }) && pic('models/plates-own.webp').st; } (function t() { if (ok()) setTimeout(f, 0); else WAIT.push(t); })(); };
    /* a ribbon on the ground: the way to take */
    /* the whole way as coloured bands, seen from high above only */
    S.route = function (l) {
      S.rw = l; if (!gl) return; var m = [new Mesh(), new Mesh(), new Mesh(), new Mesh()], H = pl.H; (l || []).forEach(function (q) { var p = q.p.filter(function (z, i) { return i % 4 === 0 || i === q.p.length - 1; }), M = m[q.rev ? 2 : q.way ? 1 : 0], i, n = []; for (i = 0; i < p.length; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = len([b[0] - a[0], 0, b[1] - a[1]]) || 1, x = -(b[1] - a[1]) / d * 0.8, y = (b[0] - a[0]) / d * 0.8, h = (pl.over ? pl.over(p[i][0], p[i][1], Math.atan2(b[1] - a[1], b[0] - a[0])) : H(p[i][0], p[i][1])) + 0.22; n.push([[p[i][0] + x, h, p[i][1] + y], [p[i][0] - x, h, p[i][1] - y]]); } for (i = 1; i < n.length; i++) M.quad(n[i - 1][0], n[i][0], n[i][1], n[i - 1][1], YEL, 0); });
      if (l) m[3].tri([3.4, 0, 0], [-2.4, 0, 2], [-1.3, 0, 0], RED, 0).tri([3.4, 0, 0], [-1.3, 0, 0], [-2.4, 0, -2], RED, 0); m.forEach(function (q, i) { up('route' + i, q); });
    };
    S.guide = function (pts, rev) { if (pts && S.T) pts = pts.map(world_); S.gp = pts; S.rev = rev; if (!gl) return; if (!pts || pts.length < 2) { up('guide', null); return; } var m = new Mesh(), H = pl.H, gh = course.streets ? 0.075 : 0.036, w = veh.moto ? 0.1 : 0.22, i; for (i = 0; i < pts.length - 2; i += 4) { var a = pts[i], b = pts[Math.min(pts.length - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); if (l < 0.05) continue; var nx = -dy / l * w, ny = dx / l * w; m.tri([a[0] + nx, H(a[0], a[1]) + gh, a[1] + ny], [b[0], H(b[0], b[1]) + gh, b[1]], [a[0] - nx, H(a[0], a[1]) + gh, a[1] - ny], YEL, 0); } up('guide', m); };
    function pose(s) { var H = pl.up || pl.H, c = Math.cos(s.h), n = Math.sin(s.h), y1 = H(s.x, s.y), y2 = H(s.x + c * veh.wb, s.y + n * veh.wb); last.jp = s.jolt > 0.01 ? (last.jp || 0) + 0.55 : 0; if (last.jp && !CALM) { var jy = s.jolt * 0.045 * Math.sin(last.jp); y1 += jy; y2 += jy * 0.4; }   /* a blow shakes the vehicle for a moment */
      var f = unit([c, (y2 - y1) / veh.wb, n]), r = [-n, 0, c], u = cross(r, f); if (s.kneel) { var kn = 0.055 * s.kneel, r3 = add(mul(r, Math.cos(kn)), mul(u, -Math.sin(kn))); u = add(mul(u, Math.cos(kn)), mul(r, Math.sin(kn))); r = r3; y1 -= 0.05 * s.kneel; }      /* a bus lowers the side of its doors */
      if (veh.moto) { var l = Math.max(-0.5, Math.min(0.5, s.v * s.v * Math.tan(s.steer * veh.max * PI / 180) / veh.wb / 9.81)); if (s.foot) l = -0.09; last.lean = last.lean == null ? l : last.lean + (l - last.lean) * 0.15; var a = last.lean, r2 = add(mul(r, Math.cos(a)), mul(u, -Math.sin(a))); u = add(mul(u, Math.cos(a)), mul(r, Math.sin(a))); r = r2; } else { var pt = Math.max(-0.03, Math.min(0.03, -(s.a || 0) * 0.005)); if (Math.abs(s.v) < 0.05) pt = 0; last.pt = (last.pt || 0) + (pt - (last.pt || 0)) * 0.12; var f2 = add(mul(f, Math.cos(last.pt)), mul(u, -Math.sin(last.pt))); u = cross(r, f2); f = f2; } return { p: [s.x, y1, s.y], f: f, u: u, r: r, n: cross([-n, 0, c], unit([c, (y2 - y1) / veh.wb, n])) }; }
    function wheels(s, M0, npc) {
      if (!s) { [-1, 1].forEach(function (k) { [0, V().VEH.car.wb].forEach(function (x) { dr('npcw', mm(M0, mm(tr(x, 0.325, k * 0.79), rz(-npc)))); }); }); return; }
      var a = s.steer * veh.max * PI / 180;
      if (K.moto) { dr('wheel', mm(M0, mm(tr(0, K.wr, 0), rz(-spin)))); var st = mm(M0, mm(tr(K.axis, 0, 0), ry(-a))); dr('steer', st); dr('wheel', mm(st, mm(tr(veh.wb - K.axis, K.wr, 0), rz(-spin)))); return; }
      [-1, 1].forEach(function (k) { dr('wheel', mm(M0, mm(tr(0, K.wr, k * K.wz), rz(-spin)))); dr('wheel', mm(M0, mm(tr(veh.wb, K.wr, k * K.wz), mm(ry(-a), rz(-spin))))); if (veh.wb > 3.8) dr('wheel', mm(M0, mm(tr(0, K.wr, k * (K.wz - 0.32)), rz(-spin)))); });
    }

    /* the windscreen of each interior: a point at its foot, the way up the glass, outwards; where the blades turn (z), their length. The models say where theirs turn */
    var PANE = {};
    function pane() {
      var k = inside_(), p = PANE[k]; if (p) return p; var big = veh.wb > 3, l = S.G.inn.m.parts.wiper_l, r = S.G.inn.m.parts.wiper_r, e = l && l.ex && l.ex.axis;
      p = big ? { o: [1.15, -0.44, 0], N: [1, 0, 0], z: [-0.50, 0.66], len: 0.88, sw: [1.24, 1.50], w: [-0.60, 1.70], h: 1.15, side: [[-0.62, -0.45, 1.05, -0.42, 0.62], [1.72, -0.45, 1.05, -0.42, 0.62]] } : { o: [2.29, 0.985, 0], N: [0.484, 0.875, 0], z: [-0.60, -0.04], len: 0.74, sw: [1.36, 1.58], w: [-0.76, 0.76], h: 1.05, side: [[-0.80, -0.3, 2.2, 0.88, 1.44], [0.80, -0.3, 2.2, 0.88, 1.44]] };
      if (e) { p.N = unit([-e[0], -e[1], 0]); p.o = [l.piv[0], l.piv[1], 0]; p.z = [l.piv[2], r.piv[2]]; p.sw = k === 'jeep' ? [1.50, 1.55] : k === 'hatch' ? [1.52, 1.60] : [1.52, 1.58]; p.len = k === 'jeep' ? 0.50 : k === 'hatch' ? 0.70 : 0.62; }
      p.U = [-p.N[1], p.N[0], 0]; return PANE[k] = p;
    }
    /* the two wipers of every cabin: a little shorter than the glass is high. They lie at its foot; the left one stops beside the pillar and the
       right one just before upright (pane: sw), so that no blade ever leaves the glass. The rain (water) is wiped on the same two arcs */
    function wipe_() {
      if (!B.wipe) { var m = new Mesh(); m.box(-0.018, -0.002, -0.016, 0.022, 0.018, 0.016, BLACK, 0); m.box(0, 0.006, -0.007, 0.33, 0.015, 0.004, BLACK, 0); m.box(0.08, -0.004, -0.003, 0.56, 0.005, 0.007, hex('#0c0d0f'), 0); m.box(0.17, 0.004, -0.005, 0.47, 0.010, 0.008, hex('#1b1d20'), 0); up('wipe', m); }
      var p = pane(), U = p.U, N = p.N, k = p.len / 0.56; use('MESH');
      p.z.forEach(function (z, i) { var a = p.sw[i] * (S.cab && S.cab.sw || 0), c = Math.cos(a), n = Math.sin(a), d = [U[0] * n, U[1] * n, c], b = cross(d, N); dr('wipe', mm(IM, basis([p.o[0] + N[0] * 0.02, p.o[1] + N[1] * 0.02, z], mul(d, k), N, b))); });
    }
    /* the panes: one sheet over the windscreen and one at each side window */
    function glassy(p, k) {
      var v, q = 0, put = function (P, s, h, a) { v.put(q++, P[0], P[1], P[2], 0, 1, 0, 0, s, h, 1, 1, 1, a); };
      var four = function (f, s1, s2, h1, h2) { [[s1, h1], [s2, h1], [s2, h2], [s1, h1], [s2, h2], [s1, h2]].forEach(function (e) { put(f(e[0], e[1]), e[0], e[1], 1); }); };
      if (B[k]) return; v = vbuf(6); four(function (s, h) { return [p.o[0] + p.U[0] * h + p.N[0] * 0.008, p.o[1] + p.U[1] * h + p.N[1] * 0.008, s]; }, p.w[0], p.w[1], -0.03, p.h); up(k, v); p.side.forEach(function (e, i) { v = vbuf(6); q = 0; four(function (s, h) { return [s, h, e[0]]; }, e[1], e[2], e[3], e[4]); up(k + i, v); });
    }
    /* breath on the inside of the glass (S.cab.haze, 0 to 1): the air of the climate control clears it */
    function haze() { var h = S.cab && S.cab.haze || 0; if (h < 0.02 || K.moto) return; var p = pane(), k = 'rain-' + inside_(), c = S.wx ? S.wx.fogc : [0.80, 0.84, 0.87], u; glassy(p, k); u = use('TINT'); gl.uniform4f(u.tint, c[0] * 0.9 + 0.06, c[1] * 0.9 + 0.06, c[2] * 0.9 + 0.06, h * 0.74); dr(k, IM); gl.uniform4f(u.tint, c[0] * 0.9 + 0.06, c[1] * 0.9 + 0.06, c[2] * 0.9 + 0.06, h * 0.5); dr(k + 0, IM); dr(k + 1, IM); }
    /* rain on the panes, just outside the glass: the frame, the dashboard and the hands hide it as they hide the street */
    function water(o) {
      var A = S.wetness; if (!A || A.old == null) return; var p = pane(), k = 'rain-' + inside_();
      glassy(p, k);
      var u = use('RAIN'), cab = S.cab && S.cab.m || {}; gl.uniform4f(u.rg0, CALM ? 1 : A.t % 5040, A.P, A.sp || 0.75, A.run); gl.uniform4f(u.rg1, A.up ? -1 : 1, p.z[0], p.z[1], p.len); gl.uniform4f(u.rg2, Math.min(99, A.old), Math.min(99, A.rest), p.sw[0], p.sw[1]); dr(k, IM);
      gl.uniform4f(u.rg2, 99, 0, 1, 0); [cab.winL, cab.winR].forEach(function (w, i) { if (!(w > 0.95)) dr(k + i, mm(IM, tr(0, -0.42 * (w || 0), 0))); });
    }

    /* ---- shadows ---- */
    function shadowMap() { var n = lvl.sr; if (!n || !X.dt) return null; if (SM) return SM; var t = gl.createTexture(), f = gl.createFramebuffer(), c = null; bind(3, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA4, n, n); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (!ok) { X.dt = null; return null; } SM = { t: t, f: f, c: c, n: n, M: new Float64Array(16) }; return SM; }
    var LU = unit(cross(SUN, [0, 0, 1])), LR = unit(cross(LU, SUN));
    function shadows(s, o, M, G) {
      var sm = SM_ = SHOW ? shadowMap() : null; if (!sm) return; var R = lvl.soft ? 32 : 19, a = add(o.pose.p, mul(o.pose.f, veh.wb / 2 + (o.walker || S.cam === 'driver' ? R * 0.45 : R * 0.25))), k = 2 * R / sm.n, x = Math.round(dot(a, LR) / k) * k, y = Math.round(dot(a, LU) / k) * k, z = dot(a, SUN), m = sm.M, n = 50;
      m[0] = LR[0] / R; m[4] = LR[1] / R; m[8] = LR[2] / R; m[12] = -x / R; m[1] = LU[0] / R; m[5] = LU[1] / R; m[9] = LU[2] / R; m[13] = -y / R; m[2] = -SUN[0] / n; m[6] = -SUN[1] / n; m[10] = -SUN[2] / n; m[14] = z / n; m[3] = m[7] = m[11] = 0; m[15] = 1;
      bind(3, null); gl.bindFramebuffer(gl.FRAMEBUFFER, sm.f); gl.viewport(0, 0, sm.n, sm.n); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.8, 4); pass++; VIEW = { VP: m, eye: a }; use('DEPTH');
      dr('props'); if (TOWN) { var tl_ = Object.keys(TOWN.t).map(function (k) { return TOWN.t[k]; }).filter(function (q) { return Math.abs(q.x - a[0] + 6) < 122 + R && Math.abs(q.z - a[2] - 6) < 122 + R; }); ['props', 'bld', 'yard'].forEach(function (k) { tl_.forEach(function (q) { dr('w' + q.n + k, null, 2); }); }); ['trim', 'goods'].forEach(function (k) { dt_(k, tl_, 25); }); unmarked(tl_, 99); dt_('board', tl_, 99); marked(0, 45); } cones(o); dr('board'); if (G.man) dm(G.man, FLATD); else dr('man'); crowd(s, o, M, G, 0); solid(s, o, M, G, true);
      eyes_(0, o); watch_(0, o); sigs_(0, o);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(3, sm.t);
    }
    /* cones: standing where they were put, or knocked over by a tyre and lying on their side */
    function cones(o) { (o.cones || course.cones || course.yard && course.yard.cones || []).forEach(function (q) { if (q.x == null) return dr('cone', tr(q[0], 0, q[1])); var a = q.k * q.k * 1.44; dr('cone', q.k ? mm(tr(q.x, 0.15 * Math.sin(a), q.y), mm(ry(-q.h), rz(-a))) : tr(q.x, 0, q.y)); }); }
    var FLATD = { flat: 1, solid: 1 };
    /* the vehicle and the other car, in whatever plain way is on */
    function solid(s, o, M, G, rider) { if (o.ghost) return; if (G.ext) dm(G.ext, FLATD); else { dr('body', M); dr('ext', M); if (K.moto && rider) dr('rider', M); wheels(s, M); } if (o.npc) { if (G.car) { pose3d(G.car.m, o.Mn, s, o.time * 14); dm(G.car, FLATD); if (G.car === G.ext) pose3d(G.ext.m, M, s); } else dr('npc', o.Mn); } }

    /* ---- one view of everything. inside: 0 outside, 1 driver's eyes, 2 a mirror ---- */
    function scene(s, o, V0, inside, side) {
      pass++; VIEW = V0; var t2, tl = TOWN ? insight() : null, rc = REACH[S.level] || REACH.low, nr = inside === 2 ? Math.min(160, rc[0]) : V0.steep ? 200 : rc[0], fr = inside === 2 ? 320 : rc[1], M = o.M, G = o.G, sw = SM_ ? ' SHADOW' + (lvl.soft ? ' SOFT' : '') : '', t, u, ms = 'MESH LIGHTS' + sw; gl.disable(gl.BLEND); gl.depthMask(true);
      bind(1, world('macro') || X.white); bind(2, world('env') || X.env0); if (SM_) bind(3, SM_.t); if (ABOVE && ABOVE.t) bind(5, ABOVE.t);
      if (inside === 1 && G.inn) { gl.depthRange(0, 0.05); VIEW = o.VI; pass++; INN.coat = S.coat || null; dm(G.inn, INN); if (S.rear) rearshow(G.inn.m); if (!K.moto) wipe_(); gloves(); glow(G.inn.m, o.time); gl.depthRange(0.05, 1); VIEW = V0; pass++; }
      if (inside === 1 && !G.inn && G.ext && K.moto) dm(G.ext, NORIDER); else if (inside === 1 && !G.inn && !K.moto && !o.walker) { VIEW.lp = LP; use(ms); if (!G.ext) { dr('body', M); } dr('dash', M); dr('sw', mm(M, mm(tr(K.sw[0], K.sw[1], K.sw[2]), mm(rz(veh.wb > 3.8 ? -0.75 : -0.42), rx(wheelAngle(s)))))); }
      if (!o.ghost && (!inside || inside === 2 && side || inside === 1 && K.moto && !G.ext)) { VIEW.lp = LP; pass++; if (G.ext) { OUTS.coat = S.coat || null; dm(G.ext, inside === 2 && K.moto ? NORIDER : S.plain ? BARE : OUTS); plates(G.ext, 0, SM_ ? ' SHADOW' + (lvl.soft ? ' SOFT' : '') : ''); } else { use(ms); dr('body', M); wheels(s, M); if (inside !== 1) { dr('ext', M); if (K.moto) dr('rider', M); } } }
      if (o.npc) { VIEW.lp = NL; pass++; if (G.car) { pose3d(G.car.m, o.Mn, s, o.time * 14); OUTS.coat = OTHER; dm(G.car, OUTS); plates(G.car, 2, ''); if (G.car !== G.ext) { gl.enable(gl.BLEND); dm(G.car, GLS); gl.disable(gl.BLEND); } if (G.car === G.ext) pose3d(G.ext.m, M, s); } else { use(ms); dr('npc', o.Mn); dr('npce', o.Mn); wheels(null, o.Mn, o.time * 14); } }
      VIEW.lp = OFF5; pass++; if (tl) {
        u = use('MESH TOWN' + sw); var fa = world('facades'), fb = world('facades-mask'); gl.uniform4f(u.tint, fa && fb ? 1 : 0, 8, 0, 0); if (fa && fb) { bind(4, fb); bind(0, fa); } else bind(0, X.white);
        yards_(tl, fr, u, fa, fb, inside === 2);
        ds_('bld', tl, fr, inside === 2); unmarked(tl, fr); ds_('props', tl, nr, inside === 2); if (inside !== 2) dt_('trim', tl, Math.min(nr, 130)); } use(ms); dr('props'); cones(o); if (V0.man) { } else if (G.man) dm(G.man, OUTS); else { use(ms); dr('man'); }
      if (course.streets || course.set) { crowd(s, o, M, G, inside === 2 ? 2 : 1); VIEW.lp = OFF5; pass++; signals(o, V0.eye); }
      if (tl) marked(inside === 2 ? 2 : 1, fr);
      if (tl) { eyes_(inside === 2 ? 2 : 1, o); watch_(inside === 2 ? 2 : 1, o); sigs_(inside === 2 ? 2 : 1, o); }
      if (G.site) { u = use('BAKED MAP'); pl.site.forEach(function (q) { var p = G.site.m.parts[q[0]]; if (!p) return; set3(p.M, q[1], 0, q[2]); }); dm(G.site, OUTS); }
      if (course.set) { if (B.board && (t = sheetTex())) { bind(0, t); gl.enable(gl.BLEND); use('CARD'); dr('board'); gl.disable(gl.BLEND); } } else { bind(0, course.streets ? signTex() : boardTex()); u = use('BAKED MAP'); gl.uniform4f(u.tint, 1, 1, 1, 1); dr('board'); if (tl) { dt_('board', tl, 220); bind(0, plateTex()); dt_('plates', tl, 120); if ((t = tex('models/plates-own.webp', 4))) { bind(0, t); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); dt_('tags', tl, 110); gl.disable(gl.POLYGON_OFFSET_FILL); } } }
      if (tl && !course.set && inside !== 2) words_(tl, 330);
      if (t = world('concrete')) { var g2_ = world('asphalt'); if (g2_) bind(4, g2_); bind(0, t); use('TAR UPN' + (g2_ ? ' ASPH' : '') + sw); } else use(ms); dr('tar'); dr('own'); dr('halt'); if (tl) dt_('tar', tl, nr); if (t = world('grass')) { var g3_ = world('soil'), so_ = g3_ ? ' SOIL' : ''; if (g3_) bind(4, g3_); bind(0, t); use('GREEN UPN' + (course.set ? ' LUSH' : '') + so_ + sw); } else { use(ms); } dr('green'); if (tl) { dt_('green', tl, nr); dl_('land'); use(ms); dl_('rim'); if (world('grass')) use('GREEN UPN LUSH' + so_ + sw); dt_('med', tl, nr); }
      if (t = world('sky')) { gl.depthMask(false); bind(0, t); u = use(S.wx && S.wx.dusk ? 'SKY DUSK' : 'SKY'); if (S.wx) gl.uniform4fv(u.tint, S.wx.sky); dr('dome'); gl.depthMask(true); if (t = world('hills')) { gl.enable(gl.BLEND); gl.depthMask(false); bind(0, t); u = use('SKY HILL'); if (S.wx) gl.uniform4fv(u.tint, S.wx.hills); dr('band'); gl.disable(gl.BLEND); gl.depthMask(true); } if (tl && inside !== 2) city_(V0.eye); }
      if (t = tl && florist() ? null : world('trees')) { bind(0, t); if (V0.msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); else gl.enable(gl.BLEND); use('CARD'); dr('cards'); if (V0.steep) { dr('crowns'); if (tl) dt_('crowns', tl, nr); } else { use('CARD TREE'); dr('trees'); if (tl) dt_('trees', tl, nr); } gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.BLEND); }
      if (tl && florist() && (t2 = world('flora2'))) { t = t2; bind(0, t); if (V0.msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); else gl.enable(gl.BLEND); garden(tl, nr, V0, inside, o); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.BLEND); }
      /* what lies on the ground or can be seen through */
      gl.enable(gl.BLEND); gl.depthMask(false); if (t) { bind(0, t); use(!SHOW && !(S.wx && S.wx.dark) ? 'CROWNSHADE PALE' : 'CROWNSHADE'); dr('shade'); if (tl) dt_('shade', tl, 200); } use('MARK'); dr('marks');
      if (!SM_ && SHOW) { u = use('BLOB'); gl.uniform4f(u.tint, 0.03, 0.04, 0.06, 0.5); dr('blobs'); } under(s, o, inside);
      if (o.guide && B.zone) { u = use('TINT'); gl.uniform4f(u.tint, 1, 0.8, 0.1, 0.16 + 0.12 * Math.sin(o.time * 3.4)); dr('zone'); }
      if (o.guide && B.guide) { u = use('TINT'); gl.uniform4f(u.tint, S.rev ? 0.2 : 0.1, S.rev ? 0.65 : 0.85, S.rev ? 1 : 0.45, 0.75); dr('guide'); }
      if (S.cam === 'plan' && !inside && B.route0) { u = use('TINT'); [[1, 0.72, 0.08], [0.12, 0.5, 1], [1, 0.36, 0.05]].forEach(function (q, i) { gl.uniform4f(u.tint, q[0], q[1], q[2], 0.8); dr('route' + i); }); gl.uniform4f(u.tint, 0.9, 0.05, 0.05, 1); var pk = Math.max(1, V0.eye[1] / 60); dr('route3', mm(tr(s.x + Math.cos(s.h) * veh.wb / 2, 3.6, s.y + Math.sin(s.h) * veh.wb / 2), mm(ry(-s.h), [pk, 0, 0, 0, 0, 1, 0, 0, 0, 0, pk, 0, 0, 0, 0, 1]))); }
      if (!SM_ && SHOW && inside !== 2 && !o.ghost) { var p = o.pose; gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); u = use('FLAT TINT'); gl.uniform4f(u.tint, 0.05, 0.06, 0.09, 0.46); gl.uniform4f(u.pl, p.n[0], p.n[1], p.n[2], dot(p.n, p.p) - p.n[0] * AX - p.n[2] * AZ); if (G.ext) dm(G.ext, FLATD); else { dr('body', M); dr('ext', M); if (K.moto) dr('rider', M); wheels(s, M); } if (o.npc) { gl.uniform4f(u.pl, 0, 1, 0, 0); if (!G.car) dr('npc', o.Mn); else if (G.car !== G.ext) dm(G.car, FLATD); } gl.disable(gl.STENCIL_TEST); }
      gl.depthMask(true);
      if (tl && inside !== 2) marked(3, fr);
      if (tl && inside !== 2) flash_(V0.eye);
      if (tl) lit_(V0.eye, inside === 2);
      if (o.halos) halos(o, V0.eye); if (o.rain && B.rain && inside !== 2) { var thin = S.wx && S.wx.rain < 1 && B.drizzle; u = use('TINT'); gl.uniform4f(u.tint, 0.80, 0.85, 0.92, (inside ? 0.20 : 0.30) * (thin ? 0.8 : 1)); [0, 1].forEach(function (j) { var fy = (o.time * 9 + j * 8) % 16; var kx = Math.cos(s.h) * s.v / 9, kz = Math.sin(s.h) * s.v / 9, q = tr(V0.eye[0] + o.rain * 0.4 * (fy / 8 - 1) - kx * (fy - 4), V0.eye[1] + 4 - fy, V0.eye[2] - kz * (fy - 4)); q[4] = kx; q[6] = kz; dr(thin ? 'drizzle' : 'rain', q); }); } if (!o.ghost && (!inside || inside === 2 && side)) { if (G.ext) dm(G.ext, GLS); else { use(ms); dr('glass', M); } } if (o.npc && !G.car) { use(ms); dr('npcg', o.Mn); }
      if (inside === 1 && G.inn) { gl.depthRange(0, 0.05); VIEW = o.VI; pass++; dm(G.inn, GLS); if (o.rain && !K.moto) water(o); haze(); gl.depthRange(0, 1); VIEW = V0; pass++; }
      /* what touched the line, or the wrong place, shown in red */
      if (o.hot && !inside) { u = use('TINT'); gl.uniform4f(u.tint, 1, 0.1, 0.1, 0.35 + 0.3 * Math.sin(o.time * 9)); if (G.ext) dm(G.ext, FLATD); else dr('body', M); } gl.disable(gl.BLEND); gl.depthRange(0, 1);
    }
    /* trees, flowers and tufts of the driving world. Near trees are meshes (one buffer); in the mirrors all of them are pictures */
    var FN = null;
    function garden(tl, nr, V0, inside, o) {
      if (V0.steep) { use('CARD'); dt_('crowns', tl, nr); dt_('border', tl, 260); return; } var F = inside === 2 ? null : FN, L = S.level === 'low' || S.level === 'least';
      use('FLORA'); gl.uniform4f(cur.fl, F ? F.r : -9, (o.time || 0) % 1000, CALM || L ? 0 : 1, F ? F.L[2] : 0); dt_('trees', tl, nr); if (F && F.n) { attr(F.b); gl.uniformMatrix4fv(cur.u.M, false, here_(ID)); if (F.top) { gl.drawArrays(gl.TRIANGLES, 0, F.top); dc++; } if (F.n > F.g0) { gl.drawArrays(gl.TRIANGLES, F.g0, F.n - F.g0); dc++; } } use('CARD'); dt_('border', tl, 260);
    }
    function gardener(eye, dt) {
      if (!TOWN || !florist()) return; if (pic('world/flora2.webp').st === -1) { Flora.off = true; var W = TOWN.W; town(null); town(W); grow(eye, 1); TOWN.on = 1; return; }
      if (!Flora.bin) return; if (!FN || FN.gen !== X.gen) { FN = Flora.start(gl, Flora.bin); FN.gen = X.gen; } FN.step(TOWN.W, eye, Object.keys(TOWN.t).filter(function (n) { return TOWN.t[n].d < 90; }), S.level, dt, S.now);
    }
    var INN = { glass: false, inside: true }, NORIDER = { glass: false, skip: function (b) { return b.part.name === 'rider'; } }, OUTS = { glass: false }, BARE = { glass: false, get coat() { return OUTS.coat; }, skip: function (b) { return /^(livery|roofsign)$/.test(b.part.name); } }, GLS = { glass: true };

    /* ---- the eyes ---- */
    /* how the driver's view is framed: vertical angle, turn to the right, tilt; for a wide and for a tall screen */
    var EYES = { car: { w: [1.10, 0.17, -0.225, -0.10], t: [1.26, 0.235, -0.13, -0.06] }, cab: { w: [1.12, 0.12, -0.36, 0], t: [1.28, 0.17, -0.24, 0] }, desk: { w: [1.16, 0.20, -0.42, 0], t: [1.30, 0.30, -0.33, 0] }, moto: { w: [1.05, 0, -0.30, 0], t: [1.15, 0, -0.26, 0] } };
    function mix(a, b, k) { return a + (b - a) * k; }
    var ORBIT = { chase: [0, 0, 1], front: [PI - 0.62, 0.04, 1.05], profile: [PI / 2, 0.02, 1.15], high: [0.42, 0.66, 1.75] };
    function cam(name, s, p, as) {
      if (course.set && course.set.cams[name]) return course.set.cams[name](s, p, as, S);
      var L = veh.L, f = [Math.cos(s.h), 0, Math.sin(s.h)], mid = add(p.p, mul(f, veh.wb / 2)), z = S.zoom, port = as < 1 ? Math.min(1.5, 1 / as) : 1;
      if (name === 'driver') {
        var E = course.set && course.set.eyes || EYES[K.moto ? 'moto' : veh.dnr ? 'desk' : veh.wb > 3.8 ? 'cab' : 'car'], k = Math.max(0, Math.min(1, (as - 0.8) / 0.75)), y = S.yawNow || 0, M = basis(p.p, p.f, p.u, p.r), eye = eyeAt(), fov = Math.min(1.5, mix(E.t[0], E.w[0], k) * S.near), turn_ = mix(E.t[1], E.w[1], k) * Math.max(0, 1 - Math.abs(y) / 0.6), tilt = mix(E.t[2], E.w[2], k) * Math.max(0.45, 1 - Math.abs(y) / 1.6) + (S.pitchNow || 0), back = Math.abs(y) > 2;
        if (S.focus || S.fz) { var z_ = closer(p, M, E, k, eye, fov, turn_, tilt, as, fdt); if (z_) return z_; }
        var e = xf(M, [eye[0] + (back ? (veh.wb > 3 ? 0 : -0.1) : mix(E.t[3], E.w[3], k)), eye[1] + (back ? 0.05 : 0), back ? eye[2] * 0.2 : eye[2]]), a = y + turn_, d = add(add(mul(p.f, Math.cos(a) * Math.cos(tilt)), mul(p.r, Math.sin(a) * Math.cos(tilt))), mul(p.u, Math.sin(tilt)));
        return { e: e, t: add(e, d), u: p.u, fov: fov };
      }
      if (name === 'hood' || name === 'tail') {                        /* fixed to the vehicle: over the bonnet looking ahead, and at the back looking behind */
        var big = veh.wb > 3.8, hd = name === 'hood', w = (hd ? 0 : PI) + (S.yawNow || 0), tl = (hd ? big ? -0.16 : -0.1 : -0.42) + (S.pitchNow || 0), B1 = basis(p.p, p.f, p.u, p.r), e1 = xf(B1, hd ? [veh.wb + veh.fo + 0.06, veh.moto ? 1.05 : big ? 1.5 : 0.95, 0] : [-veh.ro - 0.12, veh.moto ? 1.1 : big ? 2.3 : 1.25, 0]);
        return { e: e1, t: add(e1, add(add(mul(p.f, Math.cos(w) * Math.cos(tl)), mul(p.r, Math.sin(w) * Math.cos(tl))), mul(p.u, Math.sin(tl)))), u: p.u, fov: Math.min(1.5, (as < 1.2 ? 1.15 : 0.95) * S.near) };
      }
      if (name === 'top' || name === 'over') { var h = (L * 2.4 + 11) * z * Math.min(1.7, Math.max(1, 1.15 / as)); return { e: add(mid, [0, h, h * 0.02]), t: mid, u: [0, 0, -1], fov: 0.85, steep: 1 }; }
      if (course.streets && name === 'side') return { e: add(add(mid, mul(p.r, (L + 6) * z)), [0, 1.9 + L * 0.2, 0]), t: add(mid, [0, 0.7, 0]), u: [0, 1, 0], fov: as < 1.2 ? 1.05 : 0.85 };
      if (name === 'examiner' && !course.streets) { var po = pl.spots && pl.spots[S.spotAt || 0] || pl.off, x = [po[0], 1.68, po[1]], dx = len(subt(x, mid)); return { e: x, t: add(mid, [0, 0.55, 0]), u: [0, 1, 0], fov: Math.max(0.3, Math.min(1.15, L * 2 * z * port / dx)), man: 1 }; }
      if (name === 'side') { var b = course.yard ? [mid[0] - 12, 0, mid[0] + 12, s.y + 6] : course.view, o = S.obs = S.obs || [0, 0, 0]; o[0] = Math.max(b[0], Math.min(b[2], mid[0] * 0.75 + (b[0] + b[2]) / 2 * 0.25)); o[1] = 3.4 + L * 0.16; o[2] = b[3] + 4.5; var dd = len(subt(o, mid)); return { e: o.slice(), t: add(mid, [0, 0.7, 0]), u: [0, 1, 0], fov: Math.max(0.28, Math.min(1.1, L * 2.7 * z * port / dd)) }; }
      /* from high above: the whole way of this category, or the whole ground */
      if (name === 'plan') { var pb = course.yard ? course.yard.view : course.view, pw = Math.max(20, pb[2] - pb[0] + 12), ph = Math.max(20, pb[3] - pb[1] + 12), up2 = Math.max(ph / 2 / Math.tan(0.425), pw / 2 / Math.tan(0.425) / as) * Math.min(1.6, z), pc = [(pb[0] + pb[2]) / 2, 0, (pb[1] + pb[3]) / 2]; if (z < 1) pc = [pc[0] + (mid[0] - pc[0]) * Math.min(1, (1 - z) * 2), 0, pc[2] + (mid[2] - pc[2]) * Math.min(1, (1 - z) * 2)]; return { e: add(pc, [0, up2, up2 * 0.02]), t: pc, u: [0, 0, -1], fov: 0.85, steep: 1 }; }
      /* round the vehicle: from behind; in front at an angle; from the side; high and at an angle */
      var OR = ORBIT[name] || ORBIT.chase, yw = (S.yawNow || 0) + OR[0], bk = (L * 0.95 + 3.4) * z * OR[2] * (veh.moto ? 0.75 : 1), pt = Math.min(1.35, (S.pitchNow || 0) + OR[1]); bk *= Math.cos(Math.max(0, Math.min(1.1, pt))); var hy = (L * 0.32 + 1.5) * Math.sqrt(z) * Math.max(0.35, 1 + pt * 0.9) + Math.max(0, pt) * (L + 3) * z; if (last.ch == null) last.ch = s.h; var dh = s.h - last.ch; while (dh > PI) dh -= 2 * PI; while (dh < -PI) dh += 2 * PI; last.ch += dh * 0.07; var g = [Math.cos(last.ch + yw), 0, Math.sin(last.ch + yw)];
      return { e: add(add(mid, mul(g, -bk)), [0, hy, 0]), t: add(add(mid, mul(name === 'chase' ? g : f, L * (name === 'chase' ? 0.35 : name === 'high' ? 0.3 : 0))), [0, 0.7, 0]), u: [0, 1, 0], fov: as < 1.2 ? 1.0 : 0.85 };
    }
    function eyeAt() { return K.eye; }
    /* ---- the close-up of a part of the dashboard ---- S.focus: a name, or names, of the cockpit; null: back to the road. The driver leans towards the part (never more than 0.42 m,
       and never past the steering wheel) and the picture narrows round it, so that nothing is cut by the wheel or the body. S.room {l, r, t, b}: CSS pixels at the edges that are covered by buttons */
    var fdt = 0;
    function corners(M) { var l = [], m = S.G && S.G.inn && S.G.inn.m; if (!m) return l; [].concat(S.focus).forEach(function (k) { var n = m.nodes[k] || m.parts[k]; if (!n || n.lo[0] > n.hi[0]) return; var pt = n.part || n; for (var i = 0; i < 8; i++) { var q = [i & 1 ? n.hi[0] : n.lo[0], i & 2 ? n.hi[1] : n.lo[1], i & 4 ? n.hi[2] : n.lo[2]]; l.push(inv(M, xf(pt.M && pt.M[15] ? pt.M : IM, q))); } }); return l; }
    function closer(p, M, E, k, eye, fov, turn_, tilt, as, dt) {
      var base = [eye[0] + mix(E.t[3], E.w[3], k), eye[1] + (S.focus && S.focus[0] === 'cluster' ? 0.07 : 0), eye[2]], dir = function (a, b) { return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; }, far = { e: base, a: S.focus ? 0 : (S.yawNow || 0) + turn_, b: tilt, f: fov }, to = far, now = S.fz; if (S.focus) {
        var N_ = S.M || M, c = corners(N_); if (!c.length) { S.focus = null; } else {
          var mid = mul(c.reduce(function (o, q) { return add(o, q); }, [0, 0, 0]), 1 / c.length), d = subt(mid, base), L = len(d), go = Math.max(0, Math.min(0.42, L - 0.40, L * 0.5)), st = S.G.inn.m.parts.steering, lim = st && d[0] > 0 ? inv(N_, xf(st.M && st.M[15] ? st.M : IM, [0, 0, 0]))[0] - 0.24 - base[0] : 9, e = add(base, mul(unit(d), go)); if (e[0] - base[0] > lim) e = add(base, mul(unit(d), Math.max(0, go * lim / Math.max(0.01, e[0] - base[0]))));
          /* before the screen the driver leans also to the middle of the vehicle, so that it is read from the front and no handrail stands before it */
          var sn = S.focus[0] === 'screen' && S.G.inn.m.nodes.screen, sf = sn && sn.flat; if (sf) { var P0 = IM && sn.part.M && sn.part.M[15] ? sn.part.M : IM, q0 = xf(P0, add(add(sf.o, mul(sf.u, 0.5)), mul(sf.v, 0.5))), q1 = xf(P0, add(add(add(sf.o, mul(sf.u, 0.5)), mul(sf.v, 0.5)), mul(sf.n, 0.40))); var ln = S.G.inn.m.nodes.clim_face || !sn.part.M ? 0.58 : 0.9; e = add(mul(e, 1 - ln), mul(inv(N_, q1), ln)); }
          d = subt(mid, e); var a = Math.atan2(d[2], d[0]), b = Math.atan2(d[1], Math.hypot(d[0], d[2])), F = dir(a, b), R = [-Math.sin(a), 0, Math.cos(a)], U = [-Math.cos(a) * Math.sin(b), Math.cos(b), -Math.sin(a) * Math.sin(b)], tx = 0, ty = 0; c.forEach(function (q) { q = subt(q, e); var w = Math.max(0.05, dot(q, F)); tx = Math.max(tx, Math.abs(dot(q, R)) / w); ty = Math.max(ty, Math.abs(dot(q, U)) / w); });
          var fr = S.room || { l: 0, r: 0, t: 0, b: 0 }, W = S.r.width, H = S.r.height, pt = (S.pad && S.pad.t) || 0, pb = (S.pad && S.pad.b) || 0, Hv = H - pt - pb, x0 = fr.l, x1 = W - fr.r, y0 = Math.max(pt, fr.t), y1 = H - Math.max(pb, fr.b), fx = Math.max(0.2, (x1 - x0) / W), fy = Math.max(0.2, (y1 - y0) / Hv), t = Math.max(0.05, ty * 1.10 / fy, tx * 1.06 / (fx * as)), nx = (x0 + x1) / W - 1, ny = 1 - (y0 + y1 - 2 * pt) / Hv;
          t *= S.near; to = { e: e, a: a - Math.atan(nx * t * as) + S.yawNow * Math.min(1, t * 2), b: b - Math.atan(ny * t) + S.pitchNow * Math.min(1, t * 2), f: Math.min(1.5, 2 * Math.atan(t)) };
        } }
      if (!now) now = S.fz = Object.assign({}, far, { a: (S.yawNow || 0) + turn_ }); var q = S.now || CALM ? 1 : 1 - Math.exp(-dt * 7); now.e = add(mul(now.e, 1 - q), mul(to.e, q)); ['a', 'b', 'f'].forEach(function (x) { now[x] += (to[x] - now[x]) * q; });
      if (!S.focus && Math.abs(now.a - to.a) + Math.abs(now.b - to.b) + Math.abs(now.f - to.f) + len(subt(now.e, to.e)) < 0.012) { S.fz = null; return null; }
      var w = dir(now.a, now.b), ew = xf(M, now.e); return { e: ew, t: add(ew, add(add(mul(p.f, w[0]), mul(p.u, w[1])), mul(p.r, w[2]))), u: p.u, fov: now.f };
    }
    S.set = function (n) { if (S.cam === n) return; cams.from = cams.now; cams.t = 0; S.cam = n; };
    S.size = function (box) { if (gl && !lost) level(); var r = box || cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, gl ? lvl.d : S.low ? 1 : 2); if (gl) d = Math.min(d, Math.sqrt(lvl.px / Math.max(1, r.width * r.height))); var w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } S.r = r; S.d = d; };
    /* auto: light.js (pacer) says when to go down, never up during a visit. What was found out is kept for three days, so the next drive begins with it */
    var PACE = window.Light ? Light.pacer() : null; function pace() { var t = window.performance ? performance.now() : Date.now(), d = t - (S.pt || t), q; S.pt = t; if (mode !== 'auto' || S.now || !PACE || document.hidden) return; q = PACE(S.level, d, S.budget < 3 || S.wait > 0 && TOWN && TOWN.t && S.towns < 9); if (q && !S.low) { AUTO = q; keep_(q); level(); } }
    function rt(i, w, h) { var r = RT[i]; if (r) return r; r = RT[i] = { w: w, h: h, t: gl.createTexture(), f: gl.createFramebuffer(), z: gl.createRenderbuffer(), ok: false }; bind(0, r.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }); gl.bindRenderbuffer(gl.RENDERBUFFER, r.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r.z); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return r; }
    /* ---- the reversing camera ---- S.rear = {box: [u0, v0, u1, v1] on the picture of the middle screen, lines: 0 none, 1 fixed, 2 also the way of the wheels}, or null.
       A real picture of the place behind the vehicle, mirrored as in such a camera. It is made only while it is shown. The lines lie on the ground behind the bumper */
    var NOSET = [0, 0], CAMH = { car: 0.96, auto: 0.96, hatch: 0.94, jeep: 1.02, pickup: 0.92, coaster: 2.25, truck: 1.35, bus: 2.5, busA: 2.5, coachA: 2.5 };
    function rearcam(s, o) {
      var r = rt(3, Math.round(528 * Math.max(0.7, lvl.mk)), Math.round(360 * Math.max(0.7, lvl.mk))), big = veh.wb > 3.3, hh = CAMH[veh.id] || CAMH[String(veh.id).replace(/A$/, '')] || 1, p = o.pose, M = o.M; S.rn = (S.rn || 0) + 1; if (r.ok && !S.now && lvl.mir < 1 && S.rn % 2) return;
      var e = xf(M, [-veh.ro - 0.10, hh, 0]), tl = hh > 1.6 ? 0.74 : 0.50, d = add(mul(p.f, -Math.cos(tl)), mul(p.u, -Math.sin(tl))), pr = persp(1.42, r.w / r.h, 0.08, 400), V0; pr[0] = -pr[0]; V0 = { VP: mm(pr, look(e, add(e, d), p.u)), eye: e, flip: true, msaa: false };
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.viewport(0, 0, r.w, r.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scene(s, o, V0, 2, 0);
      if (S.rear.lines) { pass++; VIEW = V0; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); guides(s, big); var u = use('TINT'); [['rg_g', 0.10, 0.82, 0.32], ['rg_a', 1, 0.70, 0.05], ['rg_r', 0.95, 0.12, 0.10]].concat(S.rear.lines > 1 ? [['rg_y', 1, 0.92, 0.25]] : []).forEach(function (q) { gl.uniform4f(u.tint, q[1], q[2], q[3], 0.92); dr(q[0], M); }); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.ok = true;
    }
    /* stripes on the ground, in metres behind the bumper. Red: stop, 0.5 m. Amber to 1.5 m. Green to 3 m (long vehicles: twice that). Yellow: where the corners go with the wheel as it is turned now */
    function guides(s, big) {
      var w = veh.W / 2 + 0.05, x0 = -veh.ro, n = big ? 2 : 1, t = big ? 0.06 : 0.035, k = Math.tan(s.steer * veh.max * PI / 180) / veh.wb, key = veh.id; var strip = function (v, q, a, b, c, d) { [a, b, c, a, c, d].forEach(function (e, i) { v.put(q + i, e[0], 0.03, e[1], 0, 1, 0, 0, 0, 0, 1, 1, 1, 1); }); return q + 6; };
      if (S.rgk !== key || !B.rg_g) { S.rgk = key; [['rg_r', 0.25, 0.5], ['rg_a', 0.5, 1.5], ['rg_g', 1.5, 3]].forEach(function (z) { var v = vbuf(18), q = 0, a = x0 - z[1] * n, b = x0 - z[2] * n; [-1, 1].forEach(function (e) { q = strip(v, q, [a, e * w - t], [a, e * w + t], [b, e * w + t], [b, e * w - t]); }); strip(v, q, [b - t, -w], [b + t, -w], [b + t, w], [b - t, w]); up(z[0], v); }); }
      if (S.rear.lines < 2 || S.rgs === k && B.rg_y) return; S.rgs = k; var N = 14, far = 4 * n, v = vbuf(N * 12), q = 0, at = function (d, z) { var a = k * d, x = Math.abs(k) < 1e-4 ? -d : -Math.sin(a) / k, y = Math.abs(k) < 1e-4 ? 0 : (1 - Math.cos(a)) / k, h = -a; return [x + Math.cos(h) * x0 - Math.sin(h) * z, y + Math.sin(h) * x0 + Math.cos(h) * z]; };
      [-1, 1].forEach(function (e) { for (var i = 0; i < N; i++) { var a = far * i / N, b = far * (i + 0.72) / N; q = strip(v, q, at(a, e * w - t), at(a, e * w + t), at(b, e * w + t), at(b, e * w - t)); } }); up('rg_y', v);
    }
    /* the picture on its place on the screen, a little bent as by a wide lens */
    function rearshow(m) {
      var n = m.nodes.screen, f = n && n.flat, r = RT[3], b = S.rear && S.rear.box; if (!f || !b || !r || !r.ok) return; var key = m.name + b.join(); if (S.rck !== key || !B.rcam) { S.rck = key; var X_ = 12, Y_ = 8, v = vbuf(X_ * Y_ * 6), q = 0, put_ = function (i, j) { var s = i / X_, t = j / Y_, x = s * 2 - 1, y = 1 - t * 2, k = 0.80 + 0.10 * (x * x + y * y), P = add(add(add(f.o, mul(f.u, b[0] + (b[2] - b[0]) * s)), mul(f.v, b[1] + (b[3] - b[1]) * t)), mul(f.n, 0.0006)); v.put(q++, P[0], P[1], P[2], 0, 1, 0, 0, x * k * 0.5 + 0.5, y * k * 0.5 + 0.5, 1, 1, 1, 1); }; for (var i = 0; i < X_; i++) for (var j = 0; j < Y_; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (e) { put_(i + e[0], j + e[1]); }); up('rcam', v); }
      bind(0, r.t); use('PLAIN'); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -16); dr('rcam', n.part.M); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    /* the real view back, into a small picture. 0 left, 1 right, 2 inside mirror */
    function mirror(i, s, o) {
      var side = i === 0 ? -1 : i === 1 ? 1 : 0, big = veh.wb > 3.8, tall = side && big, r = rt(i, Math.round((side ? tall ? 192 : 320 : 512) * lvl.mk), Math.round((side ? tall ? 320 : 208 : 144) * lvl.mk)), p = o.pose, M = o.M, E = eyeAt();
      var e = side ? xf(M, K.moto ? [0.75, 1.3, side * 0.42] : [E[0] + (big ? 0.72 : 0.9), E[1] - (big ? 0 : 0.10), side * (veh.W / 2 + (big ? 0.3 : veh.body ? 0.34 : 0.16))]) : xf(M, [K.moto ? 0.2 : big ? E[0] : 0.6, K.moto ? 1.5 : E[1] + 0.12, 0]), J = S.set_ && S.set_[i] || NOSET, d = add(mul(p.f, -1), add(mul(p.r, side * 0.16 + J[0]), mul(p.u, (side ? big ? -0.28 : -0.14 : -0.10) + J[1])));
      var pr = persp(side ? big ? 0.95 : 0.50 : 0.32, r.w / r.h, 0.1, 700); pr[0] = -pr[0]; gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.viewport(0, 0, r.w, r.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scene(s, o, { VP: mm(pr, look(e, add(e, d), p.u)), eye: e, flip: true, msaa: false }, 2, side); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.ok = true;
    }
    S.draw = function (s, o) {
      if (!course || lost || !cv.width) return; o = o || {}; o.time = o.time || 0;
      if (S.T) { s = moved_(s); if (o.npc) { o.npc = moved_(o.npc); } if (o.cones) o.cones = o.cones.map(moved_); }
      if (!gl) return flat(s, o);
      S.quiet = S.budget == null || S.budget < (S.was || 3) ? 0 : (S.quiet || 0) + 1; S.budget = S.was = S.rush ? 9 : 3; if (!S.level) level(); dc = 0; var W = cv.width, H = cv.height, D = S.d || 1, pb = Math.min(H * 0.6, ((S.pad && S.pad.b) || 0) * D), pt = Math.min(H * 0.3, ((S.pad && S.pad.t) || 0) * D), Hv = H - pb - pt, cy = (pb - pt) / H, as = W / Hv, dt = Math.min(0.1, o.dt || 0.016); spin = (spin + s.v * dt / K.wr) % (2 * PI * 1000); S.yawNow = (S.yawNow || 0) + (S.yaw - (S.yawNow || 0)) * (S.now ? 1 : Math.min(1, dt * 7)); S.pitchNow = (S.pitchNow || 0) + (S.pitch - (S.pitchNow || 0)) * (S.now ? 1 : Math.min(1, dt * 7));
      fdt = dt; S.wheel = wheelAngle(s); var p = o.pose = pose(s), c = cam(S.cam, s, p, as), inside = S.cam === 'driver', M = o.M = basis(p.p, p.f, p.u, p.r);
      if (cams.from && cams.t < 1) { cams.t = Math.min(1, cams.t + dt / 0.55); var k = cams.t * cams.t * (3 - 2 * cams.t), a = cams.from, mx = function (x, y) { return add(mul(x, 1 - k), mul(y, k)); }; if (k < 0.96) { c = { e: mx(a.e, c.e), t: mx(a.t, c.t), u: unit(mx(a.u, c.u)), fov: a.fov + (c.fov - a.fov) * k, steep: k > 0.6 ? c.steep : a.steep }; inside = false; } }
      anchor(c.e); if (TOWN) { grow(c.e, TOWN.on ? 0 : 1); TOWN.on = 1; marks_(c.e); gardener(c.e, dt); } cams.now = c; var backw = inside && Math.abs(S.yawNow) > 2;
      /* which models have come */
      var G = o.G = S.G = S.G || {}, nn = inside_(); G.ext = o.ghost ? null : got(outside_()); G.site = course.streets || course.set ? null : got('site', 'world/'); G.man = pl.hide ? null : got('examiner', 'world/'); G.car = o.npc ? got('car') : null; G.inn = nn && inside && !o.walker ? got(nn) : null; 
      if (G.ext) pose3d(G.ext.m, M, s); if (G.inn) { S.nohands = o.hands === false; var io = K.moto ? O3 : veh.wb > 3 ? K.eye : K.inn || INOFF; mm(M, set3(t4, io[0], io[1], io[2]), IM); grip(G.inn, s, dt); pose3d(G.inn.m, IM, s); } if (G.man) poseMan(G.man.m, s, dt);
      if (o.npc) { var n = o.npc; o.Mn = basis([n.x, 0, n.y], [Math.cos(n.h), 0, Math.sin(n.h)], [0, 1, 0], [-Math.sin(n.h), 0, Math.cos(n.h)]); }
      var bl = (o.time * 1.45 % 1) < 0.55; S.blink = bl; var side_ = S.cab && S.cab.light === 1; LP[5] = S.cab && S.cab.fog ? 1 : 0; LP[0] = o.lights ? 1 : side_ ? 0.3 : 0; S.cabinlit = s.cabinlight; LP[1] = s.brake > 0.05 || s.retOn ? 1 : o.lights || side_ ? 0.35 : 0; LP[2] = (s.left || s.haz) && bl ? 1 : 0; LP[3] = (s.right || s.haz) && bl ? 1 : 0; LP[4] = s.gear === 'R' ? 1 : 0; if (o.npc) NL[3] = o.npc.out || o.npc.a < 1.2 && bl ? 1 : 0;
      if (course.streets || course.set) gather(o, c.e);
      var fc = S.wx ? S.wx.fogc : [0.737, 0.839, 0.925]; gl.clearColor(fc[0], fc[1], fc[2], 1); gl.clearStencil(0); gl.disable(gl.SCISSOR_TEST); SHOW = !S.wx || S.wx.sun[0] > 0.3; above(s); shadows(s, o, M, G);
      /* mirrors first: all of them, or one at a time on slower devices */
      if (inside && G.inn && S.rear) rearcam(s, o); if (inside && !backw && (G.inn || o.mirrors)) { S.fr = (S.fr || 0) + 1; var ms = K.moto ? [0, 1] : [0, 1, 2]; if (lvl.mir >= 3 || S.now) ms.forEach(function (i) { mirror(i, s, o); }); else { if (S.fr % Math.round(1 / Math.min(1, lvl.mir)) === 0 || S.fr < 4) { S.mi = ((S.mi || 0) + 1) % ms.length; mirror(ms[S.mi], s, o); } } }
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      var Lk = look(c.e, c.t, c.u), VP = mm(persp(c.fov, as, inside ? 0.25 : 0.3, TOWN ? 3200 : 1200, cy, Hv / H), Lk), VI = mm(persp(c.fov, as, 0.03, 12, cy, Hv / H), Lk); S.vp = VP; S.vi = VI; S.eye = c.e; S.fv = [Math.tan(c.fov / 2), as, cy, Hv / H, Lk]; S.M = M; o.VI = { VP: VI, eye: c.e, inn: 1, lp: LP, flip: false }; S.inside = inside && !!G.inn;
      scene(s, o, { VP: VP, eye: c.e, lp: OFF5, flip: false, msaa: true, steep: c.steep, man: c.man }, inside ? 1 : 0, 0);
      if (inside && o.mirrors && !(G.inn && o.mirrors.auto)) o.mirrors.forEach(function (q) {      /* the old way: the same pictures in frames on the screen */
        var r = q && RT[q.side < 0 ? 0 : q.side > 0 ? 1 : 2]; if (!r || !r.ok) return; var x = Math.round(q.x * D), w = Math.round(q.w * D), h = Math.round(q.h * D), y = Math.round(H - (q.y + q.h) * D); if (w < 4) return; gl.disable(gl.DEPTH_TEST); gl.viewport(x, y, w, h); pass++; VIEW = { VP: ID, eye: c.e }; bind(0, r.t); use('PLAIN'); if (!B.full) { var z = vbuf(6); [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (e, i) { z.put(i, e[0] * 2 - 1, e[1] * 2 - 1, 0, 0, 1, 0, 0, e[0], e[1], 1, 1, 1, 1); }); up('full', z); } dr('full'); gl.enable(gl.DEPTH_TEST); });
      S.calls = dc; pace();
    };
    /* parts that glow for the learner */
    /* S.act(gesture): 'welcome' 'start' 'left' 'right' 'proceed' 'stop' 'observe' 'pass' 'fail'. S.spotAt: which of the officer's places in the yard */
    S.hot = function (n) { S.hotn = n == null ? null : [].concat(n); };
    function glow(m, time) {
      if (!S.hotn) return; gl.enable(gl.BLEND); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); var u = use('TINT'); gl.uniform4f(u.tint, 1, 0.78, 0.12, 0.30 + 0.20 * Math.sin((time || 0) * 5));
      S.hotn.forEach(function (k) { var n = m.nodes[k]; if (!n || !n.part.on) return; if (!n.vb || n.gl !== gl || n.gen !== X.gen) { var c = 0; n.tri.forEach(function (t) { c += t[1].length; }); var v = vbuf(c), i = 0; n.tri.forEach(function (t) { for (var j = 0; j < t[1].length; j++) { var h = t[1][j] * 3; v.put(i++, t[0][h], t[0][h + 1], t[0][h + 2], 0, 1, 0, 0, 0, 0, 1, 1, 1, 1); } }); n.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, n.vb); gl.bufferData(gl.ARRAY_BUFFER, v.b, gl.STATIC_DRAW); n.vn = c; n.gl = gl; n.gen = X.gen; } attr(n.vb); gl.uniformMatrix4fv(u.M, false, here_(n.part.M)); gl.drawArrays(gl.TRIANGLES, 0, n.vn); dc++; });
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    S.has = function () { var G = S.G || {}, g = GM[course ? inside_() : '']; return { cockpit: !!g, vehicle: !!G.ext }; };
    S.reset = function () { S.yaw = 0; S.pitch = 0; S.zoom = 1; S.near = 1; };
    S.look = function (w) { S.yaw = w === 'left' ? -1.25 : w === 'right' ? 1.25 : w === 'back' ? PI : 0; };
    S.cluster = function (c) { S.panel('cluster', c); }; S.screen = function (c) { S.panel('screen', c); };

    /* ---- fingers on the dashboard ---- */
    /* the ray from the eye through a point of the screen (CSS pixels), in the space of the vehicle */
    function ray(x, y) { var f = S.fv, L = f[4], nx = x / S.r.width * 2 - 1, ny = 1 - y / S.r.height * 2, cx = nx * f[1] * f[0], cy = (ny - f[2]) / f[3] * f[0]; return [inv(S.M, S.eye), unit(inv(S.M, [L[0] * cx + L[1] * cy - L[2], L[4] * cx + L[5] * cy - L[6], L[8] * cx + L[9] * cy - L[10]], 1))]; }
    function toPart(pt, m, q, dir) { return pt.M && pt.M[15] ? inv(pt.M, dir ? [S.M[0] * q[0] + S.M[4] * q[1] + S.M[8] * q[2], S.M[1] * q[0] + S.M[5] * q[1] + S.M[9] * q[2], S.M[2] * q[0] + S.M[6] * q[1] + S.M[10] * q[2]] : xf(S.M, q), dir) : q; }
    function boxHit(o, d, lo, hi, g) { var a = 0, b = 1e9; for (var i = 0; i < 3; i++) { var k = 1 / (d[i] || 1e-9), t1 = (lo[i] - g - o[i]) * k, t2_ = (hi[i] + g - o[i]) * k; if (t1 > t2_) { var z = t1; t1 = t2_; t2_ = z; } a = Math.max(a, t1); b = Math.min(b, t2_); } return a <= b ? a : -1; }
    function triHit(o, d, P, I, best) { for (var i = 0; i < I.length; i += 3) { var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2], px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue; det = 1 / det; var tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2], u = (tx * px + ty * py + tz * pz) * det; if (u < 0 || u > 1) continue; var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * det; if (v < 0 || u + v > 1) continue; var t = (e2x * qx + e2y * qy + e2z * qz) * det; if (t > 0.02 && t < best) best = t; } return best; }
    /* how far the ray passes from the middle of a box: of two small buttons side by side the nearer one is meant */
    function off(o, d, lo, hi) { var a = (lo[0] + hi[0]) / 2 - o[0], b = (lo[1] + hi[1]) / 2 - o[1], c = (lo[2] + hi[2]) / 2 - o[2]; return Math.hypot(b * d[2] - c * d[1], c * d[0] - a * d[2], a * d[1] - b * d[0]); }
    /* name of the part of the inside under the finger, or null. The box finds candidates; the triangles decide, so that the dials can be touched between the spokes */
    S.pick = function (x, y) {
      var G = S.G, m = S.inside && G && G.inn; if (!m) return null; m = m.m; var r = ray(x, y), best = 1e9, near = 1e9, name = null, k; for (k in m.nodes) { var n = m.nodes[k]; if (!n.part.on || /lens|glass|windscreen|block/.test(k)) continue; var o = toPart(n.part, m, r[0]), d = toPart(n.part, m, r[1], 1), sm = Math.max(n.hi[0] - n.lo[0], n.hi[1] - n.lo[1], n.hi[2] - n.lo[2]) < 0.09, t = boxHit(o, d, n.lo, n.hi, sm ? 0.012 : 0.004); if (t < 0 || t > best + (sm ? 0.06 : 0.02)) continue; if (sm) { t = Math.max(0.02, t - 0.02); var far = off(o, d, n.lo, n.hi); if (near < 1e9 && Math.abs(t - best) < 0.06 ? far < near : t < best) { best = t; near = far; name = k; } continue; } { t = 1e9; for (var i = 0; i < n.tri.length; i++) t = triHit(o, d, n.tri[i][0], n.tri[i][1], t); } if (t < best) { best = t; near = 1e9; name = k; } } return name;
    };
    /* the place on the picture of the middle screen under the finger: [across, down], 0 to 1, or null */
    S.touch = function (x, y, all) {
      var G = S.G, m = S.inside && G && G.inn, n = m && m.m.nodes.screen, f = n && n.flat; if (!f) return null; var r = ray(x, y), o = toPart(n.part, m.m, r[0]), d = toPart(n.part, m.m, r[1], 1), w = dot(d, f.n); if (Math.abs(w) < 1e-6) return null; var t = dot(subt(f.o, o), f.n) / w; if (t <= 0) return null;
      var q = subt(add(o, mul(d, t)), f.o), a = dot(f.u, f.u), b = dot(f.u, f.v), c = dot(f.v, f.v), e = dot(q, f.u), g = dot(q, f.v), z = a * c - b * b, u = (c * e - b * g) / z, v = (a * g - b * e) / z; return !all && (u < -0.02 || v < -0.03 || u > 1.02 || v > 1.03) ? null : [u, v];
    };
    /* which of these places lies under the finger. l: [x, y, z, radius, name] in the measures of the part (a name of the model) */
    S.spot = function (x, y, part, l) { var G = S.G, m = S.inside && G && G.inn, n = m && m.m.nodes[part]; if (!n) return null; var r = ray(x, y), o = toPart(n.part, m.m, r[0]), d = unit(toPart(n.part, m.m, r[1], 1)), best = 1, k = null; l.forEach(function (q) { var e = subt(q, o), t = dot(e, d), a = len(subt(e, mul(d, t))) / q[3]; if (t > 0 && a < best) { best = a; k = q[4]; } }); return k; };
    /* the other way round: where a place of that picture is, CSS pixels */
    S.screenAt = function (u, v) { var G = S.G, m = S.inside && G && G.inn, n = m && m.m.nodes.screen, f = n && n.flat, z = S.vi; if (!f) return null; var q = xf(n.part.M && n.part.M[15] ? n.part.M : IM, add(add(f.o, mul(f.u, u)), mul(f.v, v))), w = z[3] * q[0] + z[7] * q[1] + z[11] * q[2] + z[15]; return w < 0.03 ? null : [((z[0] * q[0] + z[4] * q[1] + z[8] * q[2] + z[12]) / w * 0.5 + 0.5) * S.r.width, (0.5 - (z[1] * q[0] + z[5] * q[1] + z[9] * q[2] + z[13]) / w * 0.5) * S.r.height]; };
    /* where a part is on the screen now: {x, y, w, h} in CSS pixels, or null when it is not in sight */
    S.project = function (name) {
      var G = S.G, m = S.inside && G && G.inn, n = m && (m.m.nodes[name] || m.m.parts[name]); if (!n || n.lo[0] > n.hi[0]) return null; var pt = n.part || n, M = pt.M && pt.M[15] ? pt.M : S.M, x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, v = S.vi; for (var i = 0; i < 8; i++) { var q = xf(M, [i & 1 ? n.hi[0] : n.lo[0], i & 2 ? n.hi[1] : n.lo[1], i & 4 ? n.hi[2] : n.lo[2]]), w = v[3] * q[0] + v[7] * q[1] + v[11] * q[2] + v[15]; if (w < 0.03) return null; var x = ((v[0] * q[0] + v[4] * q[1] + v[8] * q[2] + v[12]) / w * 0.5 + 0.5) * S.r.width, y = (0.5 - (v[1] * q[0] + v[5] * q[1] + v[9] * q[2] + v[13]) / w * 0.5) * S.r.height; x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
      return x2 < 0 || y2 < 0 || x1 > S.r.width || y1 > S.r.height ? null : { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    };
    /* the same places in the space of the cockpit (x forwards, y up, z right, metres): the middle of a part as it stands now, or a place of the touch screen */
    S.place = function (name) { var G = S.G, m = S.inside && G && G.inn, n = m && (m.m.nodes[name] || m.m.parts[name]); if (!n || n.lo[0] > n.hi[0] || !S.M) return null; var pt = n.part || n, c = mul(add(n.lo, n.hi), 0.5); return pt.M && pt.M[15] ? inv(S.M, xf(pt.M, c)) : c; };
    S.placeOn = function (u, v) { var G = S.G, m = S.inside && G && G.inn, n = m && m.m.nodes.screen, f = n && n.flat; return f ? add(add(f.o, mul(f.u, u)), mul(f.v, v)) : null; };
    S.wheelAngle = wheelAngle; S.names = function () { var G = S.G, m = G && G.inn; return m ? Object.keys(m.m.nodes) : []; };
    /* a still picture right after S.ready: everything goes to the graphics card at once */
    S.jump = function () { cams.from = null; cams.t = 1; };
    S.still = function (s, o) { S.now = true; try { S.draw(s, o); } finally { S.now = false; } };
    /* screen position (CSS pixels) of a point on the ground */
    S.spot = function (x, y, up_) { if (!gl) { var q = S.f2; return q ? [q.ox + x * q.k, q.oy + y * q.k] : null; } var m = S.vp; if (!m) return null; var h = pl.H(x, y) + (up_ || 0), w = m[3] * x + m[7] * h + m[11] * y + m[15]; if (w < 0.2) return null; return [((m[0] * x + m[4] * h + m[8] * y + m[12]) / w * 0.5 + 0.5) * S.r.width, (0.5 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / w * 0.5) * S.r.height]; };
    /* no WebGL: the same ground from above */
    function flat(s, o) {
      var g = g2, d = S.d, W = cv.width / d, H = cv.height / d, k = Math.min(W, H) / (veh.L * 2.2 + 10) / S.zoom, ox = W / 2 - s.x * k, oy = H / 2 - s.y * k; S.f2 = { k: k, ox: ox, oy: oy }; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#7f8a52'; g.fillRect(0, 0, W, H); g.translate(ox, oy); g.scale(k, k); var b = course.yard ? course.yard.pad : course.view; g.fillStyle = '#96866c'; if (!course.streets) g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
      function ln(p, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
      if (course.streets) { course.streets.roads.forEach(function (R) { ln(R.p, 2 * course.streets.hw, '#6b6d70'); }); course.streets.nodes.forEach(function (N) { g.fillStyle = '#6b6d70'; g.fillRect(N.p[0] - 7, N.p[1] - 7, 14, 14); }); course.streets.stops.concat(course.streets.zebras).forEach(function (q) { g.fillStyle = '#fff'; var w = q.w || 2 * course.streets.hw, l = q.k ? 0.4 : 2; if (q.d % 2) g.fillRect(q.p[0] - w / 2, q.p[1] - l / 2, w, l); else g.fillRect(q.p[0] - l / 2, q.p[1] - w / 2, l, w); }); (o.npcs || []).forEach(function (n) { if (n.off || n.x > 9e4) return; if (n.k === 'ped') { g.fillStyle = '#e0a526'; g.beginPath(); g.arc(n.x, n.y, 0.4, 0, 7); g.fill(); return; } var b = window.Road.box(n); g.fillStyle = '#4f7fb5'; g.beginPath(); b.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.fill(); }); }
      function part_(c, on) {
        if (c.slope) { g.fillStyle = '#a69780'; var w = Math.abs(c.bars[0][1]); g.fillRect(0, -w, c.slope.end, 2 * w); } if (o.guide && on && c.zone) { var z = c.zone; g.fillStyle = 'rgba(255,205,40,.35)'; g.fillRect(z[0][0], z[0][1], z[2][0] - z[0][0], z[2][1] - z[0][1]); }
        (c.lines || []).forEach(function (l) { ln(l.p, l.k === 'sensor' ? 0.3 : 0.14, l.k === 'sensor' ? '#f0c419' : l.k === 'kerb' ? '#26282b' : '#fff'); }); if (c.wall) [-c.wall, c.wall].forEach(function (w) { ln([[0, w], [c.slope.end, w]], 0.2, '#26282b'); }); g.fillStyle = '#fff'; (c.bars || []).forEach(function (r) { g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); });
      }
      if (course.yard) { var Z = course.yard.site; Z.islands.forEach(function (q) { g.beginPath(); q.p.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fillStyle = q.k === 'pave' ? '#b99a72' : '#7f8a52'; g.fill(); g.strokeStyle = '#26282b'; g.lineWidth = 0.2; g.stroke(); }); Z.stations.forEach(function (q) { g.save(); g.translate(q.T.x, q.T.y); g.rotate(q.T.a); part_(q.c, false); g.restore(); }); if (active && S.T) { g.save(); g.translate(S.T.x, S.T.y); g.rotate(S.T.a); part_(active, true); g.restore(); } } else part_(course, true);
      (o.cones || course.cones || course.yard && course.yard.cones || []).forEach(function (p) { g.fillStyle = p.down ? '#b9a08f' : '#ee5a16'; g.beginPath(); g.arc(p.x != null ? p.x : p[0], p.x != null ? p.y : p[1], 0.18, 0, 7); g.fill(); }); if (o.guide && S.gp) ln(S.gp, 0.15, 'rgba(30,220,120,.8)');
      function veh_(x, y, h, v, col) { g.save(); g.translate(x, y); g.rotate(h); g.fillStyle = col; g.fillRect(-v.ro, -v.W / 2, v.L, v.W); g.fillStyle = '#1c2a36'; g.fillRect(v.wb * 0.75, -v.W * 0.4, v.L * 0.1, v.W * 0.8); g.restore(); }
      veh_(s.x, s.y, s.h, veh, o.hot ? '#ff3030' : PAINT[veh.id]); if (o.npc) veh_(o.npc.x, o.npc.y, o.npc.h, V().VEH.car, '#aab');
    }
    S.free = function () { if (gl) { var x = gl.getExtension('WEBGL_lose_context'); Object.keys(B).forEach(function (k) { if (B[k]) gl.deleteBuffer(B[k].b); }); lost = true; if (x) x.loseContext(); } course = null; };
    S.tris = function () { var n = 0; Object.keys(B).forEach(function (k) { if (B[k]) n += B[k].n / 3; }); Object.keys(GM).forEach(function (k) { n += GM[k].m.tris; }); return n; };
    return S;
  }
  window.Ground3D = { create: create, wheelAngle: wheelAngle, kit: { Mesh: Mesh, hex: hex, vbuf: vbuf, uvq: uvq, treeCards: treeCards, SIGN: SIGN, signShape: signShape, KIND: KIND_, CROWN: CROWN, SUN: SUN, tr: tr, rx: rx, ry: ry, rz: rz, mm: mm, basis: basis, add: add, mul: mul, unit: unit, xf: xf, person: person, COATS: COATS, placeRoad: placeRoad, kerb: kerb, strip: strip, flatRect: flatRect, arrow: arrow, officer: officer, col: { BLK: BLK, WHK: WHK, YEL: YEL, ROADP: ROADP, CONC: CONC, WHITE: WHITE, CHROME: CHROME }, HEDGE: HEDGE, TUFT: TUFT, model: model, here: here, own: own }  };
})();
