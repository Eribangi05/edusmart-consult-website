/* finish.js: the last step of the map. What is found by rule and needs the whole ground at once is worked out here, once, and kept in net.json,
   so that a phone does not have to: where the guard rails stand (roadside.js, find) and where the cameras for training stand (cameras.js, find).
   The rules are ours; no real camera and no real rail is known to us.
     node tools/amategeko/world/finish.js          after join.py; about a minute */
'use strict';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../../amategeko/'), D = A + 'assets/world/';
const buf = f => { const b = fs.readFileSync(D + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const World = require(A + 'world.js'), Regions = require(A + 'regions.js'), Cameras = require(A + 'cameras.js'), Roadside = require(A + 'roadside.js'), Yards = require(A + 'yards.js'), Shops = require(A + 'shops.js');
const raw = fs.readFileSync(D + 'net.json', 'utf8'), N = JSON.parse(raw); delete N.cams; delete N.rails; Regions.all();
let M = World.make(N, buf('land.bin')); World.set(M);
/* a wall stands only where the map really ends. The pieces were built one by one, and each closed its roads at its own edge: where the road now goes on, its wall and the barriers go */
{
  const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
  const open = w => { const x = (w[0] + w[2]) / 2, y = (w[1] + w[3]) / 2, A = [w[0], w[1]], B = [w[2], w[3]]; return M.near(x, y, 12).some(e => [e.a, e.b].some(i => { const n = M.nodes[i]; return n.e.length > 1 && Math.hypot(n.p[0] - x, n.p[1] - y) < 3.5; }) || e.p.some((p, i) => { if (!i || !cross(A, B, e.p[i - 1], p)) return false; const q = M.nearest(x, y, null, f => f === e), dead = k => M.nodes[k].e.length < 2; return !(q && (q.s < 5 && dead(e.a) || q.s > e.L - 5 && dead(e.b))); })); };
  /* or it stands beside one road and reaches into another that goes on */
  const into = w => [[w[0], w[1]], [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2], [w[2], w[3]]].some(p => M.near(p[0], p[1], 12).some(e => { const q = M.nearest(p[0], p[1], null, f => f === e), dead = k => M.nodes[k].e.length < 2; return q && q.off < e.w / 2 - 0.3 && !(q.s < 8 && dead(e.a)) && !(q.s > e.L - 8 && dead(e.b)); }));
  const all = N.wall.length; N.wall = N.wall.filter(w => !open(w) && !into(w)); console.log('walls', all, 'taken away', all - N.wall.length);
  const on = (x, y) => N.wall.some(w => { const a = w[2] - w[0], b = w[3] - w[1], t = Math.max(-0.2, Math.min(1.2, ((x - w[0]) * a + (y - w[1]) * b) / (a * a + b * b))); return Math.hypot(x - w[0] - a * t, y - w[1] - b * t) < 2.5; }); let gone = 0;
  M.blocks.forEach(b => { const B = buf('t/' + b.f + '.bin'); M.put(b, B); const U = b.U, I = b.I; let was = gone;
    b.tl.forEach(t => { let p = t.o, k = U[p++], c; while (k--) p += 3 + U[p + 1] * 2 + U[p + 2] * 3; k = U[p++]; while (k--) p += 2 + U[p + 1] * 2; k = U[p++]; while (k--) p += 5 + U[p] * 2;
      const at = p; k = U[p++]; for (c = 0; c < k;) { const q = p + c * 5; if (U[q] !== 6 || on(I[q + 1] / 100 + t.x, I[q + 2] / 100 + t.y)) { c++; continue; } k--; gone++; for (let j = 0; j < 5; j++) U[q + j] = U[p + k * 5 + j]; } U[at] = k; });
    if (gone > was) fs.writeFileSync(D + 't/' + b.f + '.bin', Buffer.from(B)); });
  console.log('barriers taken away', gone); M = World.make(N, buf('land.bin')); World.set(M); M.blocks.forEach(b => M.put(b, buf('t/' + b.f + '.bin'))); World.posts();
}
require('./bridges.js')(N, M); M = World.make(N, buf('land.bin')); World.set(M); M.blocks.forEach(b => M.put(b, buf('t/' + b.f + '.bin'))); World.posts();
const lifted = (x, y, m) => { const q = M.deck(x, y, m); return q && q.z - M.H(x, y) > 0.3 ? q : null; };
/* lamps and plants on the line of a deck go */
{
  let gone = 0; M.blocks.forEach(b => { const B = buf('t/' + b.f + '.bin'), U = new Uint16Array(B), I = b.I, was = gone;
    b.tl.forEach(t => { let p = t.o, k = U[p++], c; while (k--) p += 3 + U[p + 1] * 2 + U[p + 2] * 3; k = U[p++]; while (k--) p += 2 + U[p + 1] * 2; k = U[p++]; while (k--) p += 5 + U[p] * 2;
      const at = p; k = U[p++]; for (c = 0; c < k;) { const q = p + c * 5; if (!lifted(I[q + 1] / 100 + t.x, I[q + 2] / 100 + t.y, 0.8)) { c++; continue; } k--; gone++; for (let j = 0; j < 5; j++) { U[q + j] = U[p + k * 5 + j]; b.U[q + j] = b.U[p + k * 5 + j]; } } U[at] = b.U[at] = k; });
    if (gone > was) fs.writeFileSync(D + 't/' + b.f + '.bin', Buffer.from(B)); });
  console.log('things on the decks taken away', gone); M.cache = {};
}
/* small roundabouts whose island the town maps had left out (they were drawn as one round field of asphalt): [middle, radius of the island]. The ring is real (map data). City Hall, KN 3 Avenue and KN 30 Street:
   the kerb is 5 to 6 m from the middle on photographs; Muhanga: what is left inside a ring road of 6 m, an estimate */
N.isles = [[-4341.3, -708.7, 5.2], [-38852.6, 14290.7, 4]];
const ROUND = N.isles.concat([[-38498.6, 13263.3, 5]]);
ROUND.forEach(q => { const l = M.near(q[0], q[1], 14).filter(e => e.ow && e.p.every(p => Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - q[2] - 3.5) < 1.5)); if (l.length < 4) throw new Error('no ring at ' + q); l.forEach(e => { N.edges[e.n][8] |= 2; e.ring = 1; }); });
const cams = [], t0 = Date.now();
Regions.LIST.forEach(q => { const l = Cameras.find(M, [q.at[0] - q.half[0], q.at[1] - q.half[1], q.at[0] + q.half[0], q.at[1] + q.half[1]]); console.log(q.id, l.length, 'cameras', l.filter(c => c[5] === 60).length, 'at 60'); cams.push(...l); });
N.cams = cams; M.J.cams = cams; M.cams = null; const o = { halts: Shops.halts(M), cams: Cameras.places(M), free: (x, y) => Yards.on(M, x, y) !== 1 }, rails = [];
M.edges.forEach(e => rails.push(...Roadside.find(M, e, o).filter(r => ![r[2], (r[2] + r[3]) / 2, r[3]].some(s => { const p = M.on(e, s), q = lifted(p.x, p.y, 0); return q && q.D.es[e.n]; })))); N.rails = rails;
console.log(rails.length, 'rails', Math.round(rails.reduce((a, r) => a + r[3] - r[2], 0) / 100) / 10, 'km', (Date.now() - t0) / 1000, 's');
const out = JSON.parse(raw); out.cams = cams; out.rails = rails; out.wall = N.wall; out.nodes = N.nodes; out.edges = N.edges; out.decks = N.decks; out.isles = N.isles; fs.writeFileSync(D + 'net.json', JSON.stringify(out)); console.log('net.json', fs.statSync(D + 'net.json').size);
