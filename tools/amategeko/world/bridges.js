/* bridges.js: where the map data marks a bridge over another road that we can drive too, the upper road gets a deck of its own (net.json, decks). The ground knows
   one height for a place, a deck is the second one (atlas.js: deck, over, rise, rim). Called by finish.js.
   REAL: that there is a bridge, where it is, which road is above (Overture, is_bridge and level).
   ESTIMATED by us: the height (room of 4.9 m and a deck of 0.6 m), the slopes (about 6 in 100) and the walls.
   Where the map joins the upper road with the road below at one node, the two are taken apart: nobody can turn from a bridge into the road under it. Where the deck has come down to the ground again, its roads join others as before. */
'use strict';
const BRIDGES = [['KN 5 Road', -2811, -542], ['KN 5 Road', -2808, -529], ['KK 15 Road', 468, 3019], ['KK 15 Road', 488, 3027]], ROOM = 5.5, SLOPE = 0.06, REACH = 200;
const cents = v => Math.round(v * 100) / 100;

/* the roads of one bridge, in the order they are driven: REACH metres to both sides of the crossing */
function chainOf(M, q) {
  const first = M.nearest(q[1], q[2], null, e => e.name === q[0] && e.ow); if (!first || first.off > 12) throw new Error('no road for the bridge ' + q);
  const chain = [first.e], far = [first.s, first.e.L - first.s];
  [1, 0].forEach(end => { while (far[end] < REACH) { const e = end ? chain[chain.length - 1] : chain[0], node = end ? e.b : e.a, l = M.nodes[node].e.filter(x => x !== e && x.name === q[0] && x.ow && (end ? x.a : x.b) === node); if (l.length !== 1) return; far[end] += l[0].L; if (end) chain.push(l[0]); else chain.unshift(l[0]); } });
  return chain;
}
/* where other roads cross the line P: [x, y, ground, metres along] */
function crossings(M, P, ids, L) {
  const lo = k => Math.min(...P.map(p => p[k])) - 5, hi = k => Math.max(...P.map(p => p[k])) + 5, out = [];
  M.within(lo(0), lo(1), hi(0), hi(1)).forEach(e => { if (ids.has(e.n)) return;
    for (let i = 1; i < P.length; i++) for (let j = 1; j < e.p.length; j++) {
      const a = P[i - 1], b = P[i], c = e.p[j - 1], d = e.p[j], x = b[0] - a[0], y = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1], z = x * v - y * u; if (Math.abs(z) < 1e-6) continue;
      const t = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / z, r = ((c[0] - a[0]) * y - (c[1] - a[1]) * x) / z; if (t < 0 || t > 1 || r < 0 || r > 1) continue;
      const s = a[3] + t * (b[3] - a[3]), sin = Math.max(0.35, Math.abs(z) / Math.hypot(x, y) / Math.hypot(u, v));
      if (s > 15 && s < L - 15) out.push({ n: e.n, s, half: (e.w / 2 + 1.5) / sin + 3, h: M.H(a[0] + t * x, a[1] + t * y) });
    } });
  return out;
}
/* the height of the deck every 4 m: over each crossing high enough, then down at an even slope, with round changes of slope */
function profile(P, cr) {
  let add = 0, z;
  for (let k = 0; k < 30; k++) {
    z = P.map(p => Math.max(p[2], ...cr.map(c => c.h + ROOM + add - SLOPE * Math.max(0, Math.abs(p[3] - c.s) - c.half))));
    for (let r = 0; r < 2; r++) z = z.map((_, i) => { let a = 0; for (let j = -5; j <= 5; j++) a += z[Math.max(0, Math.min(z.length - 1, i + j))]; return a / 11; });
    z = z.map((v, i) => Math.max(v, P[i][2]));
    const miss = Math.max(...cr.map(c => Math.max(...P.map((p, i) => Math.abs(p[3] - c.s) < c.half ? c.h + ROOM - z[i] : 0)))); if (miss < 0.02) break; add += miss;
  }
  return z;
}
/* N net.json, changed here; M the map made from it with all its ground */
module.exports = function (N, M) {
  N.decks = BRIDGES.map(q => {
    const chain = chainOf(M, q);
    const ids = new Set(chain.map(e => e.n)), L = chain.reduce((a, e) => a + e.L, 0), m = Math.floor(L / 4), P = [];
    const at = s => { for (const e of chain) { if (s <= e.L || e === chain[chain.length - 1]) return M.on(e, s); s -= e.L; } };
    for (let i = 0; i <= m; i++) { const p = at(i * L / m); P.push([p.x, p.y, M.H(p.x, p.y), i * L / m]); }
    const cr = crossings(M, P, ids, L), z = profile(P, cr), lift = i => z[i] - P[i][2]; let a = 0, b = z.length - 1;
    while (a < b && lift(a + 1) < 0.03) a++; while (b > a && lift(b - 1) < 0.03) b--;
    let s = 0; chain.slice(1).forEach((e, i) => { s += chain[i].L; const up = lift(Math.round(s / L * m)), old = M.nodes[e.a]; if (up < 0.15 || old.e.length < 3) return; if (up < 4.5) throw new Error('a side road joins the deck in the air: ' + e.n + ' ' + up);
      const n = N.nodes.length / 2; N.nodes.push(Math.round(old.p[0] * 10), Math.round(old.p[1] * 10)); N.edges[chain[i].n][1] = n; N.edges[e.n][0] = n; [chain[i], e].forEach(x => { N.edges[x.n][8] &= 1; }); });      /* and not a part of the roundabout */
    const p = []; for (let i = a; i <= b; i++) p.push([cents(P[i][0]), cents(P[i][1]), cents(i === a || i === b ? P[i][2] : z[i])]);
    const steep = Math.max(...p.map((v, i) => i ? Math.abs(v[2] - p[i - 1][2]) / 4 : 0));
    console.log('bridge', q[0], [...ids].join(','), 'over', cr.map(c => c.n + ' at ' + Math.round(c.s)).join(', '), 'from', Math.round(P[a][3]), 'to', Math.round(P[b][3]), 'of', Math.round(L), 'steepest', steep.toFixed(3), 'highest', Math.max(...P.map((_, i) => lift(i))).toFixed(1));
    return { e: [...ids], w: chain[0].w, p };
  });
};
