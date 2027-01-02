/* enforce-view.js: what the learner sees and hears of enforce.js: the short notice after a camera, the officer's words at the window, the card with the rule and the right way
   to do it, and the history of all cases (Kigali page and profile). It works inside a free drive of academy.js, which lends its tools once (wire). Cases are kept with the
   progress of the learner, on this device, sixty at most. Nothing here is a real fine, and every text says so. */
(function () {
  'use strict';
  var EF = window.Enforce, MS = window.Mission, P = null, F = null, MOST = 60, WAIT = null, shown = null, hail = null, last = null, soon = null, CALM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (s) { return P.D().el.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function load() { return WAIT || (WAIT = fetch(window.AMG_DATA('enforce')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(EF.use).catch(function () { WAIT = null; })); }
  function J() { return EF.data(); }
  function T(k) { return A(J().text[k]); }
  function R(id) { return EF.rule(id); }
  var ICO = { cam: 'M4 7h4l1.5-2h5L16 7h4v12H4zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', cop: 'M12 2 4 5v6c0 5 3.4 9 8 11 4.600-2 8-6 8-11V5zm-1.200 13.500L7.500 12.200l1.400-1.400 1.900 1.900 4.300-4.300 1.400 1.400z' };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICO[k] + '"/></svg>'; }

  /* ---------- the records ---------- */
  function all() { var l = sess() && sess().police; return Array.isArray(l) ? l : []; }
  function keep(C) {
    var l = all().slice(-MOST + 1), q = { id: (l.length ? l[l.length - 1].id : 0) + 1, d: Date.now(), s: Math.round(C.t), r: C.r, by: C.by, rd: C.road || '', out: C.out, pts: C.pts || 0, n: C.n || 1 }; ['v', 'lim', 'gap'].forEach(function (k) { if (C[k] != null) q[k] = C[k]; }); if (C.ref && C.ref !== R(C.r).ref) q.ref = C.ref; if (C.more && C.more.length) q.more = C.more.slice(0, 4);
    l.push(q); sess().police = l; var f = P.filed ? P.filed(q) : 0; if (f) q.rwf = f; saveProgress(); return last = q;
  }
  function seen(q) { if (q.ok) return; q.ok = 1; saveProgress(); }
  function find(id) { return all().find(function (q) { return q.id === +id; }); }
  function when(d) { var x = new Date(d), z = function (n) { return (n < 10 ? '0' : '') + n; }; return z(x.getDate()) + '/' + z(x.getMonth() + 1) + '/' + x.getFullYear() + ' ' + z(x.getHours()) + ':' + z(x.getMinutes()); }
  function clock(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function how(q) { return T('by_' + q.by); }
  function out(q) { return q.out === 'fled' ? L('Ntiwahagaze', 'You did not stop', 'Vous ne vous êtes pas arrêté') : T('o_' + q.out); }
  function pts(q) { return q.rwf ? CareerView.rwf(q.rwf) : q.pts ? q.pts + ' ' + T('pts') : ''; }
  function money(q) { return q.rwf ? L('Iyi mande ni iy’umukino mu Mwuga. Si amafaranga nyayo.', 'This fine belongs to the game in Career Mode. It is not real money.', 'Cette amende fait partie du jeu, en mode Carrière. Ce n’est pas de l’argent réel.') : T('money'); }
  function proof(q) {
    if (q.r === 'speed' && q.v != null) return q.v + ' km/h, ' + L('ntarengwa', 'limit', 'limite') + ' ' + q.lim + ' km/h'; if (q.r === 'metre') return L('Metero ', 'About ', 'Environ ') + q.gap + L(' gusa iruhande rw’igare', ' m beside the bicycle', ' m à côté du vélo'); if (q.r === 'gap') return L('Metero ' + q.gap + ' inyuma y’ikiri imbere, kuri ' + q.v + ' km/h', q.gap + ' m behind the vehicle ahead, at ' + q.v + ' km/h', q.gap + ' m derrière le véhicule, à ' + q.v + ' km/h');
    if (R(q.r).park) return L('Ikinyabiziga cyahagaze aho kitemerewe', 'The vehicle stood where this is not allowed', 'Le véhicule stationnait à un endroit interdit'); return q.v ? L('Byabaye ugenda kuri ', 'It happened at ', 'Faute commise à ') + q.v + ' km/h' : L('Byabonywe mu mwitozo', 'Seen during the practice', 'Constaté pendant l’exercice');
  }
  function law(q) { var k = q.ref || R(q.r).ref, M = MS.data(), x = J().refs[k] || M && M.refs[k]; return x ? '<p class="mis-law"><b>' + L('Ingingo ya ' + x.art + ' y’Iteka rya Perezida n° 85/01 (2002)', 'Article ' + x.art + ', Presidential Decree 85/01 (2002), original Kinyarwanda', 'Article ' + x.art + ', arrêté présidentiel 85/01 (2002), original en kinyarwanda') + '</b><q lang="rw">' + esc(x.quote) + '</q></p>' : ''; }
  /* one case in full: what, where, how it was recorded, why it matters, the rule, and what to do */
  function detail(q) {
    var r = R(q.r), row = function (a, b) { return b ? '<div><dt>' + a + '</dt><dd>' + esc(b) + '</dd></div>' : ''; }, man = q.by === 'foot' || q.by === 'moto' || q.by === 'car' || q.by === 'rad';
    return '<div class="enf-d"><p class="enf-sim">' + (man ? T('sim') : L('Umwitozo: iyi nyandiko si iya nyayo.', 'Training: this notice is simulated.', 'Exercice : cet avis est simulé.')) + '</p><dl>' + row(L('Umuhanda', 'Road', 'Route'), q.rd || L('Umuhanda udafite izina ku ikarita', 'A road without a name on the map', 'Route sans nom sur la carte')) + row(L('Igihe', 'Time', 'Heure'), when(q.d) + ' (' + L('umunota wa ', 'drive time ', 'temps de conduite ') + clock(q.s) + ')') + row(L('Uko byabonetse', 'Recorded by', 'Constaté par'), how(q)) + row(L('Ikimenyetso', 'Evidence', 'Élément constaté'), proof(q)) + (man && q.out !== 'fled' ? row(L('Umupolisi', 'Officer', 'Agent'), T('w_' + q.out)) : '') +
      row(L('Icyemezo', 'Outcome', 'Suite'), out(q) + (q.pts ? ': ' + pts(q) : '')) + row(L('Andi makosa', 'Also seen', 'Aussi constaté'), (q.more || []).map(function (k) { return A(R(k).t); }).join(', ')) + '</dl><h3>' + L('Impamvu ari ikosa', 'Why it is a violation', 'Pourquoi c’est une faute') + '</h3><p>' + A(r.why) + '</p>' + law(q) + '<p class="mis-safe"><b>' + L('Icyiza gukora', 'What to do instead', 'Ce qu’il faut faire') + ':</b> ' + A(r.do) + '</p>' + (q.n > 1 ? '<p>' + T('again') + '</p>' : '') + '<p class="muted">' + money(q) + '</p></div>';
  }

  /* ---------- the history ---------- */
  function item(q) { return '<li><button type="button" class="enf-i" ' + act('police', 'open', q.id) + '><i class="is-' + (q.by === 'cam' || q.by === 'red' || q.by === 'way' ? 'cam' : 'cop') + '">' + svg(q.by === 'cam' || q.by === 'red' || q.by === 'way' ? 'cam' : 'cop') + '</i><span><b>' + A(R(q.r).t) + '</b><small>' + esc([q.rd, how(q)].filter(Boolean).join(' · ')) + '</small><small>' + when(q.d) + '</small></span><em class="is-' + q.out + '">' + out(q) + (q.pts ? '<small>' + pts(q) + '</small>' : '') + (q.ok ? '' : '<small class="enf-new">' + L('Gishya', 'New', 'Nouveau') + '</small>') + '</em></button></li>'; }
  function card() {
    if (!J()) return ''; var l = all().slice().reverse(), n = function (f) { return l.filter(f).length; }, cam = n(function (q) { return /^(cam|red|way)$/.test(q.by); });
    return '<section class="card enf-c" id="enfCard"><h2>' + L('Uko wahuye na Polisi mu mwitozo', 'Your police encounters in training', 'Vos contrôles de police à l’exercice') + ' <span class="sm-tag">' + l.length + '</span></h2>' + (l.length ? '<p class="muted">' + L('Kamera: ' + cam + ' · Abapolisi: ' + (l.length - cam), 'Cameras: ' + cam + ' · Officers: ' + (l.length - cam), 'Caméras : ' + cam + ' · Agents : ' + (l.length - cam)) + '</p><ul class="enf-l">' + l.slice(0, 3).map(item).join('') + '</ul>' + (l.length > 3 ? '<button type="button" class="btn ghost" ' + act('police', 'list') + '>' + L('Reba byose', 'See all', 'Tout voir') + ' (' + l.length + ')</button>' : '') : '<p class="muted">' + L('Nta kosa ryanditswe. Nihagira umupolisi ukuhagarika cyangwa kamera ikwandika, bizajya hano.', 'Nothing recorded. When an officer stops you or a camera records you, it is listed here.', 'Rien d’enregistré. Un contrôle ou un passage devant une caméra s’ajoutera ici.') + '</p>') + '<p class="muted enf-m">' + T('money') + '</p></section>';
  }
  function list() { modal('<div class="enf-h"><h2>' + L('Uko wahuye na Polisi mu mwitozo', 'Your police encounters in training', 'Vos contrôles de police à l’exercice') + '</h2><ul class="enf-l">' + all().slice().reverse().map(item).join('') + '</ul></div>'); }
  function open(id) { var q = find(id); if (!q) return; var go = function () { modal('<h2>' + A(R(q.r).t) + '</h2>' + detail(q) + '<div class="ac-go">' + (all().length > 3 ? '<button type="button" class="btn ghost" ' + act('police', 'list') + '>' + L('Byose', 'All', 'Tout') + '</button>' : '') + '<button type="button" class="btn" ' + act('police', 'close') + '>' + L('Nabyumvise', 'Understood', 'Compris') + '</button></div>'); seen(q); }; if (MS.data()) go(); else MissionView.load().then(go, go); }
  /* in the profile the texts may not be there yet */
  function slot(id) { setTimeout(function () { var h = document.getElementById(id); if (!h) return; if (J()) { h.innerHTML = card(); return; } load().then(function () { h = document.getElementById(id); if (h) h.innerHTML = card(); }); }, 0); return '<div id="' + id + '"></div>'; }

  /* ---------- how often ---------- */
  function level() { if (P && P.D() && P.D().job) return 'mid'; var k = P && P.E.opt.pol; return EF.LEVELS[k] !== undefined ? k : 'mid'; }
  var NAMES = { off: ['Nta bapolisi', 'None', 'Aucun'], low: ['Gake', 'Rare', 'Rare'], mid: ['Bisanzwe', 'Normal', 'Normal'], high: ['Kenshi', 'Often', 'Souvent'] };
  function chips() { return '<h2 class="section-title">' + L('Polisi na kamera', 'Police checks and cameras', 'Contrôles de police et caméras') + '</h2><div class="chips ac-cats" role="group">' + Object.keys(NAMES).map(function (k) { return '<button type="button" class="chip' + (k === level() ? ' active' : '') + '" aria-pressed="' + (k === level()) + '" ' + act('academy', 'pol', k) + '>' + A(NAMES[k]) + '</button>'; }).join('') + '</div><p class="muted enf-m">' + L('Abapolisi baza gusa iyo ukoze ikosa, kandi si buri gihe.', 'Officers act only after a mistake, and not every time.', 'Les agents n’interviennent qu’après une faute, et pas à chaque fois.') + '</p>'; }
  function row() { return '<label class="ac-rg"><span>' + L('Polisi na kamera', 'Police and cameras', 'Police et caméras') + '</span><select data-ac-opt="pol">' + Object.keys(NAMES).map(function (k) { return '<option value="' + k + '"' + (k === level() ? ' selected' : '') + '>' + A(NAMES[k]) + '</option>'; }).join('') + '</select></label>'; }
  function change() { if (F && P.D() && !P.D().mis && F.level !== level() && !F.now) F.set(level()); }

  /* ---------- in the drive ---------- */
  function begin(D) { F = null; hail = null; soon = null; hide(); head(0); if (!J() || !D.r.c.free || D.mode === 'exam' || D.mode === 'demo') return; F = EF.make(D.r, { level: D.mis ? 'low' : level(), guide: D.mis ? 1 : 0, ready: ready }); }
  /* a patrol comes only when everything of it can be drawn */
  var NEED = { pmoto: [['police-moto']], police: [['car'], ['traffic-far-car'], ['police-kit']] };
  function ready(t) { var G = window.Ground3D && Ground3D.kit; return !G || NEED[t].map(function (q) { return G.here(G.model(q[0])); }).every(function (s) { return s === 1; }); }
  function on() { return !!(F && P.D() && F.run === P.D().r); }
  function note(id) { if (on()) F.note(id); }
  /* the camera says it with a notice of its own */
  function told() { return on() && F.level !== 'off'; }
  function head(y) { if (P && P.head) P.head(y, y ? 0.1 : 0); }
  function tell(s, sec) { hail = s ? { s: s, t: 0, every: sec || 0 } : null; }
  function tick(r) {
    if (!on()) return; var D = P.D(); change(); F.ev.splice(0).forEach(function (e) { ev(e, D); }); if (hail && r.t >= hail.t) { if (hail.t && !hail.every) { hail = null; return; } P.small('note.cop_', hail.s); hail.t = r.t + (hail.every || 4); }
    if (F.now && F.now.st === 'face' && !D.turned) { D.turned = 1; head(-1.02); } if (!F.now && D.turned) { D.turned = 0; head(0); }
    if (soon && r.t >= soon.t) { notice(soon.q); soon = null; } if (shown && D.time > shown.end) hide();
  }
  function ev(e, D) {
    var X = P.E, C = e.C; if (e.k === 'notice') { X.fx('shutter'); soon = { q: keep(C), t: D.r.t + 0.85 }; return; }
    if (e.k === 'hint') return P.toast(T('hint') + ': ' + A(R(e.r).t), 'is-mid', 'oneway_'); if (e.k === 'siren') return X.fx('siren', { k: e.E && e.E.by }); if (e.k === 'whistle') return X.fx('whistle', { k: 'stop', vol: 1 });
    if (e.k === 'pull') { hide(); return tell(T(e.E.a ? 'pull' : 'pullf'), 5); } if (e.k === 'where') return tell(MissionView.where(e.w), 5); if (e.k === 'come') return tell(T('come'), 12);
    if (e.k === 'panel') { tell(null); keep(C); return panel(C, D); } if (e.k === 'fled') { tell(null); keep(C); seen(last); P.toast(T('lost'), 'is-mid', 'cop_'); off(D); MissionView.fled(); return; } if (e.k === 'left') { off(D); return; } if (e.k === 'free') { off(D); P.small('note.cop_go', T('free')); }
  }
  function off(D) { D.el.classList.remove('is-stop'); var b = $('.ac-prep'); if (b.querySelector('.enf-p')) b.innerHTML = ''; }
  /* the officer's words: over the dashboard, like the stop in the missions */
  function panel(C, D) {
    $('.ac-say').classList.remove('is-on'); $('.ac-toast').classList.remove('is-on'); D.el.classList.add('is-stop'); P.E.fx('talk'); var m = D.v.moto;
    $('.ac-prep').innerHTML = '<div class="ac-learn mis-stop enf-p" role="dialog" aria-label="' + T('by_' + C.by) + '"><small>' + T('sim') + '</small><h2>' + A(R(C.r).t) + '</h2><p class="enf-w"><b>' + T('by_' + C.by) + '</b>' + (C.road ? ' · ' + esc(C.road) : '') + (C.r === 'speed' && C.v ? ' · ' + proof(C) : '') + '</p><p>“' + (C.out === 'move' ? T('hello').split('.')[0] + '.' : T(m ? 'hellom' : 'hello')) + ' ' + (C.n > 1 ? T('again') + ' ' : '') + T('w_' + C.out) + '”</p><p class="enf-o is-' + C.out + '"><b>' + T('o_' + C.out) + '</b>' + (C.pts ? ' ' + pts(last && last.r === C.r ? last : C) : '') + '</p><div><button type="button" class="btn ghost" data-o="enf" data-v="see">' + L('Ibisobanuro', 'Details', 'Détails') + '</button><button type="button" class="btn" data-o="enf" data-v="go">' + L('Komeza', 'Continue', 'Continuer') + '</button></div></div>';
  }
  /* after a camera: a few words beside the road, gone by themselves */
  function notice(q) {
    if (window.RoamView && !P.D().job && !RoamView.aid('vio')) return;
    var D = P.D(), b = $('.enf-n'); if (!b) { b = document.createElement('div'); b.className = 'enf-n'; b.setAttribute('role', 'status'); D.el.appendChild(b); } $('.ac-toast').classList.remove('is-on');
    b.innerHTML = svg('cam') + '<span><small>' + T('o_fine') + ' · ' + how(q) + '</small><b>' + (q.v != null && q.lim ? q.v + ' km/h <i>' + L('ntarengwa', 'limit', 'limite') + ' ' + q.lim + '</i>' : A(R(q.r).t)) + '</b><small>' + (q.rd ? esc(q.rd) + ' · ' : '') + pts(q) + '</small></span><button type="button" data-o="enf" data-v="see">' + L('Reba', 'Details', 'Détails') + '</button>';
    shown = { end: D.time + 9 }; at(); b.classList.add('is-on');
  }
  function at() { var D = P.D(), b = $('.enf-n'), o = D.el.getBoundingClientRect(), y = $('.ac-say').getBoundingClientRect(), p = $('.ac-place'), t = $('.ac-say').classList.contains('is-on') ? y.bottom + 6 : y.top, q = p && !p.hidden && p.getBoundingClientRect(); if (q && q.height && q.bottom > t) t = q.bottom + 6; b.style.left = Math.round(y.left - o.left) + 'px'; b.style.top = Math.round(t - o.top) + 'px'; }
  function hide() { shown = null; var b = P && P.D() && $('.enf-n'); if (b) b.classList.remove('is-on'); }
  function press(v) {
    var D = P.D(); if (v === 'go') { if (last) seen(last); head(0); return F.go(); } if (v === 'see') { hide(); if (!last) return; seen(last); D.paused = true; P.over(P.card(A(R(last.r).t), detail(last), [['enf" data-v="on', L('Nabyumvise', 'Understood', 'Compris'), '']])); return; } if (v === 'on') P.resume();
  }

  /* ---------- lamps and flashes, for ground3d.js ---------- */
  var BLUE = [0.16, 0.36, 1], RED = [1, 0.10, 0.07], WHITE = [1, 1, 0.97], AMBER = [1, 0.62, 0.12];
  function halos(l) {
    if (!on() || !P.W()) return l; var D = P.D(), W = P.W(), H = W.H, t = D.r.t, calm = CALM && CALM.matches, o = l || [], dark = /night|dusk/.test(D.wx), c, s, x, y;
    F.lamps(t, calm).forEach(function (q) { var a = q.a; c = Math.cos(a.h); s = Math.sin(a.h); x = a.x + c * q.al - s * q.la; y = a.y + s * q.al + c * q.la; var col = q.c === 'r' ? RED : BLUE, h = H(a.x, a.y) + q.up; o.push({ p: [x, h, y], r: 0.16, a: 0.9 * q.k, c: WHITE }, { p: [x, h, y], r: dark ? 1.15 : 0.75, a: (dark ? 0.8 : 0.7) * q.k, c: col }); if (q.up > 1.4) o.push({ p: [x, H(x, y) + 0.1, y], r: 4, w: 4, flat: 1, f: [1, 0, 0], a: (dark ? 0.32 : 0.1) * q.k, c: col }); });
    EF.flashes(t).forEach(function (q) {
      var h = H(q.x, q.y), a = q.a; c = Math.cos(q.h); s = Math.sin(q.h); x = q.x + c * 0.72 - s * 0.1; y = q.y + s * 0.72 + c * 0.1; var p = [x, h + q.up, y]; o.push({ p: p, r: 0.22, a: 0.8, c: AMBER }); if (calm || a < 0.01) return;
      /* the light itself, its glow, a thin streak of the lens, and what it throws on the road and on everything near */
      o.push({ p: p, r: 1.5, z: 1.2, a: a, c: WHITE }, { p: p, r: 0.9, z: 1.2, a: a, c: WHITE }, { p: p, r: 4.2, z: 3, a: a, c: WHITE }, { p: p, r: 9, z: 4, a: (dark ? 0.8 : 0.55) * a, c: WHITE }, { p: p, r: 20, z: 4, a: (dark ? 0.5 : 0.16) * a, c: WHITE }, { p: p, r: 8, z: 3, s: 0.03, a: 0.8 * a, c: WHITE }, { p: [x + c * 9, H(x + c * 9, y + s * 9) + 0.15, y + s * 9], r: 15, w: 9, flat: 1, f: [c, 0, s], a: (dark ? 0.8 : 0.5) * a, c: WHITE }, { p: [x, h + 0.12, y], r: 4, w: 4, flat: 1, f: [c, 0, s], a: 0.7 * a, c: WHITE });
    }); veil(t, calm); return o.length ? o : null;
  }
  /* the light also falls into the eye: for the same blink the whole picture is a little lighter, so that it is noticed when the camera stands behind a pillar or beside the picture */
  function veil(t, calm) { var l = calm ? [] : EF.flashes(t), a = 0, b = $('.enf-f'), d; l.forEach(function (q) { a = Math.max(a, q.a); }); if (!b) { if (!a) return; b = document.createElement('div'); b.className = 'enf-f'; d = P.D().el.querySelector('canvas'); d.parentNode.insertBefore(b, d.nextSibling); } a = (Math.round(a * (/night|dusk/.test(P.D().wx) ? 20 : 10)) / 20).toFixed(2); if (b.style.opacity !== a) b.style.opacity = a; }
  function cams() { return on() ? F.cams() : []; }

  function act_(n, v) { if (n === 'open') open(v); else if (n === 'list') list(); else if (n === 'close') { closeModal(); var h = document.getElementById('enfCard'); if (h) h.outerHTML = card(); } }
  window.EnforceView = { load: load, card: card, slot: slot, chips: chips, row: row, change: change, begin: begin, on: on, told: told, note: note, tick: tick, press: press, halos: halos, cams: cams, act: act_, wire: function (p) { P = p; }, state: function () { return F; } };
})();
