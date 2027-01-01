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
test('cars park at the kerb of quieter streets, wait, show the left indicator and leave', () => {
  const at = {}, gone = new Set(), blink = new Set(); let wait = 0; ['kimi', 'kisi'].forEach(p => [2, 5, 8].forEach(n => town(p, n, 120, (l, r, t) => l.forEach(a => { const k = p + n + '.' + a.id; if (a.halt && a.pk) { const q = at[k] || (at[k] = { t, e: M.nearest(a.b.mx, a.b.my, a.h) }); q.last = t; if (a.blL) blink.add(k); } else if (at[k] && a.v > 3) gone.add(k); if (!a.halt) wait = Math.max(wait, a.wait); }))));
  const all = Object.values(at), long = all.filter(q => q.last - q.t > 15); console.log(all.length, 'parked,', gone.size, 'left again, longest wait of others', wait.toFixed(0)); assert.ok(all.length > 5); assert.ok(gone.size > 2); assert.ok(blink.size >= gone.size - 1); assert.ok(long.length > 3); assert.ok(wait < 60);
  all.forEach(q => assert.ok(q.e && !q.e.e.ring && q.e.e.c >= 3 && q.e.off > 0.8, 'at the edge of a quiet street'));
});
test('on a wet road strong braking takes about 1.6 times the way, gentle braking stays as it was, and the others slow down', () => {
  const way = (t, wet, b) => { const s = V.make(t, {}); s.wet = wet; s.v = 50 / 3.6; s.gear = V.VEH[t].auto ? 'N' : 0; s.brake = b; s.hand = 0; let n = 0; while (s.v > 0.05 && n++ < 2000) V.step(s, 1 / 60, null); return s.odo; };
  ['car', 'auto', 'jeep', 'moto', 'bus'].forEach(t => { const d = way(t, 0, 1), w = way(t, 1, 1); assert.ok(w / d > 1.5 && w / d < 1.8, t + ' ' + d + ' ' + w); assert.ok(Math.abs(way(t, 0, 0.4) - way(t, 1, 0.4)) < 0.1); });
  const mean = wet => { let v = 0, n = 0; town('kcc', 3, 60, (l, r, t) => { r.s.wet = wet; if (t > 15) l.forEach(a => { if (a.v > 3) { v += a.v; n++; } }); }); return v / n; }; const a = mean(0), c = mean(1); console.log('others', (a * 3.6).toFixed(0), 'km/h dry,', (c * 3.6).toFixed(0), 'wet'); assert.ok(c < a - 0.3);
});
