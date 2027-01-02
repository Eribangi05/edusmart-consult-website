/* transit-view.js: public transport as the learner sees it: the page with the missions, what stands on the screen during a trip (next stop, seats taken, the door), what is said, and the report.
   The rules are in transit.js, the stations in terminal.js; the drive itself is the ordinary one of academy.js (D). Nothing on the screen is made up: every number is read from the trip.
     TransitView.wire(LEND)   the helpers of academy.js      .load()  data/transit.json      .page()  .tile()  .start(id)
     .dice(D) .off(W, D)      weather, traffic and where the bus stands   .begin(D)  once for each drive   .tick(r)  every 1/60 s   .nav(D)  true inside a station, where no road leads the way
     .press(v)                the buttons of its cards */
(function () {
  'use strict';
  var P = null, TR = window.Transit, TM = window.Terminal, WAIT = null, LIVE = {}, T = null, B = null;      /* LIVE: the life of the stations that are near; T: the trip; B: what belongs to this drive */
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (s) { return P.D() && P.D().el.querySelector(s); };
  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  function load() { return WAIT || (WAIT = fetch(window.AMG_DATA('transit')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { TR.use(j); }).catch(function (e) { WAIT = null; throw e; })); }
  function best(id) { var x = (sess().sims || {})['_d_bus_' + id]; return x && x.best ? x.best[0] : null; }
  function level() { return P.E.opt.q === 'auto' || !P.E.opt.q ? (window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'low' : 'balanced') : P.E.opt.q; }

  /* ---------- the page ---------- */
  function tile(t) { var d = TR.data(), n = d ? d.missions.filter(function (m) { return best(m.id) != null; }).length : 0; return t('bus', 'bus', L('Gutwara abagenzi', 'Public transport', 'Transport public'), d ? n + ' / ' + d.missions.length + ' ' + L('zakozwe', 'driven', 'effectués') : L('Bisi n’abagenzi', 'Buses and passengers', 'Bus et passagers')); }
  function badge(c) { return '<span class="tr-co" style="--a:' + c.band + ';--b:' + c.trim + '"><b>' + c.short + '</b></span>'; }
  function page() {
    var d = TR.data(); if (!d) return '<section class="card"><p>' + L('Birimo gufunguka...', 'Loading...', 'Chargement...') + '</p></section>';
    return '<ul class="mis-l tr-l">' + d.missions.map(function (m) { var c = TR.company(m.company), r = TR.route(m.route), b = best(m.id); return '<li><button type="button" class="mis-c" ' + act('academy', 'bus', m.id) + '><i>' + m.n + '</i><span><b>' + A(m.t) + '</b><small>' + A(m.d) + '</small><small class="mis-m"><span>' + c.name + '</span><span>' + A(r.t) + '</span><span>' + seats(m) + ' ' + L('imyanya', 'seats', 'places') + '</span><span>' + m.min + ' min</span>' + (b != null ? '<span>' + L('byiza kurusha', 'best', 'meilleur') + ' <b>' + b + '</b></span>' : '') + '</small></span>' + badge(c) + '</button></li>'; }).join('') + '</ul>' +
      '<section class="card"><h2>' + L('Amategeko y’uyu mwitozo', 'The rules of this training', 'Les règles de cet entraînement') + '</h2><ul class="gm-l"><li>' + L('Urugi rufungurwa bisi ihagaze gusa.', 'The door opens only when the bus stands still.', 'La porte ne s’ouvre qu’à l’arrêt.') + '</li><li>' + L('Bisi ihaguruka imyanya yose yicawe, abantu bose bicaye kandi urugi rufunze.', 'The bus leaves when every seat is taken, everybody sits and the door is closed.', 'Le bus part quand toutes les places sont prises, que chacun est assis et que la porte est fermée.') + '</li><li>' + L('Nta wurenza imyanya ihari.', 'Nobody rides above the number of seats.', 'Personne au-delà du nombre de places.') + '</li><li>' + L('Twara buhoro: feri ikomeye n’ikona ryihuta bibabaza abagenzi.', 'Drive gently: hard braking and fast bends trouble the passengers.', 'Conduisez en douceur : freinages et virages brusques gênent les passagers.') + '</li></ul><p class="muted">' + L('Kuzura mbere yo guhaguruka ni itegeko ry’uyu mwitozo. Mu Mujyi wa Kigali bisi zigendera ku gihe cyagenwe.', 'Filling up before leaving is a rule of this training. City buses in Kigali now leave by a timetable.', 'Partir plein est une règle de cet entraînement. À Kigali, les bus urbains partent désormais à heure fixe.') + '</p></section>' +
      '<section class="card"><h2>' + L('Ibigo', 'Companies', 'Compagnies') + '</h2>' + d.companies.map(function (c) { return '<p class="tr-cp">' + badge(c) + '<span><b>' + c.name + '</b><small>' + c.fleet.map(function (k) { return L('Koasteri', 'Coaster', 'Coaster') + ', ' + TR.plan(k).n + ' ' + L('imyanya', 'seats', 'places'); }).join(' · ') + '</small></span></p>'; }).join('') + '<p class="muted">' + L('Ni amazina y’umwitozo, si ibigo bya nyabyo. Ahantu sitasiyo n’ibyapa biri havuye ku ikarita; imyanya yo guhagararamo n’ibihe ni ibyo twahimbye.', 'Training names, not real operators. The places of the stations and stops come from the open map; bays and times are made up.', 'Noms d’entraînement, pas de vraies compagnies. L’emplacement des gares et arrêts vient de la carte ; quais et horaires sont inventés.') + '</p></section>' +
      '<section class="card"><h2>' + L('Ibiri gukorwa', 'Still being built', 'En préparation') + '</h2><ul class="gm-l">' + (d.soon || []).map(function (q) { return '<li><b>' + A(q.t) + '</b>: ' + A(q.d) + '</li>'; }).join('') + '</ul></section>';
  }
  function seats(m) { return Math.min(TR.plan(m.bus).n, m.cap || 99); }

  /* ---------- a trip begins ---------- */
  function start(id) {
    var m = TR.mission(id); if (!m) return; var b = TM.bay(m.bay), e = TM.bay(m.to), S = TR.station(e.S.id), g = e.S.gate;
    P.open({ cat: 'D', list: ['free-map'], mode: 'free', from: { x: b.x, y: b.y, h: b.h, pose: { x: b.x, y: b.y, h: b.h } }, to: { id: 'bus-' + e.S.id, x: g[0], y: g[1], t: S.t }, bus: { m: m, bay: b, end: e } });
  }
  function dice(D) { D.wx = D.bus.m.wx || 'day'; D.traf = D.bus.m.traf || 1; D.today = ''; }
  /* where the bus stands, and the way from the gate of its station */
  function off(W, D) { var q = D.bus, S = q.bay.S, h = S.id === 'nyabugogo' ? Math.atan2(12.9, -32.3) : S.a, g = S.gate; D.way = TM.lead(window.Route.plan(W, { x: S.id === 'nyabugogo' ? g[0] - 4 : q.bay.x, y: S.id === 'nyabugogo' ? g[1] + 1.6 : q.bay.y, h: h }, D.to), q.end); return D.from; }
  /* a new way after a wrong turn ends in the bay too */
  function again(D, r) { return D.bus ? TM.lead(r, D.bus.end) : r; }
  /* a stop beside the road the bus really takes: its kerb, its direction, and where people stand */
  function stopAt(W, way, q) {
    var l = way.pts, b = null, bd = 1e9; l.forEach(function (p, i) { var d = hyp(p[0] - q.at[0], p[1] - q.at[1]); if (d < bd) { bd = d; b = i; } }); var a = l[Math.max(0, b - 1)], c = l[Math.min(l.length - 1, b + 1)], h = Math.atan2(c[1] - a[1], c[0] - a[0]), N = W.nearest(l[b][0], l[b][1], h, function (e) { return !e.out; }); if (!N || bd > 60) return null;
    var k = Math.cos(h - N.h) >= 0 ? 1 : -1, w = N.e.w / 2, P_ = function (ds, d) { var p = W.on(N.e, Math.max(1, Math.min(N.e.L - 1, N.s + ds * k)), k * d); return { x: p.x, y: p.y, h: p.h + (k < 0 ? Math.PI : 0) }; }, o = P_(0, w + 0.9), wait = [];
    for (var i = 0; i < 5; i++) { var z = P_(-1.2 - i * 0.9, w + 1.35 + (i % 2) * 0.7); wait.push({ x: z.x, y: z.y, h: z.h - Math.PI / 2 + (i % 3 - 1) * 0.5 }); }
    return { id: q.id, t: q.t, src: q.src, x: o.x, y: o.y, h: o.h, at: l[b][2], wait: wait };
  }
  function begin(D) {
    T = null; LIVE = {}; B = { D: D, lv: level(), fast: 0, acc: 0 }; if (!D.r.c.world || !TR.data()) return; D.r.c.more = more; G_(D, null); if (!D.bus) return;
    var W = D.r.c.world, q = D.bus, m = q.m, R = TR.route(m.route), stops = R.stops.map(function (id) { return stopAt(W, D.way, TR.stop(id)); }).filter(Boolean).sort(function (a, b) { return a.at - b.at; }), e = q.end, k = e.S.side || 1, d = TM.on(e.S, e.u + 3, e.row.kerb - k * 0.7), St = TR.station(e.S.id), late = TM.on(q.bay.S, 2.2, -9);
    stops.push({ id: 'end', t: St.t, x: d[0], y: d[1], h: e.h, at: D.way.len, last: 1 });
    T = TR.begin({ mission: m, W: W, way: D.way, spots: TM.spots(q.bay, TR.plan(m.bus).n, Math.random), stops: stops, lateAt: m.late && q.bay.S.id === 'nyabugogo' ? late : null, out: function (p) { return TM.leave(e.S, p, Math.random); } });
    T.g = TM.foot(q.bay.dx, q.bay.dy) - TM.lift(q.bay.x, q.bay.y) - 0.03; B.end = e; G_(D, { model: 'pt-coaster', door: 0, fold: T.fold, co: T.co, to: A(St.t).toUpperCase().replace(/^GARE YA |^GARE ROUTIÈRE DE /, '').replace(/ BUS STATION$/, '') }); D.nowalls = 0; panel(D); brief();
  }
  function G_(D, b) { if (P.G()) P.G().bus = b; }

  /* ---------- the card before the trip ---------- */
  function brief() {
    var D = P.D(), m = T.m, R = T.R, c = T.co; P.over(P.card(A(m.t), '<div class="tr-br">' + badge(c) + '<div><b>' + c.name + '</b><small>' + A(R.t) + ' · ' + (D.way.len / 1000).toFixed(1) + ' km</small></div></div><ol class="tr-st">' + T.stops.map(function (q) { return '<li' + (q.last ? ' class="is-end"' : '') + '>' + A(q.t) + '</li>'; }).join('') + '</ol><p>' + L('Fungura urugi. Abagenzi ' + T.need + ' barinjira bakicara, hanyuma urufunge uhaguruke.', 'Open the door. ' + T.need + ' passengers get in and sit down, then close it and leave.', 'Ouvrez la porte. ' + T.need + ' passagers montent et s’assoient, puis fermez et partez.') + '</p>',
      [['bus', L('Garuka', 'Back', 'Retour'), 'ghost'], ['resume', '▶ ' + L('Tangira', 'Start', 'Commencer'), '']]).replace('data-o="bus"', 'data-o="bus" data-v="list"'));
  }

  /* ---------- on the screen ---------- */
  function panel(D) {
    var old = D.el.querySelector('.tr-bar'); if (old) old.remove(); D.el.classList.add('is-bus'); var b = document.createElement('div'); b.className = 'tr-bar'; b.style.setProperty('--a', T.co.band); b.style.setProperty('--b', T.co.trim);
    b.innerHTML = '<span class="tr-n"><b></b><small></small></span><button type="button" class="tr-oc" data-t="seats" aria-expanded="false" aria-label="' + L('Imyanya', 'Seats', 'Places') + '"><b></b><i><u></u></i></button><button type="button" class="tr-dr" data-t="door"></button><div class="tr-map" hidden></div>'; D.el.querySelector('.ac-stage').appendChild(b);
    var on = function (e) { var q = e.target.closest('[data-t]'); if (!q) return; e.preventDefault(); e.stopPropagation(); if (q.dataset.t === 'door') door(); else if (q.dataset.t === 'fast') fast(); else if (q.dataset.t === 'say') announce(1); else if (q.dataset.t === 'seats') { var s = $('.tr-map'); s.hidden = !s.hidden; q.setAttribute('aria-expanded', String(!s.hidden)); B.seen = null; paint(); } };
    b.addEventListener('pointerdown', on); b.addEventListener('click', function (e) { if (e.detail === 0) on(e); e.stopPropagation(); });           /* detail 0: a key on the button */
    B.key = function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || D.hold || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return; if (window.Controls.act(window.Controls.token(e), 'm')) return; if (e.code === 'KeyO') { e.preventDefault(); door(); } else if (e.code === 'KeyI') { e.preventDefault(); announce(1); } }; if (D.buskey) document.removeEventListener('keydown', D.buskey); D.buskey = B.key; document.addEventListener('keydown', B.key); D.off.push(function () { document.removeEventListener('keydown', B.key); }); B.seen = null; paint();
  }
  function door() { var D = P.D(); if (!T || !D || D.hold) return; TR.press(T); events(); paint(); }
  function fast() { B.fast = B.fast ? 0 : 1; B.seen = null; paint(); }
  var WHY = { board: ['Tegereza: imyanya ntiruzura', 'Wait: seats are still free', 'Attendez : il reste des places'], step: ['Tegereza: hari uri ku ngazi', 'Wait: somebody is on the step', 'Attendez : quelqu’un est sur la marche'], door: ['Banza ufunge urugi', 'Close the door first', 'Fermez d’abord la porte'], seat: ['Tegereza bose bicare', 'Wait until everybody sits', 'Attendez que tous soient assis'] };
  function phase() {
    var n = TR.load(T), m = TR.may(T), q = T.ph === 'stop' ? T.at : TR.next(T); if (T.ph === 'board') return [q0(), !T.want && n < T.need ? L('Fungura urugi', 'Open the door', 'Ouvrez la porte') : n < T.need ? L('Abagenzi barinjira', 'Passengers are getting in', 'Les passagers montent') : m ? A(WHY[m]) : L('Urashobora guhaguruka', 'You may leave', 'Vous pouvez partir')];
    if (T.ph === 'done') return [A(T.stops[T.stops.length - 1].t), L('Bose bageze iyo bajya', 'Everybody has arrived', 'Tout le monde est arrivé')]; if (!q) return ['', '']; var o = TR.off(T, q.i);
    if (T.ph === 'stop') return [A(q.t), q.busy && !T.want ? L('Fungura urugi', 'Open the door', 'Ouvrez la porte') : q.busy ? L('Abagenzi barasohoka n’abinjira', 'People get off and on', 'Montée et descente') : m ? A(WHY[m]) : L('Urashobora guhaguruka', 'You may leave', 'Vous pouvez partir')];
    var d = Math.max(0, T.dist || 0), near = d < 120 && T.place, t = d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'; if (q.last && near) t = L('Umwanya', 'Bay', 'Quai') + ' ' + B.end.id; else if (near && T.place.ok) t = L('Hagarara hano', 'Stop here', 'Arrêtez ici'); return [A(q.t), t + ' · ' + (o ? o + ' ' + L('basohoka', 'get off', 'descendent') : L('nta usohoka', 'nobody gets off', 'personne ne descend'))];
  }
  function q0() { return A(T.R.t); }
  function paint() {
    var b = $('.tr-bar'); if (!b || !T) return; var n = TR.load(T), f = phase(), open = T.want, k = [n, f[0], f[1], open, B.fast, T.ph, T.calm].join('|'); if (k === B.seen) return; B.seen = k; b.querySelector('.tr-n b').textContent = f[0]; b.querySelector('.tr-n small').textContent = f[1]; b.querySelector('.tr-oc b').textContent = n + '/' + T.cap; b.querySelector('.tr-oc u').style.width = Math.round(100 * n / T.cap) + '%';
    var d = b.querySelector('.tr-dr'), t = open ? L('Funga urugi', 'Close door', 'Fermer') : L('Fungura urugi', 'Open door', 'Ouvrir'); d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (open ? '<path d="M5 3h5v18H5zM14 3h5v18h-5z"/><path d="M12 8v8" class="l"/>' : '<path d="M4 3h3v18H4zM17 3h3v18h-3z"/><path d="M9 12h6M10.500 9.500 8 12l2.500 2.500M13.500 9.500 16 12l-2.500 2.500" class="l"/>') + '</svg><span>' + t + '</span>'; d.setAttribute('aria-label', t); d.title = t + ' (O)'; d.classList.toggle('is-open', !!open);
    var go = !TR.may(T) && (T.ph === 'board' || T.ph === 'stop'); d.classList.toggle('is-call', T.ph === 'board' && !open && n < T.need || !!open && n >= T.need && T.ph === 'board' && TR.may(T) === 'door' || T.ph === 'stop' && open === !T.at.busy || T.ph === 'drive' && !open && T.place && T.place.ok && Math.abs(T.v) < 0.15); b.classList.toggle('is-go', go);
    var s = b.querySelector('.tr-map'); if (!s.hidden) s.innerHTML = map() + '<div class="tr-more"><button type="button" data-t="say">' + L('Tangaza', 'Announce', 'Annoncer') + '</button>' + (T.ph === 'board' ? '<button type="button" data-t="fast" aria-pressed="' + !!B.fast + '">' + L('Ihutishe igihe', 'Speed up time', 'Accélérer') + ' ×4</button>' : '') + '</div>';
    P.D().el.style.setProperty('--tb', b.offsetHeight + 'px'); P.D().el.classList.toggle('is-seats', !s.hidden);            /* notes stand under the panel, however tall it is */
  }
  /* the plan of the seats, seen from above, the front to the right; a colour for each stop */
  var DOT = ['#4d8dff', '#ffb000', '#35c08a', '#e06bd0', '#ff7a59', '#9aa7ff'];
  function map() { var X = function (x) { return ((x + 1.75) * 30).toFixed(0); }, Y = function (y) { return ((y + 1.05) * 30).toFixed(0); }, l = {}; var s = T.P.seats.map(function (q) { var p = T.seats[q.i]; if (p) l[p.to] = 1; return '<rect x="' + X(q.x - 0.22) + '" y="' + Y(q.y - 0.17) + '" width="14" height="10" rx="3" ' + (p ? 'fill="' + DOT[p.to % DOT.length] + '"' : 'class="' + (q.fold ? 'f' : 'e') + '"') + '/>'; }).join('');
    return '<svg class="tr-pl" viewBox="0 0 205 63" role="img" aria-label="' + TR.load(T) + '/' + T.cap + '"><path d="M4 1h182q16 0 17 16v29q-1 16-17 16H4q-3 0-3-3V4q0-3 3-3z" class="o"/>' + s + '<path d="M' + X(T.P.door.x - 0.38) + ' 62h23" class="d"/></svg><ul>' + T.stops.map(function (q) { var n = TR.off(T, q.i); return n ? '<li><i style="background:' + DOT[q.i % DOT.length] + '"></i>' + A(q.t) + ' <b>' + n + '</b></li>' : ''; }).join('') + '</ul>'; }

  /* ---------- what is said ---------- */
  function say(id, rw, en, fr) { var s = L(rw, en, fr); P.small('bus', s); P.D().sayT = P.D().time; P.E.say('bus.' + id, s, P.E.opt.lang || S.lang); }
  function announce(own) { if (!T) return; var q = T.ph === 'stop' ? T.at : TR.next(T), n = T.stops[T.stops.length - 1]; if (T.ph === 'board') { return say('to', 'Abagenzi bajya i ' + place_(n) + ', mwitegure kwinjira mu modoka.', 'Passengers for ' + place_(n) + ', please get ready to board.', 'Passagers pour ' + place_(n) + ', préparez-vous à monter.'); } if (q) say('next' + q.id, 'Aho tugiye guhagarara: ' + q.t[0] + '.', 'Next stop: ' + q.t[1] + '.', 'Prochain arrêt : ' + q.t[2] + '.'); }
  function place_(q) { return q.t[0].replace(/^Gare ya /, ''); }
  function events() {
    var D = P.D(); T.ev.splice(0).forEach(function (e) {
      if (e.k === 'open' || e.k === 'close') P.E.fx('door'); else if (e.k === 'moving') P.toast(L('Banza uhagarare', 'Stop first', 'Arrêtez-vous d’abord'), 'is-mid', 'warn'); else if (e.k === 'step') P.toast(A(WHY.step), 'is-mid', 'warn');
      else if (e.k === 'loaded') { B.fast = 0; P.toast(L('Imyanya yose yuzuye', 'Every seat is taken', 'Toutes les places sont prises'), 'is-ok', 'bus_ok'); } else if (e.k === 'late') P.toast(L('Uwa nyuma aje yiruka', 'The last one comes running', 'Le dernier arrive en courant'), '', 'bus'); else if (e.k === 'next') { if (e.s.last) say('last', 'Tugeze aho urugendo rurangirira: ' + e.s.t[0] + '.', 'We are arriving at the last stop: ' + e.s.t[1] + '.', 'Terminus : ' + e.s.t[2] + '.'); else announce(); }
      else if (e.k === 'bell') { D.r.s.bell = 1; B.bell = D.time; P.E.fx('ding'); P.toast(e.s.last ? L('Abagenzi bitegura gusohoka', 'Passengers get ready', 'Les passagers se préparent') : L('Harimo usohoka hano', 'Somebody gets off here', 'Quelqu’un descend ici'), '', 'bus'); } else if (e.k === 'missed') P.toast(L('Warenze aho bahagarara', 'You passed the stop', 'Vous avez dépassé l’arrêt'), 'is-bad', 'warn'); else if (e.k === 'full') P.toast(L('Bisi iruzuye', 'The bus is full', 'Le bus est plein'), '', 'bus');
      else if (e.k === 'jolt') P.toast({ brake: L('Feri buhoro: hari abagenzi', 'Brake gently: passengers', 'Freinez doucement'), gas: L('Gazi buhoro', 'Gently on the gas', 'Accélérez doucement'), bend: L('Gabanya mu ikona', 'Slower in the bend', 'Moins vite en virage') }[e.why], 'is-mid', 'warn'); else if (e.k === 'clear') P.toast(L('Funga urugi ukomeze', 'Close the door and go on', 'Fermez et repartez'), 'is-ok', 'bus_ok'); else if (e.k === 'arrived') B.done = D.time + 2.2;
    });
  }

  /* ---------- every step of the drive ---------- */
  function more(r, dt) {
    if (!B) return; var s = r.s, v = P.D().v, me = { x: s.x, y: s.y, h: s.h, v: s.v, L: v.L, w: v.W, body: 1 }, W = r.c.world, D = P.D();
    TM.LIST.forEach(function (S) { var d = hyp(s.x - S.x, s.y - S.y); if (d > 260) { if (d > 600) LIVE[S.id] = null; return; } var l = LIVE[S.id]; if (!l) { if (!W.tile || W.at(S.x, S.y) < 0) return; l = LIVE[S.id] = TM.life(S, W, { level: B.lv, keep: D.bus ? [D.bus.bay.id, D.bus.end.id] : [], rnd: Math.random }); for (var i = 0; i < 240; i++) l.step(1 / 12, null); } l.step(dt, me); r.npcs = r.npcs.concat(l.list); r.c.solid = r.c.solid.concat(l.rings); });
    if (T) { T.people.forEach(function (p) { if (!p.in) p.lift = TM.foot(p.x, p.y); }); r.npcs = r.npcs.concat(T.people); }
  }
  function tick(r) {
    var D = P.D(), s = r.s, i, n; if (!T || !D || !D.bus) return; s.nav = D.nav && D.nav.f ? D.nav.f.s : null; n = B.fast && T.ph === 'board' && Math.abs(s.v) < 0.05 ? 4 : 1; for (i = 0; i < n; i++) { TR.tick(T, 1 / 60, s); if (i) { var l = LIVE[D.bus.bay.S.id]; if (l) l.step(1 / 60, { x: s.x, y: s.y, h: s.h, v: 0, L: D.v.L, w: D.v.W }); } }
    var m = TR.may(T), S = P.G(); if (T.ph !== 'drive' && m && T.ph !== 'done' && Math.abs(s.v) < 0.9 || T.want || T.door > 0.02) { if (Math.abs(s.v) > 0.04 && s.gas > 0.1 && !(D.time - B.told < 3)) { B.told = D.time; P.toast(A(WHY[m || 'door']), 'is-mid', 'warn'); } s.v = 0; }      /* like the door brake of a bus */
    if (S && S.bus) { S.bus.door = T.door; S.bus.fold = T.fold; } if (T.ph === 'stop' || T.ph === 'board') T.g = T.ph === 'board' || TM.of(s.x, s.y, 3) ? foot_(s) : 0.13; if (s.bell && D.time - B.bell > 1.5) s.bell = 0; if (T.ev.length) events(); if (!(D.time - B.pt < 0.15)) { B.pt = D.time; paint(); } if (B.done && D.time > B.done) { B.done = 0; report(); }
  }
  function foot_(s) { var c = Math.cos(s.h), n = Math.sin(s.h), x = s.x + c * 3 - n * 1.6, y = s.y + n * 3 + c * 1.6; return TM.foot(x, y) - TM.lift(s.x, s.y) - 0.03; }
  /* inside a station there is no road to follow: the signs on the ground lead to the gate, and at the end to the bay */
  function nav(D) {
    if (!D.bus || !T) return false; var s = D.r.s, S = TM.of(s.x, s.y, 2.5), b = $('.ac-nav'); if (!S) return false; var out = S === D.bus.bay.S && T.ph !== 'done' && (!D.nav || !D.nav.f || D.nav.f.s < 200); if (b.hidden) b.hidden = false; var t = out ? T.ph === 'board' ? L('Abagenzi binjira', 'Boarding', 'Embarquement') : L('Kurikira imyambi', 'Follow the arrows', 'Suivez les flèches') : L('Umwanya', 'Bay', 'Quai') + ' ' + B.end.id, n = out ? L('Usohokera ku irembo', 'to the exit gate', 'jusqu’à la sortie') : A(T.stops[T.stops.length - 1].t);
    var x = b.querySelector('b'), y = b.querySelector('small'); if (x.textContent !== t) { x.textContent = t; D.navK = null; b.firstChild.innerHTML = window.Route.arrow(null); } if (y.textContent !== n) y.textContent = n; return true;
  }
  function label(s) { var S = TM.of(s.x, s.y, 2), q = S && TR.data() && TR.station(S.id); return q ? A(q.t) : ''; }

  /* ---------- the report ---------- */
  function report() {
    var D = P.D(), R = TR.report(T), m = D.r.m, bad = {}, l = [], short = P.T().short || {}; D.r.notes.forEach(function (n) { if (/bad|hit|over|wrong|cam_|red/.test(n) && !/_ok$|see$/.test(n)) bad[n] = (bad[n] || 0) + 1; }); var k = Object.keys(bad), faults = k.reduce(function (a, n) { return a + bad[n]; }, 0), safe = Math.max(0, 100 - (m.hits || 0) * 20 - faults * 6), all = Math.round(R.score * 0.65 + safe * 0.35); P.save('bus_' + T.m.id, all, 100, k, D.time, 0);
    var row = function (t, v, ok) { l.push('<li class="' + (ok ? 'ok' : 'no') + '"><b>' + v + '</b> ' + t + '</li>'); }; row(L('abagenzi bageze iyo bajya', 'passengers brought to their stop', 'passagers arrivés à leur arrêt'), R.off + '/' + R.on, R.wrong === 0); row(L('imyanya yicawe uhaguruka', 'seats taken at departure', 'places occupées au départ'), R.load + '/' + R.cap, R.load >= T.need); if (R.missed) row(L('aho utahagaze', 'stops passed', 'arrêts manqués'), R.missed, 0); if (R.near != null) row(L('intera hagati y’urugi n’abagenzi', 'from the door to the place to wait, on average', 'de la porte au lieu d’attente, en moyenne'), R.near.toFixed(1) + ' m', R.near < 3); row(L('ubworoherane bw’abagenzi', 'comfort of the passengers', 'confort des passagers'), R.comfort + '%', R.comfort >= 80); if (R.jolts) row(L('feri, gazi cyangwa ikona bikabije', 'hard braking, pulling away or bends', 'à-coups'), R.jolts, 0); if (m.hits) row(L('kugonga', 'collisions', 'collisions'), m.hits, 0); k.slice(0, 4).forEach(function (n) { if (short[n]) row(A(short[n]), bad[n], 0); }); if (R.time) row(L('igihe cy’urugendo', 'time on the road', 'temps de trajet'), P.clock(R.time), 1);
    P.E.fx('good'); P.over(P.card(L('Raporo y’urugendo', 'Trip report', 'Rapport du trajet'), '<div class="tr-rp"><div class="ring big ' + (all >= 80 ? 'ok' : '') + '" style="--p:' + all + '"><span>' + all + '%</span></div><div><b>' + A(T.m.t) + '</b><small>' + T.co.name + ' · ' + A(T.R.t) + '</small></div></div><ul class="ac-facts tr-f">' + l.join('') + '</ul><p class="muted">' + L('Ni amanota y’umwitozo, abarwa ku byabaye mu rugendo.', 'A training mark, worked out from what happened on the trip.', 'Note d’entraînement, calculée sur ce qui s’est passé.') + '</p>', [['bus', L('Ingendo zose', 'All trips', 'Tous les trajets'), 'ghost'], ['again', '↻ ' + L('Ongera', 'Again', 'Recommencer'), '']]).replace('data-o="bus"', 'data-o="bus" data-v="list"'));
  }
  function press(v) { if (v === 'list') { P.close(); P.page('bus'); } }

  window.TransitView = { wire: function (p) { P = p; }, load: load, tile: tile, page: page, start: start, dice: dice, off: off, again: again, begin: begin, tick: tick, nav: nav, label: label, press: press, door: door, announce: announce, fast: fast, trip: function () { return T; }, live: function () { return LIVE; } };
})();
