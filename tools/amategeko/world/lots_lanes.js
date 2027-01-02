/* The lanes beside the pumps of each petrol station (LANE in amategeko/lots.js): node lots_lanes.js [write]
   Free width: between the pump islands and whatever stands next to them, at most to the end of the slab. Whether a bus gets in and out is tried out: from
   its own side of the road to a stop beside a pump and back onto its own side, forwards only, the whole body on the slab, a car park or the road, clear of everything solid. */
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../../amategeko'); global.window = global; global.Landmarks = require(A + '/landmarks.js');
const W = require('../../../tests/amategeko/_map.js').map('all'), Y = require(A + '/yards.js'), L = require(A + '/lots.js'), T = Y.TOOLS, PI = Math.PI;
const BUS = { l: 9.6, w: 2.45, wb: 5.1, ro: 2.6, r: 5.6 }, CAR = { l: 4.9, w: 1.85, wb: 2.8, ro: 1.1, r: 4.4 };          // r: smallest circle of the middle of the rear axle
const solid = (x, y, m) => !T.noHouse(W.tile(W.at(x, y)), x, y, m) || Y.solid(W, x, y, 1.2).some(l => { for (let i = 1; i < l.length; i++) if (T.toLine(x, y, l[i - 1], l[i]) < m) return true; return false; }) || W.tile(W.at(x, y)).th.some(e => Math.hypot(e.x - x, e.y - y) < m + 0.25 && e.k !== 3);
function station(f) {
  const c = Math.cos(f[2]), s = Math.sin(f[2]), k = f[3] < 0 ? -1 : 1, D = Math.abs(f[3]), P = (u, v) => [f[0] + c * u - s * v * k, f[1] + s * u + c * v * k], memo = new Map();
  const ok = (u, v) => { const q = Math.round(u * 4) + ',' + Math.round(v * 4); if (memo.has(q)) return memo.get(q); const p = P(u, v), r = (L.inside(p[0], p[1]) || T.on(W, p[0], p[1]) === 1) && !solid(p[0], p[1], 0.15); memo.set(q, r); return r; };
  const width = d => { let m = 99; for (let u = -5; u <= 5; u += 0.5) { let w = 0; for (let v = 1; v < (d > 0 ? D : 6.2); v += 0.1) { if (!ok(u, d * v)) break; w = v; } m = Math.min(m, w); } return Math.max(0, m - 0.55); };
  /* u, v, h in the frame of the station; v to the road. The body, every 0.6 m round its edge */
  const fits = (B, u, v, h) => { const a = Math.cos(h), b = Math.sin(h); for (let x = -B.ro; x <= B.l - B.ro + 0.01; x += B.l / 16) for (const y of [-B.w / 2, B.w / 2]) if (!ok(u + a * x - b * y, v + b * x + a * y)) return false; return ok(u + a * (B.l - B.ro), v + b * (B.l - B.ro)) && ok(u - a * B.ro, v - b * B.ro); };
  /* every pose that can be reached from the road; way 1 forwards, -1 the same backwards in time (that is: from where the road can be reached) */
  const reach = (B, way) => { const seen = new Set(), q = [], key = (u, v, h) => Math.round(u * 2) + ',' + Math.round(v * 2) + ',' + ((Math.round(h * 36 / PI) % 72) + 72) % 72;
    for (let u = -32; u <= 32; u += 1) { const p = P(u, D + 1.8), n = W.nearest(p[0], p[1]); if (!n || n.off > n.e.w / 2) continue; for (const t of n.e.ow ? [1] : [1, -1]) { const o = W.on(n.e, n.s, t * n.e.w / 4), x = o.x - f[0], y = o.y - f[1], h = o.h + (t < 0 ? PI : 0), a = Math.cos(h) * c + Math.sin(h) * s, b = (-Math.cos(h) * s + Math.sin(h) * c) * k, U = x * c + y * s, V = (-x * s + y * c) * k; if (fits(B, U, V, Math.atan2(b, a))) q.push([U, V, Math.atan2(b, a)]); } }
    while (q.length) { const [u, v, h] = q.pop(), z = key(u, v, h); if (seen.has(z)) continue; seen.add(z); if (Math.abs(u) > 34 || v < -14) continue; for (const e of [0, 1, -1]) { const st = 0.75 * way, h2 = h + e * st / B.r, m = h + e * st / B.r / 2, n = [u + Math.cos(m) * st, v + Math.sin(m) * st, h2]; if (!seen.has(key(...n)) && fits(B, ...n)) q.push(n); } }
    return { has: (u, v, h) => seen.has(key(u, v, h)), n: seen.size }; };
  const res = {}; for (const [nm, B] of [['bus', BUS], ['car', CAR]]) { const a = reach(B, 1), b = reach(B, -1); res[nm] = [1, -1].map(d => { for (const h of [0, PI]) for (let u = -6; u <= 6; u += 0.5) for (let v = 0.55 + B.w / 2 + 0.2; v < 4.4; v += 0.25) { const mid = u + (h ? -1 : 1) * (B.l / 2 - B.ro); if (Math.abs(mid) < 3.5 && a.has(u, d * v, h) && b.has(u, d * v, h)) return true; } return false; }); }
  return [1, -1].map((d, i) => { const w = width(d); return { w: +w.toFixed(1), bus: w >= 3.2 && res.bus[i], car: res.car[i] }; });
}
const R = L.FUEL.map(station); R.forEach((r, i) => console.log(i, L.FUEL[i].slice(0, 2).join(','), 'road side', JSON.stringify(r[0]), 'behind', JSON.stringify(r[1])));
if (process.argv[2] === 'write') { const F = A + '/lots.js', t = fs.readFileSync(F, 'utf8'), n = t.replace(/var LANE = .*?;\n/, () => 'var LANE = ' + JSON.stringify(R.map(r => r.map(q => [q.w, q.car ? 1 : 0, q.bus ? 1 : 0]))) + ';\n'); if (n === t) console.log('unchanged'); fs.writeFileSync(F, n); }
