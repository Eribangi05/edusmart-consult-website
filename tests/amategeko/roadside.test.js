/* roadside.js: yellow lines, lane arrows, guard rails; the open channel of yards.js */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), W = require(A + '/world.js'), Y = require(A + '/yards.js'), R = require(A + '/roadside.js'), S = require(A + '/shops.js');
const M = require('./_map.js').town('kigali');
const own = e => { const p = M.on(e, e.L / 2); return M.own.includes(M.at(p.x, p.y)); }, P = { rails: R.rails(M, 0, 0, 3000).filter(r => own(r.e)), arrows: M.edges.filter(own).flatMap(e => R.arrows(M, e).map(a => Object.assign({ e }, a))) }, hyp = Math.hypot; P.len = P.rails.reduce((a, r) => a + r.b - r.a, 0);
test('guard rails stand between the road and the footpath, never in a road, before a zebra or at a bus stop', () => {
  assert(P.rails.length > 25 && P.len > 700, P.rails.length + ' ' + P.len);
  P.rails.forEach(r => { r.p.forEach(p => { assert.notEqual(Y.on(M, p[0], p[1]), 1, 'rail of road ' + r.e.n); assert(Y.edge(M, p[0], p[1]) > 0.25); });
    M.J.zebra.filter(z => z[0] === r.e.n).forEach(z => assert(z[1] < r.a - 3 || z[1] > r.b + 3, 'zebra on ' + r.e.n));
    S.halts(M).filter(h => h.e === r.e && (r.e.ow || h.k === r.sd)).forEach(h => assert(h.s < r.a - 12 || h.s > r.b + 12, 'stop on ' + r.e.n)); });
});
test('a vehicle cannot drive through a guard rail', () => {
  const r = P.rails[0], p = r.p[1], l = M.around(p[0], p[1], 8).solid.filter(q => q.k === 'rail'); assert(l.length >= 2);
});
test('an arrow shows exactly the ways that are open, in the right lane of its road', () => {
  assert(P.arrows.length > 60); P.arrows.forEach(a => {
    const q = M.nearest(a.x, a.y, a.h), k = Math.cos(q.h - a.h) > 0 ? 1 : -1; assert(!a.e.ow || k === 1, 'against a one-way road'); if (!a.e.ow) assert(k * M.on(a.e, 0, 0) !== null);
    const w = R.ways(M, a.e, k); assert(!w.ring); for (const c of a.to) assert(w[c], a.e.n + ' ' + a.to); if (!a.e.ow) assert.equal(a.to, ['l', 's', 'r'].filter(c => w[c]).join('')); });
  const near = P.arrows.filter(a => M.J.zebra.some(z => { const p = M.on(M.edges[z[0]], z[1]); return hyp(p.x - a.x, p.y - a.y) < 3.5; })); assert.equal(near.length, 0);
});
test('yellow: KN 5 Road and the larger roads for both directions, never a side street', () => {
  M.edges.forEach(e => { if (R.yellow(e)) assert(e.paved && (e.name === 'KN 5 Road' || !e.ow && e.c <= 2)); }); assert(M.edges.filter(R.yellow).length > 120);
});
test('the channel for the rain lies behind the footpath, not in a road or a house', () => {
  const k = { props: { p() {}, six() {} } }; let n = 0, big = 0; for (const i of M.own.filter(k => k % 5 === 0)) { const t = M.tile(i), q = Y.plan(M, i); Y.drains(k, t, M, q); q.dr.forEach(d => { const a = d[0][1].map((v, j) => (v + d[0][2][j]) / 2); n++; assert.notEqual(Y.on(M, a[0], a[2]), 1); assert(Y.edge(M, a[0], a[2]) > 0.3); const e = M.nearest(a[0], a[2]); if (e.e.c < 4) big++; }); } assert(n > 500 && big > 30, n + ' ' + big);
});
test('the surface of the roads follows the ground: nothing lies over its own lines', () => {
  const src = fs.readFileSync(A + '/world3d.js', 'utf8'), fit = new Function(src.slice(src.indexOf('  function cut('), src.indexOf('  /* a line along them')) + ';return fit')(); let bad = 0, all = 0, was = 0;
  const area = p => Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])) / 2;
  for (const i of [64, 88, 113, 114, 139]) M.tile(i).s.filter(q => q.k === 0).forEach(q => { const t = M.tile(i), F = fit(q, t, 4, M); for (let j = 0; j < q.i.length; j += 3) was += area([0, 1, 2].map(k => [q.v[q.i[j + k] * 2] / 100, q.v[q.i[j + k] * 2 + 1] / 100]));
    for (let j = 0; j < F.i.length; j += 3) { const p = [0, 1, 2].map(k => F.P[F.i[j + k]]), a = area(p), h = p.reduce((o, z) => o + M.H(z[0], z[1]) / 3, 0), d = h - M.H((p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3); all += a; if (Math.abs(d) > 0.016) bad += a; } });
  assert(Math.abs(all - was) < was * 0.001, 'the area stays ' + all + ' ' + was); assert(bad < all * 0.04, 'off ' + bad / all);
});
