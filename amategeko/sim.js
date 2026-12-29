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
  function tree(x, y, r) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" cx="2" cy="3" fill="#0b1220" opacity=".16"/><circle r="' + r + '" fill="#4f8a55"/><circle r="' + r * .62 + '" cx="' + -r * .22 + '" cy="' + -r * .22 + '" fill="#63a267"/></g>'; }
  function roof(x, y, w, h, c) { return rect(x + 3, y + 4, w, h, '#0b1220', ' opacity=".16"') + rect(x, y, w, h, c, ' rx="2"') + '<path d="M' + x + ' ' + (y + h / 2) + 'h' + w + '" stroke="#fff" opacity=".5" stroke-width="1.5"/>'; }
  var CORNERS = '<g>' + roof(20, 22, 62, 40, '#b4573c') + tree(112, 30, 15) + tree(34, 86, 11) + roof(296, 20, 74, 42, '#7f8ea3') + tree(270, 78, 12) + tree(382, 88, 12) + roof(24, 232, 70, 44, '#8b97a8') + tree(122, 250, 14) + tree(284, 262, 15) + roof(318, 236, 60, 40, '#b4573c') + '</g>';
  var SIDEWAYS = roof(18, 14, 66, 42, '#b4573c') + tree(112, 34, 14) + roof(150, 12, 58, 44, '#7f8ea3') + tree(238, 32, 15) + roof(276, 16, 78, 40, '#b4573c') + tree(382, 30, 13) + tree(30, 262, 15) + roof(66, 246, 70, 40, '#8b97a8') + tree(168, 264, 13) + roof(206, 246, 62, 42, '#b4573c') + tree(300, 262, 15) + tree(352, 254, 12);
  function ground(road, id) {
    var s = rect(0, 0, 400, 300, LAND), edge = 9, c = road.centre || 'dash', DASH = '13 10';
    if (road.t === 'straight') {
      var h = road.half || (road.lanes === 4 ? 66 : HALF), bay = [].concat(road.bay || 0);       // half: half the width of a narrow road; bay: [x, width] beside it
      s += rect(0, CY - h - edge, 400, 2 * (h + edge), SOIL) + rect(0, CY - h, 400, 2 * h, ROAD) + line(0, CY - h + 3, 400, CY - h + 3, '', 1.8) + line(0, CY + h - 3, 400, CY + h - 3, '', 1.8) + SIDEWAYS;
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
    SIDES.forEach(function (d, k) { if (arms.indexOf(d) >= 0) s += spin(k, rect(CX - HALF, CY, 2 * HALF, 270, (road.dirt || '').indexOf(d) >= 0 ? '#c98f68' : ROAD)); });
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
  function body(a) {
    var z = SIZE[a.k], w = z[0], h = z[1], c = COLOR[a.c] || a.c || COLOR.blue, shade = rect(-w / 2 + 1.5, -h / 2 + 2.5, w, h, '#0b1220', ' rx="5" opacity=".22"');
    if (a.k === 'car') return shade + box4(w, h, c, 6) + '<path d="M7-8q4 8 0 16l-5-1.5v-13zM-14-7q-2 7 0 14l4-1v-12z" fill="#16233f" opacity=".85"/><path d="M17-8h2v4h-2zM17 4h2v4h-2z" fill="#fff6c9"/>' + lamps(w, h);
    if (a.k === 'bus') return shade + box4(w, h, c, 5) + rect(29, -10, 5, 20, '#16233f', ' rx="1.5"') + rect(-30, -8, 52, 16, '#fff', ' rx="3" opacity=".28"') + lamps(w, h);
    if (a.k === 'amb') return shade + box4(w, h, '#fff', 5) + '<path d="M-22-4h32v8h-32z" fill="#2f62e6" opacity=".35"/><path d="M13-9q4 9 0 18l-4-1.5v-15z" fill="#16233f" opacity=".85"/><path class="dg-siren" d="M2-9h5v7H2zM2 2h5v7H2z" fill="#1f5bff"/>' + lamps(w, h);
    if (a.k === 'tri') return '<path d="M0-8 8 6H-8z" fill="#fff" stroke="#d92121" stroke-width="3.4" stroke-linejoin="round"/>';
    if (a.k === 'truck') return shade + rect(-31, -12, 44, 24, c, ' rx="2"') + rect(15, -11, 16, 22, '#dfe5ee', ' rx="4"') + rect(24, -9, 4, 18, '#16233f') + '<path d="M-20-12v24M-9-12v24M2-12v24" stroke="#0b1220" opacity=".2" stroke-width="1.5"/>' + lamps(w, h);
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
    html += (sc.labels || []).map(function (b) { return '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><circle r="9" fill="#fff" stroke="#131b2b" stroke-width="1.5"/><text text-anchor="middle" y="4" font-size="12" font-weight="700" fill="#131b2b">' + b[2] + '</text></g>'; }).join('');
    html += '<g class="sm-zones"></g>' + (v && v.mark ? '<g class="sm-near" transform="translate(' + v.mark.join(' ') + ')"><circle r="25" fill="#d92121" opacity=".2"/><path d="M0-17 17 13h-34z" fill="#fff" stroke="#d92121" stroke-width="4" stroke-linejoin="round"/><path d="M0-7v9M0 6v3" stroke="#131b2b" stroke-width="3.4"/></g>' : '') + '</g></svg>';
    box.innerHTML = html;
    var svg = box.firstChild, paths = svg.querySelectorAll('.dg-path'), cars = svg.querySelectorAll('.dg-car'), tags = {}, near = svg.querySelector('.sm-near');
    svg.querySelectorAll('.dg-tag').forEach(function (g) { tags[g.dataset.i] = g; });
    var len = [].map.call(paths, function (p) { return p.getTotalLength(); });
    return { hits: null, zones: svg.querySelector('.sm-zones'), draw: function (t, end) {
      list.forEach(function (a, i) {
        var s = Math.max(0, Math.min(len[i], tracks[i](t))), speed = (tracks[i](t + .08) - tracks[i](t - .08)) / .16, before = (tracks[i](t - .25) - tracks[i](t - .41)) / .16;
        var p = paths[i].getPointAtLength(s), q = paths[i].getPointAtLength(Math.min(len[i], s + 1)), o = paths[i].getPointAtLength(Math.max(0, s - 1)), deg = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + (a.face || 0);
        cars[i].setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + deg.toFixed(1) + ')'); if (tags[i]) tags[i].setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')');
        var sig = (v && v.sig && v.sig[a.id]) || a.sig || [], on = ''; sig.forEach(function (g) { if (t >= g[0] && t <= g[1]) on = g[2]; });
        cars[i].classList.toggle('is-brake', !a.parked && (speed < before - 5 || (Math.abs(speed) < 1.5 && !!(a.s || (v && v.move && v.move[a.id])))));
        cars[i].classList.toggle('is-L', on === 'L'); cars[i].classList.toggle('is-R', on === 'R');
      });
      if (sc.lights) svg.setAttribute('data-light', at(sc.lights, t)); if (near) near.style.visibility = end ? 'visible' : 'hidden';
    } };
  }

  /* ---------- from the driver's seat ---------- */
  var HZ = 116, F = 262, EYE = 1.25;
  function rnd(i) { var x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); }
  var pics = {};
  function pic(name, again) { if (!pics[name]) { pics[name] = new Image(); pics[name].src = 'assets/signs/images/' + name + '.png'; } var p = pics[name]; if (!p.complete) p.addEventListener('load', again, { once: true }); return p; }
  function human(g, h, top, legs, walk) {        // feet at 0,0; metres; walk: -1..1
    var s = h / 1.7; g.lineCap = 'round'; g.lineWidth = .16 * s; g.strokeStyle = legs; g.beginPath(); g.moveTo(-.02 * s, -.8 * s); g.lineTo(-.2 * s * walk - .06 * s, 0); g.moveTo(.02 * s, -.8 * s); g.lineTo(.2 * s * walk + .06 * s, 0); g.stroke();
    g.fillStyle = top; g.beginPath(); g.ellipse(0, -1.08 * s, .22 * s, .36 * s, 0, 0, 7); g.fill(); g.strokeStyle = top; g.lineWidth = .1 * s; g.beginPath(); g.moveTo(-.18 * s, -1.28 * s); g.lineTo(-.26 * s + .1 * s * walk, -.8 * s); g.moveTo(.18 * s, -1.28 * s); g.lineTo(.26 * s + .1 * s * walk, -.8 * s); g.stroke();
    g.fillStyle = '#5a3825'; g.beginPath(); g.arc(0, -1.56 * s, .14 * s, 0, 7); g.fill();
  }
  function box2(g, x, y, w, h, c, r) { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r || 0); else g.rect(x, y, w, h); g.fill(); }
  function wheel(g, x, r) { g.fillStyle = '#12161f'; g.beginPath(); g.arc(x, -r, r, 0, 7); g.fill(); g.fillStyle = '#9aa4b5'; g.beginPath(); g.arc(x, -r, r * .45, 0, 7); g.fill(); }
  var ART = {      // each: [width, height, draw(g, object, time)] in metres, standing on the ground, looking away from us unless its name says otherwise
    car: [1.75, 1.45, function (g, o) { var c = COLOR[o.c] || COLOR.grey; box2(g, -.87, -.32, .28, .32, '#12161f', .05); box2(g, .59, -.32, .28, .32, '#12161f', .05); box2(g, -.68, -1.45, 1.36, .75, c, .2); box2(g, -.87, -.95, 1.74, .72, c, .14); box2(g, -.58, -1.36, 1.16, .42, '#22304c', .1); var on = o.front; box2(g, -.82, -.78, .28, .17, on ? '#fff6c9' : o.brake ? '#ff2a2a' : '#a3242c', .04); box2(g, .54, -.78, .28, .17, on ? '#fff6c9' : o.brake ? '#ff2a2a' : '#a3242c', .04); if (o.sig) box2(g, o.sig === 'L' ? -.88 : .7, -.6, .18, .12, '#ffb300', .03); box2(g, -.26, -.6, .52, .13, '#f1e27a', .02); }],
    carside: [4.1, 1.45, function (g, o) { var c = COLOR[o.c] || COLOR.grey; g.fillStyle = c; g.beginPath(); g.moveTo(-1.2, -.9); g.quadraticCurveTo(-.9, -1.45, -.2, -1.45); g.lineTo(.6, -1.45); g.quadraticCurveTo(1, -1.4, 1.35, -.9); g.fill(); box2(g, -2.05, -.95, 4.1, .65, c, .2); box2(g, -.95, -1.32, .85, .4, '#22304c', .08); box2(g, .05, -1.32, .85, .4, '#22304c', .08); box2(g, o.flip ? 1.85 : -2.05, -.85, .2, .18, '#fff6c9', .04); wheel(g, -1.25, .33); wheel(g, 1.25, .33); }],
    bus: [2.4, 2.9, function (g, o) { box2(g, -1.05, -.45, .35, .45, '#12161f', .05); box2(g, .7, -.45, .35, .45, '#12161f', .05); box2(g, -1.2, -2.9, 2.4, 2.6, COLOR[o.c] || '#f2f4f8', .16); box2(g, -1, -2.6, 2, .95, '#22304c', .1); box2(g, -1.2, -1.35, 2.4, .22, '#2f62e6'); box2(g, -1.1, -.95, .26, .3, o.brake ? '#ff2a2a' : '#a3242c', .04); box2(g, .84, -.95, .26, .3, o.brake ? '#ff2a2a' : '#a3242c', .04); }],
    truck: [2.4, 3.1, function (g, o) { box2(g, -1.05, -.6, .4, .6, '#12161f', .06); box2(g, .65, -.6, .4, .6, '#12161f', .06); box2(g, -1.2, -3.1, 2.4, 2.5, COLOR[o.c] || '#c79b4c', .05); g.strokeStyle = 'rgba(11,18,32,.35)'; g.lineWidth = .05; g.strokeRect(-1.05, -2.95, 2.1, 2.2); g.beginPath(); g.moveTo(0, -2.95); g.lineTo(0, -.75); g.stroke(); box2(g, -1.12, -.72, .3, .16, o.brake ? '#ff2a2a' : '#a3242c', .03); box2(g, .82, -.72, .3, .16, o.brake ? '#ff2a2a' : '#a3242c', .03); }],
    moto: [.9, 1.75, function (g, o) { box2(g, -.09, -.62, .18, .62, '#12161f', .08); box2(g, -.17, -.8, .34, .16, o.front ? '#fff6c9' : '#a3242c', .05); g.strokeStyle = '#12161f'; g.lineWidth = .06; g.beginPath(); g.moveTo(-.42, -1.02); g.lineTo(.42, -1.02); g.stroke(); g.fillStyle = COLOR[o.c] || '#c8323a'; g.beginPath(); g.ellipse(0, -1.08, .26, .36, 0, 0, 7); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(0, -1.58, .17, 0, 7); g.fill(); if (o.front) box2(g, -.11, -1.63, .22, .09, '#22304c', .03); }],
    motoside: [2, 1.75, function (g, o) { wheel(g, -.68, .3); wheel(g, .68, .3); g.strokeStyle = '#12161f'; g.lineWidth = .13; g.beginPath(); g.moveTo(-.68, -.4); g.lineTo(-.1, -.7); g.lineTo(.5, -.7); g.lineTo(.68, -.35); g.stroke(); g.fillStyle = COLOR[o.c] || '#c8323a'; g.beginPath(); g.ellipse(.12, -1.12, .2, .37, -.12, 0, 7); g.fill(); g.lineWidth = .09; g.strokeStyle = COLOR[o.c] || '#c8323a'; g.beginPath(); g.moveTo(.05, -1.25); g.lineTo(-.42, -.98); g.stroke(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(.08, -1.6, .17, 0, 7); g.fill(); }],
    bike: [.6, 1.65, function (g, o, t) { var w = Math.sin(t * 6) * .12; box2(g, -.04, -.65, .08, .65, '#12161f', .03); g.strokeStyle = '#2b3345'; g.lineWidth = .12; g.beginPath(); g.moveTo(-.1, -.85); g.lineTo(-.14, -.35 + w); g.moveTo(.1, -.85); g.lineTo(.14, -.35 - w); g.stroke(); g.fillStyle = COLOR[o.c] || '#1c8a5a'; g.beginPath(); g.ellipse(0, -1.08, .2, .34, 0, 0, 7); g.fill(); g.fillStyle = '#5a3825'; g.beginPath(); g.arc(0, -1.5, .13, 0, 7); g.fill(); }],
    ped: [.6, 1.7, function (g, o, t) { human(g, 1.7, COLOR[o.c] || o.c || '#c8323a', '#2b3345', o.still ? .15 : Math.sin(t * 7)); }],
    child: [.5, 1.15, function (g, o, t) { human(g, 1.15, COLOR[o.c] || '#2f62e6', '#3b4252', o.still ? .15 : Math.sin(t * 9)); }],
    cop: [2.05, 2.1, function (g, o, t, again) { var f = o.hold != null ? o.hold : Officer.beat(o.pose, t), im = Officer.frame(o.pose, o.view || 'front', f, again); if (im.complete && im.naturalWidth) g.drawImage(im, -.93, -2.215, 1.86, 2.253); }],
    ball: [.35, .35, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -.17, .17, 0, 7); g.fill(); g.fillStyle = '#131b2b'; g.beginPath(); g.arc(0, -.17, .07, 0, 7); g.fill(); }],
    cow: [2.2, 1.45, function (g) { g.fillStyle = '#8a5a3a'; [-.75, -.5, .45, .7].forEach(function (x) { g.fillRect(x, -.7, .14, .7); }); g.beginPath(); g.ellipse(0, -.95, .95, .4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-1, -1.15, .27, .17, .5, 0, 7); g.fill(); g.strokeStyle = '#efe6d2'; g.lineWidth = .07; g.beginPath(); g.moveTo(-.95, -1.28); g.quadraticCurveTo(-1.2, -1.45, -1.05, -1.75); g.moveTo(-.88, -1.28); g.quadraticCurveTo(-.7, -1.5, -.8, -1.78); g.stroke(); g.fillStyle = '#f3eadb'; g.beginPath(); g.ellipse(.2, -.95, .3, .2, 0, 0, 7); g.fill(); }],
    cones: [2.2, .8, function (g) { [-.85, 0, .85].forEach(function (x) { g.fillStyle = '#f0641e'; g.beginPath(); g.moveTo(x - .24, 0); g.lineTo(x, -.8); g.lineTo(x + .24, 0); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - .13, -.4, .26, .12); }); }],
    sign: [.95, 2.9, function (g, o, t, again) { box2(g, -.05, -2.1, .1, 2.1, '#8b94a6'); var p = pic(o.code, again); if (p.complete && p.naturalWidth) g.drawImage(p, -.5, -3, 1, 1 * p.naturalHeight / p.naturalWidth); }],
    tree: [3.4, 5, function (g, o) { box2(g, -.16, -2, .32, 2, '#6b4a34'); g.fillStyle = '#4b8551'; [[0, -3.6, 1.5], [-.9, -2.9, 1], [.9, -2.9, 1.05]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); }); g.fillStyle = '#62a066'; g.beginPath(); g.arc(-.35, -4, .85, 0, 7); g.fill(); }],
    banana: [2.8, 3.4, function (g) { box2(g, -.13, -1.9, .26, 1.9, '#8a9a4b'); g.strokeStyle = '#5c9c3c'; g.lineWidth = .3; g.lineCap = 'round'; [[-1.3, -1.7], [-.95, -3], [0, -3.4], [.95, -3], [1.3, -1.7]].forEach(function (e) { g.beginPath(); g.moveTo(0, -1.85); g.quadraticCurveTo(e[0] * .5, e[1] - .5, e[0], e[1]); g.stroke(); }); }],
    house: [6, 3.6, function (g, o) { box2(g, -3, -2.5, 6, 2.5, ['#e9d8bd', '#d9c0a0', '#c9d6df'][o.n % 3]); g.fillStyle = ['#a94f36', '#77869a', '#8d4430'][o.n % 3]; g.beginPath(); g.moveTo(-3.4, -2.4); g.lineTo(-2.4, -3.6); g.lineTo(2.4, -3.6); g.lineTo(3.4, -2.4); g.fill(); box2(g, -.5, -1.9, 1, 1.9, '#5b3d2c'); box2(g, -2.4, -1.9, 1.2, .9, '#33476b'); box2(g, 1.2, -1.9, 1.2, .9, '#33476b'); }],
    shop: [7, 4.4, function (g, o) { box2(g, -3.5, -4.4, 7, 4.4, ['#e6dccb', '#cfdbe6', '#e8c9a8', '#d6e3cf'][o.n % 4]); box2(g, -3.5, -3.3, 7, .65, ['#1c3aa9', '#b4573c', '#1c8a5a', '#8a5a1c'][o.n % 4]); box2(g, -3, -2.4, 2.4, 2.4, '#3a4a66'); box2(g, .4, -2.4, 2.6, 2.4, '#51617d'); }]
  };
  function driveView(box, sc, v) {
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), hits = [], last = 0, lastEnd = false, dead = false; box.innerHTML = ''; cv.className = 'sm-canvas'; cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
    var o = sc.drive, cam = curve((v && v.cam) || o.cam), wx = sc.wx, objs = o.objects.map(function (a, i) { var m = (v && v.move && v.move[a.id]) || a.m; return { a: a, i: i, x: m ? curve(m.map(function (q) { return [q[0], q[1]]; })) : null, z: m ? curve(m.map(function (q) { return [q[0], q[2]]; })) : null }; });
    var again = function () { if (!dead && document.body.contains(cv)) draw(last, lastEnd); };
    function size() { var w = Math.max(200, box.clientWidth || 400), k = Math.min(2.5, window.devicePixelRatio || 1) * w / 400; if (Math.abs(cv.width - 400 * k) > 1) { cv.width = Math.round(400 * k); cv.height = Math.round(300 * k); } return cv.width / 400; }
    function quad(x1, x2, z1, z2, c) { var a = 1 / z1, b = 1 / z2, y = function (i) { return HZ + F * EYE * i; }; g.fillStyle = c; g.beginPath(); g.moveTo(200 + F * (x1 - 1.75) * a, y(a)); g.lineTo(200 + F * (x2 - 1.75) * a, y(a)); g.lineTo(200 + F * (x2 - 1.75) * b, y(b)); g.lineTo(200 + F * (x1 - 1.75) * b, y(b)); g.fill(); }
    function see(z, lit) { return wx === 'fog' ? Math.min(1, Math.exp(-(z - 12) / 22)) : wx === 'night' ? (lit ? 1 : Math.min(1, Math.exp(-(z - 22) / 14))) : wx === 'rain' ? Math.min(1, Math.exp(-(z - 40) / 55)) : 1; }
    function draw(t, end) {
      last = t; lastEnd = end; var k = size(), Z = cam(t), night = wx === 'night', fog = wx === 'fog', rain = wx === 'rain', i, z; g.setTransform(k, 0, 0, k, 0, 0); hits = [];
      var sky = g.createLinearGradient(0, 0, 0, HZ); sky.addColorStop(0, night ? '#070d1d' : fog ? '#d5dbe2' : rain ? '#8493a8' : '#7fb4ea'); sky.addColorStop(1, night ? '#141d33' : fog ? '#e6eaee' : rain ? '#c0cad6' : '#dcedfb'); g.fillStyle = sky; g.fillRect(0, 0, 400, HZ + 1);
      if (!fog) [[30, night ? '#101a2c' : rain ? '#7f9488' : '#9dc09a', 0], [17, night ? '#0c1524' : rain ? '#6a8072' : '#7da97c', 90]].forEach(function (h) { g.fillStyle = h[1]; g.beginPath(); g.moveTo(0, HZ); for (var x = 0; x <= 400; x += 8) g.lineTo(x, HZ - h[0] * (.55 + .45 * Math.sin((x + h[2]) / 47) * Math.cos((x - h[2]) / 83))); g.lineTo(400, HZ); g.fill(); });
      g.fillStyle = night ? '#0d1721' : fog ? '#cdd6cb' : rain ? '#7f9876' : '#9cbf86'; g.fillRect(0, HZ, 400, 184);
      quad(-6.2, 6.2, 1.5, 300, night ? '#2a201c' : '#bd7a55'); if (o.env === 'city') { quad(-6.4, -4, 1.5, 300, night ? '#262d3a' : '#b9c0ca'); quad(4, 6.4, 1.5, 300, night ? '#262d3a' : '#b9c0ca'); }
      quad(-3.5, 3.5, 1.5, 300, night ? '#1c222d' : rain ? '#3a4352' : '#4b5361'); if (rain) quad(-1, 3, 1.5, 60, 'rgba(210,225,245,.13)');
      quad(-3.35, -3.23, 1.5, 200, '#e9edf3'); quad(3.23, 3.35, 1.5, 200, '#e9edf3');
      if (o.centre === 'solid') quad(-.07, .07, 1.5, 200, '#fff'); else for (z = Math.ceil((Z + 1.5) / 9) * 9; z < Z + 120; z += 9) quad(-.07, .07, Math.max(1.5, z - Z - 4), Math.max(1.6, z - Z), '#fff');
      (o.sides || []).forEach(function (s) { if (s.z - Z > 5) quad(s.x > 0 ? 3.4 : -16, s.x > 0 ? 16 : -3.4, Math.max(1.6, s.z - Z - 2.6), s.z - Z + 2.6, night ? '#2a201c' : '#a86a48'); });
      if (o.zebra != null && o.zebra - Z > 1.7) for (i = -3; i < 3.2; i += .95) quad(i, i + .5, Math.max(1.6, o.zebra - Z - 1.5), o.zebra - Z + 1.5, night && o.zebra - Z > 45 ? '#2f3644' : '#fff');
      var all = [], step = o.env === 'city' ? 9 : 13;
      for (i = Math.max(0, Math.floor((Z + 4) / step)); i * step < Z + 150; i++) { var skip = (o.sides || []).some(function (s) { return Math.abs(s.z - i * step) < 7; }); if (!skip) { var r = rnd(i + (o.seed || 0)), q = rnd(i + 50 + (o.seed || 0)); all.push({ a: { k: o.env === 'city' ? (r > .25 ? 'shop' : 'tree') : r > .72 ? 'house' : r > .4 ? 'banana' : 'tree', n: i }, X: 10.5 + (o.env === 'city' ? 0 : q * 4), Z: i * step }); all.push({ a: { k: o.env === 'city' ? (q > .25 ? 'shop' : 'tree') : q > .78 ? 'house' : q > .45 ? 'tree' : 'banana', n: i + 1 }, X: -10.5 - (o.env === 'city' ? 0 : r * 4), Z: i * step + 3 }); } }
      objs.forEach(function (x) { all.push({ a: x.a, X: x.x ? x.x(t) : x.a.x, Z: x.z ? x.z(t) : x.a.z, own: x }); });
      all.map(function (x) { x.d = x.Z - Z; return x; }).filter(function (x) { return x.d > 2.2 && x.d < 160; }).sort(function (a, b) { return b.d - a.d; }).forEach(function (x) {
        var art = ART[x.a.k], s = F / x.d, X = 200 + (x.X - 1.75) * s, Y = HZ + EYE * s, lit = x.a.front || (night && !x.a.dark && /^(car|bus|truck|moto)$/.test(x.a.k)), vis = see(x.d, lit); if (vis < .03) return;
        g.save(); g.globalAlpha = vis; g.translate(X, Y); g.scale(s * (x.a.flip ? -1 : 1), s); g.fillStyle = 'rgba(11,18,32,.22)'; g.beginPath(); g.ellipse(0, 0, art[0] * .52, .13, 0, 0, 7); g.fill();
        var slows = x.own && x.own.z && !x.a.front && x.own.z(t + .1) - x.own.z(t) < (x.own.z(t - .3) - x.own.z(t - .4)) - .1; art[2](g, slows ? Object.assign({}, x.a, { brake: 1 }) : x.a, t, again); if (night && !lit) { g.globalAlpha = vis * .35; box2(g, -art[0] / 2, -art[1], art[0], art[1], '#060c1c'); } g.restore();
        if (night && x.a.front) { var gl = g.createRadialGradient(X, Y - .7 * s, 0, X, Y - .7 * s, (x.a.beam === 'long' ? 5.5 : 2) * s); gl.addColorStop(0, 'rgba(255,246,201,.95)'); gl.addColorStop(1, 'rgba(255,246,201,0)'); g.fillStyle = gl; g.fillRect(0, 0, 400, 300); }
        if (x.own) hits.push({ id: x.a.id, k: x.a.k, x: X - art[0] * s / 2, y: Y - art[1] * s, w: art[0] * s, h: art[1] * s, d: x.d, vis: vis });
      });
      if (fog) { var fg = g.createLinearGradient(0, HZ - 40, 0, 230); fg.addColorStop(0, 'rgba(230,234,238,.97)'); fg.addColorStop(.45, 'rgba(230,234,238,.72)'); fg.addColorStop(1, 'rgba(230,234,238,.06)'); g.fillStyle = fg; g.fillRect(0, HZ - 40, 400, 224); }
      if (night) { var nb = g.createRadialGradient(200, 250, 10, 200, 190, 170); nb.addColorStop(0, 'rgba(255,243,190,.2)'); nb.addColorStop(1, 'rgba(255,243,190,0)'); g.fillStyle = nb; g.fillRect(0, HZ, 400, 184); }
      if (rain) { g.strokeStyle = 'rgba(235,243,255,.5)'; g.lineWidth = 1; g.beginPath(); for (i = 0; i < 110; i++) { var rx = (rnd(i) * 420 + t * 20) % 420, ry = (rnd(i + 200) * 300 + t * 420) % 300; g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 13); } g.stroke(); }
      g.fillStyle = '#131b2b'; g.beginPath(); g.moveTo(0, 300); g.lineTo(0, 284); g.quadraticCurveTo(200, 262, 400, 284); g.lineTo(400, 300); g.fill();       // the dashboard
      if (end && v && v.mark) { var h = hits.find(function (y) { return y.id === v.mark; }); if (h) ring(h, '#d92121'); }
      (sc.show || []).forEach(function (id) {
        var own = objs.find(function (q) { return q.a.id === id; }), y = hits.find(function (q) { return q.id === id; });
        if (own && own.a.k === 'sign') { var pc = pic(own.a.code, again); if (pc.complete && pc.naturalWidth) { box2(g, 314, 10, 76, 76, '#fff', 10); g.strokeStyle = '#131b2b'; g.lineWidth = 1.5;  var q = 60 / Math.max(pc.naturalWidth, pc.naturalHeight); g.drawImage(pc, 352 - pc.naturalWidth * q / 2, 48 - pc.naturalHeight * q / 2, pc.naturalWidth * q, pc.naturalHeight * q); } }      // the same sign, larger, so it can be read on a phone
        else if (y && (!sc.ask || t > sc.ask.at + .3)) ring(y, '#f4b400');       // never point at the danger before the question is answered
      });
    }
    function ring(h, c) { g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(h.x - 6, h.y - 6, h.w + 12, h.h + 12); }
    return { hits: function () { return hits; }, zones: null, draw: draw, stop: function () { dead = true; }, canvas: cv, number: function (list) { list.forEach(function (h, i) { ring(h, '#f4b400'); g.fillStyle = '#f4b400'; g.beginPath(); g.arc(h.x - 4, h.y - 4, 9, 0, 7); g.fill(); g.fillStyle = '#131b2b'; g.font = '700 12px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(i + 1, h.x - 4, h.y); }); } };
  }

  /* ---------- the player ---------- */
  /** Shows a round in box. v: null for the right way, or the round's `bad` part. on(t, playing) is told about every frame. */
  function mount(box, sc, v, on) {
    var view = sc.drive ? driveView(box, sc, v) : topView(box, sc, v), end = (v && v.T) || sc.T || 1, t = 0, raf = 0, stopAt = end, rate = 1, done = null, playing = false;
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
        playing = true; var before = 0, acc = 0;
        raf = requestAnimationFrame(function tick(now) {
          if (!document.body.contains(box)) { playing = false; return; }
          var dt = before ? Math.min(.1, (now - before) / 1000) * rate : 0; before = now;
          if (still) { acc += dt; if (acc >= .9) { t += acc; acc = 0; if (t < stopAt) show(); } } else { t += dt; if (t < stopAt) show(); }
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
