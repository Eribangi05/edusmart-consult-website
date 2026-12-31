/* landmarks: the places one can discover, and which of them count as seen from a point */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), L = require(A + '/landmarks.js');
const ids = (x, y) => L.near(x, y).map(p => p.id);
test('every place has a name and one sentence in three languages, a point and a reach', () => {
  assert.equal(new Set(L.PLACES.map(p => p.id)).size, L.PLACES.length);
  L.PLACES.forEach(p => { [p.name, p.text, p.acc].forEach(t => { assert.equal(t.length, 3); t.forEach(q => assert.ok(q && q.trim() === q, p.id)); }); p.text.forEach(t => assert.ok(/\.$/.test(t) && t.length < 110, t)); assert.match(p.acc[1], /approximation/); assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && p.r > 0, p.id); });
  ['kcc', 'radisson', 'garden', 'kbc', 'heights', 'parliament', 'stadium', 'arena', 'simba', 'kisimenti'].forEach(k => assert.ok(L.PLACES.some(p => p.id === k), k));
});
test('near gives what is in reach, the nearest first, and nothing far from everything', () => {
  L.PLACES.forEach(p => assert.equal(ids(p.x, p.z)[0], p.id)); assert.deepEqual(ids(300, 800), []);
  const l = L.near(-820, -60); assert.ok(l.length >= 2); const k = l.map(p => Math.hypot(p.x + 820, p.z + 60) / p.r); assert.deepEqual(k, [...k].sort((a, b) => a - b)); assert.ok(k.every(q => q <= 1));
});
test('every place can be seen from the area that can be driven', () => { const J = JSON.parse(fs.readFileSync(A + '/assets/world/kigali.json', 'utf8')); L.PLACES.forEach(p => assert.ok(J.nodes.some(n => Math.hypot(n[0] - p.x, n[1] - p.z) <= p.r + 40), p.id)); });
test('the lamps and plants that stand beside the landmarks are not on a road, and no invented pole stands in the view', () => {
  const W = require(A + '/world.js'), b = fs.readFileSync(A + '/assets/world/kigali.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let n = 0;
  L.LIST.forEach(q => (q.trees || []).forEach(t => { const r = M.nearest(t[1], t[2]); n++; if (r) assert.ok(r.off - r.e.w / 2 > 0.8, q.id + ' ' + t); if (t[0] > 2) assert.ok(L.things(M.at(t[1], t[2]), [], M.at).some(z => z.x === t[1] && z.y === t[2])); })); assert.ok(n > 30);
  assert.ok(M.bare(-690, -95) && !M.bare(300, 0));
});
test('every model has its file, and all of them together stay small', () => {
  let sum = 0; L.LIST.map(q => q.id).concat('city').forEach(id => { const b = fs.readFileSync(A + '/assets/world/lm-' + id + '.glb'), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); sum += b.length; assert.ok(J.nodes.some(n => n.name === 'lm_both')); });
  fs.readdirSync(A + '/assets/world').filter(f => /^lm-atlas.*webp$/.test(f)).forEach(f => { sum += fs.statSync(A + '/assets/world/' + f).size; }); assert.ok(sum < 5e6, 'bytes ' + sum);      /* each about 600 KB at most, and their picture sheets */
});
