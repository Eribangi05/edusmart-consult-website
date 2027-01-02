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
test('every place can be seen from the area that can be driven', () => { const J = JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')); L.PLACES.forEach(p => assert.ok(J.nodes.some(n => Math.hypot(n[0] - p.x, n[1] - p.z) <= p.r + 40), p.id)); });
test('the lamps and plants that stand beside the landmarks are not on a road, and no invented pole stands in the view', () => {
  const W = require(A + '/world.js'), b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let n = 0;
  L.LIST.forEach(q => (q.trees || []).forEach(t => { const r = M.nearest(t[1], t[2]); n++; if (r) assert.ok(r.off - r.e.w / 2 > 0.8, q.id + ' ' + t); if (t[0] > 2) assert.ok(L.things(M.at(t[1], t[2]), [], M.at).some(z => z.x === t[1] && z.y === t[2])); })); assert.ok(n > 30);
  assert.ok(M.bare(-690, -95) && !M.bare(300, 0));
});
test('every model has its file, and all of them together stay small', () => {
  let sum = 0; L.LIST.map(q => q.id).concat('city').forEach(id => { const b = fs.readFileSync(A + '/assets/world/lm-' + id + '.glb'), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); sum += b.length; assert.ok(J.nodes.some(n => n.name === 'lm_both')); });
  fs.readdirSync(A + '/assets/world').filter(f => /^lm-atlas.*webp$/.test(f)).forEach(f => { sum += fs.statSync(A + '/assets/world/' + f).size; }); assert.ok(sum < 5e6, 'bytes ' + sum);      /* each about 600 KB at most, and their picture sheets */
});
/* the triangles of a model (near form) in metres on the map, those lower than 4.2 m over the ground: [x, y, z] * 3 */
function low(M, L_) {
  const b = fs.readFileSync(A + '/assets/world/lm-' + L_.id + '.glb'), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), o = 28 + n, out = [];
  J.nodes.filter(q => q.name !== 'lm_far').forEach(q => J.meshes[q.mesh].primitives.forEach(p => {
    const P = J.accessors[p.attributes.POSITION], v = J.bufferViews[P.bufferView], I = J.accessors[p.indices], w = J.bufferViews[I.bufferView], k = q.scale[0];
    const pt = i => { const a = o + (v.byteOffset || 0) + b.readUInt16LE(o + (w.byteOffset || 0) + i * 2) * v.byteStride; return [L_.x + b.readInt16LE(a) * k, L_.y + b.readInt16LE(a + 2) * k, L_.z + b.readInt16LE(a + 4) * k]; };
    for (let i = 0; i < I.count; i += 3) { const t = [pt(i), pt(i + 1), pt(i + 2)]; if (t.some(c => c[1] - M.H(c[0], c[2]) < 4.2)) out.push(t); }
  })); return out;
}
test('stadium, arena, Parliament and the houses round three junctions: nothing of the model lies or stands on a road', () => {
  const W = require(A + '/world.js'), M = W.make ? W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), (b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length))(fs.readFileSync(A + '/assets/world/kigali2.bin'))) : null;
  ['stadium', 'arena', 'parliament', 'gishushu', 'remera', 'giporoso', 'kbc', 'heights', 'garden'].forEach(id => {
    const Q = L.LIST.find(q => q.id === id), pts = []; M.edges.forEach(e => { for (let s = 0; s <= e.L; s += 2.5) [-1, 0, 1].forEach(k => { const p = M.on(e, s, k * (e.w / 2 - 0.4)); if (Math.hypot(p.x - Q.x, p.y - Q.z) < Q.r + 60) pts.push([p.x, p.y]); }); });
    const G = {}; pts.forEach(p => { (G[Math.floor(p[0] / 8) + ',' + Math.floor(p[1] / 8)] = G[Math.floor(p[0] / 8) + ',' + Math.floor(p[1] / 8)] || []).push(p); }); const hit = [];
    low(M, Q).forEach(t => { const x = t.map(c => c[0]), z = t.map(c => c[2]); for (let i = Math.floor(Math.min(...x) / 8); i <= Math.floor(Math.max(...x) / 8); i++) for (let j = Math.floor(Math.min(...z) / 8); j <= Math.floor(Math.max(...z) / 8); j++) (G[i + ',' + j] || []).forEach(p => {
      const s = [0, 1, 2].map(k => (x[(k + 1) % 3] - x[k]) * (p[1] - z[k]) - (z[(k + 1) % 3] - z[k]) * (p[0] - x[k])); if (s.every(v => v > 1e-6) || s.every(v => v < -1e-6)) hit.push(p.map(v => Math.round(v))); }); });
    assert.ok(pts.length > 300, id + ' ' + pts.length); assert.deepEqual(hit.slice(0, 9), [], id + ' ' + hit.length);
  });
});
test('small houses that give way are found, and only those of the list', () => {
  L.LIST.forEach(q => (q.gone || []).forEach(g => assert.ok(L.gone({ p: [[g[0] - 1, g[1] - 1], [g[0] + 1, g[1] - 1], [g[0] + 1, g[1] + 1], [g[0] - 1, g[1] + 1]] }))));
  const s = L.LIST.find(q => q.id === 'stadium'); assert.equal(L.gone({ p: [[s.own[0][0], s.own[0][1]]] }), false); assert.equal(L.gone({ p: [[0, 0]] }), false);
});
