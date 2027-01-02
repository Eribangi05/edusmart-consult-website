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
    pickup: { t: ['Pikapu', 'Double-cab pickup', 'Pick-up double cabine'], d: ['Ndende: ikenera umwanya mu makorosi', 'Long: it needs room in a turn', 'Longue : il lui faut de la place en virage'] },
    bus: { t: ['Bisi ya vitesi', 'Bus with gears', 'Bus à boîte manuelle'], d: ['Iy’ikizamini: amburiyaje na vitesi esheshatu', 'The one of the test: clutch and six gears', 'Celui de l’examen : embrayage et six vitesses'] },
    busA: { t: ['Bisi yo mu mujyi', 'City bus', 'Bus urbain'], d: ['D, N, R, inzugi ebyiri, kumanuka aho bahagarara', 'D, N, R, two doors, it lowers at the stop', 'D, N, R, deux portes, il s’abaisse à l’arrêt'] },
    coachA: { t: ['Bisi y’urugendo rurerure', 'Intercity bus', 'Autocar interurbain'], d: ['D, N, R na feri ya moteri yo ku misozi', 'D, N, R and a retarder for long descents', 'D, N, R et un ralentisseur pour les descentes'] }
  };
  var LIST = { B: ['car', 'jeep', 'hatch', 'pickup'], BA: ['auto', 'jeepA', 'hatchA', 'pickupA'], D1: ['bus', 'busA', 'coachA'] }, FIRST = { B: 'car', BA: 'auto', D1: 'bus' };
  function base(id) { return id === 'auto' ? 'car' : id.replace(/A$/, ''); }
  function kind(id) { return KINDS[id] || KINDS[base(id)]; }
  function choose(cat, id) { if (!LIST[cat]) return false; if (LIST[cat].indexOf(id) < 0) id = FIRST[cat]; var was = V.OF[cat]; V.OF[cat] = id; return was !== id; }
  /* what the examination ground was measured for: the pickup is longer than the bays drawn in the booklet allow for a car */
  function onGround(cat, id) { return base(id) !== 'pickup' && !V.VEH[id].dnr; }        /* the two automatic buses: for the road only, the examination is taken with the clutch */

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
    range: { p: 'lever_range', t: ['Vitesi nto (4L)', 'Low range (4L)', 'Gamme courte (4L)'] },
    /* only in the buses with a cockpit of their own. bus 1: both, 2: the intercity bus */
    high: { bus: 1, p: 'switch_high', t: ['Amatara ya kure', 'High beam', 'Feux de route'] },
    wash: { bus: 1, p: 'switch_wash', t: ['Amazi yo koza ikirahuri', 'Windscreen washer', 'Lave-glace'] },
    door: { bus: 1, p: 'switch_door', t: ['Urugi rw’imbere', 'Front door', 'Porte avant'], open: 1 },
    door2: { bus: 1, p: 'switch_door2', t: ['Urugi rw’inyuma', 'Rear door', 'Porte arrière'], open: 1 },
    kneel: { bus: 1, p: 'switch_kneel', t: ['Kumanura bisi', 'Kneeling', 'Abaissement du bus'], v: [['Ihagaze neza', 'Normal height', 'Hauteur normale'], ['Yamanutse', 'Lowered', 'Abaissé']] },
    stop: { bus: 1, p: 'switch_stop', t: ['Feri y’aho bahagarara', 'Stop brake', 'Frein d’arrêt'] },
    inlight: { bus: 1, p: 'switch_inlight', t: ['Amatara y’imbere', 'Interior lights', 'Éclairage intérieur'], v: [['Azimye', 'Off', 'Éteint'], ['Make', 'Dim', 'Réduit'], ['Yose', 'Full', 'Plein']] },
    announce: { bus: 1, p: 'switch_announce', t: ['Itangazo ku bagenzi', 'Announcement', 'Annonce aux passagers'] },
    mheat: { bus: 1, p: 'switch_mheat', t: ['Gushyushya indorerwamo', 'Mirror heating', 'Dégivrage des rétroviseurs'] },
    column: { bus: 1, p: 'switch_column', t: ['Uburebure bwa volant', 'Steering wheel height', 'Hauteur du volant'], v: [['Hagati', 'Middle', 'Milieu'], ['Hejuru', 'High', 'Haut'], ['Hasi', 'Low', 'Bas']] },
    retard: { bus: 2, p: 'switch_retard', t: ['Feri ya moteri', 'Retarder', 'Ralentisseur'], v: [['0', '0', '0'], ['1', '1', '1'], ['2', '2', '2'], ['3', '3', '3']] }
  }, BUS = { light: 1, wiper: 1, fog: 1, fan: 1, lock: 1, temp: 2, ac: 2 }, GEAR = { switch_gd: 'D', switch_gn: 'N', switch_gr: 'R' }, OFF = ['Bizimye', 'Off', 'Arrêt'], ON = ['Biraka', 'On', 'Marche'], OP = [['Bifunze', 'Closed', 'Fermé'], ['Bifunguye', 'Open', 'Ouvert']], VIS = [['Hejuru', 'Up', 'Relevé'], ['Hasi', 'Down', 'Baissé']];
  /* what each one is for: "Learn the dashboard" */
  var USE = {"light": ["Bibiri bya mbere: amatara mato yo kugira ngo bakubone. Bya nyuma: amatara maremare amurika umuhanda.", "First step: side lights, so that others see you. Second step: headlamps, which light the road.", "Premier cran : feux de position, pour être vu. Second cran : phares, qui éclairent la route."], "wiper": ["Bihanagura amazi ku kirahuri cy’imbere. Bikoresha umuriro wa moteri.", "They clear the windscreen. They work while the engine runs.", "Ils nettoient le pare-brise. Ils marchent moteur tournant."], "fog": ["Amurika hasi imbere y’imodoka mu gihu. Yazimye igihu gishize.", "They light the road close to the vehicle in fog. Switch them off when the fog has gone.", "Ils éclairent la route près du véhicule dans le brouillard. Éteignez-les quand il a disparu."], "fan": ["Yohereza umuyaga mu modoka, mu ntera enye.", "It blows air into the cabin, in four steps.", "Il souffle de l’air dans l’habitacle, sur quatre vitesses."], "temp": ["Ihitamo umuyaga ukonje cyangwa ushyushye.", "It makes the air cooler or warmer.", "Il rend l’air plus frais ou plus chaud."], "ac": ["Ikonjesha umuyaga. Ikora ari uko umuyaga ucanye.", "It cools the air. It needs the fan to be on.", "Elle refroidit l’air. La ventilation doit être en marche."], "defrost": ["Yohereza umuyaga ku kirahuri cy’imbere kugira ngo gicye.", "It sends the air to the windscreen to clear it.", "Il envoie l’air vers le pare-brise pour le désembuer."], "lock": ["Ifunga cyangwa igafungura inzugi zose icyarimwe.", "It locks or unlocks all the doors together.", "Il verrouille ou déverrouille toutes les portes ensemble."], "winL": ["Kanda umanure ikirahuri; ongera ukande ukizamure.", "Press to lower the window; press again to raise it.", "Appuyez pour baisser la vitre ; appuyez encore pour la remonter."], "winR": ["Imanura cyangwa ikazamura ikirahuri cy’umugenzi.", "It lowers or raises the passenger’s window.", "Il baisse ou remonte la vitre du passager."], "visL": ["Kamanure igihe izuba rikurasa mu maso.", "Fold it down when the sun is in your eyes.", "Baissez-le quand le soleil vous éblouit."], "visR": ["Akingira umugenzi izuba.", "It shades the passenger from the sun.", "Il protège le passager du soleil."], "glove": ["Abikwamo ibyangombwa n’utuntu duto. Kafunge mbere yo kugenda.", "For papers and small things. Close it before you drive.", "Pour les papiers et les petits objets. Fermez-la avant de rouler."], "high": ["Amurika kure cyane. Yazimye iyo undi aje imbere yawe cyangwa uri inyuma ye, kugira ngo utamuhuma amaso.", "It lights the road much further. Switch it off when someone comes towards you or drives in front of you, so that you do not blind them.", "Il éclaire bien plus loin. Éteignez-le quand quelqu’un arrive en face ou roule devant vous, pour ne pas l’éblouir."], "wash": ["Itera amazi ku kirahuri, ibihanagura bigahanagura inshuro eshatu.", "It sprays water on the windscreen and the wipers sweep three times.", "Il projette de l’eau sur le pare-brise et les essuie-glaces passent trois fois."], "door": ["Ifungura cyangwa igafunga urugi rw’imbere. Ikora bisi ihagaze gusa; urugi rufunguye rufata feri.", "It opens or closes the front door. It works only when the bus stands still, and an open door holds the brake on.", "Il ouvre ou ferme la porte avant. Il ne marche qu’à l’arrêt, et une porte ouverte maintient le frein."], "door2": ["Ifungura cyangwa igafunga urugi rw’inyuma. Reba mu ndorerwamo y’iburyo mbere yo kurufunga.", "It opens or closes the rear door. Look in the right mirror before you close it.", "Il ouvre ou ferme la porte arrière. Regardez dans le rétroviseur droit avant de la fermer."], "kneel": ["Imanura bisi ku ruhande rw’inzugi kugira ngo kuzamuka byorohe. Izamure mbere yo kugenda.", "It lowers the bus on the side of the doors, so that getting on is easier. Raise it before you drive off.", "Il abaisse le bus du côté des portes pour faciliter la montée. Relevez-le avant de partir."], "stop": ["Ifata bisi aho bahagarara udakandagiye feri. Yirekure mbere yo kugenda. Ntisimbura feri y’intoki.", "It holds the bus at a stop without your foot on the brake. Release it before you drive off. It does not replace the parking brake.", "Il retient le bus à l’arrêt sans le pied sur le frein. Desserrez-le avant de partir. Il ne remplace pas le frein de stationnement."], "inlight": ["Amurikira abagenzi imbere muri bisi: make cyangwa yose.", "It lights the inside for the passengers: dim or full.", "Il éclaire l’intérieur pour les passagers : réduit ou plein."], "announce": ["Ibwira abagenzi aho bisi igeze cyangwa aho igiye.", "It tells the passengers where the bus is or where it goes next.", "Il dit aux passagers où est le bus ou bien où il va."], "mheat": ["Yumutsa indorerwamo zo hanze mu mvura. Bitwara hafi igice cy’umunota.", "It dries the outside mirrors in the rain. It takes about half a minute.", "Il sèche les rétroviseurs extérieurs sous la pluie. Il faut environ une demi-minute."], "column": ["Izamura cyangwa ikamanura volant kugira ngo ubone ibipimo neza. Yihindure uhagaze gusa.", "It raises or lowers the steering wheel so that you see the dials well. Only when standing still.", "Il monte ou descend le volant pour bien voir les cadrans. À l’arrêt seulement."], "retard": ["Igabanya umuvuduko wa bisi ku musozi umanuka udakoresheje feri, mu ntera eshatu. Ihita irekura iyo ukandagiye gazi.", "It slows the bus on a long descent without using the brakes, in three steps. It lets go when you press the accelerator.", "Il ralentit le bus en longue descente sans user les freins, sur trois crans. Il se coupe quand vous accélérez."], "range": ["Itanga imbaraga nyinshi ku muvuduko muto, nko ku musozi uhanamye. Yihindure ikinyabiziga gihagaze, vitesi iri muri N cyangwa amburiyaje ikandagiye.", "It gives more force at low speed, for example on a steep hill. Change it only when standing still, in N or with the clutch down.", "Elle donne plus de force à basse vitesse, par exemple en forte côte. À changer uniquement à l’arrêt, au point mort ou embrayage enfoncé."]};
  function has(v, k) { if (v.dnr) { var n = S[k] && (S[k].bus || BUS[k]); return !!n && (n === 1 || !!v.ret); } return !(S[k] && S[k].bus) && !v.moto && !!S[k] && (k === 'wiper' ? true : S[k].all ? v.wb <= 3 : !!v.cab && (k !== 'range' || !!v.low4)); }
  var FIRSTB = ['door', 'door2', 'stop', 'kneel', 'lock', 'announce', 'inlight', 'light', 'high', 'fog', 'wiper', 'wash', 'mheat', 'retard', 'fan', 'temp', 'ac', 'column'];        /* in a bus: what a stop needs comes first */
  function list(v) { return (v.dnr ? FIRSTB : Object.keys(S)).filter(function (k) { return has(v, k); }); }
  function make() { return { light: 0, wiper: 0, fog: 0, fan: 0, temp: 1, ac: 0, defrost: 0, lock: 0, winL: 0, winR: 0, visL: 0, visR: 0, glove: 0, range: 0, high: 0, wash: 0, door: 0, door2: 0, kneel: 0, stop: 0, inlight: 0, announce: 0, mheat: 0, column: 0, retard: 0, mist: 0, haze: 0, deg: 22, dir: 0, rec: 0, auto: 0, rdef: 0, unit: 0, m: {} }; }
  function size(k) { return S[k].v ? S[k].v.length : 2; }
  function word(C, k) { var q = S[k], i = C[k]; if (k === 'wash' || k === 'announce') return (k === 'wash' ? C.wash : C.told) > 0 ? ON : ['Kanda', 'Press', 'Appuyez']; if (k === 'temp') { var d = C.deg + ' °C'; return [d, d, d]; } return q.v ? q.v[i] : q.open === 1 ? OP[i] : q.open === 2 ? VIS[i] : i ? ON : OFF; }
  /* the switches of a bus, with what keeps them from doing harm. They change s, which vehicle.js obeys: the doors, the lowered side and the stop brake hold the bus. Returns also
     'locked', 'open' (close the doors first), 'air' (too little air) and 'lamps' (the headlamps are off) */
  function bus(C, k, s, to) {
    var stands = Math.abs(s.v) < 0.1, still = /^(door|door2|kneel|stop|column)$/.test(k);
    if (still && to && !stands) return 'moving'; if (/^(door|door2|kneel)$/.test(k) && s.air < 4.5) return 'air'; if (/^door/.test(k) && to && C.lock) return 'locked'; if (k === 'high' && to && C.light !== 2) return 'lamps';
    if ((k === 'wash' || k === 'announce' || k === 'mheat' && to) && !s.on) return 'power'; if (k === 'wash') { C.wash = 3; return 'ok'; } if (k === 'announce') { C.told = 0.6; return 'ok'; }
    C[k] = to; if (k === 'stop') s.stopbrake = to; if (k === 'inlight') s.cabinlight = to / 2; if (k === 'retard') s.retard = to; return 'ok';
  }
  /* the next position. Returns 'ok', or why not: 'power' (engine off), 'moving' and 'gear' (low range) */
  function turn(C, k, s, v) {
    if (v.dnr && S[k] && S[k].bus && has(v, k)) return bus(C, k, s, (C[k] + 1) % size(k));
    if (!has(v, k)) return 'none'; var to = (C[k] + 1) % size(k);
    if (/^(wiper|fan|ac|defrost|winL|winR)$/.test(k) && !s.on && to) return 'power';
    if (k === 'lock' && to && v.dnr && (C.door || C.door2)) return 'open'; if (k === 'range') { if (Math.abs(s.v) > 0.4) return 'moving'; if (v.auto ? s.gear !== 'N' : s.gear !== 0 && s.clutch < 0.7) return 'gear'; s.rng = to; }
    if (k === 'ac' && to && !C.fan) C.fan = 1; if (k === 'fan' && !to) C.ac = 0; if (k === 'light' && to !== 2) C.high = 0;
    if (k === 'temp') C.deg = STEP[to]; if (/^(fan|temp|ac|defrost)$/.test(k)) C.auto = 0;
    C[k] = to; return 'ok';
  }
  /* ---- what the touch screen and the close-up of the dashboard set ---- the same rules as the knobs, and the knobs follow: a vehicle whose fan has no knob of its own has it on the screen.
     deg: 16 to 28 in halves; dir: 0 face, 1 feet, 2 windscreen and feet; rec: the air of the cabin goes round; auto: the climate control works by itself; rdef: wires in the rear window */
  var STEP = [18, 22, 26], CLIM = { fan: 4, ac: 1, defrost: 1, dir: 2, rec: 1, auto: 1, rdef: 1 };
  function set(C, k, s, v, to) {
    if (v.moto) return 'none'; if (k === 'wash' || k === 'high') { if (v.dnr) return turn(C, k, s, v); if (k === 'wash') { if (!s.on) return 'power'; C.wash = 3; return 'ok'; } if (to == null) to = C.high ? 0 : 1; if (to && C.light !== 2) return 'lamps'; C.high = to; return 'ok'; }
    if (k === 'deg') { C.deg = Math.max(16, Math.min(28, Math.round(to * 2) / 2)); C.temp = C.deg < 20 ? 0 : C.deg < 24 ? 1 : 2; return 'ok'; }
    if (CLIM[k] == null) return 'none'; if (to == null) to = C[k] ? 0 : 1; to = Math.max(0, Math.min(CLIM[k], to)); if (to && !s.on && k !== 'dir' && k !== 'rec') return 'power';
    if (k === 'auto') { C.auto = to; if (to) { C.fan = Math.max(C.fan, 2); C.rec = 0; } return 'ok'; } if (/^(fan|ac|defrost|dir)$/.test(k)) C.auto = 0;
    if (/^(ac|defrost)$/.test(k) && to && !C.fan) C.fan = k === 'ac' ? 1 : 2; if (k === 'fan' && !to) C.ac = C.defrost = 0; if (k === 'defrost' && to) C.rec = 0; if (k === 'rec' && to) C.defrost = 0; C[k] = to; return 'ok';
  }
  /* breath on the glass in the rain, and the air of the cabin. Only where there is a climate control to clear it (C.unit). Our own round times: about a minute to mist over, a few seconds to clear with air on the windscreen */
  function breathe(C, s, dt) {
    if (!C.unit) return; if (!s.on) C.auto = C.rdef = 0; var fan = s.on ? C.fan : 0, open = (C.m.winL || 0) + (C.m.winR || 0) > 0.3, out = C.out == null ? 24 : C.out, r;
    if (C.auto && s.on) { var far = Math.abs((C.inn == null ? out : C.inn) - C.deg); C.defrost = C.haze > 0.12 || C.defrost && C.haze > 0.01 ? 1 : 0; C.fan = C.defrost ? 4 : far > 4 ? 3 : far > 1.5 ? 2 : 1; C.ac = C.defrost || out > C.deg - 1 ? 1 : 0; fan = C.fan; }
    if (C.defrost && fan) r = -(0.06 + 0.04 * fan); else if (C.ac && fan) r = -0.08; else if (C.dir === 2 && fan) r = -0.03 * fan; else if (fan && !C.rec) r = -0.012 * fan; else if (open) r = -0.03; else if (C.rain) r = C.rec ? 1 / 45 : 1 / 75; else r = -0.02;
    C.haze = Math.max(0, Math.min(0.62, C.haze + r * dt)); if (C.inn == null) C.inn = out; var to = C.ac && fan ? C.deg : fan ? Math.max(out, C.deg) : open ? out : out + 3; C.inn += (to - C.inn) * Math.min(1, dt * (fan ? 0.01 + 0.012 * fan : 0.006));
  }
  /* once a picture: windows and wipers take their time. C.m: where the things are now, 0 to 1; C.sw: the angle of the wipers */
  function step(C, s, dt) {
    var m = C.m, go = function (k, to, sp) { var a = m[k] || 0, d = to - a; m[k] = Math.abs(d) <= sp * dt ? to : a + (d > 0 ? sp : -sp) * dt; };
    ['winL', 'winR'].forEach(function (k) { if (s.on) go(k, C[k], 0.45); }); ['visL', 'visR', 'glove', 'range'].forEach(function (k) { go(k, C[k], 3); });
    if (!s.on) C.fan = C.ac = C.defrost = 0;
    if (s.air != null) {                                                            /* a bus: doors, the lowered side, the steering wheel and the mirrors take their time */
      var mv = function (k, to, sp) { var d = to - (s[k] || 0); s[k] = Math.abs(d) <= sp * dt ? to : s[k] + (d > 0 ? sp : -sp) * dt; }; mv('door', C.door, 0.55); mv('door2', C.door2, 0.55); mv('kneel', C.kneel, 0.4); go('column', [0, 1, -1][C.column], 1.2);
      if (!s.on) C.mheat = 0; C.mist = Math.max(0, Math.min(1, C.mist + dt * (C.mheat ? -1 / 25 : C.rain ? 1 / 40 : -1 / 90))); C.told = Math.max(0, (C.told || 0) - dt);
    }
    if (C.wash) C.wash = s.on ? Math.max(0, C.wash - dt * (C.wiper === 2 ? 1.25 : 0.75)) : 0; breathe(C, s, dt);
    var on = (C.wiper || C.wash) && s.on, sp = C.wiper === 2 ? 1.25 : 0.75; if (on || m.w > 0) { m.w = (m.w || 0) + dt * sp; if (m.w >= 1) m.w = on ? m.w - 1 : 0; if (!on && !s.on) m.w = m.w || 0; } else m.w = 0; C.sw = (1 - Math.cos((m.w || 0) * 2 * Math.PI)) / 2;
    if (!s.on && C.wiper) C.wiper = 0;
  }
  /* for the picture: an angle about the axis of the part, or a way to slide [x, y, z] */
  function pose(C, k, s) {
    var m = C.m; if (s.air != null) {
      var q = S_[k]; if (k === 'door_fa') return 1.45 * s.door; if (k === 'door_fb') return -1.45 * s.door; if (k === 'handbrake') return s.hand ? 0 : -0.42; if (GEAR[k]) return s.gear === GEAR[k] ? -0.10 : 0.04;
      if (q === 'column') return Math.abs((m.column || 0) - [0, 1, -1][C.column]) > 0.01 ? -0.10 : 0.04; if (q === 'announce') return C.told ? -0.10 : 0.04; if (q && (S[q].bus || q === 'lock' || q === 'ac' || q === 'fog')) return C[q] ? -0.10 : 0.04; if (k === 'switch_start') return C.press === 'start' ? -0.12 : 0.04;
    }
    switch (k) {
      case 'switch_light': return -1.05 * C.light; case 'switch_fan': return -1.05 * C.fan; case 'switch_temp': return (1 - C.temp) * 2.09;
      case 'switch_ac': return C.ac ? -0.10 : 0.10; case 'switch_defrost': return C.defrost ? -0.10 : 0.10; case 'switch_fog': return C.fog ? -0.10 : 0.10; case 'switch_lock': return C.lock ? -0.10 : 0.10;
      case 'switch_window_l': return Math.abs((m.winL || 0) - C.winL) > 0.01 ? C.winL ? -0.18 : 0.18 : 0; case 'switch_window_r': return Math.abs((m.winR || 0) - C.winR) > 0.01 ? C.winR ? -0.18 : 0.18 : 0;
      case 'lever_range': return 0.30 * (m.range || 0); case 'wiper_l': case 'wiper_r': return 1.55 * (C.sw || 0); case 'visor_l': return 1.45 * (m.visL || 0); case 'visor_r': return 1.45 * (m.visR || 0); case 'glovebox': return 1.15 * (m.glove || 0);
      case 'window_l': return [0, -0.42 * (m.winL || 0), 0]; case 'window_r': return [0, -0.42 * (m.winR || 0), 0];
      case 'switch_start': return C.press === 'start' ? [0.003, 0, 0] : 0; case 'horn_pad': return C.press === 'horn' ? [0.0032, -0.0014, 0] : 0; case 'stalk_right': return C.wiper * 0.09;
    } return null;
  }
  var S_ = {}; Object.keys(S).forEach(function (k) { S_[S[k].p] = k; });
  function touched(part) { if (/^panel_/.test(part)) part = part.replace('panel_', 'switch_'); var k = Object.keys(S).find(function (e) { return S[e].p === part; }); return k || (/^window_l/.test(part) ? 'winL' : /^window_r/.test(part) ? 'winR' : null); }
  var api = { GEAR: GEAR, kind: kind, USE: USE, KINDS: KINDS, LIST: LIST, S: S, base: base, choose: choose, onGround: onGround, has: has, list: list, make: make, turn: turn, set: set, step: step, pose: pose, word: word, size: size, touched: touched };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; if (typeof window !== 'undefined') window.Cabin = api;
})();
