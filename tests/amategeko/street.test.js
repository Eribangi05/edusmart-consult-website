/* street: what stands beside the road (yards.js), the kinds of vehicles (fleet.js), the looks of the people (walkers.js, figures3d.js) and their files */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), Y = require(A + '/yards.js'), FL = require(A + '/fleet.js'), WK = require(A + '/walkers.js');
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json')));
const M = require('./_map.js').town('kigali');
const size = d => fs.statSync(path.join(A, 'assets', d)).size, sum = l => l.reduce((n, f) => n + size(f), 0);
test('gates, poles, parked cars and stalls stand beside the road, never on it', () => {
  const kinds = {}, bad = []; let n = 0;
  for (const t of M.own) { const P = Y.plan(M, t); P.l.forEach(q => { n++; kinds[q.k] = (kinds[q.k] || 0) + 1; const e = M.nearest(q.x, q.y); if (e && e.off < e.e.w / 2) bad.push(q.k + ' ' + q.x.toFixed() + ',' + q.y.toFixed()); }); P.s.forEach(s => s.forEach(p => { const e = M.nearest(p[0], p[1]); if (e && e.off < e.e.w / 2 - 0.05) bad.push('wall ' + p[0].toFixed() + ',' + p[1].toFixed()); })); }
  assert.ok(n > 1000, 'things ' + n + ' ' + JSON.stringify(kinds)); assert.deepEqual(bad, []);
});
test('no gate reaches over a road, on the whole map', () => {
  const bad = []; let n = 0; for (const t of M.own) M.tile(t).l.forEach(q => { if (q.k !== 3 && q.k !== 7) return; const g = Y.gateOf(M, q); if (!g) return; n++; for (let z = 0; z <= 3.5; z += 0.25) if (Y.edge(M, g.b[0] + g.c * z, g.b[1] + g.s * z) < 0.3) { bad.push(g.x.toFixed() + ',' + g.y.toFixed()); break; } });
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
/* the ordinary houses, drawn without a screen */
const draws = (level, each) => {
  const src = fs.readFileSync(A + '/world3d.js', 'utf8'), ears = new Function(src.slice(src.indexOf('function ears'), src.indexOf('function convex')) + 'return ears;')(), old = global.window; global.window = { World3D: { ears }, Yards: Y }; delete require.cache[require.resolve(A + '/houses.js')]; const H = require(A + '/houses.js');
  try { for (const i of M.own) { const t = M.tile(i); if (!t.b.length) continue; Y.plan(M, i); const o = {}; ['bld', 'props', 'trim', 'shade', ...(level === 'high' ? ['yard', 'signs'] : [])].forEach(k => { o[k] = H.fast(null); }); t.b.forEach(q => { if (!q.m) H.draw(o, q, M, t, level); }); each(o, t); Object.values(o).forEach(b => b.out()); } } finally { global.window = old; }
};
test('houses: many looks, neighbours differ, and nothing of them stands on a road', () => {
  const looks = {}, bad = new Set(); let n = 0, same = 0, pairs = 0, small = 0;
  draws('high', (o, t) => {
    ['bld', 'trim'].forEach(k => { const b = o[k]; n += b.n; if (k === 'trim') small += b.n; for (let i = 0; i < b.n; i += 3) { const x = b.f[i * 7], y = b.f[i * 7 + 1], z = b.f[i * 7 + 2]; assert.ok(x === x && y === y && z === z, 'a corner without a place'); if (i % 9 || y > M.H(x, z) + 2.2) continue; const e = M.nearest(x, z); if (e && e.off < e.e.w / 2 - 0.1) bad.add(Math.round(x / 8) * 8 + ',' + Math.round(z / 8) * 8); } });
    const l = t.b.filter(q => q.fx && q.fx.off < 45); l.forEach(q => { looks[q.fx.kx] = (looks[q.fx.kx] || 0) + 1; }); l.forEach((q, i) => { let bd = 1e9, near = null; l.forEach(p => { const d = p === q || p.fx.row ? 1e9 : Math.hypot(p.fx.cx - q.fx.cx, p.fx.cy - q.fx.cy); if (d < bd) { bd = d; near = p; } }); if (near && !q.fx.row) { pairs++; if (near.fx.kx === q.fx.kx && near.fx.f2 === q.fx.f2) same++; } });
  });
  ['house', 'old', 'tile', 'villa', 'arcade', 'modern', 'flat', 'fins', 'gable', 'shop'].forEach(k => assert.ok(looks[k] > 30, k + ' ' + looks[k])); assert.ok(same / pairs < 0.5, 'alike ' + (same / pairs).toFixed(2));
  assert.ok(n < 9.6e6, 'corners ' + n); assert.ok(small > n * 0.3, 'small parts lie in a layer of their own'); assert.deepEqual([...bad], []);
});
test('houses: slow devices get simpler ones', () => { const c = {}; ['high', 'least'].forEach(l => { c[l] = 0; draws(l, o => { c[l] += o.bld.n + o.trim.n; }); }); assert.ok(c.least < c.high * 0.45, JSON.stringify(c)); });
test('delivery riders and closed lorries: some, never all, and their parts are in the files at every distance', () => {
  let z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647, n = {}; for (let i = 0; i < 6000; i++) { const a = FL.pick(rnd, 2, 7); n[a.t] = (n[a.t] || 0) + 1; n[a.t + a.pas] = (n[a.t + a.pas] || 0) + 1; if (a.pas === 'case') assert.equal(a.c, 'plain'); else assert.notEqual(a.c, 'plain'); }
  const c = n.motocase / n.moto, b = n.lorrybox / n.lorry; assert.ok(c > 0.1 && c < 0.18, 'riders with a box ' + c); assert.ok(b > 0.35 && b < 0.65, 'closed lorries ' + b);
  for (const [f, l] of [['moto', ['pas', 'case']], ['lorry', ['bed', 'box']]]) { const u = fs.readFileSync(A + '/assets/models/traffic-' + f + '.glb'), J = JSON.parse(u.subarray(20, 20 + u.readUInt32LE(12))), names = J.nodes.map(q => q.name); l.forEach(k => [0, 1, 2].forEach(i => assert.ok(names.includes(k + i), f + ' ' + k + i))); }
});
test('most stalls have somebody who sells, turned to the street, and no stall stands behind a wall', () => {
  const X = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }; let stalls = 0, who = 0; const bad = [];
  for (const t of M.own) { const P = Y.plan(M, t), l = P.l.filter(q => q.k === 'stall'); if (!l.length) continue; stalls += l.length; l.forEach(q => { const e = M.nearest(q.x, q.y); if (!e) return; const f = [q.x - Math.sin(q.a) * 2.2, q.y + Math.cos(q.a) * 2.2]; M.tile(t).l.forEach(w => { if (w.k === 3 || w.k === 7) for (let i = 1; i < w.p.length; i++) if (X([q.x, q.y], f, w.p[i - 1], w.p[i])) bad.push([q.x | 0, q.y | 0]); });
    Y.sellers(M, q.x, q.y, 60).filter(h => Math.hypot(h.x - q.x, h.y - q.y) < 1.1).forEach(h => { who++; assert.ok(Math.cos(h.h) * -Math.sin(q.a) + Math.sin(h.h) * Math.cos(q.a) > 0.99); assert.ok(['kitenge', 'blouse', 'scarf', 'young'].includes(h.hum.look)); }); }); }
  assert.ok(stalls > 40, stalls + ' stalls'); assert.ok(who > stalls * 0.65 && who < stalls, who + ' of ' + stalls); assert.deepEqual(bad, []);
});
