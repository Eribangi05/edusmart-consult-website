/* mission.js: the missions of the Kigali drive (world.js): what has to be done, what the learner really did, and how good it was. No drawing here (mission-view.js).
   The learner drives with the ordinary vehicle among the ordinary traffic; nothing here moves a vehicle. A step is finished by what the measurements of the drive say
   (belt, signals, speed, place on the road, distances, the officers and crossings of world.js), never by time alone. assess.js measures the whole drive beside it (M.as).
   Texts: data/missions.json. The mistakes are those of world.js; mis.ring (not giving way at a roundabout, Art. 16) is judged here.
     Mission.use(J)   Mission.plan(W, id)   Mission.begin(r, plan)   Mission.tick(M, r, see)   Mission.note(M, id)   Mission.score(M)
     Mission.check(M, ok)  how a check of the papers ended
     Mission.film()  the last seconds of the drive, for the replay      Mission.hail(r)  an officer signals the learner to stop */
(function (f) { var N = typeof module === 'object', T = f(N ? require('./vehicle.js') : window.Vehicle, N ? require('./route.js') : window.Route, N ? require('./walkers.js') : window.Walkers, N ? require('./assess.js') : window.Assess); if (N) module.exports = T; else window.Mission = T; })(function (V, RT, WK, AS) {
  'use strict';
  var J = null, PI = Math.PI, HARD = ['note.cop_bad', 'note.light_bad', 'note.zeb_bad', 'note.ped_close', 'note.hitcar', 'note.crash', 'note.oneway', 'mis.ring'];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function get(id) { return J && J.list.find(function (q) { return q.id === id; }); }
  function hard(id) { return HARD.indexOf(id) >= 0; }

  /* ---------- the way of a mission, found on the map each time ---------- */
  function plan(W, id) {
    var d = get(id), P = function (a) { var p = { x: a[0], y: a[1] }; if (a[2] != null) p.h = a[2]; return p; }, way = RT.plan(W, P(d.from), P(d.to)); if (!way) return null; var o = { d: d, W: W, way: way, at: way.start }, l = way.legs, i;
    /* a cold start: at the right edge, as a car stands that has to move off */
    if (d.cold) { var q = W.nearest(o.at.x, o.at.y, o.at.h), k = Math.cos(o.at.h - q.h) >= 0 ? 1 : -1, p = W.on(q.e, q.s, k * (q.e.w / 2 - 1.05)); o.at = { x: p.x, y: p.y, h: norm(p.h + (k < 0 ? PI : 0)) }; }
    o.parks = (d.park || []).map(function (q) { var g = l.find(function (g) { return g.e.name === q[0]; }), s = g.k > 0 ? q[1] : g.e.L - q[1], p = W.on(g.e, s, g.k * (g.e.w / 2 - 1.0)); return { x: p.x, y: p.y, h: norm(p.h + (g.k < 0 ? PI : 0)), m: q[2] }; });
    /* a space between two parked cars, for parking backwards: [metres from the start of the road, length of the space] */
    if (d.space) { var g0 = l[0], on = function (u, x) { var s = g0.k > 0 ? u : g0.e.L - u, p = W.on(g0.e, s, g0.k * (g0.e.w / 2 - 1.0)); return { x: p.x, y: p.y, h: norm(p.h + (g0.k < 0 ? PI : 0)), m: 5 }; }, half = V.VEH.auto.L / 2; o.space = d.space; o.parks.push(on(d.space[0] - half), on(d.space[0] + d.space[1] + half)); }
    l.forEach(function (g, i) { if ((d.narrow || []).indexOf(g.e.name) >= 0) o.nar = i; });
    for (i = 0; i < l.length; i++) if (l[i].e.ring && o.r0 == null) o.r0 = i; else if (o.r0 != null && o.r1 == null && !l[i].e.ring) o.r1 = i;
    /* a small ring where one only turns back into the same road is not the one the mission is about: the next one is */
    if (o.r1 != null && o.r0 > 0 && l[o.r0 - 1].e === l[o.r1].e) { var r2 = null, r3 = null; for (i = o.r1; i < l.length; i++) if (l[i].e.ring && r2 == null) r2 = i; else if (r2 != null && r3 == null && !l[i].e.ring) r3 = i; if (r3 != null) { o.r0 = r2; o.r1 = r3; } }
    o.zeb = WK.zebras(W).filter(function (z) { return l.some(function (g) { return g.e === z.e && (g !== l[l.length - 1] || way.len - g.at > (g.k > 0 ? z.s : z.e.L - z.s)); }); }); return o;
  }
  /* what world.js needs for the start: where, and the officer who directs above the lights */
  function opts(o) { return { at: o.at, boss: o.d.boss || null, ready: !o.d.cold }; }

  /* ---------- the drive ---------- */
  function begin(r, o) {
    var M = { d: o.d, o: o, r: r, st: {}, why: {}, val: {}, bad: [], soft: [], ev: [], x0: r.s.odo, t0: r.t, sig: { l: -9, r: -9, r0: 0 }, park: [], run: {}, gap: { t: 0, ok: 0 }, lane: [0, 0], nar: { m: 0, off: 0, all: 0 }, done: false, rain: 0, as: AS.begin(r) }, T = r.c.traf;
    if (T && o.d.quiet) { T.list.length = 0; T.n = 0; r.npcs = (r.c.cops || []).concat(r.c.walk ? r.c.walk.list : []); }           /* room to learn: nobody else drives here */
    o.d.steps.forEach(function (q) { M.st[q.id] = ''; }); if (T) M.park = o.parks.map(function (p, i) { return { a: T.park(p.x, p.y, p.h, p.m), min: 99, seen: 0, done: 0 }; });
    if (T && o.d.lead) M.lead = lead(T, o); if (T) r.npcs = r.npcs.concat(T.list.filter(function (a) { return r.npcs.indexOf(a) < 0; }));
    o.way.legs.forEach(function (g) { if ((o.d.narrow || []).indexOf(g.e.name) >= 0) M.nar.all += g.e.L; }); return M;
  }
  /* somebody unhurried ahead on the first road, so that there is a distance to keep. An ordinary vehicle of the traffic: it finds its own way */
  function lead(T, o) {
    /* where the mission is about the one ahead, it drives 30 to 45 metres in front from the first moment, on the learner's road */
    if (o.d.sudden) { for (var w = 32, j = 0; w < 60; w += 4) { j = o.way.legs.findIndex(function (g, i) { var z = o.way.legs[i + 1]; return g.at <= w && (!z || z.at > w) && !g.e.ring && Math.abs(g.s1 - g.s0) > 20; }); if (j < 0) continue; var g1 = o.way.legs[j], u = g1.s0 + g1.k * (w - g1.at), b = T.add({ t: 'hatch', c: 'white', dust: 0.3, v: 2 }, g1.e, g1.k, g1.k > 0 ? u : g1.e.L - u); if (b) { b.brisk = 0.66; T.n++; return b; } } }
    var l = o.way.legs, n = l.findIndex(function (g) { return g.at > 20 && !g.e.ring; }), a, i; if (n < 0) return; T.only = l[n].e;
    for (i = 0; i < 12; i++) { a = T.spawn(24); if (a && /cycle|moto|bus/.test(a.k)) { T.list.splice(T.list.indexOf(a), 1); a = null; } if (a) { a.brisk = 0.6; a.v = Math.min(a.v, 4); T.n++; break; } }
    T.only = null; return a;
  }
  function has(M, id) { return M.st[id] != null; }
  /* a step is over: ok, no (to repeat) or none (it did not come up) */
  function end(M, id, st, why, val) { if (!has(M, id) || M.st[id]) return; M.st[id] = st; if (why) M.why[id] = why; if (val != null) M.val[id] = val; M.ev.push({ k: st, id: id }); }
  /* the step that is on now: the first one that is still open */
  function now(M) { return M.d.steps.find(function (q) { return !M.st[q.id]; }) || null; }
  /* a mistake that was told by world.js, or seen here */
  function note(M, id) { if (M.done || !/^(note|mis)\./.test(id) || /_ok$|_see$|cop_(go|stop|all)|light_(red|amber|green)|cam_/.test(id)) return; M.soft.push(id); AS.note(M.as, id); if (hard(id)) { M.bad.push({ id: id, t: M.r.t }); M.ev.push({ k: 'hard', id: id }); } }
  function count(M, re) { return M.soft.filter(function (x) { return re.test(x); }).length; }

  function tick(M, r, see) {
    if (M.done) return; AS.tick(M.as, r); var s = r.s, m = r.m, v = V.VEH[s.type], W = M.o.W, dt = 1 / 60, sp = Math.abs(s.v), q = m.at, x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, R = M.run;
    if (s.left) M.sig.l = r.t; if (s.right) { M.sig.r = r.t; M.sig.r0 += dt; } else if (r.t - M.sig.r > 2) M.sig.r0 = 0;
    if (see && see.mirror && !R.go) R.mir = 1; if (sp > 0.3 && !R.go) { R.go = r.t; R.sig = r.t - M.sig.l < 4; R.belt = s.belt; }
    /* before moving off */
    if (M.d.rain && !M.rain && s.odo - M.x0 > M.d.rain) { M.rain = r.t; M.ev.push({ k: 'rain' }); }
    events(M, r, v, sp, x, y, dt); if (M.done) return; controls(M, s, see || {}, R, sp, dt, r.t); if (has(M, 'park')) yard(M, r, v, see || {}, sp, x, y, dt);
    if (!M.st.belt && has(M, 'belt')) { if (s.belt && !R.go) end(M, 'belt', 'ok'); else if (R.go) end(M, 'belt', 'no'); }
    if (R.go && sp > 1.5 && !s.belt && M.st.belt === 'ok') { M.st.belt = 'no'; M.ev.push({ k: 'no', id: 'belt' }); }     /* taken off again on the way */
    if (has(M, 'mirror')) { if (R.mir) end(M, 'mirror', 'ok'); else if (R.go) end(M, 'mirror', 'no'); }
    if (R.go && s.hand && sp > 1) R.hand = 1; if (R.go && s.odo - M.x0 > 12) end(M, 'off', R.sig && !R.hand && !count(M, /crash|hit|wall|kerb/) ? 'ok' : 'no');
    /* beside parked cars: how much room the learner left, body to body */
    M.park.forEach(function (p) {
      if (p.done) return; var b = p.a.b, dx = x - b.mx, dy = y - b.my, al = dx * b.c + dy * b.s, la = -dx * b.s + dy * b.c; if (p.a.loose) p.hit = 1; if (Math.abs(al) > (v.L + p.a.veh.L) / 2 + 1 || Math.abs(la) > 6) { if (p.seen && al > 0) { p.done = 1; if (M.park.every(function (z) { return z.done; })) { var g = Math.min.apply(null, M.park.map(function (z) { return z.hit ? 0 : z.min; })); end(M, 'parked', g >= 0.55 ? 'ok' : 'no', null, g); } } return; }
      p.seen = 1; V.body(s).forEach(function (c) { var u = Math.abs((c[0] - b.mx) * b.c + (c[1] - b.my) * b.s), w = Math.abs(-(c[0] - b.mx) * b.s + (c[1] - b.my) * b.c); if (u < p.a.veh.L / 2 + 0.4) p.min = Math.min(p.min, Math.max(0, w - p.a.veh.W / 2)); });
      if (Math.abs(al) < (v.L + p.a.veh.L) / 2 && Math.abs(Math.sin(s.h - b.h)) < 0.2) p.min = Math.min(p.min, Math.max(0, Math.abs(la) - (v.W + p.a.veh.W) / 2));
    });
    if (R.last === m.lt || !q) return stopped(M, r, v, x, y, dt); var d10 = r.t - (R.t1 || r.t); R.last = m.lt; R.t1 = r.t;            /* the rest ten times a second, with the place on the road */
    var l = M.o.way.legs, e = q.e, side = q.d * m.k, st = sp * d10;
    l.forEach(function (g, i) { if (g.e === e) R.i = i; });
    /* narrow streets: driven along them, on the right, clear of the kerb. Beside a parked car nobody can stay on the right */
    if (has(M, 'narrow') && !M.st.narrow) {
      if (M.d.narrow.indexOf(e.name) >= 0 && !m.off) { R.nar = 1; M.nar.m += st; if (side < -0.5 && !M.park.some(function (p) { return hyp(p.a.x - x, p.a.y - y) < 24; })) M.nar.off += st; }
      else if (R.nar && R.i > M.o.nar && M.nar.m > M.nar.all * 0.75 && M.park.every(function (p) { return p.done; })) end(M, 'narrow', M.nar.off < M.nar.m * 0.25 && !count(M, /kerb|wall|crash/) ? 'ok' : 'no');
    }
    ring(M, r, v, x, y, l, e, side, st); follow(M, r, v, d10); beside(M, r, v, x, y);
    /* slower in the rain, as far as the roundabout */
    if (has(M, 'calm') && !M.st.calm) { var z = R.calm || (R.calm = [0, 0]); if (R.in) end(M, 'calm', z[0] && z[1] > z[0] * 0.15 ? 'no' : 'ok', null, z[0] ? 1 - z[1] / z[0] : null); else if (M.rain && r.t - M.rain > 6) { z[0] += st; if (s.v * 3.6 > 36.5) z[1] += st; } }
    /* earth roads: slowly all the way. Down a long slope: in gear and not too fast. Both figures are our own practice values, the texts say so */
    if (has(M, 'earth') && !M.st.earth) { var ea = R.ea || (R.ea = [0, 0, 0]); if (!e.paved) { ea[0] += st; if (sp * 3.6 > 32) ea[1] += st; ea[2] = 0; } else if (ea[0] > 150) { ea[2] += st; if (ea[2] > 30) end(M, 'earth', ea[1] < ea[0] * 0.15 ? 'ok' : 'no', null, 1 - ea[1] / ea[0]); } }
    if (has(M, 'down') && !M.st.down) { var gd = W.grade(x, y), dn = R.dn || (R.dn = { m: 0, fast: 0, co: 0, bad: 0, flat: 0 }), lo = gd[0] * Math.cos(s.h) + gd[1] * Math.sin(s.h); if (lo < -0.035 && s.v > 2) { dn.m += st; dn.flat = 0; if (sp * 3.6 > 52) dn.fast += st; dn.co = s.gear === 'N' || s.gear === 0 || s.clutch > 0.8 ? dn.co + d10 : 0; if (dn.co > 4) dn.bad = 1; } else if (dn.m > 60) { dn.flat += st; if (dn.flat > 40) end(M, 'down', dn.bad || dn.fast > dn.m * 0.15 ? 'no' : 'ok'); } }
    if (m.lim) R.lim = 1;
    /* the lights: past the line, as world.js has judged it */
    if (has(M, 'light') && !M.st.light) { var g1 = m.lamp; if (g1 && !R.lamp) R.lamp = { P: g1.P, bad: m.light_.bad }; if (R.lamp && (!g1 || g1.over)) end(M, 'light', m.light_.bad > R.lamp.bad ? 'no' : 'ok'); }
    /* officers: world.js has counted when the learner went past the line */
    ['cop', 'boss'].forEach(function (k) { if (!has(M, k) || M.st[k]) return; var P = k === 'boss' ? r.c.lights.find(function (p) { return p.boss; }) : r.c.duty.find(function (p) { return !p.boss && hyp(p.x - M.d.post[0], p.y - M.d.post[1]) < 20; }), z = R[k] || (R[k] = { bad: 0 }); if (!P) return; if (m.pol && m.pol.P === P) { z.on = 1; z.bad = m.cop.bad; } else if (z.on && hyp(P.x - x, P.y - y) < 40) { end(M, k, m.cop.bad > z.bad ? 'no' : 'ok'); } });
    /* crossings on the way: gone over the last one */
    if (has(M, 'cross') && !M.st.cross) { M.o.zeb.forEach(function (z) { if (z.e === e && (q.s - z.s) * m.k > 4 + v.L / 2 || l.some(function (g, i) { return g.e === z.e && i < R.i; })) { R.z = R.z || {}; R.z[z.i] = 1; } }); if (R.z && M.o.zeb.every(function (z) { return R.z[z.i]; })) end(M, 'cross', count(M, /zeb_bad|ped_close/) ? 'no' : m.foot.ok ? 'ok' : 'none'); }
    stopped(M, r, v, x, y, dt);
  }
  /* what happens on the way: the vehicle ahead brakes hard, something fails, an officer checks the papers. Each comes once, where the mission says (metres driven),
     and only when it is safe to let it come: nobody is put in front of the learner out of nothing */
  function events(M, r, v, sp, x, y, dt) {
    var s = r.s, R = M.run, d = M.d, o = s.odo - M.x0, q = r.m.at;
    if (d.sudden && !M.st.sudden) {
      var z = R.su, a, c = Math.cos(s.h), n = Math.sin(s.h); if (!z) { if (o < d.sudden || s.v < 5.5 || !q || q.e.ring || r.m.off || !r.c.traf) return; a = ahead(r, v, x, y); if (!a || a.g < 6 || a.g > 38 || a.a.v < 4) return; z = R.su = { a: a.a, t: r.t, v: s.v, g: a.g, hits: count(M, /hitcar|tapcar/) }; z.a.slam = 1; M.ev.push({ k: 'event', id: 'sudden' }); return; }
      a = z.a; var g = (a.b.mx - x) * c + (a.b.my - y) * n - (v.L + a.veh.L) / 2; if (g > -v.L) z.g = Math.min(z.g, Math.max(0, g)); if (count(M, /hitcar|tapcar/) > z.hits) { a.slam = 0; end(M, 'sudden', 'no', null, 0); } else if (r.t - z.t > 4.5 && (sp < 1 || r.t - z.t > 7)) { a.slam = 0; end(M, 'sudden', z.g >= 1 ? 'ok' : 'no', null, z.g); } return;
    }
    /* a fault: the lamp of the temperature comes on. Stop at the edge where it is allowed, warn the others, switch off */
    if (d.fault) {
      if (!R.ft) { if (o > d.fault && q && !q.e.ring && s.v > 2) { R.ft = { o: s.odo, t: r.t }; M.ev.push({ k: 'event', id: 'fault' }); } return; } var F = R.ft;
      if (!M.st.pull) { if (sp > 0.5) { F.sig = r.t - M.sig.r < 4; F.told = 0; } if (s.odo - F.o > 260) { end(M, 'pull', 'no'); } else if (sp < 0.05) { F.s = (F.s || 0) + dt; if (F.s > 0.8) { var w = place(r, v, M.o.W, q, x, y); if (w) { if (F.told !== w) { F.told = w; M.ev.push({ k: 'where', id: w }); } } else end(M, 'pull', F.sig ? 'ok' : 'no', null, s.odo - F.o); } } else F.s = 0; if (!M.st.pull) return; }
      if (!M.st.warn) { if (s.haz && sp < 0.3) end(M, 'warn', 'ok'); else if (!s.on) end(M, 'warn', 'no'); } if (!M.st.cut && !s.on && sp < 0.05 && s.hand) end(M, 'cut', 'ok'); if (sp > 1.5) { end(M, 'warn', 'no'); end(M, 'cut', 'no'); }
      if (M.st.warn && M.st.cut) finish(M, r); return;
    }
    /* a check of the papers: an officer on the way signals to stop. Everybody can be checked, also who drives well */
    if (d.check && !M.st.check && !R.ck) { var p = (r.c.cops || []).find(function (c) { return hyp(c.x - x, c.y - y) < 58 && (c.x - x) * Math.cos(s.h) + (c.y - y) * Math.sin(s.h) > 14; }); if (p && o > d.check && s.v > 2) { R.ck = 1; M.ev.push({ k: 'hail', id: 'check' }); } }
  }
  function ahead(r, v, x, y) { var s = r.s, c = Math.cos(s.h), n = Math.sin(s.h), best = null; (r.c.traf ? r.c.traf.list : []).forEach(function (a) { if (a.park || a.k === 'cycle' || a.k === 'moto' || a.police) return; var dx = a.b.mx - x, dy = a.b.my - y, al = dx * c + dy * n, la = -dx * n + dy * c, g = al - (v.L + a.veh.L) / 2; if (al > 0 && Math.abs(la) < 1.7 && Math.cos(a.h - s.h) > 0.9 && (!best || g < best.g)) best = { a: a, g: g }; }); return best; }
  /* the view tells how the check ended: the learner stopped, or drove on */
  function check(M, ok) { end(M, 'check', ok ? 'ok' : 'no'); }

  /* the switches: each one has to be used while the vehicle stands (or, for lamps and wipers, when they are needed) */
  function controls(M, s, C, R, sp, dt, t) {
    function at(id, on, late) { if (!has(M, id) || M.st[id]) return; if (on) end(M, id, 'ok'); else if (late) end(M, id, 'no'); }
    R.hz = s.haz ? 2 : R.hz ? 1 : 0; R.tl = s.left && !s.haz ? (R.tl || 0) + dt : 0; R.tr = s.right && !s.haz ? (R.tr || 0) + dt : 0;
    at('engine', s.on, R.go); at('lamps', C.lights, R.go); at('wipe', C.wiper && (!M.d.rain || M.rain), M.d.rain ? M.rain && t - M.rain > 14 : R.go); at('sigl', R.tl > 0.6, R.go); at('sigr', R.tr > 0.6, R.go); at('haz', R.hz === 1, R.go); at('horn', C.horn, R.go);
    if (M.d.wx === 'night' && M.st.lamps === 'ok' && !C.lights && sp > 2) { R.dark = (R.dark || 0) + dt; if (R.dark > 3) { M.st.lamps = 'no'; M.ev.push({ k: 'no', id: 'lamps' }); } }
  }
  /* reversing, parking between two cars, leaving, and moving off on a slope: measured from where the vehicle really is */
  function yard(M, r, v, C, sp, x, y, dt) {
    var s = r.s, R = M.run, q = r.m.at, g0 = M.o.way.legs[0], Z = M.o.space; if (!q || q.e !== g0.e) return; var u = g0.k > 0 ? q.s : q.e.L - q.s, rh = M.o.W.on(q.e, q.s).h + (g0.k < 0 ? PI : 0), dh = Math.abs(norm(s.h - rh)), hits = count(M, /crash|hit|park|wall/);
    if (s.v < -0.15 && !M.st.look) end(M, 'look', C.mirror ? 'ok' : 'no');
    if (!M.st.back) {
      var b = R.back; if (s.v < -0.1 && !b) b = R.back = { x: x, y: y, h: s.h, o: s.odo, v: 0, la: 0, hits: count(M, /kerb|wall|crash|hit/) };
      if (b) { b.v = Math.max(b.v, sp); b.la = Math.max(b.la, Math.abs(-(x - b.x) * Math.sin(b.h) + (y - b.y) * Math.cos(b.h))); var d = -((x - b.x) * Math.cos(b.h) + (y - b.y) * Math.sin(b.h)); if (d >= 11.5) { b.ok = 1; if (sp < 0.1) end(M, 'back', b.la < 0.9 && b.v < 3.1 && count(M, /kerb|wall|crash|hit/) === b.hits ? 'ok' : 'no', null, d); } if (!b.ok && s.v > 0.5) R.back = null; else if (b.ok && s.v > 0.5) end(M, 'back', 'no'); }
      if (u > Z[0] + Z[1]) { end(M, 'look', 'no'); end(M, 'back', 'no'); }
    }
    if (!M.st.park) {
      var ed = edge(r, v), In = u > Z[0] + v.L / 2 - 0.3 && u < Z[0] + Z[1] - v.L / 2 + 0.3; R.ps = sp < 0.05 && In ? (R.ps || 0) + dt : 0;
      if (R.ps > 0.6 && s.hand) { if (ed <= 0.75 && dh < 0.15) { end(M, 'park', hits ? 'no' : 'ok', null, ed); R.pk = s.odo; } else if (R.pt !== 1) { R.pt = 1; M.ev.push({ k: 'say', id: 'edge' }); } } else if (R.ps > 3 && !s.hand && ed <= 0.75 && !R.ph) { R.ph = 1; M.ev.push({ k: 'say', id: 'hand' }); } if (sp > 0.3) R.pt = R.ph = 0;
      if (u > Z[0] + Z[1] + v.L + 9) { end(M, 'park', 'no'); end(M, 'out', 'no'); }
    } else if (!M.st.out && s.v > 0.3) end(M, 'out', r.t - M.sig.l < 4 ? 'ok' : 'no');
    if (M.st.out && !M.st.hill) {
      var gr = M.o.W.grade(x, y), up = gr[0] * Math.cos(s.h) + gr[1] * Math.sin(s.h), h = R.hill; if (up > 0.035 && sp < 0.05 && s.hand) { R.hs = (R.hs || 0) + dt; if (R.hs > 1) h = R.hill = { x: x, y: y, c: Math.cos(s.h), n: Math.sin(s.h), roll: 0 }; } else if (sp > 0.3) R.hs = 0;
      if (h) { var f = (x - h.x) * h.c + (y - h.y) * h.n; h.roll = Math.max(h.roll, -f); if (f > 4) end(M, 'hill', h.roll < 0.5 ? 'ok' : 'no', null, h.roll); } else if (u > 0.75 * q.e.L) end(M, 'hill', 'no');
    }
  }
  /* room beside motorcycles and bicycles while the learner goes past them (Art. 21: one metre) */
  function beside(M, r, v, x, y) {
    if (!has(M, 'metre') || M.st.metre || !r.c.traf) return; var s = r.s, c = Math.cos(s.h), n = Math.sin(s.h), R = M.run, P = R.near || (R.near = {});
    r.c.traf.list.forEach(function (a) {
      if (a.k !== 'moto' && a.k !== 'cycle' || a.park) return; var dx = a.b.mx - x, dy = a.b.my - y, al = dx * c + dy * n, la = Math.abs(-dx * n + dy * c), L = (v.L + a.veh.L) / 2, z = P[a.id]; if (Math.cos(a.h - s.h) < 0.8 || la > 5) { delete P[a.id]; return; }
      if (al > L) { P[a.id] = { min: 9 }; return; } if (!z) return; if (al > -L) { if (s.v > a.v + 0.2) z.min = Math.min(z.min, la - v.W / 2 - a.veh.W / 2); return; } delete P[a.id]; if (z.min > 8) return; R.met = Math.min(R.met == null ? 9 : R.met, Math.max(0, z.min)); if (z.min < 0.85) end(M, 'metre', 'no', null, R.met);
    });
  }
  /* the roundabout: who is in it goes first; right signal before leaving; the planned exit */
  function ring(M, r, v, x, y, l, e, side, st) {
    var o = M.o, R = M.run, s = r.s; if (o.r0 == null) return; var W = o.W, into = l[o.r0], n = W.nodes[into.k > 0 ? into.e.a : into.e.b].p, d = hyp(n[0] - x, n[1] - y), nose = v.L - v.ro - v.wb / 2;
    if (!R.in && !e.ring && d < 90 && d > 30) { M.lane[0] += st; if (side > 0) M.lane[1] += st; }
    if (!R.in && d < 30 && M.lane[0] > 20) end(M, 'lane', M.lane[1] > M.lane[0] * 0.7 ? 'ok' : 'no');
    if (!R.in) {
      var near = d < 30 ? round(r, W, n) : null; if (near && d < 14 && Math.abs(s.v) < 0.4) R.wait = 1;
      if (d < nose + 0.8 && l[o.r0 - 1] && l[o.r0 - 1].e === e || e.ring) { R.in = 1; R.x = 0; end(M, 'lane', 'no'); if (near && Math.abs(s.v) > 0.6) { end(M, 'ring', 'no'); note(M, 'mis.ring'); } else end(M, 'ring', 'ok'); }
      return;
    }
    if (e.ring) { R.on = 1; return; }
    if (R.on && !R.out && l[o.r0 - 1].e !== e) { R.out = 1; end(M, 'sig', r.t - M.sig.r < 2.5 && M.sig.r0 > 0.5 ? 'ok' : 'no'); end(M, 'exit', e === l[o.r1].e ? 'ok' : 'no'); }
  }
  /* a vehicle in the ring that would be at the entry within two seconds */
  function round(r, W, n) { var T = r.c.traf, f = null; if (T) T.list.forEach(function (a) { var b = a.b, dx = n[0] - b.mx, dy = n[1] - b.my, d = hyp(dx, dy); if (f || d > 16 || a.v < 1 || dx * b.c + dy * b.s < d * 0.3 || d - a.veh.L / 2 > a.v * 2) return; var q = W.nearest(b.mx, b.my, b.h); if (q && q.e.ring) f = a; }); return f; }
  /* the distance to the vehicle in front, in seconds at the present speed */
  function follow(M, r, v, dt) {
    if (!has(M, 'gap') || M.st.gap) return; var s = r.s, T = r.c.traf, x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, c = Math.cos(s.h), n = Math.sin(s.h), g = 99; if (!T || s.v < 3 || r.m.at.e.ring) return;
    T.list.forEach(function (a) { if (a.park) return; var dx = a.b.mx - x, dy = a.b.my - y, al = dx * c + dy * n, la = -dx * n + dy * c; if (al > 0 && Math.abs(la) < 1.9 && Math.cos(a.h - s.h) > 0.85) g = Math.min(g, al - (v.L + a.veh.L) / 2); }); M.gap.now = g < 60 ? g / s.v : null; if (g < 60 && (!M.d.rain || M.rain)) { M.gap.t += dt; if (g / s.v >= (M.d.secs || 2)) M.gap.ok += dt; }
  }
  /* the end: the vehicle stands at the right edge near the place shown, secured */
  function edge(r, v) { var q = r.m.at; return !q || r.m.off ? 9 : q.e.w / 2 - q.d * r.m.k - v.W / 2; }
  function stopped(M, r, v, x, y, dt) {
    var s = r.s, E = M.o.way.end, R = M.run, q = r.m.at; if (!q || hyp(E.x - x, E.y - y) > 32 || !M.o.way.legs.some(function (g, i) { return i > M.o.way.legs.length - 3 && g.e === q.e; })) { R.still = 0; return; }
    if (Math.abs(s.v) > 0.3) R.sigr = r.t - M.sig.r < 4; if (Math.abs(s.v) > 0.05) { R.still = 0; R.told = 0; return; } R.still = (R.still || 0) + dt; var g = edge(r, v);
    if (R.still > 1 && !s.hand && !R.told) { R.told = 1; M.ev.push({ k: 'say', id: g > 1.3 ? 'edge' : 'hand' }); }
    if (R.still < 0.6 || !s.hand) return; if (g > 1.3) { if (R.told !== 2) { R.told = 2; M.ev.push({ k: 'say', id: 'edge' }); } return; }
    end(M, 'stop', R.sigr && g > -0.35 ? 'ok' : 'no', null, g); if (has(M, 'gap')) end(M, 'gap', M.gap.t < 3 ? 'none' : M.gap.ok >= M.gap.t * 0.7 ? 'ok' : 'no', null, M.gap.t < 3 ? null : M.gap.ok / M.gap.t);
    if (has(M, 'pace')) end(M, 'pace', !R.lim ? 'none' : count(M, /note\.limit/) ? 'no' : 'ok'); if (has(M, 'earth') && R.ea && R.ea[0] > 150) end(M, 'earth', R.ea[1] < R.ea[0] * 0.15 ? 'ok' : 'no', null, 1 - R.ea[1] / R.ea[0]);
    if (has(M, 'down') && R.dn && R.dn.m > 40) end(M, 'down', R.dn.bad || R.dn.fast > R.dn.m * 0.15 ? 'no' : 'ok');
    if (has(M, 'metre') && R.met != null) end(M, 'metre', 'ok', null, R.met);
    finish(M, r);
  }
  /* the whole drive is judged at its end: the side of the road, the turns, the smoothness (assess.js) */
  function finish(M, r) {
    var a = M.as; if (has(M, 'keep')) end(M, 'keep', a.side[0] < 60 ? 'none' : a.side[1] < a.side[0] * 0.08 && !count(M, /note\.(right|oneway)/) ? 'ok' : 'no', null, a.side[0] ? 1 - a.side[1] / a.side[0] : null);
    if (has(M, 'turns')) end(M, 'turns', !a.turn[1] ? 'none' : a.turn[0] === a.turn[1] ? 'ok' : 'no', null, a.turn[1] ? a.turn[0] / a.turn[1] : null); if (has(M, 'smooth')) { var k = a.jerk.brake + a.jerk.gas + a.jerk.bend; end(M, 'smooth', k < 2 ? 'ok' : 'no', null, k); }
    M.d.steps.forEach(function (q) { end(M, q.id, q.none ? 'none' : 'no'); }); M.done = true; M.time = r.t - M.t0; M.way = r.s.odo - M.x0; var s = M.d.steps.filter(function (q) { return M.st[q.id] !== 'none'; }); M.mark = AS.result(a, r, { ok: s.filter(function (q) { return M.st[q.id] === 'ok'; }).length, of: s.length }); M.ev.push({ k: 'done' });
  }
  /* 3 stars: every step right, no serious mistake, at most one small note. 2: at most one serious mistake and two steps to repeat. 1: the end was reached */
  function score(M) { var no = M.d.steps.filter(function (q) { return M.st[q.id] === 'no'; }).length, b = M.bad.length, s = M.soft.length - b; return { stars: !no && !b && s < 2 ? 3 : b < 2 && no < 3 ? 2 : 1, no: no, bad: b, soft: s }; }

  /* ---------- the last seconds of a free drive, for the replay: the same row as the recordings of academy.js, 15 times a second ---------- */
  function film(sec) {
    var l = [], n = 0, F = { l: l }; sec = sec || 9;
    F.add = function (r) {
      if (n++ % 4) return; var s = r.s; l.push([s.x, s.y, s.h, s.v, s.steer, s.gear, s.gas, s.brake, s.clutch, s.left ? 1 : 0, s.right ? 1 : 0, s.haz ? 1 : 0, s.a, s.foot ? 1 : 0, r.t, s.on ? s.w : 0, 0, s.front, s.rear, 0,
        (r.npcs || []).filter(function (q) { return Math.abs(q.x - s.x) + Math.abs(q.y - s.y) < 70; }).map(function (q) { var o = Object.assign({}, q); if (q.b) o.b = Object.assign({}, q.b); if (q.hum) o.hum = Object.assign({}, q.hum); return o; }), r.m.light]); while (l.length > 2 && r.t - l[0][14] > sec) l.shift();
    };
    /* the seconds round the mistake at t, kept for as long as somebody looks at them */
    F.cut = function (id, t, c) { var a = l.filter(function (q) { return q[14] >= t - 5; }); return { id: 'mis', mis: 1, faults: [{ id: id, t: t }], recs: a.length > 1 ? a : l.slice(), c: c }; }; return F;
  }

  /* ---------- stopped by an officer, after a serious mistake close to him. Training only: he raises an arm (Decree 85/01, Art. 5: everybody stops) and the learner parks at the edge ---------- */
  var REACH = 60, GONE = 220;
  function hail(r, id) {
    var s = r.s, c = Math.cos(s.h), n = Math.sin(s.h), best = null, bz = 1e9; if (r.c.cops) r.c.cops.forEach(function (o) { var dx = o.x - s.x, dy = o.y - s.y, d = hyp(dx, dy), z = d - 25 * (dx * c + dy * n) / (d || 1) + (o.P.now && o.P.men && o.P.men[0] === o && !o.P.lights ? 12 : 0); if (d < REACH && z < bz) { bz = z; best = o; } }); if (!best) return null;     /* one who stands ahead and at the edge is seen best */
    var H = { o: best, id: id, st: 'hail', odo: s.odo, t: r.t, h: best.h, told: 0, ev: [] }; r.blow = { k: 'stop', vol: 1 }; r.c.hail = H; r.c.after = function (r, dt) { step(H, r, dt); }; return H;
  }
  function step(H, r, dt) {
    var s = r.s, o = H.o, v = V.VEH[s.type], P = o.P, W = r.c.world, x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, d = hyp(o.x - x, o.y - y), t = r.t - H.t, a = norm(Math.atan2(y - o.y, x - o.x) - H.h);
    if (H.st !== 'hail') return; if (d < 110 && (t < 12 || d < 45)) { H.h = norm(H.h + Math.max(-4 * dt, Math.min(4 * dt, a))); o.h = H.h; o.act = 'up'; o.face = 0; if (P.now && P.men[0] === o && (P.boss || !P.lights)) { P.now.g = -1; P.now.t = 0; } }        /* arm up in the middle: everybody waits, not only the learner */
    if (s.odo - H.odo > GONE) { H.st = 'gone'; H.ev.push('gone'); free(H, r); return; }
    if (Math.abs(s.v) > 0.05) { H.still = 0; return; } H.still = (H.still || 0) + dt; if (H.still < 0.7) return; var q = r.m.at, w = place(r, v, W, q, x, y); if (w) { if (H.told !== w) { H.told = w; H.ev.push(w); } return; } H.st = 'stand'; H.ev.push('stand'); free(H, r);
  }
  /* may one stand here: at the right edge, not in a junction, not on a crossing or in the five metres before it (Art. 33) */
  function place(r, v, W, q, x, y) {
    if (!q || r.m.off && q.off > q.e.w / 2 + 3) return 'edge'; if (q.e.ring || [q.e.a, q.e.b].some(function (i) { var n = W.nodes[i]; return n.e.length > 2 && hyp(n.p[0] - x, n.p[1] - y) < 9; })) return 'junction';
    if (WK.zebras(W).some(function (z) { return z.e === q.e && Math.abs(z.s - q.s) < 5 + v.L / 2 + 1.5; })) return 'zebra'; return edge(r, v) > 1.3 ? 'edge' : null;
  }
  function free(H, r) { r.c.after = null; r.c.hail = null; }

  return { use: function (j) { J = j; }, data: function () { return J; }, get: get, hard: hard, plan: plan, opts: opts, begin: begin, tick: tick, note: note, now: now, score: score, film: film, hail: hail, free: free, check: check, edge: edge, place: place, HARD: HARD };
});
