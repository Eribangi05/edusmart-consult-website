/* who orders a junction of the Kigali drive: the officers and the traffic lights */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), OR = require(A + '/order.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const M = require('./_map.js').town('kigali');
const hy = Math.hypot, lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, L = OR.lights(M), Z = JSON.parse(fs.readFileSync(A + '/data/academy.json', 'utf8'));
/* a place on a leg, z metres before the junction, in the right lane, looking at it */
const on = (l, z) => { const a = M.on(l.e, l.k > 0 ? l.e.L - z : z, l.k * Math.abs(M.lane(l.e, l.k))); return { x: a.x, y: a.y, h: a.h + (l.k < 0 ? Math.PI : 0) }; };
const nose = (P, s) => hy(P.x - s.x, P.y - s.y) - 3.2;
/* a drive with one other car that stands at the junction and wants to cross (or nobody). With this row of random numbers the officer first lets the other one go */
function stage(P, leg, z, other) {
  const r = W.run('free-pol', 'BA', { ready: true, easy: true, traffic: 1, rand: lcg(1), at: on(leg, z) }), T = r.c.traf; T.list.length = 0; T.step = () => { }; r.c.walk.list.length = 0; r.c.walk.step = () => { };
  if (other) { const q = on(other, P.line + 4), c = Math.cos(q.h), s = Math.sin(q.h); T.list.push({ id: 1, k: 'car', h: q.h, x: q.x, y: q.y, v: 0, veh: V.VEH[V.OF.BA], far: 99, ev: [{ P, leg: other }], b: { mx: q.x, my: q.y, ax: q.x - c, ay: q.y - s, c, s, l: 2, hw: 0.9, h: q.h, v: 0 } }); }
  r.s.hand = 0; r.s.gear = 'D'; return r;
}
function drive(r, want, l) { const s = r.s; s.steerT = 0; if (l) { const q = r.m.at, z = Math.max(0, (l.k > 0 ? l.e.L - q.s : q.s) - 6), a = on(l, z); if (q.e === l.e && z > 0) s.steerT = Math.max(-1, Math.min(1, W.norm(Math.atan2(a.y - s.y, a.x - s.x) - s.h) * 1.6)); } s.gas = s.v < want ? 0.35 : 0; s.brake = s.v > want + 0.2 || want === 0 ? 0.6 : 0; V.tick(r, 1 / 60); }
const P2 = W.posts()[2], main = P2.legs.find(l => l.g === 0 && l.into && l.e.L > 60), cross = P2.legs.find(l => l.g === 1 && l.into), away = l => Math.cos(P2.men[0].h - Math.atan2(l.y - P2.men[0].y, l.x - P2.men[0].x));

test('officers stand at real junctions; at the busy ones a second one stands on the footpath, off the road and out of the walls', () => {
  assert.equal(W.posts().filter(P => M.own.includes(M.at(P.x, P.y))).length, 12); W.posts().forEach(P => { assert.ok(M.nodes[P.node].e.length >= 3); assert.ok(P.legs.some(l => l.g === 0) && P.legs.some(l => l.g === 1)); });
  const r = W.run('free-pol', 'BA', { ready: true }), all = W.posts().filter(P => M.own.includes(M.at(P.x, P.y))).map(P => { r.s.x = P.x; r.s.y = P.y; r.c.enlist(); return P; }), two = all.filter(P => P.men.length === 2); assert.ok(two.length >= 5, 'with two: ' + two.length); two.forEach(P => { const w = P.men[1], q = M.nearest(w.x, w.y); assert.ok(q.off > q.e.w / 2 + 0.5); assert.notEqual(P.men[0].cop, w.cop); }); assert.ok(r.c.guards.length >= 1 && r.c.guards.length < L.length, 'only those near are there');
});
test('with nobody on the road the officer gives no order: he rests, looks round and walks a little', () => {
  const r = stage(P2, main, 25); r.s.x += 100; r.s.y += 100; const o = P2.men[0], acts = new Set(); let blew = 0, far = 0; const hs = new Set(); for (let i = 0; i < 60 * 55; i++) { V.tick(r, 1 / 60); if (i < 60) continue; acts.add(o.act); if (r.blow) blew++; far = Math.max(far, hy(o.px, o.py)); hs.add(Math.round(o.h)); } assert.deepEqual([...acts], ['stand']); assert.equal(blew, 0); assert.ok(far > 0.8 && far < 4, 'walked ' + far); assert.ok(hs.size > 1); assert.equal(P2.now.g, null);
});
test('one car alone is let through at once, and the officer turns to its driver', () => {
  const r = stage(P2, main, 40), o = P2.men[0]; let beck = 0, n = 0, worst = 1, prev = 99; for (let i = 0; i < 60 * 9; i++) { drive(r, 6); const f = nose(P2, r.s); if (f > prev + 0.01) break; prev = f; if (i > 240 && f > 9) { n++; assert.equal(P2.now.g, 0); if (o.act === 'beckon') beck++; worst = Math.min(worst, away(r.s)); } } assert.ok(n > 60 && beck > 30, n + ' ' + beck); assert.ok(worst > 0.5, 'turned away ' + worst); assert.equal(r.m.cop.bad, 0); assert.ok(!r.last['note.crash']);
});
test('two that want the same place: one is stopped with a long whistle, the other goes; waiting is praised', () => {
  const r = stage(P2, main, 34, cross), o = P2.men[0], blows = []; let arms = 0, wrong = 0, seen = 0; for (let i = 0; i < 60 * 30 && !r.m.cop.ok; i++) {
    const f = nose(P2, r.s), go = P2.now.g === 0; drive(r, go ? 5 : Math.max(0, Math.min(5, (f - P2.line - 1.5) * 0.7))); if (r.blow) blows.push(r.blow.k); if (P2.now.g === 0) r.c.traf.list.length = 0;
    if ((o.act === 'arms' || o.act === 'wave') && P2.now.t > 2) { arms++; if (away(r.s) < 0.8) wrong++; if (Math.abs(Math.sin(o.h - cross.h)) < 0.8) wrong++; } if (r.m.sig === 'stop') seen++; }
  assert.ok(seen > 60, 'stopped ' + seen); assert.ok(arms > 60); assert.equal(wrong, 0, 'arms or chest the wrong way'); assert.equal(r.m.cop.ok, 1); assert.equal(r.m.cop.bad, 0); assert.ok(blows.includes('stop') && blows.includes('go'), blows.join()); assert.ok(blows.length <= 5, blows.join()); assert.ok(r.last['note.cop_ok'] != null); assert.ok(!r.last['note.crash']);
});
test('driving through a stop is told once', () => { const r = stage(P2, main, 34, cross); for (let i = 0; i < 60 * 9 && !r.m.cop.bad; i++) drive(r, 5); assert.equal(r.m.cop.bad, 1); assert.ok(r.last['note.cop_bad'] != null); assert.ok(!r.last['note.crash']); });
test('the officer steps aside for a car that comes straight on, and goes back', () => { const l = P2.legs[0], r = W.run('free-pol', 'BA', { ready: true, at: { x: P2.x - Math.cos(l.h) * 16, y: P2.y - Math.sin(l.h) * 16, h: l.h } }), s = r.s, o = P2.men[0]; s.hand = 0; s.gear = 'D'; let far = 0; for (let i = 0; i < 60 * 7; i++) { s.gas = s.v < 4 ? 0.4 : 0; V.tick(r, 1 / 60); far = Math.max(far, hy(o.px, o.py)); } assert.ok(far > 1.5, 'moved ' + far); assert.ok(!r.last['note.crash']); for (let i = 0; i < 60 * 8; i++) V.tick(r, 1 / 60); assert.ok(hy(o.px, o.py) < 2.6); });
test('on an empty road the two officers change places now and then', () => { const r = stage(P2, main, 25); r.s.x += 100; r.s.y += 100; const a = P2.men[0]; let i = 0; for (; i < 60 * 120 && P2.men[0] === a; i++) V.tick(r, 1 / 60); assert.notEqual(P2.men[0], a); for (i = 0; i < 60 * 25; i++) V.tick(r, 1 / 60); assert.ok(hy(P2.men[0].x - P2.x, P2.men[0].y - P2.y) < 4); assert.ok(hy(a.x - P2.x, a.y - P2.y) > 4); });

test('lights stand at Kimihurura, Gishushu, Giporoso, Remera and Kacyiru; each says how we know of it', () => { assert.deepEqual(L.slice(0, 5).map(P => P.id), ['kabindi', 'gishushu', 'giporoso', 'remera', 'kacyiru']); L.forEach(P => { assert.ok(['map', 'news', 'train'].includes(P.src)); const into = P.legs.filter(l => l.into); if (P.id !== 'kicukiro') assert.ok(into.some(l => l.g === 0) && into.some(l => l.g === 1), P.id);      /* there only one road enters */
  assert.ok(!W.posts().some(q => P.nodes.includes(q.node)), P.id + ' also has an officer who directs'); assert.equal(OR.posts(M, P).length, into.length); OR.posts(M, P).forEach(q => { const n = M.nearest(q.x, q.y); assert.ok(n.off > n.e.w / 2 + 0.3, P.id + ' post on the road'); }); }); });
test('green, amber, red in turn; never green for both; the seconds count down', () => { L.forEach(P => { const seen = new Set(); let was = null; for (let t = 0; t < 90; t += 0.05) { const o = OR.lamp(P, t), a = OR.shows(o, 0), z = OR.shows(o, 1); assert.ok(a === 'red' || z === 'red'); seen.add(a + z); if (was) [0, 1].forEach(g => { const p = OR.shows(was, g), q = OR.shows(o, g); if (p !== q) assert.equal(p + q, p === 'green' ? 'greenamber' : p === 'amber' ? 'amberred' : 'redgreen'); else assert.ok(o.to[g] < was.to[g]); }); was = o; } assert.equal(seen.size, 5); }); });
test('the other cars stop at red and go at green, and nobody drives over an officer’s stop', () => {
  let pass = 0; const bad = []; [...L, P2, W.posts()[0], W.posts()[4]].forEach(P => { const l0 = P.legs.filter(l => l.into).sort((a, b) => b.e.L - a.e.L)[0], r = W.run('free-pol', 'BA', { ready: true, traffic: 3, rand: lcg(77), at: on(l0, Math.min(75, l0.e.L * 0.7)) });
    for (let i = 0; i < 100 * 60; i++) { V.tick(r, 1 / 60); if (i % 3) continue; const z = W.signal(P, r.t); r.c.traf.list.forEach(a => { const e = a.ev[0], key = e && e.P === P && e.leg ? e : null; if (a.was_ && a.was_ !== key) a.was_ = null; if (!key) return; const f = a.veh.L - a.veh.ro, d = e.stop - a.d - f; if (a.was_ && a.wd > 0 && d <= 0) { pass++; if (z.g !== null && z.g !== e.leg.g && z.am !== e.leg.g && z.t > 1.2) bad.push((P.id || P.i) + ' car ' + a.id); } a.was_ = key; a.wd = d; }); } });
  assert.ok(pass >= 40, 'passed ' + pass); assert.deepEqual(bad, []);
});
function red(P, how) {                                                       /* the learner at a light: 'wait' for green, or drive on at red */
  const l = P.legs.filter(q => q.into && q.e.L > 50)[0], r = stage(P, l, 28), s = r.s, line = l.line; while (OR.shows(OR.lamp(P, r.t), l.g) !== 'red' || OR.lamp(P, r.t).to[l.g] < 12) r.t += 0.5;
  for (let i = 0; i < 60 * 45; i++) { const q = r.m.at, f = (l.k > 0 ? l.e.L - q.s : q.s) - 2 - line, c = OR.shows(OR.lamp(P, r.t), l.g); drive(r, how === 'wait' && c !== 'green' && f > -1 ? Math.max(0, Math.min(6, (f - 1.2) * 0.7)) : 6, l); if (r.m.light_.ok + r.m.light_.bad) break; } return r;
}
test('waiting at red and going at green is praised; driving on at red is told', () => { L.slice(0, 4).forEach(P => { const a = red(P, 'wait'), z = red(P, 'go'); assert.deepEqual(a.m.light_, { ok: 1, bad: 0 }, P.id); assert.deepEqual(z.m.light_, { ok: 0, bad: 1 }, P.id); assert.ok(z.last['note.light_bad'] != null); }); });
test('every word about the lights is there in three languages', () => { ['red', 'amber', 'green', 'ok', 'bad'].forEach(k => { const t = Z.train['note.light_' + k]; assert.ok(t && t.length === 3 && t.every(x => x.length > 5), k); }); });
