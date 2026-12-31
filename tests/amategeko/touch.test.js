/* what a vehicle touches: no invisible gap between bumpers, nothing holds it fast, and the note names the thing */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), I = require(A + '/impact.js'), FL = require(A + '/fleet.js'), T = JSON.parse(fs.readFileSync(A + '/data/academy.json', 'utf8'));
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const at = (t, v, x, y, h) => Object.assign(I.of(t, v), { x, y, h, vx: 0, vy: 0, w: 0 }), CAR = V.VEH.car, MOTO = FL.TYPES.moto;
const run = (solid, o) => { const c = { id: 'free-x', free: 1, solid, kerbs: [], lines: [], path: [], bars: [], labels: [], arrows: [], end: 1e9, start: { x: 0, y: 0, h: 0 } }, s = V.make('auto', {}); Object.assign(s, { on: true, gear: 'N', hand: 0 }, o); const r = { c, s, t: 0, faults: [], notes: [], m: {}, last: {}, o: {}, fault() {}, voice() {}, note(k) { if (!r.notes.includes(k)) r.notes.push(k); } }; return r; };
const drive = (r, secs, v) => { for (let i = 0; i < secs * 60; i++) { r.s.v = v; V.tick(r, 1 / 60); } return r; };

test('corner to corner a car and a motorcycle pass each other where two boxes would touch', () => {
  /* the front wheel of the motorcycle beside the rounded corner of the bumper: 25 cm of air that used to count as a touch */
  const a = at('car', CAR, 0, 0, 0), x = CAR.L / 2 + 0.85, y = CAR.W / 2 + 0.16; assert.equal(I.meet(a, at('moto', MOTO, x, y, Math.PI)), null);
  assert.ok(I.meet(a, at('moto', MOTO, x, 0, Math.PI)), 'head on they do touch'); assert.ok(I.meet(a, at('moto', MOTO, 0, CAR.W / 2 + MOTO.W / 2 - 0.05, Math.PI)), 'side by side too');
});
test('the outline never leaves the box of the vehicle and is as long and as wide as it', () => { for (const k of ['car', 'jeep', 'hatch', 'pickup', 'bus', 'moto']) { const v = V.VEH[k], p = V.shape({ type: k, x: 0, y: 0, h: 0 }), X = p.map(q => q[0]), Y = p.map(q => q[1]); assert.ok(Math.abs(Math.max(...X) - Math.min(...X) - v.L) < 0.01 && Math.abs(Math.max(...Y) - Math.min(...Y) - v.W) < 0.01, k); } });
test('something that came to stand in the vehicle does not hold it fast; a wall still stops it', () => {
  const l = [[2, -0.3], [2, 0.3]]; let r = drive(run([l], {}), 3, 1); assert.ok(r.s.x > 2.5, 'it drives on: ' + r.s.x); assert.deepEqual(r.notes, []);
  r = drive(run([[[9, -5], [9, 5]]], {}), 9, 1); assert.ok(r.s.x + CAR.wb + CAR.fo <= 9.02, 'the wall holds'); assert.deepEqual(r.notes, ['note.wall']); drive(r, 2, -1); assert.ok(r.s.x + CAR.wb + CAR.fo < 7.5, 'and lets it go back');
});
test('the note says what was touched, in three languages', () => {
  for (const [k, n] of [['post', 'note.post'], ['car', 'note.park'], ['man', 'note.ped_close'], [undefined, 'note.wall']]) { const l = [[8.8, -0.2], [9.2, 0.2]]; l.k = k; assert.deepEqual(drive(run([l], {}), 6, 1).notes, [n]); assert.equal(T.train[n].length, 3); assert.equal(T.short[n].length, 3); }
});
