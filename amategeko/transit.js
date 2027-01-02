/* transit.js: public transport, the rules without any picture: companies, stations, stops, seats, passengers, and one trip from the first open door to the report.
   data/transit.json holds everything that can be changed without touching the code. terminal.js builds the stations, transit-view.js shows the trip, figures3d.js moves the bodies.
     Transit.use(json)            the data; company(id) route(id) station(id) mission(id) then find in it
     Transit.plan(kind)           the inside of a bus as numbers: seats, door, steps, aisle. THE ONE place where seats come from
     Transit.begin(o)             a trip: { mission, W (world), way (route.js), bay, rnd, spots, out }
     Transit.tick(t, dt, s)       once in every step of the drive. s: the vehicle (vehicle.js). t.ev: what happened, for the view
     Transit.may(t)               '' when the bus may go, else the reason: door, board, step
     Transit.report(t)            what was measured, and the marks made from it
   Vehicle coordinates: metres from the middle of the rear axle, x forward, y to the right, z up. World: x east, y south, heading clockwise from east.
   A passenger is always somewhere: on the ground, on a step, in the aisle or on one seat. Nobody is taken away while they can be seen from the bus. */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Transit = T; })(function () {
  'use strict';
  var PI = Math.PI, D = null, T = {};
  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function find(l, id) { for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  T.use = function (j) { D = j; return T; };
  T.data = function () { return D; };
  ['company', 'route', 'station', 'mission', 'stop'].forEach(function (k) { T[k] = function (id) { return D && find(D[{ company: 'companies', route: 'routes', station: 'stations', mission: 'missions', stop: 'stops' }[k]], id); }; });

  /* ---------- the inside of a bus. rows: x of a row, y of its places; f: a folding seat in the aisle ---------- */
  var PLAN = {
    coaster: { floor: 0.80, hw: 1.025, seat: 0.46, aisle: 0.21, head: 1.68, door: { x: 3.00, w: 0.76 }, steps: [[1.02, 0.42], [0.72, 0.61], [0.44, 0.80]],
      rows: [[-1.28, [-0.74, -0.37, 0, 0.37, 0.74]], [-0.52, [-0.70, -0.28, 0.70], 1], [0.18, [-0.70, -0.28, 0.70], 1], [0.88, [-0.70, -0.28, 0.70], 1], [1.58, [-0.70, -0.28, 0.70], 1], [2.28, [-0.70, -0.28], 1], [2.98, [-0.70, -0.28]], [4.12, [0.22, 0.68]]] }
  };
  T.kinds = function () { return Object.keys(PLAN); };
  T.plan = function (kind) {
    var P = PLAN[kind]; if (!P) return null; if (P.seats) return P; P.seats = [];
    P.rows.forEach(function (r, k) { r[1].forEach(function (y) { P.seats.push({ i: P.seats.length, row: k, x: r[0], y: y, win: Math.abs(y) > 0.6, fold: 0 }); }); if (r[2]) P.seats.push({ i: P.seats.length, row: k, x: r[0], y: P.aisle, win: false, fold: 1 }); });
    P.n = P.seats.length; return P;
  };
  /* the height of the floor at a place in the bus (y sideways, in front of the door), for feet on the steps. g: the ground outside */
  T.floor = function (P, x, y, g) { if (y < P.steps[2][0] || Math.abs(x - P.door.x) > P.door.w / 2 + 0.06) return y > P.hw ? g : P.floor; return y > P.steps[0][0] ? g : y > P.steps[1][0] ? P.steps[0][1] : P.steps[1][1]; };
  /* the order in which seats are taken: from the back, window first; the folding seats last, and those too from the back, because they close the aisle */
  T.order = function (P, free, rnd) {
    return free.map(function (i) { var s = P.seats[i]; return [s.fold ? 1000 + s.x * 20 : s.x * 20 + (s.win ? 0 : 7) + (rnd ? rnd() * 12 : 0), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { return q[1]; });
  };

  /* ---------- people ---------- */
  var LOOKS = ['young', 'office', 'elder', 'kitenge', 'blouse', 'scarf', 'young', 'blouse', 'office', 'kitenge', 'schoolboy', 'schoolgirl'], IDLE = ['stand', 'phone', 'call', 'talk', 'watch', 'stand', 'fold'], BAGS = [null, 'pack', 'hand', null, 'pack', 'case', null, 'hand'];
  function person(t, o) {
    var r = t.rnd, id = t.ids++, look = o.look || LOOKS[Math.floor(r() * LOOKS.length)], old = look === 'elder', p = { k: 'ped', fig: 1, pax: 1, n: id, x: 0, y: 0, h: 0, v: 0, lift: 0.13, st: 'wait', t: 0, to: o.to, seat: -1, slow: old ? 0.68 : 0.88 + r() * 0.26, bag: BAGS[Math.floor(r() * BAGS.length)], idle: IDLE[Math.floor(r() * IDLE.length)], fa: 0.36, fb: 0.36, hum: { look: look, id: 300 + id * 7, v: 0, spin: r() * 3, act: 'stand' } };
    if (p.bag === 'case' && old) p.bag = 'hand'; p.hum.bag = p.bag; for (var k in o) p[k] = o[k]; t.people.push(p); return p;
  }
  T.person = person;
  function face(p, h, dt, w) { var d = norm(h - p.h), m = (w || 4.5) * dt; p.h = norm(p.h + clamp(d, -m, m)); return Math.abs(d); }
  /* one step towards a point, slowing before it and turning while walking. true: there */
  function go(p, x, y, sp, dt, sure) {
    var dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (d < 0.05) { p.v = 0; return true; } var off = face(p, Math.atan2(dy, dx), dt, 6), want = sp * (off > 1.2 ? 0.25 : 1) * (sure ? 1 : clamp(d / 0.5, 0.35, 1)); p.v += clamp(want - p.v, -3 * dt, 2.2 * dt); var m = Math.min(d, p.v * dt); p.x += dx / d * m; p.y += dy / d * m; p.hum.spin += m; return false;
  }
  function along(p, sp, dt) { var w = p.way; if (!w || !w.length) { p.v = 0; return true; } if (go(p, w[0][0], w[0][1], sp, dt, w.length > 1)) { w.shift(); if (!w.length) { p.v = 0; return true; } } return false; }
  function up(h, k) { h.sk = Math.max(0, (h.sk == null ? 1 : h.sk) - k); if (!h.sk) h.sit = 0; }   /* getting up from a seat */
  function still(p, dt) { p.v = Math.max(0, p.v - 4 * dt); }

  /* ---------- from the world into the bus and back ---------- */
  function inBus(t, x, y) { var b = t.b, dx = x - b.x, dy = y - b.y; return [dx * b.c + dy * b.s, -dx * b.s + dy * b.c]; }
  function outBus(t, x, y) { var b = t.b; return [b.x + x * b.c - y * b.s, b.y + x * b.s + y * b.c]; }
  function enter(t, p) { var q = inBus(t, p.x, p.y); p.x = q[0]; p.y = q[1]; p.h = norm(p.h - t.b.h); p.in = 1; }
  function leave(t, p) { var q = outBus(t, p.x, p.y); p.x = q[0]; p.y = q[1]; p.h = norm(p.h + t.b.h); p.in = 0; p.z = 0; }
  T.inBus = inBus; T.outBus = outBus;

  /* ---------- a trip ---------- */
  T.begin = function (o) {
    var m = o.mission, R = T.route(m.route), P = T.plan(m.bus), t = { m: m, R: R, P: P, W: o.W, way: o.way, rnd: o.rnd || Math.random, co: T.company(m.company), ids: 0, people: [], seats: P.seats.map(function () { return null; }), fold: P.seats.map(function () { return 0; }), b: { x: 0, y: 0, h: 0, c: 1, s: 0 }, ph: 'board', door: 0, want: 0, ev: [], t: 0, i: 0, g: 0.10, out: o.out, inn: o.inn || [], late: null,
      stat: { on: 0, off: 0, wrong: 0, missed: 0, refused: 0, brake: 0, gas: 0, bend: 0, comfort: 100, stops: [], wait: 0, door: 0, t0: null, t1: null, max: 0, bell: 0 } };
    t.stops = (o.stops || []).map(function (q, i) { return { id: q.id, t: q.t, src: q.src, x: q.x, y: q.y, h: q.h, at: q.at, wait: q.wait, i: i, last: !!q.last, st: 'far', board: [] }; }); t.cap = Math.min(P.n, m.cap || P.n); t.need = Math.min(t.cap, m.need == null ? t.cap : m.need);
    /* who goes where: nobody rides past the last stop, and a folding seat is emptied first */
    var far = t.stops.length - 1, l = []; for (var i = 0; i < t.need; i++) { var z = t.rnd(); l.push(m.share && z > m.share ? far : Math.floor(t.rnd() * far)); } if (!far) l = l.map(function () { return 0; }); l.sort(function (a, b) { return b - a; });
    t.queue = []; l.forEach(function (to, k) { var q = (o.spots || [])[k] || null, p = person(t, { to: to }); if (q) { p.x = q.x; p.y = q.y; p.h = q.h; p.spot = q; p.lift = q.lift == null ? 0.13 : q.lift; if (q.sit) { p.hum.sit = q.sit; p.hum.sk = 1; p.idle = 'sit'; } } p.go = 0.4 + k * 0.5 + t.rnd() * 1.2; t.queue.push(p); });
    t.late = m.late ? t.queue[t.queue.length - 1] : null; if (t.late && o.lateAt) { t.late.x = o.lateAt[0]; t.late.y = o.lateAt[1]; t.late.spot = { x: o.lateAt[0], y: o.lateAt[1], h: 0 }; t.late.look = 'young'; }
    return t;
  };
  T.load = function (t) { var n = 0; t.seats.forEach(function (p) { if (p) n++; }); return n; };
  T.aboard = function (t) { return t.people.filter(function (p) { return p.in; }).length; };
  function moving(t) { return t.people.some(function (p) { return p.in && p.st !== 'ride' || p.st === 'aside'; }); }
  T.next = function (t) { return t.stops[t.i] || null; };
  T.off = function (t, i) { return t.seats.filter(function (p) { return p && p.to === (i == null ? t.i : i); }).length; };
  T.may = function (t) {
    if (t.people.some(function (p) { return p.st === 'door' || p.in && p.y > t.P.steps[2][0] && p.st !== 'ride'; })) return 'step'; if (t.door > 0.02 || t.want) return 'door'; if (t.ph === 'board' && T.load(t) < t.need && !t.m.part) return 'board'; if (moving(t)) return 'seat'; return '';
  };
  /* the driver opens or closes the door. A moving bus keeps it closed, and it never closes on somebody */
  T.press = function (t) {
    if (t.want) { if (T.may(t) === 'step') { t.ev.push({ k: 'step' }); return false; } t.want = 0; t.ev.push({ k: 'close' }); return true; }
    if (Math.abs(t.v) > 0.15) { t.ev.push({ k: 'moving' }); return false; } t.want = 1; t.stat.door++; t.ev.push({ k: 'open' }); return true;
  };

  /* ---------- the folding seats close the aisle: who sits there has to let the others past ---------- */
  function foldAhead(t, x, but) { return t.P.seats.some(function (q) { var e = t.people; return q.fold && q.x >= x - 0.1 && e.some(function (p) { return p !== but && p.seat === q.i && p.in && /^(ride|sit|rise)$/.test(p.st); }); }); }
  T.foldAhead = foldAhead;
  /* a free seat that can be reached now. deep: from the back (the whole bus is filled), else the nearest */
  function pick(t, deep, me) {
    var P = t.P, taken = {}; t.people.forEach(function (z) { if (z.seat >= 0 && z !== me) taken[z.seat] = 1; }); var free = P.seats.filter(function (z) { return !taken[z.i] && !(z.x < P.door.x && foldAhead(t, z.x, me)); }).map(function (z) { return z.i; });
    if (!free.length) return -1; return deep ? T.order(P, free, t.rnd)[0] : free.sort(function (m, n) { return (P.seats[m].fold - P.seats[n].fold) || (P.seats[m].fold ? P.seats[m].x - P.seats[n].x : P.seats[n].x - P.seats[m].x); })[0];
  }

  /* ---------- the way through the door ---------- */
  var LINE = 0.62;
  function spotOf(t, k) { var P = t.P, x = P.door.x - Math.max(0, k - 1) * LINE, y = P.hw + 0.62 + (k ? 0.28 : 0); if (x < -1.4) { var n = Math.floor((-1.4 - x) / LINE); x = -1.4 + n * LINE; y += 0.75; } return outBus(t, x, y); }
  /* where somebody walks inside: x, y in the bus. A seat is reached from the aisle, at the place of its knees */
  function inward(t, p) { var P = t.P, q = P.seats[p.seat], k = q.x + 0.36, l = [[P.door.x, P.hw - 0.02], [P.door.x, P.aisle + 0.06]]; l.push([k, P.aisle]); if (Math.abs(q.y - P.aisle) > 0.02) l.push([k, q.y]); return l; }
  function outward(t, p) { var P = t.P, q = P.seats[p.seat], k = q.x + 0.36, l = []; if (Math.abs(q.y - P.aisle) > 0.02) l.push([k, P.aisle]); l.push([P.door.x, P.aisle + 0.06], [P.door.x, P.hw + 0.45]); return l; }
  /* somebody stands in the way: one waits half a metre behind */
  function blocked(t, p, x, y) {
    var dx = x - p.x, dy = y - p.y, d = hyp(dx, dy) || 1, l = t.people, i, q; for (i = 0; i < l.length; i++) { q = l[i]; if (q === p || !q.in || q.st === 'ride' || q.st === 'sit' && q.hum.sk > 0.5) continue; var a = q.x - p.x, b = q.y - p.y, f = (a * dx + b * dy) / d, s = Math.abs(a * dy - b * dx) / d; if (f > 0.02 && f < 0.56 && s < 0.34 && !(q.st === 'step' && p.st === 'step' && q.n > p.n && f < 0.1)) return q; } return null;
  }
  function inside(t, p, sp, dt) { var w = p.way; if (!w.length) return true; var b = blocked(t, p, w[0][0], w[0][1]); if (b) { still(p, dt); p.held = (p.held || 0) + dt; if (p.held < 4) return false; } else p.held = 0; var on = Math.abs(p.x - t.P.door.x) < 0.5 && p.y > t.P.steps[2][0] - 0.1; return along(p, sp * (on ? 0.62 : 0.8), dt); }

  function act(p, a) { p.hum.act = a; }
  function body(t, p) {
    var h = p.hum; h.v = p.v; if (!p.in) { h.gy = null; h.stoop = 0; h.lean = null; return; } var P = t.P, c = Math.cos(p.h), s = Math.sin(p.h), g = t.g; p.z = T.floor(P, p.x, p.y, g);
    /* on the steps the body rises evenly while each foot finds its own step */
    if (p.y > P.steps[2][0] - 0.15 && Math.abs(p.x - P.door.x) < 0.5) { var a = P.hw + 0.14, k = clamp((a - p.y) / (a - P.steps[2][0] + 0.15), 0, 1); p.z = g + (P.floor - g) * k; h.gy = function (f) { return T.floor(P, p.x + c * f, p.y + s * f, g) - p.z; }; } else h.gy = null;
    h.stoop = p.st === 'ride' ? 0 : clamp((P.hw - p.y) * 2, 0, 1) * 0.20; h.lean = t.lean;
  }

  T.tick = function (t, dt, s) {
    var b = t.b, P = t.P, W = t.W, i, p; b.x = s.x; b.y = s.y; b.h = s.h; b.c = Math.cos(s.h); b.s = Math.sin(s.h); t.v = s.v; t.t += dt; var v = Math.abs(s.v), S = t.stat;
    if (s.door != null && s.door_) { t.door = s.door; } else { t.door = clamp(t.door + (t.want ? dt / 1.5 : -dt / 1.5), 0, 1); }
    var open = t.door > 0.97, near = !t.ph2 && t.ph;
    /* what the ride feels like: the forces on the people, smoothed like a body does */
    var ax = s.a || 0, ay = v * v * Math.tan((s.steer || 0) * (t.max || 0.6)) / (t.wb || 3.95); t.lean = t.lean || [0, 0]; t.lean[0] += (clamp(ax, -5, 5) - t.lean[0]) * Math.min(1, dt * 3.5); t.lean[1] += (clamp(ay, -5, 5) - t.lean[1]) * Math.min(1, dt * 3.5);
    if (T.load(t) && v > 1) [['brake', t.lean[0] < -2.9], ['gas', t.lean[0] > 1.9], ['bend', Math.abs(t.lean[1]) > 2.6]].forEach(function (q) { t.cd = t.cd || {}; if (q[1] && !(t.cd[q[0]] > t.t)) { t.cd[q[0]] = t.t + 4; S[q[0]]++; S.comfort = Math.max(0, S.comfort - 6); t.ev.push({ k: 'jolt', why: q[0] }); } });
    if (t.ph === 'drive' || t.ph === 'stop') S.max = Math.max(S.max, v);

    /* boarding at the station and at a stop: one after the other, first those who get off */
    var q = t.ph === 'board' ? t.queue : t.ph === 'stop' && t.at ? t.at.board : null, leaving = t.people.some(function (e) { return e.st === 'rise' || e.st === 'out'; });
    if (q) {
      var full = t.seats.every(Boolean) || T.load(t) + t.people.filter(function (e) { return e.in && e.st !== 'ride' && e.seat >= 0 && t.seats[e.seat] !== e; }).length >= t.cap, first = null, k = 0;
      q.forEach(function (e) { if (e.st !== 'queue') return; e.qi = k++; }); q.forEach(function (e) { if (e.st === 'queue' && e.qi === 0) first = e; });
      q.forEach(function (e) { if (e.st === 'wait' && open && !leaving && (e.go -= dt) < 0 && (e !== t.late || T.load(t) >= t.need - 4)) { if (e.hum.sit) { up(e.hum, dt * 1.3); return; } if (k < 9 || t.ph !== 'board') { e.st = 'queue'; e.qi = k++; if (e === t.late) { t.ev.push({ k: 'late' }); } } } });
      if (first && open && !leaving && (t.ph === 'board' || t.calm)) {
        var e = first, c = spotOf(t, 0), last = t.people.some(function (z) { return z.in && z.st === 'step' && z.y > P.steps[1][0] - 0.05; });
        if (e.seat < 0 && hyp(e.x - spotOf(t, 0)[0], e.y - spotOf(t, 0)[1]) < 0.16) {
          if (full) { e.st = 'refused'; S.refused++; t.ev.push({ k: 'full' }); }
else if (!last) { var se = pick(t, t.ph === 'board', e); if (se >= 0) { e.seat = se; e.st = 'step'; e.way = inward(t, e); enter(t, e); } }
        }
      }
    }
    /* getting off. Somebody on a folding seat in front of them gets up too, waits beside the door and comes back in first */
    if (t.ph === 'stop' && open && t.at && !(t.rise > t.t)) {
      var mv = null, out = t.seats.filter(function (e) { return e && e.to <= t.at.i; }), deep = 9; out.forEach(function (e) { var z = P.seats[e.seat]; if (z.x < P.door.x) deep = Math.min(deep, z.x); });
      var way = t.seats.filter(function (e) { return e && e.to > t.at.i && P.seats[e.seat].fold && P.seats[e.seat].x >= deep - 0.1; }); way.forEach(function (e) { e.aside = 1; }); out = out.concat(way);
      if (out.length) { out.sort(function (m, n) { var c = P.seats[m.seat], d = P.seats[n.seat]; return d.fold - c.fold || d.x - c.x; }); p = out[0]; if (P.seats[p.seat].fold || !foldAhead(t, P.seats[p.seat].x, p)) { p.st = 'rise'; p.t = 0; t.seats[p.seat] = null; t.rise = t.t + 0.9 + t.rnd() * 0.5; if (!p.aside) { if (p.to < t.at.i) S.wrong++; else S.off++; } } }
      else if (!leaving && !t.at.done) {
        /* then a folding seat is given up for a proper one that is free and can be reached, from the back */
        mv = t.people.some(function (e) { return e.st === 'shift' || e.st === 'step' || e.st === 'sit'; }) ? null : t.seats.filter(function (e) { return e && P.seats[e.seat].fold; }).sort(function (m, n) { return P.seats[m.seat].x - P.seats[n.seat].x; }).filter(function (e) { var k = pick(t, 0, e); if (k < 0 || P.seats[k].fold || P.seats[k].x > P.door.x || foldAhead(t, Math.max(P.seats[e.seat].x, P.seats[k].x) + 0.2, e)) return false; e.next = k; return true; })[0];
        if (mv) { mv.st = 'rise'; mv.t = 0; mv.shift = 1; t.seats[mv.seat] = null; t.rise = t.t + 1.2; }
      }
      t.calm = !out.length && !mv && !t.people.some(function (e) { return e.st === 'rise' || e.st === 'shift' || e.st === 'sit'; });
    }
    P.seats.forEach(function (q) { if (!q.fold) return; var use = t.people.some(function (e) { return e.in && e.seat === q.i && (/^(ride|sit|rise)$/.test(e.st) || e.st === 'step' && e.y < P.aisle + 0.12 && Math.abs(e.x - q.x) < 1.1); }); t.fold[q.i] = clamp(t.fold[q.i] + (use ? dt / 0.5 : -dt / 0.7), 0, 1); });

    for (i = t.people.length - 1; i >= 0; i--) {
      p = t.people[i]; p.t += dt; var hu = p.hum;
      if (p.st === 'wait') { if (p.spot && !hu.sit && hyp(p.x - p.spot.x, p.y - p.spot.y) > 0.3) go(p, p.spot.x, p.spot.y, 1.2 * p.slow, dt); else { still(p, dt); if (p.spot) face(p, p.spot.h, dt, 1.6); } act(p, hu.sit ? 'sit' : p.v > 0.1 ? 'walk' : p.idle); }
      else if (p.st === 'queue') { var z = spotOf(t, p.qi), run = p === t.late && hyp(p.x - z[0], p.y - z[1]) > 4; if (go(p, z[0], z[1], run ? 2.6 : 1.15 * p.slow, dt)) face(p, p.qi ? b.h : b.h - PI / 2, dt, 3); act(p, p.v > 0.1 ? 'walk' : p.qi > 2 && p.idle === 'phone' ? 'phone' : 'stand'); }
      else if (p.st === 'step') { act(p, 'rail'); if (inside(t, p, 1.1 * p.slow, dt)) { p.st = 'sit'; p.t = 0; hu.sit = P.seat; hu.sk = 0; } else if (p.y < P.steps[2][0] - 0.1) act(p, 'aisle'); }
      else if (p.st === 'sit') { still(p, dt); if (face(p, 0, dt, 3.4) < 0.25) { act(p, 'sit'); hu.sk = Math.min(1, hu.sk + dt / 1.1); if (hu.sk === 1) { p.st = 'ride'; p.h = 0; p.v = 0; t.seats[p.seat] = p; if (!p.been) { p.been = 1; S.on++; } t.ev.push({ k: 'seat', n: T.load(t) }); } } }
      else if (p.st === 'ride') { p.v = 0; var hold = Math.abs(t.lean[0]) > 2 || Math.abs(t.lean[1]) > 2; act(p, hold ? 'hold' : p.idle === 'phone' ? 'sitphone' : p.idle === 'talk' && p.t % 20 < 8 ? 'sittalk' : 'sit'); }
      else if (p.st === 'rise') { act(p, 'rise'); up(hu, dt / 0.9); if (!hu.sit) { if (p.shift) { var k2 = P.seats[p.next]; p.shift = 0; p.seat = p.next; p.st = 'shift'; p.way = Math.abs(k2.x + 0.36 - p.x) > 0.05 ? [[k2.x + 0.36, P.aisle]] : []; p.way.push([k2.x + 0.36, k2.y]); } else { p.st = 'out'; p.way = outward(t, p); } } }
      else if (p.st === 'shift') { act(p, 'aisle'); if (inside(t, p, 0.9 * p.slow, dt)) { p.st = 'sit'; p.t = 0; hu.sit = P.seat; hu.sk = 0; } }
      else if (p.st === 'out') { act(p, p.y > 0.3 ? 'rail' : 'aisle'); if (inside(t, p, 1.15 * p.slow, dt)) { leave(t, p); p.seat = -1; if (p.aside) { p.st = 'aside'; p.t = 0; var ka = t.people.filter(function (e) { return e.st === 'aside'; }).length; p.way = [outBus(t, P.door.x + 0.95 + ka * 0.5, P.hw + 0.55 + ka % 2 * 0.3)]; continue; } p.st = 'away'; p.t = 0; var L = t.at && t.at.last ? (t.out && t.out(p)) : null, w = L || walkway(t, p); p.way = w; t.ev.push({ k: 'off', n: T.load(t) }); } }
      else if (p.st === 'aside') { if (along(p, 1.1 * p.slow, dt)) face(p, b.h - PI / 2 - 0.5, dt, 3); act(p, p.v > 0.1 ? 'walk' : 'watch'); if (t.ph === 'stop' && t.at && !leaving && !t.seats.some(function (e) { return e && e.to <= t.at.i; })) { p.aside = 0; p.st = 'queue'; p.qi = -1; t.at.board.unshift(p); } }
      else if (p.st === 'away') { act(p, p.t < 1.4 && p.n % 3 === 0 ? 'wave' : 'walk'); if (along(p, 1.25 * p.slow, dt)) { p.st = 'gone'; } }
      else if (p.st === 'refused') { act(p, 'wave'); still(p, dt); if (p.t > 2) { p.st = 'wait'; p.go = 1e9; p.idle = 'phone'; } }
      else if (p.st === 'gone') { still(p, dt); act(p, 'stand'); if (hyp(p.x - b.x, p.y - b.y) > 95) t.people.splice(i, 1); }
      body(t, p);
    }

    /* ---------- the stages of the trip ---------- */
    if (t.ph === 'board') {
      if (!S.t0b && open) S.t0b = t.t; if (T.load(t) >= t.need && !t.full) { t.full = 1; t.ev.push({ k: 'loaded', n: T.load(t) }); }
      if (!T.may(t) && v > 1) { t.ph = 'drive'; S.t0 = t.t; S.load = T.load(t); t.stops.forEach(function (e) { if (T.off(t, e.i)) e.ask = 1; }); t.ev.push({ k: 'go' }); next(t); }
    } else if (t.ph === 'drive') {
      var n = t.stops[t.i], d = n ? hyp(b.x + b.c * P.door.x - n.x, b.y + b.s * P.door.x - n.y) : 1e9, pos = s.nav;
      if (n) {
        t.dist = pos != null && n.at != null ? n.at - pos : n.last ? Math.min(d, t.dist == null ? d : t.dist) : d; if (n.st === 'far' && t.dist < 420) { n.st = 'near'; t.ev.push({ k: 'next', s: n, n: T.off(t) }); } if (n.st === 'near' && t.dist < 160 && !n.bell && T.off(t)) { n.bell = 1; S.bell++; t.ev.push({ k: 'bell', s: n }); }
        t.place = place(t, n); if (v < 0.3 && t.place.ok && t.want) { t.ph = 'stop'; t.at = n; n.st = 'at'; t.calm = false; S.stops.push({ i: n.i, off: t.place.along, side: t.place.side }); t.ev.push({ k: 'at', s: n }); n.board.forEach(function (e, j) { e.go = 0.5 + j * 0.4; }); }
        else if (pos != null && n.at != null && t.dist < -45 && !n.last) { n.st = 'missed'; if (T.off(t) || n.board.length) { S.missed++; t.ev.push({ k: 'missed', s: n, n: T.off(t) }); } t.seats.forEach(function (e) { if (e && e.to === n.i) { e.to = n.i + 1; e.late = 1; } }); t.i++; next(t); }
      }
    } else if (t.ph === 'stop') {
      S.wait += dt; var a = t.at, busy = !t.calm || t.rise > t.t || t.seats.some(function (e) { return e && e.to <= a.i; }) || moving(t) || !a.last && a.board.some(function (e) { return e.st === 'queue' || e.st === 'wait' && e.go < 1e8; }); a.busy = busy;
      if (!busy && !a.done) { a.done = 1; t.ev.push({ k: a.last ? 'arrived' : 'clear', s: a }); } if (a.last && a.done) { t.ph = 'done'; S.t1 = t.t; } else if (v > 1 && !T.may(t)) { if (!a.done) { S.missed++; t.seats.forEach(function (e) { if (e && e.to === a.i) e.to++; }); } a.st = 'past'; t.i++; t.ph = 'drive'; t.at = null; next(t); }
    }
    return t;
  };
  function next(t) { var n = t.stops[t.i]; if (!n || n.made) return; n.made = 1; if (n.last || !t.m.pick) return; var l = n.wait || [], m = Math.min(l.length, 1 + Math.floor(t.rnd() * t.m.pick)); for (var i = 0; i < m; i++) { var q = l[i], far = t.stops.length - 1; n.board.push(person(t, { to: n.i + 1 + Math.floor(t.rnd() * (far - n.i)), x: q.x, y: q.y, h: q.h, spot: q, go: 1 })); } }
  /* how the bus stands at a stop: metres along and sideways between its door and the place where people wait */
  function place(t, n) { var q = inBus(t, n.x, n.y), al = q[0] - t.P.door.x, side = q[1] - t.P.hw, tu = Math.abs(norm(n.h - t.b.h)); return { along: al, side: side, turn: tu, ok: Math.abs(al) < (n.last ? 7 : 9) && side > -0.2 && side < 3.4 && tu < 0.5 }; }
  T.place = place;
  /* off the bus at a stop: a few steps to the side, then on along the footpath */
  function walkway(t, p) { var b = t.b, k = p.n % 2 ? 1 : -1, a = outBus(t, t.P.door.x + k * 0.8, t.P.hw + 1.5 + p.n % 3 * 0.3), c = outBus(t, t.P.door.x + k * (26 + p.n % 5 * 6), t.P.hw + 1.7 + p.n % 3 * 0.3); return [a, c]; }

  /* ---------- the report: only what was measured ---------- */
  T.report = function (t) {
    var S = t.stat, n = S.stops.length, near = n ? S.stops.reduce(function (a, q) { return a + Math.abs(q.off); }, 0) / n : null, all = t.stops.filter(function (q) { return q.ask || q.board.length || q.last; }).length, time = S.t1 && S.t0 != null ? S.t1 - S.t0 : null, svc = Math.round(100 * clamp(1 - S.missed * 0.2 - S.wrong * 0.06, 0, 1)), stop = near == null ? null : Math.round(100 * clamp(1 - Math.max(0, near - 1) / 9, 0, 1));
    return { on: S.on, off: S.off, wrong: S.wrong, missed: S.missed, refused: S.refused, load: S.load || 0, cap: t.cap, comfort: Math.round(S.comfort), jolts: S.brake + S.gas + S.bend, stops: n, asked: all, near: near, time: time, service: svc, stop: stop, score: Math.round(svc * 0.45 + S.comfort * 0.35 + (stop == null ? 100 : stop) * 0.2) };
  };
  T.LINE = LINE; T.go = go; T.along = along; T.face = face; T.still = still;
  return T;
});
