/* cockpit.js: what is alive inside the cockpit: the dials, the middle screen, the gear knob, and the list of parts for "Learn the dashboard".
   Everything shown here is read from the state of vehicle.js. Fuel and temperature are worked out from how the engine really ran (life()).
   ground3d.js puts these canvases on the model. */
(function () {
  'use strict';
  var PI = Math.PI, V = function () { return window.Vehicle; };
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function font(c, px, w) { c.font = (w || 600) + ' ' + px + 'px Inter, "Segoe UI", sans-serif'; }

  /* the engine warms up while it runs and cools slowly when it is off. e.real: the fuel comes from the real tank of the drive (fuel-view.js) */
  function life(e, s, dt) {
    e = e || { fuel: 0.62, temp: 24 }; var r = V().rpm(s);
    if (s.on) { e.temp += (90 - e.temp) * dt / (75 / (0.6 + r / 2500)); if (!e.real) e.fuel = Math.max(0, e.fuel - dt * (0.8 + 7 * (s.gas || 0) * r / 3000) / 3600 / 60); } else e.temp += (24 - e.temp) * dt / 900;
    return e;
  }
  function scale(v) { return v.moto ? { v: 140, vs: 20, r: 12, rs: 2, k: 1000, u: '×1000' } : v.red > 5000 ? { v: 220, vs: 20, r: 8, rs: 1, k: 1000, u: '×1000' } : v.red > 3000 ? { v: 160, vs: 20, r: 5, rs: 1, k: 1000, u: '×1000' } : { v: 120, vs: 20, r: 30, rs: 5, k: 100, u: '×100' }; }
  var FACE = {};
  function face(v) {
    if (FACE[v.id]) return FACE[v.id]; var K = canvas(1024, 384), c = K.getContext('2d'), z = scale(v), g = c.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#07090d'); g.addColorStop(1, '#0d1118'); c.fillStyle = g; c.fillRect(0, 0, 1024, 384);
    [[266, z.r, z.rs, z.rs / 5 || 1, v.red / z.k, z.u], [758, z.v, z.vs, 10, 1e9, 'km/h']].forEach(function (d) {
      var x = d[0], y = 192, R = 152, q = c.createRadialGradient(x, y, 20, x, y, R); q.addColorStop(0, '#171d28'); q.addColorStop(1, '#090c12'); c.fillStyle = q; c.beginPath(); c.arc(x, y, R, 0, 2 * PI); c.fill(); c.strokeStyle = '#aeb8c8'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#2c6fd8'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R - 7, 0, 2 * PI); c.stroke();
      if (d[4] < d[1]) { c.strokeStyle = '#ff4438'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, R - 14, ang(d[4] / d[1]), ang(1)); c.stroke(); }
      for (var i = 0, n = Math.round(d[1] / d[3]); i <= n; i++) { var big = Math.abs(i * d[3] / d[2] - Math.round(i * d[3] / d[2])) < 1e-6, a = ang(i / n), hot = i * d[3] >= d[4] - 1e-6; c.strokeStyle = hot ? '#ff6a5e' : '#f2f6ff'; c.lineWidth = big ? 5 : 2.5; c.beginPath(); c.moveTo(x + Math.cos(a) * (R - (big ? 32 : 24)), y + Math.sin(a) * (R - (big ? 32 : 24))); c.lineTo(x + Math.cos(a) * (R - 12), y + Math.sin(a) * (R - 12)); c.stroke(); }
      font(c, d[1] > 180 ? 23 : 28, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; for (i = 0; i <= d[1] + 1e-6; i += d[2]) { a = ang(i / d[1]); c.fillStyle = i >= d[4] ? '#ff8a80' : '#f2f6ff'; c.fillText(String(i), x + Math.cos(a) * (R - 54), y + Math.sin(a) * (R - 52)); }
      font(c, 20, 600); c.fillStyle = '#a9b6cb'; c.fillText(d[5], x, y + 98);
    });
    return (FACE[v.id] = K);
  }
  function ang(f) { return (135 + 270 * Math.max(0, Math.min(1, f))) * PI / 180; }
  function needle(c, x, f) { var a = ang(f); c.save(); c.translate(x, 192); c.rotate(a); c.shadowColor = '#ff3b2f'; c.shadowBlur = 12; c.fillStyle = '#ff4a3d'; c.beginPath(); c.moveTo(-22, -4.5); c.lineTo(122, -1.8); c.lineTo(122, 1.8); c.lineTo(-22, 4.5); c.fill(); c.shadowBlur = 0; c.fillStyle = '#20262f'; c.beginPath(); c.arc(0, 0, 21, 0, 2 * PI); c.fill(); c.strokeStyle = '#59657a'; c.lineWidth = 2; c.stroke(); c.restore(); }
  function path(c, d, x, y, k, col) { c.save(); c.translate(x - 12 * k, y - 12 * k); c.scale(k, k); c.fillStyle = col; c.fill(new Path2D(d), 'evenodd'); c.restore(); }
  var P = {
    fog: 'M10 5C6 5 4 8 4 12s2 7 6 7zM12 6l9 1.500v2L12 8zm0 5 9 1.500v2L12 13zm0 5 9 1.500v2L12 18z',
    left: 'M20 9h-8V4L3 12l9 8v-5h8z', right: 'M4 9h8V4l9 8-9 8v-5H4z',
    lights: 'M9 5c-4 0-6 3-6 7s2 7 6 7zM12 6h9v2h-9zm0 5h9v2h-9zm0 5h9v2h-9z', belt: 'M12 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6M6 10h9L5 22V12zm12 0v12H8z',
    hand: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 2.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6M10 7.5h3a3 3 0 0 1 0 6h-1v3h-2zm2 2v2h1a1 1 0 0 0 0-2z',
    battery: 'M5 6h4v2h6V6h4v2h2v11H3V8h2zm0 4v7h14v-7zm1.5 3h4v1.5h-4zm8-1.5H16V13h1.5v1.5H16V16h-1.5v-1.5H13V13h1.5z', oil: 'M3 10l5-1 3 1.5h5l5-2.5 1 1.5-5 5.5V18H7v-4.5L3 12zm2 1 .500.7L7 12v-1zm16 4c1 1.5 1 3 0 3s-1-1.5 0-3',
    fuel: 'M5 3h9v8h1.5a2 2 0 0 1 2 2v4a1 1 0 0 0 2 0V9L17 6.5 18 5l3.5 3.5V17a3 3 0 0 1-6 0v-4H14v8H5zm2 2v5h5V5z', temp: 'M10 3h4v9.5a4 4 0 1 1-4 0zM16 5h4v1.5h-4zm0 3.5h4V10h-4z'
  };
  function dials(K, s, v, o) {
    var c = K.getContext('2d'), z = scale(v), e = o.eng, k = Math.abs(V().kmh(s)); c.setTransform(1, 0, 0, K.height / 384, 0, 0); c.drawImage(face(v), 0, 0);
    needle(c, 266, V().rpm(s) / (z.r * z.k)); needle(c, 758, k / z.v);
    c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 84, 700); c.fillStyle = '#fff'; c.fillText(String(Math.round(k)), 512, 142); font(c, 22, 600); c.fillStyle = '#a9b6cb'; c.fillText('km/h', 512, 196);
    var g = s.gear === 0 ? 'N' : String(s.gear); font(c, 54, 800); c.fillStyle = s.gear === 'R' ? '#ffb703' : '#6fb1ff'; c.fillText(g, 512, 246); if (s.rng) { font(c, 26, 800); c.fillStyle = '#ffb703'; c.fillText('4L', 590, 246); } font(c, 18, 600); c.fillStyle = '#8f9cb2'; c.fillText((s.odo || 0).toFixed(0) + ' m', 512, 290);
    if ((s.left || s.haz) && o.blink) path(c, P.left, 452, 60, 2, '#25d366'); if ((s.right || s.haz) && o.blink) path(c, P.right, 572, 60, 2, '#25d366');
    /* a lamp is lit only while its reason is true */
    var L = []; if (s.hand) L.push(['hand', '#ff4438']); if (!v.moto && !s.belt) L.push(['belt', '#ff4438']); if (!s.on) L.push(['battery', '#ff4438'], ['oil', '#ff4438']); if (o.lights) L.push(['lights', '#25d366']); if (o.cab && o.cab.fog) L.push(['fog', '#25d366']); if (e.real ? e.low : e.fuel < 0.1) L.push(['fuel', '#ffb703']);
    L.forEach(function (l, i) { path(c, P[l[0]], 512 + (i - (L.length - 1) / 2) * 37, 336, 1.35, l[1]); });
    [[266, 'fuel', e.fuel, 0, 0.1], [758, 'temp', (e.temp - 24) / 100, 0.86, 2]].forEach(function (q) { var x = q[0]; c.fillStyle = '#2a3342'; c.fillRect(x - 34, 316, 68, 7); c.fillStyle = q[1] === 'fuel' && q[2] < q[4] || q[1] === 'temp' && q[2] > q[3] ? '#ff4438' : '#dfe8f7'; c.fillRect(x - 34, 316, 68 * Math.max(0.03, Math.min(1, q[2])), 7); path(c, P[q[1]], x - 52, 319, 1.05, '#c4cfe0'); });
  }
  /* the middle screen: the ground from above with the vehicle where it really is */
  function screen(K, r, v, o) {
    var c = K.getContext('2d'), W = K.width, H0 = K.height, H = o.list ? H0 - 46 : H0, C = r.c, s = r.s, b = C.view || [s.x - 20, s.y - 10, s.x + 20, s.y + 10], bw = b[2] - b[0], bh = b[3] - b[1], hd = 40, tall = bh > bw * 0.9, k = tall ? Math.min((W - 24) / bh, (H - hd - 14) / bw) : Math.min((W - 24) / bw, (H - hd - 14) / bh), near = Math.min(12, Math.max(k, 8)); k = near;
    if (C.world) { window.World.paint(c, W, H0, s, 1.3, v); c.fillStyle = '#12305e'; c.fillRect(0, 0, W, 40); c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 21, 700); c.fillStyle = '#fff'; c.fillText(r.m && r.m.name || o.name, 12, 21, W - 24); if (r.m && r.m.lim && !r.m.off) { c.beginPath(); c.arc(W - 46, 88, 34, 0, 2 * PI); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#c4161c'; c.stroke(); c.fillStyle = '#141518'; font(c, 32, 800); c.textAlign = 'center'; c.fillText(String(r.m.lim), W - 46, 90); c.textAlign = 'left'; } return; }
    c.fillStyle = '#0a1a33'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, hd, W, H - hd); c.clip(); c.translate(W / 2, hd + (H - hd) * 0.7); c.rotate(-PI / 2 - s.h); c.scale(k, k); c.translate(-s.x, -s.y); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#e9f1ff'; c.lineWidth = 2.4 / k; (C.lines || []).forEach(function (l) { c.beginPath(); (l.p || l).forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); });
    c.fillStyle = '#e9f1ff'; (C.bars || []).forEach(function (q) { c.fillRect(q[0], q[1], Math.max(q[2] - q[0], 2 / k), q[3] - q[1]); });
    if (C.zone) { c.fillStyle = 'rgba(37,211,102,.35)'; c.beginPath(); C.zone.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.fill(); }
    c.fillStyle = '#ff8a1f'; (r.cones || C.cones || []).forEach(function (p) { var q = p.x != null ? [p.x, p.y] : p; c.beginPath(); c.arc(q[0], q[1], 3.5 / k, 0, 2 * PI); c.fill(); });
    if (r.npc) { c.save(); c.translate(r.npc.x, r.npc.y); c.rotate(r.npc.h); c.fillStyle = '#9fb0c9'; c.fillRect(-1, -0.9, 4.6, 1.8); c.restore(); }
    c.save(); c.translate(s.x, s.y); c.rotate(s.h); c.fillStyle = '#ffb703'; var m = Math.max(1, 13 / (v.W * k)); c.scale(m, m); c.beginPath(); c.moveTo(-v.ro, -v.W / 2); c.lineTo(v.wb + v.fo * 0.5, -v.W / 2); c.lineTo(v.wb + v.fo, 0); c.lineTo(v.wb + v.fo * 0.5, v.W / 2); c.lineTo(-v.ro, v.W / 2); c.fill(); c.restore(); c.restore();
    c.fillStyle = '#12305e'; c.fillRect(0, 0, W, hd); c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 21, 700); c.fillStyle = '#fff'; c.fillText(o.name, 12, 21, W - (o.time ? 200 : 24));
    /* on the road: the next turn and how far it is, and the limit of this road */
    if (o.next) { var d1 = Math.round(o.next[1] / 10) * 10, ax = 58, ay = hd + 50; c.fillStyle = 'rgba(10,26,51,.9)'; c.fillRect(8, hd + 8, 200, 84); c.strokeStyle = c.fillStyle = '#ffb703'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (o.next[0] === 'S') { c.moveTo(ax, ay + 28); c.lineTo(ax, ay - 24); c.moveTo(ax - 16, ay - 10); c.lineTo(ax, ay - 27); c.lineTo(ax + 16, ay - 10); } else if (o.next[0] === 'P') { font(c, 64, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', ax, ay + 3); } else { var e = o.next[0] === 'R' ? 1 : -1; c.moveTo(ax - 16 * e, ay + 28); c.lineTo(ax - 16 * e, ay - 6); c.lineTo(ax + 22 * e, ay - 6); c.moveTo(ax + 8 * e, ay - 22); c.lineTo(ax + 25 * e, ay - 6); c.lineTo(ax + 8 * e, ay + 10); } c.stroke(); c.fillStyle = '#fff'; font(c, 34, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(d1 + ' m', 108, ay + 2); }
    if (o.limit) { c.beginPath(); c.arc(W - 46, hd + 48, 34, 0, 2 * PI); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#c4161c'; c.stroke(); c.fillStyle = '#141518'; font(c, 32, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.limit), W - 46, hd + 50); c.textAlign = 'left'; }
    /* in the whole examination, as on the tablet in the test car: the time in all, the time of this part, and the parts in a row */
    if (o.time) { c.textAlign = 'right'; c.fillText(o.time, W - 12, 21); font(c, 17, 500); c.fillStyle = '#a9c3ee'; c.fillText(o.part, W - 84, 21); }
    if (o.list) { c.fillStyle = '#0d2347'; c.fillRect(0, H, W, 46); var n = o.list.length, d = Math.min(56, W / n); o.list.forEach(function (id, i) { var x = (W - d * n) / 2 + d * i, now = i === o.at; c.fillStyle = now ? '#ffb703' : i < o.at ? '#3f5f92' : '#1c3a6b'; c.fillRect(x + 3, H + 4, d - 6, 38); icon(c, id, x + d / 2, H + 23, now ? '#1b1500' : '#eaf1fd'); }); }
  }
  /* a small sign for each part of the examination */
  function icon(c, id, x, y, col) {
    c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); var L = function (p) { p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); };
    if (id === 'start' || id === 'finish') { L([[-8, 13], [-8, -13], [10, -8], [-8, -2]]); if (id === 'finish') { c.stroke(); c.fill(); c.beginPath(); } } else if (id === 'slope') L([[-15, 9], [-4, -7], [5, -7], [15, 9], [-15, 9]]); else if (id === 'zigzag' || id === 'mzig') L([[-15, 8], [-8, -8], [0, 8], [8, -8], [15, 8]]); else if (id === 'round') { c.arc(0, 0, 11, 0.5, 5.6); c.moveTo(3, -9); c.lineTo(9, -7); c.lineTo(11, -13); } else if (id === 'parallel') { L([[-14, -4], [-14, 9], [14, 9], [14, -4]]); c.moveTo(-6, 2); c.lineTo(6, 2); } else if (id === 'tpark') L([[-14, -9], [-5, -9], [-5, 11], [5, 11], [5, -9], [14, -9]]); else if (id === 'gears') L([[-10, -10], [-10, 10], [-10, 0], [10, 0], [10, -10], [10, 10], [10, 0], [0, 0], [0, -10], [0, 10]]); else if (id === 'brake' || id === 'mstop') { L([[-6, -13], [6, -13], [13, -6], [13, 6], [6, 13], [-6, 13], [-13, 6], [-13, -6], [-6, -13]]); c.moveTo(0, -7); c.lineTo(0, 2); c.moveTo(0, 7); c.lineTo(0, 7.1); } else if (id === 'eight') { c.arc(-7, 0, 7, 0, 6.3); c.moveTo(14, 0); c.arc(7, 0, 7, 0, 6.3); } else if (id === 'narrow') L([[-14, -5], [14, -5]]), c.moveTo(-14, 5), c.lineTo(14, 5);
    c.stroke(); c.restore();
  }
  function knob(K, v) { var c = K.getContext('2d'), n = v.k ? v.k.length - 1 : 0, t = Math.ceil((n + (v.kr ? 1 : 0)) / 2); c.fillStyle = '#15181d'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#eef2f8'; c.lineWidth = 3; c.textAlign = 'center'; c.textBaseline = 'middle'; if (!n) return; var x = function (i) { return 64 + (i - (t - 1) / 2) * Math.min(30, 84 / Math.max(1, t - 1)); }; font(c, t > 4 ? 18 : 23, 800); c.fillStyle = '#eef2f8'; for (var i = 0; i < t; i++) { c.beginPath(); c.moveTo(x(i), 44); c.lineTo(x(i), 84); c.stroke(); } c.beginPath(); c.moveTo(x(0), 64); c.lineTo(x(t - 1), 64); c.stroke(); for (i = 1; i <= n; i++) c.fillText(String(i), x(Math.ceil(i / 2) - 1), i % 2 ? 29 : 100); if (v.kr) c.fillText('R', x(t - 1), n % 2 ? 100 : 29); }
  function gates(K, g) { var c = K.getContext('2d'); c.fillStyle = '#0c0f14'; c.fillRect(0, 0, 128, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; ['P', 'R', 'N', 'D'].forEach(function (l, i) { font(c, 27, 800); c.fillStyle = l === g ? '#ffb703' : '#aeb9ca'; c.fillText(l, 64, 18 + i * 31); }); }

  /* "Learn the dashboard": names of the model -> one part of data/academy.json "dash" */
  var OF = { steering: 'wheel', cluster: 'cluster', cluster_lens: 'cluster', screen: 'screen', hazard: 'haz', stalk_left: 'stalkL', stalk_right: 'stalkR', handbrake: 'hand', lever: 'gear', lever_manual: 'gear', knob_face: 'gear', gate_manual: 'gear', selector: 'gearA', gate_auto: 'gearA', gate_face: 'gearA', pedal_clutch: 'clutch', pedal_brake: 'brake', pedal_gas: 'gas', lever_clutch: 'clutchM', lever_brake: 'brakeM', mirror_mid: 'mid', mirror_mid_housing: 'mid', mirror_left: 'side', mirror_right: 'side', mirror_left_housing: 'side', mirror_right_housing: 'side', mirror_left_trim: 'side', mirror_right_trim: 'side' };
  function part(n, moto) { return n && (moto && n === 'steering' ? 'bar' : OF[n] || null); }
  function names(p) { return Object.keys(OF).filter(function (k) { return OF[k] === p || p === 'bar' && k === 'steering'; }); }
  /* what the fan, the air and the doors are set to: a strip under the picture of the middle screen */
  function climate(K, C) {
    var c = K.getContext('2d'), W = K.width, H = K.height, y = H - 40; c.fillStyle = 'rgba(8,16,32,.92)'; c.fillRect(0, y, W, 40); c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 22, 700); c.fillStyle = '#eaf1fd'; c.fillText([18, 22, 26][C.temp] + ' °C', 14, y + 21);
    for (var i = 0; i < 4; i++) { c.fillStyle = i < C.fan ? '#58b6ff' : '#2b3a55'; c.fillRect(126 + i * 17, y + 28 - i * 5, 11, 6 + i * 5); }
    [['AC', C.ac], ['▲', C.defrost], ['LOCK', C.lock]].forEach(function (q, j) { c.fillStyle = q[1] ? '#ffb703' : '#4a5a78'; font(c, 20, 800); c.fillText(q[0], 226 + j * 62, y + 21); });
  }
  /* what the radio plays: one line over the strip, long names run by */
  function song(K, s, t, up) { var c = K.getContext('2d'), W = K.width, y = K.height - up - 34, w; c.save(); c.fillStyle = 'rgba(8,16,32,.92)'; c.fillRect(0, y, W, 34); c.beginPath(); c.rect(0, y, W, 34); c.clip(); c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 21, 700); c.fillStyle = '#7fd3ff'; w = c.measureText(s).width + 60; if (w < W + 30) c.fillText(s, 14, y + 18); else for (var x = 14 - t * 40 % w; x < W; x += w) c.fillText(s, x, y + 18); c.restore(); }
  window.Cockpit = { song: song, climate: climate, life: life, dials: dials, screen: screen, knob: knob, gates: gates, part: part, names: names, canvas: canvas, scale: scale };
})();
