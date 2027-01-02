/* What each dashboard has, and what its warnings, sensors and air say, without a browser. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8'))); global.window = { Vehicle: V }; const C = require(A + '/cabin.js'); window.Cabin = C; const B = require(A + '/dashboards.js'); window.Dashboards = B;
const cars = ['car', 'auto', 'jeep', 'jeepA', 'hatch', 'hatchA', 'pickup', 'pickupA', 'coaster', 'truck', 'bus', 'busA', 'coachA'];
test('every vehicle with a cabin has a dashboard, a motorcycle has none; only who has the equipment shows it', () => {
  for (const k of cars) { const P = B.of(V.VEH[k]); assert.ok(P, k); assert.equal(P.pages.includes('terrain'), !!V.VEH[k].low4, k + ' terrain'); assert.equal(P.pages.includes('doors'), !!V.VEH[k].dnr, k + ' doors'); assert.equal(!!P.air, V.VEH[k].wb > 4, k + ' air'); assert.ok(P.clim.includes('fan')); }
  assert.equal(B.of(V.VEH.moto), null);
});
test('the warnings come from the state of the vehicle', () => {
  const ids = (s, x) => B.warnings({ s, v: V.VEH.auto, C: C.make(), E: { fuel: 0.6, temp: 80 }, ...x }).map((q) => q.t[1]).join('|'), r = V.run('gears', 'BA', { ready: true }).s; r.on = true; r.hand = 0; r.belt = true; const calm = ids(r); r.belt = false; assert.match(ids(r), /belt/i); r.belt = true; r.hand = 1; assert.match(ids(r), /brake/i); r.hand = 0; assert.equal(ids(r), calm); assert.ok(ids(r, { E: { fuel: 0.04, temp: 80 } }).length > calm.length); assert.ok(ids(r, { dark: true }).length > calm.length); assert.ok(ids(r, { E: { fuel: 0.6, temp: 118 } }).length > calm.length);
});
test('parking sensors: the nearer, the faster the beeps; the red zone sounds without a pause; large vehicles warn earlier', () => {
  const v = V.VEH.auto, w = V.VEH.truck; assert.equal(B.beeps(null, v), null); let last = 9; for (const d of [2.5, 1.6, 1, 0.5, 0.2]) { const g = B.beeps(d, v); assert.ok(g < last, String(d)); last = g; } assert.equal(last, 0); assert.ok(B.beeps(1, w) < B.beeps(1, v));
});
test('air brakes: each press costs air, a running engine brings it back; the battery falls with what is switched on', () => {
  const s = V.run('gears', 'C', { ready: true }).s, e = {}; s.on = false; const a = B.air(e, s, 1); s.brake = 1; const b = B.air(e, s, 1); assert.ok(b < a); assert.equal(B.air(e, s, 1), b, 'holding costs nothing'); s.on = true; for (let i = 0; i < 20; i++) B.air(e, s, 1); assert.ok(e.air > b); const c = C.make(); assert.ok(B.volts(s, c, true) < B.volts(s, c, false)); s.on = false; assert.ok(B.volts(s, c, false) < 26);
  for (const k of ['B', 'D']) assert.equal(B.air({}, V.run('gears', k, { ready: true }).s, 1), null, 'no air in the cars and the minibus');
});
test('the exercises have three languages in every line and check the vehicle; the phrase the learner hears in R is there', () => {
  global.Radio = { state: () => ({}) }; window.DashView = { part: () => '' }; const src = fs.readFileSync(A + '/dashlearn.js', 'utf8'); new Function('window', 'DashView', src)(window, window.DashView); const l = window.DashLearn.EX; assert.ok(l.length >= 9); for (const e of l) { assert.ok(e.t.length === 3 && e.t.every(Boolean), e.id); for (const q of e.s) { assert.ok(q.q.length === 3 && q.q.every((x) => x.trim()), e.id); assert.equal(typeof q.ok, 'function'); } }
  assert.equal(l[0].s[1].q[0], 'Hitamo gear ya reverse kugira ngo urebe inyuma ukoresheje camera.'); assert.equal(l[0].s[1].q[1], 'Select reverse gear and check the reversing camera before moving backwards.');
});
