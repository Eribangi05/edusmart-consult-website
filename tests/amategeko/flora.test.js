/* the plants of the driving world: which kind stands where, and the sheet and meshes made in Blender */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'); global.Landmarks = require(A + '/landmarks.js'); const W = require(A + '/world.js'), F = require(A + '/flora.js');
const b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const all = []; for (let i = 0; i < M.count; i++) F.list(M, i).forEach(p => all.push(Object.assign({ n: i }, p)));
const share = l => all.filter(p => l.includes(p.k)).length / all.length;
test('every plant of the file is drawn, and the same place always has the same plant', () => { let n = 0; for (let i = 0; i < M.count; i++) M.tile(i).th.forEach(q => { if (q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10) { n++; assert.deepEqual(F.pick(q, M, i), F.pick(q, M, i)); } }); assert.equal(n, all.length); assert.ok(n > 10000); });
test('conifers are rare, and no kind is everywhere', () => { assert.ok(share(['norfolk']) < 0.015); assert.ok(share(['norfolk', 'cypress']) < 0.05); Object.keys(F.KIND).forEach(k => assert.ok(share([k]) > 0.002 && share([k]) < 0.16, k + ' ' + share([k]))); });
test('palms stand in the middle strips; gardens have bananas, mangoes and bougainvillea, open land has eucalyptus', () => {
  for (let i = 0; i < M.count; i++) M.tile(i).th.forEach(q => { const p = F.pick(q, M, i); if (q.k === 4) assert.match(p.k, /royal|young|date/); if (q.k === 3) assert.match(p.k, /ball|boug|cypress|young2/); });
  assert.ok(share(['banana', 'banana2']) > 0.05 && share(['mango']) > 0.05 && share(['boug', 'boug2']) > 0.04 && share(['euca', 'euca2']) > 0.05); });
test('sizes stay possible: no tree above 16 m (the size is one byte), none smaller than half a metre', () => all.forEach(p => assert.ok(p.h > 0.5 && p.h <= 15.9, p.k + ' ' + p.h)));
test('the table fits the sheet and the file of meshes', () => {
  const T = F.T, bin = fs.readFileSync(A + '/assets/world/flora2.bin'); let end = 0, tris = 0;
  assert.deepEqual(Object.keys(F.KIND).sort(), Object.keys(T.cell).sort()); Object.keys(T.cell).sort((a, b) => T.cell[a].o - T.cell[b].o).forEach(k => { const c = T.cell[k]; assert.equal(c.o, end); assert.equal(c.n % 4, 0); end += c.n * 16; tris = Math.max(tris, c.n / 2); assert.ok(c.at[0] + c.at[2] <= 2048 && c.at[1] + c.at[3] <= 2048); assert.ok(T.shade[F.KIND[k][2]] && T.top[F.KIND[k][2]]); for (let i = 0; i < c.n; i++) { assert.ok(bin.readUInt16LE(c.o + i * 16 + 6) <= 4096 && bin.readUInt16LE(c.o + i * 16 + 8) <= 4096); } });
  assert.equal(end, bin.length); assert.ok(tris <= 1500, 'triangles ' + tris); assert.ok(fs.statSync(A + '/assets/world/flora2.webp').size + bin.length < 1.12e6); let all = bin.length; ['flora2.webp', 'grass.webp', 'soil.webp', 'asphalt.webp'].forEach(f => { all += fs.statSync(A + '/assets/world/' + f).size; }); assert.ok(all < 1.4e6, 'bytes ' + all);
});
test('tufts and bare edges ask the right ground: roads are not green, verges are', () => { let g = 0, n = 0; M.edges.filter(e => !e.out && e.paved && e.L > 60).slice(0, 200).forEach(e => { const p = M.on(e, e.L / 2, 0), t = M.at(p.x, p.y); if (t >= 0) assert.equal(F.lawn(M, t)(p.x, p.y), 0); const q = M.on(e, e.L / 2, e.w / 2 + 5), u = M.at(q.x, q.y); if (u >= 0) { n++; if (F.lawn(M, u)(q.x, q.y)) g++; } }); assert.ok(g / n > 0.4, g + ' of ' + n); });
