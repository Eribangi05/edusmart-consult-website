/* vehicle.js: a small, honest model of a vehicle (engine, clutch, gears, brakes, steering, slope)
   and of the parts of the Busanza ground. No drawing here, so it can be tested in Node.
   Metres, seconds, radians. x to the right, y down the screen, heading 0 = +x, + = clockwise = right.
   Course sizes come from data/practical-exam.json (the official booklet). Vehicle sizes are typical
   ones, not official: the booklet does not give any. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Vehicle = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PI = Math.PI, G = 9.81, RPM = 60 / (2 * PI);
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }

  /* k: engine turns per minute for each metre per second, by gear. ro/fo: overhang behind and in front of the axles. */
  var VEH = {
    car: { L: 4.88, W: 1.83, wb: 2.8, ro: 1.13, max: 40, k: [0, 486, 280, 190, 140, 112], kr: 470, m: 1100, T: 112, I: 0.16, idle: 800, red: 6000, brk: 7.2, low: 1, move: 1 },
    auto: { L: 4.88, W: 1.83, wb: 2.8, ro: 1.13, max: 40, auto: 1, m: 1150, T: 115, idle: 750, red: 6000, brk: 7.2, low: 'D', move: 'D' },
    truck: { L: 8.5, W: 2.4, wb: 4.9, ro: 2.2, max: 42, k: [0, 1660, 1240, 930, 692, 516, 386, 288, 215], kr: 1000, m: 9000, T: 720, I: 1.6, idle: 600, red: 2400, brk: 6, low: 7, move: 5, road: [0, 900, 640, 460, 330, 235, 168, 118, 84] },
    coaster: { L: 7, W: 2.05, wb: 3.95, ro: 1.8, max: 41, k: [0, 520, 290, 180, 125, 95], kr: 500, m: 4500, T: 340, I: 0.5, idle: 700, red: 3600, brk: 6.4, low: 2, move: 1 },
    bus: { L: 9.6, W: 2.45, wb: 5.1, ro: 2.6, max: 43, k: [0, 560, 330, 205, 140, 105, 85], kr: 560, m: 10000, T: 800, I: 1.8, idle: 650, red: 2500, brk: 6, low: 2, move: 1 },
    /* the other vehicles of category B: own weight, engine, gears and size (cabin.js). Our own figures for such a kind of vehicle, not those of a make. low4: a second, shorter set of gears */
    jeep: { L: 4.95, W: 1.94, wb: 2.85, ro: 1.10, max: 37, k: [0, 455, 245, 152, 100, 84], kr: 430, m: 2250, T: 285, I: 0.34, idle: 750, red: 4400, brk: 6.6, low: 1, move: 1, low4: 2.4, cab: 'cockpit-jeep', body: 'jeep' },
    hatch: { L: 3.95, W: 1.70, wb: 2.51, ro: 0.66, max: 41, k: [0, 540, 300, 200, 150, 122], kr: 520, m: 960, T: 92, I: 0.13, idle: 800, red: 6200, brk: 7.4, low: 1, move: 1, cab: 'cockpit-hatch', body: 'hatch' },
    pickup: { L: 5.30, W: 1.86, wb: 3.0, ro: 1.35, max: 36, k: [0, 440, 240, 150, 105, 86], kr: 420, m: 2050, T: 270, I: 0.32, idle: 750, red: 4400, brk: 6.6, low: 1, move: 1, low4: 2.4, cab: 'cockpit-pickup', body: 'pickup' },
    moto: { L: 2.05, W: 0.75, wb: 1.35, ro: 0.35, max: 40, moto: 1, k: [0, 900, 560, 420, 340, 290], kr: 0, m: 210, T: 13, I: 0.02, idle: 1300, red: 9000, brk: 7.6, low: 1, move: 1 }
  };
  ['jeep', 'hatch', 'pickup'].forEach(function (k) { var a = {}, b = VEH[k]; Object.keys(b).forEach(function (q) { a[q] = b[q]; }); delete a.k; delete a.kr; delete a.I; a.auto = 1; a.low = a.move = 'D'; a.pull = k === 'hatch' ? 1 : 0.88; VEH[k + 'A'] = a; });
  /* the two buses with a cockpit of their own (docs/amategeko-vehicles-fuel.md): an automatic gearbox with the buttons D, N and R and no P, doors, air for the brakes.
     busA: city bus, coachA: intercity bus with a retarder. ak: turns of the engine for each metre per second in the gears the box chooses by itself. The bus of the examination (bus) stays as it was */
  [['busA', 'cockpit-city', 0.33, [0, 560, 330, 205, 140, 105, 85]], ['coachA', 'cockpit-coach', 0.35, [0, 520, 300, 185, 125, 92, 72]]].forEach(function (q) { var a = {}, b = VEH.bus; Object.keys(b).forEach(function (k) { a[k] = b[k]; }); delete a.k; a.auto = a.dnr = 1; a.low = a.move = 'D'; a.cab = q[1]; a.body = q[0] === 'busA' ? 'bus-city' : 'bus-coach'; a.pull = q[2]; a.ak = q[3]; if (q[0] === 'coachA') { a.ret = 3; a.m = 12500; } VEH[q[0]] = a; });
  /* air for the brakes and the doors, in bar. Our own round figures for such a system, not those of a make: the pump stops at 10, the lamp lights under 5.5, under 4.5 the spring brakes hold the wheels */
  var AIR = { full: 10, start: 9, low: 5.5, spring: 4.5, fill: 0.11 };
  Object.keys(VEH).forEach(function (k) { var v = VEH[k]; v.id = k; v.fo = v.L - v.wb - v.ro; v.rmin = v.wb / Math.tan(v.max * PI / 180); });
  var OF = { A: 'moto', B: 'car', BA: 'auto', C: 'truck', D: 'coaster', D1: 'bus' };

  /* ---------- the vehicle ---------- */
  function make(type, o) {
    var v = VEH[type], s = { type: type, v: 0, w: 0, x: 0, y: 0, h: 0, gear: v.dnr ? 'N' : v.auto ? 'P' : 0, clutch: 0, gas: 0, brake: 0, hand: v.moto ? 0 : 1,
      on: false, steer: 0, steerT: 0, left: false, right: false, haz: false, belt: !!v.moto, foot: !!v.moto, footT: 0, ev: [], a: 0, odo: 0, easy: false, slip: 0, front: 0, rear: 0, jolt: 0 };
    if (v.dnr) { s.air = AIR.start; s.door = s.door2 = s.kneel = s.stopbrake = s.cabinlight = s.retard = 0; }
    for (var k in (o || {})) s[k] = o[k];
    if (s.on) s.w = v.idle / RPM;
    return s;
  }
  /* a motorcycle has two brakes: the lever for the front wheel does more than the pedal for the rear wheel, and both together stop best.
     s.brake is what they do together: 0 to 1 of the full braking of the vehicle. */
  function brakes(s, f, r) { s.front = clamp(f, 0, 1); s.rear = clamp(r, 0, 1); s.brake = Math.min(1, s.front * 0.6 + s.rear * 0.45); }
  function bite(c) { var e = clamp((0.72 - c) / 0.45, 0, 1); return e * e * (3 - 2 * e); }
  /* s.road: on the open road the lorry uses the long gears of its second group; on the examination ground it keeps the short ones it was set up with */
  function gears(s) { var v = VEH[s.type]; return s.road && v.road || v.k; }
  function ratio(s) { var v = VEH[s.type], q = s.rng && v.low4 || 1; return (s.gear === 'R' ? -v.kr : gears(s)[s.gear] || 0) * q / RPM; }
  function rpm(s) { return s.on ? Math.max(0, s.w * RPM) : 0; }
  function kmh(s) { return Math.abs(s.v) * 3.6; }
  function creep(s) { var v = VEH[s.type]; if (v.auto) return 1.7; var k = s.gear === 'R' ? v.kr : gears(s)[s.gear || (s.road && v.road ? 2 : v.move)]; return v.idle / k / (s.rng && v.low4 || 1); }

  function engine(s, on) {
    var v = VEH[s.type];
    if (!on) { s.on = false; s.w = 0; return true; }
    if (s.on) return true;
    if (s.dry) { s.ev.push(s.dry === 'fill' ? 'filling' : 'nofuel'); return false; }        /* an empty tank, or fuel is flowing in (fuel-view.js) */
    if (v.auto ? (s.gear !== 'P' && s.gear !== 'N') : (s.gear !== 0 && s.clutch < 0.7 && !s.easy)) { s.ev.push(v.dnr ? 'nostartN' : v.auto ? 'nostartA' : 'nostart'); return false; }
    s.on = true; s.w = v.idle / RPM; s.ev.push('started'); return true;
  }
  function shift(s, g) {
    var v = VEH[s.type];
    if (g === s.gear) return true;
    if (v.dnr && g === 'P') return false;
    if (v.auto) {
      if ((s.gear === 'P' || s.gear === 'N') && g !== 'P' && g !== 'N' && s.brake < 0.2) { s.ev.push('needbrake'); return false; }
      if ((g === 'P' || g === 'R' && s.v > 0 || g === 'D' && s.v < 0) && Math.abs(s.v) > 0.4) { s.ev.push('stopfirst'); return false; }
    } else {
      if (g === 'R' && !v.kr) return false;
      if (g !== 0 && s.clutch < 0.7 && !s.easy) { s.ev.push('grind'); return false; }
      if (g === 'R' && Math.abs(s.v) > 0.4 || g !== 0 && g !== 'R' && s.v < -0.4) { s.ev.push('stopfirst'); return false; }
      if (s.easy) { s.clutch = 1; s.cut = 0.35; }
    }
    s.gear = g; s.ev.push('gear'); return true;
  }

  /* a bus: why it may not move now. 'door' an open door, 'kneel' lowered at the kerb, 'stop' the stop brake is on, 'air' too little air; null when it is free */
  function held(s) { return !VEH[s.type].dnr ? null : s.door > 0.02 || s.door2 > 0.02 ? 'door' : s.kneel > 0.05 ? 'kneel' : s.stopbrake ? 'stop' : s.spring ? 'air' : null; }
  function bus(s, dt) {
    var b = s.brake || 0, was = s.was || [b, s.door, s.door2, s.kneel, s.hand], up = function (a, c) { return Math.max(0, (a || 0) - (c || 0)); };
    s.air -= 0.30 * up(b, was[0]) + 0.10 * (Math.abs(s.door - was[1]) + Math.abs(s.door2 - was[2])) + 0.35 * up(was[3], s.kneel) + (was[4] && !s.hand ? 0.25 : 0); s.was = [b, s.door, s.door2, s.kneel, s.hand];
    if (s.on) s.air += AIR.fill * Math.min(2.2, s.w * RPM / VEH[s.type].idle) * dt; s.air = clamp(s.air, 0, AIR.full);
    if (s.air < AIR.low) { if (!s.aired && s.on) { s.aired = 1; s.ev.push('air.low'); } } else if (s.air > AIR.low + 0.5) s.aired = 0;
    if (s.air < AIR.spring) s.spring = 1; else if (s.air > AIR.low) s.spring = 0;
    var h = held(s); if (h && s.gas > 0.25 && s.on && s.gear !== 'N') { if (!s.told) { s.told = 1; s.ev.push('held.' + h); } } else if (s.gas < 0.1) s.told = 0;
  }
  /* n people on board. 68 kg each is our own round figure; s.cargo: kilograms of luggage */
  function people(s, n) { s.aboard = n; s.load = (s.cargo || 0) + 68 * n; return s.load; }

  /* s.load: kilograms carried. The same engine has to move more, so it pulls away and climbs more slowly, and the brakes need a longer way. Without a load nothing changes */
  function sub(s, dt, gx, gy) {
    var v = VEH[s.type], dir = s.v >= 0 ? 1 : -1, F, tc = 0, lm = s.load ? v.m / (v.m + s.load) : 1, lb = 0.6 + 0.4 * lm;
    var grade = s.up = gx * Math.cos(s.h) + gy * Math.sin(s.h);          /* + = uphill in the direction of the bonnet */
    if (v.auto) {
      var sg = s.gear === 'D' ? 1 : s.gear === 'R' ? -1 : 0, sp = s.v * sg, lo = s.rng && v.low4 || 1;
      F = 0;
      if (s.on && sg && !(v.dnr && held(s))) F = sg * (s.gas * 4.4 * (v.pull || 1) * (lo > 1 ? 1.6 : 1) * clamp(1.25 - sp * lo / 28, lo > 1 ? 0 : 0.2, 1) * (v.ak ? 1 + 0.5 * Math.max(0, 1 - sp / 9) : 1) + clamp((1.75 - sp) * 0.75, v.ak && s.gas > 0.05 ? 0 : -0.5, 0.75) * (s.gas > 0.05 ? 1 : 1));
      var tw = s.on ? (v.idle + s.gas * 2400 + Math.max(0, sp) * 95) / RPM : 0;
      if (v.ak && s.on) { var ag = s.ag || 1, rv = (sg < 0 ? v.kr : v.ak[ag]) * Math.max(0, sp); if (sg < 1) ag = 1; else if (rv > 1500 + s.gas * 500 && ag < v.ak.length - 1) ag++; else if (rv < 850 && ag > 1) ag--; s.ag = ag; tw = Math.max(v.idle + s.gas * (sg ? 450 : 1300), (sg < 0 ? v.kr : sg ? v.ak[ag] : 0) * Math.max(0, sp)) / RPM; }
      s.w += (tw - s.w) * Math.min(1, dt * 5);
    } else {
      var r = ratio(s), e = r ? bite(s.clutch) : 0, vis = v.I / dt * 0.25;
      s.slip = r ? s.w - s.v * r : 0;
      if (s.on || e > 0) tc = clamp(s.slip * vis, -1.7 * v.T * e, 1.7 * v.T * e);
      if (s.on) {
        var wi = v.idle / RPM, n = s.w / (v.red / RPM);
        var te = s.gas * v.T * (n > 1 ? 0 : clamp(0.75 + n * 0.9 - n * n * 0.75, 0.4, 1)) + clamp((wi * 1.02 - s.w) / wi * 3, 0, 0.24) * v.T - 0.07 * v.T * (0.4 + s.w / wi * 0.35);
        s.w += (te - tc) / v.I * dt;
        if (s.w < wi * 0.45) { s.on = false; s.w = 0; s.ev.push('stall'); }
      } else { s.w = 0; if (e > 0) tc = clamp(-s.v * r * vis, -0.35 * v.T * e, 0.35 * v.T * e); }
      F = tc * r / v.m;
    }
    var drive = F * lm - G * grade / Math.sqrt(1 + grade * grade);
    /* a wet road (s.wet, 0 or 1): the tyres hold about 0.6 of what they hold on a dry one, so strong braking and fast bends gain nothing more */
    var grip = s.wet ? 1 - 0.4 * s.wet : 1; if (s.wet) drive = clamp(drive, -5.2 * grip - G, 5.2 * grip + G); s.skid = s.wet && Math.abs(s.v) > 1 && s.brake > grip + 0.02 ? 1 : 0;
    var hold = 0.13 + Math.min(s.brake, grip) * v.brk * lb + (s.hand ? 3.6 * lb : 0) + (v.auto && s.gear === 'P' ? 6 : 0);
    if (v.dnr) { if (held(s)) hold += 3.6 * lb; s.retOn = s.retard && s.on && s.gas < 0.05 && s.gear === 'D' && s.v > 1.5 ? 1 : 0; if (s.retOn) hold += 0.28 * s.retard * Math.min(1, s.v / 6) * lm * grip; }
    var drag = 0.0009 * s.v * s.v * lm;
    if (Math.abs(s.v) < 0.02 && Math.abs(drive) <= hold) { s.v = 0; s.a = 0; }
    else {
      var d = Math.abs(s.v) < 0.02 ? (drive > 0 ? 1 : -1) : dir;
      var a = drive - d * (hold + drag), nv = s.v + a * dt;
      if (s.v !== 0 && nv * s.v < 0 && Math.abs(drive) <= hold) nv = 0;
      s.a = a; s.v = nv;
    }
    var rate = (v.moto ? 2.6 : 1.7) * dt; s.steer += clamp(s.steerT - s.steer, -rate, rate);
    var ds = s.v * dt; s.x += Math.cos(s.h) * ds; s.y += Math.sin(s.h) * ds; s.odo += Math.abs(ds);
    var bend = Math.tan(s.steer * v.max * PI / 180) / v.wb; if (s.wet && s.v * s.v * Math.abs(bend) > 7.5 * grip) { bend = (bend > 0 ? 1 : -1) * 7.5 * grip / (s.v * s.v); s.skid = 2; }
    s.h = norm(s.h + ds * bend);
  }
  function step(s, dt, grade) {
    var v = VEH[s.type];
    if (s.easy && !v.auto) {                                       /* optional help: the app works the clutch */
      if (s.cut > 0) s.cut -= dt;
      var cr = s.gear ? creep(s) : 1, want = s.cut > 0 || !s.gear || Math.abs(s.v) < cr * 0.75 && s.gas < 0.05 || s.brake > 0.05 && Math.abs(s.v) < cr * 1.05 ? 1 : 0;
      s.clutch = want ? 1 : Math.max(0, s.clutch - dt * (s.clutch > 0.72 || s.clutch < 0.3 ? 2.5 : Math.abs(s.slip) < 12 ? 2 : 0.35));
    }
    var n = Math.max(1, Math.round(dt * 240)), g = grade ? grade(s.x + Math.cos(s.h) * v.wb / 2, s.y + Math.sin(s.h) * v.wb / 2) : [0, 0];
    if (v.dnr) bus(s, dt);
    for (var i = 0; i < n; i++) sub(s, dt / n, g[0], g[1]);
    s.jolt = s.jolt > 0.01 ? s.jolt * Math.exp(-dt * 6) : 0;
    if (v.moto) { s.foot = Math.abs(s.v) < 0.35; s.footT = s.foot ? s.footT + dt : 0; }
  }
  /* points of the vehicle on the ground */
  function at(s, f, r) { return [s.x + Math.cos(s.h) * f - Math.sin(s.h) * r, s.y + Math.sin(s.h) * f + Math.cos(s.h) * r]; }
  function tyres(s) { var v = VEH[s.type]; if (v.moto) return [at(s, 0, 0), at(s, v.wb, 0)]; var w = v.W / 2 - 0.12; return [at(s, 0, -w), at(s, 0, w), at(s, v.wb, -w), at(s, v.wb, w)]; }
  function body(s) { var v = VEH[s.type], w = v.W / 2; return [at(s, -v.ro, -w), at(s, v.wb + v.fo, -w), at(s, v.wb + v.fo, w), at(s, -v.ro, w)]; }
  /* the same with rounded ends, for what it can knock against: bumpers are narrower than doors, a front wheel narrower than handlebars (as Impact.outline) */
  function shape(s) { var v = VEH[s.type], w = v.W / 2, b = v.L / 2, u = v.moto ? b * 0.55 : Math.min(0.55, b * 0.2), e = w * (v.moto ? 0.3 : 0.72), f = v.wb + v.fo, r = -v.ro; return [at(s, r, -e), at(s, r + u, -w), at(s, f - u, -w), at(s, f, -e), at(s, f, e), at(s, f - u, w), at(s, r + u, w), at(s, r, e)]; }
  function front(s) { var v = VEH[s.type]; return at(s, v.wb, 0); }

  /* ---------- geometry ---------- */
  function segd(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q, 0, 1) : 0; return hyp(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function near(p, line, d) { for (var i = 1; i < line.length; i++) if (segd(p, line[i - 1], line[i]) < d) return true; return false; }
  function cross(a, b, c, d) { function o(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); } return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
  function hits(poly, line) { for (var i = 0; i < poly.length; i++) for (var j = 1; j < line.length; j++) if (cross(poly[i], poly[(i + 1) % poly.length], line[j - 1], line[j])) return true; return false; }
  function arc(cx, cy, r, a, b, n) { var o = []; n = n || Math.max(4, Math.ceil(Math.abs(b - a) * r / 0.35)); for (var i = 0; i <= n; i++) { var t = a + (b - a) * i / n; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return o; }
  function rect(x1, y1, x2, y2) { return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; }
  function dense(p) { var o = [p[0]]; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.3)); for (var j = 1; j <= n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return o; }

  /* ---------- the run: one course, one vehicle, a list of mistakes ---------- */
  function Run(course, s, o) {
    var r = { c: course, s: s, t: 0, faults: [], notes: [], done: false, m: {}, last: {}, say: null, o: o || {} };
    r.fault = function (id, gap) { if (course.as && course.as[id]) id = course.as[id]; if (r.last[id] != null && r.t - r.last[id] < (gap == null ? 1e9 : gap)) { if (gap != null) r.last[id] = r.t; return; } r.last[id] = r.t; r.faults.push({ id: id, t: r.t }); if (r.o.onFault) r.o.onFault(id); };
    r.note = function (id) { if (r.last[id] == null || r.t - r.last[id] > 6) { r.last[id] = r.t; r.notes.push(id); if (r.o.onNote) r.o.onNote(id); } };
    r.voice = function (id) { r.say = id; r.sayT = r.t; if (r.o.onVoice) r.o.onVoice(id); };
    if (course.cones) r.cones = course.cones.map(function (p) { return { x: p[0], y: p[1], h: 0, k: 0, v: 0, down: 0 }; });
    if (course.begin) course.begin(r);
    return r;
  }
  /* What stands on the ground is solid. A wall stops the vehicle (a hard blow is an accident), a kerb stops a slow tyre and
     throws the vehicle up when it is driven over, a cone falls over and slides away. */
  var HARD = 1.4;
  var NOTE = { post: 'note.post', rail: 'note.post', car: 'note.park', man: 'note.ped_close' };        /* what was touched, by name */
  function push(s, k, n) { s.ev.push('hit.' + k); s.jolt = Math.max(s.jolt, clamp(n, 0, 1)); }
  function contact(r, was, dt) {
    var s = r.s, c = r.c, i, j, q, k, sp = Math.abs(s.v);
    function stay() { s.x = was[0]; s.y = was[1]; s.h = was[2]; s.v = 0; s.a = 0; }
    if (c.solid) { var bd = shape(s), old; for (i = 0; i < c.solid.length; i++) if (hits(bd, c.solid[i])) {
      /* already in it, because it came to us (a person, a door): it never holds the vehicle fast, slow driving gets away from it */
      if (!old) old = shape({ type: s.type, x: was[0], y: was[1], h: was[2] }); if (hits(old, c.solid[i])) { if (sp > 1.2) s.v = s.v < 0 ? -1.2 : 1.2; continue; } stay(); if (sp > 0.15) push(s, 'wall', 0.25 + sp / 3); if (sp >= HARD && c.free) { r.note('note.crash'); r.m.hits = (r.m.hits || 0) + 1; break; } if (sp >= HARD) { r.fault('c.crash'); r.done = true; return; } r.note(NOTE[c.solid[i].k] || 'note.wall'); break; } }
    if (c.kerbs) {
      var now = tyres(s), t0 = r.ty || now, up = r.up || (r.up = [0, 0, 0, 0]);
      for (j = 0; j < now.length; j++) for (i = 0; i < c.kerbs.length; i++) for (q = c.kerbs[i], k = 1; k < q.length; k++) if (cross(t0[j], now[j], q[k - 1], q[k])) {
        r.note('note.kerb');
        if (!up[j] && sp < 1 && s.gas < 0.35) { stay(); if (sp > 0.2) push(s, 'kerb', 0.2 + sp * 0.3); r.ty = t0; return; }
        s.v = (s.v < 0 ? -1 : 1) * (up[j] ? sp : Math.max(0.25, Math.sqrt(Math.max(0, sp * sp - 0.5)))); up[j] = up[j] ? 0 : 1; push(s, 'kerb', 0.35 + sp * 0.12);
      }
      r.ty = now;
    }
    if (r.cones) {
      var ty = tyres(s); for (i = 0; i < r.cones.length; i++) {
        q = r.cones[i]; if (q.down) { q.k = Math.min(1, q.k + dt * 3.5); q.x += Math.cos(q.h) * q.v * dt; q.y += Math.sin(q.h) * q.v * dt; q.v = Math.max(0, q.v - 5 * dt); continue; }
        for (j = 0; j < ty.length; j++) if (hyp(ty[j][0] - q.x, ty[j][1] - q.y) < 0.22) { q.down = 1; q.h = Math.atan2(q.y - ty[j][1], q.x - ty[j][0]) * 0.5 + (s.v < 0 ? s.h + PI : s.h) * 0.5; q.v = 0.4 + sp * 0.9; s.v *= 0.92; push(s, 'cone', 0.25 + sp * 0.08); r.fault('mzig.over', 0); break; }
      }
    }
  }
  function tick(r, dt) {
    var s = r.s, c = r.c, moto = VEH[s.type].moto, was = [s.x, s.y, s.h];
    if (r.done) return;
    s.ev.length = 0; step(s, dt, c.grade); r.t += dt;
    for (var i = 0; i < s.ev.length; i++) {
      var e = s.ev[i];
      if (e === 'stall') { r.m.dead = r.t; r.m.stalled = 1; r.fault(c.train ? 't.stall' : moto ? 'm.stall' : 'c.stall', 0.5); }
    }
    if (s.on) r.m.dead = null; if (Math.abs(s.v) > 0.3 && s.on) r.m.stalled = 0;
    if (!moto && Math.abs(s.v) > 0.5 && !s.belt) r.fault(c.train ? 't.belt' : 'c.belt');
    if (!moto && !c.train && !c.streets && c.id !== 'gears') { if (kmh(s) > 20.5) { if (!r.m.over) { r.m.over = 1; r.fault('c.speed', 0); } } else if (kmh(s) < 19) r.m.over = 0; }
    if (c.lines) { var ty = tyres(s); for (i = 0; i < c.lines.length; i++) { var l = c.lines[i]; if (!l.f) continue; for (var j = 0; j < ty.length; j++) if (near(ty[j], l.p, l.d || 0.1)) { if (l.f.slice(0, 5) === 'note.') r.note(l.f); else r.fault(l.f, 2); break; } } }
    contact(r, was, dt); if (r.done) return;
    if (moto && s.front > 0.75 && Math.abs(s.steer) > 0.3 && Math.abs(s.v) > 1.5) r.note('note.front');
    if (c.foot && s.footT > 1 && r.m.inside) r.fault(c.foot, 2.5);
    if (c.check) c.check(r, dt);
  }

  /* ---------- the parts of the ground ---------- */
  function cl(cat, o) { return cat === 'BA' ? o.B : o[cat]; }
  function straight(x1, x2, y) { return dense([[x1, y || 0], [x2, y || 0]]); }
  function edges(x1, x2, w, f) { return [{ p: [[x1, -w], [x2, -w]], f: f }, { p: [[x1, w], [x2, w]], f: f }]; }
  var PART = {
    start: function (cat, v, z, o) {
      var w = v.W * 1.1 + 0.6, end = o && o.end || 16 + v.L;
      return { start: { x: -v.wb - v.fo - 0.5, y: 0, h: 0 }, lines: edges(-v.L - 3, end + 6, w), bars: [[0, -w, 0.5, w]], arrows: [[6, 0, 0]], marks: [{ x: 8, t: '8 m' }], labels: [[-1.2, -w - 0.7, 'START']],
        view: [-v.L - 2, -w - 2, end + 2, w + 2], prep: 1, path: [{ p: straight(-v.wb - v.fo, end + 4), v: 2.6, acts: [{ s: 0, left: 1 }, { x: 5.2 - v.wb - v.fo, left: 0 }] }],
        begin: function (r) { r.m.go = null; },
        check: function (r) {
          var s = r.s, f = front(s)[0] + v.fo;
          if (r.m.go == null && (!r.o.exam || f > 0.05)) r.m.go = r.t;      /* in the examination the clock starts at the voice */
          if (!r.m.crossed && f > 0.25) { r.m.crossed = 1; if (s.hand) r.fault('start.hand'); if (!s.left) r.fault('start.nosig'); if (s.right) r.fault('start.right'); }
          if (r.m.go != null && !r.m.crossed && r.t - r.m.go > 30) { r.fault('start.late'); r.done = true; }
          if (f > 8 && s.left) r.fault('start.sigoff');
          if (f > end) r.done = true;
        } };
    },
    slope: function (cat, v, z) {
      var B = cl(cat, z.ramp), w = v.W * 0.75 + 0.5, top = B + z.top, dn = B * 11 / 7.5, end = top + dn;
      var x0 = -v.wb - v.fo - 6, stop = 1 + (B - 2 - v.wb) / 2;
      return { start: { x: x0, y: 0, h: 0 }, slope: { b: B, top: top, end: end, up: 0.11, dn: 0.075 }, lines: edges(x0 - 4, end + v.L + 4, w), bars: [[1, -w, 1.3, w], [B - 1.3, -w, B - 1, w]], zone: rect(1.3, -w, B - 1.3, w), arrows: [[-3, 0, 0], [top - 2, 0, 0]],
        view: [x0 - 2, -w - 2, end + 4, w + 2], labels: [[B / 2, -w - 0.8, z.up], [top + dn / 2, -w - 0.8, z.down]],
        grade: function (x) { return [x < 0 ? 0 : x < B ? 0.11 : x < top ? 0 : x < end ? -0.075 : 0, 0]; },
        path: [{ p: straight(x0, stop), v: 2.2, stop: 1, wait: 4.2 }, { p: straight(stop, end + v.L + 3), v: 2.4, hill: 1 }],
        check: function (r, dt) {
          var s = r.s, a = s.x, f = a + v.wb, still = Math.abs(s.v) < 0.06;
          var inz = a > 0.9 && f < B - 0.9;
          if (r.m.dead && !s.on && a > -1) { if (r.t - r.m.dead > 30) { r.fault('slope.dead'); r.done = true; return; } }
          if (r.m.stalled && r.m.stT == null) r.m.stT = r.t; if (!r.m.stalled) r.m.stT = null;
          if (r.m.stT != null && r.t - r.m.stT > 10) r.fault('slope.slow');
          if (inz && still && !r.m.left) { r.m.hold = (r.m.hold || 0) + dt; r.m.hx = Math.max(r.m.hx == null ? -99 : r.m.hx, a); if (r.m.hold > 3 && !r.m.ok) { r.m.ok = 1; r.voice('ok'); } if (r.m.hold > 10) r.fault('slope.long'); }
          else if (r.m.hold && !still && !r.m.ok && a > r.m.hx + 0.6) r.m.hold = 0;
          if (r.m.hx != null && a < r.m.hx - 0.5) r.fault('slope.roll');
          if (r.m.ok && a > r.m.hx + 1) r.m.left = 1;
          if (r.m.hx != null && a < 0) { r.fault('slope.back'); r.done = true; return; }
          if (a > B && !r.m.ok) { r.fault('slope.nostop'); r.done = true; return; }
          if (a > end + 0.5) r.done = true;
        } };
    },
    zigzag: function (cat, v, z) {
      var S = cl(cat, z.step), H = cl(cat, z.half), half = [], arrows = [], pts = [], i, x0 = -S * 0.9 - v.wb, y = H * 0.5;
      for (i = 0; i < 4; i++) { var bot = i % 2 === 0; half.push({ p: [[i * S, bot ? H : -H], [i * S, bot ? 0.15 : -0.15]], f: 'zigzag.line' }); arrows.push([i * S, bot ? -y : y, 0]); }
      /* the rear axle keeps to the side of the gap until the back is through */
      for (var x = x0; x <= 4 * S + v.wb; x += 0.4) { var u = (x + v.wb * 0.35) / S, a; if (u < -0.6) a = 0; else if (u < 0) a = -(1 - Math.cos((u + 0.6) / 0.6 * PI)) / 2; else if (u < 3) a = -Math.cos(u * PI); else if (u < 3.6) a = (1 + Math.cos((u - 3) / 0.6 * PI)) / 2; else a = 0; pts.push([x, a * y * 1.04]); }
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(-S * 0.6, 3.6 * S, H, 'zigzag.line').concat(half),      /* painted, as the booklet draws them */
        arrows: arrows, view: [x0 - 2, -H - 2, 3.6 * S + 4, H + 2], labels: [[S / 2, H + 0.9, S + ' m']],
        path: [{ p: pts, v: cat === 'B' || cat === 'BA' ? 2.2 : 2.4 }],
        check: function (r) { var f = front(r.s)[0]; if (f > 0 && r.m.in == null) r.m.in = r.t; if (r.m.in != null && r.t - r.m.in > z.secs && r.s.x < 3 * S) r.fault('zigzag.late'); if (r.s.x - v.ro > 3 * S + 0.4) r.done = true; } };
    },
    round: function (cat, v, z, o) {
      var Ri = z.island, Ro = z.outer, q = cl(cat, z.fillet), l = z.lane, cy = Math.sqrt((Ro + q) * (Ro + q) - (l + q) * (l + q)), lines = [{ p: arc(0, 0, Ri, 0, 2 * PI), f: 'note.kerb', k: 'kerb' }], a0 = Math.atan2(cy, l + q), i;
      function rot(p, a) { var c = Math.cos(a), n = Math.sin(a); return p.map(function (t) { return [t[0] * c - t[1] * n, t[0] * n + t[1] * c]; }); }
      var fil = arc(l + q, cy, q, PI, PI + a0), arm = 30;
      for (i = 0; i < 4; i++) {
        lines.push({ p: rot([[l, arm]].concat(fil), i * PI / 2), f: 'note.kerb', k: 'kerb' }, { p: rot([[-l, arm]].concat(fil.map(function (t) { return [-t[0], t[1]]; })), i * PI / 2), f: 'note.kerb', k: 'kerb' });
        lines.push({ p: rot([[0, Ro + 1], [0, arm]], i * PI / 2) });
      }
      var R = (Ri + Ro) / 2 - v.wb * v.wb / ((v.wb > 3.5 ? 6 : 4) * Ri), y0 = Ro + v.wb + v.fo + 12, lx = v.wb > 3.5 ? 1.45 : l / 2, bar = Ro + 0.8;
      /* rear axle: up the right-hand lane, anticlockwise round the island, out at the top */
      var q2 = v.wb > 3.5 ? 17 : 6.5, ey = Math.sqrt((R + q2) * (R + q2) - (lx + q2) * (lx + q2)), b0 = Math.atan2(ey, lx + q2);
      var p = [[lx, y0], [lx, ey]].concat(arc(lx + q2, ey, q2, PI, PI + b0).slice(1)), stopY = bar + 0.6 + v.wb + v.fo;
      p = p.concat(arc(0, 0, R, b0, -b0).slice(1), arc(lx + q2, -ey, q2, PI - b0, PI).slice(1), [[lx, -arm - 6]]);
      /* on the ground of the examination the north arm goes on: the learner leaves at the next one, to the left of where he came in */
      var left = o && o.exit === 'left', off0 = 1e9; if (left) { p = [[lx, y0], [lx, ey]].concat(arc(lx + q2, ey, q2, PI, PI + b0).slice(1), arc(0, 0, R, b0, -b0 - PI / 2).slice(1), arc(lx + q2, -ey, q2, PI - b0, PI).slice(1).concat([[lx, -arm - 6]]).map(function (t) { return [t[1], -t[0]]; })); }
      p = dense(p); if (left) p.forEach(function (t, i) { if (off0 === 1e9 && t[1] < -R * 0.94 && t[0] < 0) off0 = i * 0.3; });
      var cut = 0; while (p[cut][1] > stopY) cut++;
      return { start: { x: lx, y: y0, h: -PI / 2 }, lines: lines, bars: [[0.15, bar, l, bar + 0.3]], arrows: [[lx, Ro + 8, -PI / 2], [9.5, 0.6, -PI / 2], [lx, -Ro - 6, -PI / 2]], island: Ri, outer: Ro, view: [-17, -26, 17, y0 + v.ro + 1], labels: [],
        path: [{ p: p.slice(0, cut + 1), v: 3, stop: 1, wait: 0.6, until: function (r) { return !r.npc || r.npc.a < 0.35; }, acts: [{ s: 2, left: 1 }] },
          { p: p.slice(cut), v: 3, acts: left ? [{ s: off0 - cut * 0.3, left: 0, right: 1 }] : [{ y: -2, left: 0, right: 1 }, { y: -Ro - v.L, right: 0 }] }],
        begin: function (r) { r.npc = { a: 250 * PI / 180, go: 0, x: 0, y: 0, h: 0 }; place(r.npc); },
        check: function (r, dt) {
          var s = r.s, f = at(s, v.wb + v.fo, 0), d = hyp(f[0], f[1]), n = r.npc;
          if (n && !n.go && f[1] < bar + 11 && !r.o.empty) n.go = 1;
          if (n && n.go) { n.a -= 4.6 / 9.5 * dt; if (n.a < (o && o.exit ? -1.4 : 0.02)) { n.out = (n.out || 0) + 4.6 * dt; if (n.out > 24) { r.npc = null; n = null; } } if (n) place(n); }
          if (n && n.go) { var bd = body(s); if (hits(bd, close(npcBody(n)))) { r.fault('c.crash'); r.done = true; return; } }
          if (!r.m.in && d < Ro) {
            r.m.in = r.t; r.m.a = Math.atan2(f[1], f[0]);
            if (!s.left) r.fault('round.nosig');
            if (f[0] < -0.3) { r.fault('round.wrong'); r.done = true; return; }
            if (n && n.go && n.a > 1.2 && n.a < 3.0) r.note('note.yield');
          }
          if (r.m.in && !r.m.out) {
            var b = Math.atan2(s.y, s.x); r.m.sum = (r.m.sum || 0) + (hyp(s.x, s.y) < Ro + 1 ? norm(b - (r.m.b == null ? b : r.m.b)) : 0); r.m.b = b;
            if (r.m.sum > 0.35) { r.fault('round.wrong'); r.done = true; return; }
            if (r.t - r.m.in > z.secs) { r.fault('round.late'); r.done = true; return; }
            if (d > Ro + 0.6 && r.t - r.m.in > 1.5) { r.m.out = 1; if (!s.right) r.fault('round.outsig'); }
          }
          if (r.m.out && hyp(s.x, s.y) > Ro + v.L * 0.6) r.done = true;
        } };
      function place(n) { if (n.out && o && o.exit) { n.x = 1.6; n.y = -9.5 - n.out; n.h = -PI / 2; } else if (n.out) { n.x = 9.5 + n.out; n.y = -1.6; n.h = 0; } else { n.x = 9.5 * Math.cos(n.a); n.y = 9.5 * Math.sin(n.a); n.h = n.a - PI / 2; } }
    },
    parallel: function (cat, v, z, o) {
      var Lb = cl(cat, z.length), D = cl(cat, z.depth), R = v.rmin * 1.18, yp = D - 0.35 - v.W / 2 - Math.max(0.12, (D - v.W) * 0.18), y0 = -(v.W / 2 + 0.7), dy = yp - y0, ph = Math.acos(1 - dy / (2 * R)), xr = v.ro + Math.min(0.55, (Lb - v.L) * (v.wb < 3 ? 0.1 : 0.2));
      /* the way out, followed backwards on the way in */
      var xs = xr + (Lb - v.L) * 0.16, out = [[xr, yp], [xs, yp]].concat(arc(xs, yp - R, R, PI / 2, PI / 2 - ph).slice(1)), e = out[out.length - 1], cx = e[0] + R * Math.sin(ph), cyy = e[1] + R * Math.cos(ph);
      out = out.concat(arc(cx, cyy, R, -PI / 2 - ph, -PI / 2).slice(1)); var q = out[out.length - 1];
      var x0 = -v.L * 1.4, ahead = q[0] + 0.5, end = o && o.short ? Math.max(ahead, Lb) + 1.6 + v.wb : Lb + v.L * 1.7;
      out.push([ahead, y0]); out = dense(out);
      return bay({ start: { x: x0, y: y0, h: 0 }, id: 'parallel', D: D, x1: 0, x2: Lb, view: [x0 - v.ro - 1, y0 - 4 - v.W, end + v.L, D + 1.5],
        lines: [{ p: [[0, 0.12], [0, D], [Lb, D], [Lb, 0.12]], k: 'edge' }, { p: [[0.12, 0.15], [0.12, D - 0.32], [Lb - 0.12, D - 0.32], [Lb - 0.12, 0.15]], f: 'parallel.line', k: 'sensor', d: 0.08 }, { p: [[x0 - 6, 0], [0, 0]], k: 'kerb' }, { p: [[Lb, 0], [end + 12, 0]], k: 'kerb' }],
        path: [{ p: straight(x0, ahead, y0), v: 2.2, stop: 1, wait: 0.5, acts: [{ s: 1, right: 1 }] }, { p: out.slice().reverse(), v: 1.5, rev: 1, stop: 1, wait: 1.8, acts: [] }, { p: out.concat(straight(ahead, end + 9, y0)), v: 1.7, acts: [{ s: 0, right: 0, left: 1 }, { x: end - 4, left: 0 }] }],
        labels: [[Lb / 2, D + 0.8, Lb + ' m'], [Lb + 1.3, D / 2, D + ' m']], arrows: [[x0 + v.L, y0, 0]], end: end }, v, z);
    },
    tpark: function (cat, v, z) {
      var w = cl(cat, z.width), D = cl(cat, z.depth), rc = cl(cat, z.corner), R = v.rmin * 1.18, cy = rc + 0.4, y0 = cy - R, deep = D - v.ro - 0.75, road = Math.max(6, v.L * 1.25), x0 = -v.L * 1.5, ahead = R + 0.6, h = w / 2, end = R + v.L * 1.4;
      deep = Math.max(cy + 0.2, Math.min(deep, D - v.ro - 0.6));
      var out = dense([[0, deep], [0, cy]].concat(arc(R, cy, R, PI, 1.5 * PI).slice(1), [[ahead, y0]]));
      return bay({ start: { x: x0, y: y0, h: 0 }, id: 'tpark', D: D, x1: -h, x2: h, view: [x0 - v.ro - 1, y0 - v.W - 2.5, end + v.L * 0.6, D + 1.5],
        lines: [{ p: [[-h - rc, 0]].concat(arc(-h - rc, rc, rc, -PI / 2, 0).slice(1), [[-h, D], [h, D], [h, rc]], arc(h + rc, rc, rc, PI, 1.5 * PI).slice(1)), k: 'edge', f: 'tpark.line' }, { p: [[-h, D - 0.5], [h, D - 0.5]], f: 'tpark.line', k: 'sensor' }, { p: [[x0 - 6, 0], [-h - rc, 0]], k: 'kerb' }, { p: [[h + rc, 0], [end + 12, 0]], k: 'kerb' }],
        path: [{ p: straight(x0, ahead, y0), v: 2.2, stop: 1, wait: 0.5, acts: [{ s: 1, right: 1 }] }, { p: out.slice().reverse(), v: 1.5, rev: 1, stop: 1, wait: 1.8 }, { p: out.concat(straight(ahead, end + 9, y0)), v: 1.7, acts: [{ s: 0, right: 1 }, { x: end - 4, right: 0 }] }],
        labels: [[0, D + 0.8, w + ' m'], [h + 1.4, D * 0.6, D + ' m']], arrows: [[x0 + v.L, y0, 0]], end: end, road: road }, v, z);
    },
    gears: function (cat, v, z) {
      var w = v.W * 0.8 + 0.7, x0 = -v.L - 9, man = !v.auto, lo = v.low, hi = v.low + 1, n = z.length, sp = z.speed;
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(x0 - 4, n + 24, w), bars: [[0, -w, 0.2, w], [n, -w, n + 0.2, w]], view: [x0 - 2, -w - 2, n + 14, w + 2], labels: [[n / 2, -w - 0.9, n + ' m']], arrows: [[20, 0, 0], [40, 0, 0]], startGear: lo,
        path: [{ p: straight(x0, 9), v: 4.7, gear: lo }, { p: straight(9, 34), v: 6.6, gear: lo, up: hi, upAt: 5.68 }, { p: straight(34, n + 23), v: 4, gear: lo }],
        check: function (r) {
          var s = r.s, f = front(s)[0];
          if (!r.m.in && f > 0) { r.m.in = 1; if (man && s.gear !== lo) r.fault('gears.in'); if (kmh(s) >= sp) r.fault('gears.infast'); }
          if (r.m.in && !r.m.out) {
            if (kmh(s) > sp) r.m.fast = 1; if (s.gear === hi) r.m.up = 1;
            if (f > n) { r.m.out = 1; if (man && !r.m.up) r.fault('gears.same'); if (man && s.gear !== lo) r.fault('gears.out'); if (!r.m.fast) r.fault('gears.slow'); if (kmh(s) >= sp) r.fault('gears.outfast'); }
          }
          if (f > n + 5) r.done = true;
        } };
    },
    brake: function (cat, v, z, o) {
      var w = v.W * 0.8 + 0.7, x0 = -v.L - 2, n = o && o.run || 62;
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(x0 - 4, n + 20, w), view: [x0 - 2, -w - 2, 48, w + 2], arrows: [[6, 0, 0], [30, 0, 0]], labels: [], brakeTest: 1,
        path: [{ p: straight(x0, n + 18), v: 4.6, emergency: 1 }],
        begin: function (r) { r.m.sig = 13 + (r.o.rnd != null ? r.o.rnd : 0.4) * 14; },
        check: function (r) {
          var s = r.s, still = Math.abs(s.v) < 0.06;
          if (r.m.call == null && s.x > r.m.sig && s.v > 2.2) { r.m.call = r.t; r.voice('stop'); }
          if (r.m.call == null) { if (s.x > n - 10) r.m.sig = s.x - 1; return; }
          var e = r.t - r.m.call;
          if (r.m.halt == null) { if (s.haz && e > 0) r.fault('brake.hazearly'); if (still) r.m.halt = r.t; else if (e > z.stop) r.fault('brake.late'); r.m.hx = s.x; }
          else {
            var g = r.t - r.m.halt;
            if (s.haz) r.m.haz = 1;
            if (!r.m.haz && g > z.haz) r.fault('brake.nohaz');
            if (s.haz && g > z.off) r.fault('brake.hazoff');
            if (s.x > r.m.hx + 5) { if (!r.m.haz) r.fault('brake.nohaz'); if (s.haz) r.fault('brake.hazoff'); r.done = true; }
          }
        } };
    },
    finish: function (cat, v, z, o) {
      var w = v.W * 1.1 + 0.6, n = o && o.n || 16, x0 = -v.L;
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(x0 - 4, n + v.L + 6, w), bars: [[n, -w, n + 0.5, w]], arrows: [[5, 0, 0], [11, 0, 0]], labels: [[n, -w - 0.7, 'FINISH']], view: [x0 - 2, -w - 2, n + v.L + 3, w + 2],
        path: [{ p: straight(x0, n + v.L + 6), v: 2.6, acts: [{ s: 2.5, left: 0, right: 1 }] }],
        check: function (r) { var s = r.s, f = front(s)[0] + v.fo; if (!r.m.in && f > n) { r.m.in = 1; if (!s.right) r.fault('finish.nosig'); if (s.left) r.fault('finish.left'); } if (s.x > n + 0.6) r.done = true; } };
    },
    eight: function (cat, v, z) {
      var c = z.inner + z.gap / 2, Ro = z.outer, Ri = z.inner, rp = (Ro + Ri) / 2, th = 128 * PI / 180, d = [-Math.sin(th), Math.cos(th)], J = [-c + rp * Math.cos(th), rp * Math.sin(th)];
      var S0 = [J[0] - d[0] * 9.5, J[1] - d[1] * 9.5], ph = Math.asin(rp / c), t1 = Math.atan2(-Math.sin(ph) * c * Math.cos(ph), c - c * Math.cos(ph) * Math.cos(ph)), gate = Math.atan2(J[1] - d[1] * 3, J[0] - d[0] * 3 + c), g = z.gate / Ro / 2;
      var lim = Math.acos(c / Ro);
      function outer(sg) { var o = arc(-c, 0, Ro, gate + g, 2 * PI - lim), p = arc(-c, 0, Ro, lim, gate - g); return [o, p].map(function (l) { return sg > 0 ? l : l.map(function (q) { return [-q[0], -q[1]]; }); }); }
      var lines = [{ p: arc(-c, 0, Ri, 0, 2 * PI), f: 'eight.line', d: 0.06 }, { p: arc(c, 0, Ri, 0, 2 * PI), f: 'eight.line', d: 0.06 }];
      outer(1).concat(outer(-1)).forEach(function (l) { lines.push({ p: l, f: 'eight.line', d: 0.06 }); });
      var half = [S0].concat(arc(-c, 0, rp, th, 2 * PI + t1)), full = dense(half.concat(half.slice().reverse().map(function (q) { return [-q[0], -q[1]]; })));
      var bar = [J[0] - d[0] * 6.6, J[1] - d[1] * 6.6], n = [-d[1], d[0]];
      lines.push({ p: [[bar[0] - n[0], bar[1] - n[1]], [bar[0] + n[0], bar[1] + n[1]]], k: 'bar' });
      return { start: { x: S0[0], y: S0[1], h: Math.atan2(d[1], d[0]) }, lines: lines, view: [-c - Ro - 1.5, -9.5, c + Ro + 1.5, 10], arrows: [[-c - rp, 0, -PI / 2], [0, 0, ph], [c + rp, 0, -PI / 2]], labels: [[S0[0] + 1, S0[1] + 0.9, 'START']], foot: 'eight.foot',
        path: [{ p: full, v: 2, acts: [{ s: 0, left: 1 }, { s: 5.2, left: 0 }] }],
        check: function (r) {
          var s = r.s, f = front(s);
          if (!r.m.inside) { if ((f[0] - bar[0]) * d[0] + (f[1] - bar[1]) * d[1] > 0) { r.m.inside = 1; r.m.in = r.t; r.m.i = 0; if (!s.left) r.fault('eight.nosig'); } else if (r.m.go == null) { if (!r.o.exam) r.m.go = r.t; } else if (r.t - r.m.go > 30) { r.fault('eight.late'); r.done = true; } return; }
          if (r.t - r.m.in > 4 && s.left) r.fault('eight.sigoff');
          var best = 1e9, bi = r.m.i; for (var i = Math.max(0, r.m.i - 8); i < Math.min(full.length, r.m.i + 14); i++) { var e = hyp(full[i][0] - s.x, full[i][1] - s.y); if (e < best) { best = e; bi = i; } }
          r.m.i = Math.max(r.m.i, bi);
          if (best > 2.1) { r.fault('eight.dir'); r.done = true; return; }
          if (bi > full.length - 6 / 0.3) r.done = true;
        } };
    },
    mzig: function (cat, v, z) {
      var n = z.length, w = z.width / 2, x0 = -5, cones = [], arrows = [], pts = [], i;
      for (i = 1; i <= z.cones; i++) { cones.push([i * z.step, 0]); arrows.push([i * z.step, i % 2 ? 0.8 : -0.8, 0]); }
      for (var x = x0; x <= n + 9; x += 0.25) { var u = x / z.step, a = u < 0.3 ? 0 : u < 1 ? (1 - Math.cos((u - 0.3) / 0.7 * PI)) / 2 : u < 4 ? -Math.cos(u * PI) : u < 4.7 ? -(1 + Math.cos((u - 4) / 0.7 * PI)) / 2 : 0; pts.push([x, a * 0.72]); }
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(0, n, w, 'mzig.line'), cones: cones, arrows: arrows, view: [x0 - 2, -w - 2.5, n + 5, w + 2.5], labels: [[n / 2, w + 0.9, n + ' m']], foot: 'mzig.foot',
        path: [{ p: pts, v: 2.2 }],
        check: function (r) { var t = tyres(r.s); r.m.inside = t[1][0] > 0 && t[0][0] < n; if (t[0][0] > n + 1) r.done = true; } };
    },
    narrow: function (cat, v, z) {
      var n = z.length, w = z.width / 2, x0 = -5;
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(0, n, w + 0.05, 'narrow.line').map(function (l) { l.d = 0.05; return l; }), arrows: [[-2, 0, 0], [n + 2.5, 0, 0]], view: [x0 - 2, -3, n + 6, 3], labels: [[n / 2, 1.1, n + ' m × ' + z.width * 100 + ' cm']], foot: 'narrow.foot',
        path: [{ p: straight(x0, n + 14), v: 1.75, acts: [{ s: 16, left: 1 }, { x: n + 3, left: 0 }] }],
        check: function (r) {
          var s = r.s, t = tyres(s); r.m.inside = t[1][0] > 0 && t[0][0] < n;
          if (!r.m.in && t[1][0] > 0) r.m.in = r.t;
          if (!r.m.out && t[0][0] > n) { r.m.out = r.t; if (r.t - r.m.in < z.secs) r.fault('narrow.fast'); if (!s.left) r.fault('narrow.nosig'); }
          if (r.m.out && s.left && r.t - r.m.out > 4) r.fault('narrow.sigoff');
          if (r.m.out && (!s.left && t[0][0] > n + 2 || t[0][0] > n + 12 || r.t - r.m.out > 6)) r.done = true;
        } };
    },
    mstop: function (cat, v, z) {
      var n = z.run, w = z.width / 2, x0 = -7, k = z.speed;
      return { start: { x: x0, y: 0, h: 0 }, lines: edges(0, n + z.stop, w, 'mstop.line'), bars: [[0, -w, 0.12, w], [n, -w, n + 0.12, w], [n + z.stop, -w, n + z.stop + 0.12, w]], zone: rect(n, -w, n + z.stop, w), arrows: [[8, 0, 0], [24, 0, 0]], labels: [[0, -w - 0.6, '1'], [n, -w - 0.6, '2'], [n + z.stop, -w - 0.6, '3'], [n / 2, w + 0.9, n + ' m']], view: [x0 - 2, -w - 2.5, n + z.stop + 4, w + 2.5], foot: 'mstop.foot',
        path: [{ p: straight(x0, 0.5), v: 5.2, gear: 1 }, { p: straight(0.5, n - v.wb + 0.35), v: 7.6, gear: 1, up: 2, upAt: 5.6 }, { p: straight(n - v.wb + 0.35, n + z.stop), v: 0, slam: 1, stop: 1, wait: 0.5 }],
        check: function (r) {
          var s = r.s, f = front(s)[0];
          if (!r.m.in && f > 0) { r.m.in = 1; r.m.inside = 1; if (kmh(s) >= k) r.fault('mstop.fast'); }
          if (r.m.in && !r.m.zone) {
            if (s.brake > 0.08) r.fault('mstop.early');
            if (f >= n) { r.m.zone = 1; r.m.inside = 0; if (kmh(s) < k - 0.1) { r.fault('mstop.slow'); r.done = true; return; } }
          }
          if (r.m.zone) { if (Math.abs(s.v) < 0.06) { r.m.st = (r.m.st || r.t); if (r.t - r.m.st > 0.4) r.done = true; } else if (f > n + z.stop + 0.1) { r.fault('mstop.pass'); r.done = true; } }
        } };
    }
  };
  function close(p) { return p.concat([p[0]]); }
  function npcBody(n) { var c = Math.cos(n.h), s = Math.sin(n.h); return [[-1, -0.86], [3.2, -0.86], [3.2, 0.86], [-1, 0.86]].map(function (q) { return [n.x + q[0] * c - q[1] * s, n.y + q[0] * s + q[1] * c]; }); }
  function bay(c, v, z) {
    var id = c.id, D = c.D, x1 = c.x1, x2 = c.x2;
    function inb(p) { return p[1] > 0.05 && p[1] < D && p[0] > x1 && p[0] < x2; }
    c.zone = rect(x1, 0, x2, D);
    c.check = function (r) {
      var s = r.s, t = tyres(s), rear = inb(t[0]) || inb(t[1]), fr = inb(t[2]) || inb(t[3]), all = inb(t[0]) && inb(t[1]) && inb(t[2]) && inb(t[3]);
      if (r.m.t0 == null && Math.abs(s.v) > 0.3) r.m.t0 = r.t;
      if (fr && !rear && s.v > 0.2 && !r.m.rear) { r.fault(id + '.front'); r.done = true; return; }
      if (rear) r.m.rear = 1;
      if (all && Math.abs(s.v) < 0.05) { r.m.still = r.m.still || r.t; if (!r.m.ok && r.t - r.m.still > 1) { r.m.ok = 1; r.voice('parked'); } } else r.m.still = null;
      if (r.m.rear && !rear && !fr && !r.m.gone) { if (r.m.ok || s.v > 0.2) { r.m.gone = 1; if (!r.m.ok) r.fault(id + '.noconf'); } else r.m.rear = 0; }
      if (r.t - (r.m.t0 == null ? r.t : r.m.t0) > z.secs && !r.m.gone) r.fault(id + '.late');
      if (!r.m.rear && s.x > c.end + v.L) { r.fault('c.skip'); r.done = true; }
      if (r.m.gone && s.x > c.end - v.wb) r.done = true;
    };
    return c;
  }

  /* ---------- training courses: ours, not part of the official test ---------- */
  function lane(f) { return function (cat, v, o) { return f(v, v.W * 0.8 + 0.7, cat, o); }; }
  var TRAIN = {
    bite: lane(function (v, w) {
      var n = 9 + v.L; return { start: { x: 0, y: 0, h: 0 }, lines: edges(-v.L - 2, n + 10, w), bars: [[n, -w, n + 0.3, w]], zone: rect(n - 2.2, -w, n, w), arrows: [[5, 0, 0]], labels: [], view: [-v.L, -w - 2, n + 5, w + 2],
        path: [{ p: straight(0, n - v.wb - 0.7), v: 1.6, stop: 1, wait: 1.2 }], check: stopAt(v, n, 2.2) };
    }),
    stops: lane(function (v, w) {
      var d = v.L * 1.4 + 10, at_ = [d, 2 * d, 3 * d], b = [], q = [];
      at_.forEach(function (n, i) { b.push([n, -w, n + 0.3, w]); q.push({ p: straight(i ? at_[i - 1] - v.wb - v.fo - 0.7 : 0, n - v.wb - v.fo - 0.7), v: 3.4, stop: 1, wait: 1.4 }); });
      return { start: { x: 0, y: 0, h: 0 }, lines: edges(-v.L - 2, 3 * d + 10, w), bars: b, zones: at_.map(function (n) { return rect(n - 2, -w, n, w); }), arrows: [[6, 0, 0]], labels: [], view: [-v.L, -w - 2, 3 * d + 5, w + 2], path: q,
        check: function (r) { var s = r.s, f = s.x + v.wb + v.fo, i = r.m.i || 0; if (f > at_[i] + 0.35) { r.fault('t.over', 1); r.m.i = i + 1; r.m.st = 0; } else if (Math.abs(s.v) < 0.05 && f > at_[i] - 2) { r.m.st = (r.m.st || 0) + 1 / 60; if (r.m.st > 0.8) { r.m.i = i + 1; r.m.st = 0; r.voice('ok'); } } if ((r.m.i || 0) > 2) r.done = true; } };
    }),
    shift: lane(function (v, w, cat, o) {
      var n = o && o.n || 190, q1 = Math.round(n * 0.29), q2 = Math.round(n * (o && o.n ? 0.55 : 0.66)), m = v.move, ks = [m, m + 1, m + 2];
      return { start: { x: 0, y: 0, h: 0 }, lines: edges(-v.L - 2, n + 20, w), bars: [[n, -w, n + 0.3, w]], zone: rect(n - 6, -w, n, w), arrows: [[20, 0, 0], [n * 0.42, 0, 0], [n * 0.74, 0, 0]], labels: v.auto ? [] : [[30, -w - 0.9, m + ' → ' + (m + 1) + ' → ' + (m + 2)]], view: [-v.L, -w - 2, 60, w + 2], fast: 1,
        path: [{ p: straight(0, q1), v: 7.6, gear: m, up: m + 1 }, { p: straight(q1, q2), v: 9.6, gear: m + 1, up: m + 2 }, { p: straight(q2, n - v.wb - v.fo - 2), v: 6, stop: 1, wait: 1, gear: m + 1, keep: 1 }],
        check: function (r) { var s = r.s, f = s.x + v.wb + v.fo; if (s.gear === ks[1]) r.m.b = 1; if (s.gear === ks[2]) r.m.c = 1; if (kmh(s) > 45) r.fault('t.fast', 3); if (!v.auto && rpm(s) > v.red * 0.85) r.fault('t.revs', 4); if (f > n + 0.35) { r.fault('t.over'); r.done = true; } else if (f > n - 6 && Math.abs(s.v) < 0.05) r.done = true; if (r.done && !v.auto && !(r.m.b && r.m.c)) r.fault('t.gears'); } };
    }),
    bends: lane(function (v, w) {
      var R = Math.max(9, v.rmin * 2.2), a = 0.9, p = [[0, 0], [8, 0]].concat(arc(8, R, R, -PI / 2, -PI / 2 + a).slice(1)), h = a, e = p[p.length - 1];
      var c2 = [e[0] + R * Math.sin(h), e[1] - R * Math.cos(h)]; p = p.concat(arc(c2[0], c2[1], R, PI / 2 + h, PI / 2 - a * 0.6).slice(1)); e = p[p.length - 1]; h = -a * 0.6;
      var c3 = [e[0] - R * Math.sin(h), e[1] + R * Math.cos(h)]; p = p.concat(arc(c3[0], c3[1], R, h - PI / 2, -PI / 2).slice(1)); e = p[p.length - 1]; p.push([e[0] + 14 + v.L, e[1]]); p = dense(p);
      function off(o) { return p.map(function (q, i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * o, q[1] + (b[0] - a[0]) / l * o]; }); }
      var last = p[p.length - 1], W = v.moto ? 1.3 : w + 0.45; return { start: { x: 0, y: 0, h: 0 }, lines: [{ p: off(-W), f: 't.edge' }, { p: off(W), f: 't.edge' }], arrows: [[5, 0, 0]], labels: [], view: [-v.L, Math.min.apply(null, p.map(function (q) { return q[1]; })) - 4, last[0], Math.max.apply(null, p.map(function (q) { return q[1]; })) + 4],
        path: [{ p: p, v: 2.6 }], check: function (r) { if (r.s.x > last[0] - v.wb - 5) r.done = true; } };
    }),
    back: lane(function (v, w) {
      var n = v.L + 14; return { start: { x: n, y: 0, h: 0 }, lines: [{ p: [[-6, -w], [n + v.L, -w]], f: 't.edge' }, { p: [[-6, w], [n + v.L, w]], f: 't.edge' }], bars: [[0, -w, 0.3, w]], zone: rect(0.3, -w, 2.6, w), arrows: [[n - 4, 0, PI]], labels: [], view: [-3, -w - 2, n + v.L, w + 2],
        path: [{ p: straight(n, v.ro + 1.2), v: 1.4, rev: 1, stop: 1, wait: 0.8 }],
        check: function (r) { var s = r.s, b = s.x - v.ro; if (b < -0.05) { r.fault('t.over'); r.done = true; } else if (b < 2.6 && Math.abs(s.v) < 0.05) { r.m.st = (r.m.st || 0) + 1 / 60; if (r.m.st > 0.5) r.done = true; } } };
    }),
    hill: function (cat, v) {
      var t = PART.slope(cat === 'A' ? 'B' : cat, v, { ramp: { B: 10, C: 14, D: 14, D1: 14 }, top: 4, up: '11%', down: '7.5%', hold: 3, roll: 0.5 }), k = t.check;
      t.check = function (r, dt) { k(r, dt); }; t.train = 0; return t;
    },
    creep: lane(function (v, w) {
      var n = 16 + v.L; return { start: { x: 0, y: 0, h: 0 }, lines: edges(-v.L - 2, n + 10, w), bars: [[n, -w, n + 0.3, w]], zone: rect(n - 1.5, -w, n, w), arrows: [[5, 0, 0]], labels: [], view: [-v.L, -w - 2, n + 5, w + 2],
        path: [{ p: straight(0, n - v.wb - v.fo - 0.6), v: 1.5, stop: 1, wait: 1 }], check: function (r) { if (r.s.gas > 0.12) r.fault('t.gas', 3); stopAt(v, n, 1.5, v.fo)(r); } };
    })
  };
  function stopAt(v, n, tol, extra) { return function (r) { var s = r.s, f = s.x + v.wb + (extra || 0); if (f > n + 0.35) { r.fault('t.over'); r.done = true; } else if (f > n - tol && Math.abs(s.v) < 0.05) { r.m.st = (r.m.st || 0) + 1 / 60; if (r.m.st > 0.6) r.done = true; } }; }

  var EX = null;
  function use(data) { EX = data; }
  function part(id) { var l = EX.moto.concat(EX.car); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function course(id, cat, o) {
    var v = VEH[OF[cat]], c = PART[id] ? PART[id](cat, v, part(id).size, o) : TRAIN[id](cat, v, o);
    if (c.slope) { var w = c.wall = Math.abs(c.bars[0][1]) + 0.35; c.solid = [[[0, -w], [c.slope.end, -w]], [[0, w], [c.slope.end, w]]]; }
    c.kerbs = (c.lines || []).filter(function (l) { return l.k === 'kerb'; }).map(function (l) { return l.p; }); if (!c.kerbs.length) c.kerbs = null;
    c.id = id; c.cat = cat; if (!PART[id] && id !== 'hill') c.train = 1; return c;
  }
  /* ready: the engine is running and the belt is on; otherwise the learner prepares the vehicle */
  function run(id, cat, o) {
    o = o || {}; var c = course(id, cat), st = c.start, s = make(OF[cat], { x: st.x, y: st.y, h: st.h, easy: !!o.easy });
    if (o.ready) { s.on = true; s.w = VEH[s.type].idle / RPM; s.belt = true; s.hand = 0; if (!VEH[s.type].auto) s.clutch = 1; }
    if (o.carry) ['on', 'belt', 'left', 'right', 'haz'].forEach(function (k) { s[k] = o.carry[k]; }), s.w = s.on ? VEH[s.type].idle / RPM : 0;
    return Run(c, s, o);
  }

  /* ---------- the instructor's demonstration: it drives the same model with the same pedals ---------- */
  function Pilot(r, rolling) {
    var c = r.c, v = VEH[r.s.type], P = { i: 0, n: 0, wait: 0, tip: '' }, t = 0, sh = 0, prep = 0, rel = rolling ? 0 : 1; if (rolling) P.go = 2;   /* rolling: taken over while the vehicle moves */
    function near_(p, s) { var b = 1e9, bi = P.n; for (var i = P.n; i < Math.min(p.length, P.n + 25); i++) { var e = hyp(p[i][0] - s.x, p[i][1] - s.y); if (e < b) { b = e; bi = i; } } P.n = bi; }
    function k0() { return Math.abs(ratio(r.s)) || 1e-3; }
    P.step = function (dt) {
      var s = r.s, L = c.path[P.i]; t += dt; if (r.done || !L) { s.gas = 0; s.brake = 0.6; s.clutch = 1; return; }
      /* prepare, in order */
      if (!s.belt || !s.on || (s.hand && P.i === 0 && s.gear === (v.auto ? 'P' : 0))) {
        prep += dt; s.brake = 0.5;
        if (!s.belt) { P.tip = 'belt'; if (prep > 0.9) { s.belt = true; prep = 0; } return; }
        if (!s.on) { P.tip = 'engine'; s.clutch = 1; if (prep > 0.9) { engine(s, true); prep = 0; } return; }
      }
      var want = L.gear || (L.rev ? 'R' : v.move), a0 = L.acts || [];
      if (!P.acted) P.acted = {};
      if (v.auto) want = L.rev ? 'R' : 'D';
      if (P.wait > 0 || P.hold) {
        P.tip = 'wait'; s.gas = 0; s.brake = 0.55; if (!v.auto) s.clutch = 1; P.wait -= dt;
        if (P.wait <= 0 && (!L.until || L.until(r))) { P.i++; P.n = 0; P.hold = 0; P.wait = 0; P.acted = {}; rel = 1; P.go = 0; } else P.hold = 1;
        return;
      }
      near_(L.p, s);
      var left = 0, n = L.p.length; left = (n - 1 - P.n) * hyp(L.p[n - 1][0] - L.p[Math.max(0, n - 2)][0], L.p[n - 1][1] - L.p[Math.max(0, n - 2)][1]); 
      if (P.n < n - 1) { left = 0; for (var i = P.n; i < n - 1; i++) { left += hyp(L.p[i + 1][0] - L.p[i][0], L.p[i + 1][1] - L.p[i][1]); if (left > 14) break; } }
      a0.forEach(function (q, i) { if (!P.acted[i] && (q.s != null ? P.n * 0.3 >= q.s : q.x != null ? s.x >= q.x : s.y <= q.y)) { P.acted[i] = 1; if (q.left != null) s.left = !!q.left; if (q.right != null) s.right = !!q.right; } });
      /* emergency stop: the answer to the signal */
      if (L.emergency && r.m.call != null) {
        var g = r.t - r.m.call;
        if (r.m.halt == null) { P.tip = 'slam'; if (g > 0.35) { s.gas = 0; s.brake = 1; if (!v.auto) s.clutch = 1; } return; }
        g = r.t - r.m.halt; if (g < 2.6) { P.tip = g < 1.8 ? 'haz' : 'hazoff'; s.haz = g > 0.5 && g < 2.1; s.brake = 0.5; P.go = 0; rel = 1; return; }
      }
      /* steering: aim at a point ahead on the path */
      var d = L.rev ? -1 : 1, la = v.moto ? 0.85 + s.v * 0.25 : L.rev ? v.wb * 0.42 : v.wb * 0.5 + Math.abs(s.v) * 0.45, j = P.n, acc = 0;
      while (j < n - 1 && acc < la) { acc += hyp(L.p[j + 1][0] - L.p[j][0], L.p[j + 1][1] - L.p[j][1]); j++; }
      var q = L.p[j], dx = q[0] - s.x, dy = q[1] - s.y; if (acc < la * 0.9 && n > 1) { var b = L.p[n - 2], e = L.p[n - 1], m = hyp(e[0] - b[0], e[1] - b[1]) || 1; dx = e[0] + (e[0] - b[0]) / m * (la - acc) - s.x; dy = e[1] + (e[1] - b[1]) / m * (la - acc) - s.y; }
      var al = norm(Math.atan2(dy, dx) - s.h - (L.rev ? PI : 0)), dist = Math.max(0.5, hyp(dx, dy));
      s.steerT = clamp(Math.atan(2 * v.wb * Math.sin(al) / dist) * d / (v.max * PI / 180), -1, 1);
      /* speed */
      var vt = L.v, sp = s.v * d; if (L.stop && !L.slam) vt = Math.min(vt, Math.sqrt(2 * 0.9 * Math.max(0, left - 0.05)));
      if (L.slam) { P.tip = 'slam'; s.gas = 0; s.brake = 0.9; s.clutch = 1; if (Math.abs(s.v) < 0.05) P.wait = L.wait || 0.1; return; }
      if (L.stop && (left < 0.12 || P.go > 1 && left < 1 && Math.abs(s.v) < 0.04 && s.brake > 0.1)) { P.tip = 'stop'; s.gas = 0; s.brake = 0.6; if (!v.auto) s.clutch = 1; if (Math.abs(s.v) < 0.04) P.wait = L.wait || 0.1; return; }
      if (!L.stop && P.n >= n - 2) { P.i++; P.n = 0; P.acted = {}; return; }
      if (v.auto) L.up = 0; if (!v.auto && k0() * vt * RPM > v.red * 0.82) vt = v.red * 0.82 / (k0() * RPM); if (L.up && sp > (L.upAt || Math.min(L.v * 0.82, v.red * 0.62 / (k0() * RPM)))) P.up = 1; if (L.up && P.up) want = L.up; if (!L.up) P.up = 0;
      if (L.keep && sp < 5) want = v.move;
      if (v.auto) {
        if (s.gear !== want) { P.tip = 'gear'; s.brake = 0.6; s.gas = 0; sh += dt; if (sh > 0.6) { shift(s, want); sh = 0; } return; }
        if (s.hand) { P.tip = 'hand'; s.brake = 0.5; sh += dt; if (sh > 0.6) { s.hand = 0; sh = 0; } return; }
        var er = vt - sp; s.gas = clamp((er - 0.05) * 0.35 + (c.grade && c.grade(s.x + v.wb / 2)[0] > 0.02 ? 0.3 : 0), 0, vt <= 1.6 ? c.id === 'creep' ? 0 : 0.1 : 0.6); s.brake = er < -0.12 || vt < 1.4 ? clamp(-er * 0.35 + (vt < 1.6 ? 0.1 : 0), 0, 0.9) : 0;
        if (L.hill && sp < 0.1) { P.go = (P.go || 0) + dt; s.gas = 0.45; s.brake = P.go < 0.5 ? 0.4 : 0; } P.go = 2; P.tip = s.brake > 0.05 ? 'brake' : 'gas'; return;
      }
      if (s.gear !== want) {
        P.tip = 'shift'; s.gas = 0; if (P.go > 1 && vt < sp - 0.4) s.brake = 0.12; else if (sp < 0.1) s.brake = 0.5; else s.brake = 0; s.clutch = 1; sh += dt;
        var kk = want === 'R' ? 0 : v.k[want] / RPM; if (sh > 0.45 && (sp < 0.3 || want > s.gear || sp * v.k[want] < v.red * 0.8)) { if (shift(s, want)) { sh = 0; rel = 1; if (sp > 1) P.go = 3; else P.go = 0; } } return;
      }
      var k = Math.abs(ratio(s)), wv = Math.abs(s.v) * k, lock = Math.abs(s.w - wv) < 14 && rel < 0.2, up = c.grade && c.grade(s.x + v.wb / 2)[0] > 0.02;
      if (vt < creep(s) * 0.85 && P.go > 1 && L.stop) { P.tip = 'clutch'; s.clutch = 1; s.gas = 0; rel = 1; s.brake = clamp((sp - vt) * 0.5 + (up ? 0.17 : 0.03), 0, 0.8); if (sp < 0.05 && left < 1) { s.brake = 0.7; P.wait = L.wait || 0.1; return; } if (sp < vt - 0.35 && left > 0.4) P.go = 1; return; }
      if (!P.go) P.go = 0.01;
      if (P.go <= 1) {                                             /* moving off: gas, then the biting point, then let go */
        P.go = Math.min(1, P.go + dt);
        s.gas = (up ? 0.5 : v.moto ? 0.3 : 0.26) + clamp((v.idle * 1.35 - rpm(s)) / v.idle, 0, 0.45); if (rel > 0.74) rel -= dt * 0.9; else rel -= dt * (up ? 0.2 : 0.16) * (sp < 0.2 ? 1.2 : 1);
        if (rpm(s) < v.idle * 0.95 && rel < 0.72) rel += dt * 0.2; rel = Math.max(rel, 0); s.clutch = rel; P.tip = rel > 0.72 ? 'gasready' : 'bite';
        var bt = bite(rel) * 1.7 * v.T * k / v.m, need = up ? G * 0.11 : 0.15;
        s.brake = bt > need * 1.25 ? 0 : 0.5; if (s.brake === 0) s.hand = 0;
        if (Math.abs(s.w - sp * k) < 8 && sp > 0.4 || rel <= 0.02) { P.go = 2; rel = 0; }
        else return;
      }
      if (P.go === 3) { rel = Math.max(0, rel - dt * 1.6); s.clutch = rel; s.gas = 0.25; s.brake = 0; P.tip = 'shift'; if (rel <= 0) P.go = 2; return; }
      s.clutch = Math.max(0, s.clutch - dt * 1.5);
      var er2 = vt - sp; s.gas = clamp(er2 * (v.moto ? 0.25 : 0.5) + (up ? 0.42 : 0.03), 0, 0.9); s.brake = er2 < -0.35 ? clamp(-er2 * 0.22, 0, 0.7) : 0; if (s.brake) s.gas = 0;
      P.tip = s.brake > 0.05 ? 'brake' : 'gas';
    };
    if (v.moto) { var go = P.step; P.step = function (dt) { go(dt); r.s.front = r.s.rear = r.s.brake; }; }   /* the instructor uses both brakes together */
    return P;
  }

  /* a run on a given course with a given vehicle: the yard joins the stages with it */
  function begin(c, s, o) { return Run(c, s, o); }
  return { begin: begin, fits: function (id, cat) { return !!EX && EX.cats[cat].parts.indexOf(id) >= 0; }, brakes: brakes, held: held, people: people, AIR: AIR, VEH: VEH, OF: OF, make: make, step: step, engine: engine, shift: shift, rpm: rpm, kmh: kmh, bite: bite, creep: creep, tyres: tyres, body: body, shape: shape, front: front, at: at, use: use, part: part, course: course, run: run, tick: tick, Pilot: Pilot, npcBody: npcBody, hits: hits,
    parts: Object.keys(PART), train: Object.keys(TRAIN) };
});
