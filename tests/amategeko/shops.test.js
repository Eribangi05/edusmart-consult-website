/* the side of the road: open shops, bus stops, moto stands (shops.js) */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), Y = require(A + '/yards.js'), S = require(A + '/shops.js');
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json'))); const cut = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json')), cut(fs.readFileSync(A + '/assets/world/kigali2.bin'))); W.set(M); S.use(cut(fs.readFileSync(A + '/assets/world/shops.bin')));
const all = []; for (let n = 0; n < M.count; n++) all.push(Y.plan(M, n));
const things = all.flatMap(P => P.l.filter(q => q.k === 'goods' || q.k === 'stop')), bays = all.flatMap(P => P.sh.flatMap(F => F.l.map(b => ({ F, b }))));

test('there is life at the roadside, and every model of it is in the file', () => {
  const c = {}; things.forEach(q => { c[q.m || q.k] = (c[q.m || q.k] || 0) + 1; }); assert.ok(bays.length > 500, 'open shops ' + bays.length); assert.ok(c.bike > 100 && c.tele > 80 && c.motop >= 10, JSON.stringify(c));
  const has = new Set(S.names()); things.forEach(q => q.m && assert.ok(has.has(q.m), q.m)); bays.forEach(({ b }) => b.g.forEach(g => assert.ok(has.has(g[0]), g[0])));
});
test('nothing stands on a road, and the footpath stays free', () => {
  things.forEach(q => { const o = Y.on(M, q.x, q.y); assert.ok(o !== 1 && o !== 2, q.m + ' ' + q.x + ' ' + q.y + ' ' + o); assert.ok(Y.edge(M, q.x, q.y) > 1.5, q.m + ' too near to a road'); });
  bays.forEach(({ F, b }) => b.g.forEach(g => { const d = S.SIZE[g[0]][1], x = F.s.L[0] + F.s.ux * g[1] + F.s.nx * d, y = F.s.L[1] + F.s.uz * g[1] + F.s.nz * d; assert.ok(Y.on(M, x, y) !== 1 && Y.edge(M, x, y) > 1.5, g[0]); }));
});
test('the shelters stand at bus stops of the map, not farther than 32 m, and only where the map does not say that there is none', () => {
  const l = things.filter(q => q.k === 'stop'); assert.ok(l.length >= 18, l.length + ' shelters'); l.forEach(q => { const s = S.STOPS[q.z]; assert.notEqual(s[2], 0); assert.ok(Math.hypot(s[0] - q.x, s[1] - q.y) < 32); });
});
test('a vehicle cannot drive through a shelter or a parked motorcycle', () => {
  ['stop', 'bike'].forEach(k => { const q = things.find(z => (z.m || z.k) === k); assert.ok(Y.solid(M, q.x, q.y, 3).length > 0, k); });
});
test('the board of a shop and what it sells belong together, and all of it stays small', () => {
  bays.forEach(({ b }) => assert.ok(S.KIND[Y.SIGNS[b.i][4]], Y.SIGNS[b.i][0])); let n = 0; ['shops.bin', 'shops.webp', 'shops-mask.webp'].forEach(f => { n += fs.statSync(A + '/assets/world/' + f).size; }); assert.ok(n < 450000, n + ' bytes');
});
