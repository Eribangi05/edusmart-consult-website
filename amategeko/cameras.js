/* cameras.js: speed cameras in the Kigali drive (world.js): where they stand, what they measure, what is said. No drawing here (ground3d.js, cams_).
   The PLACES ARE INVENTED FOR TRAINING: a rule (find) picks straight stretches of the main roads in each town, once, when the map is made (tools/amategeko/world/finish.js);
   the map keeps what it chose. They are not the places of real cameras. No fine,
   no tolerance and no amount is shown, because we do not know them. The speed measured is the speed of the vehicle engine (vehicle.js).
     Cameras.places(world) -> [{ i, kind sophia|tripod|hand, e, k, lim, x, y, h, ... }]     Cameras.solid(world, x, y, R) for collisions
     var T = Cameras.make(world, kmh);  T.step(dt, run, vehicle)  T.people (the officer with the hand radar)     Cameras.tell(id, m) texts */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Cameras = T; })(function () {
  'use strict';
  var PI = Math.PI, WANT = ['sophia', 'sophia', 'tripod', 'sophia', 'sophia', 'hand', 'sophia', 'sophia', 'tripod', 'sophia', 'sophia'], APART = 235, USUAL = 60, LIMS = [40, 60];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }

  /* ---------- where they stand ----------
     The limit is the one the map gives for the road. Where the map gives none, 60, the usual sign on main roads by local knowledge, but only on
     streets for which the map gives no other limit anywhere. Camera and sign stand on one stretch without a junction, sign 60 to 120 m before. */
  function limit(M, e) { if (!M.camnames) { M.camnames = {}; M.edges.forEach(function (q) { if (q.lim && q.name) M.camnames[q.name] = 1; }); } return e.lim ? (LIMS.indexOf(e.lim) >= 0 ? e.lim : 0) : e.name && !M.camnames[e.name] ? USUAL : 0; }
  function at(M, e, k, t, d) { var p = M.on(e, k > 0 ? t : e.L - t, k * (d || 0)); return { x: p.x, y: p.y, h: k > 0 ? p.h : norm(p.h + PI) }; }
  function toLine(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)); return hyp(x - a[0] - dx * t, y - a[1] - dy * t); }
  function inside(x, y, p) { for (var i = 0, j = p.length - 1, c = false; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  /* nothing solid within r metres, no road, no plant: room to stand */
  function room(M, x, y, r) {
    var q = M.nearest(x, y); if (M.at(x, y) < 0) return false; if (q && q.off < q.e.w / 2 + r + 0.15) return false;
    if (M.around(x, y, r + 4).solid.some(function (l) { if (l.length > 3 && inside(x, y, l)) return true; for (var i = 1; i < l.length; i++) if (toLine(x, y, l[i - 1], l[i]) < r) return true; return false; })) return false;
    return plants(M, x, y, r + 0.55, 0).length === 0;
  }
  /* standing things in a strip that begins at x, y and runs len metres along h; what grows high hides a camera from the driver */
  function plants(M, x, y, r, len, h) {
    var c = Math.cos(h || 0), s = Math.sin(h || 0), seen = {}, o = []; for (var z = 0; z <= len; z += 60) [-8, 8].forEach(function (a) { [-8, 8].forEach(function (b) { var n = M.at(x + c * Math.min(z, len) + a, y + s * Math.min(z, len) + b); if (n < 0 || seen[n]) return; seen[n] = 1; M.tile(n).th.forEach(function (q) { var dx = q.x - x, dy = q.y - y, al = dx * c + dy * s, la = -dx * s + dy * c; if (al > -r && al < len + r && Math.abs(la) < r && o.indexOf(q) < 0) o.push(q); }); }); }); return o;
  }
  function straight(M, e, k, a, b) { var h = at(M, e, k, a).h, w = 0; for (var t = a; t <= b; t += 4) w = Math.max(w, Math.abs(norm(at(M, e, k, t).h - h))); return w; }
  /* the free strip between the two halves of a divided road: its width at a place, 0 when there is none */
  function middle(M, e, k, t) { if (!e.ow) return 0; for (var d = 1; d < 9; d += 0.25) { var p = at(M, e, k, t, -(e.w / 2 + d)), q = M.nearest(p.x, p.y, null, function (z) { return z !== e; }); if (q && q.off < q.e.w / 2) return Math.abs(norm(q.h - p.h)) > 2.6 ? d : 0; } return 0; }
  function posts(M) { return M.posts || []; }
  function candidate(M, e, k) {
    var lim = limit(M, e), L = e.L, best = null; if (!lim) return null;
    for (var t = L - 24; t > 84; t -= 7) {
      var c = at(M, e, k, t); if (posts(M).some(function (P) { return hyp(P.x - c.x, P.y - c.y) < 60; })) continue;
      for (var D = Math.min(100, t - 17); D >= 62; D -= 7) {
        var z = t - D, bend = straight(M, e, k, Math.max(4, z - 8), Math.min(L, t + 4)); if (bend > 0.14) continue; if (M.zpos.some(function (p) { return hyp(p.x - c.x, p.y - c.y) < 28 || hyp(p.x - at(M, e, k, z).x, p.y - at(M, e, k, z).y) < 24; })) continue;
        var sg = null; [1.0, 1.4, 2.9, 3.3].some(function (d) { var p = at(M, e, k, z, e.w / 2 + d); if (!room(M, p.x, p.y, 0.42)) return false; return sg = p; }); if (!sg) continue; var sees = plants(M, sg.x - Math.cos(sg.h) * 30, sg.y - Math.sin(sg.h) * 30, 1.0, 29, sg.h).filter(tall).length; if (sees > 1) continue;
        var cam = null, side = 1, mid = middle(M, e, k, t); [3.7, 4.1, 4.6].some(function (d) { var p = at(M, e, k, t, e.w / 2 + d); if (!room(M, p.x, p.y, 0.95)) return false; return cam = p; });
        if (!cam && mid > 2.7) { cam = at(M, e, k, t, -(e.w / 2 + mid / 2)); side = -1; if (!room(M, cam.x, cam.y, 0.8)) cam = null; } if (!cam) continue;
        var hid = plants(M, cam.x - Math.cos(cam.h) * 34, cam.y - Math.sin(cam.h) * 34, 1.5, 33, cam.h).filter(tall).length, v = (e.lim === 60 ? 900 : 0) + (e.c < 2 ? 60 : 0) + (lim === 60 ? 40 : 0) - hid * 22 - sees * 14 - bend * 120 - Math.abs(D - 86) * 0.25 - Math.abs(t - L / 2) * 0.05;
        if (!best || v > best.v) best = { v: v, e: e, k: k, t: t, ts: z, lim: lim, given: !!e.lim, side: side, x: cam.x, y: cam.y, h: cam.h, sx: sg.x, sy: sg.y, sh: sg.h, hid: hid, near: hyp(sg.x - cam.x, sg.y - cam.y) }; break;
      }
    } return best;
  }
  function tall(q) { return q.k === 3 || q.k === 4 || q.k === 7 || q.k >= 10; }
  /* the rule, for one town: box [x0, y0, x1, y1] with all its ground here -> what the map keeps: [kind, edge, k, t, ts, lim, given, side, x, y, h, sx, sy, sh] */
  function find(M, box) {
    var l = [], o = [], was = M.cams; M.cams = []; M.zpos = M.zpos || M.J.zebra.map(function (q) { return M.on(M.edges[q[0]], q[1]); });
    M.within(box[0], box[1], box[2], box[3]).forEach(function (e) { var m = M.on(e, e.L / 2); if (e.c > 2 || !e.paved || e.ring || e.out || e.L < 105 || m.x < box[0] || m.x > box[2] || m.y < box[1] || m.y > box[3]) return; (e.ow ? [1] : [1, -1]).forEach(function (k) { var c = candidate(M, e, k); if (c && c.x > box[0] + 30 && c.x < box[2] - 30 && c.y > box[1] + 30 && c.y < box[3] - 30) l.push(c); }); });
    l.sort(function (a, b) { return b.v - a.v || a.e.n - b.e.n; });
    while (l.length && o.length < WANT.length) {                       /* the best first, then away from those already chosen; 60 and 40 in turn as far as there are both */
      var n60 = o.filter(function (q) { return q.lim === 60; }).length, w = l.filter(function (q) { return n60 * 2 <= o.length ? q.lim === 60 : q.lim !== 60; })[0] || l[0], far = o.every(function (q) { return hyp(q.x - w.x, q.y - w.y) > APART; }); l.splice(l.indexOf(w), 1); if (far) o.push(w);
    }
    /* a tripod and an officer stand on the right, on the grass behind the footpath; the column also in the middle strip */
    var kinds = WANT.slice(0, o.length); o.forEach(function (q, i) { if (q.side < 0 && kinds[i] !== 'sophia') for (var j = 1; j < o.length; j++) if (kinds[j] === 'sophia' && o[j].side > 0) { kinds[j] = kinds[i]; kinds[i] = 'sophia'; break; } });
    M.cams = was; function r(v) { return Math.round(v * 1000) / 1000; } return o.map(function (q, i) { return [kinds[i], q.e.n, q.k, r(q.t), r(q.ts), q.lim, q.given ? 1 : 0, q.side, r(q.x), r(q.y), r(q.h), r(q.sx), r(q.sy), r(q.sh)]; });
  }
  function places(M) {
    return M.cams || (M.cams = (M.J.cams || []).map(function (a, i) {
      var q = { i: i, kind: a[0], e: M.edges[a[1]], k: a[2], t: a[3], ts: a[4], lim: a[5], given: !!a[6], side: a[7], x: a[8], y: a[9], h: a[10], sx: a[11], sy: a[12], sh: a[13] }, line = q.kind === 'hand' ? 32 : 13, p = at(M, q.e, q.k, q.t - line), c = Math.cos(q.h), s = Math.sin(q.h), r = q.kind === 'sophia' ? 0.6 : 0.5; q.near = hyp(q.sx - q.x, q.sy - q.y); q.line = line; q.lx = p.x; q.ly = p.y; q.lh = p.h; q.zone = q.t - line - q.ts;
      q.box = q.kind === 'hand' ? [[[q.x - 0.22, q.y - 0.22], [q.x + 0.22, q.y + 0.22]], [[q.x - 0.22, q.y + 0.22], [q.x + 0.22, q.y - 0.22]]] : [[[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(function (z) { return [q.x + c * r * z[0] - s * r * z[1], q.y + s * r * z[0] + c * r * z[1]]; })];
      q.box.push([[q.sx - 0.07, q.sy - 0.07], [q.sx + 0.07, q.sy + 0.07]], [[q.sx - 0.07, q.sy + 0.07], [q.sx + 0.07, q.sy - 0.07]]); q.box.forEach(function (l, i) { l.k = q.kind === 'hand' && i < 2 ? 'man' : 'post'; }); q.e.cam = q.lim; return q;
    }));
  }
  function solid(M, x, y, R) { var o = []; (M.cams || []).forEach(function (q) { if (hyp(q.x - x, q.y - y) < R + 3 || hyp(q.sx - x, q.sy - y) < R + 2) o = o.concat(q.box); }); return o; }
  /* the place to start: some way before the first sign */
  function start(M) { var q = places(M)[0]; if (!q) return null; var p = at(M, q.e, q.k, Math.max(5, q.ts - 58), q.e.ow ? Math.max(0, q.e.w / 2 - 1.75) : q.e.w / 4 + 0.25); return { x: p.x, y: p.y, h: p.h, e: q.e }; }

  /* ---------- what they measure ---------- */
  var now = null;                                                        /* the last flash: { i, t0, t }, for ground3d.js */
  function make(M, kmh) {
    var L = places(M), T = { list: L, people: [], on: null }, st = {}; now = null; api.now = null;
    L.forEach(function (q) { if (q.kind !== 'hand') return; T.people.push({ k: 'ped', cop: 'officer-a', cam: q.i, P: { i: 9 }, x: q.x, y: q.y, h: norm(q.h + PI + 0.16), v: 0, walk: 0, act: 'radar', radar: 1, face: 0, fa: 0.4, fb: 0.4 }); });
    T.step = function (dt, r, v) {
      var s = r.s, m = r.m, ca = Math.cos(s.h), sa = Math.sin(s.h), nx = s.x + ca * (v.L - v.ro), ny = s.y + sa * (v.L - v.ro), speed = Math.abs(kmh(s)), on = null; if (!m.cam) m.cam = { ok: 0, bad: 0, log: [] };
      L.forEach(function (q) {
        var z = st[q.i] || (st[q.i] = {}), dx = q.lx - nx, dy = q.ly - ny, c = Math.cos(q.lh), n = Math.sin(q.lh), al = dx * c + dy * n, la = Math.abs(-dx * n + dy * c), way = ca * c + sa * n > 0.7 && s.v > 0.3, here = la < q.e.w / 2 + 1.2;
        if (al > q.zone + 60 || al < -60 || la > 30) { z.a = null; z.told = z.done = 0; return; }
        if (way && here && al > 0 && al < q.zone + 28) { on = q; T.left = al; if (!z.told) { z.told = 1; m.camn = { P: q, v: speed, lim: q.lim }; again(r, 'note.cam_in'); } }
        /* the nose crosses the line: one measurement for each time through */
        if (z.a > 0 && al <= 0 && way && here && !z.done) { z.done = 1; var bad = speed > q.lim; m.camn = { P: q, v: speed, lim: q.lim, bad: bad }; m.cam[bad ? 'bad' : 'ok']++; m.cam.log.push([q.kind, Math.round(speed * 10) / 10, q.lim]); if (bad) api.now = { i: q.i, t0: r.t, t: r.t }; again(r, bad ? 'note.cam_over' : 'note.cam_ok'); }
        if (dt || z.a == null) z.a = al;
      });
      T.on = on; if (on && !m.lim) m.lim = on.lim; if (api.now) { api.now.t = r.t; if (r.t - api.now.t0 > 0.6 || r.t < api.now.t0) api.now = null; }
    };
    return T;
  }
  function again(r, id) { r.last[id] = null; r.note(id); }
  /* how bright the flash is, t seconds after it began: up at once, then softly gone. One flash, never a second for the same pass */
  function glow(t) { return t < 0 || t > 0.45 ? 0 : t < 0.06 ? t / 0.06 : Math.pow(1 - (t - 0.06) / 0.39, 2); }
  /* metres to stop on a dry road: 1.5 s to react, then 5.4 m/s2. Our own sum, the same as in the simulations of this app */
  function stopping(k) { var v = k / 3.6; return v * 1.5 + v * v / 10.8; }

  /* ---------- what is said: Kinyarwanda, English, French ---------- */
  var KINDS = {
    sophia: { t: ['Kamera ihoraho yitwa Sofiya', 'The fixed camera known as Sophia', 'Le radar fixe appelé Sophia'], s: ['kamera ihoraho', 'a fixed camera', 'un radar fixe'], d: ['Inkingi izengurutse y’ibara ry’ikijuju, ireshya nka metero eshatu, ifite imikandara ine y’ikirahure cyijimye. Ihagarara iruhande rw’umuhanda cyangwa hagati yawo, igapima umuvuduko w’ibinyabiziga biyinyuraho.', 'A round grey column about three metres high with four bands of dark glass. It stands beside the road or on the strip in the middle and measures the speed of the vehicles that pass.', 'Une colonne ronde et grise d’environ trois mètres, avec quatre bandes de verre foncé. Placée au bord de la route ou sur le terre-plein, elle mesure la vitesse des véhicules qui passent.'] },
    tripod: { t: ['Kamera yimukanwa iri ku birenge bitatu', 'The mobile camera on a tripod', 'Le radar mobile sur trépied'], s: ['kamera yimukanwa', 'a mobile camera', 'un radar mobile'], d: ['Agasanduku k’ikijuju gafite indorerwamo ebyiri, gashyirwa ku birenge bitatu iruhande rw’umuhanda. Iruhande rwako haba isanduku ikomeye irimo ibyuma byako. Gashobora kwimurwa, ni yo mpamvu wubahiriza umuvuduko hose.', 'A grey box with two lenses on three legs beside the road, with a strong case for its equipment. It can be moved from place to place, so keep to the limit everywhere.', 'Un boîtier gris à deux objectifs sur trois pieds, au bord de la route, avec une valise solide pour son matériel. Il peut être déplacé : respectez la limite partout.'] },
    hand: { t: ['Icyuma gipima umuvuduko gifatwa mu ntoki', 'The hand-held speed radar', 'Le radar portatif'], s: ['umupolisi ufite icyuma gipima umuvuduko', 'an officer with a hand-held radar', 'un agent avec un radar portatif'], d: ['Umupolisi agitunga ikinyabiziga kikiri kure, umuvuduko ukagaragara kuri ecran yacyo.', 'An officer points it at a vehicle that is still some way off and reads the speed on its screen.', 'Un agent le pointe vers un véhicule encore éloigné et lit la vitesse sur l’écran.'] },
    sign: { t: ['Icyapa cy’umuvuduko n’icyapa kiburira ko hari kamera', 'The limit sign and the camera warning', 'Le panneau de limite et l’annonce du radar'], d: ['Uruziga rutukura rwerekana umuvuduko ntarengwa. Munsi yarwo, ikibaho cyera cyanditseho SPEED CAMERA AHEAD kikuburira ko imbere hari kamera.', 'The red circle gives the highest speed allowed. The white board below it, SPEED CAMERA AHEAD, warns you that a camera follows.', 'Le cercle rouge donne la vitesse maximale. Dessous, la plaque blanche SPEED CAMERA AHEAD annonce un radar.'] },
    base: { t: ['Urufatiro rwa beto n’ibyuma biyirinda', 'The concrete base and the barrier', 'Le socle en béton et la protection'], d: ['Inkingi enye z’icyuma n’utubari dusobekeranye birinda kamera iyo ikinyabiziga gitaye umuhanda. Biba bikomeye: ntukabyegere.', 'Four steel posts and crossed tubes protect the camera if a vehicle leaves the road. They are solid: keep clear of them.', 'Quatre poteaux d’acier et des tubes croisés protègent le radar si un véhicule quitte la route. C’est solide : restez à distance.'] }
  };
  function num(v, lim) { return Math.abs(v - lim) < 1 && v !== lim ? (v > lim ? Math.max(lim + 0.1, Math.round(v * 10) / 10) : Math.min(lim, Math.round(v * 10) / 10)).toFixed(1) : String(Math.round(v)); }
  function tell(id, m, few) {
    var c = m.camn, k, v, n, a, b, i; if (!c) return null; k = KINDS[c.P.kind].s; v = num(c.v, c.lim); n = c.lim; a = Math.round(stopping(c.v)); b = Math.round(stopping(n)); i = c.v > n;
    if (few) return id === 'note.cam_in' ? ['Kamera imbere: ' + n + ' km/h' + (i ? '. Gabanya umuvuduko' : ''), 'Camera ahead: ' + n + ' km/h' + (i ? '. Slow down' : ''), 'Radar devant : ' + n + ' km/h' + (i ? '. Ralentissez' : '')]
      : id === 'note.cam_over' ? ['Umwitozo: ' + v + ' km/h, ntarengwa ' + n, 'Practice: ' + v + ' km/h, limit ' + n, 'Exercice : ' + v + ' km/h, limite ' + n] : ['Ni byo: ' + v + ' km/h, ntarengwa ' + n, 'Well done: ' + v + ' km/h, limit ' + n, 'Bien : ' + v + ' km/h, limite ' + n];
    if (id === 'note.cam_in') return ['Imbere hari ' + k[0] + '. Umuvuduko ntarengwa ni ' + n + ' km/h, uragenda kuri ' + v + '. ' + (i ? 'Gabanya umuvuduko.' : 'Komeza utyo.'), 'Ahead: ' + k[1] + '. The limit is ' + n + ' km/h, you are doing ' + v + '. ' + (i ? 'Slow down.' : 'Keep it so.'), 'Devant vous : ' + k[2] + '. La limite est de ' + n + ' km/h, vous roulez à ' + v + '. ' + (i ? 'Ralentissez.' : 'Continuez ainsi.')];
    if (id === 'note.cam_over') return ['Umwitozo: kamera yapimye ' + v + ' km/h aho ntarengwa ari ' + n + '. Kuri uwo muvuduko ukenera hafi m ' + a + ' ngo uhagarare; kuri ' + n + ' ni m ' + b + '. Iyi ni inyigisho, si amande nyayo.', 'Practice: the camera measured ' + v + ' km/h where the limit is ' + n + '. At that speed you need about ' + a + ' m to stop; at ' + n + ' it is ' + b + ' m. This is a lesson, not a real fine.', 'Exercice : le radar a mesuré ' + v + ' km/h, limite ' + n + '. À cette vitesse, il faut environ ' + a + ' m pour s’arrêter ; à ' + n + ', ' + b + ' m. C’est une leçon, pas une vraie amende.'];
    return ['Ni byo! Kamera yapimye ' + v + ' km/h, ntarengwa ni ' + n + '. Kubahiriza umuvuduko biguha umwanya wo guhagarara igihe umuntu atungutse mu muhanda.', 'Well done. The camera measured ' + v + ' km/h, limit ' + n + '. Keeping to it leaves you room to stop when someone steps onto the road.', 'Bien. Le radar a mesuré ' + v + ' km/h, limite ' + n + '. Vous gardez ainsi la distance pour vous arrêter si quelqu’un s’engage sur la route.'];
  }
  var ABOUT = {
    place: ['aho ziri ni twe twahahisemo, si ho kamera nyazo ziri. Nta mande nyayo atangwa.', 'we chose where they stand; these are not the places of real cameras. There are no real fines.', 'nous avons choisi leur emplacement ; ce ne sont pas les vrais emplacements. Il n’y a pas de vraie amende.'],
    over: ['Kurenza umuvuduko imbere ya kamera', 'Faster than the limit at a speed camera', 'Au-dessus de la limite devant un radar'],
    h: ['Kamera zipima umuvuduko', 'Speed cameras', 'Les radars de vitesse'], q: ['Iki ni iki?', 'What is this?', 'Qu’est-ce que c’est ?'],
    why: ['Umuvuduko mwinshi wongera intera yo guhagarara: kuri 60 km/h ukenera hafi m ' + Math.round(stopping(60)) + ', kuri 80 hafi m ' + Math.round(stopping(80)) + ' ku muhanda wumye (imibare yacu).', 'More speed means a longer way to stop: about ' + Math.round(stopping(60)) + ' m at 60 km/h and about ' + Math.round(stopping(80)) + ' m at 80, on a dry road (our own sum).', 'Plus on va vite, plus il faut de distance pour s’arrêter : environ ' + Math.round(stopping(60)) + ' m à 60 km/h et ' + Math.round(stopping(80)) + ' m à 80, sur route sèche (notre calcul).'],
    note: ['Aho kamera ziri muri uyu mwitozo ni twe twahahisemo: si ho kamera nyazo ziri. Aho ikarita idatanga umuvuduko, twakoresheje 60. Uyirengeje, uhabwa amanota y’umwitozo gusa: si amande nyayo, kandi ntituvuga amafaranga. Ku muhanda nyawo, ukurikize icyapa ubona; ibibazo ku mande ubibaze Polisi y’u Rwanda.', 'We chose where the cameras stand in this practice: these are not the places of real cameras. Where the map gives no limit we use 60. Above the limit you only get training points: no real fine, and we name no amounts. On the real road follow the sign you see, and ask the Rwanda National Police about fines.', 'Nous avons choisi l’emplacement des radars de cet exercice : ce ne sont pas ceux des vrais radars. Là où la carte ne donne pas de limite, nous utilisons 60. Au-dessus de la limite, vous recevez seulement des points d’exercice : pas de vraie amende, et nous n’indiquons aucun montant. Sur la vraie route, suivez le panneau que vous voyez et adressez-vous à la Police nationale du Rwanda pour les amendes.']
  };
  /* the card of the Kigali page. A picks the language, open(kind) gives the attributes of a button */
  function card(A, open, cur, best) {
    var K = Object.keys(KINDS), q = KINDS[cur] ? cur : K[0], k = KINDS[q];
    return '<section class="card ac-cams" id="ac-cams"><h2>' + A(ABOUT.h) + '</h2><p class="muted">' + A(ABOUT.q) + '</p><div class="ac-camt" role="group">' + K.map(function (e) { return '<button type="button" class="chip' + (e === q ? ' active' : '') + '" aria-pressed="' + (e === q) + '" ' + open(e) + '>' + A(KINDS[e].t) + '</button>'; }).join('') + '</div>' +
      '<figure><img alt="' + A(k.t) + '" width="480" height="360" src="assets/world/cam-' + q + '.webp"/><figcaption><b>' + A(k.t) + '</b><span>' + A(k.d) + '</span></figcaption></figure><p>' + A(ABOUT.why) + '</p>' + (best || '') + '<p class="ac-safe">' + A(ABOUT.note) + '</p></section>';
  }
  var api = { places: places, find: find, solid: solid, start: start, make: make, glow: glow, stopping: stopping, tell: tell, card: card, KINDS: KINDS, ABOUT: ABOUT, limit: limit, now: null };
  return api;
});
