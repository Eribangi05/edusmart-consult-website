/* The road drive without a browser: every route can be driven without a mistake, and each mistake it says it judges is really noticed. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), R = require(A + '/road.js'), X = JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')); V.use(X);
const only = process.env.ROAD ? process.env.ROAD.split(',') : null, CATS = ['B', 'BA', 'C', 'D', 'D1'];
/* the instructor drives; f(run, state, seconds) may meddle after each of their steps */
function drive(id, cat, f, o) { const r = R.run(id, cat, Object.assign({ ready: true }, o)), p = R.Pilot(r), st = {}; let n = 0; while (!r.done && n++ < 60 * 300 && !st.end) { p.step(1 / 60); if (f) f(r, st, r.t, p); V.tick(r, 1 / 60); } r.late = n >= 60 * 300; r.ids = r.faults.map((q) => q.id); return r; }
const mk = (r, k, i) => r.c.streets.marks.filter((m) => m.k === k)[i || 0], fr = (r) => r.m.s + r.m.nose;
for (const id of R.list()) if (!only || only.includes(id)) test('the instructor drives without a mistake: ' + id, () => { for (const cat of CATS) { const r = drive(id, cat); assert.ok(r.done && !r.late, cat); assert.deepEqual(r.ids, [], cat); assert.ok(r.t > 120 && r.t < 260, cat + ' ' + r.t); } });
if (!only || only.includes('map')) {
  test('the map: junctions meet, houses, trees and people stay off the road, hills stay gentle', () => {
    for (const id of R.list()) { const M = R.map(id.slice(4)); assert.equal(M.nodes.length, M.legs.length - 1); let g = 0;
      M.roads.forEach((q) => q.p.forEach((p) => { M.houses.forEach((h) => assert.ok(Math.hypot(h.x - p[0], h.y - p[1]) > M.hw + Math.min(h.w, h.d) / 2)); M.trees.forEach((t) => assert.ok(Math.hypot(t[0] - p[0], t[1] - p[1]) > M.hw + 1)); const k = M.grade(p[0], p[1]); g = Math.max(g, Math.hypot(k[0], k[1])); })); assert.ok(g < 0.13, id + ' ' + g);
      const one = M.houses.length; assert.equal(R.map(id.slice(4)).houses.length, one); assert.ok(M.way.L > 600); }
  });
  test('only mistakes of the booklet are judged, and the rest is named', () => { const all = X.road.map((q) => q.id); R.JUDGED.forEach((q) => assert.ok(all.includes(q))); assert.deepEqual(all.filter((q) => !R.JUDGED.includes(q)), ['r10', 'r23', 'r24', 'r29', 'r31', 'r36', 'r37', 'r39']); });
}
/* one wrong thing each time */
const hold = (r, v) => { const e = v - r.s.v; r.s.gas = e > 0 ? Math.min(0.9, 0.12 + e) : 0; r.s.brake = e < -0.2 ? Math.min(0.9, -e * 0.4) : 0; r.s.clutch = 0; };
const press = (r) => { r.s.brake = 0.9; r.s.gas = 0; r.s.clutch = 1; }, T = 'roadtown', H = 'roadhome';
const WRONG = {
  r1: [T, (r) => { if (r.s.v > 0.55) r.s.belt = false; }],
  r2: [T, (r, s) => { if (!s.x) { s.x = 1; r.fault('t.seat'); s.end = 1; } }], r3: [T, (r, s) => { r.fault('t.mirror'); s.end = 1; }], r4: [T, (r, s) => { r.fault('t.grind'); s.end = 1; }], r27: [T, (r, s) => { r.fault('t.look'); s.end = 1; }],
  r5: [T, (r) => { if (r.m.s < 8) r.s.hand = 0.22; }],
  r6: [T, (r, s) => { if (r.m.s > 40 && !s.x) { r.s.clutch = 0; r.s.gas = 0; r.s.brake = 1; if (!r.s.on) s.x = 1; } }],
  r7: [T, (r) => { if (r.m.s < 12) r.s.left = false; }], r8: [T, (r) => { if (r.m.s < 160 && r.m.s > 40) r.s.right = false; }], r9: [T, (r) => { if (r.m.s > 3 && r.m.s < 40) r.s.left = true; }],
  r11: [T, (r, s) => { if (r.m.s > 40 && !s.x) { if (!s.t && r.s.on) { r.s.clutch = 0; r.s.gas = 0; r.s.brake = 1; } else { s.t = s.t || r.t; press(r); if (r.t - s.t > 5 && !r.s.on) V.engine(r.s, true); if (r.t - s.t > 14) s.x = 1; } } }],
  r12: [T, (r, s) => { if (r.m.s > 40) { if (!s.t && r.s.on) { r.s.clutch = 0; r.s.gas = 0; r.s.brake = 1; } else { s.t = 1; press(r); r.s.on = false; } } }],
  r13: ['roadrural', (r, s) => { if (r.m.s > 380 && r.m.s < 480) { if (r.s.v > 4.6 && !s.x) { r.s.gas = 0; r.s.brake = 0.4; r.s.clutch = 1; } else { s.x = 1; r.s.gear = 5; r.s.clutch = 0; r.s.gas = 0.55; r.s.brake = 0; } } }],
  r14: ['roadrural', (r) => { if (r.m.s > 380 && r.m.s < 440) { r.s.gear = 1; hold(r, 2.4); } }],
  r15: ['roadrural', (r) => { if (r.m.s > 60 && r.m.s < 260) { r.s.gear = 3; hold(r, r.m.lead > 5 ? Math.min(14, r.s.v + 1.5) : 9.4); } }],
  r16: ['roadrural', (r) => { const q = mk(r, 'turn', 1); if (fr(r) > q.line - 60 && r.m.s < q.e) { r.s.gear = 2; hold(r, 9.6); } }], r17: [T, (r) => { const q = mk(r, 'turn', 1); if (fr(r) > q.line - 40 && r.m.s < q.e) { r.m.g1.red = 0; r.s.gear = 2; hold(r, 9.6); } }],
  r18: [T, (r) => { if (r.m.s > 180) { r.s.gas = 1; r.s.brake = 0; } }],
  r19: ['roadrural', (r) => { if (r.s.v > 9) r.s.clutch = 0.2; }], r20: [T, (r) => { if (r.s.v > 2.6 && r.s.v < 8) r.s.clutch = Math.max(r.s.clutch, 0.15); }],
  r21: [T, (r, s) => { if (r.m.s > 30 && !s.x) { r.s.brake = 0; if (r.s.v > 5) { s.t = s.t || r.t; if (r.t - s.t < 0.7) { r.s.clutch = 1; r.s.gas = 1; r.s.gear = 1; } else { r.s.clutch = 0; r.s.gas = 1; s.x = r.t - s.t > 1.2; } } } }],
  r22: [T, (r) => { r.s.haz = false; }], r25: [T, (r) => { const q = mk(r, 'turn', 2); if (fr(r) > q.line - 12 && fr(r) < q.e) { r.s.clutch = 0; r.s.gas = 0.5; r.s.brake = 0; if (r.s.gear > 1) r.s.gear = 1; } }],
  r26: [T, (r) => { if (r.m.s > 225 && r.m.s < 262) r.s.steerT = r.m.off > -2.6 ? -0.06 + (r.s.h - Math.PI / 2 < -0.12 ? 0.08 : 0) : 0.05; }],
  r28: [T, (r) => { if (r.m.s > 40 && r.m.s < 175) r.s.right = false; }], r30: [T, (r) => { if (r.m.s > 100 && r.m.s < 175) { r.s.right = false; r.s.left = true; } }], r32: [T, (r) => { if (r.m.s > 150 && r.m.s < 230) r.s.right = true; }],
  r33: [T, (r) => { const q = mk(r, 'turn', 0); if (fr(r) > q.line - 6 && fr(r) < q.line + 3) { r.s.brake = 0; if (r.s.v < 2) { r.s.gear = 1; r.s.clutch = 0.3; r.s.gas = 0.5; } } }],
  r34: [T, (r, s) => { const q = mk(r, 'turn', 0), d = q.line + 0.8 - fr(r); if (d < 5 && !s.x) { if (d > 0.35) { r.s.brake = r.s.v > 1.6 ? 0.5 : 0; r.s.gear = 1; r.s.clutch = 0.35; r.s.gas = 0.3; } else { press(r); if (r.s.v < 0.02) { s.t = s.t || r.t; if (r.t - s.t > 1) s.x = 1; } } } }],
  r35: [T, (r) => { if (r.m.s > 14 && r.m.s < 150) { const d = r.m.lead - 0.7; if (d < 0.05) press(r); else if (r.m.lead > 24) { r.s.gear = 2; hold(r, 10); } else { r.s.gear = 1; hold(r, Math.min(9, Math.sqrt(2.4 * d))); if (d < 1.5) r.s.clutch = 0.35; } } }],
  r38: [T, (r) => { const q = mk(r, 'cross'); if (r.m.s > q.s - 40) { r.s.gear = 2; hold(r, 6.5); } }], r40: [T, (r) => { if (r.m.s > 128) r.s.steerT = 0; }]
};
for (const k of Object.keys(WRONG)) if (!only || only.includes('wrong') || only.includes(k)) test('noticed: ' + k, () => { const w = WRONG[k], r = drive(w[0], w[2] || 'B', w[1]); assert.ok(r.ids.includes(k), 'saw ' + r.ids.join() + ' at ' + r.m.s.toFixed(0) + ' m, ' + r.t.toFixed(0) + ' s'); });
if (!only || only.includes('wrong')) {
  test('every mistake it judges has its own check here', () => assert.deepEqual(R.JUDGED.filter((q) => !WRONG[q]), []));
  test('an automatic is never blamed for its clutch', () => { const r = drive(T, 'BA', (q) => { q.s.clutch = 0.5; }); assert.ok(!r.ids.some((q) => ['r13', 'r19', 'r20', 'r21'].includes(q)), r.ids.join()); });
}
