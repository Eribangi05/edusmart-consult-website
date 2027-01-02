/* the further parts of the map: lists, places on real roads, the way from one part into the next, and a drive in each part */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), R = require(A + '/regions.js'), RT = require(A + '/route.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, hy = Math.hypot, MAPS = {};
function map(id) { const f = R.get(id).file; if (!MAPS[id]) { const b = fs.readFileSync(A + '/assets/world/' + f + '.bin'); MAPS[id] = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/' + f + '.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } return MAPS[id]; }
function go(id) { R.use(id); const M = map(id); W.set(M); return M; }
const more = R.LIST.filter(q => q.id !== 'kigali');

test('changing the part changes every list, and coming back brings the first lists back', () => {
  const OR = require(A + '/order.js'), LM = require(A + '/landmarks.js'), all = () => JSON.stringify([RT.PLACES, W.SPOTS.map(s => Object.assign({}, s, { p: 0 })), W.POSTS, OR.PLACES, LM.LIST, LM.PLACES]), a = all(); assert.equal(R.now(), 'kigali'); assert.ok(more.length >= 5);
  more.forEach(q => { assert.ok(R.use(q.id)); assert.equal(R.now(), q.id); assert.deepEqual(W.SPOTS.map(s => s.id), q.spots.map(s => s.id)); assert.equal(RT.PLACES.length, q.places.length); assert.ok(!LM.LIST.some(k => k.id === 'kcc' || k.id === 'stadium'), 'no landmark of the first part stands here'); }); R.use('kigali'); assert.equal(all(), a);
});
test('the known buildings of the other parts stand on their map, keep off the roads and are small files', () => {
  const LM = require(A + '/landmarks.js'); let sum = 0, n = 0; const all = R.seen(); assert.equal(new Set(all.map(p => p.id)).size, all.length); assert.equal(all.length, 14);
  all.forEach(p => { [p.name, p.text, p.acc].forEach(t => { assert.equal(t.length, 3); t.forEach(x => assert.ok(x && x.trim() === x)); }); assert.match(p.acc[1], /approximation/); });
  more.forEach(q => { const M = go(q.id); LM.LIST.forEach(L => {
    n++; const b = fs.readFileSync(A + '/assets/world/lm-' + L.id + '.glb'), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), o = 28 + b.readUInt32LE(12); sum += b.length; assert.ok(b.length < 7.2e5, L.id + ' ' + b.length); (L.trees || []).forEach(t => { const r = M.nearest(t[1], t[2]); assert.ok(r.off > r.e.w / 2, L.id + ' lamp ' + t); }); assert.ok(J.nodes.some(k => k.name === 'lm_both'));
    L.own.forEach(w => { const l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) l.push(...M.tile(M.at(w[0] + i * 90, w[1] + j * 90)).b); assert.ok(l.some(h => LM.of(h) === L.id && Math.hypot(h.p.reduce((a, c) => a + c[0], 0) / h.p.length - w[0], h.p.reduce((a, c) => a + c[1], 0) / h.p.length - w[1]) < 3), L.id + ' ' + w); });
    const bad = []; J.nodes.filter(k => k.name !== 'lm_far').forEach(k => J.meshes[k.mesh].primitives.forEach(p => { const P = J.accessors[p.attributes.POSITION], v = J.bufferViews[P.bufferView], f = k.scale[0]; for (let i = 0; i < P.count; i++) { const a = o + (v.byteOffset || 0) + i * v.byteStride, x = L.x + b.readInt16LE(a) * f, y = L.y + b.readInt16LE(a + 2) * f, z = L.z + b.readInt16LE(a + 4) * f; if (y - M.H(x, z) > 4.2 || L.isle && Math.hypot(x - L.x, z - L.z) < L.isle) continue; const r = M.nearest(x, z); if (r && r.off < r.e.w / 2 - 0.3) bad.push([Math.round(x), Math.round(z)]); } })); assert.deepEqual(bad.slice(0, 5), [], L.id);
    LM.PLACES.forEach(p => assert.ok(M.J.nodes.some(k => Math.hypot(k[0] - p.x, k[1] - p.z) <= p.r + 40), p.id)); }); });
  R.use('kigali'); assert.equal(n, 7); assert.ok(sum < 2.6e6, 'bytes ' + sum);
});
test('every name has three languages, every number is its own, and each place to start has a picture', () => {
  const ids = []; R.LIST.forEach(q => { [q.t, ...(q.areas || []).map(a => a[1]), ...(q.places || []).map(p => p.t), ...(q.spots || []).map(s => s.t)].forEach(t => { if (!Array.isArray(t)) return; assert.equal(t.length, 3); t.forEach(x => assert.ok(x && x.length > 1)); }); ids.push(...(q.spots || []).map(s => s.id), ...(q.places || []).map(s => s.id)); });
  assert.equal(new Set(ids).size, ids.length); more.forEach(q => q.spots.forEach(s => { assert.ok(fs.existsSync(A + '/assets/world/kigali-' + s.id + '.webp'), s.id); assert.equal(R.of(s.id), q.id); }));
});
more.forEach(q => test(q.id + ': tiles, places and starting points', () => {
  const M = go(q.id); let n = 0; for (let i = 0; i < M.count; i++) { const t = M.tile(i); n += t.b.length; t.s.forEach(z => z.i.forEach(k => assert.ok(k < z.nv))); } assert.ok(n > 3000, 'houses ' + n);
  const core = M.edges.filter(e => !e.out), bk = {}, fw = {}; core.forEach(e => { (fw[e.a] = fw[e.a] || []).push(e.b); (bk[e.b] = bk[e.b] || []).push(e.a); if (!e.ow) { (fw[e.b] = fw[e.b] || []).push(e.a); (bk[e.a] = bk[e.a] || []).push(e.b); } });
  [fw, bk].forEach(g => { const s = new Set([core[0].a]), l = [...s]; while (l.length) (g[l.pop()] || []).forEach(k => { if (!s.has(k)) { s.add(k); l.push(k); } }); assert.equal(s.size, new Set(core.flatMap(e => [e.a, e.b])).size, 'every road can be reached and left'); });
  q.spots.forEach(s => { const p = W.spot(s.id), e = M.nearest(p.x, p.y); assert.ok(e && e.off < e.e.w / 2, s.id + ' stands on a road'); assert.ok(!M.around(p.x, p.y, 3).solid.some(l => l.some(a => hy(a[0] - p.x, a[1] - p.y) < 1)), s.id + ' is free'); });
  q.places.forEach(p => { assert.ok(Math.abs(p.x) < q.half[0] && Math.abs(p.y) < q.half[1], p.id); let d = 1e9; core.forEach(e => e.p.forEach(a => { d = Math.min(d, hy(a[0] - p.x, a[1] - p.y)); })); assert.ok(d < 260, p.id + ' has a road near it, ' + d.toFixed(0)); });
  const c = W.cams ? W.cams() : []; c.forEach(z => assert.ok(M.at(z.x, z.y) >= 0));
}));
more.forEach(q => test(q.id + ': a drive of a minute with traffic and people from each starting point', () => {
  go(q.id); q.spots.forEach((s, k) => { const r = W.run('free-' + s.id, 'B', { ready: true, traffic: 2, rand: lcg(k * 7 + 3) }); let far = 0; for (let i = 0; i < 60 * 45; i++) { V.tick(r, 1 / 60); if (i % 30 === 0) { r.c.traf.list.forEach(a => { assert.ok(isFinite(a.b.mx + a.b.my + a.v)); far = Math.max(far, a.d); }); r.c.walk.list.forEach(p => assert.ok(isFinite(p.x + p.y))); } } assert.ok(r.c.traf.list.length > 3, s.id + ' has traffic'); assert.ok(far > 90, s.id + ': the others drive, ' + far.toFixed(0)); assert.ok(!r.done); });
}));
test('the ways from one part into the next: real in both maps, and the offer comes only there', () => {
  const Y = R.ways(); let n = 0; R.LIST.filter(q => !q.out).forEach(q => { const M = go(q.id), l = Y[q.id]; assert.ok(l && l.length >= 10, q.id); l.forEach(w => { n++; const s = { x: w[0] - Math.cos(w[2]) * 8, y: w[1] - Math.sin(w[2]) * 8, h: w[2] }, g = R.gate(M, s); assert.ok(g, q.id + ' ' + w); assert.equal(R.gate(M, Object.assign({}, s, { h: s.h + Math.PI })), null);
    const a = M.nearest(s.x, s.y), N = map(g.id), z = N.nearest(g.x, g.y, g.h, e => !e.out && e.paved); assert.ok(a.off < 9 && !a.e.out); assert.ok(z && z.off < z.e.w / 2, g.id + ' ' + w); assert.ok(Math.abs(Math.cos(z.h - g.h)) > 0.9); if (z.e.ow) assert.ok(Math.cos(z.h - g.h) > 0, 'not against the traffic'); }); });
  more.filter(q => !q.out).forEach(q => assert.ok(R.LIST.some(a => Y[a.id] && a.id !== q.id && Y[a.id].some(w => w[3] === q.id)), q.id + ' can be reached by road')); go('kigali'); const k = W.spot('kimi'); assert.equal(R.gate(map('kigali'), k), null); console.log(n, 'ways'); assert.ok(n > 90);
});
