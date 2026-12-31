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
    { id: 'parliament', x: -137, z: -270, y: 144, r: 82, own: [[-130.9, -273.1]], clear: [[-113, -237, 13]] },
    /* outside the map that can be driven (it ends at x 1500): places one sees and cannot reach. see: from how far they are fetched and drawn */
    { id: 'stadium', x: 1605, z: 26, y: 160, r: 235, own: [], clear: [], see: 1500 },
    { id: 'arena', x: 1738, z: -179, y: 160, r: 76, own: [], clear: [], see: 1300 }];
  /* the hill of the city centre, drawn small behind everything else (ground3d.js, city_) */
  var CITY = { x: -4520, z: -700, r: 1300 };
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
  return { PLACES: PLACES, near: near, CITY: CITY, LIST: LIST, FAR: FAR, of: of, things: things, solid: solid };
});
