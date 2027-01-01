/* light.js: which triangles come first, shade and lamps seen from above, lit shops, and the choice of quality */
const test = require('node:test'), assert = require('node:assert'), path = require('path'), A = path.join(__dirname, '../../amategeko');
const Light = require(A + '/light.js');
function buf(tris, m, uv, al, n) { const b = new ArrayBuffer(tris.length * 84), f = new Float32Array(b), c = new Int8Array(b), u = new Uint8Array(b); tris.forEach((t, i) => t.forEach((p, j) => { const k = i * 3 + j; f.set(p, k * 7); if (uv) f.set(uv[i][j], k * 7 + 4); c[k * 28 + 15] = m || 0; if (n) { c[k * 28 + 12] = n[0]; c[k * 28 + 14] = n[1]; } u[k * 28 + 27] = al || 0; })); return { b, n: tris.length * 3 }; }
const world = (t) => ({ at: (x, y) => (Math.abs(x) < 100 && Math.abs(y) < 100 ? 0 : -1), H: () => 0, tile: () => Object.assign({ b: [], l: [], th: [] }, t) });
test('large triangles come first, cables and crumbs last, and none is lost', () => {
  const big = [[0, 0, 0], [5, 0, 0], [5, 3, 0]], mid = [[0, 0, 0], [0.5, 0, 0], [0.5, 0.6, 0]], dot = [[0, 0, 0], [0.1, 0, 0], [0.1, 0.1, 0]], cable = [[0, 0, 0], [9, 0, 0], [9, 0.02, 0]], v = Light.sort(buf([dot, cable, mid, big]));
  assert.deepEqual([v.n1, v.n2, v.n], [3, 6, 12]); const f = new Float32Array(v.b); assert.equal(f[7], 5); assert.equal(f[21 + 7], 0.5); assert.ok(Math.abs(f[42 + 7] - 0.1) < 1e-6 && f[63 + 7] === 9);
});
test('by day a house shades the ground away from the sun and darkens its foot; far off nothing', () => {
  const p = Light.plan(world({ b: [{ p: [[-5, -5], [5, -5], [5, 5], [-5, 5]], z: 0, z2: 0, f: 4 }] })), px = (x, z, c) => p.pic[(Math.floor((z + 128) * 2) * 512 + Math.floor((x + 128) * 2)) * 2 + c];
  assert.equal(p.step(0, 0, false, null, 1e9, 0), true); assert.ok(px(9, -8, 0) > 240, 'shade'); assert.equal(px(-9, 8, 0), 0, 'sunny side'); assert.ok(px(-5.6, 0, 1) > 40, 'foot'); assert.equal(px(-12, 0, 1), 0); assert.equal(p.step(5, 5, false, null, 1e9, 0), false, 'no new picture for a few metres'); assert.equal(p.step(60, 0, false, null, 1e9, 0), true);
});
test('in the dark lamps and open shops light the ground, more light close by', () => {
  const p = Light.plan(world({ th: [{ k: 2, x: 20, y: 0, a: 0 }] })), at = (x, z, c) => p.pic[(Math.floor(z + 128) * 256 + Math.floor(x + 128)) * 4 + c]; p.step(0, 0, true, () => [[-30, 0, 0, 0, 1, 3, 1]], 1e9, 0);
  assert.ok(at(20, -2, 0) > 140); assert.ok(at(20, 10, 0) < at(20, 2, 0)); assert.equal(at(-40, 40, 0), 0); assert.ok(at(-30, 2, 1) > 60, 'before the shop'); assert.equal(at(-30, -4, 1), 0, 'not behind it'); assert.equal(at(0, 0, 2), 128);
});
test('only a lit, open front counts as a shop', () => {
  const q = (cell, al) => { const u = (cell % 8) / 8, v = Math.floor(cell / 8) / 8, U = [u + 0.01, u + 0.115], V = [v + 0.119, v + 0.02]; return buf([[[0, 0, 0], [3, 0, 0], [3, 3, 0]], [[0, 0, 0], [3, 3, 0], [0, 3, 0]]], 32, [[[U[0], V[0]], [U[1], V[0]], [U[1], V[1]]], [[U[0], V[0]], [U[1], V[1]], [U[0], V[1]]]], al, [0, 127]); };
  const l = Light.shops([[q(10, 200), 0]]); assert.equal(l.length, 1); assert.ok(Math.abs(l[0][0] - 1.5) < 0.01 && l[0][4] === 1); assert.equal(Light.shops([[q(10, 90), 0]]).length, 0, 'closed'); assert.equal(Light.shops([[q(8, 200), 0]]).length, 0, 'shutter down');
});
test('the quality settles in about a second, two steps when far too slow, and one slow picture changes nothing', () => {
  const run = (d, n, lv) => { const f = Light.pacer(); let c = 0, t = 0; for (let i = 0; i < n; i++) { const x = typeof d === 'function' ? d(i) : d; t += x; const q = f(lv, x, false); if (q) { lv = q; c++; if (c === 1) run.t = t; } } return [lv, c]; };
  assert.deepEqual(run(16, 600, 'high'), ['high', 0]); assert.deepEqual(run((i) => (i % 12 ? 20 : 300), 600, 'high'), ['high', 0]); assert.equal(run(60, 40, 'high')[0], 'balanced'); assert.ok(run.t < 2500); assert.equal(run(110, 40, 'high')[0], 'low');
});
