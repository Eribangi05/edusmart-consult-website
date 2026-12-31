/* rain on the glass: air.js keeps how old the water is, cabin.js moves the wipers */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../amategeko');
global.window = global; const V = require(A + '/vehicle.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json'))); if (!global.Vehicle) global.Vehicle = V;
const pick = (n) => { const m = require(A + '/' + n.toLowerCase() + '.js'); return m && Object.keys(m).length ? m : global[n]; }, Cabin = pick('Cabin'), Air = pick('Air');
const run = (a, c, s, sec) => { let w; for (let i = 0; i < sec * 60; i++) { Cabin.step(c, s, 1 / 60); w = Air.glass(a, 'rain', c, s, 1 / 60); } return w; };
test('water gathers, the wipers clear it, and it comes back when they stand still', () => {
  const a = {}, c = Cabin.make(), s = { on: true, v: 0 }; assert.ok(run(a, c, s, 8) > 0.9); c.wiper = 1; assert.ok(run(a, c, s, 4) < 0.3); assert.ok(a.P > 2.5 && a.P < 3.5, 'sweeps ' + a.P); c.wiper = 0; assert.ok(run(a, c, s, 12) > 0.9); assert.equal(Math.round(a.P * 100) % 100, 0, 'the last sweep is finished: ' + a.P); c.wiper = 2; run(a, c, s, 0.2); assert.ok(a.P < 0.5 && a.old > 5, 'glass not yet swept is still old water');
});
test('drops run down when slow and up at speed; no water when it does not rain', () => {
  const a = {}, c = Cabin.make(); run(a, c, { on: true, v: 0 }, 2); const x = a.run; assert.ok(x > 0 && !a.up); run(a, c, { on: true, v: 20 }, 2); assert.ok(a.run < x && a.up); assert.equal(Air.glass(a, 'day', c, { on: true, v: 0 }, 1), 0);
});
test('every vehicle with a windscreen has wipers, the motorcycle has none', () => { for (const k of ['car', 'truck', 'coaster', 'bus']) if (V.VEH[k]) assert.ok(Cabin.has(V.VEH[k], 'wiper'), k); assert.ok(!Cabin.has(V.VEH.moto, 'wiper')); });
