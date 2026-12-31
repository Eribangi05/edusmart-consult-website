/* air.js: the weather and the light of a free drive: day, rain, fog, night. The light itself is worked out in ground3d.js (WX) and was first
   made for the lessons (scene3d.js); here it follows the learner's own lamps. At night only what is lit can be seen, so the switch matters. */
(function () {
  'use strict';
  var KIND = [['day', ['Ku manywa', 'Day', 'Jour']], ['rain', ['Imvura', 'Rain', 'Pluie']], ['fog', ['Igihu', 'Fog', 'Brouillard']], ['night', ['Nijoro', 'Night', 'Nuit']]], OLD = {}, LAMPS = [], AT = null;
  /* what the picture needs now. s: the vehicle, v: its measures, C: the switches (cabin.js), on: headlamps, H: height of the ground */
  function light(kind, s, v, C, on, H) {
    if (!kind || kind === 'day' || !window.Scene3D) return null; var w = OLD[kind] || (OLD[kind] = Scene3D.weather({ wx: kind }, {})), c = Math.cos(s.h), n = Math.sin(s.h), f = v.wb + v.fo, x = s.x + c * f, y = s.y + n * f, fog = C && C.fog && s.on !== false;
    if (kind === 'rain') w.haze = [12, 0.0085, 0.96, 0.5]; w.street = 0; w.wp = [x, H(x, y) + (v.wb > 3 ? 0.9 : 0.72), y, on ? 58 : 20]; var g = H(x + c * 6, y + n * 6) - H(x, y); w.wd = [c, g / 6 - 0.055, n, on ? kind === 'night' ? 1.25 : 0.25 : fog ? 0.7 : C && C.light === 1 ? 0.22 : 0]; return w;
  }
  /* the lamps along the street, near the vehicle */
  function lamps(W, s) {
    if (AT && Math.abs(AT[0] - s.x) + Math.abs(AT[1] - s.y) < 12) return LAMPS; AT = [s.x, s.y]; LAMPS = []; var seen = {};
    for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var n = W.at(s.x + i * 90, s.y + j * 90); if (n < 0 || seen[n]) continue; seen[n] = 1; W.tile(n).th.forEach(function (q) { if (q.k !== 1 && q.k !== 2) return; var d = Math.abs(q.x - s.x) + Math.abs(q.y - s.y); if (d < 150) LAMPS.push({ q: q, d: d }); }); }
    LAMPS.sort(function (a, b) { return a.d - b.d; }); LAMPS.length = Math.min(LAMPS.length, 26); return LAMPS;
  }
  function halos(kind, W, s, v, npcs, lit) {
    if (kind !== 'night' && kind !== 'fog') return null; var o = [], night = kind === 'night', H = W.H;
    if (night) lamps(W, s).forEach(function (l) { var q = l.q, c = Math.cos(q.a), n = Math.sin(q.a), y = H(q.x, q.y); (q.k === 1 ? [-1, 1] : [-1]).forEach(function (k) { var r = k * 2.2, x = q.x - n * r, z = q.y + c * r; o.push({ p: [x, y + 9.05, z], r: 1.15, a: 0.85, c: [1, 0.80, 0.5] }); var g = H(x, z); o.push({ p: [x, g + 0.14, z], r: 8.5, w: 8.5, flat: 1, f: [1, 0, 0], a: 0.26, c: [1, 0.78, 0.46] }); }); });
    (npcs || []).forEach(function (n) {
      if (n.k === 'ped' || n.go === false || !n.lit && n.v == null) return; var q = window.Vehicle.VEH[n.k]; if (!q || n.x == null) return; var dx = n.x - s.x, dy = n.y - s.y; if (dx * dx + dy * dy > 12000) return; n.lit = true; if (n.parked) return;
      var c = Math.cos(n.h), i = Math.sin(n.h), vv = n.veh || q, f = vv.wb + (vv.fo != null ? vv.fo : vv.L - vv.wb - vv.ro), y = H(n.x, n.y), P = function (a, h, b) { return [n.x + c * a - i * b, y + h, n.y + i * a + c * b]; };
      (n.k === 'moto' ? [0] : [-vv.W * 0.36, vv.W * 0.36]).forEach(function (b) { o.push({ p: P(f + 0.05, 0.78, b), r: 0.7, a: 0.85 }, { p: P(-vv.ro - 0.05, 0.85, b), r: n.brake ? 0.5 : 0.28, a: 0.7, c: [1, 0.1, 0.06] }); }); if (night) o.push({ p: P(f + 6, 0.12, 0), r: 7, w: 3, flat: 1, f: [c, 0, i], a: 0.34 });
    });
    return o;
  }
  /* drops on the windscreen: a sheet over the picture. The wipers clear it; without them the view fills up. Returns how wet the glass is, 0 to 1 */
  function glass(A, kind, C, s, dt) { var w = A.wet || 0; if (kind !== 'rain') return A.wet = 0; w = Math.min(1, w + dt / 7 * (1 + Math.abs(s.v) / 12)); if (C && C.wiper && C.sw > 0.5 && !(A.sw > 0.5)) w *= 0.12; A.sw = C ? C.sw : 0; return A.wet = w; }
  function drops(cv, wet, t) {
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, i, r = function (n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }; g.clearRect(0, 0, W, H); if (wet < 0.02) return; var N = Math.round(150 * wet);
    for (i = 0; i < N; i++) { var a = t * 0.12 + r(i + 7), k = Math.floor(a), x = r(i * 3 + k * 17) * W, y = (r(i * 5 + k * 31) * 0.8 + (a - k) * 0.06) * H, R = (1.2 + r(i + 60) * 3.2) * W / 640; g.fillStyle = 'rgba(214,226,240,' + (0.10 + 0.16 * wet) + ')'; g.beginPath(); g.ellipse(x, y, R, R * 1.3, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.arc(x - R * 0.3, y - R * 0.45, R * 0.28, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,42,58,.22)'; g.lineWidth = Math.max(0.6, R * 0.16); g.beginPath(); g.arc(x, y + R * 0.12, R * 0.95, 0.3, 2.8); g.stroke(); }
  }
  window.Air = { KIND: KIND, light: light, halos: halos, glass: glass, drops: drops, reset: function () { AT = null; } };
})();
