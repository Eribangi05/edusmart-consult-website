/* dashboards.js: what each vehicle has on its dashboard, and the numbers that the instruments and the touch screen share. No drawing here, so it can be tested in Node.
   A new vehicle needs one line in HAS; headunit.js (the touch screen), dashview.js (the close-up) and dashlearn.js (the exercises) read it from here.
     lines   the reversing camera: 1 fixed lines only, 2 also the way of the wheels      sens   distance sensors in the rear bumper
     clim    what the climate page offers                                                fitted  the screen was fitted afterwards on a foot (ground3d.js unit_)
     pages   pages that only such a vehicle has: terrain (slope, low range), doors (doors, lowering, air)      air, load: shown on the vehicle page
   The equipment is our own choice for the training, not the list of any make. */
(function () {
  'use strict';
  var V = typeof window !== 'undefined' && window.Vehicle || typeof require === 'function' && require('./vehicle.js');
  var HAS = {
    hatch: { lines: 1, sens: 0, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost', 'rdef'], pages: [] },
    car: { lines: 2, sens: 1, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost', 'rdef'], pages: [] },
    jeep: { lines: 2, sens: 1, clim: ['deg', 'fan', 'ac', 'auto', 'dir', 'rec', 'defrost', 'rdef'], pages: ['terrain'] },
    pickup: { lines: 1, sens: 1, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost'], pages: ['terrain'], load: 1 },
    coaster: { fitted: 1, lines: 1, sens: 1, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost'], pages: [], load: 1 },
    truck: { fitted: 1, lines: 1, sens: 1, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost'], pages: [], air: 1, load: 1 },
    bus: { fitted: 1, lines: 1, sens: 1, clim: ['deg', 'fan', 'ac', 'dir', 'rec', 'defrost'], pages: [], air: 1, load: 1 },
    busA: { lines: 1, sens: 1, clim: ['fan', 'dir', 'rec', 'defrost'], pages: ['doors'], air: 1, load: 1 },
    coachA: { lines: 2, sens: 1, clim: ['deg', 'fan', 'ac', 'auto', 'dir', 'rec', 'defrost'], pages: ['doors'], air: 1, load: 1 }
  };
  /* the small buttons that are part of the dashboard itself, and what each does (the same names as on the touch screen, headunit.js press).
     flat: on the sheet of the middle screen, metres to the right of its middle and up; at: in the cabin [x, y, z]; wheel: on the spokes, as they lie with the wheel straight; r: reach of a finger */
  var KEYS = {
    car: { flat: [[-0.1175, 0.047, 'p.home'], [-0.1175, 0.0245, 'p.set'], [-0.1175, 0.002, 'r.up'], [-0.1175, -0.0205, 'r.down'], [-0.1175, -0.049, 'r.go'], [0.1175, 0.047, 'p.clim'], [0.1175, 0.0245, 'c.defrost'], [0.1175, 0.002, 'r.next'], [0.1175, -0.0205, 'r.prev'], [0.1175, -0.049, 'o.cycle'],
      [-0.104, -0.122, 'c.deg.-', 0.024], [0.104, -0.122, 'c.deg.+', 0.024], [-0.0524, -0.14, 'c.step'], [-0.0262, -0.14, 'c.defrost'], [0, -0.14, 'c.ac'], [0.0262, -0.14, 'c.rdef'], [0.0524, -0.14, 'c.dir']],
      wheel: [[1.5099, 0.8658, -0.465, 'r.up'], [1.5016, 0.8472, -0.465, 'r.down'], [1.5067, 0.8561, -0.4752, 'r.prev'], [1.5047, 0.8569, -0.4549, 'r.next'], [1.5119, 0.8625, -0.4913, 'r.up'], [1.5054, 0.8479, -0.4913, 'r.down'], [1.5099, 0.8658, -0.255, 'page.-1'], [1.5016, 0.8472, -0.255, 'page.1'], [1.5047, 0.8569, -0.2651, 'page.-1'], [1.5067, 0.8561, -0.2448, 'page.1'], [1.5119, 0.8625, -0.2287, 'p.home'], [1.5054, 0.8479, -0.2287, 'p.car']] },
    hatch: { wheel: [[1.5191, 0.8601, -0.4915, 'r.down', 0.014], [1.5163, 0.863, -0.4628, 'r.up', 0.014], [1.5163, 0.863, -0.2572, 'r.prev', 0.014], [1.5191, 0.8601, -0.2285, 'r.next', 0.014]] },
    pickup: { wheel: [[1.5058, 0.8561, -0.4765, 'r.up', 0.014], [1.5007, 0.8448, -0.4765, 'r.down', 0.014], [1.5058, 0.8561, -0.2435, 'page.-1', 0.014], [1.5007, 0.8448, -0.2435, 'page.1', 0.014]] },
    big: { at: [[0.6845, -0.7457, 0.317, 'r.go', 0.016], [0.6845, -0.7457, 0.483, 'r.up', 0.016], [0.6857, -0.7634, 0.348, 'r.0'], [0.6857, -0.7634, 0.369, 'r.1'], [0.6857, -0.7634, 0.39, 'r.2'], [0.6857, -0.7634, 0.411, 'r.3'], [0.6857, -0.7634, 0.432, 'r.4'], [0.6857, -0.7634, 0.453, 'r.5'], [0.6765, -0.8054, 0.27, 'c.step', 0.016], [0.6765, -0.8054, 0.304, 'c.defrost', 0.016], [0.6765, -0.8054, 0.338, 'r.up', 0.016], [0.6765, -0.8054, 0.372, 'c.dir', 0.016], [0.6765, -0.8054, 0.406, 'c.rec', 0.016], [0.6765, -0.8054, 0.44, 'c.ac', 0.016], [0.6765, -0.8054, 0.474, 'r.prev', 0.016], [0.6765, -0.8054, 0.508, 'r.next', 0.016],
      [0.6879, -0.7444, 0.562, 'c.deg.+', 0.022], [0.6754, -0.8011, 0.562, 'c.deg.-', 0.022], [0.6941, -0.7535, -0.433, 'c.defrost', 0.023], [0.6941, -0.7535, -0.385, 'p.home', 0.023], [0.6941, -0.7535, -0.337, 'c.dir', 0.023], [0.6826, -0.8055, -0.433, 'c.step', 0.023], [0.6826, -0.8055, -0.385, 'c.deg.+', 0.023], [0.6826, -0.8055, -0.337, 'c.deg.-', 0.023]] }
  };
  function keysOf(v) { var b = v.id === 'auto' ? 'car' : String(v.id).replace(/A$/, ''); return KEYS[v.dnr ? '' : HAS[v.id] && HAS[v.id].fitted ? 'big' : b] || null; }
  function of(v) { if (!v || v.moto) return null; return HAS[v.id] || HAS[v.id === 'auto' ? 'car' : String(v.id).replace(/A$/, '')] || null; }
  /* degrees outside in each weather of air.js: our own round figures for Kigali, where it is mild all year */
  var OUT = { day: 26, morning: 18, cloud: 22, lightrain: 19, rain: 17, fog: 15, dusk: 22, night: 17, nightrain: 15 };
  function outside(wx) { return OUT[wx] == null ? 24 : OUT[wx]; }
  /* volts of the battery: charged while the engine runs, a little less with everything switched on; at rest it sinks with what is left on. Two batteries in a heavy vehicle: 24 V */
  function volts(s, C, lights) { var use = (lights ? 1 : 0) + (C.fog ? 0.5 : 0) + (C.fan || 0) * 0.3 + (C.rdef ? 0.8 : 0) + (C.wiper || 0) * 0.3, k = V.VEH[s.type].wb > 3.8 ? 2 : 1; return k * (s.on ? 14.2 - use * 0.08 : 12.6 - use * 0.14); }
  /* air for the brakes of the lorry and the bus with gears: shown, pumped by the engine and used by the brake pedal as it really moves (vehicle.js does this itself for the buses without a clutch) */
  function air(e, s, dt) { if (s.air != null) return s.air; var A = V.AIR, v = V.VEH[s.type]; if (!(of(v) || {}).air) return null; if (e.air == null) { e.air = A.start; e.foot = 0; } var b = s.brake || 0; e.air -= 0.30 * Math.max(0, b - e.foot); e.foot = b; if (s.on) e.air += A.fill * Math.min(2.2, V.rpm(s) / v.idle) * dt; return e.air = Math.max(0, Math.min(A.full, e.air)); }
  /* how far it is to what stands behind the bumper: [left, middle, right] in metres, null where nothing is within 2.5 m (long vehicles 4). r: the drive; solid things, other road users and cones */
  function behind(r, v) {
    var s = r.s, c = Math.cos(s.h), n = Math.sin(s.h), far = v.wb > 3.3 ? 4 : 2.5, w = v.W / 2 + 0.15, o = [null, null, null];
    function pt(x, y) { var dx = x - s.x, dy = y - s.y, a = -(dx * c + dy * n) - v.ro, b = -dx * n + dy * c; if (a < -0.3 || a > far || Math.abs(b) > w) return; var z = b < -w / 3 ? 0 : b > w / 3 ? 2 : 1; a = Math.max(0, a); if (o[z] == null || a < o[z]) o[z] = a; }
    function seg(p, q) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]), R = far + v.ro + 2; if (Math.min(p[0], q[0]) > s.x + R || Math.max(p[0], q[0]) < s.x - R || Math.min(p[1], q[1]) > s.y + R || Math.max(p[1], q[1]) < s.y - R) return; var m = Math.max(1, Math.ceil(l / 0.2)); for (var i = 0; i <= m; i++) pt(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m); }
    (r.c.solid || []).forEach(function (l) { l = l.p || l; for (var i = 0; i < l.length; i++) seg(l[i], l[(i + 1) % l.length]); });
    (r.cones || r.c.cones || []).forEach(function (q) { pt(q.x != null ? q.x : q[0], q.y != null ? q.y : q[1]); });
    (r.npcs || []).concat(r.npc ? [r.npc] : []).forEach(function (q) { if (q.off || q.go === false || Math.abs(q.x - s.x) + Math.abs(q.y - s.y) > 16 + v.ro) return; var z = q.veh || V.VEH[q.k] || q.cross == null && !q.fig && V.VEH.car, a = z && z.wb != null ? z : null; if (!a || q.k === 'ped') { [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].forEach(function (e) { pt(q.x + e[0], q.y + e[1]); }); return; } var C = Math.cos(q.h), N = Math.sin(q.h), f = a.fo != null ? a.fo : a.L - a.wb - a.ro, b = a.W / 2, P = [[-a.ro, -b], [a.wb + f, -b], [a.wb + f, b], [-a.ro, b]].map(function (e) { return [q.x + C * e[0] - N * e[1], q.y + N * e[0] + C * e[1]]; }); for (var i = 0; i < 4; i++) seg(P[i], P[(i + 1) % 4]); });
    return o;
  }
  /* seconds between two beeps for a distance; 0: one long tone */
  function beeps(d, v) { var k = v.wb > 3.3 ? 1.6 : 1; return d == null ? null : d < 0.35 * k ? 0 : d < 0.7 * k ? 0.16 : d < 1.2 * k ? 0.34 : d < 2 * k ? 0.7 : 1.1; }
  /* what the vehicle warns of now, most urgent first. X: {s, v, C, E, lights, dark, cond} . Every line has its reason in the state of the vehicle */
  var WARN = {
    air: ['Umwuka wa feri ni muke', 'Low brake air', 'Pression d’air basse'], hand: ['Feri y’intoki irafunze', 'Parking brake on', 'Frein de stationnement serré'], belt: ['Umukandara ntufunze', 'Seat belt not fastened', 'Ceinture non attachée'], hot: ['Moteri irashyushye cyane', 'Engine too hot', 'Moteur trop chaud'], door: ['Urugi rurafunguye', 'A door is open', 'Porte ouverte'],
    fuel: ['Lisansi ni nke', 'Low fuel', 'Carburant bas'], engine: ['Imodoka ikeneye gusanwa', 'The vehicle needs repair', 'Véhicule à réparer'], abs: ['ABS irakora: umuhanda uranyerera', 'ABS at work: slippery road', 'ABS actif : route glissante'], esc: ['Amapine aranyerera mu ikona', 'Tyres slipping in the bend', 'Pneus qui glissent en virage'], lamps: ['Nijoro: cana amatara', 'It is dark: lights on', 'Il fait nuit : allumez les feux'], off: ['Moteri irazimye: bateri n’amavuta', 'Engine off: battery and oil', 'Moteur arrêté : batterie et huile'], stop: ['Feri y’aho bahagarara', 'Stop brake on', 'Frein d’arrêt serré'], low: ['Vitesi nto (4L)', 'Low range (4L)', 'Gamme courte (4L)']
  };
  function warnings(X) {
    var s = X.s, e = X.E || {}, l = [], add = function (on, k, red) { if (on) l.push({ id: k, t: WARN[k], red: !!red }); }, a = s.air != null ? s.air : e.air; add(a != null && a < V.AIR.low, 'air', 1); add(s.hand, 'hand', 1); add(!s.belt && !X.v.moto, 'belt', 1); add(e.temp > 110, 'hot', 1); add(s.door > 0.02 || s.door2 > 0.02, 'door', 1); add(!s.on, 'off', 1);
    add(s.skid === 1, 'abs'); add(s.skid === 2, 'esc'); add(e.real ? e.low : e.fuel < 0.1, 'fuel'); add(X.cond != null && X.cond < 40, 'engine'); add(s.stopbrake, 'stop'); add(X.dark && !X.lights, 'lamps'); add(s.rng, 'low'); return l;
  }
  /* kept on the device: what the driver set, the kilometres of each vehicle, and the exercises that were done */
  var KEY = 'amg-dash', O = { bright: 4, mi: 0, cam: 1, lines: 2, park: 1, say: 1, keys: 1, odo: {}, mir: {}, done: {} };
  try { var q = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(O).forEach(function (k) { if (q[k] != null && typeof q[k] === typeof O[k]) O[k] = q[k]; }); } catch (e) { /* as new */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { /* only for now */ } }
  function setting(k, v) { O[k] = v; keep(); }
  var api = { HAS: HAS, KEYS: KEYS, keysOf: keysOf, of: of, outside: outside, volts: volts, air: air, behind: behind, beeps: beeps, WARN: WARN, warnings: warnings, opt: O, set: setting, keep: keep };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; if (typeof window !== 'undefined') window.Dashboards = api;
})();
