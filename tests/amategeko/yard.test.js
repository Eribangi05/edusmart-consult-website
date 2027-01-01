/* The whole examination as one drive, without a browser: every stage in its place, the ways between them, one vehicle, no stop. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), Y = require(A + '/yard.js'), B = require(A + '/busanza.js'), X = JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')); V.use(X);
/* drives from the first stage to the last; f(run, i, link) may meddle */
function drive(cat, f) {
  const y = Y.build(cat), s = V.run(y.st[0].id, cat, { ready: true }).s, faults = [], o = { rnd: 0.9 }; let i = 0, way = false, r = V.begin(y.st[0].c, s, o), p = V.Pilot(r), time = 0, bumps = 0;
  for (let n = 0; n < 60 * 700; n++) {
    p.step(1 / 60); if (f) f(r, i, way); V.tick(r, 1 / 60); bumps += s.ev.filter((e) => /wall|cone/.test(e)).length; if (!r.done) continue;
    time += r.t; faults.push(...r.faults.map((q) => q.id)); if (r.faults.some((q) => q.id === 'c.skip' || q.id === 'c.crash') || !way && i === y.st.length - 1) return { y, faults, time, i, way, bumps };
    if (!way) { Object.assign(s, Y.pose(s, y.st[i].T, null)); r = V.begin(Y.link(y, i), s, o); } else { i++; Object.assign(s, Y.pose(s, null, y.st[i].T)); r = V.begin(y.st[i].c, s, o); }
    way = !way; p = V.Pilot(r, Math.abs(s.v) > 0.5);
  }
  return { y, faults, time, i, way, bumps, late: true };
}
for (const cat of Object.keys(X.cats)) test('from START to FINISH in one drive, in the official order, inside the official time: ' + cat, () => {
  const d = drive(cat); assert.deepEqual(d.y.st.map((q) => q.id), X.cats[cat].parts); assert.ok(!d.late); assert.deepEqual(d.faults, []); assert.equal(d.bumps, 0); assert.equal(d.i, X.cats[cat].parts.length - 1); assert.ok(d.time < X.cats[cat].time, d.time + ' s');
});
test('the stages keep the sizes of the booklet and do not lie on each other', () => {
  for (const cat of ['A', 'B', 'D1']) { const y = Y.build(cat); y.st.forEach((q) => { const one = V.course(q.id, cat); if (q.id !== "finish") assert.deepEqual(q.c.bars, one.bars); assert.deepEqual(q.c.zone, one.zone); });
    const pts = (q) => q.c.lines.flatMap((l) => l.p.map((p) => Y.out(q.T, p))), box = (l) => [0, 1].flatMap((k) => [Math.min(...l.map((p) => p[k])), Math.max(...l.map((p) => p[k]))]);
    const b = y.st.map((q) => box(pts(q))); for (let i = 0; i < b.length; i++) for (let j = i + 2; j < b.length; j++) assert.ok(b[i][1] < b[j][0] || b[j][1] < b[i][0] || b[i][3] < b[j][2] || b[j][3] < b[i][2], cat + ' ' + y.st[i].id + ' on ' + y.st[j].id); }
});
test('the officer never stands where a vehicle drives', () => {
  for (const cat of Object.keys(X.cats)) { let near = 99, y = null; drive(cat, (r, i, way) => { y = y || Y.build(cat); const T = y.st[i].T, q = r.s, K = V.VEH[V.OF[cat]] || q.v_ || { wb: 2.5 }, m = [q.x + Math.cos(q.h) * K.wb / 2, q.y + Math.sin(q.h) * K.wb / 2], p = way ? m : Y.out(T, m); for (const o of y.spots) near = Math.min(near, Math.hypot(o[0] - p[0], o[1] - p[1])); }); assert.ok(near > (cat === 'A' ? 1.4 : 2.2), cat + ' ' + near); assert.equal(y.spots.length, 6, 'four in the examination, two for practice'); }
});
test('between two stages: driving past the next one is a skipped part, too fast is still a mistake', () => {
  const y = Y.build('B'), B = y.st[1], s = V.make('car', { on: true, belt: true, hand: 0, clutch: 1 }), r = V.begin(Y.link(y, 0), s, {}); Object.assign(s, Y.pose({ x: B.c.start.x + 30, y: 8, h: 0 }, B.T, null), { v: 3 }); y.solid.length = 0; r.c.solid = null; r.c.kerbs = null; V.tick(r, 1 / 60); assert.ok(r.done && r.faults.some((f) => f.id === 'c.skip'));
  const q = V.begin(Y.link(y, 0), V.make('car', { on: true, belt: true, hand: 0, clutch: 1, v: 7, x: 18 }), {}); V.tick(q, 1 / 60); assert.ok(q.faults.some((f) => f.id === 'c.speed'));
});
