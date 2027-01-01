/* The road drive in the real app: the test from the preparation to the report, the replay, the demonstrations, the list of attempts. */
const test = require('node:test'), assert = require('node:assert/strict'), { signedUp, go } = require('./_app.js');
const A = (p, ...a) => p.evaluate((x) => { Academy.act(...x); }, a), open = async (o) => { const { c, p } = await signedUp(o); await go(p, 'academy'); await p.waitForFunction(() => Academy.ready()); return { c, p }; };
/* the learner prepares the car and drives as the instructor does; slip: a mistake put in on the way */
const roadTest = (p, cat, slip) => p.evaluate(async ([cat, slip]) => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms)), q = (k) => document.querySelector(k), said = []; Math.random = () => 0; Academy.act('begin', 'road', cat); await w(200); said.push(document.querySelector('#acad').className);
  for (const k of ['seat', 'mirror', 'belt', 'engine', 'look', 'finger']) { if (k === 'engine') Academy.probe().d.in.clutch = 1; q('.ac-prep [data-p="' + k + '"]').click(); await w(40); }
  const D = Academy.probe().d, pl = Road.Pilot(D.r); D.r.s.w = Math.max(D.r.s.w, 1);
  for (const t0 = Date.now(); Date.now() - t0 < 50000 && Academy.probe();) {
    if (D.sec) { D.in.brake = 1; D.in.clutch = 1; await w(300); if (!D.r.s.hand) q('.ac-tools [data-c=hand]').click(); if (D.r.s.on) q('.ac-tools [data-c=engine]').click(); await w(150); continue; }
    for (let i = 0; i < 200 && !D.r.done; i++) { pl.step(1 / 60); Vehicle.tick(D.r, 1 / 60); D.in.clutch = D.r.s.clutch; D.in.gas = 0; D.in.brake = D.r.s.brake; if (slip && D.r.m.s > 60) { D.r.fault(slip); slip = null; } } said.push(q('.ac-say p').textContent); await w(25); }
  await w(1700); return said;
}, [cat, slip]);
for (const cat of ['B', 'BA']) test('the road test, from the seat belt to the report, without a mistake: ' + cat, async () => {
  const { c, p } = await open(), said = await roadTest(p, cat), t = await p.innerText('#view'); assert.match(t, /You passed the practice examination/); assert.match(said.join(), /junction, turn right/); assert.match(said.join(), /junction, go straight on/); assert.match(said.join(), /parking area/); assert.match(said[0], /is-road/); assert.doesNotMatch(said[0], /is-tower/);
  const b = await p.evaluate(() => sess().sims); assert.deepEqual(b._d_t_road.last, [100, 100]); assert.equal(b._d_t_road.h.length, 1); assert.equal(b[`_d_${cat}_roadtown`].h[0][4], 2); assert.ok(b[`_d_${cat}_roadtown`].h[0][3] > 100); assert.ok(Object.keys(b).every((k) => /^\w{1,30}$/.test(k)));
  await A(p, 'page', 'road'); assert.match(await p.innerText('#view'), /Your last attempts/); assert.deepEqual(p.problems, []); await c.close();
});
test('one mistake on the road takes 5 marks off and still passes, as in the booklet; it is shown again with the traffic that was there', async () => {
  const { c, p } = await open(); await roadTest(p, 'B', 'r8'); assert.match(await p.innerText('#view'), /95%\s+You passed the practice examination/); assert.match(await p.innerText('#view'), /No indicator within 10 metres/);
  await A(p, 'replay', 0); await p.waitForFunction(() => { const d = Academy.probe() && Academy.probe().d; return d && d.rep && d.rep.now === 'r8'; }, null, { timeout: 40000 }); assert.ok(await p.evaluate(() => Academy.probe().d.rep.x.recs.some((q) => q[20] && q[20].length))); assert.deepEqual(p.problems, []); await c.close();
});
for (const flat of [false, true]) test('every route is shown by the instructor' + (flat ? ', also without WebGL' : ''), async () => {
  const { c, p } = await open(); if (flat) await p.evaluate(() => { Ground3D.off = true; });
  for (const [id, cat] of [['roadtown', 'D'], ['roadhome', 'BA'], ['roadrural', 'C']]) { await A(p, 'cat', cat); await A(p, 'drive', id, 'demo'); await p.waitForFunction(() => Academy.probe() && Academy.probe().r.s.v > 0.3, null, { timeout: 30000 }); await p.evaluate(() => { const D = Academy.probe().d; for (let i = 0; i < 60 * 45 && !D.r.done; i++) { D.pilot.step(1 / 60); Vehicle.tick(D.r, 1 / 60); } for (const k of [1, 2, 3, 4, 5, 0]) { D.cam = k; Academy.probe().g.set(D.cams[k]); } }); await p.waitForTimeout(500); assert.deepEqual(await p.evaluate(() => Academy.probe().r.faults), []); await p.evaluate(() => Academy.leave('x')); }
  assert.deepEqual(p.problems, []); await c.close();
});
test('teachers can give every category and the road; twelve attempts are kept, old progress stays', async () => {
  const { c, p } = await open(), l = await p.evaluate(() => Academy.list().map((x) => [x.id, x.title.rw && x.title.en && x.title.fr])); for (const k of ['_d_C_slope', '_d_D_round', '_d_D1_gears', '_d_B_roadtown', '_d_D1_roadrural', '_d_t_road']) assert.ok(l.some((x) => x[0] === k && x[1]), k); assert.ok(!l.some((x) => /_d_A_road/.test(x[0]))); assert.equal(new Set(l.map((x) => x[0])).size, l.length);
  const m = await p.evaluate(() => { const at = (t) => [t, 8, 10, 60, 0], one = { n: 9, t: 9, last: [8, 10], best: [10, 10], miss: ['r8'], h: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(at) }, two = { n: 9, t: 14, last: [9, 10], best: [9, 10], miss: [], h: [6, 7, 8, 9, 10, 11, 12, 13, 14].map(at) }; return Engine.mergeProgress({ sims: { _d_B_slope: one } }, { sims: { _d_B_slope: two, _d_B_start: { n: 1, t: 1, last: [5, 10], best: [5, 10] } } }, true).sims; });
  assert.deepEqual(m._d_B_slope.h.map((x) => x[0]), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]); assert.deepEqual(m._d_B_slope.best, [10, 10]); assert.deepEqual(m._d_B_start.last, [5, 10]); assert.deepEqual(p.problems, []); await c.close();
});
test('while watching, the card with pause and speed lies at the bottom, clear of the switches and the gears', async () => {
  for (const [w, h] of [[1366, 768], [1024, 768], [844, 390]]) {
    const { c, p } = await open({ viewport: { width: w, height: h } }); await A(p, 'cat', 'B'); await A(p, 'drive', 'roadrural', 'demo'); await p.waitForSelector('.ac-pl button'); await p.waitForTimeout(900);
    const q = await p.evaluate(() => { const r = (k) => { const e = document.querySelector(k).getBoundingClientRect(); return [e.left, e.top, e.right, e.bottom, getComputedStyle(document.querySelector(k)).visibility]; }; return { pl: r('.ac-pl'), t: r('.ac-tools'), g: r('.ac-gate'), h: innerHeight }; });
    assert.ok(q.h - q.pl[3] < 20, w + ': at the bottom ' + q.pl); assert.ok(q.pl[0] >= q.t[2] || q.t[4] === 'hidden', w + ': beside the switches'); assert.ok(q.pl[2] <= q.g[0], w + ': beside the gears'); assert.deepEqual(p.problems, []); await c.close();
  }
});
