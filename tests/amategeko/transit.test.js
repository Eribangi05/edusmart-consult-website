/* Public transport: the rules of transit.js, without a picture. Seats, boarding, stops, folding seats, the report */
const { test } = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const A = path.join(__dirname, '../../amategeko/'); const J = JSON.parse(fs.readFileSync(A + 'data/transit.json', 'utf8')); const T = require(A + 'transit.js').use(J); const P = T.plan('coaster'), DT = 1 / 30;
function dice(sd) { return () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; }; }
/* a straight road with the stops of a route 300 m apart */
function trip(seed, id, more) {
  const m = Object.assign({}, T.mission(id || 'bus1'), more), s = { x: 0, y: 0, h: 0, v: 0, a: 0, steer: 0, nav: P.door.x }, X = i => 300 * (i + 1) + P.door.x;
  const stops = T.route(m.route).stops.map((k, i) => ({ id: k, x: X(i), y: 2.2, h: 0, at: X(i), wait: [0, 1, 2].map(j => ({ x: X(i) + 1 + j, y: 3.4, h: -1.5 })) })); stops.push({ id: 'end', last: 1, x: X(stops.length), y: 2.2, h: 0, at: X(stops.length), wait: [] });
  const t = T.begin({ mission: m, rnd: dice(seed), spots: Array.from({ length: 28 }, (_, i) => ({ x: -6 + i % 10 * 1.1, y: 3.5 + Math.floor(i / 10) * 1.1, h: -1.5 })), stops, lateAt: [-30, 6] });
  const q = { t, s, ev: [], jump: 0, hit: 0, was: new Map(), time: 0 };
  q.tick = (n) => { for (let i = 0; i < (n || 1); i++) { T.tick(t, DT, s); q.time += DT; t.ev.splice(0).forEach(e => q.ev.push(e)); t.people.forEach(p => { const w = p.in ? T.outBus(t, p.x, p.y) : [p.x, p.y], o = q.was.get(p); if (o) q.jump = Math.max(q.jump, Math.hypot(w[0] - o[0] - (p.in ? s.v * DT : 0), w[1] - o[1])); q.was.set(p, w); }); } };
  q.go = (to) => { while (s.x < to - 0.01) { const d = to - s.x; s.v = Math.min(12, Math.max(0.2, Math.sqrt(2.4 * d))); s.x += Math.min(d, s.v * DT); s.nav = s.x + P.door.x; q.tick(); } s.v = 0; q.tick(); };
  q.until = (f, max) => { const a = q.time; while (!f() && q.time - a < max) q.tick(); return f(); }; return q;
}
test('28 places for passengers, all inside, none on top of another, and the model has the same numbers', () => {
  assert.equal(P.n, 28); P.seats.forEach(a => { assert.ok(Math.abs(a.y) + 0.17 < P.hw, 'inside'); P.seats.forEach(b => { if (a.i < b.i) assert.ok(Math.abs(a.x - b.x) > 0.6 || Math.abs(a.y - b.y) > 0.35, a.i + ' and ' + b.i); }); });
  const b = fs.readFileSync(A + 'assets/models/pt-coaster.glb'), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), n = {}; g.nodes.forEach(q => n[q.name] = q.translation || [0, 0, 0]);
  P.seats.filter(q => q.fold).forEach(q => { const e = n['jump_' + q.i]; assert.ok(e && Math.abs(e[0] - q.x) < 0.01, 'folding seat ' + q.i); }); assert.ok(n.door_a && n.door_b);
  assert.ok(Math.abs((n.door_a[0] + n.door_b[0]) / 2 - P.door.x) < 0.35);
});
test('the whole trip with ten different crowds: full at the start, everybody off at the right stop, no jumps', () => {
  for (let sd = 1; sd <= 10; sd++) {
    const q = trip(sd * 77), t = q.t; assert.equal(T.may(t), 'board'); T.press(t); assert.ok(q.until(() => t.full, 200), 'full, seed ' + sd); assert.equal(T.load(t), 28); assert.equal(T.may(t), 'door'); assert.ok(T.press(t)); q.tick(60); assert.equal(T.may(t), '');
    for (const e of t.stops) { q.go(e.at - P.door.x); assert.ok(T.press(t)); assert.ok(q.until(() => e.done, 180), 'stop ' + e.i + ' seed ' + sd + ': ' + t.people.filter(p => p.in && p.st !== 'ride').map(p => p.st + p.seat)); assert.ok(!t.seats.some(p => p && p.to <= e.i), 'all off'); assert.ok(T.load(t) <= t.cap); if (!e.last) { assert.ok(T.press(t), 'close ' + sd); q.tick(70); assert.equal(T.may(t), '', 'may go ' + sd); } }
    const r = T.report(t); assert.equal(t.ph, 'done'); assert.equal(r.on, r.off); assert.equal(r.wrong + r.missed, 0); assert.ok(r.on >= 28); assert.equal(r.score, 100); assert.ok(q.jump < 0.12, 'nobody jumps: ' + q.jump);
  }
});
test('the door: shut while moving, never on somebody, and no departure with it open', () => {
  const q = trip(5), t = q.t; q.s.v = 3; q.tick(); assert.equal(T.press(t), false); q.s.v = 0; q.tick(); assert.ok(T.press(t)); assert.ok(q.until(() => t.people.some(p => p.st === 'step' && p.y > P.steps[2][0]), 60)); assert.equal(T.may(t), 'step'); assert.equal(T.press(t), false); assert.equal(t.want, 1);
});
test('a missed stop is counted and the passenger gets off at the next one', () => {
  const q = trip(9), t = q.t; T.press(t); q.until(() => t.full, 200); T.press(t); q.tick(60); const k = t.stops.findIndex((e, i) => T.off(t, i)); const n = T.off(t, k);
  for (let i = 0; i < k; i++) q.go(t.stops[i].at + 60); q.go(t.stops[k].at + 80); assert.ok(t.stat.missed >= 1); assert.equal(T.off(t, k), 0); assert.ok(T.off(t, k + 1) >= n);
});
test('a full bus takes nobody else', () => {
  const q = trip(3, 'bus1', { share: 1 }), t = q.t; t.queue.forEach(p => { p.to = t.stops.length - 1; }); T.press(t); q.until(() => t.full, 200); T.press(t); q.tick(60); q.go(t.stops[0].at - P.door.x); T.press(t); q.until(() => t.stops[0].done, 90); assert.ok(t.stat.refused > 0); assert.equal(T.load(t), 28);
});
test('hard braking and fast bends cost comfort; a gentle ride does not', () => {
  const q = trip(4), t = q.t; T.press(t); q.until(() => t.full, 200); T.press(t); q.tick(60); q.s.v = 12; q.s.a = -1.2; q.tick(60); assert.equal(T.report(t).jolts, 0); q.s.a = -5; q.tick(40); assert.equal(t.stat.brake, 1); q.s.a = 0; q.tick(60); q.s.steer = 0.2; q.tick(40); assert.ok(t.stat.bend >= 1); assert.ok(T.report(t).comfort < 100);
});
test('the data: every mission names things that are there, three languages, real stops say where they come from', () => {
  J.missions.forEach(m => { const r = T.route(m.route); assert.ok(r && T.company(m.company) && T.plan(m.bus)); [m.t, m.d].forEach(l => { assert.equal(l.length, 3); l.forEach(x => assert.ok(x)); }); r.stops.forEach(k => assert.ok(T.stop(k), k)); assert.ok(T.station(r.from) && T.station(r.to)); });
  J.stops.forEach(s => assert.ok(/^(map|train)$/.test(s.src))); J.companies.forEach(c => assert.ok(/^RA[V-Z]$/.test(c.reg)));
});
/* the last metres: the blue line of a bus mission goes on from the gate into the bay, and a bus that follows it touches nothing on the real map */
test('the way of every mission ends in its bay, and a coaster that follows it knocks against nothing and climbs no kerb', () => {
  const { map } = require('./_map.js'), V = require(A + 'vehicle.js'), R = require(A + 'route.js'), TM = require(A + 'terminal.js'), H = Math.hypot, N = a => Math.atan2(Math.sin(a), Math.cos(a)), v = V.VEH.coaster;
  [['R1', { x: 2240, y: 595, h: -2 }], ['R2', { x: 2240, y: 595, h: -2 }], ['A3', { x: -5750, y: -1400, h: 3 }], ['A2', { x: -5750, y: -1400, h: 3 }]].forEach(([id, from]) => {
    const b = TM.bay(id), S = b.S, W = map(S.x, S.y, S.r + 260), r0 = R.plan(W, from, { x: S.gate[0], y: S.gate[1] }), len = r0.len, r = TM.lead(r0, b), l = r.pts, e = l[l.length - 1];
    assert.equal(r.bay, id); assert.equal(TM.lead(r, b), r); assert.ok(Math.abs(r.len - e[2]) < 1e-9 && Math.abs(r.len - len) < 160, id); assert.ok(H(e[0] - b.x, e[1] - b.y) < 2.5, id); l.forEach((p, i) => { if (i) assert.ok(p[2] > l[i - 1][2]); });
    let i = l.findIndex(p => p[2] > r.len - 110), d = 0; const s = { type: 'coaster', h: Math.atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]) }; s.x = l[i][0] - Math.cos(s.h) * v.wb / 2; s.y = l[i][1] - Math.sin(s.h) * v.wb / 2;
    for (let t = 0; t < 400 && l[i][2] < r.len - 0.4; t++) {
      const mx = s.x + Math.cos(s.h) * v.wb / 2, my = s.y + Math.sin(s.h) * v.wb / 2; let bd = 1e9, j = i, k; for (k = i; k < Math.min(l.length, i + 40); k++) { const q = H(l[k][0] - mx, l[k][1] - my); if (q < bd) { bd = q; j = k; } } k = i = j; while (k < l.length - 1 && l[k][2] < l[i][2] + v.wb / 2 + 2) k++;
      const a = N(Math.atan2(l[k][1] - s.y, l[k][0] - s.x) - s.h), w = Math.max(-v.max, Math.min(v.max, Math.atan(2 * Math.sin(a) / H(l[k][0] - s.x, l[k][1] - s.y) * v.wb) * 180 / Math.PI)) * Math.PI / 180; d += Math.max(-0.06, Math.min(0.06, w - d)); s.x += Math.cos(s.h) * 0.4; s.y += Math.sin(s.h) * 0.4; s.h += Math.tan(d) / v.wb * 0.4;
      const B = V.shape(s), F = W.around(s.x, s.y, 22), T4 = V.tyres(s); if (s.w) F.kerbs.forEach(q => T4.forEach((z, n) => assert.ok(!V.hits([s.w[n], z], q), id + ' climbs a kerb at ' + s.x.toFixed(1) + ',' + s.y.toFixed(1)))); s.w = T4; F.solid.forEach(q => assert.ok(!V.hits(B, q), id + ' at ' + s.x.toFixed(1) + ',' + s.y.toFixed(1)));
    }
    assert.ok(H(s.x - b.x, s.y - b.y) < 1.5 && Math.abs(N(s.h - b.h)) < 0.2, id + ' stands in the bay');
  });
});
