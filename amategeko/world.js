/* world.js: driving freely through a real part of Kigali. The ground, the roads and the houses of assets/world/kigali.*, made by
   tools/amategeko/world from open map data. No drawing here (world3d.js) and no second engine: vehicle.js drives, as everywhere.
   Metres; x to the east, y to the south, heading 0 = east, clockwise, as in road.js.
   REAL: where the roads run, how they join, one-way, names, paved or not, limits where the map has them, outlines, hills.
   ESTIMATED: widths, lanes, kerbs, lines, signs without a limit, floors, lamps, trees. The app says so.
     World.load() -> Promise    World.ready()    World.run(id, cat, o) as Road.run    World.SPOTS places to start */
(function (f) { var V = typeof module === 'object' ? require('./vehicle.js') : window.Vehicle, W = f(V, typeof module === 'object' ? require('./traffic.js') : window.Traffic, typeof module === 'object' ? require('./walkers.js') : window.Walkers, typeof module === 'object' ? require('./landmarks.js') : window.Landmarks, typeof module === 'object' ? require('./cameras.js') : window.Cameras); if (typeof module === 'object') module.exports = W; else window.World = W; })(function (V, TR, WK, LM, CM) {
  'use strict';
  var OR = typeof module === 'object' ? require('./order.js') : window.Order;
  var IM = typeof module === 'object' ? require('./impact.js') : window.Impact;
  var SP = typeof module === 'object' ? require('./shops.js') : window.Shops;
  var YD = typeof module === 'object' ? require('./yards.js') : window.Yards;
  var RS = typeof module === 'object' ? require('./roadside.js') : window.Roadside;
  var RPM = 30 / Math.PI, PI = Math.PI, W = null, WAIT = null, URL_ = 'assets/world/kigali2.', CELL = 40;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* the speed cameras: places invented for training, chosen by rule (cameras.js) */
  function cams() { if (!CM || !W) return []; posts(); return CM.places(W); }
  /* where a drive can begin: a place on a road, found again by its name and the nearest point. a: part of town (route.js), m: short name on the map */
  var SPOTS = [
    { id: 'kimi', a: 'kim', m: ['Umuhanda utuje', 'Quiet street', 'Rue calme'], at: [-560, 330], t: ['Kimihurura, umuhanda utuje', 'Kimihurura, a quiet street', 'Kimihurura, une rue calme'], d: ['Umuhanda utuje, inzu n’ibiti ku mpande', 'Houses and trees on both sides, a calm place to begin', 'Maisons et arbres des deux côtés, un endroit calme pour commencer'], cls: [4], quiet: 1 },
    { id: 'kcc', a: 'kim', at: [-560, -60], t: ['Hafi ya Kigali Convention Centre', 'Near the Kigali Convention Centre', 'Près du Kigali Convention Centre'], d: ['Umuhanda munini, hafi y’amasangano', 'A wide avenue close to a roundabout', 'Une large avenue près d’un rond-point'], cls: [1, 2] },
    { id: 'gish', a: 'gis', at: [120, -10], t: ['Gishushu', 'Gishushu', 'Gishushu'], d: ['Umuhanda w’ibyerekezo bibiri bitandukanyijwe n’ubusitani', 'A divided road with a planted strip in the middle', 'Une route à chaussées séparées avec un terre-plein planté'], cls: [1] },
    { id: 'kisi', a: 'kis', at: [880, 430], t: ['Kisimenti, ujya ku masangano', 'Kisimenti, towards the roundabout', 'Kisimenti, vers le rond-point'], d: ['Injira mu masangano manini ya Kisimenti', 'Enter the large Kisimenti roundabout', 'Entrez dans le grand rond-point de Kisimenti'], cls: [1, 2, 3] },
    { id: 'pol', a: 'tra', m: ['Umupolisi', 'Officer', 'Agent'], at: [567, 785], post: 2, t: ['Umupolisi mu masangano', 'An officer at the junction', 'Un agent au carrefour'], d: ['Umupolisi w’umwitozo ayobora ibinyabiziga. Kurikiza ibimenyetso bye', 'A simulated officer directs the traffic. Follow the signals', 'Un agent simulé règle la circulation. Suivez ses signes'], cls: [1, 2, 3, 4] },
    { id: 'lit', a: 'tra', m: ['Amatara', 'Traffic lights', 'Feux'], at: [-1776, -492], t: ['Amatara yo mu muhanda, Kimihurura', 'Traffic lights at Kimihurura', 'Feux de signalisation à Kimihurura'], d: ['Ku Kabindi: tegereza itara ry’icyatsi inyuma y’umurongo wera', 'Ku Kabindi: wait for green behind the white line', 'Ku Kabindi : attendez le vert derrière la ligne blanche'], cls: [1] },
    { id: 'zeb', a: 'tra', m: ['Zebra', 'Zebra crossing', 'Passage piéton'], at: [363, 19], zebra: 7, t: ['Aho abanyamaguru bambukira', 'A zebra crossing', 'Un passage pour piétons'], d: ['Tegereza abanyamaguru bambuka', 'Watch for people who want to cross', 'Attention aux piétons qui veulent traverser'], cls: [1] },
    { id: 'cam', a: 'tra', m: ['Kamera', 'Speed camera', 'Radar'], at: [1482, 659], cam: 1, t: ['Kamera ipima umuvuduko', 'A speed camera', 'Un radar de vitesse'], d: ['Icyapa, kamera n’umuvuduko wawe: urabona ako kanya uko byagenze', 'The sign, the camera and your own speed: you see at once how you did', 'Le panneau, le radar et votre vitesse : vous voyez aussitôt le résultat'], cls: [0, 1, 2] }];
  /* simulated officers: junctions of the real map (the nearest is found again after a new map) and who stands there. That an officer stands there is invented */
  var POSTS = [[383, -538, 'a', 1], [-943, 420, 'b'], [567, 785, 'c', 1], [-488, 97, 'a'], [670, 588, 'b'], [194, -784, 'c'], [-315, 514, 'a', 1], [314, -106, 'b'], [1191, 146, 'c'], [36, -77, 'b', 1], [1615, -647, 'a', 1], [329, 823, 'c']];
  /* the junctions with an officer: the roads in two groups, which go in turn (order.js) */
  function posts() {
    return W.posts || (W.posts = POSTS.map(function (q, i) {
      var best = null, bd = 1e9; W.nodes.forEach(function (n, k) { if (n.e.length < 3) return; var d = hyp(n.p[0] - q[0], n.p[1] - q[1]); if (d < bd) { bd = d; best = k; } }); var n = W.nodes[best], P = { i: i, node: best, who: q[2], two: q[3], x: n.p[0], y: n.p[1], legs: [] }, w = 0;
      n.e.forEach(function (e) { var end = e.b === best ? 1 : 0, p = W.on(e, end ? e.L - Math.min(12, e.L / 2) : Math.min(12, e.L / 2)), h = Math.atan2(P.y - p.y, P.x - p.x); w = Math.max(w, e.w); P.legs.push({ e: e, k: end ? 1 : -1, h: h, into: !e.ow || end === 1 }); });
      var a = P.legs[0], a2 = a, bs = -1; P.legs.forEach(function (x) { P.legs.forEach(function (y) { var o = Math.abs(norm(x.h - y.h)); if (o > bs) { bs = o; a = x; a2 = y; } }); }); P.axis = a.h; P.legs.forEach(function (x) { x.g = x === a || x === a2 ? 0 : 1; }); P.line = w / 2 + 3.2; return P;
    }));
  }
  /* the order at a junction now: g the group that may go, -1 nobody, null no order (the officer rests: the ordinary rules hold) */
  function signal(P, t) { return P.lights && !P.boss ? OR.lamp(P, t) : P.now; }   /* boss: an officer directs at the lights (mission.js), and comes before them */

  /* rails and arrows; after the cameras, the bus stops and the houses are known */
  function side(M) { return M.side || (RS && YD ? RS.plan(M, { halts: SP ? SP.halts(M) : [], cams: M === W ? cams() : CM ? CM.places(M) : [], free: function (x, y) { return YD.on(M, x, y) !== 1; } }) : null); }

  /* ---------- reading the files ---------- */
  function make(J, buf) {
    var U = new Uint16Array(buf), I = new Int16Array(buf), h = J.h, f = J.far, nx = h.n[0], ny = h.n[1], fo = nx * ny, T = J.tile, tx = 2 * J.half[0] / T, i;
    function grid(o, q, x, y) { var a = (x + q.half[0]) / q.step, b = (y + q.half[1]) / q.step, n = q.n[0], m = q.n[1]; a = a < 0 ? 0 : a > n - 1.001 ? n - 1.001 : a; b = b < 0 ? 0 : b > m - 1.001 ? m - 1.001 : b; var c = Math.floor(a), d = Math.floor(b), k = o + d * n + c; a -= c; b -= d; return ((U[k] * (1 - a) + U[k + 1] * a) * (1 - b) + (U[k + n] * (1 - a) + U[k + n + 1] * a) * b) / 100; }
    function far(x, y) { return grid(fo, f, x, y); }
    function H(x, y) { return x > -h.half[0] && x < h.half[0] && y > -h.half[1] && y < h.half[1] ? grid(0, h, x, y) : far(x, y); }
    function grade(x, y) { return [(H(x + 1.5, y) - H(x - 1.5, y)) / 3, (H(x, y + 1.5) - H(x, y - 1.5)) / 3]; }
    var M = { J: J, H: H, far: far, grade: grade, tiles: [], half: J.half, names: J.names, cache: {} };
    /* a tile, taken apart: surfaces, edge lines, houses, standing things (metres from the middle ox, oy) */
    M.tile = function (n) {
      if (M.cache[n]) return M.cache[n]; var p = J.tiles[n][0], x = n % tx, y = Math.floor(n / tx), t = { n: n, ox: -J.half[0] + x * T + T / 2, oy: -J.half[1] + y * T + T / 2, s: [], l: [], b: [], th: [] }, k, c, q, j; k = U[p++];
      while (k--) { q = { k: U[p], nv: U[p + 1], nt: U[p + 2] }; p += 3; q.v = I.subarray(p, p += q.nv * 2); q.i = U.subarray(p, p += q.nt * 3); t.s.push(q); }
      function pts(c) { var o = []; for (j = 0; j < c; j++, p += 2) o.push([I[p] / 100 + t.ox, I[p + 1] / 100 + t.oy]); return o; }
      k = U[p++]; while (k--) { q = { k: U[p] }; c = U[p + 1]; p += 2; q.p = pts(c); t.l.push(q); }
      k = U[p++]; while (k--) { c = U[p]; q = { z: U[p + 1] / 100, z2: U[p + 2] / 100, f: U[p + 3], s: U[p + 4] & 15, m: U[p + 4] >> 4 }; p += 5; q.p = pts(c); t.b.push(q); }
      k = U[p++]; while (k--) { t.th.push({ k: U[p], x: I[p + 1] / 100 + t.ox, y: I[p + 2] / 100 + t.oy, a: U[p + 3] / 10000, b: U[p + 4] }); p += 5; }
      if (LM) { t.th = LM.things(n, t.th, M.at); LM.lines(n, t.l, M.at); }
      return M.cache[n] = t;
    };
    if (LM) { M.bare = LM.bare; M.cut = LM.cut; } M.count = J.tiles.length; M.at = function (x, y) { var a = Math.floor((x + J.half[0]) / T), b = Math.floor((y + J.half[1]) / T); return a < 0 || b < 0 || a >= tx || b >= M.count / tx ? -1 : b * tx + a; };
    /* the roads: edges with their points, the length along them, and a net of squares to find the nearest quickly */
    M.nodes = J.nodes.map(function (p) { return { p: p, e: [] }; }); M.net = {};
    M.edges = J.edges.map(function (e, n) {
      var q = { n: n, a: e[0], b: e[1], c: e[2], w: e[3], ow: e[4], paved: e[5], name: J.names[e[6]], lim: e[7], out: e[8] & 1, ring: e[8] >> 1, p: [], s: [0] }; for (i = 0; i < e[9].length; i += 2) q.p.push([e[9][i], e[9][i + 1]]);
      for (i = 1; i < q.p.length; i++) { var a = q.p[i - 1], b = q.p[i], l = hyp(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 20)), seen = {}; q.s.push(q.s[i - 1] + l); for (var j = 0; j <= m; j++) for (var u = -1; u < 2; u++) for (var v = -1; v < 2; v++) { var k = Math.floor((a[0] + (b[0] - a[0]) * j / m) / CELL) + u + ',' + (Math.floor((a[1] + (b[1] - a[1]) * j / m) / CELL) + v); if (!seen[k]) { seen[k] = 1; (M.net[k] = M.net[k] || []).push([q, i]); } } }
      q.L = q.s[q.s.length - 1]; M.nodes[q.a].e.push(q); M.nodes[q.b].e.push(q); return q;
    });
    /* the nearest road: {e, s along it, d metres to the right of the middle, h direction of the line}; with a heading, roads that run that way come first */
    M.nearest = function (x, y, head, ok) {
      var l = M.net[Math.floor(x / CELL) + ',' + Math.floor(y / CELL)] || [], best = null, bd = 1e9; l.forEach(function (q) {
        var e = q[0], a = e.p[q[1] - 1], b = e.p[q[1]]; if (ok && !ok(e)) return; var dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy; if (!n) return; var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)), d = hyp(x - a[0] - dx * t, y - a[1] - dy * t), h = Math.atan2(dy, dx), z = head == null ? d : d + 5 * Math.abs(Math.sin(head - h));
        if (z < bd) { bd = z; var r = Math.sqrt(n); best = { e: e, s: e.s[q[1] - 1] + t * r, d: ((y - a[1]) * dx - (x - a[0]) * dy) / r, off: d, h: h }; } }); return best;
    };
    M.on = function (e, s, d) { s = Math.max(0, Math.min(e.L, s)); var i = 1; while (i < e.s.length - 1 && e.s[i] < s) i++; var a = e.p[i - 1], b = e.p[i], l = e.s[i] - e.s[i - 1] || 1, t = (s - e.s[i - 1]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * t - dy * (d || 0), y: a[1] + (b[1] - a[1]) * t + dx * (d || 0), h: Math.atan2(dy, dx) }; };
    /* the middle of the lane for someone who drives along the line (k 1) or against it (-1): the right-hand side */
    M.lane = function (e, k) { return e.ow ? (e.w > 6.4 ? e.w / 4 : 0) : (k || 1) * e.w / 4; };
    /* what can be hit near a place: houses, posts, barriers; and the kerbs */
    M.around = function (x, y, R) {
      var solid = [], kerbs = [], seen = {}; [-R, R].forEach(function (a) { [-R, R].forEach(function (b) { var n = M.at(x + a, y + b); if (n < 0 || seen[n]) return; seen[n] = 1; var t = M.tile(n);
        t.b.forEach(function (q) { if (LM && LM.gone(q)) return; var g = q.box || (q.box = q.p.reduce(function (o, p) { return [Math.min(o[0], p[0]), Math.min(o[1], p[1]), Math.max(o[2], p[0]), Math.max(o[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9])); if (g[0] < x + R && g[2] > x - R && g[1] < y + R && g[3] > y - R) solid.push(q.ring || (q.ring = q.p.concat([q.p[0]]))); });
        t.th.forEach(function (q) { if (Math.abs(q.x - x) > R || Math.abs(q.y - y) > R || q.k === 3 || q.k === 13 || q.k === 17) return; var z = q.k === 6 ? 0.5 : q.k >= 10 || q.k === 4 || q.k === 7 ? 0.16 : 0.08; var c = [[[q.x - z, q.y - z], [q.x + z, q.y + z]], [[q.x - z, q.y + z], [q.x + z, q.y - z]]]; c[0].k = c[1].k = 'post'; solid.push(c[0], c[1]); });
        t.l.forEach(function (q) { if (q.k === 2 || q.k > 3 && q.k < 7) return; for (var i = 1; i < q.p.length; i++) { var a = q.p[i - 1], b = q.p[i]; if (Math.min(a[0], b[0]) < x + R && Math.max(a[0], b[0]) > x - R && Math.min(a[1], b[1]) < y + R && Math.max(a[1], b[1]) > y - R) (q.k < 2 ? kerbs : solid).push([a, b]); } }); }); });
      J.wall.forEach(function (w) { if (Math.abs(w[0] - x) < R + 9 && Math.abs(w[1] - y) < R + 9) solid.push([[w[0], w[1]], [w[2], w[3]]]); }); if (LM) solid = solid.concat(LM.solid(x, y, R)); if (CM) solid = solid.concat(CM.solid(M, x, y, R));
      if (YD) solid = solid.concat(YD.solid(M, x, y, R));                /* poles, gate pillars, walls between plots, parked cars: yards.js */
      if (RS && YD) { side(M); solid = solid.concat(RS.solid(M, x, y, R)); }      /* guard rails: roadside.js */
      return { solid: solid, kerbs: kerbs };
    };
    return M;
  }
  /* another part of the town (regions.js): the map that is here is let go; an answer that comes late for the old part is not taken */
  function from(u) { URL_ = u; W = null; WAIT = null; }
  function load(base) { var u = base || URL_, mine; return WAIT || (mine = WAIT = Promise.all([fetch(u + 'json').then(function (r) { if (!r.ok) throw 0; return r.json(); }), fetch(u + 'bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(function (q) { var w = make(q[0], q[1]); if (WAIT === mine) W = w; return w; }).then(function (w) { return YD ? YD.load().then(function () { return w; }) : w; }).catch(function (e) { if (WAIT === mine) WAIT = null; throw e; })); }

  /* ---------- the drive ---------- */
  function spot(id) {
    var q = SPOTS.find(function (z) { return z.id === id; }) || SPOTS[0], best = null, bd = 1e9; if (q.p) return q.p; if (q.on) { var o = W.nearest(q.on[0], q.on[1], q.on[2], function (e) { return !e.out; }), ok = o.e.ow || Math.cos(q.on[2] - o.h) >= 0 ? 1 : -1, op = W.on(o.e, o.s, ok * Math.abs(W.lane(o.e, ok))); return q.p = { x: op.x, y: op.y, h: norm(op.h + (ok < 0 ? PI : 0)), e: o.e }; } if (q.cam && cams().length) return q.p = CM.start(W); if (q.zebra != null) { var y = WK.zebras(W)[q.zebra], g = W.on(y.e, y.s - Math.min(70, y.s - 6), Math.max(0, y.e.w / 2 - 1.75)); return q.p = { x: g.x, y: g.y, h: g.h, e: y.e }; } if (q.post != null) { var P = posts()[q.post], b = P.legs.filter(function (l) { return l.into && l.e.L > 60; }).sort(function (x, y) { return x.g - y.g || y.e.L - x.e.L; })[0], z = Math.min(78, b.e.L - 14), at = W.on(b.e, b.k > 0 ? b.e.L - z : z, b.k * Math.abs(W.lane(b.e, b.k))); return q.p = { x: at.x, y: at.y, h: norm(at.h + (b.k < 0 ? PI : 0)), e: b.e }; }
    W.edges.forEach(function (e) { if (e.out || !e.paved !== !!q.earth || e.L < 45 || q.cls.indexOf(e.c) < 0) return; var p = W.on(e, e.L * 0.4), d = hyp(p.x - q.at[0], p.y - q.at[1]); if (d < bd) { bd = d; best = e; } });
    var p = W.on(best, best.L * 0.4, best.ow ? Math.max(0, best.w / 2 - 1.75) : best.w / 4 + 0.25); return q.p = { x: p.x, y: p.y, h: p.h, e: best };
  }
  function course(id, cat, at) {
    var p = at || spot(id.slice(5)), v = V.VEH[V.OF[cat]], c = { id: id, cat: cat, free: 1, world: W, train: 1, grade: W.grade, solid: [], kerbs: [], lines: [], bars: [], labels: [], arrows: [], path: [], end: 1e9, view: [p.x - 60, p.y - 60, p.x + 60, p.y + 60],
      start: { x: p.x - Math.cos(p.h) * v.wb / 2, y: p.y - Math.sin(p.h) * v.wb / 2, h: p.h } }, was = null;
    c.streets = { H: W.H, grade: W.grade, parked: [], q: { legs: [] }, roads: [], box: c.view, free: 1 };
    function near(s, now) { if (!now && was && hyp(s.x - was[0], s.y - was[1]) < 6) return; was = [s.x, s.y]; var q = W.around(s.x, s.y, 22); c.solid = q.solid; c.kerbs = q.kerbs; c.cops.forEach(function (o) { c.solid = c.solid.concat(o.box); }); c.still = c.solid; }
    /* who comes to a junction with an officer: the vehicles on its roads, how far from the middle; box: somebody is still in the middle */
    function comers(P, r, mx, my) {
      var o = [], s = r.s, m = r.m, l; o.box = false; function add(x, y, h, v, leg, me) { var dx = P.x - x, dy = P.y - y, d = hyp(dx, dy); if (d < 7 && v > 0.3) o.box = true; if (leg && leg.into && d < 75 && dx * Math.cos(h) + dy * Math.sin(h) > d * 0.3) o.push({ x: x, y: y, v: v, leg: leg, d: d, me: me }); }
      if (m.at && !m.off) { l = P.legs.find(function (e) { return e.e === m.at.e; }); add(mx, my, s.h, Math.abs(s.v), l && Math.cos(s.h - l.h) > 0 ? l : null, 1); }
      if (c.traf) c.traf.list.forEach(function (a) { var e = a.ev[0]; add(a.b.mx, a.b.my, a.h, a.v, e && e.P === P ? e.leg : null); }); return o;
    }
    function go(o, x, y, sp, dt) { var ex = x - o.x, ey = y - o.y, l = hyp(ex, ey), st = Math.min(l, sp * dt); if (l > 0.02) { o.x += ex / l * st; o.y += ey / l * st; o.walk += st; o.v = dt ? st / dt : 0; o.dir = Math.atan2(ey, ex); } else o.v = 0; return l; }
    function turnTo(o, h, dt, sp) { var a = norm(h - o.h), k = (sp || 2.6) * dt; o.h = norm(o.h + Math.max(-k, Math.min(k, a))); return Math.abs(a); }
    function boxed(o) { var b = 0.22, B = o.box; B[0][0][0] = B[1][0][0] = o.x - b; B[0][1][0] = B[1][1][0] = o.x + b; B[0][0][1] = B[1][1][1] = o.y - b; B[0][1][1] = B[1][0][1] = o.y + b; }
    /* a step aside for a vehicle that will come over the place (x, y) in the next two seconds: [x, y] or null */
    function aside(x, y, s, mx, my) {
      var tx = 0, ty = 0, best = 1e9, yaw = s.v * Math.tan((s.steer || 0) * v.max * PI / 180) / v.wb, n = Math.abs(s.v) > 0.4 ? 9 : 1, X = mx, Y = my, h = s.h;
      for (var i = 0; i < n; i++) { var c1 = Math.cos(h), s1 = Math.sin(h), bx = x - X, by = y - Y, al = bx * c1 + by * s1, la = -bx * s1 + by * c1, gap = v.W / 2 + 1.2 - Math.abs(la); if (Math.abs(al) < v.L / 2 + 0.9 && gap > 0 && i * 10 - gap < best) { best = i * 10 - gap; tx = -s1 * (la < 0 ? -gap : gap); ty = c1 * (la < 0 ? -gap : gap); } X += c1 * s.v * 0.25; Y += s1 * s.v * 0.25; h += yaw * 0.25; }
      if (c.traf && !tx && !ty) c.traf.list.forEach(function (a) { var B = a.b, w = x - B.mx, z = y - B.my; if (Math.abs(w) > 14 || Math.abs(z) > 14) return; var al = w * B.c + z * B.s, la = -w * B.s + z * B.c, gap = B.hw + 0.75 - Math.abs(la); if (gap > 0 && al > -a.veh.L / 2 - 0.6 && al < a.veh.L / 2 + 1 + B.v * 1.3) { tx = -B.s * (la < 0 ? -gap : gap); ty = B.c * (la < 0 ? -gap : gap); } });
      return tx || ty ? [tx, ty] : null;
    }
    /* the officers. The one in the middle looks who is there (order.js), turns to them, stops them, lets them go, and rests when the road is empty. The other one watches from the footpath */
    function duty(r, dt) {
      var s = r.s, m = r.m, rnd = r.o.rand || Math.random, ca = Math.cos(s.h), sa = Math.sin(s.h), mx = s.x + ca * v.wb / 2, my = s.y + sa * v.wb / 2; r.blow = null;
      c.duty.forEach(function (P) {
        var d = hyp(mx - P.x, my - P.y); if (d > 260) return; var o = P.men[0], w = P.men[1], z = P.now, who = comers(P, r, mx, my), there = hyp(o.x - P.x, o.y - P.y) < 4.2, b = OR.step(P, dt, who, who.box, there); z = P.now; if (b && d < 90) r.blow = { k: b, vol: Math.max(0.12, 1 - d / 95) };
        /* where he stands: in the middle while he directs; on a quiet road he walks a few steps now and then */
        P.idle -= dt; if (z.g !== null) { P.ox = P.oy = 0; P.idle = 6; } else if (P.idle < 0) { P.idle = 9 + rnd() * 9; var q = rnd() * 6.283, k = rnd() < 0.4 ? 0 : 1.1 + rnd() * 1.3; P.ox = Math.cos(q) * k; P.oy = Math.sin(q) * k; P.look = Math.floor(rnd() * P.legs.length); }
        var A = aside(P.x + (P.ox || 0), P.y + (P.oy || 0), s, mx, my), l = go(o, P.x + (A ? A[0] : P.ox || 0), P.y + (A ? A[1] : P.oy || 0), A ? 2.6 : there ? 1 : 1.35, dt); o.px = o.x - P.x; o.py = o.y - P.y;
        var g = z.g, st = g < 0 ? P.near[1 - z.next] || P.near[z.next] : g === null ? null : P.near[1 - g], pass = g === null || g < 0 ? null : P.near[g], see = g < 0 ? st : st && !pass ? st : pass, a = 0;
        o.z = z.t; o.g = g;
        if (!there || l > 0.4 && !A) { o.act = 'stand'; if (o.v > 0.2) turnTo(o, o.dir, dt, 3.4); }
        else if (g === null) { o.act = 'stand'; see = who.sort(function (a, b) { return a.d - b.d; })[0]; turnTo(o, see ? Math.atan2(see.y - o.y, see.x - o.x) : P.legs[(P.look || 0) % P.legs.length].h + PI, dt, 1.5); }
        else if (g < 0) { a = st ? turnTo(o, Math.atan2(st.y - o.y, st.x - o.x), dt, 3.2) : 0; o.act = 'up'; }                     /* an arm up: everybody stops; he looks at the one he stops */
        else if (st) { a = turnTo(o, st.leg.h + PI, dt, 3); o.act = a > 0.7 ? 'up' : pass && z.t % 6 > 1.4 && z.t % 6 < 4.6 ? 'wave' : 'arms'; }   /* chest to those who wait, arms along the way that goes */
        else if (pass) { var h0 = pass.leg.h + PI; if (P.sd == null || z.t < 0.1) P.sd = Math.cos(o.h - h0 - 0.7) > Math.cos(o.h - h0 + 0.7) ? 1 : -1; turnTo(o, h0 + 0.7 * P.sd, dt, 3); o.act = pass.d < 48 && z.t % 7 < 3.4 ? 'beckon' : 'stand'; }   /* nobody to stop: he waves on the one who comes */
        else { o.act = 'stand'; }
        o.face = see ? norm(Math.atan2(see.y - o.y, see.x - o.x) - o.h) : g === null ? 0.7 * Math.sin(r.t * 0.35 + P.i) : 0; boxed(o);
        if (w) watch(P, w, o, d, r, dt, mx, my, rnd); if (!dt || !m.at) return;
        /* what the learner does with it */
        var leg = P.legs.find(function (e) { return e.e === m.at.e; }), f = hyp(P.x - (s.x + ca * (v.L - v.ro)), P.y - (s.y + sa * (v.L - v.ro))), into = leg && Math.cos(s.h - leg.h) > 0.6 && s.v > -0.2, may = leg && g === leg.g, line = leg && leg.far || P.line;
        if (into && g !== null && f < 34 + line * 1.7 && f > line - 1.2) { m.pol = o; m.sig = may ? 'go' : 'stop'; if (m.sigw !== P.i + m.sig) { m.sigw = P.i + m.sig; r.note(may ? 'note.cop_go' : g < 0 ? 'note.cop_all' : 'note.cop_stop'); } if (!may && Math.abs(s.v) < 0.2 && f < line + 14) m.waited = P.i + 1; }
        else if (m.pol && m.pol.P === P) { if (into && f <= line - 1.2) { if (m.sig === 'stop' && z.t > 1.2 && s.v > 0.6) { m.cop.bad++; r.last['note.cop_bad'] = null; r.note('note.cop_bad'); } else if (m.sig === 'go' && m.waited === P.i + 1) { m.cop.ok++; r.note('note.cop_ok'); } } m.pol = null; m.sig = null; m.sigw = null; m.waited = 0; }
      });
    }
    /* the second officer: stands on the footpath, looks at the traffic, walks a few metres, writes nothing and orders nothing. When the road has been empty for a while the two change places */
    function watch(P, w, o, d, r, dt, mx, my, rnd) {
      var C = P.at_, near = null, nd = 45; w.idle = (w.idle == null ? 8 + rnd() * 10 : w.idle) - dt; if (w.idle < 0 && C.to) { w.idle = 14 + rnd() * 16; w.far = !w.far; }
      var T = w.far && C.to ? C.to : C, A = d < 60 || c.traf ? aside(T.x, T.y, r.s, mx, my) : null, l = go(w, T.x + (A ? A[0] : 0), T.y + (A ? A[1] : 0), A ? 2.6 : 1.25, dt); if (l > 0.3 && w.v > 0.2) { turnTo(w, w.dir, dt, 3); w.act = 'stand'; w.face = 0; }
      else { if (c.traf) c.traf.list.forEach(function (a) { var q = hyp(a.b.mx - w.x, a.b.my - w.y); if (q < nd) { nd = q; near = a.b; } }); if (hyp(mx - w.x, my - w.y) < nd) near = { mx: mx, my: my }; turnTo(w, Math.atan2(P.y - w.y, P.x - w.x), dt, 1.6); w.act = 'watch'; w.face = near ? norm(Math.atan2(near.my - w.y, near.mx - w.x) - w.h) : 0.6 * Math.sin(r.t * 0.3 + P.i * 2); }
      boxed(w); if (P.quiet > 14 && P.since > 60 && P.now.g === null && l < 0.3 && d > 45) { P.since = 0; P.men.reverse(); w.idle = null; o.idle = 20; o.far = false; }
    }
    /* the lights: what the learner does with them. Entering on red is told once; at amber one stops when there is still room */
    function lit(r, dt) {
      var s = r.s, m = r.m, q = m.at, i; for (i = 0; i < c.lights.length; i++) { var P = c.lights[i]; if (hyp(s.x - P.x, s.y - P.y) < 320) OR.show(W, P, r.t); }
      if (!q || !dt) return; var P1 = null, leg = null; c.lights.forEach(function (P) { P.legs.forEach(function (l) { if (l.e === q.e && l.into && Math.cos(s.h - l.h) > 0.2) { P1 = P; leg = l; } }); });
      var K = m.lamp; if (K && (!leg || K.leg !== leg)) { if (hyp(s.x - K.P.x, s.y - K.P.y) < 40 && !K.over) over(r, K); m.lamp = null; }
      if (!leg || P1.boss) return; var f = (leg.k > 0 ? leg.e.L - q.s : q.s) + v.wb / 2 - (v.L - v.ro) - leg.line, on = OR.shows(OR.lamp(P1, r.t), leg.g); if (f > 55 || m.off) return; K = m.lamp || (m.lamp = { P: P1, leg: leg, on: null, f: f, t: 0 }); K.f = f; K.t = K.on === on ? K.t + dt : 0;
      if (!K.over && f > 0 && on !== K.on) r.note('note.light_' + on); K.on = on; if (on === 'red' && f > -0.5 && f < 14 && Math.abs(s.v) < 0.2) K.waited = 1; if (!K.over && f < -1) over(r, K);
    }
    function over(r, K) { var m = r.m; K.over = 1; if (r.s.v < 0.4) return; if (K.on === 'red' && K.t > 0.6) { m.light_.bad++; r.last['note.light_bad'] = null; r.note('note.light_bad'); } else if (K.on === 'green' && K.waited) { m.light_.ok++; r.note('note.light_ok'); } }
    /* an officer in the middle of a junction with lights: he stands at (a, b), and each road keeps its own stop line */
    function boss(P, a) { P.home = P.home || [P.x, P.y]; P.x = a[0]; P.y = a[1]; P.who = 'a'; P.legs.forEach(function (l) { var q = W.on(l.e, l.k > 0 ? l.e.L - l.line : l.line); l.far = hyp(q.x - P.x, q.y - P.y); }); c.duty = c.duty.concat([P]); }
    cams(); c.near = near; c.cops = []; c.duty = []; c.lights = []; c.guards = []; c.begin = function (r) { c.duty = posts(); c.lights = OR.lights(W); c.lights.forEach(function (P) { if (P.home) { P.x = P.home[0]; P.y = P.home[1]; } P.boss = r.o.boss && r.o.boss.id === P.id ? 1 : 0; if (P.boss) boss(P, r.o.boss.at); }); c.lamps = []; c.stops = []; c.lights.forEach(function (P) { c.lamps = c.lamps.concat(OR.show(W, P, r.t)); c.stops = c.stops.concat(OR.stops(W, P)); });
      function man(P, who, x, y, h) { return { k: 'ped', cop: 'officer-' + who, P: P, x: x, y: y, h: h, px: 0, py: 0, v: 0, walk: 0, act: 'stand', face: 0, box: [0, 1].map(function () { var l = [[0, 0], [0, 0]]; l.k = 'man'; return l; }), fa: 0.4, fb: 0.4 }; } var seconds = [];
      c.cops = c.duty.map(function (P) { OR.begin(P); P.ox = P.oy = 0; P.men = [man(P, P.who, P.x, P.y, P.axis + PI / 2)]; P.at_ = P.two && OR.corners(W, P)[0]; if (P.at_) { P.men.push(man(P, { a: 'b', b: 'c', c: 'a' }[P.who], P.at_.x, P.at_.y, 0)); seconds.push(P.men[1]); } return P.men[0]; }).concat(seconds);
      /* at the lights an officer only watches */
      c.lights.forEach(function (P, i) { var C = !P.boss && OR.corners(W, P)[0]; if (!C) return; P.at_ = C; P.quiet = 0; var w = man(P, 'abc'[i % 3], C.x, C.y, 0); P.men = [w]; c.cops.push(w); c.guards.push([P, w]); }); r.npcs = c.cops; c.cam = CM ? CM.make(W, V.kmh) : null; c.traf = r.o.traffic ? TR.make(W, { n: TR.LEVELS[r.o.traffic], rnd: r.o.rand, posts: posts().concat(c.lights), zebras: WK.zebras(W), halts: SP ? SP.halts(W) : [], signal: signal }) : null; c.walk = r.o.traffic ? WK.make(W, { n: WK.LEVELS[r.o.traffic], rnd: r.o.rand }) : null; r.m.foot = { ok: 0, bad: 0 }; r.m.cop = { ok: 0, bad: 0 }; r.m.light_ = { ok: 0, bad: 0 }; r.m.seen = {}; r.m.names = 0; near(r.s); c.look(r); if (c.traf) { c.traf.fill(r.s, v, r.m.at); c.walk.step(0, r, v, c.traf.list); r.npcs = c.cops.concat(c.traf.list, c.walk.list); } if (c.cam) { c.cam.step(0, r, v); r.npcs = r.npcs.concat(c.cam.people); } duty(r, 0); };
    /* where we are: road, side, limit. Nothing is judged here; only what helps a learner is said */
    c.look = function (r) {
      var s = r.s, m = r.m, x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, q = W.nearest(x, y, s.h); m.at = q; m.off = !q || q.off > q.e.w / 2 + 1; if (!q || m.off) return;
      m.k = Math.cos(s.h - q.h) >= 0 ? 1 : -1; m.name = q.e.name; m.lim = q.e.lim || (c.cam && c.cam.on ? c.cam.on.lim : 0); if (m.name && !m.seen[m.name]) { m.seen[m.name] = 1; m.names++; }
    };
    /* other vehicles are not walls: both are pushed (impact.js). The learner's slide sideways and turn die away on the tyres; walls stay walls */
    function touch(r, dt) {
      var s = r.s, m = r.m, g = m.bd || (m.bd = Object.assign(IM.of(s.type, v, v.m + 80), { sl: 0, w: 0 })), c0 = Math.cos(s.h), s0 = Math.sin(s.h), x = s.x, y = s.y, h = s.h; g.met = 0;
      if (g.sl || g.w) { s.h = norm(s.h + g.w * dt); s.x -= s0 * g.sl * dt; s.y += c0 * g.sl * dt; g.sl = g.sl > 0 ? Math.max(0, g.sl - 7 * dt) : Math.min(0, g.sl + 7 * dt); g.w = g.w > 0 ? Math.max(0, g.w - 3 * dt) : Math.min(0, g.w + 3 * dt); if (wall(s)) { s.x = x; s.y = y; s.h = h; g.sl = g.w = 0; } }
      x = s.x; y = s.y; h = s.h; c0 = Math.cos(h); s0 = Math.sin(h); g.h = h; g.x = x + c0 * g.mid; g.y = y + s0 * g.mid; g.vx = c0 * s.v - s0 * g.sl; g.vy = s0 * s.v + c0 * g.sl;
      var q = c.traf.meet(g); if (!g.met) return; var u = g.vx * c0 + g.vy * s0, dv = hyp(g.vx - c0 * s.v, g.vy - s0 * s.v); s.v = Math.abs(u) < 0.02 ? 0 : u; g.sl = Math.max(-5, Math.min(5, -g.vx * s0 + g.vy * c0)); g.w = Math.max(-2.2, Math.min(2.2, g.w)); if (Math.abs(g.sl) < 0.05) g.sl = 0; if (Math.abs(g.w) < 0.03) g.w = 0;
      s.x = g.x - c0 * g.mid; s.y = g.y - s0 * g.mid; if (wall(s)) { s.x = x; s.y = y; s.v = 0; g.sl = g.w = 0; }
      if (q.v > 0.35) { s.ev.push(q.v > 2 ? 'hit.car' : 'hit.tap'); s.jolt = Math.max(s.jolt, Math.min(1, 0.12 + dv / 5)); if (q.v > 1.4) r.note('note.hitcar'); else if (!(r.t - m.hitT < 5)) r.note('note.tapcar'); if (q.v > 1.4 && !(r.t - m.hitT < 2)) { m.hits = (m.hits || 0) + 1; m.hitT = r.t; } }
    }
    function wall(s) { var b = V.shape(s); return c.solid.some(function (l) { return V.hits(b, l); }); }
    c.check = function (r, dt) {
      var s = r.s, m = r.m, q; duty(r, dt); lit(r, dt); c.guards.forEach(function (q) { var P = q[0], d = hyp(s.x - P.x, s.y - P.y); if (d < 260) watch(P, q[1], q[1], d, r, dt, s.x + Math.cos(s.h) * v.wb / 2, s.y + Math.sin(s.h) * v.wb / 2, r.o.rand || Math.random); }); if (c.after) c.after(r, dt);   /* the officer who stops the learner: mission.js */
      if (c.traf) c.traf.people = c.walk.list; near(s); if (c.cam) { c.cam.step(dt, r, v); if (!c.traf) r.npcs = c.cops.concat(c.cam.people); }
      if (c.traf) { c.traf.wet = s.wet; c.traf.step(dt, s, v, m.at, r.t); if (c.traf.honk) { r.honk = c.traf.honk; c.traf.honk = null; } c.walk.step(dt, r, v, c.traf.list); r.npcs = c.cops.concat(c.traf.list, c.walk.list, c.cam ? c.cam.people : []); c.solid = c.still; touch(r, dt); } m.km = (s.odo - (m.o0 == null ? m.o0 = s.odo : m.o0)) / 1000; if (r.t - (m.lt || 0) < 0.1) return; dt = r.t - (m.lt || 0); m.lt = r.t; c.look(r); q = m.at;
      if (m.off || !q || Math.abs(s.v) < 1.4 || s.gear === 'R') { m.wt = 0; return; }
      var wrong = q.e.ow ? m.k < 0 && q.e.L > 25 : q.e.c < 7 && q.e.w > 6 && q.d * m.k < -0.9 && q.s > 14 && q.s < q.e.L - 14, straight = Math.abs(Math.sin(s.h - q.h)) < 0.35;
      m.wt = wrong && straight ? (m.wt || 0) + dt : 0; if (m.wt > (q.e.ow ? 0.8 : 2.2)) { r.note(q.e.ow ? 'note.oneway' : 'note.right'); m.wt = -4; }
      if (c.cam && c.cam.on) m.ot = 0; else                                       /* near a camera its own words say it */
      if (m.lim && V.kmh(s) > m.lim + 5) { m.ot = (m.ot || 0) + dt; if (m.ot > 1.5) { r.note('note.limit'); m.ot = -6; } } else m.ot = 0;
    };
    return c;
  }
  function run(id, cat, o) { o = o || {}; var c = course(id, cat, o.at), v = V.VEH[V.OF[cat]], s = V.make(V.OF[cat], { x: c.start.x, y: c.start.y, h: c.start.h, easy: !!o.easy }); s.hand = 1; if (o.ready) { s.on = true; s.w = v.idle / RPM; s.belt = true; if (!v.auto) s.clutch = 1; } return V.begin(c, s, o); }
  /* put the vehicle back in its lane on the nearest road, standing still */
  function rescue(r) { var s = r.s, v = V.VEH[s.type], q = W.nearest(s.x, s.y, s.h, function (e) { return !e.out; }) || { e: r.c.start && spot(r.c.id.slice(5)).e, s: 20, h: 0 }, k = q.e.ow || Math.cos(s.h - q.h) >= 0 ? 1 : -1, p = W.on(q.e, Math.max(3, Math.min(q.e.L - 3, q.s)), k * Math.abs(W.lane(q.e, k))), h = norm(p.h + (k < 0 ? PI : 0)); s.x = p.x - Math.cos(h) * v.wb / 2; s.y = p.y - Math.sin(h) * v.wb / 2; s.h = h; s.v = s.a = s.steer = s.steerT = 0; r.ty = null; r.up = null; r.c.near(s, 1); }
  function plate(n) { return n.toUpperCase().replace(/ STREET$/, ' ST').replace(/ AVENUE$/, ' AVE').replace(/ ROAD$/, ' RD'); }
  /* the map from above, north up: c a 2d canvas, k pixels for a metre. paint.way: the route to show (route.js), also on the screen inside the car */
  function paint(c, w, h, s, k, v, others) {
    /* the way ahead is up: everything turns round the vehicle, which stands low so that more of the road before it is seen. The names stay upright */
    var a = -Math.PI / 2 - s.h, ca = Math.cos(a) * k, sa = Math.sin(a) * k, mx = w / 2, my = h * LOW, X = function (x, y) { return mx + (x - s.x) * ca - (y - s.y) * sa; }, Y = function (x, y) { return my + (x - s.x) * sa + (y - s.y) * ca; }, far = Math.hypot(mx, my) / k, x0 = s.x - far, x1 = s.x + far, y0 = s.y - far, y1 = s.y + far; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#14233c'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; if (!W) return;
    var l = W.edges.filter(function (e) { var b = e.bb || (e.bb = e.p.reduce(function (o, p) { return [Math.min(o[0], p[0]), Math.min(o[1], p[1]), Math.max(o[2], p[0]), Math.max(o[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9])); return b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0; });
    [7, 5, 4, 3, 2, 1, 0].forEach(function (g) { c.beginPath(); l.forEach(function (e) { if ((e.c === 6 ? 5 : e.c) !== g) return; e.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[0], p[1])); }); }); c.strokeStyle = g < 2 ? '#ffd27a' : g < 4 ? '#ffffff' : g < 6 ? '#a9b9d2' : '#6f819f'; c.lineWidth = Math.max(1.6, [9, 9, 8, 7, 5, 5, 5, 4][g] * k); c.stroke(); });
    var way = paint.way; if (way) { c.beginPath(); way.pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[0], p[1])); }); c.strokeStyle = '#0b2a63'; c.lineWidth = Math.max(6, w / 28); c.stroke(); c.strokeStyle = '#4d9bff'; c.lineWidth = Math.max(3.5, w / 46); c.stroke(); var ex = X(way.end.x, way.end.y), ey = Y(way.end.x, way.end.y), g = Math.max(5, w / 34); c.beginPath(); c.arc(ex, ey, g, 0, 7); c.fillStyle = '#ffb703'; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(2, w / 90); c.fill(); c.stroke(); }
    (others || []).forEach(function (q) { var x = X(q.x, q.y), y = Y(q.x, q.y), r = Math.max(2.2, w / 90); if (x < 0 || y < 0 || x > w || y > h) return; c.beginPath(); c.arc(x, y, q.cop ? r * 1.7 : r, 0, 7); c.fillStyle = q.cop ? '#c8f03c' : q.fig ? '#ffffff' : '#7fd0ff'; c.fill(); });
    c.font = '600 ' + Math.max(11, Math.round(w / 22)) + 'px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.strokeStyle = '#14233c'; c.lineWidth = 4; W.J.places.forEach(function (p) { var x = X(p[1], p[2]), y = Y(p[1], p[2]); var m = c.measureText(p[0]).width / 2 + 5; if (x < m || y < 16 || x > w - m || y > h - 8 || Math.abs(x - w / 2) < m + 12 && Math.abs(y - my) < 26) return; c.strokeText(p[0], x, y); c.fillText(p[0], x, y); });
    var z = Math.max(8, w / 17); c.save(); c.translate(mx, my); c.rotate(-Math.PI / 2); c.beginPath(); c.moveTo(z * 1.3, 0); c.lineTo(-z, z * 0.85); c.lineTo(-z * 0.5, 0); c.lineTo(-z, -z * 0.85); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#0b1220'; c.lineWidth = z * 0.55; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = z * 0.28; c.stroke(); c.fillStyle = '#ff8a00'; c.fill(); c.restore();
    north(c, w * 0.1 + 4, h - w * 0.1 - 4, Math.max(9, w / 22), a);
  }
  var LOW = 0.66;
  /* where north is, now that the map turns */
  function north(c, x, y, r, a) { c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r * 1.25, 0, 7); c.fillStyle = 'rgba(8,16,32,.8)'; c.fill(); c.rotate(a); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.5, 0); c.lineTo(-r * 0.5, 0); c.closePath(); c.fillStyle = '#ff6b5e'; c.fill(); c.beginPath(); c.moveTo(0, r); c.lineTo(r * 0.5, 0); c.lineTo(-r * 0.5, 0); c.closePath(); c.fillStyle = '#c9d5ea'; c.fill(); c.restore();
  }
  return { cams: cams, posts: posts, signal: signal, plate: plate, rescue: rescue, paint: paint, SPOTS: SPOTS, POSTS: POSTS, load: load, from: from, make: make, set: function (w) { W = w; }, get: function () { return W; }, ready: function () { return !!W; }, is: function (id) { return /^free-/.test(id); }, spot: spot, course: course, side: side, run: run, norm: norm, list: function () { return SPOTS.map(function (q) { return 'free-' + q.id; }); } };
});
