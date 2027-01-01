/* a test driver for the missions: it only uses the wheel, the pedals and the switches of the vehicle, as a learner does. Not part of the app.
   drive(id, how) -> { r, M }   how: { belt, mirror, left, right, gap, seed, obey, cat, max } false: that is forgotten */
'use strict';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../amategeko/');
const V = require(A + 'vehicle.js'), W = require(A + 'world.js'), MS = require(A + 'mission.js'), WK = require(A + 'walkers.js');
const J = JSON.parse(fs.readFileSync(A + 'data/missions.json')), b = fs.readFileSync(A + 'assets/world/kigali2.bin');
const M = W.make(JSON.parse(fs.readFileSync(A + 'assets/world/kigali2.json')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M); MS.use(J);
V.use(JSON.parse(fs.readFileSync(A + 'data/practical-exam.json')));
const hyp = Math.hypot, norm = a => Math.atan2(Math.sin(a), Math.cos(a));
function rand(n) { return () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; }; }

/* the line a careful driver takes: the middle of the right-hand lane, further left beside a parked car, to the edge at the end */
function line(o, start) {
  const p = [], w = o.way; w.legs.forEach((g, i) => {
    const L = g.e.L, short = L < 30, t = short ? 1.5 : 6, c = M.lane(g.e, g.k), last = i === w.legs.length - 1, len = Math.abs(g.s1 - g.s0);
    for (let z = i ? Math.min(t, len / 2) : 0; z <= len - (last ? 0 : Math.min(t, len / 2 - 0.1)); z += 1.5) {
      let s = g.s0 + g.k * z, d = (g.e.w < 6 ? Math.min(1.1, Math.abs(c)) : Math.abs(c)) * g.k; const q0 = M.on(g.e, s, d);
      o.parks.forEach(k => { const a = hyp(k.x - q0.x, k.y - q0.y); if (a < 13) d = g.k * -0.75; });
      if (g.e.w < 6 && len - z < 16 && !last) d = g.k * 0.3; if (last && len - z < 22) d = g.k * (g.e.w / 2 - 1.15); const q = M.on(g.e, s, d); p.push([q.x, q.y, g, z, i]); }
  });
  /* round the corners as the other vehicles do: a smooth curve from one road into the next */
  for (let i = p.length - 1; i > 1; i--) if (p[i][4] !== p[i - 1][4] && i < p.length - 1 && hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 3) { const a = p[i - 1], a0 = p[i - 2], b = p[i], b1 = p[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]), ha = Math.atan2(a[1] - a0[1], a[0] - a0[0]), hb = Math.atan2(b1[1] - b[1], b1[0] - b[0]), g = L * 0.42, n = Math.ceil(L / 1.5), add = []; for (let k = 1; k < n; k++) { const u = k / n, w = 1 - u; add.push([w * w * w * a[0] + 3 * w * w * u * (a[0] + Math.cos(ha) * g) + 3 * w * u * u * (b[0] - Math.cos(hb) * g) + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * (a[1] + Math.sin(ha) * g) + 3 * w * u * u * (b[1] - Math.sin(hb) * g) + u * u * u * b[1], b[2], 0, b[4]]); } p.splice(i, 0, ...add); } return p;
}
function drive(id, how) {
  how = Object.assign({ belt: 1, mirror: 1, left: 1, right: 1, obey: 1, cat: 'BA', max: 420, seed: 5 }, how); const o = MS.plan(M, id), d = o.d, notes = [], ev = []; let H = null;
  const r = W.run('free-map', how.cat, Object.assign({ traffic: how.traf == null ? d.traf : how.traf, rand: rand(how.seed), onNote: n => { notes.push([+r.t.toFixed(1), n]); MS.note(m, n); if (how.hail && !H && MS.hard(n)) H = MS.hail(r, n); } }, MS.opts(o)));
  const m = MS.begin(r, o), v = V.VEH[r.s.type], P = line(o, o.at), s = r.s, see = {}; let i = 0, stuck = 0, end = P[P.length - 1];
  if (how.watch) how.watch(r, m);
  while (r.t < how.max && !m.done) {
    const t = r.t, x = s.x, y = s.y, mx = x + Math.cos(s.h) * v.wb / 2, my = y + Math.sin(s.h) * v.wb / 2, sp = s.v;
    if (how.belt && t > 1) s.belt = true; if (t > 1.5 && how.mirror) see.mirror = 1; if (t > 2 && !s.on) { s.brake = 1; V.engine(s, true); }
    if (t > 3 && s.gear !== 'D' && t < 9) { s.brake = 1; V.shift(s, 'D'); } if (t > 3.5 && t < 4) { s.hand = 0; if (d.cold) s.left = !!how.left; }
    let k = i, best = 1e9; for (let j = i; j < Math.min(P.length, i + 24); j++) { const q = hyp(P[j][0] - mx, P[j][1] - my); if (q < best) { best = q; k = j; } } i = k;
    let look = 2.2 + Math.abs(sp) * 0.6, j = i; while (j < P.length - 1 && hyp(P[j][0] - x, P[j][1] - y) < look + v.wb / 2) j++;
    const a = norm(Math.atan2(P[j][1] - y, P[j][0] - x) - s.h), rho = 2 * Math.sin(a) / Math.max(3, hyp(P[j][0] - x, P[j][1] - y)); s.steerT = Math.max(-1, Math.min(1, Math.atan(rho * v.wb) / (v.max * Math.PI / 180)));
    /* how fast: bends, vehicles and people ahead, orders, crossings, the end */
    let want = how.fast || 8.3, stop = 1e9; for (let z = i, dist = 0; z < Math.min(P.length - 2, i + 20); z++) { dist += 1.5; const c = Math.abs(norm(Math.atan2(P[z + 2][1] - P[z + 1][1], P[z + 2][0] - P[z + 1][0]) - Math.atan2(P[z + 1][1] - P[z][1], P[z + 1][0] - P[z][0]))); if (c > 0.12) want = Math.min(want, Math.sqrt(12 + 2 * 1.2 * dist)); if (c > 0.5) want = Math.min(want, Math.sqrt(6 + 2 * 1.2 * dist)); }
    o.parks.forEach(q => { if (hyp(q.x - mx, q.y - my) < 22) want = Math.min(want, 3.5); });
    const nose = v.L - v.ro - v.wb / 2; if (how.blind !== 1) (r.npcs || []).forEach(n => { const c = n.b, l = c ? n.veh.L / 2 : 0.4, w = c ? n.veh.W / 2 : 0.4, ex = c ? c.mx : n.x, ey = c ? c.my : n.y; if (n.park || n.cop) return; for (let z = i, dist = 0; z < Math.min(P.length, i + 18); z++, dist += 1.5) if (hyp(P[z][0] - ex, P[z][1] - ey) < v.W / 2 + (w > 0.6 ? Math.abs(Math.sin(n.h - s.h)) * l + w : w) + (c ? 0.35 : 0.9)) { stop = Math.min(stop, dist - nose - l * Math.abs(Math.cos(n.h - s.h)) - (n.v > 1 && c ? 1.5 + sp * (how.close ? 0.4 : 1.6) : 2)); break; } });
    const pol = r.m.pol, lamp = r.m.lamp; if (how.obey && pol && r.m.sig === 'stop') { const L = pol.P.legs.find(e => e.e === r.m.at.e), f = hyp(pol.P.x - (x + Math.cos(s.h) * (v.L - v.ro)), pol.P.y - (y + Math.sin(s.h) * (v.L - v.ro))); stop = Math.min(stop, f - (L && L.far || pol.P.line) - 1.2); }
    if (how.obey && lamp && !lamp.over && lamp.on !== 'green' && lamp.f > 0) stop = Math.min(stop, lamp.f - 1);
    if (how.obey) o.zeb.forEach(z => { const f = (z.x - mx) * Math.cos(s.h) + (z.y - my) * Math.sin(s.h) - nose; if (f > 0.5 && f < 25) { want = Math.min(want, 4.5); if (z.cross || z.want) stop = Math.min(stop, f - 3); } });
    if (o.r0 != null && !m.run.in && how.obey) { const n = o.way.legs[o.r0], c = M.nodes[n.k > 0 ? n.e.a : n.e.b].p, f = hyp(c[0] - mx, c[1] - my) - nose - 1.6; if (f < 14) { want = Math.min(want, 4); const T = r.c.traf.list.some(q => { const D = hyp(c[0] - q.b.mx, c[1] - q.b.my), e = M.nearest(q.b.mx, q.b.my, q.h); return e && e.e.ring && D < 18 && (c[0] - q.b.mx) * q.b.c + (c[1] - q.b.my) * q.b.s > 0; }); if (T && f > -0.5) stop = Math.min(stop, f); } }
    if (m.run.in && !m.run.out && r.m.at && how.right) { const g = o.way.legs.findIndex(l => l.e === r.m.at.e); if (g >= o.r1 - 2) { s.left = false; s.right = true; } } else if (m.run.out && r.t - (m.outT = m.outT || r.t) > 3 && hyp(end[0] - mx, end[1] - my) > 45) s.right = false;
    const left = hyp(end[0] - mx, end[1] - my); if (left < 40 && i > P.length - 40) { if (how.right) { s.left = false; s.right = true; } stop = Math.min(stop, left - 1); }
    if (how.after) how.after(r, m, H); if (H && H.st === 'hail' && !how.flee) {
      if (H.park == null) { let j = i + 9; for (; j < P.length - 1; j++) { const g = P[j][2], z = P[j][3]; if (!g.e.ring && z > 14 && g.e.L - z > 16 && !WK.zebras(M).some(q => hyp(q.x - P[j][0], q.y - P[j][1]) < 14)) break; } H.park = j; for (let k = Math.max(i + 2, j - 9); k <= Math.min(P.length - 1, j + 4); k++) { const g = P[k][2]; if (g.e.ring || g !== P[j][2]) continue; const q = M.nearest(P[k][0], P[k][1], s.h), e = M.on(g.e, g.k > 0 ? P[k][3] + g.s0 : g.s0 - P[k][3], g.k * (g.e.w / 2 - 1.2)); P[k][0] = e.x; P[k][1] = e.y; } }
      s.right = true; want = Math.min(want, 5); stop = Math.min(stop, Math.max(0, (H.park - i) * 1.5 - 0.5)); }
    want = Math.min(want, stop < 1e8 ? Math.sqrt(Math.max(0, 2 * 1.6 * Math.max(0, stop - 0.4))) : 99);
    if (t < 4) { s.gas = 0; s.brake = 1; } else { const e = want - sp; s.gas = e > 0.15 ? Math.min(0.55, 0.12 + e * 0.22) : 0; s.brake = e < -0.25 || want < 0.2 ? Math.min(1, want < 0.2 ? 0.6 : -e * 0.35) : 0; }
    if (left < 40 && Math.abs(sp) < 0.08 && i > P.length - 14 && t > 20) s.hand = 1; if (s.on && s.gear === 'D' && !s.hand && t > 12 && Math.abs(sp) < 0.1 && s.odo - m.x0 < 1) s.hand = 0;
    if (t > 4.4 && s.odo - m.x0 > 25 && s.left) s.left = false;
    V.tick(r, 1 / 60); s.ev.length = 0; MS.tick(m, r, see); m.ev.splice(0).forEach(e => ev.push([+r.t.toFixed(1), e.k, e.id])); if (how.stop && how.stop(r, m, H)) break;
  }
  return { r, M: m, ev, notes, H, o, st: m.st };
}
module.exports = { drive, MS, W, V, J, M, WK, A, rand };
