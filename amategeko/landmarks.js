/* landmarks.js: the well-known buildings of the Kigali drive that have a model of their own (tools/amategeko/models/world_landmarks.py).
   Only a table and a few questions about it; world.js asks what stands in the way, world3d.js keeps the simple house apart, ground3d.js draws.
     id file lm-<id>.glb · x, z middle, y height of its zero (metres over the lowest point of the map, as world.H) · r how far it reaches
     own: middle (mean of the corners) of the simple houses it takes the place of · clear: circles [x, z, r] without invented plants
     trees: [kind, x, z, size in percent, turn, name] planted instead (name: one of the plants of flora.js; kinds 1 and 2: a street lamp with two arms or one)
     cut: circles [x, z, r] of open lawn: no tree of any kind, also none of those that yards.js plants
     bare: circles [x, z, r] without the poles and cables that yards.js invents · solid: circles that a vehicle cannot pass
     wall: open or closed lines [x, z, x, z ...] that a vehicle cannot pass (edges of terraces, fences) · gone: small houses of the map that give way to the model, neither drawn nor solid
     isle: radius of the island of a roundabout that the model itself carries
     near: up to how many metres from its edge the fine form is drawn (150) */
(function (f) { var N = typeof module === 'object', T = f(N ? require('./lots.js') : window.Lots); if (N) module.exports = T; else window.Landmarks = T; })(function (LT) {
  'use strict';
  var TM = typeof module === 'object' ? require('./terminal.js') : window.Terminal;      /* the grounds of the bus stations */
  var PI = Math.PI, FAR = 700;
  /* wide trees round the parking places west of the stadium */
  var LOT = [[1493.3, -52.2], [1493.6, -36.8], [1493.8, -21.1], [1493.7, -5.3], [1493.4, 10.1], [1470.3, -64.1], [1485.5, -66.3], [1497.5, 70.1], [1496.6, 85.4], [1495.6, 100.8], [1494.5, 116.3], [1493.2, 131.7], [1477.2, 141.3], [1461.8, 141.6], [1446.2, 141.8], [1430.5, 141.7], [1415.0, 141.5], [1399.7, 141.2], [1394.2, 126.4], [1389.9, 111.5], [1385.8, 96.6], [1381.7, 81.8], [1394.3, 70.7], [1409.4, 68.1], [1424.7, 65.5], [1440.2, 63.0], [1455.7, 60.8], [1470.9, 58.7], [1486.0, 56.6]].map(function (p, i) { return [10 + i % 2, p[0], p[1], 40 + i * 7 % 16, i * 0.23 % 1]; });
  var LIST = [
    { id: 'kcc', x: -639, z: -9, y: 134, r: 150, own: [[-639.3, -9.8], [-678.1, -16.6]], bare: [[-660, -92, 150]],
      /* the view of the dome from the roundabout and from both ways of the avenue stays open */
      clear: [[-748, -6, 22], [-768, -122, 26], [-748, -80, 40], [-705, -78, 32], [-665, -74, 32], [-625, -66, 30], [-585, -58, 30], [-545, -50, 30], [-520, -75, 24], [-745, 30, 20], [-690, -118, 14], [-650, -108, 14], [-610, -102, 14]],
      trees: [[1, -726, -103.2, 0, -2.92], [1, -692, -95.5, 0, -2.96], [1, -658, -88.8, 0, -2.98], [1, -624, -84.8, 0, -3.05], [1, -590, -83.8, 0, -3.12], [1, -556, -85, 0, 3.07],
        [7, -716, -83, 0, 0, 'young'], [7, -709, -81.5, 0, 0, 'young2'], [7, -641, -65, 0, 0, 'young'], [7, -634, -63.5, 0, 0, 'young2'], [7, -627, -62, 0, 0, 'young'], [15, -552, -62, 0, 0, 'jaca'], [15, -574, -66, 0, 0, 'ficus']] },
    { id: 'radisson', x: -808, z: -17, y: 132, r: 68, own: [[-806.4, -22.5]], bare: [[-806, -40, 95]], clear: [[-758, -44, 13], [-758, -28, 13], [-762, -14, 13], [-765, -2, 12], [-800, -82, 26], [-838, -64, 20], [-868, -48, 20], [-866, -20, 18]],
      trees: [[15, -862, -58, 0, 0, 'norfolk'], [15, -858, -30, 0, 0, 'cypress'], [15, -857, -20, 0, 0, 'boug'], [15, -853, -4, 0, 0, 'norfolk'], [15, -822, -66, 0, 0, 'cypress'], [15, -812, -72, 0, 0, 'boug2']] },
    { id: 'garden', x: -850.9, z: -135, y: 132.99, r: 60, own: [], clear: [[-850.9, -135, 58.5]], solid: [[-850.9, -135, 12.2]], ring: 1,
      trees: [[2, -786.7, -122, 0, -1.37], [2, -821.2, -76.9, 0, -0.47], [2, -849.3, -69.3, 0, -0.02], [2, -902.4, -91.8, 0, 0.87], [2, -914.4, -118.9, 0, 1.32], [2, -914.8, -148, 0, 1.77], [2, -852.5, -200.5, 0, 3.12], [2, -824, -194.5, 0, -2.72], [2, -800.7, -177.1, 0, -2.27]] },
    { id: 'kbc', x: -921, z: -266, y: 130, r: 78, own: [[-921.7, -267.4]], gone: [[-879.1, -315.4], [-895.8, -316.7], [-903.3, -321.4]], bare: [[-930, -250, 90]], clear: [[-918, -164, 9], [-936, -170, 15], [-945, -190, 14], [-909, -206, 16], [-890, -212, 14], [-930, -226, 15], [-950, -244, 15], [-972, -262, 15], [-994, -282, 15], [-873, -225, 13], [-868, -250, 12], [-866, -275, 12], [-866, -300, 12]],
      trees: [[15, -937.5, -224.4, 0, 0, 'norfolk'], [15, -947.6, -233.3, 0, 0, 'norfolk'], [15, -965.6, -249.2, 0, 0, 'norfolk'], [15, -984, -265.4, 0, 0, 'norfolk'], [3, -905, -206.5, 0, 0, 'ball'], [3, -901, -209, 0, 0, 'ball'], [3, -897, -211, 0, 0, 'ball'],
        /* beside the avenue, as on KIG-KCC-COM-002 */
        [15, -866, -304, 92, 0, 'feather'], [15, -865.5, -289, 88, 0, 'grev'], [15, -866, -262, 84, 0, 'feather'], [15, -866.5, -250, 92, 0, 'grev2'], [15, -867, -239, 84, 0, 'feather']] },
    { id: 'heights', x: -792, z: -230, y: 134, r: 82, own: [[-788.3, -217.8]], bare: [[-800, -230, 80]], clear: [[-838, -215, 12], [-822, -202, 14], [-808, -199, 12], [-797, -191, 12], [-786, -180, 12], [-778, -164, 12], [-838, -240, 11], [-838, -265, 11], [-838, -290, 11]],
      /* palms in the terrace, light trees in the sloping beds */
      trees: [[7, -824.5, -206.9, 0, 0, 'young2'], [7, -818.4, -204.4, 0, 0, 'young2'], [7, -807.1, -197.9, 0, 0, 'young2'], [7, -801.9, -193.9, 0, 0, 'young2'], [7, -797.1, -189.5, 0, 0, 'young2'], [7, -788.6, -179.6, 0, 0, 'young2'], [7, -785.1, -174.2, 0, 0, 'young2'], [7, -779.4, -162.4, 0, 0, 'young2'], [15, -813, -195.5, 70, 0, 'feather'], [15, -787.6, -167.8, 72, 0, 'feather']],
      wall: [[-827.8, -202.2, -823.5, -200.6, -819.4, -198.7, -815.4, -196.6, -811.5, -194.2, -807.8, -191.6, -804.3, -188.7, -801, -185.6, -797.8, -182.3, -794.9, -178.8, -792.2, -175.2, -789.8, -171.3, -787.6, -167.4, -785.7, -163.3, -784, -159, -783, -156.2]] },
    { id: 'parliament', x: -137, z: -270, y: 144, r: 82, own: [[-130.9, -273.1]], near: 220, clear: [[-113, -237, 20], [-88, -232, 16], [-60, -236, 14], [-172, -224, 24], [-206, -189, 11], [-188, -193, 12], [-168, -195, 12], [-150, -198, 12], [-133, -200, 12], [-116, -205, 13], [-100, -212, 13], [-196, -208, 13], [-150, -212, 13], [-130, -216, 13], [-82, -219, 11]],
      /* the open slope before it, as on the photographs: lawn with a few small round shrubs along the fence */
      cut: [[-206, -189, 11], [-188, -190, 14], [-168, -192, 14], [-150, -194, 14], [-133, -196, 14], [-116, -201, 14], [-100, -208, 14], [-84, -214, 13], [-68, -216, 12], [-52, -217, 12], [-168, -178, 9], [-150, -180, 9], [-133, -182, 9], [-116, -186, 9], [-100, -192, 9], [-84, -198, 9], [-66, -202, 9], [-50, -204, 9], [-38, -214, 13], [-34, -202, 9]],
      trees: [[15, -176, -185.5, 0, 0, 'ball'], [15, -164, -187, 0, 0, 'cypress'], [15, -152, -189.5, 0, 0, 'ball'], [15, -140, -192, 0, 0, 'ball'], [15, -128, -194.8, 0, 0, 'cypress'], [15, -116, -198.5, 0, 0, 'ball'], [15, -104, -205, 0, 0, 'boug2'], [15, -92, -211, 0, 0, 'ball'], [15, -80, -214.5, 0, 0, 'cypress']],
      gone: [[-133.6, -237.6], [-141.6, -223.9], [-161.9, -221.2], [-62.9, -259.3], [-90.1, -294.8]],
      wall: [[-250, -175, -232, -178, -214, -181.5, -190, -185.5, -172, -188.5, -154, -191.5, -136, -195.5, -118, -200.5, -94, -213, -76, -218, -58, -222, -40, -225.5, -22, -228, -4, -231]] },
    /* large and seen from far. see: from how far they are fetched and drawn. Roads of the map run round both, so both are seen from a few metres too */
    { id: 'stadium', x: 1605, z: 26, y: 160, r: 250, own: [[1600.1, 24.2], [1501, 201.9]], near: 330, clear: [[1605, 26, 150], [1790, 46, 95], [1440, -30, 45], [1440, 110, 50], [1500, 100, 40]], see: 1500,
      gone: [[1783.2, 17.6], [1832.7, 40.1], [1565.7, 37.3]], trees: LOT,
      wall: [[1679.1, -61.2, 1685.7, -45.9, 1690.4, -30.3, 1694.3, -14.6, 1696.8, 1.3, 1699, 17.2, 1700.9, 33.1, 1702.4, 49.1, 1702.7, 65.4, 1700.4, 81.7, 1695.5, 97.6, 1688, 112.3, 1678.2, 125.6, 1665.5, 136.8, 1650.7, 144.5, 1635.3, 150.4, 1619.1, 154, 1602.5, 154.1, 1586.2, 151.8, 1570.1, 146.9, 1555.3, 138.8, 1542.9, 127.5, 1532.5, 114.3, 1524.5, 99.7, 1518.4, 84.3, 1514, 68.3, 1511.3, 52.2, 1509.7, 36, 1508.7, 19.9, 1508.3, 3.8, 1508.6, -12.6, 1510.7, -29.1, 1515.4, -45.2, 1522.7, -60.4, 1532.9, -74, 1546, -84.9, 1560.5, -92.9, 1575.9, -99.3, 1592.4, -102.7, 1609.1, -102.1, 1625.5, -99.1, 1641.2, -93.3, 1655, -84.2, 1667.9, -73.8, 1679.1, -61.2], [1741.4, -38.6, 1837.6, -38.6, 1837.6, 131.6, 1741.4, 131.6, 1741.4, -38.6]] },
    { id: 'arena', x: 1738, z: -179, y: 160, r: 76, own: [[1736.7, -179.3]], near: 270, clear: [[1738, -179, 98]], see: 1300,
      wall: [[1803, -141.7, 1795.1, -132.3, 1785.2, -125.6, 1774.4, -120.9, 1762.6, -118.6, 1751.1, -118.5, 1739.7, -119.7, 1728.5, -122.3, 1717.9, -126.2, 1707.6, -130.8, 1697.7, -136.6, 1688.7, -144, 1680.8, -152.3, 1674, -161.6, 1668.5, -171.9, 1665.1, -183.4, 1664.5, -195.3, 1666.5, -207.3, 1672.1, -218.2, 1680.4, -227.1, 1690.4, -233.7, 1701.8, -237.7, 1713.4, -239.2, 1724.8, -239.3, 1736.1, -238.1, 1747.1, -236, 1758, -233, 1768.8, -228.7, 1778.7, -222.6, 1787.6, -215.5, 1795.8, -207.5, 1802.8, -198.2, 1808.1, -187.6, 1811.2, -176.1, 1811.5, -163.8, 1808.1, -152.3, 1803, -141.7]] },
    /* the surroundings of three junctions, one file each (world_landmarks3.py). What is known of each building stands in docs/amategeko-kigali.md */
    /* the tall orange and grey house opposite the Parliament (world_landmarks5.py) */
    { id: 'igorofa', x: -200, z: -115, y: 131, r: 32, near: 150, own: [[-200.1, -115]], clear: [[-214, -133, 12], [-202, -136, 12], [-190, -138, 12], [-180, -139, 10]], bare: [[-200, -130, 26]] },
    { id: 'gishushu', x: 240, z: -228, y: 120, r: 85, near: 110, own: [[199.3, -238.4], [284.8, -217.7]], clear: [[184, -209, 12], [205, -205, 14], [226, -216, 13], [230, -238, 9], [262, -190, 10]], bare: [[200, -205, 30]] },
    { id: 'remera', x: 1259, z: 335, y: 150, r: 120, near: 110, own: [[1173.4, 339.6], [1277.9, 397.7], [1299, 313], [1338.3, 280.2], [1357.5, 291.2], [1313.1, 271.5], [1290.7, 296.7]], gone: [[1250.2, 326.4]], clear: [[1202, 345, 9], [1180, 373, 9], [1254, 395, 9], [1268, 384, 9], [1312, 288, 22], [1262, 318, 14], [1290, 337, 12]], bare: [[1262, 385, 22], [1190, 372, 20]] },
    { id: 'giporoso', x: 2243, z: 767, y: 120, r: 110, near: 110, own: [[2192.6, 693.6], [2232.4, 824.1], [2259.3, 767.1], [2294.1, 839.2]], clear: [[2205, 680, 12], [2184, 672, 12], [2248, 738, 10], [2262, 738, 8], [2228, 792, 12]], bare: [[2200, 675, 30], [2250, 738, 16]] }];
  /* the hill of the city centre, drawn small behind everything else (ground3d.js, city_) */
  var CITY = { x: -4520, z: -700, r: 1300 };
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  /* the garden of the roundabout: wide trees between the paths, as on the photograph */
  LIST.forEach(function (L) { if (!L.ring) return; L.trees = L.trees || []; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180; [[0.36, 43, 66], [0.74, 41, 48]].forEach(function (q, j) { if (j && i % 2) return; L.trees.push([10 + (i + j) % 2, L.x + q[1] * Math.cos(a + q[0]), L.z + q[1] * Math.sin(a + q[0]), q[2] - i * 4 % 11, i * 0.17 % 1, 'ficus']); }); } });
  function of(q) { if (q.lm !== undefined) return q.lm; var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.lm = TM && TM.gone(x, y) ? 'station' : null; LIST.forEach(function (L) { L.own.concat(L.gone || []).forEach(function (o) { if (hyp(o[0] - x, o[1] - y) < 3) q.lm = L.id; }); }); return q.lm; }
  function gone(q) { var id = of(q); if (!id) return false; if (id === 'station') return true; if (q.gone === undefined) { var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.gone = LIST.some(function (L) { return (L.gone || []).some(function (o) { return hyp(o[0] - x, o[1] - y) < 3; }); }); } return q.gone; }
  /* the standing things of a tile: invented plants out of the way, our own in their place. at(x, y) gives the number of a tile */
  function things(n, l, at) {
    l = l.filter(function (q) { return !(q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10) || !LIST.some(function (L) { return L.clear.some(function (c) { return hyp(q.x - c[0], q.y - c[1]) < c[2]; }); }); });
    l = l.filter(function (q) { return q.k === 1 || q.k === 2 || q.k === 5 || q.k === 8 || !cut(q.x, q.y); });
    LIST.forEach(function (L) { (L.trees || []).forEach(function (t) { if (at(t[1], t[2]) === n) l.push({ k: t[0], x: t[1], y: t[2], b: t[3], a: t[4], n: t[5] }); }); }); return l;
  }
  /* clipped hedges (6) and rows of day lilies (4) beside the paths of the garden, drawn like those of the streets (flora.js); the model holds only their dark core */
  var ROWS = []; LIST.forEach(function (L) { if (!L.ring) return; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180, c = Math.cos(a), s = Math.sin(a), P = function (r, o) { return [L.x + r * c - o * s, L.z + r * s + o * c]; }; [-1, 1].forEach(function (g) { [[13.5, 27.2], [33, 44], [44, 54.4]].forEach(function (r) { ROWS.push({ k: 6, p: [P(r[0], g * 3), P(r[1], g * 3)] }); }); ROWS.push({ k: 6, p: [P(54.6, g * 2.7), P(54.6, g * 5.2)] }, { k: 4, p: [P(15, g * 5.6), P(25, g * 5.6)] }); }); } });
  function lines(n, l, at) {
    if (TM) TM.lines(l);
    /* no boundary wall across a car park (lots.js) */
    if (LT && l.some(function (q) { return LT.of(q.p[0][0], q.p[0][1], 40); })) for (var i = l.length - 1; i >= 0; i--) { var q = l[i]; if (q.k > 2 && q.p.some(function (p, j) { if (LT.inside(p[0], p[1], 0.8)) return true; if (!j) return false; var o = q.p[j - 1], m = Math.ceil(hyp(p[0] - o[0], p[1] - o[1]) / 2); for (var z = 1; z < m; z++) if (LT.inside(o[0] + (p[0] - o[0]) * z / m, o[1] + (p[1] - o[1]) * z / m, 0.8)) return true; return false; })) l.splice(i, 1); }
    ROWS.forEach(function (q) { if (at((q.p[0][0] + q.p[1][0]) / 2, (q.p[0][1] + q.p[1][1]) / 2) === n) l.push({ k: q.k, p: q.p }); }); return l; }
  function cut(x, y) { return !!TM && TM.bare(x, y, 1.5) || !!LT && LT.inside(x, y, 1.5) || LIST.some(function (L) { return (L.cut || []).some(function (c) { return hyp(x - c[0], y - c[1]) < c[2]; }); }); }
  /* paved by a model: the paths and the terrace of the round garden, the steps of Kigali Heights. No grass grows there (flora.js) */
  function laid(x, y) {
    if (LT && LT.inside(x, y) || TM && TM.bare(x, y)) return true;
    var a = x + 850.9, b = y + 135, r = hyp(a, b), t, i, d; if (r > 90) return false; if (r < 13 || Math.abs(r - 30) < 1.8) return true; t = Math.atan2(b, a) * 180 / PI;
    if (r > 70.5) return t > -73 && t < (r > 79 ? -7 : -16); if (r > 55) return false; for (i = 0; i < 6; i++) { d = (t - 115 - 60 * i) * PI / 180; if (Math.cos(d) > 0 && Math.abs(r * Math.sin(d)) < 2.6) return true; } return false;
  }
  function bare(x, y) { return !!TM && TM.bare(x, y, 0.6) || !!LT && LT.inside(x, y, 0.6) || LIST.some(function (L) { return (L.bare || []).some(function (c) { return hyp(x - c[0], y - c[1]) < c[2]; }); }); }
  function solid(x, y, R) { var o = []; LIST.forEach(function (L) { (L.solid || []).forEach(function (c) { if (hyp(x - c[0], y - c[1]) > R + c[2] + 3) return; for (var p = [], i = 0; i <= 16; i++) p.push([c[0] + c[2] * Math.cos(i * PI / 8), c[1] + c[2] * Math.sin(i * PI / 8)]); o.push(p); }); (L.wall || []).forEach(function (w) { for (var i = 2; i < w.length; i += 2) if (Math.min(w[i - 2], w[i]) < x + R && Math.max(w[i - 2], w[i]) > x - R && Math.min(w[i - 1], w[i + 1]) < y + R && Math.max(w[i - 1], w[i + 1]) > y - R) o.push([[w[i - 2], w[i - 1]], [w[i], w[i + 1]]]); }); }); return o; }
  /* for finding places: name and one sentence in Kinyarwanda, English, French; the point (x, z) and how near one must be, in metres, to have seen it.
     Only what the map or a published source says:
       kcc        engineers Knippers Helbig (dome about 40 m high, steel lattice in the form of a spiral)
       radisson, garden, kbc, heights, simba, kisimenti   the map itself (Overture Maps / OpenStreetMap: name, neighbours, streets)
       parliament the Constitution of Rwanda: Parliament has two chambers, the Chamber of Deputies and the Senate
       stadium    the map (outline 187 by 250 m); named after the word amahoro, peace
       arena      the map (outline about 138 by 112 m, beside the stadium) */
  /* acc: how true it is, to be shown wherever the place is shown */
  var ACC = { own: ['Aho iri havuye ku ikarita; ishusho yayo ni igereranya.', 'Its place comes from the map; its shape is an approximation.', 'Son emplacement vient de la carte\u00a0; sa forme est une approximation.'], plain: ['Aho hari havuye ku ikarita; inyubako zaho ni igereranya.', 'Its place comes from the map; the buildings are only an approximation.', 'Son emplacement vient de la carte\u00a0; les b\u00e2timents ne sont qu\u2019une approximation.'] };
  function P(id, x, z, r, name, text) { return { id: id, x: x, z: z, r: r, name: name, text: text, acc: id === 'simba' || id === 'kisimenti' ? ACC.plain : ACC.own }; }
  var PLACES = [
    P('kcc', -678, -18, 170, ['Kigali Convention Centre', 'Kigali Convention Centre', 'Centre de conventions de Kigali'], ['Igisenge cyayo cy\u2019uruziga gifite uburebure bwa metero hafi 40.', 'Its round dome is about 40 metres high.', 'Son d\u00f4me rond mesure environ 40 m\u00e8tres de haut.']),
    P('radisson', -808, -17, 110, ['Hoteli Radisson Blu', 'Radisson Blu hotel', 'H\u00f4tel Radisson Blu'], ['Iyi hoteli iri iruhande rwa Kigali Convention Centre.', 'This hotel stands next to the Kigali Convention Centre.', 'Cet h\u00f4tel se trouve \u00e0 c\u00f4t\u00e9 du Centre de conventions de Kigali.']),
    P('garden', -851, -135, 95, ['Rond-point ya KCC', 'KCC roundabout', 'Rond-point du KCC'], ['Iyi rond-point iri imbere ya Kigali Convention Centre.', 'This roundabout lies in front of the Kigali Convention Centre.', 'Ce rond-point se trouve devant le Centre de conventions de Kigali.']),
    P('kbc', -921, -266, 100, ['Kigali Business Centre', 'Kigali Business Centre', 'Kigali Business Centre'], ['Iyi nyubako iri hafi ya rond-point ya KCC.', 'This building is close to the KCC roundabout.', 'Ce b\u00e2timent est proche du rond-point du KCC.']),
    P('heights', -792, -230, 100, ['Kigali Heights', 'Kigali Heights', 'Kigali Heights'], ['Iyi nyubako iri hafi ya rond-point ya KCC.', 'This building is close to the KCC roundabout.', 'Ce b\u00e2timent est proche du rond-point du KCC.']),
    P('parliament', -137, -270, 170, ['Inteko Ishinga Amategeko', 'Parliament of Rwanda', 'Parlement du Rwanda'], ['Inteko Ishinga Amategeko igizwe n\u2019imitwe ibiri: Umutwe w\u2019Abadepite na Sena.', 'Parliament has two chambers: the Chamber of Deputies and the Senate.', 'Le Parlement a deux chambres\u00a0: la Chambre des d\u00e9put\u00e9s et le S\u00e9nat.']),
    P('simba', -200, -115, 80, ['Simba Supermarket', 'Simba Supermarket', 'Simba Supermarket'], ['Iri duka riri hafi y\u2019Inteko Ishinga Amategeko.', 'This supermarket is close to Parliament.', 'Ce supermarch\u00e9 est proche du Parlement.']),
    P('kisimenti', 1001, 520, 120, ['Kisimenti', 'Kisimenti', 'Kisimenti'], ['Kisimenti iri i Remera, mu burasirazuba bw\u2019iyi karita.', 'Kisimenti is in Remera, in the east of this map.', 'Kisimenti se trouve \u00e0 Remera, dans l\u2019est de cette carte.']),
    P('stadium', 1605, 26, 420, ['Sitade Amahoro', 'Amahoro Stadium', 'Stade Amahoro'], ['Izina ryayo, amahoro, rivuga ituze n\u2019ubwumvikane.', 'Its name, amahoro, is the Kinyarwanda word for peace.', 'Son nom, amahoro, veut dire paix en kinyarwanda.']),
    P('arena', 1738, -179, 420, ['BK Arena', 'BK Arena', 'BK Arena'], ['Iyi nzu y\u2019imikino iri iruhande rwa Sitade Amahoro.', 'This sports hall stands beside Amahoro Stadium.', 'Cette salle de sport se trouve \u00e0 c\u00f4t\u00e9 du stade Amahoro.'])];
  /* the places that count as seen from (x, y), the nearest (measured against its reach) first */
  function near(x, y) { return PLACES.map(function (p) { return [hyp(p.x - x, p.z - y) / p.r, p]; }).filter(function (q) { return q[0] <= 1; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { return q[1]; }); }
  return { place: P, ROWS: ROWS, PLACES: PLACES, near: near, CITY: CITY, LIST: LIST, FAR: FAR, of: of, gone: gone, things: things, lines: lines, bare: bare, cut: cut, laid: laid, solid: solid };
});
