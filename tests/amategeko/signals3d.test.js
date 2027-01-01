/* The traffic lights of the Kigali drive: the model file, its picture, and what is lit for a given state. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), F = (n) => fs.readFileSync(A + '/assets/world/' + n), b = F('signals.glb'), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n).toString()), at = {};
J.nodes.forEach((k) => { if (k.extras.at) at[k.name.slice(4, -5)] = k.extras.at; }); global.window = {}; require(A + '/signals3d.js'); const S = window.Signals3D;
/* corners of what is lit, for one light at 0,0 with traffic coming along +x, seen from x = eye */
const lit = (l, eye, wx) => { const v = []; const c = S.quads([{ l: Object.assign({ x: 0, y: 0, h: 0, side: 1 }, l), x: 0, y: 0, z: 0, d: 25 }], at, eye || [-25, 1.2, 0], wx || null, (...a) => { v[a[0]] = a.slice(1); }); assert.equal(c, v.length); return v; }, solid = (v) => v.filter((q) => q[12] === 1);
test('the files are there, small, and every part has a near and a far form', () => {
  assert.equal(b.readUInt32LE(0), 0x46546C67); assert.equal(b.readUInt32LE(8), b.length); assert.ok(b.length < 250000, b.length); assert.ok(F('signals.webp').length < 80000); assert.equal(F('signals.webp').toString('latin1', 8, 12), 'WEBP');
  assert.deepEqual(J.nodes.map((k) => k.name).sort(), ['arm', 'ped', 'post'].flatMap((k) => [`sig_${k}_far`, `sig_${k}_near`])); J.materials.forEach((m) => assert.equal(m.extras.map, 'signals.webp'));
  const tris = (nm) => J.meshes[J.nodes.find((k) => k.name === nm).mesh].primitives.reduce((a, p) => a + J.accessors[p.indices].count / 3, 0); ['post', 'arm', 'ped'].forEach((k) => assert.ok(tris(`sig_${k}_far`) < 600 && tris(`sig_${k}_near`) < 4000));
});
test('the sizes: post, arm over the lane, room for a bus below', () => {
  const top = (nm, i) => { const k = J.nodes.find((q) => q.name === nm), a = J.meshes[k.mesh].primitives.map((p) => J.accessors[p.attributes.POSITION]); return [Math.min(...a.map((q) => q.min[i])) * k.scale[0], Math.max(...a.map((q) => q.max[i])) * k.scale[0]]; };
  assert.ok(Math.abs(top('sig_post_near', 1)[1] - 3.5) < 0.2); assert.ok(top('sig_arm_near', 1)[1] > 6 && top('sig_arm_near', 1)[1] < 7); assert.ok(top('sig_arm_near', 2)[1] > 4.3 && top('sig_arm_near', 2)[1] < 5); const h = at.arm.heads.find((q) => q[2] > 3); assert.ok(h[1] - 1.5 * h[4] > 4.8, 'free height'); assert.equal(at.arm.heads.length, 2); assert.equal(at.post.heads.length, 1); assert.equal(at.ped.ped.length, 2);
});
test('only the lamp that is on is lit, in its colour and its place; the digits show the seconds', () => {
  const h = at.post.heads[0], y = { red: h[1] + h[4], amber: h[1], green: h[1] - h[4] }; Object.keys(y).forEach((on) => { const v = solid(lit({ k: 'post', on, n: null })); assert.equal(v.length, 6); assert.ok(Math.abs(v.reduce((a, q) => a + q[1], 0) / 6 - y[on]) < 0.01); assert.deepEqual(v[0].slice(9, 12), S.RGB[on]); });
  assert.equal(lit({ k: 'post', on: 'off', n: null }).length, 0); assert.equal(lit({ k: 'post', on: 'off', n: 9 }).length, 0); assert.equal(solid(lit({ k: 'post', on: 'red', n: 7 })).length, 12); assert.equal(solid(lit({ k: 'post', on: 'red', n: 27 })).length, 18);
  assert.equal(lit({ k: 'post', on: 'red', n: 27 }, [25, 1.2, 0]).length, 0, 'nothing from behind'); const p = (w) => solid(lit({ k: 'ped', on: 'red', walk: w }))[0]; assert.deepEqual(p(true).slice(9, 12), S.RGB.green); assert.deepEqual(p(false).slice(9, 12), S.RGB.red); assert.ok(p(true)[1] < p(false)[1]);
});
test('side 1 brings the arm to the left of the driver who reads it, -1 to the right; the first digit is on the left', () => {
  /* driving along +x, south (+z) is on the right hand */
  const far = (side) => solid(lit({ k: 'arm', on: 'red', n: null, side })).map((q) => q[2]); assert.ok(Math.min(...far(1)) < -4 && Math.max(...far(1)) < 1); assert.ok(Math.max(...far(-1)) > 4);
  const v = solid(lit({ k: 'post', on: 'red', n: 12 })).slice(6); assert.ok(v[0][2] < v[6][2]); assert.ok(v[0][7] < v[6][7]);
});
test('the light spreads more by night and in fog, and never more corners than there is room for', () => {
  const s = (wx) => lit({ k: 'post', on: 'red', n: null }, null, wx).filter((q) => q[12] === 0)[0][9]; assert.ok(s(null) < s({ haze: [12, 0.0085, 1, 1] }) && s({ haze: [12, 0.0085, 1, 1] }) < s({ haze: [3, 0.034, 1, 0] }) && s({ haze: [3, 0.034, 1, 0] }) < s({ dark: 1 })); assert.ok(lit({ k: 'arm', on: 'red', n: 88 }).length <= 72);
});
