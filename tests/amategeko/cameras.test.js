/* The speed cameras of the Kigali drive: where they stand, what they measure, what is said. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), C = require(A + '/cameras.js');
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const make = () => { const b = fs.readFileSync(A + '/assets/world/kigali2.bin'); return W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const M = make(); W.set(M); const L = W.cams(), hy = (x, y) => Math.hypot(x, y);

test('eight columns, two tripods and one officer, far apart, on main roads', () => {
  const n = k => L.filter(q => q.kind === k).length; assert.deepEqual([n('sophia'), n('tripod'), n('hand')], [8, 2, 1]);
  L.forEach((q, i) => { assert.ok(q.e.paved && q.e.c <= 2 && !q.e.ring); L.forEach((o, j) => { if (j > i) assert.ok(hy(o.x - q.x, o.y - q.y) > 200); }); });
});
test('the sign stands 60 to 120 m before the camera, on the right, on the same road and for the same direction', () => L.forEach(q => {
  assert.ok(q.near >= 60 && q.near <= 120, q.i + ' ' + q.near); const a = M.nearest(q.sx, q.sy, null, e => e === q.e), b = M.nearest(q.x, q.y, null, e => e === q.e);
  assert.ok(a && b); assert.ok((b.s - a.s) * q.k > 55, 'the sign comes first'); assert.ok(a.d * q.k > q.e.w / 2, 'sign on the right'); if (q.side > 0) assert.ok(b.d * q.k > q.e.w / 2, 'camera on the right'); else assert.ok(q.e.ow && q.kind === 'sophia', 'only a column in the middle strip');
  assert.ok(Math.abs(W.norm(q.h - q.sh)) < 0.2); [[q.x, q.y], [q.sx, q.sy]].forEach(p => { const n = M.nearest(p[0], p[1]); assert.ok(!n || n.off > n.e.w / 2, q.i + ' stands on a road'); });
}));
test('the limit is the one of the map; 60 is ours only where the map gives none for that street', () => L.forEach(q => { if (q.e.lim) assert.equal(q.lim, q.e.lim); else { assert.equal(q.lim, 60); assert.ok(!M.edges.some(e => e.lim && e.name === q.e.name)); } assert.equal(q.e.cam, q.lim); }));
test('the roads kept in the file are those that the rule finds', () => { const N = make(); const was = N; W.posts(); N.posts = M.posts; assert.deepEqual(C.places(was, true).map(q => [q.kind, q.e.n, q.k, Math.round(q.t)]), L.map(q => [q.kind, q.e.n, q.k, Math.round(q.t)])); });
test('column, barrier and sign are solid', () => L.forEach(q => { const s = JSON.stringify(M.around(q.x, q.y, 3).solid); q.box.slice(0, q.box.length - 2).forEach(b => assert.ok(s.includes(JSON.stringify(b)))); }));

/* drive through zone q at a steady speed */
function pass(q, kmh, r) {
  const a = M.on(q.e, q.k > 0 ? q.ts + 2 : q.e.L - q.ts - 2, q.k * (q.e.ow ? q.e.w / 2 - 1.75 : q.e.w / 4)); r = W.run('free-cam', 'BA', { ready: true, at: { x: a.x, y: a.y, h: a.h + (q.k < 0 ? Math.PI : 0) } }); const s = r.s; s.hand = 0; s.gear = 'D'; s.on = true; const glows = []; let said = null;
  for (let i = 0; i < 60 * 40 && !(r.m.cam.ok + r.m.cam.bad); i++) { s.v = kmh / 3.6; const g = M.on(q.e, M.nearest(s.x, s.y, null, e => e === q.e).s + q.k * 8, q.k * (q.e.ow ? q.e.w / 2 - 1.75 : q.e.w / 4)); s.steerT = Math.max(-1, Math.min(1, W.norm(Math.atan2(g.y - s.y, g.x - s.x) - s.h) * 2)); V.tick(r, 1 / 60); if (r.last['note.cam_in'] != null && !said) said = C.tell('note.cam_in', r.m); }
  const v = r.m.camn.v; for (let i = 0; i < 90; i++) { if (C.now) glows.push(C.glow(C.now.t - C.now.t0)); s.v = kmh / 3.6; V.tick(r, 1 / 60); } return { r, said, glows, v };
}
test('every camera measures the speed of the vehicle: within the limit is praised, over it is told', () => L.forEach(q => {
  const a = pass(q, q.lim - 4), b = pass(q, q.lim + 9); assert.deepEqual([a.r.m.cam.ok, a.r.m.cam.bad], [1, 0], 'camera ' + q.i); assert.deepEqual([b.r.m.cam.ok, b.r.m.cam.bad], [0, 1], 'camera ' + q.i); assert.ok(a.said && a.said[1].includes(q.lim + ' km/h')); assert.ok(Math.abs(b.v - q.lim - 9) < 1.5); assert.equal(a.glows.length, 0);
  assert.ok(a.r.last['note.cam_ok'] != null && b.r.last['note.cam_over'] != null); let up = 0; b.glows.forEach((g, i) => { if (i && g > b.glows[i - 1] && !(b.glows[i - 2] > b.glows[i - 1])) up = up || 1; else if (i > 6 && g > b.glows[i - 1]) up = 9; }); assert.equal(up, 1, 'one flash, not a series');
}));
test('no tolerance is invented: just over is over, exactly on it is within; the words show it', () => {
  const P = L[0], t = (id, v) => C.tell(id, { camn: { P, v, lim: 60 } }); assert.match(t('note.cam_over', 60.3)[1], /60\.3 km\/h/); assert.match(t('note.cam_over', 60.01)[1], /60\.1 km\/h/); assert.match(t('note.cam_ok', 60)[1], /measured 60 km\/h/);
  ['note.cam_in', 'note.cam_ok', 'note.cam_over'].forEach(id => { const x = t(id, 72); assert.equal(x.length, 3); assert.equal(new Set(x).size, 3); x.forEach(z => { assert.ok(z.length > 30); assert.doesNotMatch(z, /RWF|Frw|undefined|NaN/); }); }); assert.match(t('note.cam_over', 72)[1], /not a real fine/);
  Object.values(C.KINDS).forEach(k => [k.t, k.d].forEach(x => assert.equal(x.length, 3))); Object.keys(C.ABOUT).forEach(k => assert.equal(C.ABOUT[k].length, 3)); assert.ok(Math.abs(C.stopping(60) - 50.7) < 0.2);
});
test('the traffic keeps to the limit on a road with a camera', () => {
  let n = 0; const seed = { x: 77 }, rand = () => (seed.x = seed.x * 16807 % 2147483647) / 2147483647, r = W.run('free-cam', 'BA', { ready: true, traffic: 3, rand }); for (let i = 0; i < 60 * 60; i++) { V.tick(r, 1 / 60); if (i > 600) r.c.traf.list.forEach(a => { const q = M.nearest(a.b.mx, a.b.my, a.h); if (q && q.e.cam && q.s > 40 && q.s < q.e.L - 5) { n++; assert.ok(a.v * 3.6 < q.e.cam + 4, a.v * 3.6 + ' on ' + q.e.name); } }); } assert.ok(n > 50, 'seen ' + n);
});
