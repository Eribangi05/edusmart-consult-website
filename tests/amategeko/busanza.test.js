/* The examination ground as one place: every part and every way on the same land, the sizes of the booklet kept, the cameras for each moment. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), fs = require('fs');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), Y = require(A + '/yard.js'), B = require(A + '/busanza.js'), W = require(A + '/busanza-view.js'), X = JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8'));
V.use(X); const CATS = ['A', 'B', 'BA', 'C', 'D', 'D1'], hy = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const inside = (l, p) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };

test('one ground for every category: the same plan, the same islands, nothing beside it', () => {
  const P = B.plan(); for (const c of CATS) { const y = B.route(c); assert.equal(y.site, P); for (const q of y.st) assert.ok(P.stations.some((s) => s.T === q.T && s.id === q.id), c + q.id); }
  assert.ok(P.pad[2] - P.pad[0] > 180 && P.pad[3] - P.pad[1] > 120, 'large enough'); for (const q of P.islands) for (const p of q.p) assert.ok(p[0] >= P.pad[0] - 0.1 && p[0] <= P.pad[2] + 0.1 && p[1] >= P.pad[1] - 0.1 && p[1] <= P.pad[3] + 0.1, q.id);
});
test('the route of a category is unbroken, in the order of the booklet, and never crosses an island', () => {
  const P = B.plan(); for (const c of CATS) {
    const s = B.sheet(c), l = s.steps, m = l.filter((q) => q.kind === 'manoeuvre').map((q) => q.part); assert.deepEqual([...new Set(m)], X.cats[c].parts, c); assert.ok(l.every((q) => q.way.length > 1 && Number.isFinite(q.heading) && /forward|reverse/.test(q.move) && q.done));
    const y = B.route(c), t = W.parts(y); for (let i = 1; i < t.length; i++) assert.ok(hy(t[i - 1].p[t[i - 1].p.length - 1], t[i].p[0]) < 1.2, `${c}: a gap of ${hy(t[i - 1].p[t[i - 1].p.length - 1], t[i].p[0]).toFixed(1)} m at ${y.st[t[i].i].id}`);
    for (const w of y.ways) { w.p.forEach((p) => { for (const q of P.islands) assert.ok(!inside(q.p, p), `${c} over ${q.id} at ${p.map((v) => v.toFixed(1))}`); }); for (let i = 1; i < w.p.length; i++) assert.ok(hy(w.p[i], w.p[i - 1]) < 0.7); }
  }
});
test('the way of a category is realistic: long enough to be a drive, short enough for the time of the booklet', () => {
  const n = {}; for (const c of CATS) n[c] = W.metres(B.route(c)).all; for (const c of ['B', 'BA', 'C', 'D', 'D1']) assert.ok(n[c] > 700 && n[c] < 1400, c + ' ' + n[c]); assert.ok(n.A > 150 && n.A < 350, 'A ' + n.A); assert.ok(n.C > n.B, 'larger vehicles, larger ground');
});
test('posts, lamps, signs and houses stand on the islands or beside the ground, never on a lane', () => {
  const P = B.plan(), on = (q, m) => [[-m, -m], [m, -m], [m, m], [-m, m]].every((d) => P.islands.some((l) => inside(l.p, [q[0] + d[0], q[1] + d[1]])));
  for (const q of P.lamps) if (!q[3]) assert.ok(on(q, 0.3), 'lamp ' + q); for (const q of P.boxes) assert.ok(on(q, 0.25), 'box ' + q); for (const q of P.limits) assert.ok(on(q, 0.2), 'sign ' + q);
  for (const c of CATS) for (const q of B.route(c).spots) assert.ok(c === 'A' || on(q, 0.2), 'examiner ' + c + q);
});
test('single parts and practice exercises use the same ground and can be done there', () => {
  for (const c of CATS) { const y = B.route(c); for (const id of c === 'A' ? ['bite', 'stops', 'shift', 'bends'] : c === 'BA' ? ['creep', 'stops', 'bends', 'back', 'hill'] : ['bite', 'stops', 'shift', 'bends', 'back', 'hill']) {
    const q = B.spot(y, id), r = V.begin(q.c, V.run(id, c, { ready: true }).s, {}), p = V.Pilot(r); while (!r.done && r.t < 120) { p.step(1 / 60); V.tick(r, 1 / 60); const w = Y.out(q.T, [r.s.x, r.s.y]), b = y.pad; assert.ok(w[0] > b[0] && w[0] < b[2] && w[1] > b[1] && w[1] < b[3], c + id + ' leaves the ground'); }
    assert.ok(r.done, c + id); assert.deepEqual(r.faults.map((f) => f.id), [], c + id); } for (const q of y.st) assert.equal(B.spot(y, q.id), q); }
});
test('driving the wrong way or leaving the way is told, and does not count as arriving', () => {
  const y = B.route('B'), c = Y.link(y, 1), v = V.VEH.car, s = V.make('car', {}), said = [], r = V.begin(c, s, { onNote: (id) => said.push(id) }), w = y.ways[1].p; const at = (k, h) => { const p = c.path[0].p; Object.assign(s, { x: p[k][0], y: p[k][1], h: Math.atan2(p[k + 1][1] - p[k][1], p[k + 1][0] - p[k][0]) + (h || 0) }); c.check(r); };
  for (let k = 0; k < 90; k++) at(k); assert.equal(said.length, 0); for (let k = 90; k > 50; k--) at(k, Math.PI); assert.ok(said.includes('note.way')); assert.ok(!r.done && !r.there);
  const b = B.route('B'), l = Y.link(b, 1), z = V.begin(l, V.make('car', {}), {}), n = b.st[2], e = Y.out(n.T, [n.c.start.x + 1, n.c.start.y]); Object.assign(z.s, { x: e[0], y: e[1], h: n.T.a + n.c.start.h }); l.check(z); assert.ok(!z.there, 'a jump to the next part is not a drive'); assert.ok(v.wb > 2 && w.length > 50);
});
test('the view for each moment, and the plan of every category can be drawn', () => {
  const a = (o) => W.advise(Object.assign({ id: 'start', v: 2, t: 9, gear: 1 }, o)); assert.equal(a({}), 'driver'); assert.equal(a({ id: 'zigzag' }), 'high'); assert.equal(a({ id: 'tpark' }), 'high'); assert.equal(a({ id: 'tpark', gear: 'R' }), 'tail'); assert.equal(a({ id: 'finish', last: 1, v: 0 }), 'side'); assert.equal(a({ link: 1, id: 'zigzag' }), 'driver'); assert.equal(a({ demo: 1, link: 1, turn: 1 }), 'front'); assert.equal(a({ demo: 1, id: 'parallel', t: 1 }), 'profile'); assert.equal(a({ demo: 1, first: 1, t: 1 }), 'plan');
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); for (const c of CATS) { const f = W.paint(g, 800, 600, B.route(c), { route: 1, numbers: 1 }); assert.ok(f.k > 0); }
  assert.ok(W.turning([[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 4]], 0, 1.2)); assert.ok(!W.turning([...Array(40)].map((x, i) => [i, 0]), 0, 6));
});
