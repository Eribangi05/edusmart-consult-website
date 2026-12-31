/* street: what stands beside the road (yards.js), the kinds of vehicles (fleet.js), the looks of the people (walkers.js, figures3d.js) and their files */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), Y = require(A + '/yards.js'), FL = require(A + '/fleet.js'), WK = require(A + '/walkers.js');
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json')));
const b = fs.readFileSync(A + '/assets/world/kigali.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali.json')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const size = d => fs.statSync(path.join(A, 'assets', d)).size, sum = l => l.reduce((n, f) => n + size(f), 0);
test('gates, poles, parked cars and stalls stand beside the road, never on it', () => {
  const kinds = {}, bad = []; let n = 0;
  for (let t = 0; t < M.count; t++) { const P = Y.plan(M, t); P.l.forEach(q => { n++; kinds[q.k] = (kinds[q.k] || 0) + 1; const e = M.nearest(q.x, q.y); if (e && e.off < e.e.w / 2) bad.push(q.k + ' ' + q.x.toFixed() + ',' + q.y.toFixed()); }); P.s.forEach(s => s.forEach(p => { const e = M.nearest(p[0], p[1]); if (e && e.off < e.e.w / 2 - 0.05) bad.push('wall ' + p[0].toFixed() + ',' + p[1].toFixed()); })); }
  assert.ok(n > 1000, 'things ' + n + ' ' + JSON.stringify(kinds)); assert.deepEqual(bad, []);
});
test('no gate reaches over a road, on the whole map', () => {
  const bad = []; let n = 0; for (let t = 0; t < M.count; t++) M.tile(t).l.forEach(q => { if (q.k !== 3 && q.k !== 7) return; const g = Y.gateOf(M, q); if (!g) return; n++; for (let z = 0; z <= 3.5; z += 0.25) if (Y.edge(M, g.b[0] + g.c * z, g.b[1] + g.s * z) < 0.3) { bad.push(g.x.toFixed() + ',' + g.y.toFixed()); break; } });
  assert.ok(n > 3000, n + ' gates'); assert.deepEqual(bad, []);
});
test('the same place always gets the same things', () => { const a = JSON.stringify(Y.plan(M, 40).l.map(q => [q.k, q.x, q.y])); M.yards = null; assert.equal(JSON.stringify(Y.plan(M, 40).l.map(q => [q.k, q.x, q.y])), a); });
test('boards have words, and no two the same', () => { assert.ok(Y.SHOPS.length >= 20); assert.equal(new Set(Y.SIGNS.map(s => s[0])).size, Y.SIGNS.length); Y.SIGNS.forEach(s => assert.ok(s[0].length <= 26 && /^#/.test(s[2]) && /^#/.test(s[3]), s[0])); });
test('every kind of vehicle has its file, and all of them stay below 1.9 MB', () => {
  const K = Object.keys(FL.TYPES); ['suv', 'hatch', 'wagon', 'pickup', 'carrier', 'lorry', 'moto', 'bike', 'coaster', 'bus'].forEach(k => assert.ok(K.includes(k), k));
  K.forEach(k => { const m = FL.TYPES[k].model; assert.ok(fs.existsSync(A + '/assets/models/' + m + '.glb'), m); }); assert.ok(sum(fs.readdirSync(A + '/assets/models').filter(f => /^traffic-/.test(f)).map(f => 'models/' + f)) < 1.9e6);
  const u = fs.readFileSync(A + '/assets/models/traffic-moto.glb'), J = JSON.parse(u.subarray(20, 20 + u.readUInt32LE(12))); [0, 1, 2].forEach(i => { const p = J.nodes.find(q => q.name === 'pas' + i); assert.ok(p && p.extras.axis, 'the passenger can be left out'); });
});
test('ten looks, all of them seen in a crowd, always the same for the same person', () => {
  const s = new Set(); for (let i = 1; i < 200; i++) ['man', 'woman', 'child'].forEach(w => { const l = WK.look(i, w); assert.equal(l, WK.look(i, w)); s.add(l); }); assert.equal(s.size, 10); assert.ok(sum(['world/walkers.bin', 'world/walkers.webp']) < 900 * 1024);
});
