/* dashview.js: joins the touch screen (headunit.js) and the close-up of the dashboard to the drive (academy.js).
   Two ways of sitting in the vehicle:
     driving      the whole road is seen; the steering wheel, the pedals and the switches work as always
     close-up     only while the vehicle stands, or rolls slowly in R: the driver leans towards one part (S.focus in ground3d.js) and can press, read and turn what is there. The brake
                  is held meanwhile. Pressing the accelerator in a forward gear, or moving off, goes back to the road by itself, so that nobody drives without seeing the road
   Everything that is pressed goes to the same switches as in the picture, the list and the keys (P.knob, P.press). Not in the practice examination, a demonstration or a replay. */
(function () {
  'use strict';
  var HU = window.HeadUnit, DB = window.Dashboards, V = window.Vehicle, CB = window.Cabin, P = null, D = null, G = null, H = null, X = null, B = null;
  var A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (s) { return D && D.el.querySelector(s); };
  var T = {
    dash: ['Dashubodi', 'Dashboard', 'Tableau de bord'], road: ['Umuhanda', 'Road', 'Route'], learn: ['Iga', 'Learn', 'Apprendre'], stop: ['Banza uhagarare kugira ngo wegere dashubodi.', 'Stop first, then look closely at the dashboard.', 'Arrêtez-vous d’abord pour regarder le tableau de bord de près.'], held: ['Feri irafashwe', 'The brake is held', 'Le frein est tenu'],
    hazy: ['Ikirahuri kirimo igihu: cana umuyaga ku kirahuri.', 'The windscreen is misting up: send air to it.', 'Le pare-brise se couvre de buée : envoyez-y de l’air.'], ok: ['Byose bimeze neza', 'All is well', 'Tout va bien'], job: ['Inzira y’ubu butumwa ntihinduka.', 'The way of this task does not change.', 'Le trajet de cette mission ne change pas.'], noway: ['Nta nzira yabonetse.', 'No way was found.', 'Aucun trajet trouvé.'],
    screen: ['Ekara', 'Screen', 'Écran'], dials: ['Ibipimo', 'Dials', 'Cadrans'], wheel: ['Volant', 'Wheel', 'Volant'], stalk: ['Amatara', 'Lights', 'Feux'], clim: ['Umuyaga', 'Air', 'Air'], gear: ['Vitesi', 'Gears', 'Vitesses'], keys: ['Buto', 'Switches', 'Boutons'], doors: ['Inzugi', 'Doors', 'Portes'], mirL: ['Indebanyuma ibumoso', 'Left mirror', 'Rétro gauche'], mirM: ['Indebanyuma imbere', 'Inside mirror', 'Rétro intérieur'], mirR: ['Indebanyuma iburyo', 'Right mirror', 'Rétro droit'],
    'r.up': ['Ijwi +', 'Volume +', 'Volume +'], 'r.down': ['Ijwi −', 'Volume −', 'Volume −'], 'r.prev': ['Radiyo ibanza', 'Previous station', 'Station précédente'], 'r.next': ['Radiyo ikurikira', 'Next station', 'Station suivante'],
    in: ['Yerekeze imbere mu modoka', 'Turn towards the vehicle', 'Tourner vers le véhicule'], out: ['Yerekeze hanze', 'Turn outwards', 'Tourner vers l’extérieur'], up: ['Hejuru', 'Up', 'Haut'], down: ['Hasi', 'Down', 'Bas'], zero: ['Uko byari', 'Reset', 'Rétablir'], set: ['Yahinduwe', 'Adjusted', 'Réglé'], usual: ['Bisanzwe', 'As usual', 'Normal'], high: ['Amatara ya kure', 'High beam', 'Feux de route'], wash: ['Amazi yo koza ikirahuri', 'Washer', 'Lave-glace'], press: ['Kanda', 'Press', 'Appuyez'], on: ['Biraka', 'On', 'Marche'], off: ['Bizimye', 'Off', 'Arrêt']
  };
  /* ---- which parts can be looked at closely, and what can be worked there ---- n: names in the model (those that the vehicle has), c: controls */
  var PART = {
    screen: { n: ['screen'] }, dials: { n: ['cluster'] }, wheel: { n: ['steering'], c: ['horn', 'column', 'r.down', 'r.up', 'r.prev', 'r.next'] }, stalk: { n: ['stalk_left', 'stalk_right', 'switch_light', 'switch_fog', 'switch_high'], c: ['left', 'right', 'light', 'high', 'fog', 'wiper', 'wash'] },
    clim: { n: ['switch_fan', 'switch_temp', 'switch_ac', 'switch_defrost'], c: ['fan', 'temp', 'ac', 'defrost'] }, gear: { n: ['selector', 'lever_manual', 'lever_range', 'switch_gd', 'switch_gn', 'switch_gr', 'handbrake', 'switch_retard'], c: ['hand', 'range', 'retard', 'engine'] },
    doors: { n: ['switch_door', 'switch_door2', 'switch_kneel', 'switch_stop', 'switch_lock', 'switch_announce', 'switch_inlight'], c: ['door', 'door2', 'kneel', 'stop', 'lock', 'announce', 'inlight'] }, keys: { n: ['hazard', 'switch_start', 'switch_window_l', 'switch_window_r', 'switch_lock'], c: ['haz', 'belt', 'engine', 'winL', 'winR', 'lock', 'glove', 'visL'] },
    mirL: { n: ['mirror_left'], m: 0, c: ['m.out', 'm.in', 'm.up', 'm.down', 'm.zero', 'mheat'] }, mirM: { n: ['mirror_mid'], m: 2, c: ['m.out', 'm.in', 'm.up', 'm.down', 'm.zero'] }, mirR: { n: ['mirror_right'], m: 1, c: ['m.in', 'm.out', 'm.up', 'm.down', 'm.zero', 'mheat'] }
  };
  function live() { return !!(H && D && G && D.mode !== 'exam' && D.mode !== 'demo' && !D.tour && !D.rep && !D.ctl && !D.prep); }
  function seated() { return G.cam === 'driver' && G.has().cockpit; }
  function nodes(k) { var l = G.names(); return PART[k].n.filter(function (n) { return l.indexOf(n) >= 0 && !(n === 'selector' && !D.v.auto || n === 'lever_manual' && D.v.auto || n === 'lever_range' && !D.v.low4); }); }
  function parts() { return Object.keys(PART).filter(function (k) { return nodes(k).length && !(k === 'doors' && !D.v.dnr) && !(k === 'keys' && D.v.dnr); }); }
  function base() { return D.v.id === 'auto' ? 'car' : D.v.id.replace(/^(jeep|hatch|pickup)A$/, '$1'); }

  /* ---- one control: {t name, s state, on, n parts of the model, go} ---- */
  function control(id) {
    var s = D.r.s, C = D.cab, ctl = P.T().ctl, on = function (b) { return b ? T.on : T.off; }, one = function (t, st, lit, n, go) { return { id: id, t: t, s: st, on: !!lit, n: [].concat(n), go: go }; }, m = id.slice(0, 2) === 'm.' && PART[B.k].m;
    if (id.slice(0, 2) === 'm.') { if (m == null || m === false) return null; var q = id.slice(2), z = G.set_ && G.set_[m] || [0, 0]; return one(T[q], q === 'zero' ? z[0] || z[1] ? T.set : T.usual : '', 0, PART[B.k].n, function () { aim(m, q); }); }
    if (id.slice(0, 2) === 'r.') { var R = Radio.state(), ks = DB.keysOf(D.v); if (!ks || !ks.wheel) return null; return one(T[id], /up|down/.test(id) ? [0, 0, 0].map(function () { return String(Math.round((R.mute ? 0 : R.vol) * 20)); }) : '', 0, 'steering', function () { act(id); }); }
    if (id === 'left' || id === 'right') return one(ctl[id], on(s[id]), s[id], id === 'left' ? 'stalk_left' : 'stalk_left', function () { P.press(id); });
    if (id === 'haz') return one(ctl.haz, on(s.haz), s.haz, 'hazard', function () { P.press('haz'); }); if (id === 'belt') return one(ctl.belt, on(s.belt), s.belt, ['belt', 'belt_off'], function () { P.press('belt'); }); if (id === 'hand') return one(ctl.hand, on(s.hand), s.hand, 'handbrake', function () { P.press('hand'); });
    if (id === 'engine') return one(ctl.engine, on(s.on), s.on, 'switch_start', function () { P.press('engine'); }); if (id === 'horn') return one(ctl.horn, T.press, 0, 'horn_pad', function () { P.press('horn'); });
    if (id === 'light' && !CB.has(D.v, 'light')) return one(ctl.lights, on(D.lights), D.lights, 'stalk_left', function () { P.press('lights'); });
    if ((id === 'high' || id === 'wash') && !D.v.dnr) return one(T[id], id === 'high' ? on(C.high) : C.wash > 0 ? T.on : T.press, C[id], id === 'high' ? 'stalk_left' : 'stalk_right', function () { work(id); });
    if (!CB.has(D.v, id)) return null; return one(CB.S[id].t, CB.word(C, id), C[id] && id !== 'temp', CB.S[id].p, function () { P.knob(id); });
  }
  function controls() { return (PART[B.k].c || []).map(control).filter(Boolean); }
  /* the glass of a mirror: a little at a time, and not further than such a glass really turns. Kept for each vehicle */
  function aim(m, q) {
    var z = (G.set_ || (G.set_ = []))[m] || [0, 0], c = function (v) { return Math.round(Math.max(-0.24, Math.min(0.24, v)) * 1000) / 1000; }, side = m === 0 ? -1 : 1; if (q === 'zero') z = [0, 0]; else if (q === 'in' || q === 'out') z = [c(z[0] + (q === 'out' ? 0.03 : -0.03) * side), z[1]]; else z = [z[0], c(z[1] + (q === 'up' ? 0.03 : -0.03))];
    G.set_[m] = z; DB.opt.mir[base()] = [0, 1, 2].map(function (i) { return G.set_[i] || [0, 0]; }); DB.keep(); P.E.fx('click');
  }
  /* a switch that only the screen or the close-up has, or a knob: returns 'ok' or why not */
  function work(k, to) {
    var r, own = { deg: 1, fan: 1, ac: 1, defrost: 1, dir: 1, rec: 1, auto: 1, rdef: 1, high: 1, wash: 1 }; if (!own[k] || D.v.dnr && (k === 'high' || k === 'wash')) { P.knob(k); return 'ok'; } r = CB.set(D.cab, k, D.r.s, D.v, to); if (r !== 'ok') P.why(r); else used(k); if (r === 'ok') P.E.fx(k === 'wash' ? 'wipe' : 'click'); P.list(); return r;
  }

  /* ---- what the screen shows ---- */
  function lang() { return P.E.opt.lang || S.lang; }
  function slope(s) { var f = D.r.c.world && D.r.c.world.H, c = Math.cos(s.h), n = Math.sin(s.h), v = D.v; if (!f) return { pitch: Math.atan(s.up || 0), roll: 0, alt: null }; var b = v.wb, w = v.W / 2, mx = s.x + c * b / 2, my = s.y + n * b / 2; return { pitch: Math.atan((f(s.x + c * b, s.y + n * b) - f(s.x, s.y)) / b), roll: Math.atan((f(mx - n * w, my + c * w) - f(mx + n * w, my - c * w)) / v.W), alt: null }; }
  function context(s) {
    var r = D.r, m = r.m, n = D.nav, F = window.FuelView.probe().T, E = D.eng || {}, l = lang(), i = { rw: 0, en: 1, fr: 2 }[l], W = r.c.world, job = D.mis || D.job, lit = D.lights || D.cab.light === 2, tr = D.trip_ || (D.trip_ = { o: s.odo || 0, t: r.t }); if (F && F.D !== D) F = null;
    X = { s: s, v: D.v, C: D.cab, E: E, W: W, A: function (x) { return x[i]; }, lang: l, nav: n, step: D.way_, left: n ? Math.max(0, n.len - (n.f ? n.f.s : 0)) : 0, flag: n ? P.flag(n) : null, to: n ? P.pname(n.to) : '', toId: n && n.to.id, pins: W ? P.pins() : null, road: m.name && !m.off ? m.name : '', lim: m.lim && !m.off && !D.nolim ? m.lim : 0, kmh: V.kmh(s), rpm: V.rpm(s), fuel: F ? { l: F.show, range: F.show / window.Fuel.cons(F) * 100000, cons: window.Fuel.cons(F) } : null, out: DB.outside(D.wx), trip: (s.odo || 0) - tr.o, time: r.t - tr.t, odo: (DB.opt.odo[base()] || 0) + (s.odo || 0) - (D.odo0 || 0), volts: DB.volts(s, D.cab, lit), slope: slope(s), near: D.near, warn: warn(s),
      places: function () { return window.Route.PLACES.concat(window.FuelView.pins().map(function (p) { return window.FuelView.place(p.id); })).filter(Boolean).map(function (p) { return { id: p.id, t: p.s || p.t[i], d: Math.hypot(p.x - s.x, p.y - s.y) }; }).sort(function (a, b) { return a.d - b.d; }); },
      go: function (id) { if (job) { P.toast(A(T.job), 'is-mid', 'way'); return false; } if (!P.to(id)) { P.toast(A(T.noway), 'is-mid', 'way'); return false; } return true; }, end: function () { if (job) return P.toast(A(T.job), 'is-mid', 'way'); P.navEnd(); }, say: function () { if (DB.opt.say) P.navsay(); }, ground: ground, knob: work, sound: function (k) { P.E.fx(k); }, add: function () { leave(); P.radio(); }, trip0: function () { D.trip_ = { o: s.odo || 0, t: D.r.t }; }, lng: function () { P.E.set('lang', { rw: 'en', en: 'fr', fr: 'rw' }[l]); } };
    /* an honest guess: three quarters of the limit, as the town allows, and the seconds lost at each turn */
    X.eta = n ? X.left / ((X.lim || 50) / 3.6 * 0.75) + 6 : 0; return X;
  }
  function warn(s) { var k = window.CareerView.tank(); return DB.warnings({ s: s, v: D.v, C: D.cab, E: D.eng, lights: D.lights || D.cab.light === 2, dark: /night|dusk/.test(D.wx), cond: k ? k.cond : null }); }
  /* on a ground without streets the map page shows the ground, as the middle screen always did */
  function ground(cv) { var q = H.gc || (H.gc = window.Cockpit.canvas(512, 340)); P.ground(q); var c = cv.getContext('2d'); c.fillStyle = '#0a1a33'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(q, 0, 0, cv.width, cv.height); }

  /* ---- in the drive ---- */
  function begin(d, g) {
    end(); D = d; G = g; H = DB.of(D.v) ? HU.make(D.v) : null; B = null; G.focus = null; G.fz = null; G.rear = null; if (!H || D.mode === 'exam' || D.mode === 'demo') return; H.cv = window.Cockpit.canvas(1024, 512); D.cab.unit = 1; D.cab.out = DB.outside(D.wx); G.set_ = (DB.opt.mir[base()] || []).slice(); if (window.Radio) Radio.ready(A);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ac-dashb'; b.dataset.x = 'dash'; b.hidden = true; b.innerHTML = P.ic('dash') + '<span>' + A(T.dash) + '</span>'; b.setAttribute('aria-label', A(T.dash)); $('.ac-stage').appendChild(b);
    b = document.createElement('div'); b.className = 'ac-dv'; b.hidden = true; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', A(T.dash)); D.el.appendChild(b); b.addEventListener('click', bar); b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    var el = D.el, mv = function (e) { move(e); }, up = function (e) { lift(e); }; el.addEventListener('pointermove', mv, true); el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true); TOUCH = {};
  }
  function end() { if (D && H) { odo(); DB.keep(); } D = G = H = X = B = null; if (window.DashLearn) DashLearn.stop(); }
  function odo() { var s = D.r && D.r.s; if (!s || !H || !H.cv) return; var o = s.odo || 0; if (D.odo0 == null || o < D.odo0) D.odo0 = 0; DB.opt.odo[base()] = (DB.opt.odo[base()] || 0) + o - D.odo0; D.odo0 = o; }
  /* once a picture, before it is drawn */
  function tick(s, dt) {
    if (!H) return; var l = live(), b = $('.ac-dashb'), R = s.gear === 'R', can = l && seated() && !D.hold; if (!l) { if (B) leave(1); G.rear = null; if (b) b.hidden = true; return; }
    if (D.want && can && !D.load && D.r.t > 0.2) { D.want = 0; if (enter('screen') && window.DashLearn) { DashLearn.menu(); paint(1); } }
    D.cab.out = DB.outside(D.wx); if (!D.eng) D.eng = { fuel: 0.62, temp: 24 }; DB.air(D.eng, s, D.hold ? 0 : dt); if (!(D.time - D.odoT < 20)) { D.odoT = D.time; odo(); DB.keep(); }
    b.hidden = !!B || !can || Math.abs(G.yaw) > 0.9; b.classList.toggle('is-off', !may(s)); H.v = D.v; HU.step(H, X || context(s)); G.rear = seated() ? HU.camera(H) : null;
    /* the sensors in the rear bumper look only in R, ten times a second; the beeps follow the nearest thing */
    if (R && s.on && H.P.sens) { if (!(D.time - D.nearT < 0.1)) { D.nearT = D.time; D.near = DB.behind(D.r, D.v); } var n = D.near.reduce(function (a, q) { return q == null ? a : a == null ? q : Math.min(a, q); }, null), g = DB.opt.park && !D.hold ? DB.beeps(n, D.v) : null; D.bip = (D.bip || 0) - dt; if (g != null && D.bip <= 0) { P.E.fx('park'); D.bip = Math.max(0.09, g); } } else D.near = null;
    if (D.cab.haze > 0.3 && !D.hazed && !B && s.on) { D.hazed = 1; P.toast(A(T.hazy), 'is-mid', 'rain'); } if (D.cab.haze < 0.03) D.hazed = 0;
    if (B) { if (!seated() || D.hold && !$('.ac-over').hidden || R && s.v < -5 || !R && (Math.abs(s.v) > 1.4 || s.on && s.gas > 0.12 && (D.v.auto ? s.gear === 'D' : s.gear && s.gear !== 'R'))) leave(); else { if (R && D.was_ !== 'R' && !/^mir/.test(B.k)) enter('screen'); paint(); } } D.was_ = s.gear; if (window.DashLearn) DashLearn.tick(D, H, G, dt);
  }
  /* true: the picture of the screen was made here; false: the screen of the examination (cockpit.js) is to be drawn */
  function screen(s) { if (!live() || !H.cv) return false; var near = B && B.k === 'screen', gap = near ? 0.09 : H.show === 'nav' ? 0.2 : H.show === 'cam' ? 0.12 : 0.35; if (D.time - H.dt < gap && !H.now) return true; var dt = H.dt ? D.time - H.dt : 0; H.dt = D.time || 0.001; H.now = 0; HU.draw(H, H.cv, context(s), dt); G.screen(H.cv); if (D.v.id === 'car' || D.v.id === 'auto' || H.P.fitted) { var w = H.P.fitted ? 'radio' : 'clim'; HU.small(H.sc || (H.sc = window.Cockpit.canvas(256, 60)), w, X); G.panel(w + '_face', H.sc); } return true; }
  /* the foot on the brake while somebody works at the dashboard: academy.js asks at every step */
  function holds(s) { return !!B && s.gear !== 'R'; }

  /* ---- the close-up ---- */
  function may(s) { return Math.abs(s.v) < (s.gear === 'R' ? 3 : 0.5); }
  function enter(k) {
    if (!live()) return false; var s = D.r.s; if (!may(s)) { P.toast(A(T.stop), 'is-mid', 'hand'); return false; } if (G.cam !== 'driver') P.view('driver'); if (!G.has().cockpit) return false; var l = parts(); if (l.indexOf(k) < 0) k = l.indexOf('screen') >= 0 ? 'screen' : l[0]; if (!k) return false;
    var first = !B; B = { k: k, i: -1, l: B && B.l }; D.keep = false; G.yaw = G.pitch = 0; G.near = 1; G.focus = nodes(k); D.seen_ = D.seen_ || {}; D.seen_[k] = 1; H.sel = -1; D.el.classList.add('is-dash'); $('.ac-dv').hidden = false; P.shut(); G.hot(null); D.ht = -1; paint(1); if (first) P.E.fx('click'); return true;
  }
  function leave(quiet) { if (!B) return; B = null; G.focus = null; G.yaw = G.pitch = 0; G.near = 1; G.room = null; G.hot(null); H.sel = -1; D.el.classList.remove('is-dash', 'is-rev'); var b = $('.ac-dv'); b.hidden = true; b.innerHTML = ''; D.ht = -1; if (!quiet) hint(); }
  /* an exercise goes on while the vehicle is driven: its step stands where the instructions stand */
  function hint() { var q = window.DashLearn && DashLearn.line(); if (q && !B && D) P.small('note.dash', A(q)); }
  function turn(d) { var l = parts(), i = l.indexOf(B.k); enter(l[(i + d + l.length) % l.length]); }
  function pick(i) { var l = controls(); if (!l.length) return; B.i = (i + l.length) % l.length; G.hot(l[B.i].n); paint(1); var b = $('.ac-dv [data-i="' + B.i + '"]'); if (b) b.focus({ preventScroll: true }); }
  function fire(i) { var c = controls()[i]; if (!c) return; B.i = i; G.hot(c.n); c.go(); setTimeout(function () { if (B) paint(1); }, 30); }
  function paint(now) {
    if (!now && D.time - B.t < 0.15) return; B.t = D.time; var s = D.r.s, rev = s.gear === 'R'; D.el.classList.toggle('is-rev', rev); var l = controls(), w = warn(s), L = window.DashLearn, info = B.k === 'dials' ? w.length ? w.slice(0, 3).map(function (q) { return '<b class="' + (q.red ? 'is-red' : '') + '">' + A(q.t) + '</b>'; }).join('') : '<b class="is-ok">' + A(T.ok) + '</b>' : B.k === 'gear' ? '<b>' + (s.gear === 0 ? 'N' : s.gear) + (s.rng ? ' 4L' : '') + '</b>' : '';
    var h = '<div class="dv-row"><button type="button" class="dv-road" data-d="road">' + P.ic('road') + '<span>' + A(T.road) + '</span></button><div class="dv-parts" role="tablist">' + parts().map(function (k) { return '<button type="button" role="tab" data-d="part" data-k="' + k + '" aria-selected="' + (k === B.k) + '">' + A(T[k]) + '</button>'; }).join('') + '</div>' + (L ? '<button type="button" class="dv-learn" data-d="learn" aria-pressed="' + !!L.on() + '">' + P.ic('book') + '<span>' + A(T.learn) + '</span></button>' : '') + '</div>' +
      (l.length || info ? '<div class="dv-ctl">' + info + l.map(function (c, i) { return '<button type="button" data-d="do" data-i="' + i + '" aria-pressed="' + c.on + '" class="' + (c.on ? 'is-on' : '') + (i === B.i ? ' is-at' : '') + '"><span>' + A(c.t) + '</span>' + (c.s ? '<small>' + A(c.s) + '</small>' : '') + '</button>'; }).join('') + '</div>' : '') + (L ? L.html(A) : '');
    var b = $('.ac-dv'); if (h !== B.h) { var q = b.querySelector('.dv-parts'), x = q ? q.scrollLeft : 0, f = document.activeElement && b.contains(document.activeElement) ? document.activeElement.dataset : null; f = f && { d: f.d, k: f.k, i: f.i }; B.h = h; b.innerHTML = h; q = b.querySelector('.dv-parts'); q.scrollLeft = x; var on = q.querySelector('[aria-selected="true"]'); if (on && (on.offsetLeft < q.scrollLeft || on.offsetLeft + on.offsetWidth > q.scrollLeft + q.clientWidth)) q.scrollLeft = on.offsetLeft - 40; if (f && f.d) { var z = b.querySelector('[data-d="' + f.d + '"]' + (f.k ? '[data-k="' + f.k + '"]' : '') + (f.i != null ? '[data-i="' + f.i + '"]' : '')); if (z) z.focus({ preventScroll: true }); } }
    /* what the buttons cover at the edges: the part is shown in the free place between them */
    var r = G.r, up = innerHeight > innerWidth, t = b.getBoundingClientRect().bottom - r.top + 4, e = $('.ac-clu').getBoundingClientRect(), d = $('.ac-drive').getBoundingClientRect(), o = $('.ac-tools').getBoundingClientRect(); if (up) G.room = { l: 0, r: 0, t: t, b: rev ? 118 : 0 }; else G.room = { l: 0, r: 0, t: t, b: Math.max(0, r.bottom - Math.min(e.top, d.top)) * (r.height < 520 ? 0 : 1) }; if (!up && r.height < 520) { var c = [e, d, o].filter(function (q) { return q.width; }); G.room.l = Math.max(0, Math.max.apply(null, c.filter(function (q) { return q.left + q.width / 2 < r.width / 2; }).map(function (q) { return q.right; }).concat(0)) - r.left + 6); G.room.r = Math.max(0, r.right - Math.min.apply(null, c.filter(function (q) { return q.left + q.width / 2 >= r.width / 2; }).map(function (q) { return q.left; }).concat(r.right)) + 6); }
  }
  function bar(e) { var b = e.target.closest('button'), q = b && b.dataset; if (!q || !B) return; e.stopPropagation(); if (q.d === 'road') leave(); else if (q.d === 'part') enter(q.k); else if (q.d === 'do') fire(+q.i); else if (q.d === 'learn') { DashLearn.menu(); paint(1); } else if (q.d === 'ex') { DashLearn.start(q.k, D, H, G); paint(1); } else if (q.d === 'exno') { DashLearn.stop(); paint(1); } }

  /* ---- fingers and the mouse on the glass ---- */
  var TOUCH = {};
  function tall() { var a = G.screenAt(0, 0), b = G.screenAt(0, 126 / 576); return a && b ? Math.abs(b[1] - a[1]) : 0; }
  function direct() { return B ? B.k === 'screen' : tall() >= 30; }
  function at(e) { return G.touch(e.clientX - G.r.left, e.clientY - G.r.top); }
  function down(e) {
    if (!live() || !seated() || D.hold || !direct() || Math.abs(G.yaw) > 0.9 && !B) return false; var q = at(e); if (!q || q[0] < 0 || q[1] < 0 || q[0] > 1 || q[1] > 1) return false; if (!B && P.pick(e.clientX - G.r.left, e.clientY - G.r.top) !== 'screen') return false;
    var b = HU.hit(H, q[0], q[1]); if (b) H.flash = { id: b.id, t: H.t }; H.now = 1; TOUCH[e.pointerId] = { b: b, q: q, map: !b && HU.onMap(H, q[0], q[1]), m: 0 }; H.sel = -1; return true;
  }
  function move(e) { var t = TOUCH[e.pointerId]; if (!t) return; e.stopPropagation(); var q = at(e), ids = Object.keys(TOUCH); if (!q || !t.map) return; if (ids.length > 1) { var o = TOUCH[ids.find(function (i) { return i !== String(e.pointerId); })], a = Math.hypot(t.q[0] - o.q[0], t.q[1] - o.q[1]), b = Math.hypot(q[0] - o.q[0], q[1] - o.q[1]); if (o.map && a > 0.03 && b > 0.03) HU.zoom(H, b / a); } else if (Math.hypot(q[0] - t.q[0], q[1] - t.q[1]) > 0.004) HU.drag(H, X, q[0] - t.q[0], q[1] - t.q[1]); t.q = q; H.now = 1; }
  function lift(e) { var t = TOUCH[e.pointerId]; if (!t) return; delete TOUCH[e.pointerId]; if (!live()) return; e.stopPropagation(); if (e.type !== 'pointerup' || !t.b) return; var q = at(e), b = q && HU.hit(H, q[0], q[1]); if (b && b.id === t.b.id) act(b.id); }
  function act(id) { var r = H.regs.find(function (q) { return q.id === id; }); BUSY = 1; try { HU.press(H, id, context(D.r.s)); } finally { BUSY = 0; } H.now = 1; if (r && (!B || B.k === 'screen')) { var u = (r.x + r.w / 2) / 1024, v = (r.y + r.h / 2) / 576; told(id, 'screen', [u, v]); } else told(id, B && B.k === 'wheel' ? 'steering' : 'screen', null); }
  /* who wants to know that a control was used (the hands of the driver): DashView.heed(function (e) {}) with e = { id, node, at: [x, y, z] in the space of the cockpit or null, uv: place on the touch screen or null }. Each use is told once, after it has worked */
  var HEED = [], BUSY = 0, NODE = { left: 'stalk_left', right: 'stalk_left', lights: 'stalk_left', high: 'stalk_left', wash: 'stalk_right', wiper: 'stalk_right', haz: 'hazard', belt: 'belt', hand: 'handbrake', horn: 'horn_pad', engine: 'switch_start' };
  function told(id, node, uv) { if (!G || !HEED.length) return; var e = { id: id, node: node, at: uv ? G.placeOn(uv[0], uv[1]) : node ? G.place(node) : null, uv: uv }; HEED.forEach(function (f) { f(e); }); }
  function used(id) { if (BUSY || !G || !HEED.length) return; var l = G.names(), p = CB.S[id] && [].concat(CB.S[id].p) || [], n = p.concat('switch_' + id, NODE[id] || []).find(function (q) { return l.indexOf(q) >= 0; }); told(id, n || null, null); }
  /* a tap on a screen that is too small to hit its buttons: come closer */
  function small(x, y) {
    var k = B && DB.keysOf(D.v), l, id = null; if (!k) return null; if (B.k === 'wheel' && k.wheel) id = G.spot(x, y, 'steering', k.wheel.map(function (q) { return [q[0], q[1], q[2], q[4] || 0.0085, q[3]]; })); if (!id && k.at) id = G.spot(x, y, 'cab_dash', k.at.map(function (q) { return [q[0], q[1], q[2], q[4] || 0.0115, q[3]]; }));
    if (!id && k.flat && (l = G.touch(x, y, 1))) { var a = (l[0] - 0.5) * 0.19, b = (0.5 - l[1]) * 0.11, best = 1; k.flat.forEach(function (q) { var d = Math.max(Math.abs(a - q[0]) / (q[3] || 0.0145), Math.abs(b - q[1]) / (q[3] || 0.0115)); if (d < best) { best = d; id = q[2]; } }); } return id;
  }
  function tap(n, x, y) { if (!live() || !n) return false; var q = small(x, y); if (q) { act(q); var t = HU.told(H, q, X); P.toast(t[0] + (t[1] ? ': ' + t[1] : ''), 'is-ok'); return true; } if (n === 'screen') { enter('screen'); return true; } if (!B) return false; if (/^cluster/.test(n)) { enter('dials'); return true; } var m = { mirror_left: 'mirL', mirror_mid: 'mirM', mirror_right: 'mirR' }[n.replace(/_(housing|trim)$/, '')]; if (m) { enter(m); return true; } if (n === 'steering') { enter('wheel'); return true; } return false; }
  function wheel(e) { if (!live() || !seated() || !direct()) return false; var q = at(e); if (!q || !HU.onMap(H, q[0], q[1])) return false; HU.zoom(H, e.deltaY < 0 ? 1.18 : 1 / 1.18); H.now = 1; return true; }
  /* ---- keys ---- 9 opens it. Inside: Tab and the arrows choose, Enter presses, Escape goes back to the road. In R the arrows drive the vehicle, as always */
  function key(e, k) {
    if (!live()) return false; var inBar = e.target.closest && e.target.closest('.ac-dv'), ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!B) { if (e.key !== '9' || e.repeat) return false; e.preventDefault(); enter('screen'); return true; }
    if (e.key === '9' || e.key === 'Escape') { e.preventDefault(); if (!e.repeat) leave(); return true; } if (e.key === '[' || e.key === ']' || e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); turn(e.key === ']' || e.key === 'PageDown' ? 1 : -1); return true; }
    if (e.key === 'Enter' || e.key === ' ' && inBar) { if (inBar) { e.stopPropagation(); return true; } e.preventDefault(); if (B.k === 'screen' && H.regs[H.sel]) act(H.regs[H.sel].id); else if (B.i >= 0) fire(B.i); return true; }
    if (e.key === 'Tab') { if (B.k === 'screen' && !inBar) { e.preventDefault(); HU.tab(H, e.shiftKey ? -1 : 1); H.now = 1; } return true; } if (ar && D.r.s.gear !== 'R') { e.preventDefault(); if (B.k === 'screen') { HU.move(H, ar[0], ar[1]); H.now = 1; } else pick(B.i + (ar[0] || ar[1])); return true; } return false;
  }
  window.DashView = { wire: function (p) { P = p; }, begin: begin, end: end, tick: tick, screen: screen, holds: holds, on: function () { return !!B; }, part: function () { return B && B.k; }, enter: enter, leave: leave, down: down, tap: tap, wheel: wheel, key: key, head: function () { return H; }, drive: function () { return D; }, used: used, heed: function (f) { HEED.push(f); return function () { HEED = HEED.filter(function (q) { return q !== f; }); }; }, fresh: function () { if (B) paint(1); else hint(); }, say: function (k) { P.E.fx(k); }, told: function (a, b) { if (!B) P.toast(A(a) + ': ' + A(b), 'is-ok'); }, hint: hint, act: act, fire: fire, controls: function () { return B ? controls() : []; }, small: small, parts: parts };
})();
