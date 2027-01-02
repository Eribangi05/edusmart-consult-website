/* a test driver for the missions: it only uses the wheel, the pedals and the switches of the vehicle, as a learner does. Not part of the app.
   drive(id, how) -> { r, M }   how: { belt, mirror, left, right, gap, seed, obey, cat, max } false: that is forgotten */
'use strict';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../amategeko/');
const V = require(A + 'vehicle.js'), W = require(A + 'world.js'), MS = require(A + 'mission.js'), WK = require(A + 'walkers.js');
const J = JSON.parse(fs.readFileSync(A + 'data/missions.json')), RG = require(A + 'regions.js'), TM = require('./_map.js'), DONE = {}; let M = null;
/* the part of the map a mission belongs to: all lie on one map; the ground of each is read once */
function part(id) { id = id || 'kigali'; RG.use(id); M = M || TM.map(); if (!DONE[id]) { TM.town(id, M); DONE[id] = 1; } W.set(M); return M; }
part(); MS.use(J); const AS = require(A + 'assess.js'), CU = JSON.parse(fs.readFileSync(A + 'data/curriculum.json')); AS.use(CU);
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
      if (g.e.w < 6 && len - z < 16 && !last) d = g.k * (g.e.paved || !o.d.part ? 0.3 : 0.8); if (last && len - z < 22) d = g.k * (g.e.w / 2 - 1.15); const q = M.on(g.e, s, d); p.push([q.x, q.y, g, z, i]); }
  });
  /* round the corners as the other vehicles do: a smooth curve from one road into the next */
  for (let i = p.length - 1; i > 1; i--) if (p[i][4] !== p[i - 1][4] && i < p.length - 1 && hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 3) { const a = p[i - 1], a0 = p[i - 2], b = p[i], b1 = p[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]), ha = Math.atan2(a[1] - a0[1], a[0] - a0[0]), hb = Math.atan2(b1[1] - b[1], b1[0] - b[0]), g = L * 0.42, n = Math.ceil(L / 1.5), add = []; for (let k = 1; k < n; k++) { const u = k / n, w = 1 - u; add.push([w * w * w * a[0] + 3 * w * w * u * (a[0] + Math.cos(ha) * g) + 3 * w * u * u * (b[0] - Math.cos(hb) * g) + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * (a[1] + Math.sin(ha) * g) + 3 * w * u * u * (b[1] - Math.sin(hb) * g) + u * u * u * b[1], b[2], 0, b[4]]); } p.splice(i, 0, ...add); } return p;
}
function drive(id, how) {
  how = Object.assign({ belt: 1, mirror: 1, left: 1, right: 1, obey: 1, cat: 'BA', max: 420, seed: 5 }, how); part(MS.get(id).part); const o = MS.plan(M, id), d = o.d, notes = [], ev = []; let H = null;
  const r = W.run('free-map', how.cat, Object.assign({ traffic: how.traf == null ? d.traf : how.traf, rand: rand(how.seed), onNote: n => { notes.push([+r.t.toFixed(1), n]); MS.note(m, n); if (how.hail && !H && MS.hard(n)) H = MS.hail(r, n); } }, MS.opts(o)));
  const m = MS.begin(r, o), v = V.VEH[r.s.type], P = line(o, o.at), s = r.s, see = {}; let flt = 0, i = 0, stuck = 0, end = P[P.length - 1];
  if (how.watch) how.watch(r, m);
  while (r.t < how.max && !m.done) {
    const t = r.t - (m.st.haz != null ? 9 : 0), x = s.x, y = s.y, mx = x + Math.cos(s.h) * v.wb / 2, my = y + Math.sin(s.h) * v.wb / 2, sp = s.v;
    /* mission 4: every switch once, before moving. Missions at night: lamps first, wipers when it rains */
    if (m.st.haz != null) { const u = r.t; if (!how.lazy) { see.lights = u > 1; see.wiper = u > 1.5; s.left = u > 2 && u < 3 || u > 12.5 && s.odo - m.x0 < 20; s.right = u > 3.5 && u < 4.5; s.haz = u > 5 && u < 6; see.horn = u > 6.5 && u < 6.8; } }
    if (d.wx) { see.lights = how.lamps !== 0; see.wiper = how.wipers !== 0 && m.rain && r.t - m.rain > 4; }
    if (how.belt && t > 1) s.belt = true; if (t > 1.5 && how.mirror) see.mirror = 1; if (t > 2 && !s.on) { s.brake = 1; V.engine(s, true); }
    if (t > 3 && s.gear !== 'D' && t < 9) { s.brake = 1; V.shift(s, 'D'); } if (t > 3.5 && t < 4) { s.hand = 0; if (d.cold) s.left = !!how.left; }
    let k = i, best = 1e9; for (let j = i; j < Math.min(P.length, i + 24); j++) { const q = hyp(P[j][0] - mx, P[j][1] - my); if (q < best) { best = q; k = j; } } i = k;
    let look = 2.2 + Math.abs(sp) * 0.6, j = i; while (j < P.length - 1 && hyp(P[j][0] - x, P[j][1] - y) < look + v.wb / 2) j++;
    const a = norm(Math.atan2(P[j][1] - y, P[j][0] - x) - s.h), rho = 2 * Math.sin(a) / Math.max(3, hyp(P[j][0] - x, P[j][1] - y)); s.steerT = Math.max(-1, Math.min(1, Math.atan(rho * v.wb) / (v.max * Math.PI / 180)));
    /* how fast: bends, vehicles and people ahead, orders, crossings, the end */
    let want = how.fast || 8.3, stop = 1e9; for (let z = i, dist = 0; z < Math.min(P.length - 2, i + 20); z++) { dist += 1.5; const c = Math.abs(norm(Math.atan2(P[z + 2][1] - P[z + 1][1], P[z + 2][0] - P[z + 1][0]) - Math.atan2(P[z + 1][1] - P[z][1], P[z + 1][0] - P[z][0]))); if (c > 0.12) want = Math.min(want, Math.sqrt(12 + 2 * 1.2 * dist)); if (c > 0.5) want = Math.min(want, Math.sqrt(6 + 2 * 1.2 * dist)); }
    o.parks.forEach(q => { if (hyp(q.x - mx, q.y - my) < 22) want = Math.min(want, 3.5); });
    const nose = v.L - v.ro - v.wb / 2; if (how.blind !== 1) (r.npcs || []).forEach(n => { const c = n.b, l = c ? n.veh.L / 2 : 0.4, w = c ? n.veh.W / 2 : 0.4, ex = c ? c.mx : n.x, ey = c ? c.my : n.y; if (n.park || n.cop || n.who === 'me' && n.wait > 12) return; /* it waits for us as long as we wait for it: one of the two has to go first */ for (let z = i, dist = 0; z < Math.min(P.length, i + 18); z++, dist += 1.5) if (hyp(P[z][0] - ex, P[z][1] - ey) < v.W / 2 + (w > 0.6 ? Math.abs(Math.sin(n.h - s.h)) * l + w : w) + (c ? 0.35 : 0.9)) { stop = Math.min(stop, dist - nose - l * Math.abs(Math.cos(n.h - s.h)) - (n.v > 1 && c ? 1.5 + sp * (how.close ? 0.4 : d.secs ? 2.9 : 1.6) : 2)); break; } });
    const pol = r.m.pol, lamp = r.m.lamp; if (how.obey && pol && r.m.sig === 'stop') { const L = pol.P.legs.find(e => e.e === r.m.at.e), f = hyp(pol.P.x - (x + Math.cos(s.h) * (v.L - v.ro)), pol.P.y - (y + Math.sin(s.h) * (v.L - v.ro))); stop = Math.min(stop, f - (L && L.far || pol.P.line) - 1.2); }
    if (how.obey && lamp && !lamp.over && lamp.on !== 'green' && lamp.f > 0) stop = Math.min(stop, lamp.f - 1);
    if (how.obey) o.zeb.forEach(z => { const f = (z.x - mx) * Math.cos(s.h) + (z.y - my) * Math.sin(s.h) - nose; if (f > 0.5 && f < 25) { want = Math.min(want, 4.5); if (z.cross || z.want) stop = Math.min(stop, f - 3); } });
    if (o.r0 != null && !m.run.in && how.obey) { const n = o.way.legs[o.r0], c = M.nodes[n.k > 0 ? n.e.a : n.e.b].p, f = hyp(c[0] - mx, c[1] - my) - nose - 1.6; if (f < 14) { want = Math.min(want, 4); const T = r.c.traf.list.some(q => { const D = hyp(c[0] - q.b.mx, c[1] - q.b.my), e = M.nearest(q.b.mx, q.b.my, q.h); return e && e.e.ring && D < 18 && !(q.wait > 12) && (c[0] - q.b.mx) * q.b.c + (c[1] - q.b.my) * q.b.s > 0; }); if (T && f > -0.5) stop = Math.min(stop, f); } }
    if (m.run.in && !m.run.out && r.m.at && how.right) { const g = o.way.legs.findIndex(l => l.e === r.m.at.e); if (g >= o.r1 - 2) { s.left = false; s.right = true; } } else if (m.run.out && r.t - (m.outT = m.outT || r.t) > 3 && hyp(end[0] - mx, end[1] - my) > 45) s.right = false;
    /* a turn comes: the signal on that side, three seconds before */
    if (how.right && (m.st.turns != null || d.solo) && !(H && H.st === 'hail')) { let T = 0; for (let z = i; z < Math.min(P.length - 4, i + 30) && !T; z++) { const g = P[z][2], f = P[z + 1][2]; if (g === f || g.e.ring || f.e.ring) continue; const a = P[Math.max(0, z - 4)], a1 = P[Math.max(1, z - 3)], b = P[Math.min(P.length - 2, z + 8)], b1 = P[Math.min(P.length - 1, z + 9)], t = norm(Math.atan2(b1[1] - b[1], b1[0] - b[0]) - Math.atan2(a1[1] - a[1], a1[0] - a[0])); if (Math.abs(t) > 0.8) T = t; } if (T) { s.right = T > 0; s.left = T < 0; m.tsg = r.t; } else if (m.tsg && r.t - m.tsg > 1.5) { s.left = s.right = false; m.tsg = 0; } }
    const left = hyp(end[0] - mx, end[1] - my); if (left < 40 && i > P.length - 40) { if (how.right) { s.left = false; s.right = true; } stop = Math.min(stop, left - 1); }
    if (how.after) how.after(r, m, H); if (flt && !how.press) { H = H || { st: 'hail', fault: 1 }; if (m.st.pull) { s.hand = 1; s.right = false; s.haz = true; if (m.st.warn) V.engine(s, false); } } if (H && H.st === 'hail' && !how.flee) {
      if (H.park == null) { let j = i + 9; for (; j < P.length - 1; j++) { const g = P[j][2], z = P[j][3]; if (!g.e.ring && z > 14 && g.e.L - z > 16 && !WK.zebras(M).some(q => hyp(q.x - P[j][0], q.y - P[j][1]) < 14)) break; } H.park = j; for (let k = Math.max(i + 2, j - 9); k <= Math.min(P.length - 1, j + 4); k++) { const g = P[k][2]; if (g.e.ring || g !== P[j][2]) continue; const q = M.nearest(P[k][0], P[k][1], s.h), e = M.on(g.e, g.k > 0 ? P[k][3] + g.s0 : g.s0 - P[k][3], g.k * (g.e.w / 2 - 1.2)); P[k][0] = e.x; P[k][1] = e.y; } }
      s.right = true; want = Math.min(want, 5); stop = Math.min(stop, Math.max(0, (H.park - i) * 1.5 - 0.5)); }
    want = Math.min(want, stop < 1e8 ? Math.sqrt(Math.max(0, 2 * 1.6 * Math.max(0, stop - 0.4))) : 99);
    if (d.wx && how.calm !== 0) want = Math.min(want, 8.5); if (t < 4) { s.gas = 0; s.brake = 1; } else { const e = want - sp; s.gas = e > 0.15 ? Math.min(0.55, 0.12 + e * 0.22) : 0; s.brake = e < -0.25 || want < 0.2 ? Math.min(1, want < 0.2 ? 0.6 : -e * 0.35) : 0; }
    if (left < 40 && Math.abs(sp) < 0.08 && i > P.length - 14 && t > 20) s.hand = 1; if (s.on && s.gear === 'D' && !s.hand && t > 12 && Math.abs(sp) < 0.1 && s.odo - m.x0 < 1) s.hand = 0;
    if (t > 4.4 && s.odo - m.x0 > 25 && s.left && !m.tsg) s.left = false;
    V.tick(r, 1 / 60); s.ev.length = 0; MS.tick(m, r, see); m.ev.splice(0).forEach(e => { ev.push([+r.t.toFixed(1), e.k, e.id]); if (e.k === 'hail') H = MS.hail(r, 'check'); if (e.k === 'event' && e.id === 'fault') flt = r.t; }); if (H && H.id === 'check' && !m.st.check && (H.st === 'stand' || H.st === 'gone')) { MS.check(m, H.st === 'stand'); } if (how.stop && how.stop(r, m, H)) break;
  }
  return { r, M: m, ev, notes, H, o, st: m.st };
}
/* mission 5: backwards, into the space between two parked cars, out again, and away on the slope. how: { look, wide, crooked, roll, seed } */
function yard(how) {
  how = Object.assign({ look: 1, left: 1, max: 260 }, how); const o = MS.plan(M, 'mis5'), notes = [], ev = [], r = W.run('free-map', how.cat || 'BA', Object.assign({ traffic: 1, rand: rand(7), onNote: n => { notes.push([+r.t.toFixed(1), n]); MS.note(m, n); } }, MS.opts(o))), m = MS.begin(r, o), s = r.s, v = V.VEH[s.type], g = o.way.legs[0], see = { mirror: !!how.look };
  const at = (u, d) => { const q = M.on(g.e, g.k > 0 ? u : g.e.L - u, g.k * d); return [q.x, q.y]; }, U = () => { const q = M.nearest(s.x, s.y, s.h); return g.k > 0 ? q.s : g.e.L - q.s; }, W2 = g.e.w / 2, Z = o.space;
  const u0 = U(), d0 = (() => { const q = M.nearest(s.x, s.y, s.h); return q.d * g.k; })();
  const fwd = d => u => d(u), kerb = W2 - v.W / 2 - 0.3, front = Z[0] + Z[1], deep = front - v.L + v.ro - 2.3, aside = W2 - 2.0 - 0.75 - v.W / 2, turn = front + 0.9 + v.ro;
  const smooth = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return a + (b - a) * t * t * (3 - 2 * t); };
  const legs = [
    { dir: -1, to: u0 - 12.3, line: () => d0, sp: 1.2 }, { dir: 1, to: turn, line: u => smooth(d0, aside, (u - u0 + 6) / 16), sp: 3 },
    { dir: -1, to: deep, line: u => smooth(kerb + (how.wide ? -1.6 : 0), aside, (u - deep - 0.9) / (turn - deep - 1.4)), sp: 0.7, park: 1 },
    { dir: 1, to: 150, line: u => smooth(kerb, W2 - 2.0 - 0.9 - v.W / 2, (u - deep - 0.3) / 5), sp: 3, out: 1 }, { dir: 1, to: 290, line: u => u > 268 ? smooth(W2 / 2, W2 - 1.15, (u - 268) / 12) : W2 / 2, sp: 5, hill: 1 }];
  let i = 0, t0 = 0, still = 0; s.hand = 0; s.belt = true; const tick = f => { f && f(); V.tick(r, 1 / 60); s.ev.length = 0; MS.tick(m, r, see); m.ev.splice(0).forEach(e => ev.push([+r.t.toFixed(1), e.k, e.id])); };
  const wait = (n, f) => { for (let k = 0; k < n * 60 && !m.done; k++) tick(() => { s.gas = 0; s.brake = 1; f && f(); }); };
  if (!s.on) { s.brake = 1; V.engine(s, true); }
  for (i = 0; i < legs.length && !m.done; i++) {
    const L = legs[i]; wait(0.5, () => V.shift(s, L.dir < 0 ? 'R' : 'D')); if (L.out) { s.hand = 0; if (how.left) s.left = true; wait(1); } if (L.hill) { s.hand = 1; wait(1.6, () => { s.hand = 1; }); if (how.roll) { s.hand = 0; V.shift(s, 'N'); for (let k = 0; k < 110; k++) tick(() => { s.gas = 0; s.brake = 0; }); wait(0.4, () => V.shift(s, 'D')); } s.hand = 0; }
    still = 0; while (r.t < how.max && !m.done) {
      const u = U(), left = (L.to - u) * L.dir; if (left < 0.15 && Math.abs(s.v) < 0.1 || left < -0.2) break; const la = L.dir < 0 ? 1.7 : 3.4, p = at(u + L.dir * la, L.line(u + L.dir * la)), a = norm(Math.atan2(p[1] - s.y, p[0] - s.x) - s.h - (L.dir < 0 ? Math.PI : 0)), q = 2 * Math.sin(a) / Math.max(1.2, hyp(p[0] - s.x, p[1] - s.y));
      const want = Math.min(L.sp, Math.sqrt(Math.max(0, 1.2 * left))), e = want - Math.abs(s.v) * (s.v * L.dir < 0 ? -1 : 1);
      tick(() => { s.steerT = Math.max(-1, Math.min(1, Math.atan(q * v.wb) / (v.max * Math.PI / 180) * L.dir)); s.gas = e > 0.05 ? Math.min(0.45, 0.06 + e * 0.25) : 0; s.brake = e < -0.1 ? Math.min(0.6, -e * 0.5) : 0; if (L.out && u > Z[0] + Z[1] + 8) s.left = false; if (L.hill && u > 255) s.right = true; if (how.watch) how.watch(r, m, u); });
    }
    wait(0.6); if (L.park) { s.hand = 1; wait(1.2, () => { s.hand = 1; }); }
  }
  s.hand = 1; wait(2, () => { s.hand = 1; }); return { r, M: m, ev, notes, o, st: m.st };
}
module.exports = { AS, CU, yard, drive, part, MS, W, V, J, M, WK, A, rand };
