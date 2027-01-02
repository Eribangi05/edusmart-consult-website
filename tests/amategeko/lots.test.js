/* lots.js: car parks and petrol stations from the open map; air.js: morning and clouds */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), L = require(A + '/lots.js'), LM = require(A + '/landmarks.js'), Y = require(A + '/yards.js'), T = require('./_map.js');
const W = T.map('all'), PARKS = L.LIST.filter(q => !q.fuel);
test('car parks and petrol stations lie on the ground of the map; the table stays small', () => {
  assert.ok(PARKS.length > 100 && L.FUEL.length >= 5); L.LIST.forEach(q => assert.ok(W.at((q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2) >= 0)); assert.ok(fs.statSync(A + '/lots.js').size < 40000);
  L.FUEL.forEach(f => { const e = W.nearest(f[0], f[1]); assert.ok(e.off > e.e.w / 2 + 4, 'canopy beside the road'); assert.ok(Math.abs(f[3]) < 26); });
});
test('bays and parked cars stay on the car park, off the road and apart from each other', () => {
  let n = 0, cars = 0; PARKS.forEach(q => { const b = L.bays(Y.TOOLS, W, q); n += b.length; new Set(b.map(e => W.at(e.x, e.y))).forEach(t => { const l = Y.plan(W, t).l.filter(c => c.lot); assert.ok(l.length < 30, 'cars in a tile ' + l.length); cars += l.length; l.forEach((c, i) => { assert.ok(L.inside(c.x, c.y)); const e = W.nearest(c.x, c.y); assert.ok(!e || e.off > e.e.w / 2 + 0.8); l.slice(0, i).forEach(d => assert.ok(Math.hypot(c.x - d.x, c.y - d.y) > 2.4)); }); }); });
  assert.ok(n > 2000 && cars > 300, n + ' ' + cars);
});
test('no tree, pole, grass or boundary wall on a car park', () => {
  PARKS.slice(0, 40).forEach(q => { const n = W.at((q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2), t = W.tile(n); t.th.forEach(h => { if ([3, 4, 7].includes(h.k) || h.k >= 10) assert.ok(!L.inside(h.x, h.y), 'plant ' + h.k); }); t.l.forEach(l => { if (l.k === 3 || l.k === 7) l.p.forEach(p => assert.ok(!L.inside(p[0], p[1]))); }); Y.plan(W, n).l.forEach(h => { if (h.k === 'pole') assert.ok(!L.inside(h.x, h.y)); }); });
  const q = PARKS.find(p => L.bays(Y.TOOLS, W, p).length), b = q.bays[0]; assert.ok(LM.laid(b.x, b.y) && LM.cut(b.x, b.y) && LM.bare(b.x, b.y));
});
test('morning has sun and shadows, clouds have none, and both roads are dry', () => {
  global.window = global; global.Scene3D = { weather: () => ({ wp: [], wd: [], haze: [0, 0, 0, 1], sun: [0, 0, 0], amb: [0, 0, 0] }) }; require(A + '/air.js'); const s = { x: 0, y: 0, h: 0, on: true }, v = { wb: 2.6, fo: 0.8 }, H = () => 0, g = k => Air.light(k, s, v, null, false, H), m = g('morning'), c = g('cloud');
  assert.ok(m.sun[0] > 0.3 && m.sun[0] > m.sun[2]); assert.ok(c.sun[0] < 0.3 && c.amb[1] > 0.8); assert.ok(!m.haze[3] && !c.haze[3] && !m.dark && !c.dark); Air.KIND.forEach(k => assert.equal(k[1].length, 3)); assert.equal(Air.halos('cloud', null, s, v, []), null); assert.equal(g('day'), null);
});
test('every petrol station has two lanes beside its pumps, on the slab and clear of everything; each station has one a car can use', () => {
  const Y = require('../../amategeko/yards.js'); let bus = 0;
  L.FUEL.forEach((f, i) => { const l = L.lanes(i); assert.equal(l.length, 2); assert.ok(L.of(f[0], f[1]).fuel, i + ' is a petrol station, also where it stands on a car park'); assert.ok(l.some(q => q.car), 'station ' + i); l.forEach(q => { if (q.bus) { bus++; assert.ok(q.w >= 3.2); } if (!q.car) return; for (let t = 0; t <= 1; t += 0.1) { const x = q.a[0] + (q.b[0] - q.a[0]) * t, y = q.a[1] + (q.b[1] - q.a[1]) * t; assert.ok(L.of(x, y).fuel, i + ' on the slab'); assert.ok(!Y.solid(W, x, y, 1.2).some(s => s.slice(1).some((p, k) => Y.TOOLS.toLine(x, y, s[k], p) < 1.2)), i + ' clear'); } }); });
  assert.ok(bus >= 1);
});
