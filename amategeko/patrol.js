/* patrol.js: the police vehicles and the officers on foot of the Kigali drive, as they move. No drawing and no decisions here: who is stopped, and why, is enforce.js.
   A patrol is an ordinary vehicle of traffic.js: it keeps its lane and its distance, gives way and stops at lights like the rest. It only chooses its way:
   the shortest road to the learner. It never jumps to a place. Behind the learner it pulls in, the officer gets out, walks round the vehicle to the
   driver's window, and walks back. Where patrols are, and how many, is invented.
     var P = Patrol.make(r)   P.call(a) P.leave(a) P.far(a) P.step(dt)   P.man(...)  P.walk(man, points, dt) */
(function (f) { var N = typeof module === 'object', T = f(N ? require('./vehicle.js') : window.Vehicle, N ? require('./fleet.js') : window.Fleet); if (N) module.exports = T; else window.Patrol = T; })(function (V, FL) {
  'use strict';
  var PI = Math.PI, REACH = 950;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* where the lamps are, in metres from the rear axle on the ground: forward, up, to the right (tools/amategeko/models/vehicles_police.py); s: which half of the time it is lit */
  var LAMPS = {
    pmoto: [[1.34, 1.035, -0.335, 0, 'b'], [1.34, 1.035, 0.335, 1, 'b'], [1.30, 0.6, -0.3, 1, 'b'], [1.30, 0.6, 0.3, 0, 'b'], [-0.335, 1.475, 0.215, 0, 'b']],
    police: [[0.96, 1.60, -0.48, 0, 'r'], [0.96, 1.60, -0.24, 0, 'r'], [0.96, 1.60, 0.24, 1, 'b'], [0.96, 1.60, 0.48, 1, 'b'], [3.76, 0.667, -0.253, 1, 'b'], [3.76, 0.667, 0.253, 0, 'b']]
  };
  /* how strong a lamp is at the time t: slow, soft, left and right in turn (a little over once a second), never a strobe */
  function beat(t, side) { var z = Math.sin(t * 2 * PI * 1.2 + (side ? PI : 0)); return z <= 0 ? 0 : Math.pow(z, 0.6); }

  function make(r) {
    var c = r.c, W = c.world, T = c.traf, P = { list: [], men: [] }, D = null, De = null, rnd = r.o.rand || Math.random;
    if (T) T.men = P.men;
    function real(n) { return n.e.filter(function (e) { return !e.out && e.a !== e.b; }); }
    function here() { var q = r.m.at; return q && !r.m.off ? { e: q.e, k: q.e.ow ? 1 : r.m.k, s: q.s } : null; }
    /* metres from every junction near by to the beginning of the learner's road, along the roads and with the one-way signs */
    function plan(g) {
      if (!g) return D; if (De && De.e === g.e && De.k === g.k) return D; De = { e: g.e, k: g.k }; var s = g.k > 0 ? g.e.a : g.e.b, h = [[0, s]], i, j; D = {}; D[s] = 0;
      while (h.length) { for (i = 0, j = 1; j < h.length; j++) if (h[j][0] < h[i][0]) i = j; var q = h.splice(i, 1)[0], d = q[0]; if (d > D[q[1]] || d > REACH) continue;
        real(W.nodes[q[1]]).forEach(function (e) { var into = e.b === q[1] ? 1 : -1, n = into > 0 ? e.a : e.b; if (e.ow && into < 0 || e === g.e && into !== g.k) return; var z = d + e.L * (e.paved ? 1 : 1.6); if (D[n] == null || z < D[n]) { D[n] = z; h.push([z, n]); } }); }
      return D;
    }
    function next(i) { var g = here(), d = plan(g), best = null, bz = 1e9; if (!De || !d) return null; if (i === (De.k > 0 ? De.e.a : De.e.b)) return De; real(W.nodes[i]).forEach(function (e) { var k = e.a === i ? 1 : -1, n = k > 0 ? e.b : e.a; if (e.ow && k < 0 || d[n] == null) return; var z = d[n] + e.L; if (z < bz) { bz = z; best = { e: e, k: k }; } }); return best; }
    function on(a) { var q = W.nearest(a.b.mx, a.b.my, a.h); return q ? { e: q.e, k: Math.cos(a.h - q.h) >= 0 ? 1 : -1, s: q.s } : null; }
    /* metres by road from a patrol to the learner, or null when it cannot get there */
    P.far = function (a) { var g = here(), q = on(a), d, o; if (!g || !q) return null; if (q.e === g.e && q.k === g.k && (g.s - q.s) * g.k > 0) return (g.s - q.s) * g.k; d = plan(g); o = T.open(a); return d && d[o.i] != null && d[o.i] < REACH ? o.d + d[o.i] + (g.k > 0 ? g.s : g.e.L - g.s) : null; };
    /* does somebody in this patrol see the learner: ahead of it, or close by */
    P.sees = function (a, m) { var s = r.s, v = V.VEH[s.type], dx = s.x + Math.cos(s.h) * v.wb / 2 - a.b.mx, dy = s.y + Math.sin(s.h) * v.wb / 2 - a.b.my, d = hyp(dx, dy); return d < 22 || d < (m || 85) && dx * a.b.c + dy * a.b.s > d * 0.35; };
    P.add = function (t) { var z = { t: t, model: FL.TYPES[t].model, c: 'white', dust: 0, pas: t === 'pmoto', police: t }, a; T.n++; a = T.spawn(null, z); if (!a) { T.n--; return null; } return join(a); };
    /* at a place (tests, and the first patrol of a drive that begins beside one) */
    P.put = function (t, e, k, s, v) { var a = T.add({ t: t, c: 'white', pas: t === 'pmoto', police: t, v: v || 0 }, e, k, s); if (!a) return null; T.n++; return join(a); };
    function join(a) { a.born = r.t; P.list.push(a); return a; }
    P.call = function (a) { a.goal = next; a.tail = 1; a.rush = 1; a.look = 0; rest(a); T.cut(a); };
    P.leave = function (a) { a.goal = null; a.tail = a.rush = a.warn = 0; rest(a); };
    function rest(a) { a.hs.length = 0; a.side = 0; if (a.halt) { a.halt = a.pk = 0; a.out = 25; } a.watch = 0; }
    /* it stands at the side for a while and watches the traffic */
    P.watch = function (a, sec) { var q = on(a); if (!q || a.hs.length || a.ev[0] && a.ev[0].at - a.d < 55 || q.e.ring || !q.e.paved) return false; a.hs.push({ at: a.d + 24 + a.v * a.v / 4, o: T.room(a, q.e, q.k), t: sec, pk: 0 }); a.watch = 1; return true; };
    /* on the learner's road, behind: metres between the bodies; else null */
    P.behind = function (a) { var g = here(), s = r.s, v = V.VEH[s.type], tx = s.x - Math.cos(s.h) * v.ro, ty = s.y - Math.sin(s.h) * v.ro, dx = tx - a.b.mx, dy = ty - a.b.my, al = dx * a.b.c + dy * a.b.s, la = -dx * a.b.s + dy * a.b.c, q = on(a); if (!g || al < 0 || al > 120 || Math.cos(a.h - s.h) < 0.7) return null; if (q && q.e !== g.e && Math.abs(la) > 4) return null; if (Math.abs(la) > 7) return null; return al - a.veh.L / 2; };
    /* pull in behind the learner, who stands: room for somebody to walk between the two */
    P.pull = function (a, gap) { var q = on(a), z = a.d + Math.max(a.v * a.v / 4.2 + 1, gap - 6.5); if (!q) return; if (a.hs[0] && a.hs[0].mine) return; a.hs.length = 0; a.hs.push({ at: z, o: T.room(a, q.e, q.k), t: 1e9, mine: 1 }); };
    P.step = function (dt) {
      for (var i = P.list.length - 1; i >= 0; i--) { var a = P.list[i]; if (T.list.indexOf(a) < 0) { P.list.splice(i, 1); T.n--; a.gone = 1; continue; }
        /* the learner has turned off: the way is chosen again, but not at every moment */
        if (a.goal && !a.halt && r.t > (a.look || 0)) { a.look = r.t + 1.2; var g = here(), q = on(a); if (g && q) { var ok = q.e === g.e && q.k === g.k && (g.s - q.s) * g.k > -6 || a.last.e === g.e && a.last.k === g.k || a.ev.some(function (z) { return z.to === g.e; }); if (!ok) T.cut(a); } } }
    };
    /* a patrol far away may go (only when nobody looks) */
    P.end = function (a) { var i = P.list.indexOf(a); if (i >= 0) P.list.splice(i, 1); T.drop(a); T.n--; a.gone = 1; };

    /* ---------- officers on foot ---------- */
    P.man = function (who, x, y, h) { var o = { k: 'ped', cop: 'officer-' + who, own: 1, P: { i: 5, x: x, y: y, now: null }, x: x, y: y, h: h, px: 0, py: 0, v: 0, walk: 0, act: 'stand', face: 0, fa: 0.4, fb: 0.4, lift: 0, box: [0, 1].map(function () { var l = [[0, 0], [0, 0]]; l.k = 'man'; return l; }) }; P.boxed(o); c.cops.push(o); P.men.push(o); if (c.near) c.near(r.s, 1); return o; };
    P.out = function (o) { var i = c.cops.indexOf(o); if (i >= 0 && o.own) c.cops.splice(i, 1); i = P.men.indexOf(o); if (i >= 0) P.men.splice(i, 1); if (c.near) c.near(r.s, 1); };
    P.boxed = function (o) { var b = 0.22, B = o.box; if (!B) return; B[0][0][0] = B[1][0][0] = o.x - b; B[0][1][0] = B[1][1][0] = o.x + b; B[0][0][1] = B[1][1][1] = o.y - b; B[0][1][1] = B[1][0][1] = o.y + b; };
    P.turn = function (o, h, dt, sp) { var a = norm(h - o.h), k = (sp || 3) * dt; o.h = norm(o.h + Math.max(-k, Math.min(k, a))); return Math.abs(a); };
    /* does a vehicle come over this place in the next moment? Then one waits */
    function danger(x, y) { return !!T && T.list.some(function (a) { var B = a.b, w = x - B.mx, z = y - B.my; if (Math.abs(w) > 26 || Math.abs(z) > 26 || B.v < 0.4) return false; var al = w * B.c + z * B.s, la = Math.abs(-w * B.s + z * B.c); return la < B.hw + 0.45 && al > -a.veh.L / 2 && al < a.veh.L / 2 + 1 + B.v * 1.7; }); }
    /* one step along points [[x, y], ...]; true: there. The body turns first, then it walks */
    P.walk = function (o, pts, dt, pace) {
      if (!pts.length) { o.v = 0; return true; } var p = pts[0], dx = p[0] - o.x, dy = p[1] - o.y, l = hyp(dx, dy), a, sp; if (l < 0.12) { pts.shift(); if (!pts.length) { o.v = 0; return true; } return false; }
      a = P.turn(o, Math.atan2(dy, dx), dt, 4.2); sp = (pace || 1.45) * Math.max(0, Math.cos(a)); o.act = 'stand'; o.face = 0; if (l > 0.3 && danger(o.x + dx / l * 0.7, o.y + dy / l * 0.7) && !danger(o.x, o.y)) { o.v = 0; o.act = 'watch'; return false; }
      o.v += Math.max(-5 * dt, Math.min(3 * dt, sp - o.v)); sp = Math.min(l, o.v * dt); o.x += dx / l * sp; o.y += dy / l * sp; o.walk += sp; P.boxed(o); return false;
    };
    /* a place beside a vehicle: metres ahead of its middle and to the right */
    P.beside = function (s, v, al, la) { var x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2; return [x + Math.cos(s.h) * al - Math.sin(s.h) * la, y + Math.sin(s.h) * al + Math.cos(s.h) * la]; };
    /* from where he stands round the learner's vehicle to the driver's window (on the left), never through it */
    P.round = function (o, s, v) {
      var x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, dx = o.x - x, dy = o.y - y, al = dx * Math.cos(s.h) + dy * Math.sin(s.h), la = -dx * Math.sin(s.h) + dy * Math.cos(s.h), L = v.L / 2 + 0.75, w = v.W / 2 + 0.62, to = v.moto ? 0.15 : v.L > 6 ? v.L / 2 - 1.3 : 0.35, l = [], e = al >= to ? 1 : -1;
      if (la > -w + 0.1) { if (Math.abs(al) < L) l.push([e * L, Math.max(la, w)]); l.push([e * L, -w]); } else if (Math.abs(al) > L) l.push([e * L, -w]); l.push([to, -w]); return l.map(function (p) { return P.beside(s, v, p[0], p[1]); });
    };
    /* beside the door of his own vehicle */
    P.door = function (a) { var m = a.k === 'moto', al = m ? 0.1 : 0.45, la = -(a.veh.W / 2 + (m ? 0.32 : 0.5)); return [a.b.mx + a.b.c * al - a.b.s * la, a.b.my + a.b.s * al + a.b.c * la]; };
    /* the lamps that are lit now, in the world: [{x, y, up, c, a}] */
    P.lamps = function (t, calm) { var o = []; P.list.forEach(function (a) { if (!a.warn || a.far > 260) return; LAMPS[a.t].forEach(function (q) { var k = calm ? 0.6 : beat(t, q[3]); if (k < 0.03) return; o.push({ a: a, al: q[0], up: q[1], la: q[2], c: q[4], k: k }); }); }); return o; };
    P.here = here; P.rnd = rnd; return P;
  }
  return { make: make, LAMPS: LAMPS, beat: beat };
});
