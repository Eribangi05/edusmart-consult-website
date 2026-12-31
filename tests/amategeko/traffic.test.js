/* the habits of the others: bus stops, passengers, lanes, horns, and no jam behind a learner who stands still */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), SP = require(A + '/shops.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647, hy = Math.hypot;
function town(spot, seed, secs, see, place) { const r = W.run('free-' + spot, 'BA', { ready: true, traffic: 3, rand: lcg(seed) }); if (place) place(r); for (let i = 0; i < secs * 60; i++) { V.tick(r, 1 / 60); if (i % 6 === 0) see(r.c.traf.list, r, i / 60); } return r; }

test('the bus stops of the map lie on the right side of a road that a bus may use', () => {
  const l = SP.halts(M); assert.ok(l.length > 15, l.length + ' stops'); l.forEach(h => { assert.ok(h.e.paved && !h.e.ring && !h.e.out && h.s > 0 && h.s < h.e.L); if (h.e.ow) assert.equal(h.k, 1); });
});
test('buses stop at the bus stops, others let somebody off at the side, and all drive on', () => {
  const at = {}, left = new Set(), l = SP.halts(M); let far = 0; [4, 7].forEach(n => { town('kcc', n, 150, list => list.forEach(a => {
    const k = n + '.' + a.id; if (a.halt) { if (!at[k]) { at[k] = a; const big = a.t === 'bus' || a.t === 'coaster'; if (big) { const d = Math.min(...l.map(h => { const p = M.on(h.e, h.s); return hy(p.x - a.x, p.y - a.y); })); far = Math.max(far, d); at[k].big_ = 1; } assert.ok(a.v < 0.2 && a.blR, 'stands with the right indicator on'); } } else if (at[k] && a.v > 3) left.add(k);
  })); });
  const all = Object.values(at); console.log(all.length, 'stopped,', all.filter(a => a.big_).length, 'buses, furthest from a stop', far.toFixed(1)); assert.ok(all.length > 5 && all.some(a => a.big_)); assert.ok(far < 9); assert.ok(left.size >= all.length - 4, left.size + ' drove on');
});
test('on two lanes one way they get past, they do not touch, and nobody waits for ever behind a learner who stands', () => {
  const I = require(A + '/impact.js'), past = new Set(); let on = 0, wait = 0; const B = z => { const g = I.of(z.t, z.veh); return { x: z.x + Math.cos(z.h) * g.mid, y: z.y + Math.sin(z.h) * g.mid, h: z.h, hl: g.hl, hw: g.hw }; };
  [1, 3, 5].forEach(n => town('kcc', n, 130, l => l.forEach((a, i) => { if (a.over && a.over.k !== 'cycle') past.add(n + '.' + a.id); wait = Math.max(wait, a.wait); for (let j = i + 1; j < l.length; j++) if (hy(a.b.mx - l[j].b.mx, a.b.my - l[j].b.my) < 12 && I.meet(B(a), B(l[j]))) on += 0.1; })));
  console.log(past.size, 'got past, touched for', on.toFixed(1), 's, longest wait', wait.toFixed(0)); assert.ok(past.size > 8); assert.ok(on < 3); assert.ok(wait < 45);
});
test('who is held up by the learner sounds the horn, a few times and not more', () => {
  let n = 0; const by = {}; [2, 9].forEach(seed => town('kcc', seed, 110, (l, r) => { if (r.honk) { n++; assert.ok(r.honk.vol > 0 && r.honk.vol <= 1); r.honk = null; } l.forEach(a => { if (a.hoots) by[seed + '.' + a.id] = a.hoots; }); }, r => {
    const e = M.edges.filter(q => !q.out && !q.ow && q.c < 3 && q.paved && q.L > 220 && !q.ring).sort((p, q) => hy(p.p[0][0] - r.s.x, p.p[0][1] - r.s.y) - hy(q.p[0][0] - r.s.x, q.p[0][1] - r.s.y))[0], p = M.on(e, e.L / 2, M.lane(e, 1)); r.s.x = p.x; r.s.y = p.y; r.s.h = p.h; }));
  console.log(n, 'horns by', Object.keys(by).length); assert.ok(n > 0, 'somebody hooted'); Object.values(by).forEach(k => assert.ok(k <= 3)); assert.ok(n < 25);
});
