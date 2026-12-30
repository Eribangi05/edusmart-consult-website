/* The driving academy without a browser: the vehicle, every part of the examination and the data. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), read = (f) => JSON.parse(fs.readFileSync(path.join(A, 'data', f), 'utf8'));
const X = read('practical-exam.json'), T = read('academy.json'), R = read('voice.json'); V.use(X);
const full = (t) => t && ['rw', 'en', 'fr'].every((l) => t[l] && t[l].trim()), full3 = (a) => Array.isArray(a) && a.length === 3 && a.every((x) => x && x.trim());

for (const cat of Object.keys(X.cats)) test('every part can be driven without a mistake, inside the official time: ' + cat, () => {
  const train = Object.keys(T.prog).includes(cat) ? T.prog[cat].x.filter((i) => i !== 'ctrl' && i !== 'prep') : []; let total = 0;
  for (const id of X.cats[cat].parts.concat(train)) {
    const r = V.run(id, cat, { ready: !(id === 'start' || id === 'eight') }), p = V.Pilot(r); let n = 0;
    while (!r.done && n++ < 9000) { p.step(1 / 60); V.tick(r, 1 / 60); }
    assert.ok(r.done, id + ' does not end'); assert.deepEqual(r.faults.map((f) => f.id), [], id); if (X.cats[cat].parts.includes(id)) total += r.t;
  }
  assert.ok(total < X.cats[cat].time, `${total} s of ${X.cats[cat].time}`);
});
const held = (r, secs, f) => { for (let i = 0; i < secs * 60 && !r.done; i++) { f(r.s, i / 60); V.tick(r, 1 / 60); } };
test('the learner is the driver: nothing moves by itself, a dropped clutch stalls, a slope rolls back', () => {
  const idle = V.run('zigzag', 'B', { ready: true }), x = idle.s.x; held(idle, 3, (s) => { s.clutch = 1; }); assert.ok(Math.abs(idle.s.x - x) < 0.05, 'moved alone');
  const drop = V.run('zigzag', 'B', { ready: true }); drop.s.hand = 0; drop.s.gear = 1; held(drop, 1, (s) => { s.clutch = 0; s.gas = 0; }); assert.equal(drop.s.on, false, 'should stall');
  const hill = V.run('hill', 'B', { ready: true }); hill.s.hand = 0; hill.s.x = 0; let back = 0; for (const at of [5, 8, 11, 14]) { const h = V.run('slope', 'B', { ready: true }); h.s.hand = 0; h.s.x = at; held(h, 1.5, (s) => { s.clutch = 1; s.brake = 0; }); if (h.s.v < -0.1) back++; } assert.ok(back > 0, 'never rolls back');
  const auto = V.run('zigzag', 'BA', { ready: true }); auto.s.hand = 0; auto.s.gear = 'D'; held(auto, 3, (s) => { s.brake = 0; s.gas = 0; }); assert.ok(auto.s.v > 0.3, 'an automatic creeps');
});
test('driving straight through the zigzag is noticed', () => {
  const r = V.run('zigzag', 'BA', { ready: true }); r.s.hand = 0; r.s.gear = 'D'; held(r, 40, (s) => { s.gas = 0.25; s.steerT = 0; }); assert.ok(r.faults.length > 0);
});
test('official text: three languages, a page of the booklet and a kind for every mistake', () => {
  assert.equal(X.pass, 100); assert.equal(X.passBook, 80); assert.ok(full(X.passNote)); const ids = new Set();
  for (const p of X.moto.concat(X.car)) {
    assert.ok(full(p.t), p.id); assert.ok(p.img.length && p.img.every((n) => n >= 1 && n <= 32 && fs.existsSync(`${A}/assets/practical/p${String(n).padStart(2, '0')}.png`)), p.id); for (const l of p.by ? Object.values(p.by) : [p.do]) assert.ok(l.length && l.every(full), p.id);
    for (const f of p.faults) { assert.ok(/^(fail|minus)$/.test(f.k) && /^(tech|police)$/.test(f.by) && full(f.t), f.id); assert.ok(!ids.has(f.id), 'twice: ' + f.id); ids.add(f.id); }
  }
  for (const f of X.motoAll.concat(X.carAll)) assert.ok(full(f.t) && f.k, f.id);
  assert.ok(X.notes.length >= 4);
});
test('every instruction is written in three languages; recordings that are listed exist', () => {
  for (const [k, v] of Object.entries(T.voice)) assert.ok(full3(v.t), k);
  for (const l of ['rw', 'en', 'fr']) for (const [k, f] of Object.entries(R[l])) { assert.ok(T.voice[k], k); assert.ok(fs.existsSync(`${A}/assets/voice/${f}`), f); }
  assert.ok(T.review); for (const q of T.quiz) assert.ok(q.img >= 1 && q.img <= 32);
});
/* what stands on the ground is solid */
const rolling = (id, cat, o) => { const r = V.run(id, cat, { ready: true }); Object.assign(r.s, { clutch: 0, gear: 1 }, o); r.s.w = Math.max(r.s.w, 90); return r; };
const go_ = (r, secs, f) => { const seen = []; for (let i = 0; i < secs * 60 && !r.done; i++) { if (f) f(r.s, i); V.tick(r, 1 / 60); seen.push(...r.s.ev); } return seen; };
test('the walls of the slope stop the vehicle: a touch is told, a hard blow is an accident', () => {
  for (const cat of ['B', 'BA', 'C', 'D1']) {
    const hard = rolling('slope', cat, { x: 3, v: 4, clutch: 1, gear: 0 }), w = hard.c.wall; go_(hard, 6, (s) => { s.steerT = s.steer = 1; if (s.v) s.v = 4; }); assert.ok(hard.done && hard.faults.some((f) => f.id === 'c.crash'), cat + ' crash'); assert.ok(V.body(hard.s).every((p) => p[0] < 0 || Math.abs(p[1]) <= w), cat + ' stays inside');
    const soft = rolling('slope', cat, { x: 3, v: 0.8, clutch: 1, gear: 0 }); const ev = go_(soft, 6, (s) => { s.steerT = s.steer = 1; s.v = s.v ? 0.8 : 0; if (soft.notes.length) s.brake = 1; }); assert.ok(ev.includes('hit.wall') && soft.notes.includes('note.wall') && !soft.faults.some((f) => f.id === 'c.crash'), cat + ' touch'); assert.equal(soft.s.v, 0);
  }
});
test('a kerb stops a slow tyre; with speed the vehicle climbs it and is shaken', () => {
  const at = (v, gas) => { const r = rolling('round', 'B', { x: V.part('round').size.lane - 3.3, y: 20, h: 0, v, clutch: 1, gear: 0 }); const ev = go_(r, 3, (s) => { s.gas = gas; if (!ev0(r)) s.v = v; }); return { r, ev }; }, ev0 = (r) => r.notes.includes('note.kerb');
  const slow = at(0.6, 0); assert.ok(slow.ev.includes('hit.kerb')); assert.equal(slow.r.s.v, 0); const fast = at(3, 0); assert.ok(fast.ev.includes('hit.kerb')); assert.ok(fast.r.s.x > slow.r.s.x + 1);
});
test('a cone falls when it is ridden over, once; the others stay up', () => {
  const r = rolling('mzig', 'A', { x: 1, v: 3, clutch: 1, gear: 0 }); go_(r, 1.6); assert.deepEqual(r.cones.map((c) => c.down), [1, 0, 0, 0]); assert.equal(r.faults.filter((f) => f.id === 'mzig.over').length, 1); assert.ok(r.cones[0].x > 5.1 && r.cones[0].k === 1);
});
test('the zigzag is painted lines, as in the booklet: nothing blocks the car, every line is counted', () => {
  const r = V.run('zigzag', 'B', { ready: true }); assert.ok(!r.c.walls); assert.equal(r.c.lines.filter((l) => l.f === 'zigzag.line').length, 6); Object.assign(r.s, { clutch: 1 }); const x = r.s.x; go_(r, 5, (s) => { s.v = 2.5; }); assert.ok(r.s.x > x + 10); assert.ok(r.faults.some((f) => f.id === 'zigzag.line'));
});
test('motorcycle: each brake works alone, the front one more, both together best', () => {
  const stop = (f, b) => { const s = V.make('moto', { on: true, v: 7, clutch: 1 }); let i = 0; for (; s.v > 0 && i < 1200; i++) { V.brakes(s, f, b); V.step(s, 1 / 60); } return s.odo; }, front = stop(1, 0), rear = stop(0, 1), both = stop(1, 1);
  assert.ok(both < front && front < rear, [both, front, rear].join()); assert.ok(both < 5, 'inside the stopping zone: ' + both); assert.ok(rear < 12);
});
test('the demonstration touches no wall and no cone, in every category', () => {
  for (const cat of Object.keys(X.cats)) for (const id of X.cats[cat].parts) { const r = V.run(id, cat, { ready: true, rnd: 0.4 }), p = V.Pilot(r); for (let i = 0; i < 24000 && !r.done; i++) { p.step(1 / 60); V.tick(r, 1 / 60); assert.ok(!r.s.ev.some((e) => /wall|cone/.test(e)), cat + id); } assert.ok(r.done, cat + id); }
});
