/* landmarks.js: the well-known buildings of the Kigali drive that have a model of their own (tools/amategeko/models/world_landmarks.py).
   Only a table and a few questions about it; world.js asks what stands in the way, world3d.js keeps the simple house apart, ground3d.js draws.
     id file lm-<id>.glb · x, z middle, y height of its zero (metres over the lowest point of the map, as world.H) · r how far it reaches
     own: middle (mean of the corners) of the simple houses it takes the place of · clear: circles [x, z, r] without invented plants
     trees: [kind, x, z, size in percent, turn] planted instead · solid: circles that a vehicle cannot pass
     wall: open or closed lines [x, z, x, z ...] that a vehicle cannot pass (edges of terraces, fences) · gone: small houses of the map that give way to the model, neither drawn nor solid
     near: up to how many metres from its edge the fine form is drawn (150) */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Landmarks = T; })(function () {
  'use strict';
  var PI = Math.PI, FAR = 700;
  /* wide trees round the parking places west of the stadium */
  var LOT = [[1493.3, -52.2], [1493.6, -36.8], [1493.8, -21.1], [1493.7, -5.3], [1493.4, 10.1], [1470.3, -64.1], [1485.5, -66.3], [1497.5, 70.1], [1496.6, 85.4], [1495.6, 100.8], [1494.5, 116.3], [1493.2, 131.7], [1477.2, 141.3], [1461.8, 141.6], [1446.2, 141.8], [1430.5, 141.7], [1415.0, 141.5], [1399.7, 141.2], [1394.2, 126.4], [1389.9, 111.5], [1385.8, 96.6], [1381.7, 81.8], [1394.3, 70.7], [1409.4, 68.1], [1424.7, 65.5], [1440.2, 63.0], [1455.7, 60.8], [1470.9, 58.7], [1486.0, 56.6]].map(function (p, i) { return [10 + i % 2, p[0], p[1], 40 + i * 7 % 16, i * 0.23 % 1]; });
  var LIST = [
    { id: 'kcc', x: -639, z: -9, y: 134, r: 112, own: [[-639.3, -9.8], [-678.1, -16.6]], clear: [[-748, -6, 14]] },
    { id: 'radisson', x: -808, z: -17, y: 132, r: 68, own: [[-806.4, -22.5]], clear: [[-758, -44, 13], [-758, -28, 13], [-762, -14, 13], [-765, -2, 12]] },
    { id: 'garden', x: -850.9, z: -135, y: 132.99, r: 60, own: [], clear: [[-850.9, -135, 58.5]], solid: [[-850.9, -135, 7]], ring: 1 },
    { id: 'kbc', x: -921, z: -266, y: 130, r: 78, own: [[-921.7, -267.4]], clear: [[-909, -206, 9], [-930, -226, 7], [-950, -244, 7], [-972, -262, 7]] },
    { id: 'heights', x: -792, z: -230, y: 134, r: 82, own: [[-788.3, -217.8]], clear: [[-808, -199, 10], [-797, -191, 8]] },
    { id: 'parliament', x: -137, z: -270, y: 144, r: 82, own: [[-130.9, -273.1]], near: 220, clear: [[-113, -237, 20], [-88, -232, 16], [-60, -236, 14], [-172, -224, 24]],
      gone: [[-133.6, -237.6], [-141.6, -223.9], [-161.9, -221.2], [-62.9, -259.3], [-90.1, -294.8]],
      wall: [[-250, -175, -232, -178, -214, -181.5, -190, -185.5, -172, -188.5, -154, -191.5, -136, -195.5, -118, -200.5, -94, -213, -76, -218, -58, -222, -40, -225.5, -22, -228, -4, -231]] },
    /* large and seen from far. see: from how far they are fetched and drawn. Roads of the map run round both, so both are seen from a few metres too */
    { id: 'stadium', x: 1605, z: 26, y: 160, r: 250, own: [[1600.1, 24.2], [1501, 201.9]], near: 330, clear: [[1605, 26, 150], [1790, 46, 95], [1440, -30, 45], [1440, 110, 50], [1500, 100, 40]], see: 1500,
      gone: [[1783.2, 17.6], [1832.7, 40.1], [1565.7, 37.3]], trees: LOT,
      wall: [[1679.1, -61.2, 1685.7, -45.9, 1690.4, -30.3, 1694.3, -14.6, 1696.8, 1.3, 1699, 17.2, 1700.9, 33.1, 1702.4, 49.1, 1702.7, 65.4, 1700.4, 81.7, 1695.5, 97.6, 1688, 112.3, 1678.2, 125.6, 1665.5, 136.8, 1650.7, 144.5, 1635.3, 150.4, 1619.1, 154, 1602.5, 154.1, 1586.2, 151.8, 1570.1, 146.9, 1555.3, 138.8, 1542.9, 127.5, 1532.5, 114.3, 1524.5, 99.7, 1518.4, 84.3, 1514, 68.3, 1511.3, 52.2, 1509.7, 36, 1508.7, 19.9, 1508.3, 3.8, 1508.6, -12.6, 1510.7, -29.1, 1515.4, -45.2, 1522.7, -60.4, 1532.9, -74, 1546, -84.9, 1560.5, -92.9, 1575.9, -99.3, 1592.4, -102.7, 1609.1, -102.1, 1625.5, -99.1, 1641.2, -93.3, 1655, -84.2, 1667.9, -73.8, 1679.1, -61.2], [1741.4, -38.6, 1837.6, -38.6, 1837.6, 131.6, 1741.4, 131.6, 1741.4, -38.6]] },
    { id: 'arena', x: 1738, z: -179, y: 160, r: 76, own: [[1736.7, -179.3]], near: 270, clear: [[1738, -179, 98]], see: 1300,
      wall: [[1803, -141.7, 1795.1, -132.3, 1785.2, -125.6, 1774.4, -120.9, 1762.6, -118.6, 1751.1, -118.5, 1739.7, -119.7, 1728.5, -122.3, 1717.9, -126.2, 1707.6, -130.8, 1697.7, -136.6, 1688.7, -144, 1680.8, -152.3, 1674, -161.6, 1668.5, -171.9, 1665.1, -183.4, 1664.5, -195.3, 1666.5, -207.3, 1672.1, -218.2, 1680.4, -227.1, 1690.4, -233.7, 1701.8, -237.7, 1713.4, -239.2, 1724.8, -239.3, 1736.1, -238.1, 1747.1, -236, 1758, -233, 1768.8, -228.7, 1778.7, -222.6, 1787.6, -215.5, 1795.8, -207.5, 1802.8, -198.2, 1808.1, -187.6, 1811.2, -176.1, 1811.5, -163.8, 1808.1, -152.3, 1803, -141.7]] }];
  /* the hill of the city centre, drawn small behind everything else (ground3d.js, city_) */
  var CITY = { x: -4520, z: -700, r: 1300 };
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  /* the garden of the roundabout: wide trees between the paths, as on the photograph */
  LIST.forEach(function (L) { if (!L.ring) return; L.trees = []; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180; [[0.36, 43, 66], [0.74, 41, 48]].forEach(function (q, j) { if (j && i % 2) return; L.trees.push([10 + (i + j) % 2, L.x + q[1] * Math.cos(a + q[0]), L.z + q[1] * Math.sin(a + q[0]), q[2] - i * 4 % 11, i * 0.17 % 1]); }); } });
  function of(q) { if (q.lm !== undefined) return q.lm; var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.lm = null; LIST.forEach(function (L) { L.own.concat(L.gone || []).forEach(function (o) { if (hyp(o[0] - x, o[1] - y) < 3) q.lm = L.id; }); }); return q.lm; }
  function gone(q) { var id = of(q); if (!id) return false; if (q.gone === undefined) { var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.gone = LIST.some(function (L) { return (L.gone || []).some(function (o) { return hyp(o[0] - x, o[1] - y) < 3; }); }); } return q.gone; }
  /* the standing things of a tile: invented plants out of the way, our own in their place. at(x, y) gives the number of a tile */
  function things(n, l, at) {
    l = l.filter(function (q) { return !(q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10) || !LIST.some(function (L) { return L.clear.some(function (c) { return hyp(q.x - c[0], q.y - c[1]) < c[2]; }); }); });
    LIST.forEach(function (L) { (L.trees || []).forEach(function (t) { if (at(t[1], t[2]) === n) l.push({ k: t[0], x: t[1], y: t[2], b: t[3], a: t[4] }); }); }); return l;
  }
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
  return { PLACES: PLACES, near: near, CITY: CITY, LIST: LIST, FAR: FAR, of: of, gone: gone, things: things, solid: solid };
});
