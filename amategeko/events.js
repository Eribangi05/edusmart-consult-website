/* events.js: what happens on the way of a free drive or a career job: a vehicle that has broken down (hazard lights, triangle behind it), works on the road
   (sign A.15, cones, a works vehicle) and a vehicle ahead that brakes hard. No drawing here (props3d.js, ground3d.js) and no money.
   Where and when is invented: only on a straight piece of a paved road, away from junctions, crossings, officers, cameras and bridges, and at least 170 metres ahead, so
   that nobody is surprised out of nothing. The others on the road go round it by themselves (traffic.js).
   What is judged: room beside it, the speed beside it (both our own practice values) and whether those who come the other way could go first.
     var E = Events.make(r, W, { rnd, way: function () { return route or null }, zebras, keep: [places to keep away from] })
     E.tick(dt)     E.props: what ground3d.js draws     E.n, E.ok: how many were met, how many went well     E.put(kind) at once (tests) */
(function (f) { var n = typeof module === 'object', T = f(n ? require('./vehicle.js') : window.Vehicle); if (n) module.exports = T; else window.Events = T; })(function (V) {
  'use strict';
  var PI = Math.PI, ROOM = 0.55, SLOW = 43, FIRST = [350, 350], NEXT = [600, 600], NEAR = 170, FAR = 300;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function make(r, W, o) {
    var rnd = o.rnd || Math.random, keep = (o.keep || []).map(function (q) { return q.x == null ? W.on(q.e, q.s) : q; }), T = r.c.traf, v = V.VEH[r.s.type], E = { props: [], n: 0, ok: 0, cur: null, log: [] }, at = r.s.odo + FIRST[0] + rnd() * FIRST[1], lt = 0, look = 0, turn = Math.floor(rnd() * 2);
    function joins(n) { return W.nodes[n].e.filter(function (e) { return !e.out; }).length > 2; }
    /* the roads ahead: of the chosen way, or straight on */
    function roads(q, k) {
      var l = [], way = o.way && o.way(), i = way ? way.legs.findIndex(function (g) { return g.e === q.e && g.k === k; }) : -1, d = k > 0 ? q.e.L - q.s : q.s, e = q.e; l.push({ e: e, k: k, d: -(e.L - d) });
      while (d < FAR) {
        var n, h, p; if (i >= 0) { n = way.legs[++i]; if (!n) break; } else { var b = k > 0 ? e.b : e.a; p = W.on(e, k > 0 ? e.L : 0); h = p.h + (k < 0 ? PI : 0); n = W.nodes[b].e.filter(function (x) { return x !== e && !x.out && x.a !== x.b && (!x.ow || x.a === b); }).map(function (x) { var kk = x.a === b ? 1 : -1, z = W.on(x, kk > 0 ? 0 : x.L); return { e: x, k: kk, t: Math.abs(norm(z.h + (kk < 0 ? PI : 0) - h)) }; }).sort(function (x, y) { return x.t - y.t; })[0]; if (!n || n.t > 0.9) break; }
        l.push({ e: n.e, k: n.k, d: d }); d += n.e.L; e = n.e; k = n.k;
      } return l;
    }
    function fits(e, k, s) {
      if (e.ring || !e.paved || e.c > 6 || e.w < 6 || s < (joins(e.a) ? 48 : 30) || e.L - s < (joins(e.b) ? 48 : 30)) return false; var p = W.on(e, s), i; for (i = -30; i <= 30; i += 10) if (Math.abs(norm(W.on(e, Math.max(0, Math.min(e.L, s + i))).h - p.h)) > 0.13) return false;
      if (W.decks && W.decks.length && W.deck(p.x, p.y, 3)) return false; var far = function (q, m) { return hyp(q.x - p.x, q.y - p.y) > m; };
      return (o.zebras || []).every(function (q) { return far(q, 48); }) && keep.every(function (q) { return far(q, 70); }) && (r.c.duty || []).concat(r.c.lights || []).every(function (q) { return far(q, 75); }) && T.list.every(function (a) { return far(a, 9); });
    }
    function place() { var q = r.m.at, l, i, d; if (!q || r.m.off || q.e.ring) return null; l = roads(q, r.m.k); for (i = 0; i < l.length; i++) for (d = Math.max(NEAR, l[i].d + 30); d < Math.min(FAR, l[i].d + l[i].e.L); d += 9) { var s = l[i].k > 0 ? d - l[i].d : l[i].e.L - (d - l[i].d); if (fits(l[i].e, l[i].k, s)) return { e: l[i].e, k: l[i].k, s: s }; } return null; }
    /* u: metres along the way from the middle of the place (behind it: below 0), d: metres to the right of the middle of the road */
    function spot(g, u, d) { var p = W.on(g.e, g.s + g.k * u, g.k * d); return { x: p.x, y: p.y, h: norm(p.h + (g.k < 0 ? PI : 0)) }; }
    function prop(k, g, u, d, far) { var p = spot(g, u, d); E.props.push({ mesh: 1, prop: k, x: p.x, y: p.y, h: p.h, v: 0, up: 0, down: 0, tilt: 0 }); return p; }
    function stand(kind, g) {
      var edge = g.e.w / 2, m = Math.floor(rnd() * 3), a = T.park(0, 0, 0, m, kind === 'works' ? 'pickup' : null), ty = a.veh, d = edge - ty.W / 2 - 0.3, p = spot(g, -ty.wb / 2, d); T.lay(a, p.x, p.y, p.h); a.blL = a.blR = true;
      if (kind === 'works') { a.c = 'white'; prop('works', g, -62, edge + 0.55); [[-24, 0], [-20, 0.25], [-16, 0.5], [-12, 0.75], [-8, 1]].forEach(function (q) { prop('cone', g, q[0] - ty.L / 2 + 4, edge - 0.25 - (ty.W + 0.25) * q[1]); }); [0.2, 0.5, 0.8].forEach(function (q) { prop('cone', g, (q - 0.5) * ty.L, edge - 0.5 - ty.W); }); prop('cone', g, ty.L / 2 + 2, edge - 1.2); }
      else prop('triangle', g, -32, d);
      E.cur = { kind: kind, g: g, a: a, h: p.h, min: 99, top: 0, t: r.t }; return E.cur;
    }
    function clear() { var c = E.cur; if (c && c.a && c.kind !== 'brake') { T.drop(c.a); T.n--; } if (c && c.kind === 'brake') c.a.slam = 0; E.props.length = 0; E.cur = null; r.pass = false; at = Math.max(at, r.s.odo + NEXT[0] + rnd() * NEXT[1]); }
    function over(ok, id) { var c = E.cur; c.done = 1; E.n++; if (ok) E.ok++; E.log.push([c.kind, id]); r.note(id); at = r.s.odo + NEXT[0] + rnd() * NEXT[1]; }
    /* the one in front of the learner, in the same lane */
    function ahead(x, y) { var s = r.s, c = Math.cos(s.h), n = Math.sin(s.h), b = null; T.list.forEach(function (a) { if (a.park || a.loose || a.police || a.k === 'cycle' || a.halt || a.pass) return; var dx = a.b.mx - x, dy = a.b.my - y, u = dx * c + dy * n, w = -dx * n + dy * c, g = u - (v.L + a.veh.L) / 2; if (u > 0 && Math.abs(w) < 1.6 && Math.cos(a.h - s.h) > 0.95 && (!b || g < b.g)) b = { a: a, g: g }; }); return b; }
    function brake(x, y) { var q = r.m.at, b; if (!q || q.e.ring || r.m.off || r.s.v < 6.5 || r.m.pol || r.m.lamp || q.s < 30 || q.e.L - q.s < 60) return false; b = ahead(x, y); if (!b || b.g < 9 || b.g > 36 || b.a.v < 5) return false; b.a.slam = 1; E.cur = { kind: 'brake', a: b.a, t: r.t, min: b.g, hit: r.m.hits || 0, tap: r.m.hitT }; return true; }
    function braking(c, x, y) {
      var s = r.s, g = (c.a.b.mx - x) * Math.cos(s.h) + (c.a.b.my - y) * Math.sin(s.h) - (v.L + c.a.veh.L) / 2, t = r.t - c.t, hit = (r.m.hits || 0) > c.hit || c.a.loose; if (g > -v.L) c.min = Math.min(c.min, Math.max(0, g)); if (t > 3.2) c.a.slam = 0;
      if (hit || t > 4.5) { over(!hit && c.min >= 1, !hit && c.min >= 1 ? 'note.ev_brake_ok' : 'note.ev_brake_bad'); clear(); }
    }
    function passing(c, x, y) {
      var s = r.s, b = c.a.b, dx = x - b.mx, dy = y - b.my, C = Math.cos(c.h), S = Math.sin(c.h), al = dx * C + dy * S, la = -dx * S + dy * C, q = r.m.at, way = Math.cos(s.h - c.h), L = (v.L + c.a.veh.L) / 2;
      if (c.done) { r.pass = al < 35 && al > 0 && Math.abs(la) < 9; if (hyp(dx, dy) > 130) clear(); return; } if (hyp(dx, dy) > 340 || al > 60 && way > 0 || way < -0.5 && al < -30 && hyp(dx, dy) > 60) return clear();
      var here = Math.abs(la) < 9 && way > 0.5; r.pass = here && al > -50 && al < 35; if (!here) return;
      if (!c.seen && al > -95 && s.v > 2) { c.seen = 1; r.note(c.kind === 'works' ? 'note.ev_work_see' : 'note.ev_car_see'); }
      if (Math.abs(al) < L + 3) c.top = Math.max(c.top, Math.abs(V.kmh ? V.kmh(s) : s.v * 3.6));
      if (Math.abs(al) < L + 0.4) { c.by = 1; V.body(s).forEach(function (p) { var u = Math.abs((p[0] - b.mx) * C + (p[1] - b.my) * S), w = Math.abs(-(p[0] - b.mx) * S + (p[1] - b.my) * C); if (u < c.a.veh.L / 2 + 0.4) c.min = Math.min(c.min, Math.max(0, w - c.a.veh.W / 2)); }); if (Math.abs(al) < L && Math.abs(Math.sin(s.h - c.h)) < 0.2) c.min = Math.min(c.min, Math.max(0, Math.abs(la) - (v.W + c.a.veh.W) / 2)); }
      if (c.a.loose) { c.done = 1; E.n++; E.log.push([c.kind, 'hit']); return; }                     /* world.js has already told the collision */
      /* on the other half of the road while somebody comes and is near: that one should have gone first */
      if (q && !q.e.ow && q.d * r.m.k - v.W / 2 < -0.1 && al > -40 && al < L && s.v > 1.5) T.list.forEach(function (a) { if (a.park || a.k === 'cycle' || a.v < 0.5 && a.who !== 'me') return; var ax = a.b.mx - x, ay = a.b.my - y, f = ax * C + ay * S, w = -ax * S + ay * C; if (Math.cos(a.h - c.h) < -0.8 && f > 0 && w < 0.5 && w > -6 && f - (v.L + a.veh.L) / 2 < 2.2 * (s.v + Math.max(a.v, 2))) c.force = 1; });
      if (al > L + 4 && c.by) { var id = c.force ? 'note.ev_yield' : c.min < ROOM || c.cone ? 'note.ev_close' : c.top > SLOW ? 'note.ev_fast' : 'note.ev_ok'; over(id === 'note.ev_ok', id); }
    }
    /* a cone that is touched falls over */
    function cones(dt) { var s = r.s, B = null; E.props.forEach(function (q) { if (q.prop === 'sign' || q.prop === 'works') return; if (q.down) { q.tilt = Math.min(1, q.tilt + dt * 3.5); return; } if (hyp(q.x - s.x, q.y - s.y) > 7) return; B = B || V.body(s); var p = [q.x, q.y], inn = false, i, j; for (i = 0, j = B.length - 1; i < B.length; j = i++) if ((B[i][1] > p[1]) !== (B[j][1] > p[1]) && p[0] < (B[j][0] - B[i][0]) * (p[1] - B[i][1]) / (B[j][1] - B[i][1]) + B[i][0]) inn = !inn; if (inn) { q.down = 1; if (E.cur) E.cur.cone = 1; r.s.ev.push('hit.cone'); } }); }
    E.put = function (kind) { if (E.cur) clear(); if (kind === 'brake') { brake(r.s.x + Math.cos(r.s.h) * v.wb / 2, r.s.y + Math.sin(r.s.h) * v.wb / 2); return E.cur; } var g = place(); return g ? stand(kind, g) : null; };
    E.tick = function (dt) {
      var s = r.s, x, y; if (!T) return; if (E.props.length) cones(dt); if (r.t - lt < 0.1) return; lt = r.t; x = s.x + Math.cos(s.h) * v.wb / 2; y = s.y + Math.sin(s.h) * v.wb / 2;
      if (E.cur) { if (E.cur.kind === 'brake') braking(E.cur, x, y); else passing(E.cur, x, y); return; } r.pass = false;
      if (s.odo < at || s.v < 2 || r.t < look) return; look = r.t + 0.5; if (brakeTurn()) { if (brake(x, y) || s.odo < at + 250) return; turn++; }
      var g = place(); if (g) { stand(turn % 2 ? 'works' : 'stall', g); turn += 1; }
    };
    function brakeTurn() { return turn % 3 === 2; }
    return E;
  }
  return { make: make };
});
