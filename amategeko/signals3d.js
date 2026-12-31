/* signals3d.js: what is lit on the traffic lights of the Kigali drive: lamps, walking figures, the digits of the seconds, and the soft light round them.
   The posts themselves are assets/world/signals.glb (tools/amategeko/models/signals.py), whose lamps are dark glass. ground3d.js (sigs_, lit_) draws both.
   No logic here: which lamp is on, and how many seconds are left, stands in course.lamps:
     { id, x, y, h, k: 'post'|'arm'|'ped', side: 1|-1, on: 'red'|'amber'|'green'|'off', n: seconds or null, walk: true|false (ped) }
   h = heading of those who must obey; the lamps look against it. side 1: the arm reaches to the right of the way the lamps look, which is the LEFT of the
   driver who reads them (the usual one: post on the right edge, arm over the lane); -1 the other way. x, y = foot of the post.
     Signals3D.sheet()                          canvas with everything that can be lit, white on nothing; coloured by the corners
     Signals3D.quads(list, at, eye, wx, put)    corners of all that is lit now, seen from eye; returns how many */
(function () {
  'use strict';
  var RGB = { red: [1, 0.10, 0.07], amber: [1, 0.60, 0.06], green: [0.10, 1, 0.50] }, STEP = { red: 1, amber: 0, green: -1 }, W = 1024, H = 512;
  /* cells of the sheet: x, y, w, h */
  var CELL = { lamp: [0, 0, 256, 256], halo: [256, 0, 256, 256], stand: [512, 0, 256, 256], walk: [768, 0, 256, 256] }; for (var d = 0; d < 10; d++) CELL[d] = [d * 102, 256, 102, 256];
  /* which strokes make a digit: top, upper right, lower right, bottom, lower left, upper left, middle */
  var SEG = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
  function sheet() {
    var c = document.createElement('canvas'), g, i, r; c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    /* the points of the diodes: a little darker between them, so close by it is a field of points and far away one even light */
    function dots(x, y, w, h, s, k) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,' + k + ')'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; for (var b = y + s / 2, n = 0; b < y + h; b += s, n++) for (var a = x + s / 2; a < x + w; a += s) { g.beginPath(); g.arc(a, b, s * 0.36, 0, 7); g.fill(); } g.restore(); }
    g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); dots(0, 0, 256, 256, 17, 0.30);
    var q = g.createRadialGradient(384, 128, 0, 384, 128, 126); [[0, 1], [0.10, 0.72], [0.22, 0.36], [0.42, 0.13], [0.70, 0.03], [1, 0]].forEach(function (e) { q.addColorStop(e[0], 'rgba(255,255,255,' + e[1] + ')'); }); g.fillStyle = q; g.fillRect(256, 0, 256, 256); g.fillStyle = '#fff';
    function line(w, p) { g.lineWidth = w; g.beginPath(); p.forEach(function (e, n) { g[n ? 'lineTo' : 'moveTo'](e[0], e[1]); }); g.stroke(); }
    /* standing, seen from the front */
    g.beginPath(); g.arc(640, 40, 22, 0, 7); g.fill(); line(42, [[640, 94], [640, 144]]); line(17, [[612, 86], [604, 150]]); line(17, [[668, 86], [676, 150]]); line(21, [[628, 150], [627, 234]]); line(21, [[652, 150], [653, 234]]);
    /* walking */
    g.beginPath(); g.arc(902, 40, 22, 0, 7); g.fill(); line(38, [[898, 92], [892, 138]]); line(16, [[888, 88], [856, 116], [838, 146]]); line(16, [[908, 88], [932, 118], [954, 130]]); line(21, [[886, 146], [862, 190], [830, 230]]); line(21, [[898, 146], [926, 186], [938, 232]]);
    dots(512, 0, 512, 256, 14, 0.24);
    for (i = 0; i < 10; i++) { var x = i * 102 + 21, y = 256 + 20, w = 60, m = 108, S = SEG[i], P = [[x, y, x + w, y], [x + w, y, x + w, y + m], [x + w, y + m, x + w, y + 2 * m], [x, y + 2 * m, x + w, y + 2 * m], [x, y + m, x, y + 2 * m], [x, y, x, y + m], [x, y + m, x + w, y + m]]; P.forEach(function (e, n) { if (S.charAt(n) === '1') line(20, [[e[0], e[1]], [e[2], e[3]]]); }); }
    dots(0, 256, 1020, 256, 12, 0.22); return c;
  }
  /* 0 by day; how much light spreads in the air */
  function air(wx) { return !wx ? 0.30 : wx.dark ? 1.25 : wx.haze && wx.haze[1] > 0.02 ? 0.95 : 0.6; }
  var CORN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  function quads(list, at, eye, wx, put) {
    var n = 0, glow = air(wx);
    /* a square in the plane of the lamps. X: to the right of who looks */
    function quad(p, X, a, b, cell, c, al, k) { var C = CELL[cell]; CORN.forEach(function (e) { put(n++, p[0] + X[0] * a * e[0], p[1] + b * e[1], p[2] + X[2] * a * e[0], 0, 1, 0, 0, (C[0] + 1 + (e[0] + 1) / 2 * (C[2] - 2)) / W, (C[1] + 1 + (1 - e[1]) / 2 * (C[3] - 2)) / H, c[0] * k, c[1] * k, c[2] * k, al); }); }
    var soft = []; list.forEach(function (q) {
      var A = at[q.l.k] || at.post, l = q.l, f = [-Math.cos(l.h), 0, -Math.sin(l.h)], X = [f[2], 0, -f[0]], sd = l.side < 0 ? 1 : -1;
      if (f[0] * (eye[0] - q.x) + f[2] * (eye[2] - q.z) < 0.1) return;                                     /* from behind nothing is lit */
      function pos(x, up, side) { return [q.x + f[0] * x + X[0] * side * sd, q.y + up, q.z + f[2] * x + X[2] * side * sd]; }
      function shine(p, c, r, k) { var e = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], d = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) || 1, cs = Math.max(0, (e[0] * f[0] + e[2] * f[2]) / d), m = Math.min(0.35, d * 0.3) / d, R = Math.max(r, d * 0.0075); if (cs < 0.05) return; soft.push([[p[0] + e[0] * m, p[1] + e[1] * m, p[2] + e[2] * m], c, R, k * Math.min(1, cs * 1.6)]); }
      var on = l.on, c = RGB[on], t = c;
      if (l.k === 'ped') { on = l.on === 'off' ? 'off' : l.walk == null ? l.on === 'green' ? 'green' : 'red' : l.walk ? 'green' : 'red'; c = t = RGB[on]; if (c) { var z = A.ped[on === 'red' ? 0 : 1], p = pos(z[0], z[1], z[2]); quad(p, X, z[3], z[3], on === 'red' ? 'stand' : 'walk', c, 1, 1); shine(p, c, 0.42, 0.55 * glow); } }
      else if (c) A.heads.forEach(function (z) { var p = pos(z[0], z[1] + STEP[on] * z[4], z[2]); quad(p, X, z[3] * 1.02, z[3] * 1.02, 'lamp', c, 1, 1); shine(p, c, z[3] * 7, glow); shine(p, [1, on === 'red' ? 0.55 : 0.9, 0.45], z[3] * 1.7, 0.16 + 0.34 * glow); });
      if (t && l.n != null && isFinite(l.n) && l.n >= 0) {
        var s = String(Math.min(99, Math.ceil(l.n))); A.boxes.forEach(function (B) { var b = B[4], a = Math.min(B[3] / 2, b * 0.53); for (var i = 0; i < s.length; i++) { var o = (i - (s.length - 1) / 2) * a * 2, g = pos(B[0], B[1], B[2]); quad([g[0] + X[0] * o, g[1], g[2] + X[2] * o], X, a, b, s.charAt(i), t, 1, 1); } shine(pos(B[0], B[1], B[2]), t, b * 3, 0.10 * glow); });
      }
    });
    soft.forEach(function (q) { var p = q[0], e = [eye[0] - p[0], 0, eye[2] - p[2]], d = Math.sqrt(e[0] * e[0] + e[2] * e[2]) || 1; quad(p, [e[2] / d, 0, -e[0] / d], q[2], q[2], 'halo', q[1], 0, q[3]); }); return n;
  }
  window.Signals3D = { sheet: sheet, quads: quads, RGB: RGB, FAR: 260, MOST: 40 };
})();
