/* The whole map for the tests: map() gives the roads of the country with no ground, map(x, y, R) with the ground round a place, map('all') with all of it.
   parts: regions.js has moved the places of every town to the whole map */
'use strict';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../amategeko/'), D = A + 'assets/world/';
const World = require(A + 'world.js'), Regions = require(A + 'regions.js');
const buf = f => { const b = fs.readFileSync(D + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const N = JSON.parse(fs.readFileSync(D + 'net.json', 'utf8')), L = buf('land.bin');
function put(M, x, y, R) { (x === 'all' ? M.blocks.filter(b => !b.on) : M.lack([[x, y, R || 500]])).forEach(b => M.put(b, buf('t/' + b.f + '.bin'))); return M; }
function map(x, y, R) { const M = World.make(N, L); World.SPOTS.forEach(s => { s.p = null; }); World.set(M); return x == null ? M : put(M, x, y, R); }
/* a town with the ground of all of it, and of what lies within 400 m round it. M.own: the numbers of its own tiles. With M: on a map that is there already, as in the app, which has one */
function town(id, M) { const q = Regions.get(id), f = q.id === 'kigali' ? 'kigali2' : q.id; M = M || map(); M.blocks.filter(b => !b.on && (b.p.f === f || b.x0 < q.at[0] + q.half[0] + 400 && b.x1 > q.at[0] - q.half[0] - 400 && b.y0 < q.at[1] + q.half[1] + 400 && b.y1 > q.at[1] - q.half[1] - 400)).forEach(b => M.put(b, buf('t/' + b.f + '.bin'))); M.own = M.blocks.filter(b => b.on && b.p.f === f).flatMap(b => b.tl.map(t => t.n)).sort((a, b) => a - b); return M; }
module.exports = { map, put, town, N, buf, World, Regions, A };
