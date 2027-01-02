/* fleet.js: which vehicles stand and drive in the traffic of the Kigali drive (traffic.js), how large they are, their colours and shares, and which
   form of a model is drawn at what distance (ground3d.js). Models: tools/amategeko/models/vehicles_traffic.py and vehicles_far.py.
   The types only imitate what is common in Kigali; sizes are of our own designs, shares are an estimate. Nothing here is used by the examinations (vehicle.js, VEH).
     k: how it drives and what stands in until the model is here · L length, W width, wb wheel base, ro overhang behind the rear axle, m
     model: file with everything near · far: file with the simpler forms, when it is another one · w: share among the vehicles with four wheels · few: also on weak devices */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Fleet = T; })(function () {
  'use strict';
  var TYPES = {
    suv: { k: 'car', L: 4.50, W: 1.83, wb: 2.62, ro: 0.93, model: 'traffic-suv', w: 22, few: 1 },
    car: { k: 'car', L: 4.88, W: 1.83, wb: 2.80, ro: 1.13, model: 'car', far: 'traffic-far-car', w: 19, few: 1 },
    hatch: { k: 'car', L: 3.88, W: 1.69, wb: 2.46, ro: 0.62, model: 'traffic-hatch', w: 15 },
    wagon: { k: 'car', L: 4.85, W: 1.92, wb: 2.79, ro: 1.12, model: 'traffic-wagon', w: 12 },
    pickup: { k: 'car', L: 5.25, W: 1.83, wb: 3.05, ro: 1.24, model: 'traffic-pickup', w: 12, few: 1 },
    carrier: { k: 'car', L: 4.68, W: 1.74, wb: 2.83, ro: 0.98, model: 'traffic-carrier', w: 11 },
    lorry: { k: 'coaster', L: 5.90, W: 2.00, wb: 3.30, ro: 1.45, model: 'traffic-lorry', w: 9 },
    coaster: { k: 'coaster', L: 7.00, W: 2.05, wb: 3.95, ro: 1.80, model: 'coaster', far: 'traffic-far-coaster', w: 0, few: 1 },
    bus: { k: 'bus', L: 9.60, W: 2.45, wb: 5.10, ro: 2.60, model: 'bus', far: 'traffic-far-bus', w: 0 },
    /* the buses of the stations (terminal.js): the coaster with doors and seats, in the colours of its company */
    ptcoaster: { k: 'coaster', L: 7.00, W: 2.05, wb: 3.95, ro: 1.80, model: 'pt-coaster', far: 'traffic-far-coaster', w: 0, late: 1 },
    moto: { k: 'moto', L: 2.05, W: 0.75, wb: 1.35, ro: 0.35, model: 'traffic-moto', w: 0, few: 1 },
    bike: { k: 'cycle', L: 1.84, W: 0.62, wb: 1.10, ro: 0.37, model: 'traffic-bike', w: 0, few: 1 },
    /* the patrols of patrol.js: never part of the ordinary traffic. late: fetched only when the first one comes. kit: what makes the saloon a patrol car (vehicles_police.py) */
    police: { k: 'car', L: 4.88, W: 1.83, wb: 2.80, ro: 1.13, model: 'car', far: 'traffic-far-car', w: 0, late: 1, kit: 'police-kit' },
    pmoto: { k: 'moto', L: 2.25, W: 0.95, wb: 1.52, ro: 0.42, model: 'police-moto', w: 0, late: 1 }
  };
  /* paint as light (0 to 1, linear) and its share; the big ones keep their own white */
  var COATS = { white: [0.80, 0.81, 0.81, 30], silver: [0.45, 0.465, 0.48, 20], grey: [0.135, 0.145, 0.155, 14], black: [0.012, 0.013, 0.015, 11], blue: [0.014, 0.038, 0.115, 9], red: [0.135, 0.010, 0.012, 6], beige: [0.42, 0.355, 0.255, 6], green: [0.022, 0.060, 0.040, 4] };
  /* vest and helmets of the moto-taxis: colours only, no company */
  var VESTS = { red: [0.50, 0.022, 0.018, 45], gold: [0.72, 0.38, 0.02, 40], lime: [0.36, 0.62, 0.05, 15], plain: [0.045, 0.050, 0.062, 0] };
  /* paint of the motorcycles */
  var TANKS = [[0.30, 0.012, 0.014], [0.010, 0.011, 0.013], [0.012, 0.045, 0.24], [0.012, 0.012, 0.014]];
  /* bicycles: shirt and helmet, frame */
  var SHIRTS = [[0.10, 0.20, 0.42], [0.62, 0.62, 0.58], [0.42, 0.030, 0.028], [0.62, 0.36, 0.03], [0.05, 0.20, 0.09], [0.20, 0.21, 0.23]], FRAMES = [[0.012, 0.014, 0.018], [0.02, 0.045, 0.12], [0.20, 0.012, 0.014], [0.018, 0.075, 0.045]];
  /* a bicycle; only a few are on the road at a time (traffic.js), some carry jerrycans or a sack */
  function bike(rnd) { return { t: 'bike', model: TYPES.bike.model, dust: 0.2 + 0.6 * rnd(), c: Math.floor(rnd() * SHIRTS.length), pas: rnd() < 0.4 }; }
  /* the legs of the rider, seen from the side; metres from the rear axle on the ground, forward and up (tools/amategeko/models/vehicles_bike.py).
     ph: how far the crank has turned; foot 0..1: the foot of the kerb side is put on the road. Angles are from hanging straight down, forward is plus */
  var LEG = { hip: [0.205, 0.975], bb: [0.445, 0.290], crank: 0.170, thigh: 0.435, shin: 0.430, ankle: [-0.105, 0.098], down: [0.330, 0.112], z: 0.088, foot: 0.128, pedal: 0.072 };
  function legs(ph, right, foot) {
    var q = LEG, d = right ? -1 : 1, px = q.bb[0] + q.crank * Math.cos(ph) * d, py = q.bb[1] - q.crank * Math.sin(ph) * d, u = right ? foot : 0, x = (px + q.ankle[0]) * (1 - u) + q.down[0] * u, y = (py + q.ankle[1]) * (1 - u) + q.down[1] * u, dx = x - q.hip[0], dy = y - q.hip[1], D = Math.min(q.thigh + q.shin - 0.003, Math.sqrt(dx * dx + dy * dy));
    var a = Math.atan2(dx, -dy), b = Math.acos((q.thigh * q.thigh + D * D - q.shin * q.shin) / (2 * q.thigh * D)), t = a + b, kx = q.hip[0] + Math.sin(t) * q.thigh, ky = q.hip[1] - Math.cos(t) * q.thigh, s = Math.atan2(x - kx, ky - y); return { pedal: [px, py], knee: [kx, ky], ankle: [kx + Math.sin(s) * q.shin, ky - Math.cos(s) * q.shin], thigh: t, shin: s };
  }
  function draw(l, z) { var s = 0, k; for (k in l) s += +(l[k].w != null ? l[k].w : l[k][3]); z *= s; for (k in l) { z -= +(l[k].w != null ? l[k].w : l[k][3]); if (z < 0) return k; } return k; }
  /* the next vehicle for a road of class c (1 large .. 5 small) and width w. few: a weak device, which holds at most five full models */
  function pick(rnd, c, w, few) {
    var z = rnd(), t = z < 0.43 ? 'moto' : c <= 3 && z > 0.90 ? (z > 0.96 && w >= 6.4 ? 'bus' : 'coaster') : null, l = {}, id; if (t === 'bus' && few) t = 'coaster';
    if (!t) { for (id in TYPES) if (TYPES[id].w && (!few || TYPES[id].few)) l[id] = TYPES[id]; t = draw(l, rnd()); } var a = { t: t, model: TYPES[t].model, dust: 0.25 + 0.75 * rnd() };
    /* pas: what rides along. true: somebody behind the rider; 'case': a delivery rider with a box there; 'box': a lorry with a closed body, otherwise it has drop sides */
    if (t === 'moto') { a.c = draw(VESTS, rnd()); z = rnd(); a.pas = z < 0.5 || z > 0.86 && 'case'; if (a.pas === 'case') a.c = 'plain'; } else if (t === 'lorry') { z = rnd(); a.c = z < 0.7 ? 'white' : 'blue'; a.pas = z * 10 % 1 < 0.5 && 'box'; } else a.c = t === 'coaster' || t === 'bus' ? 'white' : draw(COATS, rnd()); return a;
  }
  /* which form: 0 near, 1 middle, 2 far; d metres from the eye */
  var MID = { high: 130, balanced: 90, low: 62, least: 42 };
  function form(d, level) { return d < (MID[level] || 62) ? 1 : 2; }
  function files(few) { var l = []; Object.keys(TYPES).forEach(function (k) { var t = TYPES[k]; if (few && !t.few || t.late) return; l.push([t.model]); if (t.far) l.push([t.far]); }); return l; }
  /* number plates: the sheet models/plates-own.webp has ten rows, every sign is taken from one of them (world_plates.py). id 0 is the learner, 1 to 199 the traffic, 200 to 999 parked cars */
  var CUT = [0, 145, 214, 278, 334, 401, 508].map(function (x) { return x / 508; });
  function number(id) { var n = (147 + id * 271) % 1000; return [0, (id * 3) % 10, n / 100 | 0, (n / 10 | 0) % 10, n % 10, (id * 7) % 10]; }
  function weak(level) { return level === 'low' || level === 'least'; }
  return { TYPES: TYPES, COATS: COATS, VESTS: VESTS, TANKS: TANKS, SHIRTS: SHIRTS, FRAMES: FRAMES, bike: bike, LEG: LEG, legs: legs, pick: pick, form: form, files: files, weak: weak, few: false, CUT: CUT, number: number };
});
