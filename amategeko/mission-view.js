/* mission-view.js: what the learner sees of the missions of the Kigali drive: the list on the page, the briefing, the hints on the way, the replay of a
   serious mistake with its rule, the stop by an officer, the end with stars, and the list of places seen. The rules are in mission.js, the texts in data/missions.json.
   It works inside a drive of academy.js, which lends its tools once (wire): D the drive, card and over the cards, save and rec the progress. */
(function () {
  'use strict';
  var MS = window.Mission, EV = window.EnforceView, P = null, CATS = ['B', 'BA'];
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (s) { return P.D().el.querySelector(s); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function load() { return fetch(window.AMG_DATA('missions')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(MS.use); }
  function list() { return MS.data() ? MS.data().list : []; }
  /* names for the progress pages and for the notes */
  function names(T) { list().forEach(function (q) { T.ex[q.id] = { lv: 5, min: q.min, df: q.n, t: q.t, goal: q.d, crit: q.d, err: q.d }; q.steps.forEach(function (s) { T.train[q.id + '.' + s.id] = s.t; }); }); var w = MS.data().why['mis.ring']; T.train['mis.ring'] = w.t; T.short['mis.ring'] = w.s; }

  /* ---------- the page ---------- */
  function best(id) { return CATS.reduce(function (b, c) { var x = P.rec(c + '_' + id); return x && x.best ? Math.max(b, x.best[0]) : b; }, 0); }
  function open_(q) { return !q.need || best(q.need) > 0; }
  var STAR = 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z', LOCK = 'M7 10V7.5a5 5 0 0 1 10 0V10h1a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 6 10h1zm2.2 0h5.6V7.5a2.8 2.8 0 0 0-5.6 0V10z';
  var AGAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.7 5h2.6A4.6 4.6 0 1 0 12 7.5V11L6.6 6.3 12 1.6z"/></svg>';
  function svg(d, c) { return '<svg class="' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function stars(n, big) { return '<span class="mis-st' + (big ? ' is-big' : '') + '" role="img" aria-label="' + L('Inyenyeri ' + n + ' kuri 3', n + ' of 3 stars', n + ' étoiles sur 3') + '">' + [1, 2, 3].map(function (i) { return svg(STAR, i <= n ? 'is-on' : ''); }).join('') + '</span>'; }
  /* the first ones stand open, the further parts of the map in two lists that open and close */
  function GROUPS() {
    var l = list(), R = window.Regions, out = function (q) { return !!(q.part && R && R.get(q.part).out); }, far = function (t, v) { return [!v.length ? '' : '<details class="mis-d"><summary>' + t + ' <span class="sm-tag">' + v.length + '</span></summary>', v, v.length ? '</details>' : '']; };
    return [['', l.filter(function (q) { return !q.part; }), ''], far(L('Ahandi muri Kigali', 'More of Kigali', 'Ailleurs à Kigali'), l.filter(function (q) { return q.part && !out(q); })), far(L('Mu cyaro no mu ntara', 'Village and provinces', 'Village et provinces'), l.filter(out))];
  }
  /* the next one that is open, in the order of the list */
  function after(id) { var l = list(), i = l.findIndex(function (q) { return q.id === id; }); return l.slice(i + 1).find(function (q) { return !q.need || q.need === id || best(q.need) > 0; }); }
  function page() {
    if (!list().length) return ''; return '<section class="mis" aria-label="' + L('Ubutumwa', 'Missions', 'Missions') + '"><h2 class="section-title">' + L('Imyitozo iyobowe', 'Missions', 'Missions') + '</h2><p class="muted">' + L('Buri mwitozo ugufasha intambwe ku ntambwe. Gutwara aho ushatse biri munsi, birafunguye.', 'Each one guides you step by step. Free driving is below and always open.', 'Chacune vous guide pas à pas. La conduite libre, plus bas, reste ouverte.') + '</p>' + GROUPS().map(function (g) { return g[0] + '<ol class="mis-l">' + g[1].map(function (q) {
      var on = open_(q), b = best(q.id); return '<li><button type="button" class="mis-c' + (on ? '' : ' is-shut') + '"' + (on ? ' ' + act('academy', 'mission', q.id) : ' disabled') + '><i>' + (on ? q.n : svg(LOCK)) + '</i><span><b>' + A(q.t) + '</b><small>' + (on ? A(q.d) : L('Banza urangize umwitozo wa ' + MS.get(q.need).n, 'Finish mission ' + MS.get(q.need).n + ' first', 'Terminez d’abord la mission ' + MS.get(q.need).n)) + '</small></span>' + (on ? stars(b) : '') + '</button></li>'; }).join('') + '</ol>' + (g[2] || ''); }).join('') + '</section>';
  }
  function brief(id) {
    var q = MS.get(id); if (!q || !open_(q)) return; var c = CATS.indexOf(P.cat()) < 0 ? 'B' : P.cat();
    modal('<div class="mis-b"><small class="mis-n">' + L('Umwitozo wa ' + q.n, 'Mission ' + q.n, 'Mission ' + q.n) + (q.part && window.Regions ? ' · ' + A(Regions.get(q.part).t) + ' · ' + Regions.mb(q.part) + ' MB' : '') + '</small><h2>' + A(q.t) + '</h2><p>' + A(q.d) + '</p><h3>' + L('Icyo uzakora', 'What you will do', 'Ce que vous ferez') + '</h3><ol class="mis-s">' + q.steps.map(function (s) { return '<li>' + A(s.t) + '</li>'; }).join('') + '</ol><p class="muted">' + L('Kurikira umurongo w’ubururu. Abapolisi n’abandi bose ni abo mu mwitozo.', 'Follow the blue line. The officers and everybody else are simulated.', 'Suivez la ligne bleue. Les agents et tous les autres sont simulés.') + '</p><div class="mis-go">' +
      CATS.map(function (k) { return P.btn(k === c ? '' : 'ghost', k === 'B' ? L('Vitesi y’intoki', 'Manual gears', 'Boîte manuelle') : L('Otomatike', 'Automatic', 'Automatique'), 'mission', id, k); }).join('') + '</div></div>');
  }
  /* DO.mission of academy.js: without a category the briefing, with one the drive */
  function start(id, cat) { if (!cat) return brief(id); closeModal(); P.world(MS.get(id).part || 'kigali', function () { var o = MS.plan(P.W(), id); if (o) P.open({ cat: cat, list: ['free-map'], mode: 'free', from: o.at, to: null, mis: o }); }); }

  /* places seen: kept beside the results, on this device */
  function every() { return window.Regions ? Regions.seen() : window.Landmarks ? Landmarks.PLACES : []; }
  function known() { var s = sess().places, l = every(); return s ? l.filter(function (q) { return s[q.id]; }) : []; }
  function seen(id) { var s = sess(); if (!s.places) s.places = {}; if (s.places[id]) return ''; s.places[id] = Date.now(); saveProgress(); return '<small class="mis-new">' + L('Hongewe ku rutonde rwawe', 'Added to your list', 'Ajouté à votre liste') + ': ' + known().length + ' / ' + every().length + '</small>'; }
  function places() {
    if (!window.Landmarks) return ''; var l = known(), n = every().length; return '<section class="card mis-p"><h2>' + L('Ahantu wabonye', 'Places you have seen', 'Lieux que vous avez vus') + ' <span class="sm-tag' + (l.length ? ' is-ok' : '') + '">' + l.length + ' / ' + n + '</span></h2>' + (l.length ? '<ul>' + l.map(function (q) { return '<li><b>' + A(q.name) + '</b><small>' + A(q.acc) + '</small></li>'; }).join('') + '</ul>' : '<p class="muted">' + L('Nunyura ku nyubako izwi bwa mbere, izajya hano.', 'When you pass a well-known building for the first time, it is listed here.', 'Quand vous passez devant un bâtiment connu pour la première fois, il s’ajoute ici.') + '</p>') + '</section>';
  }

  /* ---------- in the drive ---------- */
  var F = null, H = null, M = null;        /* the last seconds, the officer who stops the learner, the mission */
  function dice(D) { D.wx = D.mis.d.wx || 'day'; D.cab.light = 0; D.lights = false; D.cab.wiper = 0; D.traf = D.mis.d.traf; D.today = ''; }
  function opts(D) { return MS.opts(D.mis); }
  /* a drive begins, or begins again */
  function begin() { var D = P.D(); F = MS.film(); H = null; M = null; D.el.classList.remove('is-stop'); D.el.classList.toggle('is-mis', !!D.mis); EV.begin(D); if (!D.mis) return; D.mir = {}; M = D.mm = MS.begin(D.r, D.mis); M.films = []; M.told = {}; hint(1); }
  function hint(now) {
    var q = MS.now(M), D = P.D(); if (!q || !now && M.on === q.id) return; M.on = q.id; M.hintT = D.time; var p = $('.ac-say p'); p.textContent = A(q.d); $('.ac-say').classList.add('is-on'); P.fold(); D.el.querySelectorAll('.is-hint').forEach(function (e) { e.classList.remove('is-hint'); }); if (q.hint && !(q.id === 'sig' || q.id === 'stop')) { var b = $(q.hint); if (b) { void b.offsetWidth; b.classList.add('is-hint'); } }
  }
  /* the small line under the name of the street */
  function line(e) { var q = M && !M.done && MS.now(M); if (!q) return false; var l = P.D().r.m.lim, k = q.id + l + S.lang; if (e.dataset.k === k && e.firstChild && e.firstChild.nodeType === 1) return true; e.dataset.k = k; e.innerHTML = (l ? '<i class="mis-lim" aria-label="' + L('umuvuduko ntarengwa', 'limit', 'limite') + ' ' + l + ' km/h">' + l + '</i>' : '') + '<span>' + (M.d.steps.indexOf(q) + 1) + '/' + M.d.steps.length + ' ' + A(q.s) + '</span>'; return true; }
  function look(D) { var o = D.mir || {}, l = D.looks || {}; return { lights: !!D.lights, wiper: !!D.cab.wiper, horn: D.cab.press === 'horn', mirror: !!(o[-1] || o[0] || o[1] || l[-1] || l[1] || l[2]) }; }
  /* once in every step of the drive */
  function tick(r) {
    var D = P.D(); if (!F || D.rep) return; F.add(r); EV.tick(r); if (H) officer(r); if (!M) return; if (M.pend) { if (r.t > M.pend.t + 1.5) show(M.pend); return; }
    MS.tick(M, r, look(D)); if (!M.run.go && D.time - D.sayT > 5) { D.sayT = D.time; if (!$('.ac-say').classList.contains('is-on')) hint(1); }                        /* before moving off the hint stays */
    M.ev.splice(0).forEach(function (e) { var q = M.d.steps.find(function (z) { return z.id === e.id; }); if (e.k === 'ok') { P.toast(A(q.s), 'is-ok', 'mis_ok'); P.E.fx('good'); } else if (e.k === 'no' && e.id !== 'ring' && !(M.bad.length && /cop|boss|cross/.test(e.id))) { P.toast(A(q.fix), 'is-mid', 'way'); } else if (e.k === 'rain') D.wx = 'nightrain'; else if (e.k === 'say') P.toast(e.id === 'edge' ? L('Egera inkombe y’iburyo', 'Move closer to the right edge', 'Rapprochez-vous du bord droit') : L('Kurura feri y’intoki', 'Set the parking brake', 'Serrez le frein à main'), 'is-mid', e.id === 'edge' ? 'edge' : 'hand'); else if (e.k === 'done') setTimeout(function () { if (P.D() === D && D.mm === M && M.done) finish(); }, 900); });
    if (!M.done && !H) hint(); if (M.on === 'stop' && !M.near) { var E = M.o.way.end; if (Math.hypot(E.x - r.s.x, E.y - r.s.y) < 70) { M.near = 1; hint(1); } }
  }
  /* a note of the drive. After a serious mistake: close to an officer he stops the learner; else, in a mission, the last seconds are shown */
  function note(id) {
    var D = P.D(), r = D.r; if (!F || !r.c.free) return; if (M && !M.done) MS.note(M, id); EV.note(id); if (!M && EV.on()) return;   /* in a free drive the officers are those of enforce.js */
    if (!MS.hard(id) || H || M && (M.done || M.pend)) return; var q = { id: id, t: r.t }; if (M && M.told[id]) return;
    H = MS.hail(r, id); if (H) { H.wait = r.t + 1.2; H.q = q; P.E.fx('whistle', { k: 'stop', vol: 1 }); if (M) M.told[id] = 1; return; } if (M) { M.told[id] = 1; M.pend = q; }
  }

  /* ---------- an officer stops the learner: small notes, then a short text while the vehicle stands at the edge ---------- */
  function say(id) { return id === 'junction' ? L('Rengaho mu masangano', 'Clear the junction first', 'Dégagez le carrefour') : id === 'zebra' ? L('Si hano: barambuka', 'Not on a crossing', 'Pas sur un passage') : id === 'edge' ? L('Egera inkombe y’iburyo', 'Move closer to the right edge', 'Rapprochez-vous du bord droit') : L('Umupolisi: parika iburyo', 'Officer: stop on the right', 'Agent : arrêt à droite'); }
  function officer(r) {
    var D = P.D(); if (!H.film && r.t > H.q.t + 1.2) H.film = F.cut(H.id, H.q.t, r.c);
    H.ev.splice(0).forEach(function (e) { if (e === 'stand') panel(); else if (e === 'gone') { P.toast(L('Wakomeje kugenda. Umupolisi yaguhagaritse: hagarara.', 'You drove on. When an officer stops you, stop.', 'Vous avez continué. Quand un agent vous arrête, arrêtez-vous.'), 'is-mid', 'cop_'); if (M) { M.soft.push('mis.fled'); } done(); fled(); } else { H.now = e; H.wait = 0; } });
    if (!H) return; if (H.st === 'hail' && r.t > H.wait) { P.small('note.cop_', say(H.now)); H.wait = r.t + 5; H.now = null; } if (H.st === 'stand' && Math.hypot(r.s.x - H.x, r.s.y - H.y) > 2) done();     /* the learner drives on: the text goes */
  }
  function done() { var D = P.D(); if (H && H.st !== 'stand') MS.free(H, D.r); H = null; if (D.el.classList.contains('is-stop')) { D.el.classList.remove('is-stop'); $('.ac-prep').innerHTML = ''; } if (M && !M.done) { M.on = null; hint(1); } }
  /* driving on when an officer stops you: what the law itself says (data/missions.json, law). Nothing is fined here */
  function of_(q) { return L('Ingingo ya ' + q.art + ' y’Itegeko n° 014/2026', 'Article ' + q.art + ', Law n° 014/2026', 'Article ' + q.art + ', loi n° 014/2026'); }
  function fled() {
    var D = P.D(), q = MS.data().law.fled; $('.ac-say').classList.remove('is-on'); $('.ac-toast').classList.remove('is-on');
    P.over(P.card(A(q.t), '<div class="mis-w"><p>' + A(q.d) + '</p><p class="mis-law"><b>' + of_(q) + '</b><q lang="rw">' + esc(q.quote) + '</q></p><p class="muted">' + L('Uyu ni umwitozo: nta mande nyayo.', 'This is practice: no real fines.', 'C’est un exercice : pas de vraie amende.') + '</p></div>', [['mis" data-v="on', L('Komeza', 'Continue', 'Continuer'), '']])); D.paused = true;
  }
  function why(id) { return MS.data().why[id] || {}; }
  function art(id, quote) { var q = MS.data().refs[why(id).ref]; if (!q) return ''; return '<p class="mis-law"><b>' + L('Ingingo ya ' + q.art + ' y’Iteka rya Perezida n° 85/01 (2002)', 'Article ' + q.art + ', Presidential Decree 85/01 (2002)' + (quote ? ', original Kinyarwanda' : ''), 'Article ' + q.art + ', arrêté présidentiel 85/01 (2002)' + (quote ? ', original en kinyarwanda' : '')) + '</b>' + (quote ? '<q lang="rw">' + esc(q.quote) + '</q>' : '') + '</p>'; }
  function panel() {
    var D = P.D(), s = D.r.s; H.x = s.x; H.y = s.y; $('.ac-say').classList.remove('is-on'); D.el.classList.add('is-stop'); P.E.fx('belt');
    $('.ac-prep').innerHTML = '<div class="ac-learn mis-stop" role="status"><small>' + L('Umwitozo: uyu mupolisi si nyawe', 'Training: this officer is simulated', 'Exercice : cet agent est simulé') + '</small><h2>' + A(P.T().short[H.id] || P.T().train[H.id]) + '</h2><p>' + A(why(H.id).safe) + '</p>' + art(H.id) + '<div>' + (H.film ? '<button type="button" class="btn ghost" data-o="mis" data-v="see">' + L('Subiramo', 'Replay', 'Revoir') + '</button>' : '') + '<button type="button" class="btn" data-o="mis" data-v="go">' + L('Komeza', 'Continue', 'Continuer') + '</button></div></div>';
  }

  /* ---------- the last seconds before a serious mistake, then the rule ---------- */
  function show(q) { var D = P.D(), x = F.cut(q.id, q.t, D.r.c); M.pend = null; M.films.push(x); replay(x, 1); }
  function replay(x, then) { var D = P.D(); D.hold = true; D.was_ = { cam: D.cam, x: x, then: then }; $('.ac-say').classList.remove('is-on'); $('.ac-toast').classList.remove('is-on'); P.replay(x); }
  /* each picture of the replay: the lights as they were; at the end it closes by itself */
  function rep(t, over) { var D = P.D(), W = P.W(); D.r.c.lights.forEach(function (l) { if (Math.hypot(l.x - D.r.s.x, l.y - D.r.s.y) < 320) Order.show(W, l, t); }); if (over) back(); }
  function back() { var D = P.D(), w = D.was_; D.rep = null; D.hot = 0; D.el.classList.remove('is-rep'); $('.ac-prep').innerHTML = ''; D.cam = w.cam; P.view(D.cams[w.cam]); if (w.then === 2) { finish(1); return; } explain(w.x.faults[0].id); }
  function explain(id) {
    var D = P.D(), T = P.T(), t = T.short[id] || T.train[id]; P.over(P.card(A(t), '<div class="mis-w"><p>' + A(T.train[id]) + '</p><p class="mis-safe"><b>' + L('Icyiza gukora', 'The safer choice', 'Le choix plus sûr') + ':</b> ' + A(why(id).safe) + '</p>' + art(id, 1) + '<p class="muted">' + L('Uyu ni umwitozo: nta mande nyayo.', 'This is practice: no real fines.', 'C’est un exercice : pas de vraie amende.') + ' ' + A(MS.data().law.other.d) + ' (' + of_(MS.data().law.other) + ')</p></div>', [['mis" data-v="again', AGAIN + L('Ongera urebe', 'Watch again', 'Revoir'), 'ghost'], ['mis" data-v="on', L('Komeza', 'Continue', 'Continuer'), '']])); D.paused = true;
  }

  /* ---------- the end ---------- */
  function measured(q) { var v = M.val[q.id]; if (v == null) return ''; if (q.id === 'parked' || q.id === 'metre' || q.id === 'park' || q.id === 'hill') return v > 0.04 ? L('hafi', 'about', 'environ') + ' ' + v.toFixed(1) + ' m' : ''; if (q.id === 'gap' || q.id === 'calm' || q.id === 'earth') return Math.round(v * 100) + '% ' + L('by’igihe', 'of the time', 'du temps'); return ''; }
  function finish(again) {
    var D = P.D(), z = MS.score(M), T = P.T(), all = M.d.steps, by = function (k) { return all.filter(function (q) { return M.st[q.id] === k; }); }, li = function (q, k, t) { var v = measured(q); return '<li class="' + k + '"><b>' + A(q.t) + '</b>' + (v ? ' <i>' + v + '</i>' : '') + (t ? '<small>' + t + '</small>' : '') + '</li>'; }, ids = [], nx = after(M.d.id);
    M.bad.forEach(function (b) { if (ids.indexOf(b.id) < 0) ids.push(b.id); }); if (!again) { P.save(D.cat + '_' + M.d.id, z.stars, 3, by('no').map(function (q) { return M.d.id + '.' + q.id; }).concat(ids), M.time, 0); P.navOff(); D.el.classList.remove('is-stop'); $('.ac-prep').innerHTML = ''; $('.ac-say').classList.remove('is-on'); P.E.fx('good'); }
    P.over(P.card(L('Umwitozo wa ' + M.d.n + ' urarangiye', 'Mission ' + M.d.n + ' finished', 'Mission ' + M.d.n + ' terminée'), '<div class="mis-end">' + stars(z.stars, 1) + '<p class="muted">' + P.km(M.way) + ' · ' + P.clock(M.time) + '</p>' + (by('ok').length ? '<h3>' + L('Ibyagenze neza', 'What went well', 'Ce qui s’est bien passé') + '</h3><ul>' + by('ok').map(function (q) { return li(q, 'is-ok'); }).join('') + '</ul>' : '') +
      (by('no').length || ids.length ? '<h3>' + L('Ibyo gusubiramo', 'What to repeat', 'À refaire') + '</h3><ul>' + by('no').map(function (q) { return li(q, 'is-no', A(q.fix)); }).join('') + ids.filter(function (id) { return !(id === 'mis.ring' && M.st.ring === 'no'); }).map(function (id) { return '<li class="is-no"><b>' + A(T.short[id] || T.train[id]) + '</b><small>' + A(why(id).safe) + '</small></li>'; }).join('') + '</ul>' : '') + (by('none').length ? '<ul>' + by('none').map(function (q) { return li(q, 'is-un', A(q.none)); }).join('') + '</ul>' : '') + '<p class="muted">' + L('Inyenyeri ni iz’umwitozo gusa. Si amanota ya Polisi.', 'The stars are for practice only. They are not police marks.', 'Les étoiles sont pour l’exercice seulement, pas une note de la police.') + '</p></div>',
      (M.films.length ? [['mis" data-v="film', L('Reba aho wibeshye', 'See the mistake', 'Revoir la faute'), 'ghost']] : []).concat([['quit', L('Rangiza', 'Finish', 'Terminer'), 'ghost'], ['again', AGAIN + L('Ongera', 'Again', 'Refaire'), nx && z.stars > 1 ? 'ghost' : '']], nx ? [['mis" data-v="next', L('Igikurikira', 'Next', 'Suivant') + ' →', z.stars > 1 ? '' : 'ghost']] : [])));
  }
  /* the steps so far, on the card of the pause */
  function pause() { if (!M) return ''; var n = MS.now(M); return '<ol class="mis-t">' + M.d.steps.map(function (q) { var s = M.st[q.id]; return '<li class="is-' + (s === 'none' ? 'un' : s || (q === n ? 'now' : 'wait')) + '">' + A(q.t) + '</li>'; }).join('') + '</ol>'; }
  /* the buttons above */
  function press(v) {
    var D = P.D(); if (v === 'go') return done(); if (v === 'see') { var x = H.film; if (M) M.films.push(x); done(); return replay(x, 1); } if (v === 'again') { $('.ac-over').hidden = true; return replay(D.was_.x, 1); } if (v === 'film') { $('.ac-over').hidden = true; return replay(M.films[M.films.length - 1], 2); }
    if (v === 'on') { P.resume(); if (M && !M.done) { M.on = null; hint(1); } return; } if (v === 'next') { var q = after(M.d.id), c = D.cat; P.close(); start(q.id, c); }
  }

  window.MissionView = { load: load, where: say, fled: fled, names: names, page: page, places: places, start: start, seen: seen, dice: dice, opts: opts, begin: begin, tick: tick, note: note, line: line, rep: rep, back: back, pause: pause, press: press, wire: function (p) { P = p; }, state: function () { return { M: M, H: H, F: F }; } };
})();
