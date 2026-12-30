/* The simulation engine. It draws one round of a scenario from plain data (data/sims.json) and plays it; it knows nothing about lessons,
   answers, scores or languages (that is simview.js). Two views share one player: "top" (SVG, seen from above) and "drive" (canvas, seen from
   the driver's seat). Traffic keeps to the right (Law 014/2026, Art. 4). How to add a scenario: docs/amategeko-simulator.md */
(function () {
  'use strict';
  var ROAD = '#454d5b', LAND = '#cfdcc3', SOIL = '#bd7a55', WHITE = '#fff', CX = 200, CY = 150, HALF = 38, LANE = 19;
  var COLOR = { blue: '#2f62e6', orange: '#e07b00', purple: '#7a4fc2', green: '#1c8a5a', white: '#f2f4f8', red: '#c8323a', grey: '#8b94a6' };
  var SIDES = ['S', 'W', 'N', 'E'];                       // clockwise, as seen on the screen

  /* ---------- time: smooth movement through the points [time, value], without going past any of them ---------- */
  function curve(pts) {
    var n = pts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / Math.max(1e-6, pts[i + 1][0] - pts[i][0]);
    m[0] = d[0] || 0; m[n - 1] = d[n - 2] || 0;
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return function (t) {
      if (t <= pts[0][0]) return pts[0][1]; if (t >= pts[n - 1][0]) return pts[n - 1][1];
      var k = 0; while (t > pts[k + 1][0]) k++;
      var h = pts[k + 1][0] - pts[k][0], u = (t - pts[k][0]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * pts[k][1] + (u3 - 2 * u2 + u) * h * m[k] + (3 * u2 - 2 * u3) * pts[k + 1][1] + (u3 - u2) * h * m[k + 1];
    };
  }
  function at(list, t) { var v = list[0][1]; list.forEach(function (x) { if (t >= x[0]) v = x[1]; }); return v; }     // the last value set at or before t

  /* ---------- routes: every vehicle keeps to the right of the centre line ---------- */
  function turn(p, k) { var x = p[0] - CX, y = p[1] - CY; for (; k > 0; k--) { var o = x; x = -y; y = o; } return (CX + x).toFixed(1) + ' ' + (CY + y).toFixed(1); }
  function crossing(from, to) {
    var k = SIDES.indexOf(from), way = (SIDES.indexOf(to) - k + 4) % 4, p = function (x, y) { return turn([x, y], k); }, a = CX + LANE;
    if (way === 2) return 'M' + p(a, 400) + 'L' + p(a, -100);
    if (way === 3) return 'M' + p(a, 400) + 'L' + p(a, 200) + 'Q' + p(a, CY + LANE) + ' ' + p(a + 32, CY + LANE) + 'L' + p(450, CY + LANE);
    return 'M' + p(a, 400) + 'L' + p(a, 168) + 'Q' + p(a, CY - LANE) + ' ' + p(a - 38, CY - LANE) + 'L' + p(-50, CY - LANE);
  }
  function roundabout(from, to) {
    var k = SIDES.indexOf(from), way = (SIDES.indexOf(to) - k + 4) % 4, R = 62, rad = Math.PI / 180, th = { 3: 0, 2: -90, 1: -180, 0: -270 }[way], p = function (x, y) { return turn([x, y], k); };
    var ring = function (g) { return p(CX + R * Math.cos(g * rad), CY + R * Math.sin(g * rad)); }, u = [Math.cos(th * rad), Math.sin(th * rad)], out = function (d) { return p(CX + u[0] * d - u[1] * LANE, CY + u[1] * d + u[0] * LANE); };
    return 'M' + p(CX + LANE, 400) + 'L' + p(CX + LANE, 252) + 'Q' + p(CX + LANE, 222) + ' ' + ring(62) + 'A62 62 0 ' + (62 - th - 26 > 180 ? 1 : 0) + ' 0 ' + ring(th + 26) + 'Q' + out(74) + ' ' + out(100) + 'L' + out(250);
  }
  var BEND = 'M-60 236C110 236 176 222 222 156C262 98 300 72 460 66';
  function beside(d, off, back) {        // a line beside another one, for lanes on a bend
    var e = document.createElementNS('http://www.w3.org/2000/svg', 'path'), pts = []; e.setAttribute('d', d);
    for (var i = 0, L = e.getTotalLength(); i <= 60; i++) { var q = e.getPointAtLength(L * i / 60), a = e.getPointAtLength(Math.max(0, L * i / 60 - 1)), b = e.getPointAtLength(Math.min(L, L * i / 60 + 1)), n = Math.hypot(b.x - a.x, b.y - a.y) || 1; pts.push([(q.x - (b.y - a.y) / n * off).toFixed(1), (q.y + (b.x - a.x) / n * off).toFixed(1)]); }
    if (back) pts.reverse(); return 'M' + pts.map(function (x) { return x.join(' '); }).join('L');
  }
  function route(road, a) {
    if (a.d) return a.d;
    if (road.t === 'bend') return a.r === 'E' ? beside(BEND, LANE) : beside(BEND, -LANE, true);
    if (road.t === 'straight') { var y = a.y || (a.r === 'E' ? CY + LANE : CY - LANE); return a.r === 'E' ? 'M-50 ' + y + 'H450' : 'M450 ' + y + 'H-50'; }
    var s = a.r.split('>'); return road.t === 'round' ? roundabout(s[0], s[1]) : crossing(s[0], s[1]);
  }

  /* ---------- the ground, seen from above ---------- */
  function rect(x, y, w, h, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (more || '') + '/>'; }
  function line(x1, y1, x2, y2, dash, w, c) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || WHITE) + '" stroke-width="' + (w || 2.5) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function spin(k, s) { return '<g transform="rotate(' + k * 90 + ' 200 150)">' + s + '</g>'; }         // draws something made for the south arm on another arm
  function zebraS() { var s = ''; for (var x = 166; x < 236; x += 12) s += rect(x, 197, 7, 20, WHITE); return s; }
  function lobes(r, n, k, dx, dy) { for (var s = '', i = 0; i < n; i++) { var a = i / n * 6.283, q = r * (.42 + .1 * Math.sin(i * 7.3 + r)); s += '<circle cx="' + (Math.cos(a) * r * k + dx).toFixed(1) + '" cy="' + (Math.sin(a) * r * k + dy).toFixed(1) + '" r="' + q.toFixed(1) + '"/>'; } return s + '<circle cx="' + dx.toFixed(1) + '" cy="' + dy.toFixed(1) + '" r="' + (r * k).toFixed(1) + '"/>'; }
  function tree(x, y, r) { return '<g transform="translate(' + x + ' ' + y + ')"><g fill="#0b1220" opacity=".2">' + lobes(r, 8, .62, 3, 4.5) + '</g><g fill="#33683d">' + lobes(r, 8, .62, 0, 0) + '</g><g fill="#478a4e">' + lobes(r, 7, .4, -r * .1, -r * .12) + '</g><g fill="#6aab63">' + lobes(r * .8, 5, .26, -r * .24, -r * .28) + '</g></g>'; }
  function roof(x, y, w, h, c) { var s = '', i, m = y + h / 2; for (i = 5; i < w; i += 5) s += 'M' + (x + i) + ' ' + y + 'v' + h; return rect(x + 4, y + 6, w, h, '#0b1220', ' opacity=".22"') + rect(x, y, w, h, c, ' rx="1.5"') + rect(x, y, w, h / 2, '#fff', ' opacity=".16"') + rect(x, m, w, h / 2, '#0b1220', ' opacity=".14"') + '<path d="' + s + '" stroke="#0b1220" opacity=".13" stroke-width=".8"/><path d="M' + x + ' ' + m + 'h' + w + '" stroke="#fff" opacity=".6" stroke-width="1.8"/>'; }
  function lawn() { for (var s = '', d = '', i = 0; i < 46; i++) { var x = (i * 97) % 400, y = (i * 61 + i * i) % 300; if (i % 4) d += 'M' + x + ' ' + y + 'l-1.5 -4m1.5 4l.5 -5m-.5 5l2.5 -3.5'; else s += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (16 + i % 5 * 5) + '" ry="' + (8 + i % 3 * 4) + '"/>'; } return '<g fill="#b9cfa6" opacity=".55">' + s + '</g><path d="' + d + '" stroke="#93b57d" stroke-width="1" fill="none"/>'; }
  function tracks() { return [-26, -15, 10, 21].map(function (y) { return rect(0, CY + y, 400, 5, '#0b1220', ' opacity=".09"'); }).join(''); }      // where the wheels run
  var CORNERS = '<g>' + roof(20, 22, 62, 40, '#b4573c') + tree(112, 30, 15) + tree(34, 86, 11) + roof(296, 20, 74, 42, '#7f8ea3') + tree(270, 78, 12) + tree(382, 88, 12) + roof(24, 232, 70, 44, '#8b97a8') + tree(122, 250, 14) + tree(284, 262, 15) + roof(318, 236, 60, 40, '#b4573c') + '</g>';
  var SIDEWAYS = roof(18, 14, 66, 42, '#b4573c') + tree(112, 34, 14) + roof(150, 12, 58, 44, '#7f8ea3') + tree(238, 32, 15) + roof(276, 16, 78, 40, '#b4573c') + tree(382, 30, 13) + tree(30, 262, 15) + roof(66, 246, 70, 40, '#8b97a8') + tree(168, 264, 13) + roof(206, 246, 62, 42, '#b4573c') + tree(300, 262, 15) + tree(352, 254, 12);
  function ground(road, id) {
    var s = rect(0, 0, 400, 300, LAND) + lawn(), edge = 9, c = road.centre || 'dash', DASH = '13 10';
    if (road.t === 'straight') {
      var h = road.half || (road.lanes === 4 ? 66 : HALF), bay = [].concat(road.bay || 0);       // half: half the width of a narrow road; bay: [x, width] beside it
      s += rect(0, CY - h - edge, 400, 2 * (h + edge), SOIL) + rect(0, CY - h, 400, 2 * h, ROAD) + (road.lanes === 4 || road.half ? '' : tracks()) + line(0, CY - h + 3, 400, CY - h + 3, '', 1.8) + line(0, CY + h - 3, 400, CY + h - 3, '', 1.8) + SIDEWAYS;
      if (road.lanes === 4) s += line(0, CY, 400, CY, DASH, 3) + line(0, CY - 33, 400, CY - 33, DASH, 1.8) + line(0, CY + 33, 400, CY + 33, DASH, 1.8);
      else if (c === 'mixed') s += line(0, CY - 3, 400, CY - 3, '', 2.6) + line(0, CY + 3, 400, CY + 3, DASH, 2.6);      // solid on the far side, broken on the near side
      else if (c !== 'none') s += line(0, CY, 400, CY, c === 'solid' ? '' : DASH, 3);
      if (road.zebra) { s += rect(road.zebra - 12, CY - h, 24, 2 * h, ROAD); for (var y = CY - h + 4; y < CY + h - 4; y += 11) s += rect(road.zebra - 11, y, 22, 6, WHITE); }
      if (bay[0]) s += rect(bay[0], CY + h - 5, bay[1] || 74, 34, ROAD, ' rx="5"');
      return s;
    }
    if (road.t === 'bend') return s + '<path d="' + BEND + '" fill="none" stroke="' + SOIL + '" stroke-width="94"/><path d="' + BEND + '" fill="none" stroke="' + ROAD + '" stroke-width="76"/><path d="' + BEND + '" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="' + DASH + '"/>' + [[92, 150, 22], [128, 122, 24], [168, 96, 25], [60, 116, 18], [204, 62, 22], [120, 76, 20], [160, 48, 17], [84, 60, 14], [246, 26, 16], [320, 180, 15], [362, 226, 17], [290, 250, 14]].map(function (x) { return tree(x[0], x[1], x[2]); }).join('');
    var arms = road.arms || 'SWNE';
    SIDES.forEach(function (d, k) { if (arms.indexOf(d) >= 0) s += spin(k, rect(CX - HALF - edge, CY, 2 * (HALF + edge), 270, SOIL)); });
    if (road.t === 'round') s += '<circle cx="200" cy="150" r="103" fill="' + SOIL + '"/>';
    SIDES.forEach(function (d, k) { if (arms.indexOf(d) >= 0) s += spin(k, rect(CX - HALF, CY, 2 * HALF, 270, (road.dirt || '').indexOf(d) >= 0 ? '#c98f68' : ROAD) + [-26, -15, 10, 21].map(function (x) { return rect(CX + x, CY + 38, 5, 232, '#0b1220', ' opacity=".09"'); }).join('')); });
    if (road.t === 'round') s += '<circle cx="200" cy="150" r="93" fill="' + ROAD + '"/><circle cx="200" cy="150" r="33" fill="' + LAND + '" stroke="#fff" stroke-width="2.5"/>' + tree(200, 150, 15);
    else s += rect(CX - HALF, CY - HALF, 76, 76, ROAD);
    SIDES.forEach(function (d, k) {
      if (arms.indexOf(d) < 0) return; var dirt = (road.dirt || '').indexOf(d) >= 0, z = (road.zebra || '').indexOf(d) >= 0, from = road.t === 'round' ? 250 : z ? 226 : 200;
      s += spin(k, (dirt ? '' : line(200, from, 200, 420, DASH, 2.5)) + (z ? zebraS() : '') + ((road.stop || '').indexOf(d) >= 0 ? line(202, z ? 223 : 194, 236, z ? 223 : 194, '', 5.5) : ''));
    });
    return s + CORNERS;
  }

  /* ---------- road users, seen from above ---------- */
  var SIZE = { car: [38, 20], bus: [74, 25], truck: [62, 24], moto: [25, 9], bike: [22, 7], ped: [11, 13], child: [9, 10], cop: [12, 14], amb: [46, 23], tri: [14, 14] };
  var BIG = { ped: 1.6, child: 1.6, cop: 1.4, tri: 1.2, moto: 1.3, bike: 1.35 };       // people and two-wheelers are drawn a little larger, so they can be seen on a phone
  function box4(w, h, f, r) { return rect(-w / 2, -h / 2, w, h, f, ' rx="' + r + '"'); }
  function lamps(w, h) { var x = w / 2, y = h / 2; return '<path class="dg-brake" d="M' + -x + ' ' + (-y + 1) + 'h3v5h-3zM' + -x + ' ' + (y - 6) + 'h3v5h-3z" fill="#ff3b3b"/><path class="dg-L" d="M' + (x - 7) + ' ' + (-y - 2) + 'h7v4h-7zM' + -x + ' ' + (-y - 2) + 'h7v4h-7z" fill="#ffb300"/><path class="dg-R" d="M' + (x - 7) + ' ' + (y - 2) + 'h7v4h-7zM' + -x + ' ' + (y - 2) + 'h7v4h-7z" fill="#ffb300"/>'; }
  function person(c, k) { return '<ellipse rx="' + 4 * k + '" ry="' + 6.8 * k + '" fill="' + c + '"/><circle r="' + 3.6 * k + '" fill="#5a3825"/>'; }
  /* The real vehicles from above (assets/models/top-*.webp). The simple drawing stays under the picture, a little smaller, for a phone that has not saved the picture yet. */
  var TOP = { car: [46, 'grey'], bus: [78, 'white'], truck: [66, 'grey'] };
  function body(a) {
    var r = TOP[a.k], c = a.c || (a.k === 'car' ? 'blue' : r && r[1]), L, w; if (!r || (a.k === 'car' ? !COLOR[c] : ['orange', 'green', r[1]].indexOf(c) < 0)) return drawn(a);
    L = r[0]; w = L * 200 / 420; var file = 'top-' + a.k + (a.k !== 'car' && c === r[1] ? '' : '-' + c);
    return '<g transform="scale(.74)">' + drawn(a) + '</g><ellipse cx="1" cy="1.800" rx="' + L * .5 + '" ry="' + w * .43 + '" fill="#0b1220" opacity=".25"/><image href="assets/models/' + file + '.webp" x="' + -w / 2 + '" y="' + -L / 2 + '" width="' + w + '" height="' + L + '" transform="rotate(90)"/>' + lamps(L - 3, w * .72);
  }
  if (document.addEventListener) document.addEventListener('error', function (e) { if (e.target && e.target.nodeName === 'image' && /top-/.test(e.target.getAttribute('href') || '')) e.target.remove(); }, true);
  function drawn(a) {
    var z = SIZE[a.k], w = z[0], h = z[1], c = COLOR[a.c] || a.c || COLOR.blue, shade = rect(-w / 2 + 1.5, -h / 2 + 2.5, w, h, '#0b1220', ' rx="5" opacity=".22"');
    var lit = '<path d="M' + (-w / 2 + 3) + ' -8.3h' + (w - 8) + '" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".28"/>';
    if (a.k === 'car') return shade + '<path d="M8-12.4h3.5l-1 3h-3zM8 12.4h3.5l-1-3h-3z" fill="' + c + '"/><path d="M-19-6Q-19.5-10-14-10H11Q18.5-9.6 19.5-4.5V4.5Q18.5 9.6 11 10H-14Q-19.5 10-19 6z" fill="' + c + '"/><path d="M-18 5.5Q-17.5 10-14 10H11Q17.5 9.7 19 5.5z" fill="#0b1220" opacity=".2"/>' + lit + '<path d="M11.5-7.6q2.7 7.6 0 15.2l-6.5-1.9V-5.7zM-14.5-7q-1.7 7 0 14l4.5-1.4V-5.6zM-9-8.2H4L2.8-6.4H-8zM-9 8.2H4L2.8 6.4H-8z" fill="#16233f"/><path d="M10.8-6.5q1.3 3 1.3 6l-3.5-5z" fill="#fff" opacity=".35"/><rect x="-9.5" y="-5.8" width="13.5" height="11.6" rx="2.5" fill="#fff" opacity=".14"/><path d="M13.5-5.5q3 5.5 0 11" fill="none" stroke="#0b1220" stroke-width=".7" opacity=".35"/><path d="M15.5-8.6l3.3 2-.3 2.2-3-1.7zM15.5 8.6l3.3-2-.3-2.2-3 1.7z" fill="#fff9dc"/>' + lamps(w, h);
    if (a.k === 'bus') return shade + box4(w, h, c, 5) + '<rect x="-37" y="7" width="74" height="5.5" rx="3" fill="#0b1220" opacity=".18"/>' + rect(30, -10.5, 5, 21, '#16233f', ' rx="2"') + rect(-31, -8, 56, 16, '#fff', ' rx="3" opacity=".3"') + rect(-22, -4.5, 14, 9, '#aeb7c6', ' rx="2"') + rect(4, -4.5, 14, 9, '#aeb7c6', ' rx="2"') + '<path d="M-34-12h60M-34 12h60" stroke="#16233f" stroke-width="1.6"/><path d="M32-14.5h3v3h-3zM32 11.5h3v3h-3z" fill="#16233f"/>' + lamps(w, h);
    if (a.k === 'amb') return shade + box4(w, h, '#fbfcfe', 5) + '<rect x="-23" y="6.5" width="46" height="5" rx="2.5" fill="#0b1220" opacity=".12"/><path d="M-20-10.8h30M-20 10.8h30" stroke="#e0303a" stroke-width="1.8"/><path d="M-14-1.7h4.3V-6h3.4v4.3H-2v3.4h-4.3V6h-3.4V1.7H-14z" fill="#e0303a"/><path d="M13-9q4 9 0 18l-4-1.5v-15z" fill="#16233f"/><path class="dg-siren" d="M2-9h5v7H2zM2 2h5v7H2z" fill="#1f5bff"/>' + lamps(w, h);
    if (a.k === 'tri') return '<path d="M0-8 8 6H-8z" fill="#fff" stroke="#d92121" stroke-width="3.4" stroke-linejoin="round"/>';
    if (a.k === 'truck') return shade + rect(-31, -12, 44, 24, c, ' rx="1.5"') + rect(-31, 7, 44, 5, '#0b1220', ' opacity=".18"') + rect(-31, -12, 44, 3, '#fff', ' opacity=".3"') + '<path d="M-22-12v24M-13-12v24M-4-12v24M5-12v24" stroke="#0b1220" opacity=".22"/>' + rect(12, -8, 4, 16, '#1b2333') + rect(15, -11.5, 16, 23, '#e8edf4', ' rx="4"') + rect(16, -9, 8, 18, '#fff', ' rx="2" opacity=".6"') + '<path d="M25-9.5q3.5 9.5 0 19l3 .5q3-10 0-20z" fill="#16233f"/><path d="M26-14.5h2.5v3H26zM26 11.5h2.5v3H26z" fill="#16233f"/>' + lamps(w, h);
    if (a.k === 'moto') return rect(-12, -2.4, 25, 4.8, '#1b2333', ' rx="2.4"') + '<path d="M8-6v12" stroke="#1b2333" stroke-width="2"/><ellipse rx="5" ry="6" cx="-1" fill="' + c + '"/><circle r="4.2" cx="1" fill="#ffd24a"/>' + '<path class="dg-brake" d="M-13-2h3v4h-3z" fill="#ff3b3b"/><path class="dg-L" d="M8-8h4v3H8z" fill="#ffb300"/><path class="dg-R" d="M8 5h4v3H8z" fill="#ffb300"/>';
    if (a.k === 'bike') return rect(-11, -1, 22, 2, '#1b2333') + '<path d="M7-5v10" stroke="#1b2333" stroke-width="1.6"/><ellipse rx="4" ry="5.4" cx="-1" fill="' + c + '"/><circle r="3.4" cx="1" fill="#5a3825"/>';
    if (a.k === 'cop') return '<ellipse rx="8" ry="12" fill="#0b1220" opacity=".25" cx="1.5" cy="1.5"/>' + (a.arms ? rect(-2.7, -21, 5.4, 42, '#1d2c55', ' rx="2.7"') + '<ellipse cy="-22.5" rx="2.7" ry="3.8" fill="#fff"/><ellipse cy="22.5" rx="2.7" ry="3.8" fill="#fff"/>' : '<ellipse cx="2" cy="-11" rx="3.6" ry="3" fill="#1d2c55"/><ellipse cx="2" cy="11" rx="3.6" ry="3" fill="#1d2c55"/>') + '<ellipse rx="5.8" ry="11" fill="#1d2c55"/><ellipse rx="5.5" ry="8.2" fill="#d6ef35"/><path d="M-5-4.500H5M-5 4.500H5" stroke="#eef1f4" stroke-width="2"/><circle r="5.2" fill="#1d2c55"/><path d="M3.500-4.500a5.500 5.500 0 0 1 0 9z" fill="#0d1222"/><circle cx="2.2" r="1.2" fill="#d9b44a"/>';
    return person(c, a.k === 'child' ? .8 : 1);
  }
  function lampPost(x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><rect width="24" height="60" rx="7" fill="#131b2b" stroke="#fff" stroke-width="1.5"/><circle class="lp r" cx="12" cy="12" r="7.5"/><circle class="lp y" cx="12" cy="30" r="7.5"/><circle class="lp g" cx="12" cy="48" r="7.5"/></g>'; }
  function rainLines() { var s = ''; for (var i = 0; i < 70; i++) { var x = (i * 73) % 420, y = (i * 131) % 310; s += 'M' + x + ' ' + y + 'l-5 14'; } return '<path d="' + s + '" stroke="#e7f0ff" stroke-width="1.3" opacity=".6"/>'; }

  function topView(box, sc, v) {
    var road = sc.road, list = sc.actors, uid = 'sm' + (topView.n = (topView.n || 0) + 1), wx = sc.wx, night = wx === 'night';
    var tracks = list.map(function (a) { return curve((v && v.move && v.move[a.id]) || a.s || [[0, 0], [1, 0]]); });
    var html = '<svg class="dg sm-svg" viewBox="0 0 400 300" aria-hidden="true" focusable="false"' + (night ? ' data-night' : '') + '><defs><clipPath id="' + uid + '"><rect width="400" height="300"/></clipPath></defs><g clip-path="url(#' + uid + ')">' + ground(road);
    if (wx === 'rain') html += rect(0, 0, 400, 300, '#22324f', ' opacity=".22"');
    if (night) html += rect(0, 0, 400, 300, '#060c1c', ' opacity=".62"');
    html += list.map(function (a) { return '<path d="' + ((v && v.d && v.d[a.id]) || route(road, a)) + '" fill="none" class="dg-path"/>'; }).join('');
    html += list.map(function (a, i) { return '<g class="dg-car" data-i="' + i + '">' + ((night || a.beam) && SIZE[a.k][0] > 24 ? '<path class="sm-beam" d="M' + SIZE[a.k][0] / 2 + '-7l' + (a.beam === 'long' ? 170 : 85) + '-' + (a.beam === 'long' ? 34 : 20) + 'v' + (a.beam === 'long' ? 82 : 54) + 'l-' + (a.beam === 'long' ? 170 : 85) + '-' + (a.beam === 'long' ? 34 : 20) + 'z" fill="#fff3b0" opacity=".34"/>' : '') + (BIG[a.k] ? '<g transform="scale(' + BIG[a.k] + ')">' + body(a) + '</g>' : body(a)) + '</g>'; }).join('');
    if (wx === 'fog') html += rect(0, 0, 400, 300, '#eef2f6', ' opacity=".55"'); if (wx === 'rain') html += rainLines();
    html += (sc.signs || []).map(function (g) { return '<image href="assets/signs/images/' + g[2] + '.png" x="' + (g[0] - 19) + '" y="' + (g[1] - 19) + '" width="38" height="38"/>'; }).join('');
    if (sc.lights || sc.dark) html += lampPost(250, 206);
    if (sc.officer && window.simOfficer) html += '<g><svg x="306" y="6" width="88" height="102" viewBox="-54 -60 308 357" preserveAspectRatio="xMidYMid slice">' + window.simOfficer(sc.officer) + '</svg><rect x="306" y="6" width="88" height="102" rx="6" fill="none" stroke="#131b2b" stroke-width="2.5"/></g>';
    html += list.map(function (a, i) { return /^[A-Z]$/.test(a.id) ? '<g class="dg-tag" data-i="' + i + '"><circle' + (SIZE[a.k][0] < 30 ? ' cy="-21"' : '') + ' r="8.5" fill="#fff"' + (a.id === 'A' ? ' stroke="#f4b400" stroke-width="2.5"' : '') + '/><text text-anchor="middle" y="' + (SIZE[a.k][0] < 30 ? -17 : 4) + '" font-size="11.5" font-weight="700" fill="#131b2b">' + a.id + '</text></g>' : ''; }).join('');
    if (sc.me && window.loc) { var me = list.findIndex(function (a) { return a.id === sc.me; }), word = loc({ rw: 'Wowe', en: 'You', fr: 'Vous' }), mw = word.length * 7 + 12; if (me >= 0) html += '<g class="dg-tag dg-me" data-i="' + me + '"><g transform="translate(0 ' + (SIZE[list[me].k][0] < 30 ? 21 : 23) + ')"><path d="M0-13 5-7H-5z" fill="#ffd24a"/><rect x="' + -mw / 2 + '" y="-8" width="' + mw + '" height="16" rx="8" fill="#ffd24a" stroke="#131b2b"/><text text-anchor="middle" y="4.200" font-size="12" font-weight="800" fill="#131b2b">' + word + '</text></g></g>'; }
    html += (sc.labels || []).map(function (b) { return '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><circle r="9" fill="#fff" stroke="#131b2b" stroke-width="1.5"/><text text-anchor="middle" y="4" font-size="12" font-weight="700" fill="#131b2b">' + b[2] + '</text></g>'; }).join('');
    html += '<g class="sm-zones"></g>' + (v && v.mark ? '<g class="sm-near" transform="translate(' + v.mark.join(' ') + ')"><circle r="25" fill="#d92121" opacity=".2"/><path d="M0-17 17 13h-34z" fill="#fff" stroke="#d92121" stroke-width="4" stroke-linejoin="round"/><path d="M0-7v9M0 6v3" stroke="#131b2b" stroke-width="3.4"/></g>' : '') + '</g></svg>';
    box.innerHTML = html;
    var svg = box.firstChild, paths = svg.querySelectorAll('.dg-path'), cars = svg.querySelectorAll('.dg-car'), tags = {}, near = svg.querySelector('.sm-near');
    svg.querySelectorAll('.dg-tag').forEach(function (g) { (tags[g.dataset.i] = tags[g.dataset.i] || []).push(g); });
    var len = [].map.call(paths, function (p) { return p.getTotalLength(); });
    return { hits: null, zones: svg.querySelector('.sm-zones'), draw: function (t, end) {
      list.forEach(function (a, i) {
        var s = Math.max(0, Math.min(len[i], tracks[i](t))), speed = (tracks[i](t + .08) - tracks[i](t - .08)) / .16, before = (tracks[i](t - .25) - tracks[i](t - .41)) / .16;
        var p = paths[i].getPointAtLength(s), q = paths[i].getPointAtLength(Math.min(len[i], s + 1)), o = paths[i].getPointAtLength(Math.max(0, s - 1)), deg = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + (a.face || 0);
        cars[i].setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + deg.toFixed(1) + ')'); (tags[i] || []).forEach(function (g) { g.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')'); });
        var sig = (v && v.sig && v.sig[a.id]) || a.sig || [], on = ''; sig.forEach(function (g) { if (t >= g[0] && t <= g[1]) on = g[2]; });
        cars[i].classList.toggle('is-brake', !a.parked && (speed < before - 5 || (Math.abs(speed) < 1.5 && !!(a.s || (v && v.move && v.move[a.id])))));
        cars[i].classList.toggle('is-L', on === 'L'); cars[i].classList.toggle('is-R', on === 'R');
      });
      if (sc.lights) svg.setAttribute('data-light', at(sc.lights, t)); if (near) near.style.visibility = end ? 'visible' : 'hidden';
    } };
  }

  /* ---------- the player ---------- */
  /** Shows a round in box. v: null for the right way, or the round's `bad` part. on(t, playing) is told about every frame. */
  function mount(box, sc, v, on) {
    var view = sc.drive ? (window.Scene3D && !sc.flat && Scene3D.on() ? Scene3D.drive : Drive.view)(box, sc, v, curve) : (window.Scene3D && !sc.flat && !sc.officer && Scene3D.on() ? Scene3D.top : topView)(box, sc, v, { route: route, curve: curve, BEND: BEND }), end = (v && v.T) || sc.T || 1, t = 0, raf = 0, stopAt = end, rate = 1, done = null, playing = false;
    var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    function show() { view.draw(t, t >= end - .001); if (on) on(t, playing); }
    function halt() { cancelAnimationFrame(raf); playing = false; }
    function finish() { halt(); t = stopAt; show(); var f = done; done = null; if (f) f(); }
    var api = {
      get t() { return t; }, get playing() { return playing; }, end: end, view: view, still: still,
      set rate(r) { rate = r; }, get rate() { return rate; },
      play: function (to, then) {
        halt(); stopAt = to == null ? end : Math.min(end, to); done = then || null; if (t >= stopAt - .001) t = to == null ? 0 : t;
        if (still && !sc.slow) return finish();                    // people who asked for less motion see the result at once; clips that must be watched move in calm steps
        playing = true; var before = 0, acc = 0, drawn = 0;
        raf = requestAnimationFrame(function tick(now) {
          if (!document.body.contains(box)) { playing = false; return; }
          var dt = before ? Math.min(.1, (now - before) / 1000) * rate : 0; before = now;
          if (still) { acc += dt; if (acc >= .9) { t += acc; acc = 0; if (t < stopAt) show(); } } else { t += dt; if (t < stopAt && !(sc.calm && now - drawn < 40)) { drawn = now; show(); } }
          if (t >= stopAt) finish(); else raf = requestAnimationFrame(tick);
        });
        show();
      },
      pause: function () { halt(); show(); }, seek: function (x) { halt(); t = Math.max(0, Math.min(end, x)); show(); }, redraw: show,
      stop: function () { halt(); done = null; if (view.stop) view.stop(); }
    };
    show(); return api;
  }

  /* ---------- stopping distance: v*t + v*v / 2a, on a slope a +- g*slope ----------
     Braking on good and on poor grip: 17.7 and 13.8 ft/s2, the averages for emergency braking published by the US Federal Highway
     Administration; the slope is added as in the Texas DOT roadway manual, 4.11.1. A teaching model, not a promise about a real car. */
  var GRIP = { dry: 17.7 * .3048, wet: 13.8 * .3048 };
  function stopping(kmh, reaction, grip, slope) { var v = kmh / 3.6, a = GRIP[grip] + 9.81 * (slope || 0) / 100, r = v * reaction, b = v * v / (2 * a); return { reaction: r, braking: b, total: r + b }; }

  window.Sim = { art: { body: body, ground: ground }, mount: mount, stopping: stopping, curve: curve, route: route, GRIP: GRIP };
})();
