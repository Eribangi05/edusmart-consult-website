/* Events on the way (events.js): where they may stand, how the others get past, and how a pass is judged. The pilot uses only the wheel and the pedals. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../amategeko/');
const V = require(A + 'vehicle.js'), W = require(A + 'world.js'), EV = require(A + 'events.js'), WK = require(A + 'walkers.js'), CM = require(A + 'cameras.js'), SP = require(A + 'shops.js');
V.use(JSON.parse(fs.readFileSync(A + 'data/practical-exam.json'))); const M = require('./_map.js').town('kigali'), hy = Math.hypot, norm = a => Math.atan2(Math.sin(a), Math.cos(a));
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, KEEP = CM.places(M).concat(SP.halts(M));
/* a long straight two-way road with a place for an event */
const ROADS = M.edges.filter(e => !e.ow && !e.ring && !e.out && e.paved && e.c < 6 && e.w >= 6 && e.w < 9 && e.L > 420 && e.bb[0] > -3000 && e.bb[2] < 3000 && e.bb[1] > -3000 && e.bb[3] < 3000);
function start(seed, traf, e, s) {
  const notes = [], r = W.run('free-kcc', 'BA', { ready: true, traffic: traf, rand: lcg(seed), onNote: n => notes.push(n) }); e = e || ROADS[seed % ROADS.length]; const p = M.on(e, s == null ? 12 : s, M.lane(e, 1)); r.s.x = p.x; r.s.y = p.y; r.s.h = p.h; for (let i = 0; i < 12; i++) V.tick(r, 1 / 60);
  return { r, notes, E: EV.make(r, M, { rnd: lcg(seed + 7), zebras: WK.zebras(M), keep: KEEP }) };
}
/* o.off: how far left of the middle line of its lane it passes; o.v: metres a second; o.wait: it lets the others go first */
function pass(k, o) {
  const { r, notes, E } = k, s = r.s, v = V.VEH[r.s.type], c = E.cur, g = c.g; let t0 = r.t;
  while (E.cur === c && !c.done && r.t - t0 < 120) {
    const mx = s.x + Math.cos(s.h) * v.wb / 2, my = s.y + Math.sin(s.h) * v.wb / 2, al = (mx - c.a.b.mx) * Math.cos(c.h) + (my - c.a.b.my) * Math.sin(c.h), q = r.m.at, u = q.s + g.k * (5 + s.v * 0.7);
    const side = al > -46 && al < 9 ? o.off : 0, p = M.on(g.e, u, M.lane(g.e, g.k) - g.k * side), a = norm(Math.atan2(p.y - s.y, p.x - s.x) - s.h), rho = 2 * Math.sin(a) / Math.max(3, hy(p.x - s.x, p.y - s.y));
    s.steerT = Math.max(-1, Math.min(1, Math.atan(rho * v.wb) / (v.max * Math.PI / 180))); let want = al > -45 && al < 6 ? o.v : 9; if (o.wait && al < -24 && al > -32 && o.wait(r, c)) want = 0;
    s.gas = s.v < want ? 0.45 : 0; s.brake = s.v > want + 0.4 || want === 0 ? 0.6 : 0; s.on = true; s.hand = 0; if (s.gear !== 'D') s.gear = 'D'; V.tick(r, 1 / 60); s.ev.length = 0; if (o.each) o.each(r, c, al); E.tick(1 / 60);
  }
  return { c, notes, s: r.s, r, E };
}
test('a place is at least 170 m ahead, on a straight paved road, away from junctions and crossings', () => {
  assert.ok(ROADS.length > 5, ROADS.length + ' roads'); let n = 0; for (let i = 1; i < 30; i++) { const k = start(i, 1), c = k.E.put(i % 2 ? 'stall' : 'works'); if (!c) continue; n++; const g = c.g, b = c.a.b, e = g.e;
    assert.ok(hy(b.mx - k.r.s.x, b.my - k.r.s.y) > 120); assert.ok(e.paved && !e.ring && e.w >= 6 && g.s >= 30 && e.L - g.s >= 30); WK.zebras(M).forEach(z => assert.ok(hy(z.x - b.mx, z.y - b.my) > 40)); assert.ok(c.a.blL && c.a.blR, 'hazard lights');
    const q = M.nearest(b.mx, b.my), edge = q.e.w / 2; if (q.e === e) assert.ok(Math.abs(q.d) + c.a.veh.W / 2 <= edge + 0.1 && q.d * g.k > 0, 'on the road, at the right edge'); assert.ok(k.E.props.some(p => p.prop === (i % 2 ? 'triangle' : 'works'))); k.E.props.forEach(p => assert.ok(hy(p.x - b.mx, p.y - b.my) < 75)); }
  assert.ok(n > 12, n + ' places found');
});
const first = (kind, traf, from) => { for (let i = from || 1; i < 60; i++) { const k = start(i, traf == null ? 0 : traf); if (k.r.c.traf && k.E.put(kind)) return k; } throw Error('no place'); };
test('slow and with room: well done, and nobody says "keep right" beside the obstacle', () => {
  ['stall', 'works'].forEach(kind => { const k = first(kind, 1); k.r.c.traf.list.filter(a => !a.park).forEach(a => k.r.c.traf.drop(a)); k.r.c.traf.n = 0; const o = pass(k, { off: 2.9, v: 5 }); assert.equal(o.E.ok, 1, kind + ' ' + o.notes.join() + ' min ' + o.c.min.toFixed(2)); assert.ok(o.notes.includes(kind === 'works' ? 'note.ev_work_see' : 'note.ev_car_see')); assert.ok(!o.notes.includes('note.right')); assert.ok(o.c.min > 0.55); });
});
test('too fast, too close, and into the way of somebody who comes', () => {
  const alone = k => { k.r.c.traf.list.filter(a => !a.park).forEach(a => k.r.c.traf.drop(a)); k.r.c.traf.n = 0; return k; };
  let o = pass(alone(first('stall', 1)), { off: 2.9, v: 14 }); assert.ok(o.notes.includes('note.ev_fast'), o.notes.join()); o = pass(alone(first('stall', 1)), { off: 1.4, v: 5 }); assert.ok(o.notes.includes('note.ev_close') || o.c.a.loose, o.notes.join() + o.c.min);
  const k = alone(first('stall', 1)); let b = null; o = pass(k, { off: 2.9, v: 5, each: (r, c, al) => { if (!b && al > -14) { const s0 = c.g.s + c.g.k * 44; b = r.c.traf.add({ t: 'car', c: 'blue', v: 6 }, c.g.e, -c.g.k, c.g.k < 0 ? s0 : c.g.e.L - s0); assert.ok(b); } } });
  assert.ok(o.c.force && o.notes.includes('note.ev_yield'), o.notes.join());
});
test('the others go round the obstacle and no queue stays behind it', () => {
  let went = 0, worst = 0, hit = 0; [3, 8, 14].forEach(i => { const k = start(i, 3), c = k.E.put(i % 2 ? 'stall' : 'works'); if (!c) return; const was = {}, s = k.r.s; const p = M.on(c.g.e, c.g.s - c.g.k * 60, c.g.k * (c.g.e.w / 2 + 14)); 
    for (let t = 0; t < 110 * 60; t++) { V.tick(k.r, 1 / 60); s.x = p.x; s.y = p.y; s.v = 0; if (t % 6 === 0) k.r.c.traf.list.forEach(a => { if (a.park) return; const al = (a.b.mx - c.a.b.mx) * Math.cos(c.h) + (a.b.my - c.a.b.my) * Math.sin(c.h), la = -(a.b.mx - c.a.b.mx) * Math.sin(c.h) + (a.b.my - c.a.b.my) * Math.cos(c.h); if (Math.abs(la) < 8 && Math.cos(a.h - c.h) > 0.8) { if (al < -5 && al > -40) { was[a.id] = 1; worst = Math.max(worst, a.wait || 0); } if (al > 6 && al < 40 && was[a.id] === 1) { was[a.id] = 2; went++; } } }); } if (c.a.loose) hit++; });
  console.log(went, 'went round, longest wait', worst.toFixed(0)); assert.ok(went > 3); assert.equal(hit, 0); assert.ok(worst < 60);
});
test('a cone that is touched falls, and the events come by themselves, not too often', () => {
  const k = first('works', 1), q = k.E.props.find(p => p.prop === 'cone'), s = k.r.s; s.x = q.x - Math.cos(s.h) * 1.2; s.y = q.y - Math.sin(s.h) * 1.2; k.E.tick(1 / 60); assert.ok(q.down && k.E.cur.cone); for (let i = 0; i < 30; i++) k.E.tick(1 / 60); assert.equal(q.tilt, 1);
  let n = 0, last = null, at = []; const z = start(2, 1, ROADS[2]), o = z.r.s; for (let d = 0; d < 6000; d += 3) { o.odo = d; o.v = 8; z.r.t += 0.5; const e = ROADS[2], p = M.on(e, 20, M.lane(e, 1)); o.x = p.x; o.y = p.y; o.h = p.h; z.r.m.at = M.nearest(p.x, p.y); z.r.m.k = 1; z.E.tick(1 / 60); if (z.E.cur && z.E.cur !== last) { n++; at.push(d); last = z.E.cur; if (z.E.cur.kind !== 'brake') z.r.c.traf.drop(z.E.cur.a); z.E.cur.done = 1; o.x += 900; z.r.t += 1; z.E.tick(1 / 60); } }
  assert.ok(n >= 2 && n <= 9, n + ' at ' + at); assert.ok(at[0] >= 350); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 250, at.join());
});
test('the one ahead brakes: told whether the distance was kept', () => {
  [[22, 'note.ev_brake_ok', 1], [12, 'note.ev_brake_bad', 0]].forEach(([gap, want, brake]) => {
    const k = start(4, 1), r = k.r, e = ROADS[4], T = r.c.traf; T.list.slice().forEach(a => T.drop(a)); T.n = 0; const s = r.s, v = V.VEH[s.type], put = (z) => { const p = M.on(e, z, M.lane(e, 1)); return p; }; let p = put(120); s.x = p.x; s.y = p.y; s.h = p.h; s.v = 9; s.on = true; s.gear = 'D'; s.hand = 0; r.m.at = M.nearest(s.x, s.y); r.m.k = 1;
    const a = { id: 7, k: 'car', t: 'car', veh: require(A + 'fleet.js').TYPES.car, h: s.h, v: 9, b: {} }; let z = 120 + v.wb / 2 + (v.L + a.veh.L) / 2 + gap, me = 120; T.list.push(a); const lay = () => { const q = put(z); a.b.mx = q.x; a.b.my = q.y; a.h = q.h; }; lay(); s.odo = 1e5; const E = EV.make(r, M, { rnd: lcg(3) });
    let seen = 0; s.odo = 2e5; for (let i = 0; i < 1500 && !E.n; i++) { r.t += 1 / 60; if (a.slam) { seen = 1; a.v = Math.max(0, a.v - 6 / 60); if (brake || s.v > 3) s.v = Math.max(0, s.v - (brake ? 5.5 : 1.2) / 60); } else if (!seen) { s.v = a.v; } z += a.v / 60; me += s.v / 60; const q = put(me); s.x = q.x; s.y = q.y; s.h = q.h; lay(); if (z > e.L - 70 && !seen) break; if (!seen && !E.cur) E.put('brake'); E.tick(1 / 60); }
    assert.ok(k.notes.includes(want), want + ': ' + k.notes.join()); assert.ok(!a.slam, 'and it drives on');
  });
});
