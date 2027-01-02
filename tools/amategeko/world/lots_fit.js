/* second step after lots.py: node lots_fit.js raw.json. Keeps what lies on the ground of the app and is level enough, finds room for the canopy of a petrol
   station within 25 m of its place on the map, and writes the two tables into amategeko/lots.js (between the marks) */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../..'), F = R + '/amategeko/lots.js';
const put = (P, U) => fs.writeFileSync(F, fs.readFileSync(F, 'utf8').replace(/\/\*<\*\/[\s\S]*?\/\*>\*\//, '/*<*/var PARK = ' + JSON.stringify(P) + ', FUEL = ' + JSON.stringify(U) + ';/*>*/'));
put([], []); const T = require(R + '/tests/amategeko/_map.js'), Y = require(R + '/amategeko/yards.js'), L = require(R + '/amategeko/landmarks.js'), I = require(R + '/amategeko/lots.js').within;
const raw = JSON.parse(fs.readFileSync(process.argv[2])), W = T.map('all'), KX = 111320 * Math.cos(1.9548 * Math.PI / 180), KY = 110574, to = p => [(p[0] - 30.1) * KX, -(p[1] + 1.9548) * KY], r1 = v => Math.round(v * 10) / 10, why = {};
const P = raw.park.map(r => r.map(to)).filter(r => {
  const no = k => { why[k] = (why[k] || 0) + 1; return false; }; let a = 0, n = 0, road = 0, steep = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  if (Math.abs(a / 2) < 120) return no('small'); for (let x = x0 + 1; x < x1; x += 2) for (let y = y0 + 1; y < y1; y += 2) { if (!I(r, x, y)) continue; if (W.at(x, y) < 0) return no('no ground'); n++; if (Y.on(W, x, y) === 1) road++; const g = W.grade(x, y); steep += Math.hypot(g[0], g[1]); }
  if (!n || road / n > 0.45) return no('road'); if (steep / n > 0.13) return no('steep'); const X = (x0 + x1) / 2, Z = (y0 + y1) / 2; if (L.LIST.some(q => Math.hypot(q.x - X, q.z - Z) < q.r * 0.6)) return no('landmark'); return true;
}).map(r => r.flatMap(p => p.map(r1)));
const U = []; raw.fuel.map(to).filter(f => W.at(f[0], f[1]) >= 0).forEach(f => { for (let d = 0; d <= 25; d += 1) for (let k = 0; k < (d ? 32 : 1); k++) { const x = f[0] + d * Math.cos(k * Math.PI / 16), y = f[1] + d * Math.sin(k * Math.PI / 16), e = W.at(x, y) < 0 ? null : W.nearest(x, y); if (!e || e.off > e.e.w / 2 + 24 || !Y.rect(W, x, y, e.h, 7.4, 4.8, { g: [], l: [], w: [] }, 2, true)) continue; const c = Math.cos(e.h), s = Math.sin(e.h), m = W.on(e.e, e.s, 0), v = -(m.x - x) * s + (m.y - y) * c; U.push([r1(x), r1(y), Math.round(e.h * 100) / 100, r1(v - Math.sign(v) * e.e.w / 2)]); return; } why['station without room'] = (why['station without room'] || 0) + 1; });
put(P, U); console.log(P.length, 'car parks', U.length, 'petrol stations; left out', why);
