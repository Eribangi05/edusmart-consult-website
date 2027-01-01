/* cabin.js: the vehicles that can be chosen, and the switches inside them.
   Every switch here changes something that can be seen or heard: C (one object for each drive) is read by ground3d.js (what moves), cockpit.js (what
   the screen says), academy.js (lamps and sound) and vehicle.js (low range, through s.rng). A switch that a vehicle does not have is not offered. */
(function () {
  'use strict';
  var V = typeof window !== 'undefined' && window.Vehicle || typeof require === 'function' && require('./vehicle.js');
  /* ---- which vehicle ---- names are kinds, not makes; all four are our own drawings */
  var KINDS = {
    car: { t: ['Imodoka isanzwe', 'Saloon car', 'Berline'], d: ['Ifite ibimenyetso by’ikizamini', 'With the markings of the test car', 'Avec les marques de la voiture d’examen'] },
    jeep: { t: ['Ijipe 4x4', 'Jeep 4x4', 'Jeep 4x4'], d: ['Iraremereye kandi ni ndende. Ifite vitesi nto zo mu misozi', 'Heavy and tall, with a low range for steep hills', 'Lourde et haute, avec une gamme courte pour les côtes'] },
    hatch: { t: ['Imodoka nto yo mu mujyi', 'Small city car', 'Petite citadine'], d: ['Ngufi kandi yoroheje: yoroha guparika', 'Short and light: easy to park', 'Courte et légère : facile à garer'] },
    pickup: { t: ['Pikapu', 'Double-cab pickup', 'Pick-up double cabine'], d: ['Ndende: ikenera umwanya mu makorosi', 'Long: it needs room in a turn', 'Longue : il lui faut de la place en virage'] }
  };
  var LIST = { B: ['car', 'jeep', 'hatch', 'pickup'], BA: ['auto', 'jeepA', 'hatchA', 'pickupA'] }, FIRST = { B: 'car', BA: 'auto' };
  function base(id) { return id === 'auto' ? 'car' : id.replace(/A$/, ''); }
  function choose(cat, id) { if (!LIST[cat]) return false; if (LIST[cat].indexOf(id) < 0) id = FIRST[cat]; var was = V.OF[cat]; V.OF[cat] = id; return was !== id; }
  /* what the examination ground was measured for: the pickup is longer than the bays drawn in the booklet allow for a car */
  function onGround(cat, id) { return base(id) !== 'pickup'; }

  /* ---- the switches ---- k: name; p: the part of the model that is touched; n: number of positions; only: vehicles with this cabin */
  var S = {
    light: { p: 'switch_light', t: ['Amatara', 'Lights', 'Feux'], v: [['Azimye', 'Off', 'Éteints'], ['Amatara mato', 'Side lights', 'Feux de position'], ['Amatara maremare', 'Headlamps', 'Phares']] },
    wiper: { p: 'stalk_right', all: 1, t: ['Ibihanagura ikirahuri', 'Wipers', 'Essuie-glaces'], v: [['Bizimye', 'Off', 'Arrêt'], ['Buhoro', 'Slow', 'Lent'], ['Vuba', 'Fast', 'Rapide']] },
    fog: { p: 'switch_fog', all: 1, t: ['Amatara y’igihu', 'Fog lamps', 'Feux de brouillard'] },
    fan: { p: 'switch_fan', t: ['Umuyaga', 'Fan', 'Ventilation'], v: [['0', '0', '0'], ['1', '1', '1'], ['2', '2', '2'], ['3', '3', '3'], ['4', '4', '4']] },
    temp: { p: 'switch_temp', t: ['Ubushyuhe', 'Temperature', 'Température'], v: [['18 °C', '18 °C', '18 °C'], ['22 °C', '22 °C', '22 °C'], ['26 °C', '26 °C', '26 °C']] },
    ac: { p: 'switch_ac', t: ['Ubukonje (AC)', 'Air conditioning', 'Climatisation'] },
    defrost: { p: 'switch_defrost', t: ['Umuyaga ku kirahuri', 'Air to the windscreen', 'Air vers le pare-brise'] },
    lock: { p: 'switch_lock', t: ['Gufunga inzugi', 'Door locks', 'Verrouillage des portes'] },
    winL: { p: 'switch_window_l', t: ['Ikirahuri cy’umushoferi', 'Driver’s window', 'Vitre du conducteur'], open: 1 },
    winR: { p: 'switch_window_r', t: ['Ikirahuri cy’umugenzi', 'Passenger’s window', 'Vitre du passager'], open: 1 },
    visL: { p: 'visor_l', t: ['Agakingirizuba k’umushoferi', 'Driver’s sun visor', 'Pare-soleil du conducteur'], open: 2 },
    visR: { p: 'visor_r', t: ['Agakingirizuba k’umugenzi', 'Passenger’s sun visor', 'Pare-soleil du passager'], open: 2 },
    glove: { p: 'glovebox', t: ['Akabati ko muri dashubodi', 'Glove box', 'Boîte à gants'], open: 1 },
    range: { p: 'lever_range', t: ['Vitesi nto (4L)', 'Low range (4L)', 'Gamme courte (4L)'] }
  }, OFF = ['Bizimye', 'Off', 'Arrêt'], ON = ['Biraka', 'On', 'Marche'], OP = [['Bifunze', 'Closed', 'Fermé'], ['Bifunguye', 'Open', 'Ouvert']], VIS = [['Hejuru', 'Up', 'Relevé'], ['Hasi', 'Down', 'Baissé']];
  /* what each one is for: "Learn the dashboard" */
  var USE = {"light": ["Bibiri bya mbere: amatara mato yo kugira ngo bakubone. Bya nyuma: amatara maremare amurika umuhanda.", "First step: side lights, so that others see you. Second step: headlamps, which light the road.", "Premier cran : feux de position, pour être vu. Second cran : phares, qui éclairent la route."], "wiper": ["Bihanagura amazi ku kirahuri cy’imbere. Bikoresha umuriro wa moteri.", "They clear the windscreen. They work while the engine runs.", "Ils nettoient le pare-brise. Ils marchent moteur tournant."], "fog": ["Amurika hasi imbere y’imodoka mu gihu. Yazimye igihu gishize.", "They light the road close to the vehicle in fog. Switch them off when the fog has gone.", "Ils éclairent la route près du véhicule dans le brouillard. Éteignez-les quand il a disparu."], "fan": ["Yohereza umuyaga mu modoka, mu ntera enye.", "It blows air into the cabin, in four steps.", "Il souffle de l’air dans l’habitacle, sur quatre vitesses."], "temp": ["Ihitamo umuyaga ukonje cyangwa ushyushye.", "It makes the air cooler or warmer.", "Il rend l’air plus frais ou plus chaud."], "ac": ["Ikonjesha umuyaga. Ikora ari uko umuyaga ucanye.", "It cools the air. It needs the fan to be on.", "Elle refroidit l’air. La ventilation doit être en marche."], "defrost": ["Yohereza umuyaga ku kirahuri cy’imbere kugira ngo gicye.", "It sends the air to the windscreen to clear it.", "Il envoie l’air vers le pare-brise pour le désembuer."], "lock": ["Ifunga cyangwa igafungura inzugi zose icyarimwe.", "It locks or unlocks all the doors together.", "Il verrouille ou déverrouille toutes les portes ensemble."], "winL": ["Kanda umanure ikirahuri; ongera ukande ukizamure.", "Press to lower the window; press again to raise it.", "Appuyez pour baisser la vitre ; appuyez encore pour la remonter."], "winR": ["Imanura cyangwa ikazamura ikirahuri cy’umugenzi.", "It lowers or raises the passenger’s window.", "Il baisse ou remonte la vitre du passager."], "visL": ["Kamanure igihe izuba rikurasa mu maso.", "Fold it down when the sun is in your eyes.", "Baissez-le quand le soleil vous éblouit."], "visR": ["Akingira umugenzi izuba.", "It shades the passenger from the sun.", "Il protège le passager du soleil."], "glove": ["Abikwamo ibyangombwa n’utuntu duto. Kafunge mbere yo kugenda.", "For papers and small things. Close it before you drive.", "Pour les papiers et les petits objets. Fermez-la avant de rouler."], "range": ["Itanga imbaraga nyinshi ku muvuduko muto, nko ku musozi uhanamye. Yihindure ikinyabiziga gihagaze, vitesi iri muri N cyangwa amburiyaje ikandagiye.", "It gives more force at low speed, for example on a steep hill. Change it only when standing still, in N or with the clutch down.", "Elle donne plus de force à basse vitesse, par exemple en forte côte. À changer uniquement à l’arrêt, au point mort ou embrayage enfoncé."]};
  function has(v, k) { return !v.moto && !!S[k] && (k === 'wiper' ? true : S[k].all ? v.wb <= 3 : !!v.cab && (k !== 'range' || !!v.low4)); }
  function list(v) { return Object.keys(S).filter(function (k) { return has(v, k); }); }
  function make() { return { light: 0, wiper: 0, fog: 0, fan: 0, temp: 1, ac: 0, defrost: 0, lock: 0, winL: 0, winR: 0, visL: 0, visR: 0, glove: 0, range: 0, m: {} }; }
  function size(k) { return S[k].v ? S[k].v.length : 2; }
  function word(C, k) { var q = S[k], i = C[k]; return q.v ? q.v[i] : q.open === 1 ? OP[i] : q.open === 2 ? VIS[i] : i ? ON : OFF; }
  /* the next position. Returns 'ok', or why not: 'power' (engine off), 'moving' and 'gear' (low range) */
  function turn(C, k, s, v) {
    if (!has(v, k)) return 'none'; var to = (C[k] + 1) % size(k);
    if (/^(wiper|fan|ac|defrost|winL|winR)$/.test(k) && !s.on && to) return 'power';
    if (k === 'range') { if (Math.abs(s.v) > 0.4) return 'moving'; if (v.auto ? s.gear !== 'N' : s.gear !== 0 && s.clutch < 0.7) return 'gear'; s.rng = to; }
    if (k === 'ac' && to && !C.fan) C.fan = 1; if (k === 'fan' && !to) C.ac = 0;
    C[k] = to; return 'ok';
  }
  /* once a picture: windows and wipers take their time. C.m: where the things are now, 0 to 1; C.sw: the angle of the wipers */
  function step(C, s, dt) {
    var m = C.m, go = function (k, to, sp) { var a = m[k] || 0, d = to - a; m[k] = Math.abs(d) <= sp * dt ? to : a + (d > 0 ? sp : -sp) * dt; };
    ['winL', 'winR'].forEach(function (k) { if (s.on) go(k, C[k], 0.45); }); ['visL', 'visR', 'glove', 'range'].forEach(function (k) { go(k, C[k], 3); });
    if (!s.on) C.fan = C.ac = C.defrost = 0;
    var on = C.wiper && s.on, sp = C.wiper === 2 ? 1.25 : 0.75; if (on || m.w > 0) { m.w = (m.w || 0) + dt * sp; if (m.w >= 1) m.w = on ? m.w - 1 : 0; if (!on && !s.on) m.w = m.w || 0; } else m.w = 0; C.sw = (1 - Math.cos((m.w || 0) * 2 * Math.PI)) / 2;
    if (!s.on && C.wiper) C.wiper = 0;
  }
  /* for the picture: an angle about the axis of the part, or a way to slide [x, y, z] */
  function pose(C, k, s) {
    var m = C.m; switch (k) {
      case 'switch_light': return -1.05 * C.light; case 'switch_fan': return -1.05 * C.fan; case 'switch_temp': return (1 - C.temp) * 2.09;
      case 'switch_ac': return C.ac ? -0.10 : 0.10; case 'switch_defrost': return C.defrost ? -0.10 : 0.10; case 'switch_fog': return C.fog ? -0.10 : 0.10; case 'switch_lock': return C.lock ? -0.10 : 0.10;
      case 'switch_window_l': return Math.abs((m.winL || 0) - C.winL) > 0.01 ? C.winL ? -0.18 : 0.18 : 0; case 'switch_window_r': return Math.abs((m.winR || 0) - C.winR) > 0.01 ? C.winR ? -0.18 : 0.18 : 0;
      case 'lever_range': return 0.30 * (m.range || 0); case 'wiper_l': case 'wiper_r': return 1.55 * (C.sw || 0); case 'visor_l': return 1.45 * (m.visL || 0); case 'visor_r': return 1.45 * (m.visR || 0); case 'glovebox': return 1.15 * (m.glove || 0);
      case 'window_l': return [0, -0.42 * (m.winL || 0), 0]; case 'window_r': return [0, -0.42 * (m.winR || 0), 0];
      case 'switch_start': return C.press === 'start' ? [0.003, 0, 0] : 0; case 'horn_pad': return C.press === 'horn' ? [0.0032, -0.0014, 0] : 0; case 'stalk_right': return C.wiper * 0.09;
    } return null;
  }
  function touched(part) { var k = Object.keys(S).find(function (e) { return S[e].p === part; }); return k || (/^window_l/.test(part) ? 'winL' : /^window_r/.test(part) ? 'winR' : null); }
  var api = { USE: USE, KINDS: KINDS, LIST: LIST, S: S, base: base, choose: choose, onGround: onGround, has: has, list: list, make: make, turn: turn, step: step, pose: pose, word: word, size: size, touched: touched };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; if (typeof window !== 'undefined') window.Cabin = api;
})();
