/* air.js: the weather and the light of a free drive: morning, day, clouds, light and heavy rain, fog, evening, night. The light itself is worked out in ground3d.js (WX) and was first
   made for the lessons (scene3d.js); here it follows the learner's own lamps. At night only what is lit can be seen, so the switch matters. */
(function () {
  'use strict';
  var KIND = [['day', ['Ku manywa', 'Day', 'Jour']], ['morning', ['Mu gitondo', 'Morning', 'Matin']], ['cloud', ['Ibicu', 'Cloudy', 'Nuageux']], ['lightrain', ['Imvura nke', 'Light rain', 'Pluie fine']], ['rain', ['Imvura nyinshi', 'Heavy rain', 'Forte pluie']], ['fog', ['Igihu', 'Fog', 'Brouillard']], ['dusk', ['Umugoroba', 'Evening', 'Soir']], ['night', ['Nijoro', 'Night', 'Nuit']], ['nightrain', ['Imvura nijoro', 'Rain at night', 'Pluie la nuit']]], OLD = {}, LAMPS = [], AT = null;
  /* a quarter of an hour after sunset: blue light from the sky, a warm edge in the west, no shadows, lamps and shops on. Night: a town, so never quite black */
  var DUSK = { amb: [0.66, 0.66, 0.80], sun: [0.10, 0.07, 0.06], fogc: [0.43, 0.44, 0.53], haze: [30, 0.0030, 0.8, 0], sky: [1, 1, 1, 0], hills: [0.30, 0.31, 0.44, 0.34], cab: [0.55, 0.55, 0.62], cabsun: [0.05, 0.05, 0.05], face: 2, dusk: 1 }, NIGHT = { amb: [0.085, 0.105, 0.165], fogc: [0.060, 0.066, 0.098], haze: [30, 0.0045, 0.7, 0] };
  /* morning: warm sun through thin haze that lies in the valleys. Clouds: an even sky, soft light, no shadows, dry road */
  var MORN = { amb: [0.80, 0.84, 0.94], sun: [0.98, 0.80, 0.55], fogc: [0.87, 0.81, 0.73], haze: [45, 0.0026, 0.86, 0], sky: [1.02, 0.95, 0.86, 0.22], hills: [0.98, 0.90, 0.80, 0.40], cab: [0.92, 0.88, 0.84], cabsun: [0.9, 0.72, 0.5] }, CLOUD = { amb: [1.16, 1.12, 1.04], sun: [0.24, 0.24, 0.23], fogc: [0.77, 0.785, 0.80], haze: [30, 0.0034, 0.84, 0], sky: [0.88, 0.87, 0.85, 0.80], hills: [0.78, 0.82, 0.86, 0.36], cab: [0.86, 0.88, 0.92], cabsun: [0.16, 0.16, 0.16] };
  /* light rain: thin drops under an even sky, one sees further than in heavy rain, and the road is wet all the same */
  var DRIZZLE = { amb: [1.02, 1.01, 0.98], sun: [0.08, 0.08, 0.08], fogc: [0.72, 0.74, 0.765], haze: [20, 0.0052, 0.9, 0.35], sky: [0.80, 0.80, 0.80, 0.90], hills: [0.72, 0.76, 0.80, 0.46], cab: [0.78, 0.80, 0.84], cabsun: [0.08, 0.08, 0.08], rain: 0.4 };
  /* what the picture needs now. s: the vehicle, v: its measures, C: the switches (cabin.js), on: headlamps, H: height of the ground */
  function light(kind, s, v, C, on, H) {
    if (!kind || kind === 'day' || !window.Scene3D) return null; var w = OLD[kind] || (OLD[kind] = kind === 'morning' || kind === 'cloud' ? Object.assign(Scene3D.weather({ wx: 'rain' }, {}), kind === 'cloud' ? CLOUD : MORN) : kind === 'lightrain' ? Object.assign(Scene3D.weather({ wx: 'rain' }, {}), DRIZZLE) : kind === 'dusk' ? Object.assign(Scene3D.weather({ wx: 'night' }, {}), DUSK) : kind === 'night' || kind === 'nightrain' ? Object.assign(Scene3D.weather({ wx: 'night' }, {}), NIGHT, kind === 'nightrain' ? { haze: [14, 0.0085, 0.8, 0.5] } : {}) : Scene3D.weather({ wx: kind }, {})), c = Math.cos(s.h), n = Math.sin(s.h), f = v.wb + v.fo, x = s.x + c * f, y = s.y + n * f, fog = C && C.fog && s.on !== false;
    if (kind === 'rain') w.haze = [12, 0.0085, 0.96, 0.5]; w.street = 0; w.wp = [x, H(x, y) + (v.wb > 3 ? 0.9 : 0.72), y, on ? C && C.high ? 110 : 58 : 20]; var g = H(x + c * 6, y + n * 6) - H(x, y); w.wd = [c, g / 6 - (on && C && C.high ? 0.022 : 0.055), n, on ? (C && C.high ? 1.5 : 1) * (/^night/.test(kind) ? 1.25 : kind === 'dusk' ? 0.8 : 0.25) : fog ? 0.7 : C && C.light === 1 ? 0.22 : 0]; return w;
  }
  /* the lamps along the street, near the vehicle */
  function lamps(W, s) {
    if (AT && Math.abs(AT[0] - s.x) + Math.abs(AT[1] - s.y) < 12) return LAMPS; AT = [s.x, s.y]; LAMPS = []; var seen = {};
    for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var n = W.at(s.x + i * 90, s.y + j * 90); if (n < 0 || seen[n]) continue; seen[n] = 1; W.tile(n).th.forEach(function (q) { if (q.k !== 1 && q.k !== 2) return; var d = Math.abs(q.x - s.x) + Math.abs(q.y - s.y); if (d < 150) LAMPS.push({ q: q, d: d }); }); }
    LAMPS.sort(function (a, b) { return a.d - b.d; }); LAMPS.length = Math.min(LAMPS.length, 26); return LAMPS;
  }
  function halos(kind, W, s, v, npcs, lit) {
    if (kind !== 'night' && kind !== 'nightrain' && kind !== 'fog' && kind !== 'dusk') return null; var o = [], night = kind !== 'fog', H = W.H;
    if (night) lamps(W, s).forEach(function (l) { var q = l.q, c = Math.cos(q.a), n = Math.sin(q.a), y = H(q.x, q.y); (q.k === 1 ? [-1, 1] : [-1]).forEach(function (k) { var r = k * 2.2, x = q.x - n * r, z = q.y + c * r; o.push({ p: [x, y + 9.05, z], r: 1.25, a: 0.9, c: [1, 0.82, 0.55] }); }); });
    if (night && window.Lots) Lots.FUEL.forEach(function (f) { if (Math.abs(f[0] - s.x) + Math.abs(f[1] - s.y) > 260) return; var c = Math.cos(f[2]), n = Math.sin(f[2]), y = Math.max(H(f[0], f[1]), H(f[0] + c * 5, f[1] + n * 5), H(f[0] - c * 5, f[1] - n * 5)) + 4.4; [[-3.6, -1.8], [-3.6, 1.8], [0, 0], [3.6, -1.8], [3.6, 1.8]].forEach(function (d) { o.push({ p: [f[0] + c * d[0] - n * d[1], y, f[1] + n * d[0] + c * d[1]], r: 0.8, a: 0.9, c: [0.95, 0.97, 1] }); }); });       /* lamps under the canopy of a petrol station */
    (npcs || []).forEach(function (n) {
      if (n.k === 'ped' || n.go === false || !n.lit && n.v == null) return; var q = window.Vehicle.VEH[n.k] || n.t && n.veh, small = n.k === 'cycle' ? 0.45 : 1; if (!q || n.x == null) return; var dx = n.x - s.x, dy = n.y - s.y; if (dx * dx + dy * dy > 12000) return; n.lit = true; if (n.parked) return;
      var c = Math.cos(n.h), i = Math.sin(n.h), vv = n.veh || q, f = vv.wb + (vv.fo != null ? vv.fo : vv.L - vv.wb - vv.ro), y = H(n.x, n.y), P = function (a, h, b) { return [n.x + c * a - i * b, y + h, n.y + i * a + c * b]; };
      (n.k === 'moto' || small < 1 ? [0] : [-vv.W * 0.36, vv.W * 0.36]).forEach(function (b) { o.push({ p: P(f + 0.05, 0.78, b), r: 0.7 * small, a: 0.85 }, { p: P(-vv.ro - 0.05, 0.85, b), r: n.brake && small === 1 ? 0.5 : 0.28 * (small + 0.2) / 1.2, a: 0.7, c: [1, 0.1, 0.06] }); }); if (night && small === 1) o.push({ p: P(f + 6, 0.12, 0), r: 7, w: 3, flat: 1, f: [c, 0, i], a: 0.34 });
    });
    return o;
  }
  /* water on the glass of the vehicle; ground3d.js draws it there (RAIN). Kept here, in seconds of driving: P how many sweeps the wipers have made since
     they were last switched on, rest how long they have stood since, old how wet it was before that, run how far the drops have run down the glass (at
     speed the wind pushes them up). Returns how wet the driver's view is, 0 to 1 */
  function glass(A, kind, C, s, dt) {
    if (kind !== 'rain' && kind !== 'nightrain' && kind !== 'lightrain' && !(C && C.wash > 0)) { A.P = 0; A.wet = 0; A.old = null; return 0; }       /* dry, unless the washer is spraying */ if (A.old == null) { A.old = 2; A.P = A.rest = A.run = A.w = A.t = 0; }
    var w = C && C.m && C.m.w || 0, d = w - A.w, sp = C && C.wiper === 2 ? 1.25 : 0.75, g = dt * (kind === 'lightrain' ? 0.4 : 1);       /* light rain: the glass takes longer to fill */ if (d < -1e-6) d += 1; A.w = w; A.t += dt;
    if (d > 0) { if (A.rest > 0) { A.old = A.P > 0 ? A.rest : A.old + A.rest; A.P = A.rest = 0; } A.P += d; A.old += g; A.sp = sp; } else A.rest += g;
    A.up = Math.abs(s.v) > 10; A.run += dt * Math.max(-0.10, 0.045 - Math.abs(s.v) * 0.0045);
    return A.wet = Math.min(1, (A.P > 0.5 ? (d > 0 ? 0.7 : 0.3 + A.rest) : A.old + A.rest) / 7);
  }
  window.Air = { KIND: KIND, light: light, halos: halos, glass: glass, reset: function () { AT = null; } };
})();
