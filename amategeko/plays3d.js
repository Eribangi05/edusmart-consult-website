/* plays3d.js: the learning activities as places in 3D, drawn by scene3d-show.js. Every function gets the box of the picture and gives back how to
   change it. Where WebGL is missing plays.js and plays2.js use their own drawings instead. Lengths are metres; x along the road, y to the right. */
(function () {
  'use strict';
  var P = window.Play, Z = null, U = 0.115, PI = Math.PI;
  function on() { Z = window.Scene3D; return !!(Z && Z.show && Z.on()); }
  function L(a, b, c) { return loc({ rw: a, en: b, fr: c }); }
  function N(x) { return (+x).toFixed(1); }
  /* the picture and a drawing over it, in units of 1/300 of its height */
  function open(stage, spec, over) {
    if (stage.v3) stage.v3.stop(); stage.classList.add('sm-box', 'is-3d'); var v = Z.show(stage, spec), s = stage.querySelector('.p3-over'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'p3-over'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('preserveAspectRatio', 'none'); v.st.cv.insertAdjacentElement('afterend', s); } stage.v3 = v; v.W = 400;
    v.pt = function (x, h, y) { var p = v.at(x, h, y); return p ? [p[0] * v.W, p[1] * 300] : [-999, -999]; };
    v.after = function () { v.W = Math.round(300 * v.st.w / v.st.h) || 400; s.setAttribute('viewBox', '0 0 ' + v.W + ' 300'); s.innerHTML = over ? over(v) : ''; if (v.moved) v.moved(); }; return v;
  }
  function tag(x, y, t, W) { var w = t.length * 8.6 + 22; x = Math.max(w / 2 + 4, Math.min((W || 400) - w / 2 - 4, x)); y = Math.max(18, Math.min(282, y)); return '<rect x="' + N(x - w / 2) + '" y="' + N(y - 14) + '" width="' + N(w) + '" height="28" rx="9" fill="#0c1c38" stroke="#ffc93c" stroke-width="2"/><text x="' + N(x) + '" y="' + N(y + 5.5) + '" text-anchor="middle" font-size="15.500" font-weight="800" fill="#ffc93c">' + t + '</text>'; }
  /* a measure between two points of the scene */
  function measure(v, a, b, t, dy) { var p = v.pt.apply(v, a), q = v.pt.apply(v, b), dx = q[0] - p[0], ey = q[1] - p[1], l = Math.sqrt(dx * dx + ey * ey) || 1, nx = -ey / l * 7, ny = dx / l * 7, s = 'M' + N(p[0]) + ' ' + N(p[1]) + 'L' + N(q[0]) + ' ' + N(q[1]) + 'M' + N(p[0] - nx) + ' ' + N(p[1] - ny) + 'l' + N(2 * nx) + ' ' + N(2 * ny) + 'M' + N(q[0] - nx) + ' ' + N(q[1] - ny) + 'l' + N(2 * nx) + ' ' + N(2 * ny); return '<path d="' + s + '" stroke="#0c1c38" stroke-width="6" fill="none" stroke-linecap="round"/><path d="' + s + '" stroke="#ffc93c" stroke-width="3" fill="none" stroke-linecap="round"/>' + tag((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (dy == null ? -22 : dy), t, v.W); }
  function light(v, x, h, y, r, c, a) { v.halo.push({ p: [x, h, y], r: r, a: a == null ? 1 : a, c: c }); }
  /* where a thing is seen: x, y, width, height in % of the picture */
  function area(v, n, d) { var c = Math.cos(n.h), s = Math.sin(n.h), x1 = 9, y1 = 9, x2 = -9, y2 = -9; for (var i = 0; i < 8; i++) { var f = d[i & 1], b = i & 2 ? d[2] : -d[2], p = v.at(n.x + c * f - s * b, i & 4 ? d[3] : 0, n.y + s * f + c * b); if (!p) continue; x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]); } x1 = Math.max(0.005, x1); x2 = Math.min(0.995, x2); y1 = Math.max(0.005, y1); y2 = Math.min(0.995, y2); return [x1 * 100, y1 * 100, (x2 - x1) * 100, (y2 - y1) * 100]; }

  /* ---------- the lamps of a car ---------- */
  var SPOT = {
    back: { red: [[-1.02, 0.94, 0.72], [44, -44]], ind: [[-0.99, 0.835, -0.72], [-52, 6]], back: [[-1.0, 0.86, 0.56], [34, 58]], plate: [[-1.06, 0.80, 0], [0, -52]] },
    front: { main: [[3.52, 0.71, -0.62], [58, -46]], side: [[3.6, 0.635, 0.66], [-42, 52]], ind: [[3.3, 0.72, 0.81], [-52, -34]], fog: [[3.66, 0.5, -0.7], [54, 44]] }
  };
  function lamps(stage, view) {
    var back = view === 'back', what = null, Y = 1.75, v = open(stage, { key: 'lamps', wx: 'night', amb: [0.72, 0.76, 0.9], seed: 21, env: 'town', garden: 1, list: [{ id: 'c', k: 'car', c: 'white', livery: 1, y: Y, with: back ? [] : [{ k: 'foglamps' }] }], cam: back ? { e: [-5.3, 1.35, Y + 0.35], t: [-0.4, 0.78, Y], fov: 0.62 } : { e: [7.9, 1.3, Y - 0.35], t: [3, 0.70, Y], fov: 0.62 } }, function (v) {
      return Object.keys(SPOT[view]).map(function (k) { var q = SPOT[view][k], p = v.pt(q[0][0], q[0][1], Y + q[0][2]); return '<path d="M' + N(p[0]) + ' ' + N(p[1]) + 'l' + q[1].join(' ') + '" stroke="#ffc93c" stroke-width="2"/><circle cx="' + N(p[0]) + '" cy="' + N(p[1]) + '" r="3.500" fill="#ffc93c"/>'; }).join('');
    }), n = v.get('c');
    v.before = function () {
      n.lit = 0; n.tail = 0; n.brake = 0; n.rev = 0; n.blL = n.blR = 0; [-1, 1].forEach(function (k) { var y = Y + k * 0.72;
        if (what === 'tail' || what === 'plate') light(v, -1.1, 0.94, y, 0.42, [1, 0.1, 0.06], 0.7); if (what === 'stop') light(v, -1.12, 0.94, y, 0.8, [1, 0.08, 0.05]); if (what === 'back') light(v, -1.1, 0.86, Y + k * 0.56, 0.55, [1, 1, 0.95]);
        if (what === 'main') { light(v, 3.66, 0.71, Y + k * 0.62, 0.75); light(v, 3.72, 0.71, Y + k * 0.62, 0.16, [1, 1, 1]); } if (what === 'side') [0.5, 0.58, 0.66, 0.74].forEach(function (e) { light(v, 3.68, 0.635, Y + k * e, 0.13, [1, 1, 0.92]); }); if (what === 'fog') light(v, 3.76, 0.5, Y + k * 0.7, 0.55, [1, 0.95, 0.7]);
        if (what === 'ind' && Z.engine().g.blink !== false) light(v, back ? -1.08 : 3.5, back ? 0.835 : 0.72, Y + k * (back ? 0.72 : 0.81), 0.34, [1, 0.6, 0.05]); });
      if (what === 'tail' || what === 'plate') n.tail = 0.45; if (what === 'stop') n.tail = 1; if (what === 'back') n.rev = 1; if (what === 'main') n.lit = 1; if (what === 'ind') n.blL = n.blR = 1; if (what === 'plate') [-0.18, 0, 0.18].forEach(function (e) { light(v, -1.2, 0.84, Y + e, 0.2, [1, 1, 0.95]); });
    };
    v.draw(); return { keys: Object.keys(SPOT[view]), at: function (k) { var q = SPOT[view][k], p = v.pt(q[0][0], q[0][1], Y + q[0][2]); return [(p[0] + q[1][0]) / v.W * 100, (p[1] + q[1][1]) / 3]; }, view: v, show: function (k) { what = k; if (k === 'ind') v.run(); else v.draw(); } };
  }

  /* ---------- parked at the side of an unlit road ---------- */
  function park(stage, lamp) {
    var far = { pos: 0, low: 1, high: 1, fog: 1 }[lamp], v = open(stage, { key: 'park', wx: 'night', amb: [0.22, 0.25, 0.36], seed: 9, env: 'rural', beam: { p: [3.7, 0.75, 2.4, { low: 34, high: 100, fog: 16 }[lamp] || 1], d: [Math.cos(0.05), -0.05, 0, far ? 1.2 : 0] }, list: [{ id: 'c', k: 'car', c: 'white', livery: 1, y: 2.55, lit: 1, with: [{ k: 'foglamps' }] }], cam: { e: [-5.6, 2.3, -3.4], t: [2.6, 0.7, 2.2], fov: 0.72 } });
    v.before = function () { var n = v.get('c'); n.lit = lamp === 'low' || lamp === 'high' ? 1 : 0; n.tail = 0.5; [-1, 1].forEach(function (k) { light(v, -1.1, 0.94, 2.55 + k * 0.72, 0.5, [1, 0.1, 0.06], 0.9); light(v, 3.66, 0.63, 2.55 + k * 0.66, 0.2, [1, 1, 0.9]); }); if (far) v.halo.push({ p: [lamp === 'high' ? 14 : 9, 0.07, 2.5], r: { low: 8, high: 14, fog: 5 }[lamp], w: 3, flat: 1, f: [1, 0, 0], a: 0.5, c: [1, 0.95, 0.75] }); };
    v.draw(); return v;
  }

  /* ---------- find what breaks the rules ---------- */
  var CAR = [-1.12, 3.75, 0.95, 1.5], TRUCK = [-2.3, 6.3, 1.2, 2.9], BIKE = [-0.4, 1.45, 0.35, 1.75], MOTO = [-0.55, 1.65, 0.4, 1.65];
  var FIND = {
    park: function (f) {
      var list = f.spots.map(function (s, i) { var a = s.a, h = a.deg * PI / 180, m = a.k === 'truck' ? 2.0 : 1.31; return { id: 's' + i, k: a.k, c: { red: 'red', orange: 'orange', grey: 'silver', green: 'green', purple: 'purple', blue: 'blue' }[a.c], x: (a.x - 200) * U - Math.cos(h) * m, y: (a.y - 150) * U - Math.sin(h) * m, h: h, box: a.k === 'truck' ? TRUCK : CAR, up: a.k === 'truck' ? 0.12 : 0 }; });
      return { key: 'fpark', hw: 38 * U, env: 'town', cross: 0, seed: 12, keep: [[-24, 4, 24, 8]], list: list, build: function (M) { M.zebras.push({ p: [0, 57 * U], d: 1 }); }, cam: { e: [0, 42, 24], t: [0, 0, 0.8], fov: 0.74, steep: 1 }, bare: function (x, y) { return Math.abs(y) > 13; } };
    },
    loads: function () {
      return { key: 'floads', hw: 5.2, env: 'rural', seed: 31, list: [{ id: 's0', k: 'truck', c: 'white', x: -8.6, y: -2.6, with: [{ k: 'logs', size: [4.1, 4.3], z: 1.15 }], box: [-4.4, 6.3, 1.2, 2.9] }, { id: 's1', k: 'truck', c: 'silver', x: 4.6, y: -2.6, with: [{ k: 'logs', size: [4.1, 4.3], flag: 1, z: 1.15 }], box: [-4.4, 6.3, 1.2, 2.9] }, { id: 's2', k: 'truck', c: 'green', x: 7.4, y: 2.9, with: [{ k: 'sacks', size: [5.4, 0.9, 2], x: -1.8, z: 1.1 }, { k: 'sit', c: 'red', x: -1.2, z: 2 }, { k: 'sit', c: 'blue', x: 0.2, y: 0.5, z: 2, woman: 0 }, { k: 'sit', c: 'purple', x: 1.5, y: 0.2, z: 2 }], box: [-2.3, 6.3, 1.2, 3.1] }, { id: 's3', k: 'moto', x: -10.2, y: 3.6, hide: ['rider'], with: [{ k: 'rider', c: 'green' }], box: MOTO }, { id: 's4', k: 'moto', x: -4.6, y: 3.6, box: MOTO }], bare: function (x, y) { return y < 0; }, cam: { e: [0.2, 9, 27], t: [0.2, 1.6, 0], fov: 0.66 } };
    },
    riders: function () {
      return { key: 'friders', hw: 5.2, env: 'town', garden: 1, seed: 33, list: [{ id: 's0', k: 'truck', c: 'blue', x: -4.2, y: -2.6, box: [-4.6, 6.3, 1.2, 2.9] }, { id: 'b0', k: 'bike', c: 'orange', x: -8.0, y: -3.5, arms: 'hold' }, { id: 's1', k: 'bike', c: 'red', x: 5.0, y: -2.2, arms: 'off', box: [-0.4, 1.45, 0.4, 2.25] }, { id: 's2', k: 'bike', c: 'blue', x: 9.2, y: -2.2, woman: 0, box: BIKE }, { id: 's3', k: 'car', c: 'white', x: -3.2, y: 4.0, with: [{ k: 'door' }], box: [-4.6, 3.8, 1.35, 1.55] }, { id: 'm3', k: 'moto', x: -7.2, y: 2.7 }, { id: 's4', k: 'moto', x: 6.2, y: 3.2, box: MOTO }], bare: function (x, y) { return y < 0; }, cam: { e: [0.4, 8, 22.5], t: [0.4, 1.4, 0.2], fov: 0.62 } };
    },
    dark: function () {
      return { key: 'fdark', wx: 'night', amb: [0.3, 0.33, 0.44], hw: 7, env: 'town', garden: 1, centre: 'none', seed: 35, list: [{ id: 's0', k: 'car', c: 'white', x: 4.6, y: -4.0, h: PI, lit: 1, box: CAR }, { id: 's1', k: 'car', c: 'silver', x: 4.6, y: -0.6, h: PI, lit: 1, box: CAR }, { id: 's2', k: 'bike', c: 'blue', x: 1.0, y: 1.3, woman: 0, box: BIKE }, { id: 's3', k: 'car', c: 'blue', x: -4.4, y: -2.5, tail: 0.45, box: CAR }, { id: 's4', k: 'car', c: 'red', x: -4.4, y: 2.3, tail: 0.45, box: CAR }], cam: { e: [-14.5, 4.1, -0.6], t: [0, 0.7, -0.6], fov: 0.62 } };
    }
  };
  function find(stage, f) {
    var spec = FIND[f.base](f), v = open(stage, spec); if (f.base === 'dark') v.before = function () { var q = v.get('s0'), H = function (n, h, y, r, c, a) { var s = Math.cos(n.h); light(v, n.x + (s < 0 ? -3.66 : -1.12), h, n.y + y, r, c, a); }; [-0.62, 0.62].forEach(function (k) { H(q, 0.71, k, 0.5); H(v.get('s1'), 0.71, k, 0.5); H(v.get('s3'), 0.94, k * 1.15, 0.36, [1, 0.1, 0.06]); H(v.get('s4'), 0.94, k * 1.15, 0.36, [1, 0.1, 0.06]); H(v.get('s3'), 0.72, k * 0.9, 0.55, [1, 1, 0.95]); }); H(q, 0.62, 0, 0.65, [1, 0.06, 0.04]); H(q, 0.62, 0, 0.24, [1, 0.3, 0.2]); };
    v.draw(); return { view: v, areas: function () { return f.spots.map(function (_, i) { return area(v, v.get('s' + i), spec.list.filter(function (n) { return n.id === 's' + i; })[0].box); }); } };
  }

  /* ---------- put it at the right distance or size ---------- */
  function side(cx, w, more) { return Object.assign({ e: [cx, w * 0.20 + 1.6, w * 0.92 + 2.2], t: [cx, 0.4 + w * 0.09, 0.6], fov: 0.62 }, more); }
  function along(max, w, o) { var k = Math.min(1, w / max); return Object.assign({ k: k, dir: -1, cam: side(-w / 2 + 2.6, w + 9), at: 0 }, o); }
  var MINE = { id: 'm', k: 'car', c: 'white', livery: 1, y: 1.75 };
  function moverX(o, v) { return (o.at || 0) + o.dir * v * o.k - (o.front == null ? 3.75 : o.front); }
  var RULE = {
    zebra: function () { return along(20, 20, { env: 'town', zebra: [2], list: [MINE, { k: 'ped', c: 'red', x: 2, y: 3.9, h: -PI / 2 }] }); },
    cross: function () { return along(24, 19, { env: 'town', cross: 3.5, list: [MINE] }); },
    gap: function () { return along(5, 5, { env: 'town', garden: 1, y: 2.45, list: [Object.assign({}, MINE, { y: 2.45 }), { k: 'car', c: 'orange', x: 1.12, y: 2.45 }], cam: side(-1, 12) }); },
    turn: function () { return along(90, 19, { env: 'town', cross: 3.5, arms: [1], flash: 'blR', list: [MINE] }); },
    sign: function () { return along(240, 19, { env: 'rural', front: 0, y: 4.6, list: [{ id: 'm', k: 'warn', y: 4.6, h: -0.9 }, { k: 'cones', x: 0.6, y: 1.2 }, { k: 'cones', x: 1.8, y: 1.9 }, { k: 'cones', x: 0.6, y: 2.7 }, { k: 'cones', x: 3, y: 1.2 }, { k: 'cones', x: 3, y: 2.7 }] }); },
    follow: function () { return along(95, 19, { env: 'rural', wx: 'night', list: [Object.assign({ lit: 1 }, MINE), { id: 'a', k: 'car', c: 'orange', x: 1.12, y: 1.75, tail: 0.45, lit: 1 }], beam: 1 }); },
    brake: function () { return along(190, 19, { env: 'rural', wx: 'night', list: [Object.assign({ lit: 1 }, MINE), { id: 'a', k: 'car', c: 'orange', x: 1.12, y: 1.75, tail: 1, lit: 1 }], stop: 1 }); },
    walk: function () { return along(100, 19, { env: 'town', zebra: [2], front: 0, y: 4.7, list: [{ id: 'm', k: 'ped', c: 'red', y: 4.7, up: 0.13, v: 0 }] }); },
    convoy: function () { return along(50, 18, { env: 'rural', front: 6.3, cam: side(-9, 32), list: [{ id: 'm', k: 'truck', c: 'green', y: 1.75 }, { k: 'truck', c: 'green', x: 2.3, y: 1.75 }] }); },
    bridge: function () { return along(20, 16, { env: 'rural', front: 6.3, cam: side(-8, 30), bridge: 1, list: [{ id: 'm', k: 'truck', c: 'green', y: 1.75 }, { k: 'truck', c: 'orange', x: 2.3, y: 1.75 }] }); },
    herd: function () { var g = [[0, 0.8, 'm'], [-2.2, 2.5, 'm1'], [-3.6, 1.0, 'm2'], [2.2, 0.7], [3.6, 2.3], [5.6, 1.2]]; return along(34, 20, { env: 'rural', front: 1.6, cam: side(-8, 28), herd: g, list: g.map(function (q) { return { id: q[2], k: 'cow', x: q[0], y: q[1] }; }).concat([{ k: 'ped', c: 'green', x: 1.2, y: 3.6 }]) }); },
    horn: function () { return along(130, 19, { env: 'rural', dir: 1, front: 0, y: 4.4, cam: side(8.5, 26), list: [{ id: 'm', k: 'ped', c: 'red', y: 4.4, h: PI }, Object.assign({}, MINE, { id: 'c', x: -3.75 })], sound: 1 }); },
    high: function () { return along(130, 19, { env: 'rural', wx: 'night', dir: 1, light: 1, cam: side(9, 27), list: [Object.assign({ lit: 1 }, MINE, { id: 'c', x: -3.75 }), { k: 'ped', c: 'white', x: 18, y: 4.3 }] }); },
    low: function () { return along(70, 19, { env: 'rural', wx: 'night', dir: 1, light: 1, cam: side(8.5, 26), list: [Object.assign({ lit: 1 }, MINE, { id: 'c', x: -3.75 })] }); },
    kerb: function () { return { env: 'town', garden: 1, axis: 'y', k: 0.01, edge: 3.5, half: 0.92, list: [MINE], cam: { e: [-6.2, 1.9, 3.1], t: [0, 0.45, 2.9], fov: 0.5 }, h: 0.17 }; },
    foot: function () { return { env: 'rural', axis: 'y', k: 1, edge: 6.3, half: 0.92, list: [MINE, { k: 'ped', c: 'red', x: 6, y: 5.85, h: PI, woman: 1 }], hedge: 6.75, cam: { e: [-7, 3, 4.6], t: [0.6, 0.4, 4.6], fov: 0.6 }, h: 0.06 }; },
    over: function () { return { env: 'rural', axis: 'size', dir: -1, cam: side(0.6, 14), list: [{ id: 'm', k: 'truck', c: 'white', y: 1.75, with: [{ k: 'logs', size: [4.1, 3], z: 1.15 }] }], set: function (n, v) { n.with[0].size = [4.1, 2.3 + v]; }, a: function () { return [-2.3, 1.9, 3.0]; }, b: function (v) { return [-2.3 - v, 1.9, 3.0]; }, inv: function (x) { return -2.3 - x; } }; },
    tall: function () { return { env: 'town', axis: 'high', cam: side(1.6, 13), list: [{ id: 'm', k: 'truck', c: 'white', y: 1.75, with: [{ k: 'sacks', size: [6, 1, 2.1], x: -2, z: 1.1 }] }], set: function (n, v) { n.with[0].size = [6, Math.round((v - 1.1) * 10) / 10, 2.1]; }, a: function () { return [-2.9, 0, 3.0]; }, b: function (v) { return [-2.9, v, 3.0]; } }; },
    wide: function () { return { env: 'rural', axis: 'wide', c: 1.75, cam: { e: [-10.5, 2.7, 1.75], t: [0, 1.5, 1.75], fov: 0.55 }, list: [{ id: 'm', k: 'truck', c: 'white', y: 1.75, with: [{ k: 'sacks', size: [6, 1.6, 2], x: -2, z: 1.75 }] }], set: function (n, v) { n.with[0].size = [6, 1.4, v]; }, x: -2.1, low: 1.2 }; },
    moto: function () { return { env: 'town', garden: 1, axis: 'wide', c: 1.75, cam: { e: [-5, 1.6, 1.75], t: [0, 0.85, 1.75], fov: 0.58 }, list: [{ id: 'm', k: 'moto', y: 1.75, with: [{ k: 'sacks', size: [0.55, 0.5, 1], x: -0.72, z: 0.86 }] }], set: function (n, v) { n.with[0].size = [0.55, 0.5, v]; }, x: -0.72, low: 0.72 }; },
    bike: function () { return { env: 'rural', axis: 'wide', c: 1.75, cam: { e: [-4.6, 1.6, 1.75], t: [0, 0.8, 1.75], fov: 0.55 }, list: [{ id: 'm', k: 'bike', c: 'green', y: 1.75, woman: 0, with: [] }, { id: 'l', k: 'sacks', x: -0.42, y: 1.75, up: 0.78, size: [0.45, 0.42, 1] }], set: function (n, v, V) { V.get('l').size = [0.45, 0.42, v]; }, x: -0.42, low: 0.66 }; }
  };
  function ruler(stage, r, text) {
    var o = RULE[r.id](), val = r.from, spec = Object.assign({ key: 'r' + r.id, amb: [0.95, 1.0, 1.2], seed: 41, bare: function (x, y) { return y < 2 || o.axis === 'wide' || o.axis === 'y' || Math.abs(x) > 60; } }, o), v, n, max = r.max;
    if (o.hedge || o.bridge) spec.after = function (pl, M, rnd) { var KT = window.Ground3D.kit, h = KT.hex, i; if (o.hedge) for (i = -30; i < 60; i += 1.1) pl.props.ball([i, 0.4, o.hedge + 0.2], 0.66, h(['#3f6a2a', '#4d7d30', '#365c26'][Math.floor(rnd() * 3)]), 0, [1.05, 0.9, 0.7], 8); if (o.bridge) [-1, 1].forEach(function (k) { var y = k * 4.5, C = h('#b9b4a8'); pl.props.box(-40, 0, y - 0.55, 30, 0.22, y + 0.3, C, 8); for (i = -40; i <= 30; i += 2.5) pl.props.box(i - 0.09, 0.2, y - 0.09, i + 0.09, 1.15, y + 0.09, C, 0); [0.65, 1.12].forEach(function (z) { pl.props.box(-40, z, y - 0.05, 30, z + 0.1, y + 0.05, h('#d9d5ca'), 0); }); pl.props.quad([-26, 0.045, k * 5.2], [14, 0.045, k * 5.2], [14, 0.045, k * 22], [-26, 0.045, k * 22], h('#4d7f93'), 2); }); };
    if (o.beam) spec.beam = { p: [0, 0, 0, 1], d: [1, 0, 0, 0] };
    v = open(stage, spec, function (v) {
      var t = text(val), y = o.y == null ? 1.75 : o.y, s = '', a, b;
      if (o.axis === 'y') { a = [-1.1, o.h, o.edge - val * o.k]; b = [-1.1, o.h, o.edge]; return measure(v, a, b, t, 30); }
      if (o.axis === 'size' || o.axis === 'high') return measure(v, o.a(val), o.b(val), t, o.axis === 'high' ? 0 : -22);
      if (o.axis === 'wide') return measure(v, [o.x, o.low, o.c - val / 2], [o.x, o.low, o.c + val / 2], t, 26);
      if (o.light) { var e = val * o.k, p = [[0, 0.06, 1.1], [e, 0.06, -2.4], [e * 1.04, 0.06, 1.75], [e, 0.06, 4.6], [0, 0.06, 2.4]].map(function (q) { return v.pt.apply(v, q).map(N).join(' '); }); s += '<path d="M' + p.join('L') + 'z" fill="#fff0b0" opacity=".38"/>'; }
      if (o.sound) [0.35, 0.7, 1].forEach(function (q) { var R = val * o.k * q; if (R < 0.8) return; var d = ''; for (var i = -8; i <= 8; i++) { var g = i / 8 * 0.42, c = v.pt(R * Math.cos(g), 0.9, 1.75 + R * Math.sin(g)); d += (d ? 'L' : 'M') + N(c[0]) + ' ' + N(c[1]); } s += '<path d="' + d + '" fill="none" stroke="#ffc93c" stroke-width="3" opacity="' + (1.25 - q * 0.6) + '"/>'; });
      return s + measure(v, [o.at || 0, 0.06, 5.1], [(o.at || 0) + o.dir * val * o.k, 0.06, 5.1], t, 24) + (o.k < 0.95 ? '<text x="10" y="290" font-size="10.500" font-weight="600" fill="#fff" stroke="#0c1c38" stroke-width="3" paint-order="stroke">' + L('Intera yagabanyijwe mu ishusho', 'Distance shortened in the picture', 'Distance raccourcie sur l’image') + '</text>' : '');
    }); n = v.get('m');
    v.before = function () {
      if (o.set) { o.set(n, val, v); (n.with || []).forEach(function (e) { Z.parts(e); }); if (r.id === 'bike') Z.parts(v.get('l')); Z.engine().g.extra(); }
      else if (o.axis === 'y') n.y = o.edge - val * o.k - o.half;
      else if (o.herd) { var x0 = moverX(o, val); o.herd.forEach(function (q) { if (q[2]) v.get(q[2]).x = x0 + q[0]; }); }
      else if (!o.light) n.x = moverX(o, val);
      if (o.flash) n[o.flash] = 1; if (o.wx === 'night') [n, v.get('a'), v.get('c')].forEach(function (c) { if (!c || c.mesh) return; [-0.62, 0.62].forEach(function (k) { light(v, c.x + 3.7, 0.71, c.y + k, 0.5); light(v, c.x - 1.12, 0.94, c.y + k * 1.15, c.tail === 1 ? 0.95 : 0.35, [1, 0.1, 0.06]); }); if (!o.light) v.halo.push({ p: [c.x + 9, 0.06, c.y], r: 7, w: 2.6, flat: 1, f: [1, 0, 0], a: 0.4 }); });
    };
    v.draw(); if (o.flash) v.run();
    return { view: v, paint: function (x) { val = x; v.draw(); },
      /* the value that belongs to a finger at x, y (0 to 1 of the picture) */
      value: function (fx, fy) { var best = r.from, d0 = 1e9; for (var q = r.min; q <= r.max + 1e-6; q += r.step) { var p, d; if (o.axis === 'y') { p = v.at(-1.1, o.h, o.edge - q * o.k - 0.5); d = Math.abs(p[0] - fx); } else if (o.axis === 'size') { p = v.at.apply(v, o.b(q)); d = Math.abs(p[0] - fx); } else if (o.axis === 'high') { p = v.at.apply(v, o.b(q)); d = Math.abs(p[1] - fy); } else if (o.axis === 'wide') { p = v.at(o.x, o.low, o.c + q / 2); d = Math.abs(p[0] - (fx > 0.5 ? fx : 1 - fx)); } else { p = v.at((o.at || 0) + o.dir * q * o.k - (o.light || o.sound || r.id === 'walk' || r.id === 'sign' ? 0 : 2), 0, 1.75); d = p ? Math.abs(p[0] - fx) : 9; } if (d < d0) { d0 = d; best = q; } } return best; } };
  }

  /* ---------- the vehicle whose top speed is asked, with a speedometer below ---------- */
  function vehicle(k) { return { moto: [{ id: 'm', k: 'moto' }, 2.5, 1.5], car: [{ id: 'm', k: 'car', c: 'white', livery: 1 }, 4.9, 1.3], taxi: [{ id: 'm', k: 'car', c: 'yellow' }, 4.9, 1.3], bus: [{ id: 'm', k: 'bus', c: 'white' }, 9.6, 2.2], truck: [{ id: 'm', k: 'truck', c: 'orange' }, 8.6, 2.0], heavy: [{ id: 'm', k: 'truck', c: 'red', with: [{ k: 'trailer', x: -9.6 }, { k: 'block', size: [5.6, 1.9, 2.2], c: '#7d8a96', x: -1.7, z: 1.1 }] }, 17, 2.0], moped: [{ id: 'm', k: 'moped' }, 2.3, 1.5], tractor: [{ id: 'm', k: 'tractor' }, 4.2, 2], bike: [{ id: 'm', k: 'bike', c: 'blue', woman: 0 }, 2.5, 1.6] }[k]; }
  function dialScene(stage, r) { var q = vehicle(r.k), L_ = q[1], d = L_ * 1.15 + 4.2, cx = { heavy: -3.6, truck: 2, bus: 2.2, car: 1.3, taxi: 1.3 }[r.k] || 0.6, a = Object.assign({ y: 1.75 }, q[0]); return open(stage, { key: 'dial' + r.town, env: r.town ? 'town' : 'rural', garden: r.town, seed: 51 + r.town, list: [a], cam: { e: [cx + d * 0.55, q[2] + L_ * 0.10 + 0.5, 1.75 + d * 0.84], t: [cx, q[2] * 0.55 - d * 0.235, 1.75], fov: 0.66 } }); }

  /* ---------- the officer has stopped a vehicle ---------- */
  function chief(stage, r) {
    var q = vehicle(r.k), a = Object.assign({ y: 1.75 }, q[0], r.k === 'car' ? { livery: 0, c: 'green' } : {}), big = q[1] > 6, front = { car: 3.75, bus: 7, truck: 6.3, moto: 1.6 }[r.k] || 1.5, wd = r.load === 2 ? [{ k: 'sacks', size: [6, 3.3, 2.1], x: -2, z: 1.1 }] : r.load === 3 ? [{ k: 'logs', size: [4.1, r.ok ? 3.8 : 5.9], flag: r.ok, z: 1.15 }] : r.load === 1 && r.k === 'moto' ? [{ k: 'sacks', size: [0.55, 0.5, 1.1], x: -0.72, z: 0.86 }] : null, list = [a], back = r.load === 1 || r.load === 3, d = Math.max(5.6, (q[1] + (r.load === 3 ? 4 : 0)) * 0.92 + 4), cx = front - (front + 1.4) * (big ? 0.34 : 0.4) + (r.load === 3 ? -2.6 : 0); if (big) d *= 1.12;
    if (wd) a.with = wd; if (r.load === 1 && r.k === 'bike') list.push({ id: 'l', k: 'sacks', x: -0.42, y: 1.75, up: 0.78, size: [0.45, 0.42, 0.95] });
    var spec = { key: 'chief', env: 'town', garden: 1, seed: 61, bare: function (x, y) { return y < 0; }, list: list, officer: { x: front + (big ? 2.4 : 1.6), y: big ? 4.4 : 3.2, h: back ? 2.75 : 2.2, pose: 'stop_all', up: big ? 0.14 : 0.05 }, cam: { e: [cx + (back ? -0.62 : 0.30) * d, 1.7 + d * 0.13, 1.75 + d * (back ? 0.80 : 0.95)], t: [cx + 0.4, (r.load === 2 ? 2.1 : big ? 1.55 : 1.15), 1.9], fov: 0.72 } }, v = open(stage, spec);
    return { view: v, end: function () { spec.officer.pose = r.ok ? 'side_arms' : 'stop_all'; if (r.ok) v.run(function (t) { var x = Z.still() ? 0 : Math.max(0, t - 0.5); x = 0.5 * 2.2 * x * x; v.list.forEach(function (n) { if (n.x0 == null) n.x0 = n.x; n.x = n.x0 + x; n.spin = x; n.v = x ? 3 : 0; }); if (x > 45) v.halt(); }); else { v.get('m').brake = 1; v.draw(); } } };
  }

  /* ---------- somebody states a rule ---------- */
  function talk(stage, who) { var w = [{ c: 'orange', woman: 1 }, { c: 'green', woman: 0 }, { c: 'purple', woman: 1 }, { c: 'blue', woman: 0 }][who || 0]; return open(stage, { key: 'talk', env: 'town', garden: 1, seed: 71, list: [Object.assign({ id: 'p', k: 'ped', x: 0.1, y: 4.55, h: 1.75, up: 0.13 }, w), { k: 'car', c: 'white', livery: 1, x: -1.9, y: 2.3 }], cam: { e: [-0.35, 1.62, 8.0], t: [0.05, 1.18, 4], fov: 0.60, fix: 1 } }); }
  /* a quiet street or a country road, for activities whose answers lie over the picture */
  function place(stage, town) { return open(stage, { key: 'place' + (town ? 1 : 0), env: town ? 'town' : 'rural', garden: town, seed: 14, list: [{ k: 'car', c: 'white', livery: 1, x: 16, y: 1.75 }], cam: { e: [-2, 2.1, 1.2], t: [14, 2.7, 0.4], fov: 0.8 } }); }

  /* ---------- steps from small to large: list of what stands on each step (or nothing) ---------- */
  function steps(stage, list, names, done) {
    var n = list.length, w = 2.1, x0 = -n * w / 2, h = function (i) { return 0.55 + i * (n > 3 ? 0.92 : 0.6); }, key = list.map(function (x) { return x ? 1 : 0; }).join(''), was = stage.v3, spec;
    spec = { key: 'steps' + key, env: 'rural', seed: 81, list: list.map(function (x, i) { return { id: 'b' + i, k: 'block', x: x0 + i * w, y: 6.6, c: x ? '#2f6fd0' : '#b4b0a6', size: [w - 0.06, h(i), 2] }; }), keep: [[-9, 4, 9, 10]], cam: { e: [0, 2.6, 6.6 + n * w * 1.0 + 3.6], t: [0, n > 3 ? 2.7 : 1.9, 6.6], fov: 0.66 } };
    var v = open(stage, spec, function (v) { return list.map(function (x, i) { var p = v.pt(x0 + (i + 0.5) * w, h(i), 7.6), q = v.pt(x0 + (i + 0.5) * w, h(i) * 0.5, 7.62), s = '<circle cx="' + N(q[0]) + '" cy="' + N(q[1]) + '" r="12" fill="#fff" stroke="#0c1c38" stroke-width="1.500"/><text x="' + N(q[0]) + '" y="' + N(q[1] + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#0c1c38">' + (i + 1) + '</text>'; return s + (x ? tag(p[0], p[1] - 20, names(x), v.W).replace(/font-size="15.500"/, 'font-size="13"') : ''); }).join(''); }); return v;
  }

  P.d3 = { on: on, lamps: lamps, park: park, find: find, ruler: ruler, dial: dialScene, chief: chief, talk: talk, place: place, steps: steps };
})();
