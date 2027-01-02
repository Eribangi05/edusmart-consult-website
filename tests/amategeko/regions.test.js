/* the parts of the map: lists, buildings, places on real roads, and a drive with traffic in each part */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { map, put, World: W, Regions: R } = require('./_map.js');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), RT = require(A + '/route.js'), LM = require(A + '/landmarks.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, hy = Math.hypot, M = map('all'), more = R.LIST.filter(q => q.id !== 'kigali');

test('all parts are in the lists at once; choosing one changes only which comes first', () => {
  assert.equal(R.now(), 'kigali'); assert.equal(R.LIST.length, 12); R.LIST.forEach(q => { q.spots.forEach(s => assert.ok(W.SPOTS.some(x => x.id === s.id))); q.places.forEach(p => assert.ok(RT.PLACES.some(x => x.id === p.id))); });
  const all = () => JSON.stringify([RT.PLACES, W.POSTS, LM.LIST.map(l => l.id)]), a = all(); more.forEach(q => { assert.ok(R.use(q.id)); assert.equal(R.now(), q.id); assert.equal(all(), a); assert.equal(R.at(q.at[0], q.at[1]).id, q.id); }); R.use('kigali');
});
test('the known buildings of the other parts stand on their map, keep off the roads and are small files', () => {
  let sum = 0, n = 0; const all = R.seen(); assert.equal(new Set(all.map(p => p.id)).size, all.length); assert.ok(all.length >= 14);
  all.forEach(p => { [p.name, p.text, p.acc].forEach(t => { assert.equal(t.length, 3); t.forEach(x => assert.ok(x && x.trim() === x)); }); assert.match(p.acc[1], /approximation/); assert.ok(M.nodes.some(k => hy(k.p[0] - p.x, k.p[1] - p.z) <= p.r + 40), p.id); });
  LM.LIST.filter(l => R.at(l.x, l.z) && R.at(l.x, l.z).id !== 'kigali').forEach(L => {
    n++; const b = fs.readFileSync(A + '/assets/world/lm-' + L.id + '.glb'), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), o = 28 + b.readUInt32LE(12); sum += b.length; assert.ok(b.length < 7.2e5, L.id + ' ' + b.length); (L.trees || []).forEach(t => { const r = M.nearest(t[1], t[2]); assert.ok(r.off > r.e.w / 2, L.id + ' lamp ' + t); }); assert.ok(J.nodes.some(k => k.name === 'lm_both'));
    L.own.forEach(w => { const l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) l.push(...M.tile(M.at(w[0] + i * 90, w[1] + j * 90)).b); assert.ok(l.some(h => LM.of(h) === L.id && Math.hypot(h.p.reduce((a, c) => a + c[0], 0) / h.p.length - w[0], h.p.reduce((a, c) => a + c[1], 0) / h.p.length - w[1]) < 3), L.id + ' ' + w); });
    const bad = []; J.nodes.filter(k => k.name !== 'lm_far').forEach(k => J.meshes[k.mesh].primitives.forEach(p => { const P = J.accessors[p.attributes.POSITION], v = J.bufferViews[P.bufferView], f = k.scale[0]; for (let i = 0; i < P.count; i++) { const a = o + (v.byteOffset || 0) + i * v.byteStride, x = L.x + b.readInt16LE(a) * f, y = L.y + b.readInt16LE(a + 2) * f, z = L.z + b.readInt16LE(a + 4) * f; if (y - M.H(x, z) > 4.2 || L.isle && hy(x - L.x, z - L.z) < L.isle) continue; const r = M.nearest(x, z); if (r && r.off < r.e.w / 2 - 0.3) bad.push([Math.round(x), Math.round(z)]); } })); assert.deepEqual(bad.slice(0, 5), [], L.id);
  });
  assert.equal(n, 8); assert.ok(sum < 3e6, 'bytes ' + sum);
});
test('every name has three languages, every number is its own, and each place to start has a picture', () => {
  const ids = []; R.LIST.forEach(q => { [q.t, ...(q.areas || []).map(a => a[1]), ...(q.places || []).map(p => p.t), ...(q.spots || []).map(s => s.t)].forEach(t => { if (!Array.isArray(t)) return; assert.equal(t.length, 3); t.forEach(x => assert.ok(x && x.length > 1)); }); ids.push(...(q.spots || []).map(s => s.id), ...(q.places || []).map(s => s.id)); });
  assert.equal(new Set(ids).size, ids.length); more.forEach(q => q.spots.forEach(s => { assert.ok(fs.existsSync(A + '/assets/world/kigali-' + s.id + '.webp'), s.id); assert.equal(R.of(s.id), q.id); }));
});
more.forEach(q => test(q.id + ': tiles, places and starting points', () => {
  let n = 0; M.blocks.filter(b => b.p.f === q.id).forEach(b => b.tl.forEach(z => { const t = M.tile(z.n); n += t.b.length; t.s.forEach(z => z.i.forEach(k => assert.ok(k < z.nv))); })); assert.ok(n > 3000, 'houses ' + n);
  q.spots.forEach(s => { const p = W.spot(s.id), e = M.nearest(p.x, p.y); assert.ok(e && e.off < e.e.w / 2, s.id + ' stands on a road'); assert.ok(!M.around(p.x, p.y, 3).solid.some(l => l.some(a => hy(a[0] - p.x, a[1] - p.y) < 1)), s.id + ' is free'); assert.equal(R.near(p.x, p.y).id, q.id); });
  q.places.forEach(p => { const r = M.nearest(p.x, p.y) || { off: Math.min(...M.near(p.x, p.y, 260).flatMap(e => e.p.map(a => hy(a[0] - p.x, a[1] - p.y)))) }; assert.ok(r.off < 260, p.id + ' has a road near it'); });
}));
more.forEach(q => test(q.id + ': a drive with traffic and people from each starting point', () => {
  q.spots.forEach((s, k) => { const r = W.run('free-' + s.id, 'B', { ready: true, traffic: 2, rand: lcg(k * 7 + 3) }); let far = 0; for (let i = 0; i < 60 * 30; i++) { V.tick(r, 1 / 60); if (i % 30 === 0) { r.c.traf.list.forEach(a => { assert.ok(isFinite(a.x) && isFinite(a.y)); const e = M.nearest(a.x, a.y, a.h); if (!a.loose && !a.park && (!e || e.off > e.e.w / 2 + 2.2)) far++; }); } } assert.ok(r.c.traf.list.length > 0, s.id + ' has traffic'); assert.ok(far < 12, s.id + ' beside the road ' + far); });
}));
