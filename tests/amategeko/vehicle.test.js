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
  assert.equal(X.pass, 80); const ids = new Set();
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
