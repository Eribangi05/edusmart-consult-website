/* props3d.js: the loose things of the events on the way (events.js), drawn by ground3d.js: a cone, the warning triangle behind a broken-down vehicle, and the sign A.15 (road works)
   on a low stand. Small plain bodies, no pictures. x forward along the way, y up, z to the right; who comes along the way looks at their back side (-x).
     Props3D.meshes(up, cone)   makes them once     Props3D.parts(n)   what to draw for one of them */
(function () {
  'use strict';
  var RED = '#c8191f', WHITE = '#f1f1ec', BLACK = '#17181a', STEEL = '#8d949a';
  function meshes(up, cone) {
    var K = Ground3D.kit, M = K.Mesh, hex = K.hex, c = new M(); cone(c, 0, 0); up('ev_cone', c);
    /* a flat form given by its corners [right, up], seen from both sides */
    function flat(m, x, l, col, mat) { for (var i = 1; i < l.length - 1; i++) { var a = [x, l[0][1], l[0][0]], b = [x, l[i][1], l[i][0]], d = [x, l[i + 1][1], l[i + 1][0]]; m.tri(a, b, d, hex(col), mat || 0); m.tri(a, d, b, hex(col), mat || 0); } }
    /* a triangle that stands on y0, half width w, as a frame of the thickness t (share of its size) or full */
    function tri(w, y0) { var h = w * 1.732; return [[-w, y0], [w, y0], [0, y0 + h]]; }
    function inner(p, k) { var x = 0, y = (p[0][1] + p[1][1] + p[2][1]) / 3; return p.map(function (q) { return [x + (q[0] - x) * k, y + (q[1] - y) * k]; }); }
    function frame(m, x, p, k, col) { var q = inner(p, k); [0, 1, 2].forEach(function (i) { var j = (i + 1) % 3; flat(m, x, [p[i], p[j], q[j], q[i]], col); }); }
    var t = new M(), T = tri(0.23, 0.05); frame(t, 0, T, 0.68, RED); frame(t, -0.006, inner(T, 0.64), 0.72, '#e2571f'); t.box(-0.12, 0, -0.2, 0.12, 0.05, 0.2, hex(BLACK), 0); up('ev_triangle', t);
    var s = new M(), S = tri(0.48, 0.75), I = hex(STEEL); flat(s, 0.012, S, STEEL); flat(s, 0, S, RED); flat(s, -0.008, inner(S, 0.76), WHITE);
    [-0.3, 0.3].forEach(function (z) { s.tube([0.03, 0, z], [0.03, 0.95, z * 0.6], 0.018, I, 3, 6); s.box(-0.25, 0, z - 0.03, 0.3, 0.035, z + 0.03, I, 3); });
    /* the picture on it: somebody with a shovel, the heap, the stone (data/signs.json, A.15) */
    [[[-0.25, 0.86], [-0.04, 0.86], [-0.08, 0.89], [-0.15, 0.92], [-0.21, 0.89]], [[0.05, 0.86], [0.25, 0.86], [0.2, 0.91], [0.13, 0.945], [0.08, 0.9]], [[-0.13, 0.9], [-0.09, 0.9], [-0.055, 1.05], [-0.1, 1.06]], [[-0.03, 0.87], [0.01, 0.87], [0, 1.04], [-0.06, 1.05]],
      [[-0.1, 1.03], [-0.01, 1.03], [0.05, 1.16], [0.0, 1.2], [-0.06, 1.17]], [[0.01, 1.17], [0.045, 1.13], [0.085, 1.05], [0.06, 1.04]], [[-0.04, 1.06], [-0.045, 1.085], [0.155, 0.95], [0.14, 0.93]]].forEach(function (p) { flat(s, -0.014, p, BLACK); });
    var h = []; for (var i = 0; i < 9; i++) h.push([0.055 + 0.032 * Math.cos(i * 0.7), 1.215 + 0.032 * Math.sin(i * 0.7)]); flat(s, -0.014, h, BLACK); up('ev_works', s);
  }
  function parts(n) { var K = Ground3D.kit, a = n.tilt * n.tilt * 1.44; return [['ev_' + n.prop, n.down ? K.mm(K.tr(0, 0.15 * Math.sin(a), 0), K.rz(-a)) : null]]; }
  window.Props3D = { meshes: meshes, parts: parts };
})();
