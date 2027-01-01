/* people on foot in the Kigali drive: what they do with vehicles, walls and each other (walkers.js) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/vehicle.js'), W = require(A + '/world.js'), WK = require(A + '/walkers.js'); V.use(JSON.parse(fs.readFileSync(A + '/data/practical-exam.json', 'utf8')));
const b = fs.readFileSync(A + '/assets/world/kigali2.bin'), M = W.make(JSON.parse(fs.readFileSync(A + '/assets/world/kigali2.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); W.set(M);
const hy = Math.hypot, lcg = n => () => (n = n * 16807 % 2147483647) / 2147483647;
const line = (x, y, a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)) : 0; return hy(x - a[0] - t * dx, y - a[1] - t * dy); };
const toBody = (x, y, B) => { const t = Math.max(0, Math.min(B.l, (x - B.ax) * B.c + (y - B.ay) * B.s)); return hy(x - B.ax - B.c * t, y - B.ay - B.s * t) - B.hw; };
/* a vehicle whose middle is at x, y; put() moves it */
function car(x, y, h, L = 4.4, w = 1.8) { const veh = { L, W: w, ro: 0.9, wb: L * 0.6 }, a = { veh, h, v: 0, a: 0, b: {} }; a.put = (x, y) => { const c = Math.cos(h), s = Math.sin(h), hw = w / 2; a.x = x - c * (L / 2 - 0.9); a.y = y - s * (L / 2 - 0.9); Object.assign(a.b, { c, s, h, hw, l: L - w, v: a.v, ax: a.x - c * (0.9 - hw), ay: a.y - s * (0.9 - hw) }); }; a.put(x, y); return a; }
/* n seconds in the streets; extra(F): vehicles only for the people. Everything that must never happen is counted at every step */
function walk(spot, secs, seed, extra, o) {
  const r = W.run('free-' + spot, 'BA', Object.assign({ ready: true, traffic: 3, rand: lcg(seed) }, o)), F = r.c.walk, step = F.step, mem = {}, got = { inside: 0, wall: 0, over: 0, stuck: 0, spin: 0, spot: 0, legs: 0, cross: 0, street: 0, n: 0, sunk: 0, long: 0, ways: {}, near: 9 }, say = [], ev = (k, q, t) => { got[k]++; if (say.length < 6) say.push([k, q.id, q.st, Math.round(t), q.x.toFixed(1), q.y.toFixed(1)].join(' ')); }; let more = [];
  F.step = function (dt, r, v, l) { if (extra) more = extra(F, dt, r.t) || []; return step.call(this, dt, r, v, l.concat(more)); };
  for (let i = 0; i < secs * 60; i++) {
    V.tick(r, 1 / 60); const t = i / 60, all = r.c.traf.list.concat(more); for (const q of F.list) {
      const m = mem[q.id]; for (const a of all) if (Math.abs(a.x - q.x) < 15 && Math.abs(a.y - q.y) < 15) { const d = toBody(q.x, q.y, a.b); if (d < 0) ev('inside', q, t); if (more.includes(a)) got.near = Math.min(got.near, d); }
      if (m) {
        const mv = hy(q.x - m.x, q.y - m.y); if (Math.abs(W.norm(q.h - m.h)) * 60 > 3.5) ev('spin', q, t); if (Math.abs(q.spin - m.spin - mv) > mv * 0.05 + 1e-3) ev('spot', q, t); if (m.st === 'cross' && q.st === 'walk') got.cross++;
        if (q.v < 0.02 && q.hum.v > 0.12 && Math.abs(q.w) < 0.5) ev('legs', q, t); if (q.st !== m.st || hy(q.x - m.ax, q.y - m.ay) > 0.6) { m.ax = q.x; m.ay = q.y; m.t0 = t; m.told = 0; } if (t - m.t0 > 15 && q.st !== 'wait' && !m.told) { m.told = 1; ev('stuck', q, t); } if (t - m.t0 > 60 && !m.old) { m.old = 1; ev('long', q, t); }
      } else mem[q.id] = { ax: q.x, ay: q.y, t0: t, o: {} }; const k = mem[q.id]; k.x = q.x; k.y = q.y; k.h = q.h; k.st = q.st; k.spin = q.spin;
      if (i % 10) continue; got.n++; let d = 9; for (const l of M.around(q.x, q.y, 1).solid) for (let j = 1; j < l.length; j++) d = Math.min(d, line(q.x, q.y, l[j - 1], l[j])); if (d < 0.2) ev('wall', q, t);
      const e = M.nearest(q.x, q.y), into = e ? e.e.w / 2 - e.off : -9; if (q.st === 'walk' && into > 0.4) ev('street', q, t); if (q.st === 'cross' && into > 0.5 && q.lift > 0.06 || into < -0.4 && q.lift < 0.1) ev('sunk', q, t);
      for (const p of F.list) if (p.id > q.id) { if (hy(p.x - q.x, p.y - q.y) >= 0.25) k.o[p.id] = 0; else if ((k.o[p.id] = (k.o[p.id] || 0) + 1) === 4) ev('over', q, t); }
    }
  }
  return Object.assign(got, { say, F, r });
}
const never = (g, what) => ['inside', 'wall', 'over', 'stuck', 'spin', 'spot', 'legs', 'sunk', 'long'].forEach(k => assert.equal(g[k], 0, what + ': ' + k + ' ' + g[k] + ' | ' + g.say.join(' | ')));

test('ten minutes at three places: nobody goes through a vehicle, a wall or another person, nobody is stuck, spins or walks on the spot', () => {
  [['zeb', 11], ['pol', 23], ['kimi', 5]].forEach(([p, s]) => { const g = walk(p, 600, s); never(g, p); assert.ok(g.street / g.n < 0.01, p + ' in the street ' + g.street); if (p === 'zeb') assert.ok(g.cross > 200, 'crossed ' + g.cross); assert.ok(g.F.list.length >= 20, p + ' people ' + g.F.list.length); assert.ok(g.F.list.every(q => q.k === 'ped' && q.fig && q.hum.look), 'what the renderer needs'); });
});
test('other people, other traffic: the same promises', () => { [101, 202, 303].forEach(s => { const g = walk('zeb', 120, s); never(g, 'seed ' + s); assert.ok(g.cross > 30, 'crossed ' + g.cross); }); never(walk('gish', 120, 404), 'gish'); });

const Z = WK.zebras(M)[7];
/* put the vehicles down once nobody stands there */
const later = l => { const on = []; return F => { l.forEach(a => { if (!on.includes(a) && !F.list.some(q => toBody(q.x, q.y, a.b) < 0.5)) on.push(a); }); return on; }; };
/* who comes to the car (on the line u along the street, from the crossing) and what becomes of them */
function watch(l) { const w = {}, o = { stood: 0, past: 0, back: 0 }, put = later(l); return { o, f: (F, dt) => { const on = put(F); on.forEach((a, n) => F.list.forEach(q => { const k = q.id + '/' + n, u = (q.x - a.mx) * a.ux + (q.y - a.my) * a.uy, far = hy(q.x - a.mx, q.y - a.my); if (far > 6) { if (w[k]) { if (u * w[k].u < 0) o.past++; else if (w[k].stood) o.back++; delete w[k]; } return; } const m = w[k] || (w[k] = { u, stood: 0 }); if (!m.stood && q.v < 0.05 && q.hold != null) { m.stood = 1; o.stood++; } })); return on; } }; }
function across(e, s, d, h, L, w) { const p = M.on(e, s, d), a = car(p.x, p.y, p.h + h, L, w); return Object.assign(a, { mx: p.x, my: p.y, ux: Math.cos(p.h), uy: Math.sin(p.h) }); }

const four = (d, L) => [[-9, -1], [-9, 1], [9, -1], [9, 1]].map(([s, k]) => across(Z.e, Z.s + s, k * (Z.w / 2 + d), Math.PI / 2, L));
test('a car parked across the footpath: they stop, then go round it, never through', () => {
  [[2.5, 3.6, 12], [1.6, 4.4, 2]].forEach(([d, L, least]) => { let stood = 0, past = 0, back = 0; [1, 2, 3].forEach(n => { const w = watch(four(d, L)), g = walk('zeb', 150, n * 77, w.f, { at: M.on(Z.e, Z.s - 45, 1.9) }); never(g, d + ' seed ' + n); assert.ok(g.near > 0.2, 'nearest ' + g.near); stood += w.o.stood; past += w.o.past; back += w.o.back; }); console.log('car across the footpath, ' + d + ': stood ' + stood + ', went round ' + past + ', turned back ' + back); assert.ok(stood >= 6, 'stood ' + stood); assert.ok(past >= least, 'went round ' + past); });   /* the second: a hedge on one side, the street on the other */
});
test('a car that shuts the footpath from the house to the middle of the street: they turn back', () => { let back = 0, past = 0; [1, 2, 3].forEach(n => { const w = watch([[-9, -1], [-9, 1], [9, -1], [9, 1]].map(([s, d]) => across(Z.e, Z.s + s, d * (Z.w / 2 + 6), Math.PI / 2, 17, 2.4))), g = walk('zeb', 150, n * 77, w.f, { at: M.on(Z.e, Z.s - 45, 1.9) }); never(g, 'seed ' + n); assert.ok(g.near > 0.2, 'nearest ' + g.near); back += w.o.stood; past += w.o.past; }); assert.ok(back >= 6, 'stood ' + back); assert.equal(past, 0, 'came through ' + past); });
test('a car on the crossing: behind or before it when there is room, else they wait or go away', () => { [0, 1.9].forEach(off => [1, 2].forEach(n => { const a = across(Z.e, Z.s + off, 0.8, 0), g = walk('zeb', 150, n * 77, later([a]), { at: M.on(Z.e, Z.s - 45, 1.9) }); never(g, off + ' seed ' + n); assert.ok(g.near > 0.2, 'nearest ' + g.near); assert.ok(g.cross > 30, 'crossed ' + g.cross); })); });
test('a car that drives in and out over the footpath: they let it go first', () => {
  [1, 2].forEach(n => { const l = [-1, 1].map(d => Object.assign(across(Z.e, Z.s - 7 * d, d * (Z.w / 2 + 1.4), Math.PI / 2), { u: -5, d: 1, w: 2 })), g = walk('zeb', 150, n * 77, (F, dt) => { l.forEach(a => { a.v = Math.abs(a.v); if (a.w > 0) { a.w -= dt; a.v = a.a = 0; } else { a.v = Math.min(2.2, a.v + 1.2 * dt); a.u += a.v * dt * a.d; if (a.u > 5 || a.u < -5) { a.u = 5 * a.d; a.d = -a.d; a.w = 4; } a.v *= a.d; a.a = 0; } a.put(a.mx - a.uy * a.u, a.my + a.ux * a.u); }); return l; }, { at: M.on(Z.e, Z.s - 45, 1.9) }); never(g, 'seed ' + n); });
});
test('a learner who stands on the crossing does not keep them waiting for ever', () => {
  const r = W.run('free-zeb', 'BA', { ready: true, traffic: 3, rand: lcg(9), at: M.on(Z.e, Z.s + 1.2, 1.9) }), F = r.c.walk; let n = 0, was = {}, wait = 0, B = null; for (let i = 0; i < 60 * 150; i++) { V.tick(r, 1 / 60); F.list.forEach(q => { if (q.zz === Z || was[q.id] === Z) { if (was[q.id] === Z && !q.zz) n++; was[q.id] = q.zz; } if (q.st === 'wait') wait = Math.max(wait, q.t); const c = Math.cos(r.s.h), s = Math.sin(r.s.h), v = V.VEH[r.s.type], al = (q.x - r.s.x) * c + (q.y - r.s.y) * s, la = -(q.x - r.s.x) * s + (q.y - r.s.y) * c; assert.ok(!(al > -v.ro && al < v.L - v.ro && Math.abs(la) < v.W / 2), 'through the learner'); }); } assert.ok(n >= 5, 'over ' + n); assert.ok(wait < 45, 'waited ' + wait); assert.equal(r.m.foot.bad, 0);
});
test('it is cheap: 24 people within a small part of a step', () => { const r = W.run('free-zeb', 'BA', { ready: true, traffic: 3, rand: lcg(3) }), F = r.c.walk, step = F.step, l = []; F.step = function () { const t = process.hrtime.bigint(); step.apply(this, arguments); l.push(Number(process.hrtime.bigint() - t) / 1e6); }; for (let i = 0; i < 60 * 60; i++) V.tick(r, 1 / 60); l.sort((a, b) => a - b); console.log('ms for a step: middle ' + l[l.length >> 1].toFixed(3) + ', 95 of 100 below ' + l[Math.floor(l.length * 0.95)].toFixed(3)); assert.ok(l[l.length >> 1] < 0.6); });
test('nobody walks on the far side of a wall: nothing long stands between a person and the edge of the street', () => {
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cut = (p, q, r, s) => side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
  ['kimi', 'lit', 'kisi', 'cam'].forEach((spot, n) => { const r = W.run('free-' + spot, 'BA', { ready: true, traffic: 0, rand: lcg(77 + n) }), F = WK.make(M, { n: 24, rnd: lcg(5 + n) }); let seen = 0; for (let i = 0; i < 60 * 60; i++) { V.tick(r, 1 / 60); F.step(1 / 60, r, V.VEH[r.s.type], []); if (i % 30) continue; F.list.forEach(q => { if (q.st === 'cross') return; const e = M.nearest(q.x, q.y); if (!e || e.off < e.e.w / 2) return; seen++; const m = M.on(e.e, e.s, 0), k = (e.e.w / 2 + 0.2) / e.off, b = [m.x + (q.x - m.x) * k, m.y + (q.y - m.y) * k]; M.around(q.x, q.y, 8).solid.forEach(l => l.forEach((p, j) => { if (j && hy(p[0] - l[j - 1][0], p[1] - l[j - 1][1]) > 1.2) assert.ok(!cut([q.x, q.y], b, l[j - 1], p), spot + ' ' + q.x.toFixed(1) + ',' + q.y.toFixed(1)); })); }); } assert.ok(seen > 1000, spot + ' ' + seen); });
});
