/* landmarks.js: the well-known buildings of the Kigali drive that have a model of their own (tools/amategeko/models/world_landmarks.py).
   Only a table and a few questions about it; world.js asks what stands in the way, world3d.js keeps the simple house apart, ground3d.js draws.
     id file lm-<id>.glb · x, z middle, y height of its zero (metres over the lowest point of the map, as world.H) · r how far it reaches
     own: middle (mean of the corners) of the simple houses it takes the place of · clear: circles [x, z, r] without invented plants
     trees: [kind, x, z, size in percent, turn] planted instead · solid: circles that a vehicle cannot pass */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Landmarks = T; })(function () {
  'use strict';
  var PI = Math.PI, FAR = 700, LIST = [
    { id: 'kcc', x: -639, z: -9, y: 134, r: 112, own: [[-639.3, -9.8], [-678.1, -16.6]], clear: [[-748, -6, 14]] },
    { id: 'radisson', x: -808, z: -17, y: 132, r: 68, own: [[-806.4, -22.5]], clear: [[-758, -44, 13], [-758, -28, 13], [-762, -14, 13], [-765, -2, 12]] },
    { id: 'garden', x: -850.9, z: -135, y: 132.99, r: 60, own: [], clear: [[-850.9, -135, 58.5]], solid: [[-850.9, -135, 7]], ring: 1 },
    { id: 'kbc', x: -921, z: -266, y: 130, r: 78, own: [[-921.7, -267.4]], clear: [[-909, -206, 9], [-930, -226, 7], [-950, -244, 7], [-972, -262, 7]] },
    { id: 'heights', x: -792, z: -230, y: 134, r: 82, own: [[-788.3, -217.8]], clear: [[-808, -199, 10], [-797, -191, 8]] },
    { id: 'parliament', x: -137, z: -270, y: 144, r: 82, own: [[-130.9, -273.1]], clear: [[-113, -237, 13]] }];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  /* the garden of the roundabout: wide trees between the paths, as on the photograph */
  LIST.forEach(function (L) { if (!L.ring) return; L.trees = []; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180; [[0.36, 43, 66], [0.74, 41, 48]].forEach(function (q, j) { if (j && i % 2) return; L.trees.push([10 + (i + j) % 2, L.x + q[1] * Math.cos(a + q[0]), L.z + q[1] * Math.sin(a + q[0]), q[2] - i * 4 % 11, i * 0.17 % 1]); }); } });
  function of(q) { if (q.lm !== undefined) return q.lm; var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.lm = null; LIST.forEach(function (L) { L.own.forEach(function (o) { if (hyp(o[0] - x, o[1] - y) < 3) q.lm = L.id; }); }); return q.lm; }
  /* the standing things of a tile: invented plants out of the way, our own in their place. at(x, y) gives the number of a tile */
  function things(n, l, at) {
    l = l.filter(function (q) { return !(q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10) || !LIST.some(function (L) { return L.clear.some(function (c) { return hyp(q.x - c[0], q.y - c[1]) < c[2]; }); }); });
    LIST.forEach(function (L) { (L.trees || []).forEach(function (t) { if (at(t[1], t[2]) === n) l.push({ k: t[0], x: t[1], y: t[2], b: t[3], a: t[4] }); }); }); return l;
  }
  function solid(x, y, R) { var o = []; LIST.forEach(function (L) { (L.solid || []).forEach(function (c) { if (hyp(x - c[0], y - c[1]) > R + c[2] + 3) return; for (var p = [], i = 0; i <= 16; i++) p.push([c[0] + c[2] * Math.cos(i * PI / 8), c[1] + c[2] * Math.sin(i * PI / 8)]); o.push(p); }); }); return o; }
  return { LIST: LIST, FAR: FAR, of: of, things: things, solid: solid };
});
