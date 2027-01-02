/* The city bus and the intercity bus: what holds them, what their buttons do, and the sheet of signs that the picture and the model share. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), V = require(R + '/amategeko/vehicle.js'), C = require(R + '/amategeko/cabin.js');
const run = (s, c, t, slope) => { for (let i = 0; i < t * 20; i++) { V.step(s, 0.05, slope); if (c) C.step(c, s, 0.05); } }, bus = (k = 'busA', o) => { const s = V.make(k, Object.assign({ on: true, gear: 'N' }, o)); s.hand = 0; return s; };
test('D, N and R: no start in gear, no change of direction while moving, no P, a neutral bus does not drive', () => {
  const s = bus(); s.brake = 1; V.shift(s, 'P'); assert.equal(s.gear, 'N'); s.brake = 0; s.gas = 1; run(s, 0, 2); assert.ok(Math.abs(s.v) < 0.05); s.gas = 0; s.brake = 1; V.shift(s, 'D'); assert.equal(s.gear, 'D'); s.brake = 0; s.gas = 1; run(s, 0, 5); assert.ok(s.v > 3, s.v); V.shift(s, 'R'); assert.equal(s.gear, 'D');
  const q = V.make('busA', { on: false }); q.gear = 'D'; V.engine(q, true); assert.equal(q.on, false); q.gear = 'N'; V.engine(q, true); assert.equal(q.on, true);
});
test('doors, the lowered side and the stop brake work only on a standing bus, and hold it until they are undone', () => {
  for (const [k, field] of [['door', 'door'], ['door2', 'door2'], ['kneel', 'kneel'], ['stop', 'stopbrake']]) {
    const s = bus(), v = V.VEH.busA, c = C.make(); s.brake = 1; V.shift(s, 'D'); s.brake = 0; s.v = 6; assert.equal(C.turn(c, k, s, v), 'moving', k); assert.equal(c[k], 0); s.v = 0; s.gear = 'N'; assert.equal(C.turn(c, k, s, v), 'ok', k); run(s, c, 3); assert.equal(s[field], 1, k); s.brake = 1; V.shift(s, 'D'); s.brake = 0; s.ev.length = 0; s.gas = 1; run(s, c, 3); assert.ok(Math.abs(s.v) < 0.05, k + ' ' + s.v); assert.ok(s.ev.some((e) => /^held\./.test(e.id || e)), k);
    s.gas = 0; assert.equal(C.turn(c, k, s, v), 'ok'); run(s, c, 4); assert.equal(s[field], 0); s.gas = 1; run(s, c, 4); assert.ok(s.v > 1.5, k + ' ' + s.v); }
});
test('locked doors stay shut, open doors cannot be locked, high beam needs the headlamps, the washer needs the engine', () => {
  const s = bus(), v = V.VEH.busA, c = C.make(); assert.equal(C.turn(c, 'lock', s, v), 'ok'); assert.equal(C.turn(c, 'door', s, v), 'locked'); C.turn(c, 'lock', s, v); assert.equal(C.turn(c, 'door', s, v), 'ok'); assert.equal(C.turn(c, 'lock', s, v), 'open');
  assert.equal(C.turn(c, 'high', s, v), 'lamps'); C.turn(c, 'light', s, v); C.turn(c, 'light', s, v); assert.equal(C.turn(c, 'high', s, v), 'ok'); C.turn(c, 'light', s, v); assert.equal(c.high, 0, 'no high beam without headlamps'); assert.equal(C.turn(c, 'wash', s, v), 'ok'); s.on = false; assert.equal(C.turn(c, 'wash', s, v), 'power');
});
test('air pressure: braking uses it, the engine fills it, and with too little the spring brake holds the bus', () => {
  const s = bus(); const a = s.air; for (let i = 0; i < 6; i++) { s.brake = 1; run(s, 0, 0.2); s.brake = 0; run(s, 0, 0.2); } assert.ok(s.air < a - 1, s.air); run(s, 0, 60); assert.ok(s.air > 9.5); s.air = 4; s.on = false; run(s, 0, 0.5); s.on = true; assert.equal(V.held(s), 'air'); run(s, 0, 30); assert.equal(V.held(s), null);
});
test('the retarder slows the intercity bus downhill; the city bus has none; passengers weigh', () => {
  const d = (r) => { const s = V.make('coachA', { on: true, gear: 'D', hand: 0, v: 14, retard: r }); s.hand = 0; s.gear = 'D'; s.v = 14; s.retard = r; run(s, 0, 8, () => [-0.06, 0]); return s.v; }; assert.ok(d(3) < d(0) - 5, d(3) + ' ' + d(0)); assert.equal(C.has(V.VEH.busA, 'retard'), false); assert.equal(C.has(V.VEH.coachA, 'retard'), true); assert.equal(C.has(V.VEH.bus, 'door'), false);
  const s = bus(); V.people(s, 40); assert.equal(s.load, 2720); assert.equal(s.aboard, 40);
});
test('the signs on the buttons are in the same order in the app and in the model, every switch of the bus exists in the model and has a text', () => {
  const py = fs.readFileSync(R + '/tools/amategeko/models/cockpit_bus_parts.py', 'utf8'), js = fs.readFileSync(R + '/amategeko/cockpit.js', 'utf8'), pick = (t, r) => (r.exec(t)[1].match(/[a-z]+2?/g) || []); const a = pick(py, /CELLS\s*=\s*[\[(]([^\])]+)/), b = pick(js, /var CELLS = \[([^\]]+)/); assert.deepEqual(a, b); assert.ok(b.length > 20);
  for (const [k, f] of [['busA', 'city'], ['coachA', 'coach']]) { const u = fs.readFileSync(R + '/amategeko/assets/models/cockpit-' + f + '.glb'), J = JSON.parse(u.subarray(20, 20 + u.readUInt32LE(12))), n = J.nodes.map((q) => q.name); for (const q of C.list(V.VEH[k])) { assert.ok(n.includes(C.S[q].p), f + ' has no ' + C.S[q].p); assert.ok(C.USE[q] && C.USE[q].length === 3, q); } for (const q of ['switch_gd', 'switch_gn', 'switch_gr', 'switch_start', 'hazard', 'handbrake', 'door_fa', 'door_fb', 'cluster', 'screen']) assert.ok(n.includes(q), f + ' ' + q);
    n.filter((q) => /^switch_/.test(q)).forEach((q) => assert.ok(C.GEAR[q] || q === 'switch_start' || C.list(V.VEH[k]).some((z) => C.S[z].p === q), 'a button without a function: ' + q)); }
});
test('the two buses have bodies of their own, with four leaves that move, and no word of the examination on them', () => {
  for (const k of ['busA', 'coachA']) { const v = V.VEH[k], b = fs.readFileSync(R + '/amategeko/assets/models/' + v.body + '.glb'), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), n = {}; g.nodes.forEach((q) => { n[q.name] = q; }); ['door_a', 'door_b', 'door_c', 'door_d', 'wheel_fl', 'wheel_rr'].forEach((q) => assert.ok(n[q] && n[q].translation, k + ' ' + q));
    for (const [a, c] of [['door_a', 'door_b'], ['door_c', 'door_d']]) { const w = n[a].translation[0] - n[c].translation[0]; assert.ok(w > 0.4 && w < 0.7, k + ' leaf ' + w); assert.ok(n[a].translation[2] > 1, 'on the right-hand side'); } assert.ok(n.door_b.translation[0] > n.door_c.translation[0], 'the front door is in front'); assert.ok(Math.abs(n.wheel_fl.translation[0] - v.wb) < 0.01); assert.ok(!g.materials.some((m) => m.name === 'brown')); }
  assert.notEqual(V.VEH.busA.body, V.VEH.coachA.body); assert.ok(!V.VEH.bus.body, 'the bus of the examination stays as it was');
});
