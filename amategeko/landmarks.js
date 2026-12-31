/* landmarks.js: the well-known buildings of the Kigali drive that have a model of their own (tools/amategeko/models/world_landmarks.py).
   Only a table and a few questions about it; world.js asks what stands in the way, world3d.js keeps the simple house apart, ground3d.js draws.
     id file lm-<id>.glb · x, z middle, y height of its zero (metres over the lowest point of the map, as world.H) · r how far it reaches
     own: middle (mean of the corners) of the simple houses it takes the place of · clear: circles [x, z, r] without invented plants
     trees: [kind, x, z, size in percent, turn, name] planted instead (name: one of the plants of flora.js; kinds 1 and 2: a street lamp with two arms or one)
     bare: circles [x, z, r] without the poles and cables that yards.js invents · solid: circles that a vehicle cannot pass */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Landmarks = T; })(function () {
  'use strict';
  var PI = Math.PI, FAR = 700, LIST = [
    { id: 'kcc', x: -639, z: -9, y: 134, r: 150, own: [[-639.3, -9.8], [-678.1, -16.6]], bare: [[-660, -92, 150]],
      /* the view of the dome from the roundabout and from both ways of the avenue stays open */
      clear: [[-748, -6, 22], [-768, -122, 26], [-748, -80, 40], [-705, -78, 32], [-665, -74, 32], [-625, -66, 30], [-585, -58, 30], [-545, -50, 30], [-520, -75, 24], [-745, 30, 20], [-690, -118, 14], [-650, -108, 14], [-610, -102, 14]],
      trees: [[1, -726, -103.2, 0, -2.92], [1, -692, -95.5, 0, -2.96], [1, -658, -88.8, 0, -2.98], [1, -624, -84.8, 0, -3.05], [1, -590, -83.8, 0, -3.12], [1, -556, -85, 0, 3.07],
        [7, -716, -83, 0, 0, 'young'], [7, -709, -81.5, 0, 0, 'young2'], [7, -641, -65, 0, 0, 'young'], [7, -634, -63.5, 0, 0, 'young2'], [7, -627, -62, 0, 0, 'young'], [15, -552, -62, 0, 0, 'jaca'], [15, -574, -66, 0, 0, 'ficus']] },
    { id: 'radisson', x: -808, z: -17, y: 132, r: 68, own: [[-806.4, -22.5]], bare: [[-806, -40, 95]], clear: [[-758, -44, 13], [-758, -28, 13], [-762, -14, 13], [-765, -2, 12], [-800, -82, 26], [-838, -64, 20], [-868, -48, 20], [-866, -20, 18]],
      trees: [[15, -862, -58, 0, 0, 'norfolk'], [15, -858, -30, 0, 0, 'cypress'], [15, -857, -20, 0, 0, 'boug'], [15, -853, -4, 0, 0, 'norfolk'], [15, -822, -66, 0, 0, 'cypress'], [15, -812, -72, 0, 0, 'boug2']] },
    { id: 'garden', x: -850.9, z: -135, y: 132.99, r: 60, own: [], clear: [[-850.9, -135, 58.5]], solid: [[-850.9, -135, 7]], ring: 1,
      trees: [[2, -786.7, -122, 0, -1.37], [2, -821.2, -76.9, 0, -0.47], [2, -849.3, -69.3, 0, -0.02], [2, -902.4, -91.8, 0, 0.87], [2, -914.4, -118.9, 0, 1.32], [2, -914.8, -148, 0, 1.77], [2, -852.5, -200.5, 0, 3.12], [2, -824, -194.5, 0, -2.72], [2, -800.7, -177.1, 0, -2.27]] },
    { id: 'kbc', x: -921, z: -266, y: 130, r: 78, own: [[-921.7, -267.4]], bare: [[-930, -250, 90]], clear: [[-918, -164, 9], [-936, -170, 15], [-945, -190, 14], [-909, -206, 16], [-890, -212, 14], [-930, -226, 15], [-950, -244, 15], [-972, -262, 15], [-994, -282, 15], [-873, -225, 13], [-868, -250, 12], [-866, -275, 12], [-866, -300, 12]],
      trees: [[15, -937.5, -224.4, 0, 0, 'norfolk'], [15, -947.6, -233.3, 0, 0, 'norfolk'], [15, -965.6, -249.2, 0, 0, 'norfolk'], [15, -984, -265.4, 0, 0, 'norfolk'], [3, -905, -206.5, 0, 0, 'ball'], [3, -901, -209, 0, 0, 'ball'], [3, -897, -211, 0, 0, 'ball']] },
    { id: 'heights', x: -792, z: -230, y: 134, r: 82, own: [[-788.3, -217.8]], bare: [[-800, -230, 80]], clear: [[-838, -215, 12], [-822, -202, 14], [-808, -199, 12], [-797, -191, 12], [-786, -180, 12], [-778, -164, 12], [-838, -240, 11], [-838, -265, 11], [-838, -290, 11]],
      trees: [[7, -831, -204.5, 0, 0, 'young'], [7, -791.5, -182, 0, 0, 'young'], [7, -780.5, -163.5, 0, 0, 'young'], [3, -776.5, -156, 0, 0, 'boug2']] },
    { id: 'parliament', x: -137, z: -270, y: 144, r: 82, own: [[-130.9, -273.1]], clear: [[-113, -237, 13]] },
    /* large and seen from far. see: from how far they are fetched and drawn */
    { id: 'stadium', x: 1605, z: 26, y: 161, r: 235, own: [[1600.1, 24.2]], clear: [[1605, 26, 150]], see: 1500 },
    { id: 'arena', x: 1738, z: -179, y: 160, r: 76, own: [[1736.7, -179.3]], clear: [[1738, -179, 72]], see: 1300 }];
  /* the hill of the city centre, drawn small behind everything else (ground3d.js, city_) */
  var CITY = { x: -4520, z: -700, r: 1300 };
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  /* the garden of the roundabout: wide trees between the paths, as on the photograph */
  LIST.forEach(function (L) { if (!L.ring) return; L.trees = L.trees || []; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180; [[0.36, 43, 66], [0.74, 41, 48]].forEach(function (q, j) { if (j && i % 2) return; L.trees.push([10 + (i + j) % 2, L.x + q[1] * Math.cos(a + q[0]), L.z + q[1] * Math.sin(a + q[0]), q[2] - i * 4 % 11, i * 0.17 % 1, 'ficus']); }); } });
  function of(q) { if (q.lm !== undefined) return q.lm; var x = 0, y = 0, n = q.p.length; q.p.forEach(function (p) { x += p[0] / n; y += p[1] / n; }); q.lm = null; LIST.forEach(function (L) { L.own.forEach(function (o) { if (hyp(o[0] - x, o[1] - y) < 3) q.lm = L.id; }); }); return q.lm; }
  /* the standing things of a tile: invented plants out of the way, our own in their place. at(x, y) gives the number of a tile */
  function things(n, l, at) {
    l = l.filter(function (q) { return !(q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10) || !LIST.some(function (L) { return L.clear.some(function (c) { return hyp(q.x - c[0], q.y - c[1]) < c[2]; }); }); });
    LIST.forEach(function (L) { (L.trees || []).forEach(function (t) { if (at(t[1], t[2]) === n) l.push({ k: t[0], x: t[1], y: t[2], b: t[3], a: t[4], n: t[5] }); }); }); return l;
  }
  /* clipped hedges (6) and rows of day lilies (4) beside the paths of the garden, drawn like those of the streets (flora.js); the model holds only their dark core */
  var ROWS = []; LIST.forEach(function (L) { if (!L.ring) return; for (var i = 0; i < 6; i++) { var a = (115 + 60 * i) * PI / 180, c = Math.cos(a), s = Math.sin(a), P = function (r, o) { return [L.x + r * c - o * s, L.z + r * s + o * c]; }; [-1, 1].forEach(function (g) { [[13.5, 27.2], [33, 44], [44, 54.4]].forEach(function (r) { ROWS.push({ k: 6, p: [P(r[0], g * 3), P(r[1], g * 3)] }); }); ROWS.push({ k: 6, p: [P(54.6, g * 2.7), P(54.6, g * 5.2)] }, { k: 4, p: [P(15, g * 5.6), P(25, g * 5.6)] }); }); } });
  function lines(n, l, at) { ROWS.forEach(function (q) { if (at((q.p[0][0] + q.p[1][0]) / 2, (q.p[0][1] + q.p[1][1]) / 2) === n) l.push({ k: q.k, p: q.p }); }); return l; }
  function bare(x, y) { return LIST.some(function (L) { return (L.bare || []).some(function (c) { return hyp(x - c[0], y - c[1]) < c[2]; }); }); }
  function solid(x, y, R) { var o = []; LIST.forEach(function (L) { (L.solid || []).forEach(function (c) { if (hyp(x - c[0], y - c[1]) > R + c[2] + 3) return; for (var p = [], i = 0; i <= 16; i++) p.push([c[0] + c[2] * Math.cos(i * PI / 8), c[1] + c[2] * Math.sin(i * PI / 8)]); o.push(p); }); }); return o; }
  /* for finding places: name and one sentence in Kinyarwanda, English, French; the point (x, z) and how near one must be, in metres, to have seen it.
     Only what the map or a published source says:
       kcc        engineers Knippers Helbig (dome about 40 m high, steel lattice in the form of a spiral)
       radisson, garden, kbc, heights, simba, kisimenti   the map itself (Overture Maps / OpenStreetMap: name, neighbours, streets)
       parliament the Constitution of Rwanda: Parliament has two chambers, the Chamber of Deputies and the Senate
       stadium    the map (outline 187 by 250 m, running track inside the oval); named after the word amahoro, peace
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
  return { PLACES: PLACES, near: near, CITY: CITY, LIST: LIST, FAR: FAR, of: of, things: things, lines: lines, bare: bare, solid: solid };
});
