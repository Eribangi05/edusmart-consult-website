/* The vehicles to choose and the switches inside them, without a browser. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), C = require(A + '/cabin.js'), Y = require(A + '/yard.js');
V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8'))); require(A + '/busanza.js');
const full3 = (a) => Array.isArray(a) && a.length === 3 && a.every((x) => x && x.trim()), held = (r, secs, f) => { for (let i = 0; i < secs * 60 && !r.done; i++) { f(r.s, i / 60); V.tick(r, 1 / 60); } };
const nodes = (f) => { const b = fs.readFileSync(`${A}/assets/models/${f}.glb`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes.map((n) => n.name); };
test('every vehicle has its own engine, size, picture and model; wheels turn, and nothing is a copy of the saloon', () => {
  for (const cat of ['B', 'BA']) for (const id of C.LIST[cat]) {
    const v = V.VEH[id], b = C.base(id), k = C.KINDS[b]; assert.ok(v && full3(k.t) && full3(k.d), id); assert.equal(!!v.auto, cat === 'BA', id); assert.ok(fs.statSync(`${A}/assets/models/view-${b}.webp`).size > 9000);
    if (b !== 'car') { const n = nodes(v.body); for (const p of ['body', 'wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) assert.ok(n.includes(p), id + ' ' + p); assert.notEqual(v.m, V.VEH.car.m); assert.notEqual(v.L, V.VEH.car.L); }
  }
  assert.equal(C.choose('B', 'jeep'), true); assert.equal(V.OF.B, 'jeep'); C.choose('B', 'nonsense'); assert.equal(V.OF.B, 'car');
});
for (const [cat, id] of [['B', 'jeep'], ['B', 'hatch'], ['BA', 'jeepA'], ['BA', 'hatchA']]) test('the whole examination can be driven without a mistake in: ' + id, () => {
  C.choose(cat, id); try {
    const y = Y.build(cat), s = V.run(y.st[0].id, cat, { ready: true }).s, o = { rnd: 0.9 }; let way = false, i = 0, r = V.begin(y.st[0].c, s, o), p = V.Pilot(r), ended = false;
    for (let n = 0; n < 60 * 700; n++) { p.step(1 / 60); V.tick(r, 1 / 60); if (!r.done) continue; assert.deepEqual(r.faults.map((q) => q.id), [], (way ? 'way after ' : '') + y.st[i].id); if (!way && i === y.st.length - 1) { ended = true; break; }
      if (!way) { Object.assign(s, Y.pose(s, y.st[i].T, null)); r = V.begin(Y.link(y, i), s, o); } else { i++; Object.assign(s, Y.pose(s, null, y.st[i].T)); r = V.begin(y.st[i].c, s, o); } way = !way; p = V.Pilot(r, Math.abs(s.v) > 0.5); }
    assert.ok(ended);
  } finally { C.choose(cat, ''); }
});
test('the pickup is kept off the ground: it is longer than the bays allow for', () => { assert.equal(C.onGround('B', 'pickup'), false); assert.equal(C.onGround('BA', 'pickupA'), false); assert.ok(C.onGround('B', 'jeep') && C.onGround('BA', 'hatchA')); });
test('low range: slower in first gear and stronger on a hill; only at a standstill and out of gear', () => {
  C.choose('B', 'jeep'); try {
    const c = C.make(), v = V.VEH.jeep, roll = (rng, gas) => { const r = V.run('gears', 'B', { ready: true }), s = r.s; s.on = true; s.belt = true; s.hand = false; s.rng = rng; s.gear = 1; s.clutch = 1; held(r, 6, (q, t) => { q.clutch = Math.max(0, 1 - t / 2.5); q.gas = gas; }); return s; };
    const hi = roll(0, 0.15), lo = roll(1, 0.15); assert.ok(lo.v > 0.5 && hi.v > lo.v * 1.15, `${hi.v} ${lo.v}`); assert.equal(roll(0, 0).on, false, 'no gas in high range: the engine stops'); assert.equal(roll(1, 0).on, true, 'in low range it walks on by itself');
    assert.equal(C.turn(c, 'range', { on: true, v: 3, gear: 0, clutch: 0 }, v), 'moving'); assert.equal(C.turn(c, 'range', { on: true, v: 0, gear: 1, clutch: 0 }, v), 'gear'); const s = { on: true, v: 0, gear: 0, clutch: 0 }; assert.equal(C.turn(c, 'range', s, v), 'ok'); assert.equal(s.rng, 1); C.turn(c, 'range', s, v); assert.equal(s.rng, 0);
  } finally { C.choose('B', ''); }
});
test('each switch changes something, says what, and is in the model; the car offers only what it has', () => {
  assert.deepEqual(C.list(V.VEH.car), ['wiper', 'fog']); assert.deepEqual(C.list(V.VEH.moto), []);
  for (const [kind, many] of [['jeep', 14], ['hatch', 13], ['pickup', 14], ['hatchA', 13], ['pickupA', 14]]) { const v = V.VEH[kind], n = nodes(v.cab); assert.equal(C.list(v).length, many, kind); assert.equal(C.list(v).includes('range'), !!v.low4, kind);
  for (const k of C.list(v)) { assert.ok(n.includes(C.S[k].p), 'no part ' + C.S[k].p); assert.equal(C.touched(C.S[k].p), k); assert.ok(full3(C.S[k].t) && full3(C.USE[k]), k); const c = C.make(), s = { on: true, v: 0, gear: v.auto ? 'N' : 0, clutch: 0 }, first = C.word(c, k); assert.ok(full3(first)); assert.equal(C.turn(c, k, s, v), 'ok'); assert.notDeepEqual(C.word(c, k), first); for (let i = 1; i < C.size(k); i++) C.turn(c, k, s, v); assert.deepEqual(C.word(c, k), first, k + ' comes round again'); } }
  assert.equal(C.turn(C.make(), 'fan', { on: true, v: 0 }, V.VEH.car), 'none');
});
test('without the engine the electric things do not work, and they stop when it is switched off', () => {
  const v = V.VEH.jeep, c = C.make(), s = { on: false, v: 0, gear: 0, clutch: 0 }; for (const k of ['wiper', 'fan', 'ac', 'winL', 'winR', 'defrost']) assert.equal(C.turn(c, k, s, v), 'power', k); assert.equal(C.turn(c, 'light', s, v), 'ok'); assert.equal(C.turn(c, 'glove', s, v), 'ok');
  s.on = true; C.turn(c, 'wiper', s, v); C.turn(c, 'ac', s, v); assert.equal(c.fan, 1); s.on = false; C.step(c, s, 0.02); assert.deepEqual([c.wiper, c.ac, c.fan], [0, 0, 0]);
});
test('windows take time and stay where they are without power; the wipers sweep over and back, and end at rest', () => {
  const v = V.VEH.jeep, c = C.make(), s = { on: true, v: 0, gear: 0, clutch: 0 }, go = (t, f) => { for (let i = 0; i < t * 60; i++) { C.step(c, s, 1 / 60); if (f) f(); } };
  C.turn(c, 'winL', s, v); go(1); const half = c.m.winL; assert.ok(half > 0.3 && half < 0.6); s.on = false; go(2); assert.equal(c.m.winL, half); s.on = true; go(3); assert.equal(c.m.winL, 1);
  C.turn(c, 'wiper', s, v); let top = 0, turns = 0, up = false; go(6, () => { top = Math.max(top, c.sw); if (c.sw > 0.9) up = true; if (up && c.sw < 0.1) { turns++; up = false; } }); assert.ok(top > 0.99); assert.ok(turns >= 3 && turns <= 6, turns); C.turn(c, 'wiper', s, v); C.turn(c, 'wiper', s, v); go(3); assert.ok(c.sw < 0.01);
});
