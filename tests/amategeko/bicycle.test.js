/* bicycles in the Kigali drive: few, at the edge of the road, stopping like the others; cars go past with room; the rider's feet stay on the pedals */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), I = require(A + '/impact.js'), FL = require(A + '/fleet.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, cyc = a => a.k === 'cycle', hy = Math.hypot;
const at = a => { const g = I.of(a.t, a.veh); return { x: a.x + Math.cos(a.h) * g.mid, y: a.y + Math.sin(a.h) * g.mid, h: a.h, hl: g.hl, hw: g.hw }; };
test('a few are on the road, at the right edge, never fast and never through somebody', () => {
  let n = 0, seen = 0, edge = 0, on = 0, past = 0, foot = 0; const done = new Set();
  [['free-kcc', 31, 2, 2], ['free-kcc', 77, 3, 3], ['free-kmh', 5, 2, 2], ['free-rem', 9, 3, 3]].forEach(([id, seed, level, most]) => {
    const r = W.run(id, 'BA', { ready: true, traffic: level, rand: lcg(seed) }), T = r.c.traf;
    for (let i = 0; i < 60 * 120; i++) {
      V.tick(r, 1 / 60); if (i % 6) continue; const l = T.list.filter(cyc); n++; if (l.length) seen++; assert.ok(l.length <= most, l.length + ' bicycles');
      l.forEach(a => {
        assert.ok(a.v < 7.5, 'speed ' + a.v); if (a.foot_ === 1) { foot++; assert.ok(a.v < 0.36); } const q = M.nearest(a.x, a.y), e = a.ev[0];
        if (q && !q.e.ring && !q.e.ow && q.s > 14 && q.s < q.e.L - 14 && Math.abs(Math.sin(a.h - q.h)) < 0.2) { on++; if (q.off > q.e.w / 2 - 1.4 && q.off < q.e.w / 2) edge++; }
        T.list.forEach(o => { if (o === a || hy(o.b.mx - a.b.mx, o.b.my - a.b.my) > 9) return; assert.ok(!I.meet(at(a), at(o)), 'through a ' + o.t); if (o.over === a) done.add(id + seed + a.id + '-' + o.id); });
      });
    }
  }); past = done.size;
  assert.ok(seen > n * 0.8, 'seen in ' + seen + ' of ' + n); assert.ok(on > 500 && edge > on * 0.9, 'at the edge ' + edge + ' of ' + on); assert.ok(past >= 3, 'passed by ' + past); assert.ok(foot > 20, 'stood ' + foot);
});
test('the feet follow the pedals all the way round, and one comes down to the road', () => {
  const q = FL.LEG; for (let p = 0; p < 6.3; p += 0.1) [false, true].forEach(r => {
    const g = FL.legs(p, r, 0), d = hy(g.ankle[0] - g.pedal[0] - q.ankle[0], g.ankle[1] - g.pedal[1] - q.ankle[1]); assert.ok(d < 0.012, 'off the pedal by ' + d); assert.ok(Math.abs(hy(g.pedal[0] - q.bb[0], g.pedal[1] - q.bb[1]) - q.crank) < 1e-9); assert.ok(g.thigh > g.shin, 'the knee bends forward'); assert.ok(g.knee[1] > q.bb[1] + 0.1);
  }); const s = FL.legs(1, true, 1); assert.ok(s.ankle[1] < 0.14 && s.ankle[1] > 0.07, 'foot at ' + s.ankle[1]);
});
test('the pedals turn with the wheels and rest when the rider brakes', () => {
  const r = W.run('free-kcc', 'BA', { ready: true, traffic: 2, rand: lcg(31) }), T = r.c.traf; for (let i = 0; i < 3000 && !T.list.some(cyc); i++) V.tick(r, 1 / 60); const a = T.list.find(cyc); assert.ok(a); T.list.length = 0; T.list.push(a); T.n = 1;
  let on = 0, off = 0; for (let i = 0; i < 60 * 40 && T.list.includes(a); i++) { const t = a.turn, z = a.spin; V.tick(r, 1 / 60); const m = a.spin - z, u = a.turn - t; if (a.a < -0.35) { off++; assert.equal(u, 0); } else if (a.v > 0.5) { on++; assert.ok(Math.abs(u * 0.72 - m) < 1e-6); } } assert.ok(on > 100, 'pedalled ' + on);
});
test('the model has everything that moves, in a file of its own', () => {
  const u = fs.readFileSync(A + '/assets/models/traffic-bike.glb'), J = JSON.parse(u.subarray(20, 20 + u.readUInt32LE(12))), n = J.nodes.map(q => q.name); ['lod0', 'lod1', 'lod2', 'pas0', 'pas1', 'pas2', 'wheel_f', 'wheel_r', 'crank', 'ped_l', 'ped_r', 'thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r'].forEach(k => assert.ok(n.includes(k), k)); assert.ok(u.length < 300 * 1024);
});
