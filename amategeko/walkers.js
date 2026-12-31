/* walkers.js: people on foot in the Kigali drive (world.js): along the footpaths and over the zebra crossings of the map. No drawing here.
   Where the crossings are comes from the open map; the people, how many and where they go, are invented. Nobody is ever run over: when the
   learner comes too close, the vehicle is stopped and the person steps back.
     var F = Walkers.make(world, { n: 12, rnd: Math.random });  F.step(dt, run, vehicle, cars)  F.list  F.zebras  F.near(x, y) */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Walkers = T; })(function () {
  'use strict';
  var LEVELS = [0, 10, 16, 24], FAR = 120, COATS = ['red', 'orange', 'green', 'blue', 'purple', 'grey', 'white', 'yellow'];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function mix(a, b, k) { return a + (b - a) * k; }
  /* how somebody looks (figures3d.js), how often, and how fast they walk; always the same for the same number. Without that file hum.woman and hum.c are used */
  var LOOKS = { man: [['young', 4], ['office', 3], ['elder', 2], ['cleaner', 1]], woman: [['kitenge', 3], ['blouse', 3], ['scarf', 2], ['umbrella', 2]], child: [['schoolboy', 1], ['schoolgirl', 1]] }, SLOW = { elder: 0.8, cleaner: 0.9, scarf: 0.92, umbrella: 0.92 };
  function look(id, who) { var l = LOOKS[who], n = 0, x; l.forEach(function (q) { n += q[1]; }); x = (id * 0.618034 % 1) * n; for (var i = 0; i < l.length; i++) { x -= l[i][1]; if (x < 0) return l[i][0]; } return l[0][0]; }
  /* the crossings of the map, with what goes on at each: cross people on it, want people who wait */
  function zebras(M) { return M.zebs || (M.zebs = M.J.zebra.map(function (z, i) { var e = M.edges[z[0]], p = M.on(e, z[1]); return { i: i, e: e, s: z[1], x: p.x, y: p.y, c: Math.cos(p.h), n: Math.sin(p.h), h: p.h, w: e.w, cross: 0, want: 0 }; })); }

  function make(M, o) {
    var rnd = o.rnd || Math.random, list = [], Z = zebras(M), ids = 0, T = { list: list, zebras: Z, n: o.n || 0 };
    Z.forEach(function (z) { z.cross = z.want = 0; });
    /* free ground: not on a road, not in a wall, lamp or house */
    function free(x, y, own) {
      var q = M.nearest(x, y); if (q && q.off < q.e.w / 2 + (q.e === own ? 0.6 : 0.3)) return false; if (Math.abs(x) > M.half[0] - 20 || Math.abs(y) > M.half[1] - 20) return false;
      return !M.around(x, y, 2).solid.some(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)); if (hyp(x - a[0] - dx * t, y - a[1] - dy * t) < 0.42) return true; } return false; });
    }
    /* a stretch of footpath beside a road, from s on, in steps, as far as the ground is free */
    function along(e, s, k, sd, len) { var l = [], off = null; for (var t = 1.5; t < len; t += 2.5) { var z = s + k * t; if (z < 1 || z > e.L - 1) break; var ok = null, tries = off == null ? [1.5, 1.1, 2, 2.4] : [off, 1.5, 1.1, 2, 2.4]; for (var i = 0; i < tries.length; i++) { var p = M.on(e, z, sd * (e.w / 2 + tries[i])); if (free(p.x, p.y, e)) { ok = p; off = tries[i]; break; } } if (!ok) break; l.push({ x: ok.x, y: ok.y }); } return l; }
    function end(z, sd) { var p = M.on(z.e, z.s + (rnd() - 0.5) * 1.6, sd * (z.w / 2 + 0.75)); return { x: p.x, y: p.y }; }
    function way(z) {                                                    /* footpath, crossing, middle strip and the crossing of the other half, footpath */
      var l = [], a = end(z, 1), b = end(z, -1), t; along(z.e, z.s, rnd() < 0.5 ? 1 : -1, 1, 24).reverse().forEach(function (p) { l.push(p); }); l.push(a); b.z = z; l.push(b);
      if (z.e.ow) { t = Z.filter(function (q) { return q !== z && q.e.ow && hyp(q.x - z.x, q.y - z.y) < 26 && Math.cos(q.h - z.h) < -0.7; })[0]; if (t) { l.push(end(t, -1)); var c = end(t, 1); c.z = t; l.push(c); along(t.e, t.s, rnd() < 0.5 ? 1 : -1, 1, 24).forEach(function (p) { l.push(p); }); } } else along(z.e, z.s, rnd() < 0.5 ? 1 : -1, -1, 24).forEach(function (p) { l.push(p); });
      return l;
    }
    function add(l, j, zeb) {
      var kid = rnd() < 0.16, w = rnd() < 0.5, c = COATS[Math.floor(rnd() * COATS.length)], p = l[j], q = { id: ++ids, k: 'ped', fig: 1, c: Math.floor(rnd() * 4), x: p.x, y: p.y, h: 0, v: 0, spin: rnd() * 9, way: l, j: j, dir: 1, pace: (kid ? 1.25 : 1.1) + rnd() * 0.35, st: 'walk', t: 0, lift: 0.13, zeb: zeb, hum: { mesh: kid ? 'child' : 'ped', woman: w ? 1 : 0, c: c, v: 0, spin: 0 } };
      q.hum.id = q.id; q.hum.look = look(q.id, kid ? 'child' : w ? 'woman' : 'man'); q.pace *= SLOW[q.hum.look] || 1;
      list.push(q); return q;
    }
    function spawn(me, first) {
      for (var i = 0; i < 12; i++) {
        var zl = Z.filter(function (z) { var d = hyp(z.x - me.x, z.y - me.y); return d < FAR && !z.e.out && list.filter(function (q) { return q.zeb === z; }).length < 4 && (first || d > 45); }), l, j;
        if (zl.length && rnd() < 0.7) { var z = zl[Math.floor(rnd() * zl.length)]; l = way(z); if (l.length < 4) continue; j = Math.floor(rnd() * l.length); if (l[j].z || l[j + 1] && l[j + 1].z) j = 0; return add(l, j, z); }
        var a = rnd() * 6.283, r = first ? 12 + rnd() * 90 : 65 + rnd() * 45, n = M.nearest(me.x + Math.cos(a) * r, me.y + Math.sin(a) * r); if (!n || n.e.out || n.e.ring || n.e.c > 5 || n.e.L < 30) continue; l = along(n.e, Math.max(8, Math.min(n.e.L - 8, n.s)), rnd() < 0.5 ? 1 : -1, n.e.ow || rnd() < 0.5 ? 1 : -1, 45); if (l.length < 5) continue; return add(l, Math.floor(rnd() * (l.length - 1)), null);
      } return null;
    }
    /* a vehicle and a crossing: metres from its nose to the stripes, or null when it does not come this way or has passed */
    function gap(z, b, nose, tail) { var dx = z.x - b.x, dy = z.y - b.y, c = Math.cos(b.h), s = Math.sin(b.h), al = dx * c + dy * s, road = Math.abs(-(b.x - z.x) * z.n + (b.y - z.y) * z.c); if (Math.abs(c * z.c + s * z.n) < 0.6 || road > z.w / 2 + 1.5 || al < -tail - 1.7 || al > 60) return null; return al - nose - 1.5; }
    function safe(z, me, v, cars, need) {
      var g = gap(z, me, v.L - v.ro, v.ro), sp = Math.abs(me.v); if (g != null && (sp > 0.4 ? g < 0.5 + sp * need && !(g > 0 && sp < 2.2 && g > sp * 1.6 + 1) : g < 0.2)) return false;
      return !cars.some(function (a) { var g = gap(z, a, a.veh.L - a.veh.ro, a.veh.ro); return g != null && (a.v > 0.4 ? g < 0.5 + a.v * need && a.zyield !== z : g < 0.2); });
    }
    T.gap = gap;
    T.step = function (dt, r, v, cars) {
      var s = r.s, m = r.m, i, me = s, ca = Math.cos(s.h), sa = Math.sin(s.h), sp = Math.abs(s.v); T.k = (T.k || 0) + 1; if (!T.on) { T.on = 1; for (i = 0; i < T.n; i++) spawn(me, 1); } else if (T.k % 20 === 0 && list.length < T.n) spawn(me);
      Z.forEach(function (z) { z.cross = z.want = 0; });
      for (i = list.length - 1; i >= 0; i--) {
        var q = list[i], d = hyp(q.x - me.x, q.y - me.y); if (d > FAR + 35) { list.splice(i, 1); continue; } if (q.j + q.dir >= q.way.length || q.j + q.dir < 0) { q.dir = -q.dir; q.st = 'rest'; q.t = 1 + rnd() * 5; }
        var a = q.way[q.j], b = q.way[q.j + q.dir], z = (q.dir > 0 ? b : a).z || null, want = 0, tx = b.x - q.x, ty = b.y - q.y, l = hyp(tx, ty), face = Math.atan2(ty, tx);
        if (q.st === 'rest') { q.t -= dt; if (q.t <= 0) q.st = 'walk'; face = null; }
        else if (q.st === 'back') { q.t -= dt; want = 2.2; tx = q.bx; ty = q.by; l = 9; face = null; if (q.t <= 0) q.st = q.zz ? 'cross' : 'walk'; }
        else if (z && q.st !== 'cross') { if (q.st !== 'wait') { q.st = 'wait'; q.t = 0; } q.t += dt; if (q.t > 0.25) z.want++; if (q.t > 0.9 && safe(z, me, v, cars, z.w / q.pace + 0.6)) { q.st = 'cross'; q.zz = z; } }
        if (q.st === 'walk' || q.st === 'cross') want = q.pace;
        if (q.st === 'cross') {
          z = q.zz; z.cross++; q.run = 0; var g = gap(z, me, v.L - v.ro, v.ro); if (g != null && g > -v.L && sp > 1.2 && g < sp * 2.4) {                       /* the learner comes anyway: stand still before his way, or hurry out of it */
            var la = -(q.x - me.x) * sa + (q.y - me.y) * ca, vy = (-tx * sa + ty * ca) / (l || 1), into = la * vy < 0; if (Math.abs(la) > v.W / 2 + 0.7) { if (into) { want = 0; m.zf = 1; } } else { m.zf = 1; want = 2.9; q.run = 1; } }
        }
        q.v += Math.max(-6 * dt, Math.min(4 * dt, want - q.v)); if (q.v < 0.02) q.v = want ? q.v : 0; var mv = q.v * dt; if (mv > 0 && l > 1e-6) { q.x += tx / l * Math.min(mv, l); q.y += ty / l * Math.min(mv, l); q.spin += mv; }
        if (face != null) { var df = face - q.h; while (df > Math.PI) df -= 6.28319; while (df < -Math.PI) df += 6.28319; q.h += Math.max(-7 * dt, Math.min(7 * dt, df)); }
        if (l < Math.max(0.12, mv * 1.2) && q.st !== 'back' && q.st !== 'rest' && q.st !== 'wait') { q.j += q.dir; if (q.st === 'cross') { q.st = 'walk'; q.zz = null; q.run = 0; } }
        q.lift += ((q.st === 'cross' ? Math.max(0.03, 0.13 - 0.1 * Math.min(1, Math.min(l, hyp(q.x - a.x, q.y - a.y)) / 0.7)) : 0.13) - q.lift) * Math.min(1, dt * 14); q.hum.v = q.v; q.hum.spin = q.spin;
        q.hum.wait = q.st === 'wait' ? 1 : 0; q.hum.run = q.run && q.v > 1.6 ? 1 : 0;
        /* the vehicle of the learner touches nobody: it is stopped, the person steps back */
        if (d < v.L + 1) { var ex = q.x - s.x, ey = q.y - s.y, al = ex * ca + ey * sa, lt = -ex * sa + ey * ca, over = Math.min(al + v.ro, v.L - v.ro - al, v.W / 2 - Math.abs(lt)) + 0.35; if (over > 0) { if (sp > 0.6) { r.last['note.ped_close'] = null; r.note('note.ped_close'); m.foot.bad++; } if (sp > 0.05) s.v = 0; var sg = lt < 0 ? -1 : 1, fwd = al > v.L - v.ro - 0.35 && Math.abs(lt) < v.W / 2; q.bx = fwd ? ca * 2 - sa * sg : -sa * sg; q.by = fwd ? sa * 2 + ca * sg : ca * sg; q.st = 'back'; q.t = 0.8; q.x += q.bx * Math.min(0.05, over); q.y += q.by * Math.min(0.05, over); } }
      }
      learner(r, v, sp);
    };
    /* what the learner does at a crossing: nothing is marked, it is only said */
    function learner(r, v, sp) {
      var m = r.m, best = null, bg = 1e9; Z.forEach(function (z) { if (Math.abs(z.x - r.s.x) > 60 || Math.abs(z.y - r.s.y) > 60 || Math.cos(r.s.h - z.h) < 0 && z.e.ow) return; var g = gap(z, r.s, v.L - v.ro, v.ro); if (g != null && g > -1.4 && g < bg) { bg = g; best = z; } });
      if (best && bg > 0 && bg < 34 && r.s.v > -0.1) { if (m.zb !== best) { m.zb = best; m.zw = 0; m.zs = 0; m.zf = 0; } if (best.want || best.cross) { if (!m.zs) { m.zs = 1; r.note('note.zeb_see'); } if (sp < 0.3 && bg < 15) { m.zw = 1; m.zf = 0; } } else if (m.zf && bg > sp * 1.2) { m.zf = 0; } }                       /* everybody was over while he could still stop with ease: he did give way */
      else if (m.zb) { var z = m.zb; if (best === z && bg <= 0 && r.s.v > 0.6) { if (m.zf || z.cross && list.some(function (q) { return q.zz === z && ahead(q, r.s, v); })) { m.foot.bad++; r.last['note.zeb_bad'] = null; r.note('note.zeb_bad'); } else if (m.zw) { m.foot.ok++; r.note('note.zeb_ok'); } } if (best !== z || bg <= 0) m.zb = null; }
    }
    function ahead(q, s, v) { var c = Math.cos(s.h), n = Math.sin(s.h), al = (q.x - s.x) * c + (q.y - s.y) * n, la = -(q.x - s.x) * n + (q.y - s.y) * c; return al > v.L - v.ro - 1 && Math.abs(la) < v.W / 2 + 1.6; }
    return T;
  }
  return { make: make, zebras: zebras, LEVELS: LEVELS, look: look, LOOKS: LOOKS };
});
