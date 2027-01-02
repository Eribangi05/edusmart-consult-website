/* the roads between all places as one network: it can be driven from everywhere to everywhere, its lines and heights are sound, its bridges have two levels.
   The limits below say what we accept in this map. They are not road standards of Rwanda. */
const test = require('node:test'), assert = require('node:assert/strict'), { map, World: W, A } = require('./_map.js'), V = require(A + 'vehicle.js'), R = require(A + 'route.js'), Pilot = require('./_pilot.js'), fs = require('fs');
V.use(JSON.parse(fs.readFileSync(A + 'data/practical-exam.json', 'utf8'))); const M = map('all'), P = id => R.PLACES.find(p => p.id === id), hy = Math.hypot, E = M.edges.filter(e => !e.out), km = l => l.reduce((a, e) => a + e.L, 0) / 1000;
const LINKS = [['giporoso', 'kadafi'], ['kadafi', 'adepr'], ['giporoso', 'adepr'], ['adepr', 'musgare'], ['kaygare', 'rwagare'], ['rwagare', 'giporoso'], ['giporoso', 'muhgare'], ['giporoso', 'nytgare'], ['nytgare', 'muhgare'], ['heights', 'kacbus'], ['kacbus', 'kisimenti'], ['kisimenti', 'giporoso']].map(l => l.map(s => 'p-' + s));
const both = f => LINKS.forEach(l => { f(l[0], l[1]); f(l[1], l[0]); });

test('the links between the towns exist both ways, without a gap, without a road the wrong way, and on paved roads', () => both((a, b) => {
  assert.ok(P(a) && P(b), a + ' ' + b); const w = R.plan(M, P(a), P(b)); assert.ok(w, a + ' to ' + b); let earth = 0; w.legs.forEach((g, i) => { assert.ok(g.k > 0 || !g.e.ow, 'one way'); if (!g.e.paved) earth += Math.abs(g.s1 - g.s0); if (i) { const p = w.legs[i - 1]; assert.equal(p.k > 0 ? p.e.b : p.e.a, g.k > 0 ? g.e.a : g.e.b, 'gap'); } });
  assert.ok(earth < 600, a + ' to ' + b + ' over earth: ' + Math.round(earth) + ' m'); assert.ok(w.len < 2.1 * hy(P(a).x - P(b).x, P(a).y - P(b).y) + 3000, a + ' to ' + b + ' ' + w.len);
}));
test('nearly every road belongs to the one network, and every place to start and to go does', () => {
  const fw = {}, bk = {}; E.forEach(e => { (fw[e.a] = fw[e.a] || []).push(e.b); (bk[e.b] = bk[e.b] || []).push(e.a); if (!e.ow) { (fw[e.b] = fw[e.b] || []).push(e.a); (bk[e.a] = bk[e.a] || []).push(e.b); } });
  const s0 = R.plan(M, P('p-giporoso'), P('p-kadafi')).legs[3].e.a, [f, b] = [fw, bk].map(g => { const s = new Set([s0]), l = [s0]; while (l.length) (g[l.pop()] || []).forEach(k => { if (!s.has(k)) { s.add(k); l.push(k); } }); return s; }), on = e => f.has(e.a) && b.has(e.a) && f.has(e.b) && b.has(e.b);
  const all = km(E), one = km(E.filter(on)); console.log('network', all.toFixed(0), 'km, connected', one.toFixed(0), 'km'); assert.ok(one / all > 0.96, one + ' of ' + all); E.filter(e => e.c <= 2 && !on(e)).forEach(e => assert.ok(e.L < 700, 'a main road stands apart: ' + e.n + ' ' + e.L));
  R.PLACES.forEach(p => assert.ok(R.plan(M, P('p-giporoso'), p) || p.id === 'p-giporoso', p.id)); W.SPOTS.forEach(s => { const p = W.spot(s.id); assert.ok(on(p.e) || on(M.nearest(p.x, p.y).e), s.id); });
});
test('nodes, ends and lines are sound: no missing node, no point twice, no road twice, no loop in itself, no end that only just misses a road', () => {
  const seen = {}, bad = []; M.edges.forEach(e => {
    const a = M.nodes[e.a], b = M.nodes[e.b], n = e.p.length; assert.ok(a && b, 'node of ' + e.n); if (hy(a.p[0] - e.p[0][0], a.p[1] - e.p[0][1]) > 0.11 || hy(b.p[0] - e.p[n - 1][0], b.p[1] - e.p[n - 1][1]) > 0.11) bad.push('end of ' + e.n + ' is not at its node');
    for (let i = 1; i < n; i++) if (e.s[i] - e.s[i - 1] < 0.02) bad.push('point twice on ' + e.n); const k = [Math.min(e.a, e.b), Math.max(e.a, e.b), Math.round(e.L)].join(); if (seen[k] && hy(seen[k].p[seen[k].p.length >> 1][0] - e.p[n >> 1][0], seen[k].p[seen[k].p.length >> 1][1] - e.p[n >> 1][1]) < 1 && e.L > 3) bad.push('twice ' + e.n); seen[k] = e;
    const X = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); for (let i = 1; i < n; i++) for (let j = i + 2; j < Math.min(n, i + 40); j++) { const [p, q, r, s] = [e.p[i - 1], e.p[i], e.p[j - 1], e.p[j]]; if (i === 1 && j === n - 1 && e.a === e.b) continue; if (X(p, q, r) * X(p, q, s) < 0 && X(r, s, p) * X(r, s, q) < 0) bad.push('crosses itself ' + e.n); }
  });
  M.nodes.forEach((q, i) => { if (q.e.length !== 1) return; const e = q.e[0], r = M.nearest(q.p[0], q.p[1], null, x => x !== e && !x.out); if (!e.out && e.L > 1 && e.c <= 4 && r && r.off < 1) bad.push('end ' + i + ' just misses road ' + r.e.n); });      /* a rest of less than 1 m is no road */ assert.deepEqual(bad.slice(0, 12), [], bad.length + ' faults');
});
test('the ways between the towns have no sharp corner inside a road and no jump or step in height', () => {
  const sharp = [], steep = []; let worst = 0; const seen = new Set(); both((a, b) => R.plan(M, P(a), P(b)).legs.forEach(g => { const e = g.e; if (seen.has(e.n)) return; seen.add(e.n); const D = M.decks.find(d => d.es[e.n]), H = (x, y) => { const q = D && M.deck(x, y, 1, null, D); return q ? q.z : M.H(x, y); };
    for (let i = 1; i < e.p.length - 1; i++) { const h = j => Math.atan2(e.p[j + 1][1] - e.p[j][1], e.p[j + 1][0] - e.p[j][0]), t = Math.abs(Math.atan2(Math.sin(h(i) - h(i - 1)), Math.cos(h(i) - h(i - 1)))); if (t > 1.1 && e.c <= 2) sharp.push(e.n + ' ' + e.p[i].map(Math.round) + ' ' + t.toFixed(2)); }
    let y = null; for (let s = 0; s <= e.L; s += 2) { const p = M.on(e, s), z = H(p.x, p.y); if (y !== null) { const k = Math.abs(z - y) / 2; worst = Math.max(worst, k); if (k > 0.2) steep.push(e.n + ' ' + Math.round(p.x) + ',' + Math.round(p.y) + ' ' + k.toFixed(2)); } y = z; } }));
  console.log('steepest 2 m on the ways between the towns:', (worst * 100).toFixed(0), 'in 100'); assert.deepEqual(sharp.slice(0, 9), []); assert.deepEqual(steep.slice(0, 9), [], steep.length + ' steep places');
});
test('the ground is there along the ways, and the far ground never stands above a road', () => both((a, b) => R.plan(M, P(a), P(b)).pts.forEach((p, i) => { if (i % 4) return; assert.ok(M.at(p[0], p[1]) >= 0, a + ' ' + p); assert.ok(M.H(p[0], p[1]) >= M.far(p[0], p[1]) - 4.2, 'far ground over the road at ' + p); })));
test('bridges: over and under are two levels; nobody turns from one to the other; who drives under stays under', () => {
  assert.equal(M.decks.length, 4); M.decks.forEach(D => { const ids = Object.keys(D.es).map(Number), mid = D.p.reduce((a, p, i) => { const u = p[2] - M.H(p[0], p[1]); return u > a[0] ? [u, i] : a; }, [0, 0]); assert.ok(mid[0] > 5 && mid[0] < 7, 'height ' + mid[0]);
    for (let i = 1; i < D.p.length; i++) assert.ok(Math.abs(D.p[i][2] - D.p[i - 1][2]) / (D.s[i] - D.s[i - 1]) < 0.075, 'slope'); [0, D.p.length - 1].forEach(i => assert.ok(Math.abs(D.p[i][2] - M.H(D.p[i][0], D.p[i][1])) < 0.1, 'the end lies on the ground'));
    ids.forEach(n => [M.edges[n].a, M.edges[n].b].forEach(k => { const q = M.nodes[k], u = M.deck(q.p[0], q.p[1], 0.5, null, D); if (u && u.z - M.H(q.p[0], q.p[1]) > 0.2) assert.ok(q.e.every(e => D.es[e.n]), 'a road joins the deck in the air: node ' + k); }));
    const p = D.p[mid[1]], h = Math.atan2(D.p[mid[1] + 1][1] - p[1], D.p[mid[1] + 1][0] - p[0]), L = { D: null }, K = {}; assert.equal(M.rise(L, p[0], p[1], h), null); assert.equal(M.rise(K, p[0], p[1], h), D); assert.ok(M.over(p[0], p[1], h) - M.over(p[0], p[1], h + Math.PI / 2) > 5); });
});
/* the vehicle of the app, its wheel and pedals: a driver follows the planned way. Nothing may take it off the road, move it by itself or lift it suddenly */
for (const [a, b] of [['p-giporoso', 'p-kadafi'], ['p-kadafi', 'p-adepr'], ['p-kaygare', 'p-rwagare'], ['p-rwagare', 'p-giporoso'], ['p-giporoso', 'p-nytgare']].flatMap(l => [l, [l[1], l[0]]])) test('driven without a stop: ' + a + ' to ' + b, () => {
  const way = R.plan(M, P(a), P(b)), r = W.run('free-map', 'BA', { at: way.start, traffic: 0 }), s = r.s, p = Pilot(M, V, r, way, { max: 24, limit: 1 }); let x = s.x, y = s.y, z = r.c.up(x, y), off = 0, hit = 0;
  while (!p.done && r.t < 9000) { p.step(); V.tick(r, 1 / 60); const q = r.c.up(s.x, s.y); assert.ok(Math.abs(q - z) < 0.12, 'step in height at ' + s.x + ',' + s.y); assert.ok(hy(s.x - x, s.y - y) < Math.abs(s.v) / 60 + 0.06, 'moved by itself at ' + s.x + ',' + s.y); x = s.x; y = s.y; z = q; if (r.m.off && p.i > 5) off++; hit += s.ev.filter(e => /^hit/.test(e)).length; }
  assert.ok(p.done, 'stands at ' + s.x + ',' + s.y); assert.ok(Math.abs(s.odo - way.len) < 200); assert.ok(off < 30, 'off the road ' + off); assert.ok(hit < 6, 'touches ' + hit);
});
