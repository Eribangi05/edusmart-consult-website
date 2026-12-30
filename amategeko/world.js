/* world.js: driving freely through a real part of Kigali. The ground, the roads and the houses of assets/world/kigali.*, made by
   tools/amategeko/world from open map data. No drawing here (world3d.js) and no second engine: vehicle.js drives, as everywhere.
   Metres; x to the east, y to the south, heading 0 = east, clockwise, as in road.js.
   REAL: where the roads run, how they join, one-way, names, paved or not, limits where the map has them, outlines, hills.
   ESTIMATED: widths, lanes, kerbs, lines, signs without a limit, floors, lamps, trees. The app says so.
     World.load() -> Promise    World.ready()    World.run(id, cat, o) as Road.run    World.SPOTS places to start */
(function (f) { var V = typeof module === 'object' ? require('./vehicle.js') : window.Vehicle, W = f(V); if (typeof module === 'object') module.exports = W; else window.World = W; })(function (V) {
  'use strict';
  var RPM = 30 / Math.PI, PI = Math.PI, W = null, WAIT = null, URL_ = 'assets/world/kigali.', CELL = 40;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* where a drive can begin: a place on a road, found again by its name and the nearest point */
  var SPOTS = [
    { id: 'kimi', at: [-560, 330], t: ['Kimihurura, umuhanda utuje', 'Kimihurura, a quiet street', 'Kimihurura, une rue calme'], d: ['Umuhanda utuje, inzu n’ibiti ku mpande', 'Houses and trees on both sides, a calm place to begin', 'Maisons et arbres des deux côtés, un endroit calme pour commencer'], cls: [4], quiet: 1 },
    { id: 'kcc', at: [-560, -60], t: ['Hafi ya Kigali Convention Centre', 'Near the Kigali Convention Centre', 'Près du Kigali Convention Centre'], d: ['Umuhanda munini, hafi y’amasangano', 'A wide avenue close to a roundabout', 'Une large avenue près d’un rond-point'], cls: [1, 2] },
    { id: 'gish', at: [120, -10], t: ['Gishushu', 'Gishushu', 'Gishushu'], d: ['Umuhanda w’ibyerekezo bibiri bitandukanyijwe n’ubusitani', 'A divided road with a planted strip in the middle', 'Une route à chaussées séparées avec un terre-plein planté'], cls: [1] },
    { id: 'kisi', at: [880, 430], t: ['Kisimenti, ujya ku masangano', 'Kisimenti, towards the roundabout', 'Kisimenti, vers le rond-point'], d: ['Injira mu masangano manini ya Kisimenti', 'Enter the large Kisimenti roundabout', 'Entrez dans le grand rond-point de Kisimenti'], cls: [1, 2, 3] }];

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
      return M.cache[n] = t;
    };
    M.count = J.tiles.length; M.at = function (x, y) { var a = Math.floor((x + J.half[0]) / T), b = Math.floor((y + J.half[1]) / T); return a < 0 || b < 0 || a >= tx || b >= M.count / tx ? -1 : b * tx + a; };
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
        t.b.forEach(function (q) { var g = q.box || (q.box = q.p.reduce(function (o, p) { return [Math.min(o[0], p[0]), Math.min(o[1], p[1]), Math.max(o[2], p[0]), Math.max(o[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9])); if (g[0] < x + R && g[2] > x - R && g[1] < y + R && g[3] > y - R) solid.push(q.ring || (q.ring = q.p.concat([q.p[0]]))); });
        t.th.forEach(function (q) { if (Math.abs(q.x - x) > R || Math.abs(q.y - y) > R || q.k === 3 || q.k === 13 || q.k === 17) return; var z = q.k === 6 ? 0.5 : q.k >= 10 || q.k === 4 || q.k === 7 ? 0.16 : 0.08; solid.push([[q.x - z, q.y - z], [q.x + z, q.y + z]], [[q.x - z, q.y + z], [q.x + z, q.y - z]]); });
        t.l.forEach(function (q) { if (q.k === 2 || q.k > 3 && q.k < 7) return; for (var i = 1; i < q.p.length; i++) { var a = q.p[i - 1], b = q.p[i]; if (Math.min(a[0], b[0]) < x + R && Math.max(a[0], b[0]) > x - R && Math.min(a[1], b[1]) < y + R && Math.max(a[1], b[1]) > y - R) (q.k < 2 ? kerbs : solid).push([a, b]); } }); }); });
      J.wall.forEach(function (w) { if (Math.abs(w[0] - x) < R + 9 && Math.abs(w[1] - y) < R + 9) solid.push([[w[0], w[1]], [w[2], w[3]]]); }); return { solid: solid, kerbs: kerbs };
    };
    return M;
  }
  function load(base) { return WAIT || (WAIT = Promise.all([fetch((base || URL_) + 'json').then(function (r) { if (!r.ok) throw 0; return r.json(); }), fetch((base || URL_) + 'bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(function (q) { return W = make(q[0], q[1]); }).catch(function (e) { WAIT = null; throw e; })); }

  /* ---------- the drive ---------- */
  function spot(id) {
    var q = SPOTS.find(function (z) { return z.id === id; }) || SPOTS[0], best = null, bd = 1e9; if (q.p) return q.p;
    W.edges.forEach(function (e) { if (e.out || !e.paved || e.L < 45 || q.cls.indexOf(e.c) < 0) return; var p = W.on(e, e.L * 0.4), d = hyp(p.x - q.at[0], p.y - q.at[1]); if (d < bd) { bd = d; best = e; } });
    var p = W.on(best, best.L * 0.4, best.ow ? Math.max(0, best.w / 2 - 1.75) : best.w / 4 + 0.25); return q.p = { x: p.x, y: p.y, h: p.h, e: best };
  }
  function course(id, cat, at) {
    var p = at || spot(id.slice(5)), v = V.VEH[V.OF[cat]], c = { id: id, cat: cat, free: 1, world: W, train: 1, grade: W.grade, solid: [], kerbs: [], lines: [], bars: [], labels: [], arrows: [], path: [], end: 1e9, view: [p.x - 60, p.y - 60, p.x + 60, p.y + 60],
      start: { x: p.x - Math.cos(p.h) * v.wb / 2, y: p.y - Math.sin(p.h) * v.wb / 2, h: p.h } }, was = null;
    c.streets = { H: W.H, grade: W.grade, parked: [], q: { legs: [] }, roads: [], box: c.view, free: 1 };
    function near(s, now) { if (!now && was && hyp(s.x - was[0], s.y - was[1]) < 6) return; was = [s.x, s.y]; var q = W.around(s.x, s.y, 22); c.solid = q.solid; c.kerbs = q.kerbs; }
    c.near = near; c.begin = function (r) { r.npcs = []; r.m.seen = {}; r.m.names = 0; near(r.s); c.look(r); };
    /* where we are: road, side, limit. Nothing is judged here; only what helps a learner is said */
    c.look = function (r) {
      var s = r.s, m = r.m, x = s.x + Math.cos(s.h) * v.wb / 2, y = s.y + Math.sin(s.h) * v.wb / 2, q = W.nearest(x, y, s.h); m.at = q; m.off = !q || q.off > q.e.w / 2 + 1; if (!q || m.off) return;
      m.k = Math.cos(s.h - q.h) >= 0 ? 1 : -1; m.name = q.e.name; m.lim = q.e.lim; if (m.name && !m.seen[m.name]) { m.seen[m.name] = 1; m.names++; }
    };
    c.check = function (r, dt) {
      var s = r.s, m = r.m, q; near(s); m.km = (s.odo - (m.o0 == null ? m.o0 = s.odo : m.o0)) / 1000; if (r.t - (m.lt || 0) < 0.1) return; dt = r.t - (m.lt || 0); m.lt = r.t; c.look(r); q = m.at;
      if (m.off || !q || Math.abs(s.v) < 1.4 || s.gear === 'R') { m.wt = 0; return; }
      var wrong = q.e.ow ? m.k < 0 && q.e.L > 25 : q.e.c < 7 && q.e.w > 6 && q.d * m.k < -0.9 && q.s > 14 && q.s < q.e.L - 14, straight = Math.abs(Math.sin(s.h - q.h)) < 0.35;
      m.wt = wrong && straight ? (m.wt || 0) + dt : 0; if (m.wt > (q.e.ow ? 0.8 : 2.2)) { r.note(q.e.ow ? 'note.oneway' : 'note.right'); m.wt = -4; }
      if (m.lim && V.kmh(s) > m.lim + 5) { m.ot = (m.ot || 0) + dt; if (m.ot > 1.5) { r.note('note.limit'); m.ot = -6; } } else m.ot = 0;
    };
    return c;
  }
  function run(id, cat, o) { o = o || {}; var c = course(id, cat, o.at), v = V.VEH[V.OF[cat]], s = V.make(V.OF[cat], { x: c.start.x, y: c.start.y, h: c.start.h, easy: !!o.easy }); s.hand = 1; if (o.ready) { s.on = true; s.w = v.idle / RPM; s.belt = true; if (!v.auto) s.clutch = 1; } return V.begin(c, s, o); }
  /* put the vehicle back in its lane on the nearest road, standing still */
  function rescue(r) { var s = r.s, v = V.VEH[s.type], q = W.nearest(s.x, s.y, s.h, function (e) { return !e.out; }) || { e: r.c.start && spot(r.c.id.slice(5)).e, s: 20, h: 0 }, k = q.e.ow || Math.cos(s.h - q.h) >= 0 ? 1 : -1, p = W.on(q.e, Math.max(3, Math.min(q.e.L - 3, q.s)), k * Math.abs(W.lane(q.e, k))), h = norm(p.h + (k < 0 ? PI : 0)); s.x = p.x - Math.cos(h) * v.wb / 2; s.y = p.y - Math.sin(h) * v.wb / 2; s.h = h; s.v = s.a = s.steer = s.steerT = 0; r.ty = null; r.up = null; r.c.near(s, 1); }
  function plate(n) { return n.toUpperCase().replace(/ STREET$/, ' ST').replace(/ AVENUE$/, ' AVE').replace(/ ROAD$/, ' RD'); }
  /* the map from above, north up: c a 2d canvas, k pixels for a metre */
  function paint(c, w, h, s, k, v) {
    var x0 = s.x - w / 2 / k, x1 = s.x + w / 2 / k, y0 = s.y - h / 2 / k, y1 = s.y + h / 2 / k; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#14233c'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; if (!W) return;
    var l = W.edges.filter(function (e) { var b = e.bb || (e.bb = e.p.reduce(function (o, p) { return [Math.min(o[0], p[0]), Math.min(o[1], p[1]), Math.max(o[2], p[0]), Math.max(o[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9])); return b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0; });
    [7, 5, 4, 3, 2, 1, 0].forEach(function (g) { c.beginPath(); l.forEach(function (e) { if ((e.c === 6 ? 5 : e.c) !== g) return; e.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo']((p[0] - x0) * k, (p[1] - y0) * k); }); }); c.strokeStyle = g < 2 ? '#ffd27a' : g < 4 ? '#ffffff' : g < 6 ? '#a9b9d2' : '#6f819f'; c.lineWidth = Math.max(1.6, [9, 9, 8, 7, 5, 5, 5, 4][g] * k); c.stroke(); });
    c.font = '600 ' + Math.max(11, Math.round(w / 22)) + 'px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.strokeStyle = '#14233c'; c.lineWidth = 4; W.J.places.forEach(function (p) { var x = (p[1] - x0) * k, y = (p[2] - y0) * k; if (x < 0 || y < 0 || x > w || y > h) return; c.strokeText(p[0], x, y); c.fillText(p[0], x, y); });
    var z = Math.max(7, w / 26); c.save(); c.translate(w / 2, h / 2); c.rotate(s.h); c.beginPath(); c.moveTo(z * 1.3, 0); c.lineTo(-z, z * 0.85); c.lineTo(-z * 0.5, 0); c.lineTo(-z, -z * 0.85); c.closePath(); c.fillStyle = '#ffb703'; c.strokeStyle = '#1b1500'; c.lineWidth = 2; c.fill(); c.stroke(); c.restore();
  }
  return { plate: plate, rescue: rescue, paint: paint, SPOTS: SPOTS, load: load, make: make, set: function (w) { W = w; }, get: function () { return W; }, ready: function () { return !!W; }, is: function (id) { return /^free-/.test(id); }, spot: spot, course: course, run: run, norm: norm, list: function () { return SPOTS.map(function (q) { return 'free-' + q.id; }); } };
});
