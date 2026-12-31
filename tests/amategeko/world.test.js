/* the driving world of Kigali: heights, roads, and a car that really drives on them */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const core = M.edges.filter(e => !e.out), hy = Math.hypot;
test('every tile can be read to its end', () => { let n = 0; for (let i = 0; i < M.count; i++) { const t = M.tile(i); n += t.b.length; t.s.forEach(q => q.i.forEach(k => assert.ok(k < q.nv))); t.b.forEach(q => assert.ok(q.p.length > 2 && q.f > 0)); } assert.ok(n > 6000); });
test('from any road one can reach any other, one-way roads respected', () => {
  const go = {}, bk = {}; core.forEach(e => { const l = (o, a, c) => (o[a] = o[a] || []).push(c); l(go, e.a, e.b); l(bk, e.b, e.a); if (!e.ow) { l(go, e.b, e.a); l(bk, e.a, e.b); } });
  const all = new Set(core.flatMap(e => [e.a, e.b])); [go, bk].forEach(g => { const s = new Set([core[0].a]), q = [...s]; while (q.length) (g[q.pop()] || []).forEach(k => { if (!s.has(k)) { s.add(k); q.push(k); } }); assert.equal(s.size, all.size); });
});
test('roads are level across and not steeper than Kigali', () => { let bad = 0; core.forEach(e => { for (let s = 8; s < e.L - 8; s += 12) { const p = M.on(e, s, -e.w / 2 + 0.5), q = M.on(e, s, e.w / 2 - 0.5), a = M.on(e, s - 5), c = M.on(e, s + 5); assert.ok(Math.abs(M.H(a.x, a.y) - M.H(c.x, c.y)) / 10 < 0.26, e.name + ' steep'); if (Math.abs(M.H(p.x, p.y) - M.H(q.x, q.y)) > 0.09 * e.w) bad++; } }); assert.ok(bad < 45, bad + ' tilted places')   /* of about 9,000 looked at */; });
test('no house, post or barrier stands on a road that is in use', () => { let hit = []; core.forEach(e => { for (let s = M.nodes[e.a].e.length > 1 ? 6 : 14; s < e.L - (M.nodes[e.b].e.length > 1 ? 6 : 14); s += 5) { const p = M.on(e, s), l = M.around(p.x, p.y, 14).solid; for (const z of l) for (let i = 1; i < z.length; i++) { const a = z[i - 1], c = z[i], dx = c[0] - a[0], dy = c[1] - a[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / n)) : 0; if (hy(p.x - a[0] - t * dx, p.y - a[1] - t * dy) < e.w / 2 - 0.4) hit.push([e.name, e.c, Math.round(p.x), Math.round(p.y)].join()); } } }); assert.deepEqual([...new Set(hit)].slice(0, 5), []); });
/* a simple driver that follows the lane: the same pedals and wheel as a person has */
function follow(spot, cat, secs, r) {
  r = r || W.run('free-' + spot, cat, { ready: true, easy: true }); const s = r.s, v = V.VEH[s.type]; let e = r.m.at.e, k = r.m.k, rnd = 7, been = new Set([e.n]); s.hand = 0; V.shift ? 0 : 0;
  const next = () => { const n = M.nodes[k > 0 ? e.b : e.a], l = n.e.filter(q => !q.out && q !== e && (q.a === n.e.n || true) && !(q.ow && M.nodes[q.a] !== n)); rnd = (rnd * 16807) % 2147483647; if (!l.length) return null; const hp = M.on(e, k > 0 ? e.L - 4 : 4).h + (k > 0 ? 0 : Math.PI), back = q => { const f = M.nodes[q.a] === n, p = M.on(q, f ? Math.min(6, q.L) : Math.max(0, q.L - 6)).h + (f ? 0 : Math.PI); return Math.abs(W.norm(p - hp)) > 2 ? 1 : 0; }, q = l.sort((a, c) => (back(a) - back(c)) || (been.has(a.n) - been.has(c.n)) || a.c - c.c)[0];   /* no hairpin into a lane when another way is open */ return [q, M.nodes[q.a] === n ? 1 : -1]; };
  let up = null, st = 0, stuck = 0; for (let t = 0; t < secs && !r.done; t += 1 / 60) {
    const x = s.x + Math.cos(s.h) * v.wb, y = s.y + Math.sin(s.h) * v.wb; let a = M.nearest(x, y, null, q => q === e); let pos = a ? a.s : 0, look = 5 + Math.max(0, s.v) * 0.7, left = k > 0 ? e.L - pos : pos; if (!up) up = next(); if (left < 1.5 && up) { e = up[0]; k = up[1]; been.add(e.n); up = next(); continue; } if (!up && left < 12) break;
    let g; if (look < left || !up) g = M.on(e, pos + k * look, M.lane(e, k)); else g = M.on(up[0], up[1] > 0 ? look - left : up[0].L - look + left, M.lane(up[0], up[1]));
    const an = W.norm(Math.atan2(g.y - s.y, g.x - s.x) - s.h), d = hy(g.x - s.x, g.y - s.y); s.steerT = Math.max(-1, Math.min(1, Math.atan(2 * v.wb * Math.sin(an) / d) / (v.max * Math.PI / 180))); const bend = Math.abs(s.steerT), want = Math.min(8, 2.2 + 7 * (1 - Math.min(1, bend * 2.4)), left < 25 ? 3.4 + left * 0.18 : 99); 
    if (s.gear !== 'D') { s.brake = 1; V.gear ? V.gear(s, 'D') : s.gear = 'D'; } else { const er = want - s.v; s.gas = Math.max(0, Math.min(0.8, er * 0.4 + (Math.max(0, M.grade(s.x, s.y)[0] * Math.cos(s.h) + M.grade(s.x, s.y)[1] * Math.sin(s.h)) * 4))); s.brake = er < -0.3 ? Math.min(0.8, -er * 0.4) : 0; } V.tick(r, 1 / 60); stuck = s.v < 0.1 ? stuck + 1 / 60 : 0; if (stuck > 6) throw Error('stuck at ' + [s.x, s.y, e.name, e.n, k, s.gear, s.gas].join()); }
  return { r, been };
}
test('the academy car drives through the streets, corner after corner', () => { W.SPOTS.forEach(q => { const o = follow(q.id, 'BA', 150); assert.ok(o.r.s.odo > 350, q.id + ' ' + o.r.s.odo); assert.ok(!o.r.last['note.crash'], q.id + ' hit something'); console.log(q.id, Math.round(o.r.s.odo) + ' m', o.been.size + ' roads', o.r.m.names + ' names', Object.keys(o.r.last).join()); }); });
test('a house stops the car and the drive goes on', () => { const r = W.run('free-kimi', 'BA', { ready: true }), s = r.s, h = M.around(s.x, s.y, 60).solid.find(z => z.length > 4), c = h[0], a = Math.atan2(c[1] - s.y, c[0] - s.x); s.h = a; s.x = c[0] - Math.cos(a) * 9; s.y = c[1] - Math.sin(a) * 9; s.hand = 0; s.gear = 'D'; s.v = 5; for (let i = 0; i < 300; i++) V.tick(r, 1 / 60); assert.ok(r.last['note.crash'] != null || r.last['note.wall'] != null); assert.ok(!r.done); });

/* the officers and the lights: order.test.js */

/* the others on the road */
const TR = require(A + '/traffic.js'), lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647;
function town(spot, secs, each, o) { const r = W.run('free-' + spot, 'BA', Object.assign({ ready: true, traffic: 3, rand: lcg(77) }, o)); for (let i = 0; i < secs * 60; i++) { V.tick(r, 1 / 60); if (i % 10 === 0) each(r, r.c.traf ? r.c.traf.list : [], i / 60); } return r; }
const over = (a, b, m) => { for (let z = 0; z <= a.b.l; z += 0.4) { const x = a.b.ax + a.b.c * z, y = a.b.ay + a.b.s * z, t = Math.max(0, Math.min(b.b.l, (x - b.b.ax) * b.b.c + (y - b.b.ay) * b.b.s)); if (hy(x - b.b.ax - b.b.c * t, y - b.b.ay - b.b.s * t) < a.b.hw + b.b.hw - m) return true; } return false; };
test('the traffic moves on the roads, keeps right, and seldom touches', () => {
  let hits = new Set(), v = 0, n = 0, off = 0, left = 0, seen = new Set(); ['pol', 'gish', 'kimi'].forEach(p => town(p, 60, (r, l) => l.forEach((a, i) => { seen.add(p + a.id); v += a.v; n++; const q = M.nearest(a.b.mx, a.b.my, a.h); if (!q || q.off > q.e.w / 2 + 0.6) off++; if (q && !q.e.ow && !a.pass && !a.o && q.s > 16 && q.s < q.e.L - 16 && q.d * Math.cos(a.h - q.h) < 0) left++; for (let j = i + 1; j < l.length; j++) if (hy(a.b.mx - l[j].b.mx, a.b.my - l[j].b.my) < 9 && over(a, l[j], 0.15)) hits.add(p + a.id + '/' + l[j].id); })));
  assert.ok(seen.size > 80, 'vehicles ' + seen.size); assert.ok(v / n * 3.6 > 15, 'mean speed ' + v / n * 3.6); assert.ok(off / n < 0.03, 'off the road ' + off / n); assert.ok(left / n < 0.01, 'on the left ' + left / n); assert.ok(hits.size <= 1, [...hits].join());
});
test('they stop behind a learner who stands still, and pass when the other side is free', () => { let near = 99, passed = 0; const r = town('gish', 100, (q, l) => l.forEach(a => { near = Math.min(near, over({ b: a.b }, { b: { ax: q.s.x - 0.2 * Math.cos(q.s.h), ay: q.s.y - 0.2 * Math.sin(q.s.h), c: Math.cos(q.s.h), s: Math.sin(q.s.h), l: 3, hw: 0.915 } }, 0.05) ? 0 : 1); if (a.pass) passed++; })); assert.equal(near, 1, 'the learner was hit'); assert.ok(passed > 0, 'nobody passed'); assert.ok(!r.last['note.crash']); });
test('the number of vehicles follows the choice, none means none', () => { [0, 1, 2, 3].forEach(k => { const r = town('kcc', 3, () => 0, { traffic: k }); const n = r.c.traf ? r.c.traf.list.length : 0; assert.ok(k ? n >= TR.LEVELS[k] - 2 && n <= TR.LEVELS[k] : n === 0, k + ': ' + n); }); });
test('ordinary buildings: whole bays, the same house every time, known cells, rectangles that hold the outline', () => {
  const B = require(A + '/houses.js'); [0.5, 1.8].forEach(l => assert.equal(B.bays(l), 0)); for (let l = 1.9; l < 90; l += 0.7) { const n = B.bays(l), w = l / n; assert.ok(n >= 1 && w > 1.8 && w < 4.9, l + ' ' + w); }
  const a = B.dice(12.5, -340.2), b = B.dice(12.5, -340.2), c = B.dice(19, -340.2), l = [a(), a(), a()]; assert.deepEqual(l, [b(), b(), b()]); assert.notDeepEqual(l, [c(), c(), c()]); l.forEach(x => assert.ok(x >= 0 && x < 1));
  Object.values(B.KIT).forEach(k => [...k.u, ...k.g, ...k.s, ...k.d, k.b].forEach(n => assert.ok(n >= 0 && n < B.CELLS || n >= 100 && n < 100 + B.CELLS2))); const seen = {}; for (let i = 0; i < M.count; i += 5) M.tile(i).b.forEach(q => { const [r, s] = B.boxed(q.p); let g = 0; q.p.forEach((p, j) => { const n = q.p[(j + 1) % q.p.length]; g += p[0] * n[1] - n[0] * p[1]; }); if (r) assert.ok(s > Math.abs(g / 2) - 0.1); const k = B.kind(q, Math.abs(g / 2), 8, true, B.dice(q.p[0][0], q.p[0][1])); assert.ok(B.KIT[k]); seen[k] = 1; }); assert.ok(Object.keys(seen).length > 7);
});

/* people on foot */
const zeb = (kind, seed = 77) => {                                                      /* 'wait': stop before the crossing while somebody is there; 'push': drive on */
  const r = W.run('free-zeb', 'BA', { ready: true, traffic: 3, rand: lcg(seed) }), s = r.s, F = r.c.walk, z = F.zebras[7], v = V.VEH[s.type], a = M.on(z.e, z.s - (kind === 'wait' ? 30 : 16), 1.95); s.x = a.x; s.y = a.y; s.h = a.h; s.hand = 0; s.gear = 'D'; let hit = 99, on = false, went = 0;
  for (let i = 0; i < 60 * 120 && !on; i++) { s.brake = 1; V.tick(r, 1 / 60); on = z.cross > 0; }
  if (kind === 'push') s.v = 6;                                              /* comes at speed while somebody has just stepped out */
  for (let i = 0; i < 60 * 60; i++) { const g = F.gap(z, s, v.L - v.ro, v.ro), busy = z.cross || z.want, want = kind === 'wait' && busy && g != null && g > -0.2 ? Math.max(0, Math.min(6, (g - 1.6) * 0.7)) : 6; s.steerT = 0; s.gas = s.v < want ? 0.4 : 0; s.brake = s.v > want + 0.2 || want === 0 ? 0.7 : 0; V.tick(r, 1 / 60);
    F.list.forEach(q => { const c = Math.cos(s.h), n = Math.sin(s.h), al = (q.x - s.x) * c + (q.y - s.y) * n, la = Math.abs(-(q.x - s.x) * n + (q.y - s.y) * c); if (al > -v.ro && al < v.L - v.ro) hit = Math.min(hit, la - v.W / 2); }); if (g == null || g < -7) { if (went++ > 20) break; } }
  return { r, on, hit };
};
test('who waits for the people is praised, who drives on is told, and nobody is run over', () => {
  const a = zeb('wait'), b = zeb('push'); assert.ok(a.on && b.on); assert.ok(a.r.last['note.zeb_see'] != null); assert.ok(b.r.m.foot.bad >= 1, 'driving on was not noticed'); assert.ok(a.hit > 0 && b.hit > -0.05, a.hit + ' ' + b.hit);
  /* who gives way is never blamed, whatever the people do; praised is only who had to stand (somebody may be over before he is there) */
  let ok = 0; for (let n = 1; n <= 12; n++) { const c = zeb('wait', n * 7); assert.ok(c.on); assert.equal(c.r.m.foot.bad, 0, 'blamed for giving way, run ' + n); assert.ok(c.hit > 0); if (c.r.m.foot.ok) ok++; } assert.ok(ok >= 6, 'praised ' + ok);
});
test('people keep to the footpath, cross only at a crossing, and the traffic does not touch them', () => {
  let crossed = 0, was = {}, bad = [], street = 0, n = 0; town('zeb', 70, (r, l) => r.c.walk.list.forEach(q => { n++; if (was[q.id] === 'cross' && q.st === 'walk') crossed++; was[q.id] = q.st; const e = M.nearest(q.x, q.y); if (q.st !== 'cross' && q.st !== 'back' && e && e.off < e.e.w / 2 - 0.4) street++; l.forEach(a => { const t = Math.max(0, Math.min(a.b.l, (q.x - a.b.ax) * a.b.c + (q.y - a.b.ay) * a.b.s)); if (hy(q.x - a.b.ax - a.b.c * t, q.y - a.b.ay - a.b.s * t) < a.b.hw) bad.push(q.id + '/' + a.id); }); }));
  assert.ok(crossed > 10, 'crossed ' + crossed); assert.ok(street / n < 0.01, 'in the street ' + street / n); assert.deepEqual([...new Set(bad)], []);
});
test('the small map turns with the vehicle: what is ahead lies above it, what is on the right lies on the right', () => {
  const s = { x: 40, y: -60 }; for (const h of [0, 0.8, 1.57, 3, -2.2]) { s.h = h; const arcs = [], g = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'arc' ? (x, y) => arcs.push([x, y]) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
    const c = Math.cos(h), n = Math.sin(h); W.paint(g, 260, 260, s, 1, null, [{ x: s.x + 50 * c, y: s.y + 50 * n }, { x: s.x - 50 * n, y: s.y + 50 * c }]); const at = [130, 260 * 0.66];
    assert.ok(arcs.some(a => hy(a[0] - at[0], a[1] - at[1] + 50) < 0.01), 'ahead ' + h); assert.ok(arcs.some(a => hy(a[0] - at[0] - 50, a[1] - at[1]) < 0.01), 'right ' + h); }
});
