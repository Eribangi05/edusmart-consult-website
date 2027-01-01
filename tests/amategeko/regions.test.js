/* the further parts of the map: lists, places on real roads, the way from one part into the next, and a drive in each part */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), R = require(A + '/regions.js'), RT = require(A + '/route.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, hy = Math.hypot, MAPS = {};
function map(id) { const f = R.get(id).file; if (!MAPS[id]) { const b = fs.readFileSync(A + '/assets/world/' + f + '.bin'); MAPS[id] = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/' + f + '.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } return MAPS[id]; }
function go(id) { R.use(id); const M = map(id); W.set(M); return M; }
const more = R.LIST.filter(q => q.id !== 'kigali');

test('changing the part changes every list, and coming back brings the first lists back', () => {
  const OR = require(A + '/order.js'), LM = require(A + '/landmarks.js'), all = () => JSON.stringify([RT.PLACES, W.SPOTS.map(s => Object.assign({}, s, { p: 0 })), W.POSTS, OR.PLACES, LM.LIST, LM.PLACES]), a = all(); assert.equal(R.now(), 'kigali'); assert.ok(more.length >= 5);
  more.forEach(q => { assert.ok(R.use(q.id)); assert.equal(R.now(), q.id); assert.deepEqual(W.SPOTS.map(s => s.id), q.spots.map(s => s.id)); assert.equal(RT.PLACES.length, q.places.length); assert.ok(!LM.LIST.length, 'no landmark of the first part stands here'); }); R.use('kigali'); assert.equal(all(), a);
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
