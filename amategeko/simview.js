/* The simulator's screens: list of scenarios, the modes, answers, feedback and progress. The scenarios are data (data/sims.json), the drawing
   and movement are sim.js. Uses the app's helpers (loc, act, go, sess, ...) when a screen is shown, never while loading. */
(function () {
  'use strict';
  var DATA = null, SV = null, P = [], lab = 0;          // SV: the open session {key, title, list:[{s,r}], mode, i, ans, order, done, look}; P: players on the page
  var LV = { 1: ['Abatangizi', 'Beginner', 'Débutant'], 2: ['Hagati', 'Intermediate', 'Intermédiaire'], 3: ['Ababimenyereye', 'Advanced', 'Avancé'] };
  var KIND = { car: ['Imodoka', 'Car', 'Voiture'], carside: ['Imodoka', 'Car', 'Voiture'], bus: ['Bisi', 'Bus', 'Bus'], truck: ['Ikamyo', 'Truck', 'Camion'], moto: ['Moto', 'Motorcycle', 'Moto'], motoside: ['Moto', 'Motorcycle', 'Moto'], bike: ['Umunyegare', 'Cyclist', 'Cycliste'], ped: ['Umuntu', 'Person', 'Personne'], child: ['Umwana', 'Child', 'Enfant'], ball: ['Umupira', 'Ball', 'Ballon'], cow: ['Inka', 'Cow', 'Vache'], cones: ['Imirimo mu muhanda', 'Roadworks', 'Travaux'], sign: ['Icyapa', 'Sign', 'Panneau'] };
  var MODES = { watch: ['Reba', 'Watch', 'Regarder'], guided: ['Mfasha', 'Guided', 'Guidé'], solo: ['Njyenyine', 'On my own', 'Seul'], compare: ['Gereranya', 'Compare', 'Comparer'] };
  var HELP = {
    watch: ['Reba uko bikorwa neza. Nta kibazo.', 'See how it is done. No questions.', 'Voyez comment faire. Sans question.'], guided: ['Hitamo, uhite ubona impamvu.', 'Decide and see why at once.', 'Décidez et voyez aussitôt pourquoi.'],
    solo: ['Hitamo nta bufasha. Ibisubizo biza ku iherezo.', 'Decide without help. Feedback comes at the end.', 'Décidez sans aide. Le bilan vient à la fin.'], compare: ['Reba igikwiye n’ikidakwiye icyarimwe.', 'See the safe and the unsafe way together.', 'Voyez ensemble la bonne et la mauvaise façon.']
  };
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (id) { return document.getElementById(id); };
  var hazard = function (r) { return !!r.hazards; }, book = function () { var p = sess(); return p.sims || {}; };
  function halt() { P.forEach(function (p) { p.stop(); }); P = []; cancelAnimationFrame(lab); }
  function shuffled(n) { var a = [], i, j, x; for (i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

  /* ---------- what to do next, with the reason ---------- */
  function advice() {
    var b = book(), list = DATA.sims, part = function (s) { return ((b[s.id] || {}).miss || []).length / s.rounds.length; }, low = list.filter(function (s) { return part(s) > .3; }).sort(function (x, y) { return part(y) - part(x); })[0];
    if (low) return { s: low, why: L('Ibyo utarakora neza: ' + b[low.id].miss.length + '. Ongera ugerageze.', 'Situations you still get wrong: ' + b[low.id].miss.length + '. Try again.', 'Situations encore manquées : ' + b[low.id].miss.length + '. Réessayez.') };
    var weak = weakCatsFrom(S.qstats, DB.questions).filter(function (w) { return w.seen >= 3 && w.acc < .7; }), hit = null;
    weak.some(function (w) { var s = list.find(function (x) { return !b[x.id] && x.cats[0] === w.cat; }) || list.find(function (x) { return !b[x.id] && x.cats.indexOf(w.cat) >= 0; }); if (s) hit = { s: s, why: L('Ukunze kwibeshya ku bibazo bya: ' + catLabel(w.cat) + '.', 'You often miss questions about: ' + catLabel(w.cat) + '.', 'Vous vous trompez souvent sur : ' + catLabel(w.cat) + '.') }; return !!s; });
    if (hit) return hit;
    var next = list.filter(function (s) { return !b[s.id]; }).sort(function (x, y) { return x.lvl - y.lvl; })[0];
    if (next) return { s: next, why: Object.keys(b).length ? L('Ni wo mwitozo ukurikira utarakora.', 'It is the next one you have not tried.', 'C’est le prochain que vous n’avez pas essayé.') : L('Ni byiza gutangirira hano.', 'A good place to start.', 'Un bon point de départ.') };
    var miss = list.find(function (s) { return (b[s.id].miss || []).length; });
    return miss ? { s: miss, why: L('Hari aho wibeshye utarakosora.', 'There is a mistake here you have not fixed yet.', 'Il reste une erreur à corriger ici.') } : { s: null, why: L('Imyitozo yose wayikoze neza. Isuzume ku myitozo ivanze.', 'You have done every scenario well. Now test yourself on a mix.', 'Tous les scénarios sont réussis. Testez-vous sur un mélange.') };
  }

  /* ---------- the list ---------- */
  function first(s) { return s.rounds.find(function (r) { return !r.lab; }); }
  function thumb(box, s) { var r = Object.assign({}, first(s), { flat: 1 }), p = Sim.mount(box, r, null, null); p.seek(r.ask ? r.ask.at : 7.4); p.stop(); var g = box.querySelector('svg'); if (g) g.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
  function badge(s) { var x = book()[s.id]; if (!x) return '<span class="sm-tag is-new">' + L('Ntarakorwa', 'Not tried yet', 'Pas encore fait') + '</span>'; var all = x.last[0] === x.last[1]; return '<span class="sm-tag ' + (all ? 'is-ok' : 'is-mid') + '">' + (all ? '✓ ' : '↻ ') + x.last.join('/') + '</span>'; }
  /* the topics of the list and of the menu. A simulation that is named nowhere is still in "all" */
  var TOPIC = [
    ['junction', ['Amasangano', 'Junctions and roundabouts', 'Carrefours et giratoires'], ['priority', 'roundabout', 'turning']],
    ['road', ['Umwanya no kunyuranaho', 'Position and overtaking', 'Position et dépassement'], ['position', 'overtaking', 'meeting']],
    ['people', ['Abanyamaguru n’amagare', 'Pedestrians and cyclists', 'Piétons et cyclistes'], ['pedestrians', 'sharing']],
    ['signs', ['Ibyapa, amatara n’umupolisi', 'Signs, lights and officers', 'Panneaux, feux et agents'], ['signs', 'lights']],
    ['speed', ['Umuvuduko, intera, guhagarara', 'Speed, distance and parking', 'Vitesse, distance et arrêt'], ['speed', 'distance', 'parking']],
    ['hard', ['Imvura, ijoro n’impanuka', 'Rain, night and emergencies', 'Pluie, nuit et urgences'], ['conditions', 'emergency']],
    ['hazard', ['Kubona ibyago hakiri kare', 'Hazard perception', 'Perception des dangers'], ['hazards', 'hazards2']]], ONLY = 'all';
  function topic(k) { return TOPIC.find(function (x) { return x[0] === k; }); }
  function topicChips() { return '<div class="chips sm-topics" role="group" aria-label="' + L('Ibyiciro', 'Topics', 'Thèmes') + '">' + [['all', ['Byose', 'All', 'Toutes']]].concat(TOPIC).map(function (x) { return '<button type="button" class="chip' + (x[0] === ONLY ? ' active' : '') + '" aria-pressed="' + (x[0] === ONLY) + '" ' + act('sim', 'topic', x[0]) + '>' + A(x[1]) + '</button>'; }).join('') + '</div>'; }
  function cardOf(s) { var hz = s.rounds.some(hazard); return '<button type="button" class="sm-card" ' + act('sim', 'open', s.id) + '><span class="sm-pic pl-pic" aria-hidden="true">' + Play.pic('sim-' + s.id) + '</span><span class="sm-card-t"><b>' + loc(s.title) + '</b><span class="muted">' + loc(s.goal) + '</span><span class="sm-meta">' + badge(s) + '<span>' + s.rounds.length + ' ' + (hz ? L('videwo', 'clips', 'séquences') : L('ibyemezo', 'decisions', 'décisions')) + '</span></span></span></button>'; }
  function topicPage() {
    var x = topic(ONLY), l = x[2].map(get).filter(Boolean), n = l.filter(function (s) { return book()[s.id]; }).length;
    view().innerHTML = '<div class="sm-home"><h1>' + A(x[1]) + '</h1><p class="muted">' + L('Wakoze ' + n + ' kuri ' + l.length + '.', n + ' of ' + l.length + ' done.', n + ' sur ' + l.length + ' faites.') + ' ' + L('Reba uko ibintu bimeze, hitamo icyo ukora, urebe n’icyo bitera.', 'Look at the situation, choose what to do and see what happens.', 'Observez la situation, choisissez et voyez ce qui se passe.') + '</p>' + topicChips() + '<div class="sm-list">' + l.map(cardOf).join('') + '</div></div>'; slide();
  }
  function slide() { var c = view().querySelector('.sm-topics'), b = c && c.querySelector('.active'); if (b) c.scrollLeft = b.offsetLeft - c.offsetLeft - 16; }
  function landing() {
    if (ONLY !== 'all') return topicPage();
    var b = book(), list = DATA.sims, a = advice(), done = list.filter(function (s) { return b[s.id]; }), ok = 0, all = 0, hf = 0, ha = 0;
    list.forEach(function (s) { var x = b[s.id]; if (x) { ok += x.ok || 0; all += x.all || 0; hf += x.hf || 0; ha += x.ha || 0; } });
    var recent = done.slice().sort(function (x, y) { return b[y.id].t - b[x.id].t; }).slice(0, 3), mix = function (k) { return b[k] ? L('Ubushize: ', 'Last time: ', 'Dernière fois : ') + b[k].last.join('/') : L('Ntarakorwa', 'Not tried yet', 'Pas encore fait'); };
    view().innerHTML = '<div class="sm-home"><section class="sm-hero"><div class="sm-hero-t"><h1>' + L('Witoze gufata ibyemezo mu muhanda', 'Practise decisions on the road', 'Entraînez-vous à décider sur la route') + '</h1><p>' + L('Reba uko ibintu bimeze, hitamo icyo ukora, urebe n’icyo bitera.', 'Look at the situation, choose what to do and see what happens.', 'Observez la situation, choisissez et voyez ce qui se passe.') + '</p>' +
      '<div class="sm-next"><small>' + L('Icyo tukugira inama yo gukora', 'Recommended next', 'Conseillé maintenant') + '</small><b>' + (a.s ? loc(a.s.title) : L('Isuzuma rivanze', 'Mixed assessment', 'Évaluation mixte')) + '</b><span>' + a.why + '</span></div>' +
      '<button type="button" class="btn sign" ' + (a.s ? act('sim', 'open', a.s.id, 'guided') : act('sim', 'mix', 'test')) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + Play.pic('sim-' + (a.s || list[6]).id, 1) + '</div></section>' +
      '<div class="sm-stats"><div><b>' + done.length + '<small>/' + list.length + '</small></b><span>' + L('Imyitozo wakoze', 'Scenarios done', 'Scénarios faits') + '</span></div><div><b>' + (all ? pct(ok, all) + '<small>%</small>' : '0') + '</b><span>' + L('Ibyemezo bikwiye', 'Right decisions', 'Bonnes décisions') + '</span></div><div><b>' + (ha ? pct(hf, ha) + '<small>%</small>' : '0') + '</b><span>' + L('Ibyago wabonye', 'Hazards spotted', 'Dangers repérés') + '</span></div></div>' +
      (done.length ? '' : '<ol class="sm-how"><li><b>' + L('Reba', 'Look', 'Observez') + '</b><span>' + L('Imodoka iragenda, igahagarara aho ugomba guhitamo.', 'The scene plays and stops where you must decide.', 'La scène avance et s’arrête au moment de décider.') + '</span></li><li><b>' + L('Hitamo', 'Decide', 'Décidez') + '</b><span>' + L('Nta gihe ntarengwa. Tekereza mbere yo gusubiza.', 'There is no time limit. Think first.', 'Sans limite de temps. Réfléchissez d’abord.') + '</span></li><li><b>' + L('Sobanukirwa', 'Understand', 'Comprenez') + '</b><span>' + L('Reba impamvu n’ingingo y’itegeko bishingiyeho.', 'See the reason and the article behind it.', 'Voyez la raison et l’article correspondant.') + '</span></li></ol>') +
      (recent.length ? '<h2 class="section-title">' + L('Ibyo uheruka gukora', 'Recently practised', 'Récemment pratiqué') + '</h2><div class="links">' + recent.map(function (s) { return '<button type="button" class="link" ' + act('sim', 'open', s.id) + '><span class="t-ico">🕘</span><span class="link-t"><b>' + loc(s.title) + '</b><span>' + L('Ubushize', 'Last time', 'Dernière fois') + ': ' + b[s.id].last.join('/') + ' · ' + L('ayo hejuru', 'best', 'meilleur') + ': ' + b[s.id].best.join('/') + '</span></span></button>'; }).join('') + '</div>' : '') +
      topicChips() + [1, 2, 3].map(function (n) { return '<h2 class="section-title">' + A(LV[n]) + '</h2><div class="sm-list">' + list.filter(function (s) { return s.lvl === n; }).map(cardOf).join('') + '</div>'; }).join('') +
      '<h2 class="section-title">' + L('Isuzume', 'Test yourself', 'Testez-vous') + '</h2><div class="links"><button type="button" class="link" ' + act('sim', 'mix', 'test') + '><span class="t-ico">📝</span><span class="link-t"><b>' + L('Isuzuma', 'Assessment', 'Évaluation') + '</b><span>' + L('Icyemezo kimwe kuri buri mwitozo. Ibisubizo ku iherezo.', 'One situation from each scenario. Feedback at the end.', 'Une situation par scénario. Bilan à la fin.') + ' ' + mix('_test') + '</span></span></button><button type="button" class="link" ' + act('sim', 'mix', 'challenge') + '><span class="t-ico">🎯</span><span class="link-t"><b>' + L('Umwitozo ukomeye', 'Challenge', 'Défi') + '</b><span>' + L('Ibigoye n’ibyo wibeshyeho. Ubireba rimwe gusa.', 'The hard ones and those you missed. You see each once.', 'Les plus difficiles et vos erreurs. Une seule lecture.') + ' ' + mix('_challenge') + '</span></span></button></div>' +
      '<p class="muted sm-note">' + L('Iyi ni imyitozo yo kwiga. Ntisimbura umwarimu wo gutwara, kandi si icyemezo cy’uko witeguye gutwara. Amategeko akoreshwa hano ategereje gusuzumwa n’umunyamategeko.', 'This is a learning aid. It does not replace a driving instructor and does not certify that you are ready to drive. The rules used here are still waiting for a lawyer’s review.', 'Ceci est un outil d’apprentissage. Il ne remplace pas un moniteur et ne certifie pas que vous êtes prêt à conduire. Les règles utilisées attendent la relecture d’un juriste.') + '</p>' + moreLinks(['diagrams', 'signs', 'practice']) + '</div>';
  }
  /* a session left in the middle can be taken up again, until the app is closed */
  var HELD = null;
  function hold() { if (!SV || SV.done || SV.part || (SV.mode !== 'guided' && SV.mode !== 'solo') || !SV.ans.some(Boolean)) return; var i = SV.ans[SV.i] ? SV.i + 1 : SV.i; if (i < SV.list.length) HELD = { who: S.currentPhone, s: SV, i: i }; }
  function get(id) { return DATA.sims.find(function (s) { return s.id === id; }); }

  /* ---------- sessions ---------- */
  function start(o) { SV = Object.assign({ i: 0, ans: [], order: [], done: false, look: null }, o); SV.list.forEach(function (x, n) { var op = x.r.ask && x.r.ask.o; SV.order[n] = !op ? [] : op[0].zone || op[0].kmh ? op.map(function (_, k) { return k; }) : shuffled(op.length); if (x.r.ask && x.r.ask.type === 'order' && SV.order[n].every(function (k, j) { return k === j; })) SV.order[n].reverse(); }); }
  function open(id, mode) { var s = get(id); if (mode === 'compare' && !s.rounds.some(function (r) { return r.bad; })) mode = 'guided'; if (HELD && HELD.s.key === id) HELD = null; start({ key: id, title: s.title, mode: mode || 'guided', list: s.rounds.map(function (r) { return { s: s, r: r }; }) }); }
  function mix(kind) {
    var list = [], b = book(), pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    if (kind === 'test') list = DATA.sims.map(function (s) { return { s: s, r: s.rounds.some(hazard) ? s.rounds[1] : pick(s.rounds) }; });
    else {
      var pool = []; DATA.sims.forEach(function (s) { s.rounds.forEach(function (r, n) { if (!hazard(r)) pool.push({ s: s, r: r, w: ((b[s.id] || {}).miss || []).indexOf(n) >= 0 ? 9 : s.lvl + Math.random() * 1.5 }); }); });
      list = pool.sort(function (x, y) { return y.w - x.w; }).slice(0, 7).map(function (x) { return { s: x.s, r: x.r }; }); var h = pick(DATA.sims.filter(function (s) { return s.rounds.some(hazard); })); list.push({ s: h, r: h.rounds[2] });
    }
    start({ key: '_' + kind, mode: 'solo', once: kind === 'challenge', list: list, title: kind === 'test' ? { rw: 'Isuzuma', en: 'Assessment', fr: 'Évaluation' } : { rw: 'Umwitozo ukomeye', en: 'Challenge', fr: 'Défi' } });
  }
  /** Points of one finished round: [right, possible]. */
  function points(n) { var r = SV.list[n].r, a = SV.ans[n]; if (hazard(r)) { var got = a ? Object.keys(a.found).length : 0, extra = a ? a.extra : 0; return [Math.max(0, got - Math.floor(extra / 3)), r.hazards.length]; } return [a && a.ok ? 1 : 0, 1]; }
  function total() { return SV.list.reduce(function (z, _, n) { var p = points(n); return [z[0] + p[0], z[1] + p[1]]; }, [0, 0]); }
  function finish() {
    SV.done = true; SV.look = null; var p = sess(), b = p.sims = Object.assign({}, p.sims), T = total(), now = Date.now(), x = Object.assign({ n: 0 }, b[SV.key]);
    x.n++; SV.before = SV.part ? null : x.last || null; x.t = now; if (SV.part && x.last) { /* a few questions again: the score of the whole scenario stays */ } else { x.last = T; } if (!SV.part && (!x.best || T[0] / T[1] >= x.best[0] / x.best[1])) x.best = T; b[SV.key] = x;
    SV.list.forEach(function (q, n) {              // every answer also counts for its own scenario, mixed sessions included
      var own = q.s.id === SV.key, y = own ? x : b[q.s.id] ? Object.assign({}, b[q.s.id]) : null, k = q.s.rounds.indexOf(q.r), pt = points(n); if (!y) return;
      y.miss = (y.miss || []).filter(function (m) { return m !== k; }); if (pt[0] < pt[1]) y.miss.push(k);
      if (hazard(q.r)) { y.hf = (y.hf || 0) + Object.keys((SV.ans[n] || { found: {} }).found).length; y.ha = (y.ha || 0) + pt[1]; } else { y.ok = (y.ok || 0) + pt[0]; y.all = (y.all || 0) + 1; } b[q.s.id] = y;
    });
    bumpDaily(); saveProgress(); show();
  }

  /* ---------- the parts of a round ---------- */
  function status(r) { return r.status === 'legal' ? L('Bishingiye ku itegeko. Bitegereje isuzuma ry’umunyamategeko.', 'Based on the law. Waiting for a lawyer’s review.', 'Fondé sur la loi. En attente de relecture par un juriste.') : r.status === 'model' ? L('Icyitegererezo cyoroheje cyo kwigisha. Imodoka nyayo ishobora guhagarara kure kurushaho.', 'A simplified teaching model. A real car may need more distance.', 'Modèle pédagogique simplifié. Une vraie voiture peut avoir besoin de plus de distance.') : L('Inama y’umutekano, si ingingo y’itegeko. Itegereje isuzuma ry’umwarimu wo gutwara.', 'Safety advice, not a rule from the law. Waiting for a driving instructor’s review.', 'Conseil de sécurité, pas une règle de loi. En attente de relecture par un moniteur.'); }
  function law(r) {
    return '<section class="card sm-law">' + ['ref', 'ref2'].filter(function (k) { return r[k]; }).map(function (k) { var q = r[k], own = q.doc === 'law_014_2026'; return '<b>⚖️ ' + (own ? L('Ingingo ya ' + q.art + ' y’Itegeko n° 014/2026', 'Article ' + q.art + ', Law 014/2026, original Kinyarwanda', 'Article ' + q.art + ', loi 014/2026, original en kinyarwanda') : L('Ingingo ya ' + q.art + ' y’Iteka rya Perezida n° 85/01 (2002)', 'Article ' + q.art + ', Presidential Decree 85/01 (2002), original Kinyarwanda', 'Article ' + q.art + ', arrêté présidentiel 85/01 (2002), original en kinyarwanda')) + '</b><blockquote lang="rw">' + esc(q.quote) + '</blockquote><button type="button" class="btn sm ghost" ' + act('openLaw', q.doc, q.page) + '>' + L('Soma mu itegeko', 'Read in the document', 'Lire dans le document') + ' (' + t('page').toLowerCase() + ' ' + q.page + ')</button>'; }).join('') + '<p class="muted">' + status(r) + '</p></section>';
  }
  function verdict(ok, text, more) { return '<div class="explain ' + (ok ? 'is-ok' : 'is-bad') + '"><b>' + (ok ? '✅ ' + t('correct') : '❌ ' + t('wrong')).replace(/[.!]*$/, '.') + '</b> ' + text + (more || '') + '</div>'; }
  function right(r) { return r.ask.type === 'order' ? r.ask.o.map(function (o) { return loc(o.x); }).join(' → ') : loc(r.ask.o.find(function (o) { return o.ok; }).x); }
  function why(r, a) { if (r.ask.type === 'order') return loc(r.ask.why); var o = r.ask.o[a.p]; return loc(o.y) + (a.ok ? '' : ' <span class="sm-right"><b>' + L('Igikwiye', 'The right choice', 'Le bon choix') + ':</b> ' + right(r) + '. ' + loc(r.ask.o.find(function (x) { return x.ok; }).y) + '</span>'); }
  function caption(r, at, bad) { var c = ''; (r.say || []).forEach(function (x) { if (at >= x[0]) c = loc(x[1]); }); return bad ? loc(r.bad.say) : c; }
  function button(id, html, cls) { return '<button type="button" class="btn ' + (cls || 'ghost') + '" id="' + id + '">' + html + '</button>'; }
  function head(bare) {
    var one = SV.key[0] !== '_', s = SV.list[0].s, can = one && s.rounds.some(function (r) { return r.bad; });
    return '<div class="np-row"><button type="button" class="btn ghost sm" ' + act('sim', SV.look != null ? 'result' : 'close') + '>← ' + (SV.look != null ? L('Ibisubizo', 'Result', 'Bilan') : t('back')) + '</button>' + (bare ? '' : '<div class="sm-h"><h1>' + loc(SV.title) + '</h1>' + (one ? '<p class="muted">' + loc(s.goal) + '</p>' : '') + '</div>') +
      (one && SV.look == null ? '<div class="sm-modes" role="group" aria-label="' + L('Uburyo', 'Mode', 'Mode') + '">' + Object.keys(MODES).filter(function (k) { return k !== 'compare' || can; }).map(function (k) { return '<button type="button" class="chip' + (SV.mode === k ? ' active' : '') + '" aria-pressed="' + (SV.mode === k) + '" ' + act('sim', 'open', s.id, k) + '>' + A(MODES[k]) + '</button>'; }).join('') + '</div></div><p class="muted sm-help">' + A(HELP[SV.mode]) + '</p>' : '</div>');
  }
  function dots(list, i) { return '<div class="sm-dots" role="img" aria-label="' + (i + 1) + ' ' + t('of') + ' ' + list.length + '">' + list.map(function (_, n) { return '<i class="' + (n === i ? 'on' : n < i ? 'was' + (SV.mode === 'guided' && SV.ans[n] && points(n)[0] < points(n)[1] ? ' no' : '') : '') + '"></i>'; }).join('') + '<span>' + (i + 1) + '/' + list.length + '</span></div>'; }
  /** The top of every scene and activity: what it is, what it teaches and how far one is. */
  function strip(ic, title, sub, i, n) { return '<div class="np-top"><span class="np-ic" aria-hidden="true">' + ic + '</span><div class="np-t"><h1>' + title + '</h1><small>' + sub + '</small></div><span class="np-n" aria-hidden="true"><b>' + (i + 1) + '</b>/' + n + '</span>' + Play.sound.panel() + '</div>'; }
  function frame(list, i, side, bar) {
    var r = list[i].r, one = SV.key[0] !== '_';
    view().innerHTML = '<div class="sm">' + head(true) + '<div class="sm-cols"><div class="sm-stage">' + strip('🛞', loc(SV.title), one ? loc(list[i].s.goal) : loc(list[i].s.title), i, list.length) + dots(list, i) + '<div class="sm-box" id="smBox" role="img" aria-label="' + esc(loc(r.see)) + '"></div><p id="smNow" aria-live="polite"></p><div class="sm-bar">' + bar + '</div></div><div class="sm-side">' + '<p class="sm-see">' + loc(r.see) + '</p>' + side + '</div></div></div>';
  }
  function controls(p, from, limit) {
    var play = $('smPlay'), slow = $('smSlow'), again = $('smAgain');
    if (play) play.onclick = function () { if (p().playing) p().pause(); else p().play(limit(), null); };
    if (again) again.onclick = function () { p().seek(from()); p().play(limit(), null); };
    if (slow) slow.onclick = function () { var on = p().rate === 1; p().rate = on ? .4 : 1; slow.setAttribute('aria-pressed', on); slow.classList.toggle('on', on); };
  }
  var BAR = function () { return button('smPlay', '▶', 'accent') + button('smAgain', '↻ ' + L('Ongera', 'Replay', 'Revoir')) + '<button type="button" class="btn ghost" id="smSlow" aria-pressed="false">' + L('Buhoro', 'Slow', 'Ralenti') + '</button>'; };
  function face(on) { var b = $('smPlay'); if (b && b.dataset.on !== String(on)) { b.dataset.on = on; b.innerHTML = on ? '⏸ ' + L('Hagarika', 'Pause', 'Pause') : '▶ ' + L('Tangira', 'Play', 'Lire'); } }
  function say(x) { var n = $('smNow'); if (n && n.textContent !== x) n.textContent = x; }
  function nextBtn(i, n) { return '<button type="button" class="btn wide" id="smNext">' + (i + 1 < n ? L('Komeza', 'Continue', 'Continuer') : SV.mode === 'watch' || SV.mode === 'compare' ? L('Noneho ubikore', 'Now try it yourself', 'À vous maintenant') : L('Reba ibisubizo', 'See the result', 'Voir le bilan')) + ' →</button>'; }
  function narrow() { return matchMedia('(max-width: 860px)').matches; }
  function step(d) { SV.i += d; SV.t = 0; show(); view().scrollTop = 0; var c = view().querySelector('.sm-cols'); if (c && narrow()) c.scrollIntoView(); }       // on a phone the next scene starts at the top of the screen

  /* ---------- watch ---------- */
  function watch(x, i, list) {
    var r = x.r, last = i + 1 >= list.length;
    if (r.lab) { frame(list, i, '<div id="smLab"></div><div id="smFb" class="sm-fb"><p>' + loc(r.say[0][1]) + '</p></div>' + (SV.look == null ? nextBtn(i, list.length) : '') + law(r), ''); labStage(r, null, true); next(last); return; }
    var hz = hazard(r), sc = hz ? Object.assign({}, r, { show: [] }) : r;
    frame(list, i, '<div class="sm-fb">' + (hz ? '<ul class="sm-hz">' + r.hazards.map(function (h) { return '<li data-h="' + h.id + '"><b>' + loc(h.x) + '</b><span>' + loc(h.y) + '</span></li>'; }).join('') + '</ul>' : '<p><b>' + loc(r.ask.q) + '</b><br>' + right(r) + '</p><p class="muted">' + (r.ask.type === 'order' ? loc(r.ask.why) : loc(r.ask.o.find(function (o) { return o.ok; }).y)) + '</p>') + '</div>' + (SV.look == null ? nextBtn(i, list.length) : '') + law(r), BAR());
    var p = Sim.mount($('smBox'), sc, null, function (at, on) {
      face(on); if (!hz) return say(caption(r, at));
      var now = r.hazards.filter(function (h) { return at >= h.from && at <= h.to; }); sc.show = now.map(function (h) { return h.id; }); say(now.length ? loc(now[0].x) + '. ' + loc(now[0].y) : '');
      view().querySelectorAll('.sm-hz li').forEach(function (li) { li.classList.toggle('on', sc.show.indexOf(li.dataset.h) >= 0); });
    }); P.push(p); controls(function () { return p; }, function () { return 0; }, function () { return null; }); p.play(null, null); next(last);
  }
  function next(last) { var b = $('smNext'); if (b) b.onclick = function () { if (!last) return step(1); if (SV.mode === 'watch' || SV.mode === 'compare') { open(SV.key, 'guided'); show(); } else finish(); }; }

  /* ---------- compare the unsafe and the safe way ---------- */
  function compare() {
    var list = SV.list.filter(function (x) { return x.r.bad; }), i = Math.min(SV.i, list.length - 1), r = list[i].r, two = [];
    view().innerHTML = '<div class="sm">' + head() + dots(list, i) + '<p class="sm-see">' + loc(r.see) + '</p><div class="sm-two"><figure class="sm-stage is-bad"><figcaption>✕ ' + L('Ibidakwiye', 'Unsafe', 'Dangereux') + '</figcaption><div class="sm-box" id="smBad" role="img" aria-label="' + esc(loc(r.bad.say)) + '"></div><p>' + loc(r.bad.say) + '</p></figure><figure class="sm-stage is-ok"><figcaption>✓ ' + L('Ibikwiye', 'Safe', 'Sûr') + '</figcaption><div class="sm-box" id="smGood" role="img" aria-label="' + esc(right(r)) + '"></div><p>' + right(r) + '. ' + (r.ask.type === 'order' ? loc(r.ask.why) : loc(r.ask.o.find(function (o) { return o.ok; }).y)) + '</p></figure></div><div class="sm-bar sm-bar-2">' + BAR() + '</div>' + nextBtn(i, list.length) + law(r) + '</div>';
    var paint = function () { face(two.some(function (p) { return p.playing; })); };
    two.push(Sim.mount($('smBad'), r, r.bad, paint), Sim.mount($('smGood'), r, null, paint)); P = P.concat(two);
    var all = { get playing() { return two.some(function (p) { return p.playing; }); }, get rate() { return two[0].rate; }, set rate(v) { two.forEach(function (p) { p.rate = v; }); }, play: function () { two.forEach(function (p) { p.play(null, null); }); }, pause: function () { two.forEach(function (p) { p.pause(); }); }, seek: function (x) { two.forEach(function (p) { p.seek(x); }); } };
    controls(function () { return all; }, function () { return 0; }, function () { return null; }); all.play();
    SV.i = i; $('smNext').onclick = function () { if (i + 1 < list.length) return step(1); open(SV.key, 'guided'); show(); };
  }

  /* ---------- a decision ---------- */
  function decide(x, i) {
    var r = x.r, q = r.ask, solo = SV.mode === 'solo', ord = q.type === 'order', o = SV.order[i], p = null, seq = [], opts = function () { return view().querySelectorAll('#smAsk .opt'); };
    frame(SV.list, i, '<section class="card" id="smAsk"><b id="smQ">' + loc(q.q) + '</b><div role="group" aria-labelledby="smQ">' + o.map(function (k, n) { return '<button type="button" class="opt" data-k="' + k + '"><span class="k">' + (ord ? '' : n + 1) + '</span><span>' + loc(q.o[k].x) + '</span></button>'; }).join('') + '</div>' + (ord ? '<button type="button" class="btn sm ghost" id="smClear" hidden>↻ ' + L('Tangira urutonde bundi bushya', 'Start the order again', 'Recommencer l’ordre') + '</button>' : '') + (solo ? '' : '<button type="button" class="btn sm ghost" id="smHint" aria-expanded="false">' + L('Mpa inyunganizi', 'Give me a hint', 'Un indice') + '</button><p id="smHintT" class="sm-hint" hidden>' + loc(q.hint) + '</p>') + '</section><div id="smFb" class="sm-fb" aria-live="polite"></div><div id="smGo"></div>' + (r.lab ? '<div id="smLab"></div>' : '') + '<div id="smLaw"></div>', r.lab ? '' : BAR());
    if (!SV.ans[i]) Play.sound.fresh(); else Voice.stop();
    var a = SV.ans[i], good = function () { p = swap(null); p.seek(q.at); p.play(null, null); }, wrong = function () { p = swap(r.bad); p.seek(Math.min(q.at, r.bad.T)); p.play(null, null); };
    function swap(v) { if (p) { var i0 = P.indexOf(p); if (i0 >= 0) P.splice(i0, 1); p.stop(); } var rate = p ? p.rate : 1; p = Sim.mount($('smBox'), r, v, function (at, on) { face(on); if (!SV) return; if (SV.ans[i]) say(caption(r, at, v)); }); p.rate = rate; P.push(p); if (!v) zones(); $('smBox').classList.toggle('is-near', !!v); return p; }
    function zones() {
      var z = p.view.zones; if (!z || !q.o[0].zone) return; var done = SV.ans[i];
      z.innerHTML = q.o.map(function (c, k) { var b = c.zone, cls = done && !solo ? (c.ok ? ' ok' : done.p === k ? ' no' : '') : ''; return '<g class="sm-zone' + cls + '" data-k="' + k + '"><rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" rx="8"/><circle cx="' + (b[0] + 16) + '" cy="' + (b[1] + b[3] / 2) + '" r="10"/><text x="' + (b[0] + 16) + '" y="' + (b[1] + b[3] / 2 + 4) + '" text-anchor="middle">' + (k + 1) + '</text></g>'; }).join('');
      if (!done) z.querySelectorAll('.sm-zone').forEach(function (g) { g.addEventListener('click', function () { pick(+g.dataset.k); }); });
    }
    function pick(k) {
      if (SV.ans[i]) return;
      if (ord) { if (seq.indexOf(k) >= 0) return; seq.push(k); $('smClear').hidden = false; opts().forEach(function (b) { var n = seq.indexOf(+b.dataset.k); b.querySelector('.k').textContent = n < 0 ? '' : n + 1; b.classList.toggle('sel', n >= 0); b.setAttribute('aria-pressed', n >= 0); }); if (seq.length < q.o.length) return; }
      SV.ans[i] = ord ? { p: seq.slice(), ok: seq.every(function (v, n) { return v === n; }) } : { p: k, ok: !!q.o[k].ok };
      if (solo) { if (i + 1 < SV.list.length) step(1); else finish(); return; }
      reveal(true);
    }
    function reveal(now) {
      a = SV.ans[i]; if ($('smHint')) { $('smHint').remove(); $('smHintT').remove(); } if ($('smClear')) $('smClear').remove();
      opts().forEach(function (b) { var k = +b.dataset.k; b.disabled = true; b.classList.remove('sel'); if (ord) { b.querySelector('.k').textContent = a.p.indexOf(k) + 1; b.classList.add(a.p[k] === k ? 'correct' : 'wrong'); } else if (q.o[k].ok) b.classList.add('correct'); else if (a.p === k) b.classList.add('wrong'); });
      if (!a.heard) { a.heard = 1; Play.sound.ring(a.ok); } $('smFb').innerHTML = verdict(a.ok, why(r, a), ord && !a.ok ? ' <span class="sm-right"><b>' + L('Urutonde rukwiye', 'The right order', 'Le bon ordre') + ':</b> ' + right(r) + '</span>' : '');
      $('smGo').innerHTML = (r.bad && !r.lab ? '<div class="sm-ways">' + button('smWrong', '⚠ ' + L('Reba icyashoboraga kuba', 'See what could happen', 'Voir ce qui pourrait arriver'), 'ghost sm') + button('smRight', '✓ ' + L('Reba uko bikorwa neza', 'See the right way', 'Voir la bonne façon'), 'ghost sm') + '</div>' : '') + nextBtn(i, SV.list.length); next(i + 1 >= SV.list.length); $('smLaw').innerHTML = law(r);
      if (r.lab) { labStage(r, ord ? null : q.o[a.p].kmh, true, now); return; }
      if ($('smWrong')) { $('smWrong').onclick = wrong; $('smRight').onclick = good; }
      if (now && narrow()) $('smBox').scrollIntoView({ block: 'nearest' });
      if (now) { if (!a.ok && r.bad) wrong(); else good(); } else { p.seek(p.end); zones(); }
    }
    opts().forEach(function (b) { b.onclick = function () { pick(+b.dataset.k); }; });
    if ($('smHint')) $('smHint').onclick = function () { var h = $('smHintT'); h.hidden = !h.hidden; this.setAttribute('aria-expanded', !h.hidden); };
    if ($('smClear')) $('smClear').onclick = function () { seq = []; this.hidden = true; opts().forEach(function (b) { b.querySelector('.k').textContent = ''; b.classList.remove('sel'); b.setAttribute('aria-pressed', false); }); };
    if (r.lab) { labStage(r, null, false); if (a) reveal(false); return; }
    swap(null);
    if (ord) $('smBox').addEventListener('click', function (e) { var g = e.target.closest('[data-i]'), n = g && r.actors && q.o.findIndex(function (c) { return c.x.en === r.actors[+g.dataset.i].id; }); if (g && n >= 0) pick(n); });
    controls(function () { return p; }, function () { return 0; }, function () { return SV.ans[i] ? null : q.at; });
    if (SV.once) { $('smAgain').hidden = $('smSlow').hidden = true; }
    if (a) reveal(false); else p.play(q.at, function () { say(L('Ni wowe uhitamo.', 'Your decision.', 'À vous de décider.')); });
  }

  /* ---------- hazard perception ---------- */
  function clip(x, i) {
    var r = x.r, solo = SV.mode === 'solo', a = SV.ans[i] || (SV.ans[i] = { found: {}, extra: 0, taps: 0, over: false }), p, sc = Object.assign({}, r, { show: [] });
    frame(SV.list, i, '<section class="card" id="smAsk"><b>' + L('Kanda ku kintu cyose gishobora guteza impanuka', 'Tap anything that could become dangerous', 'Touchez tout ce qui peut devenir dangereux') + '</b><p class="muted">' + L('Ni ikintu gishobora gutuma ugabanya umuvuduko, uhagarara cyangwa uhindura icyerekezo.', 'That means anything that could make you slow down, stop or change direction.', 'C’est-à-dire tout ce qui pourrait vous faire ralentir, vous arrêter ou changer de direction.') + '</p><button type="button" class="btn wide" id="smSee">⚠ ' + L('Mbonye icyago', 'I see a hazard', 'Je vois un danger') + '</button><div id="smPick"></div></section><div id="smFb" class="sm-fb" aria-live="polite"></div><div id="smGo"></div><div id="smLaw"></div>', BAR());
    if (SV.once || solo) { $('smAgain').hidden = $('smSlow').hidden = true; }
    p = Sim.mount($('smBox'), sc, null, function (at, on) { face(on); if (SV) SV.t = at; if (!a.over) say(solo ? L('Ukanze inshuro ' + a.taps, 'Taps: ' + a.taps, 'Touches : ' + a.taps) : L('Wabonye: ' + Object.keys(a.found).length, 'Spotted: ' + Object.keys(a.found).length, 'Repérés : ' + Object.keys(a.found).length)); });
    P.push(p); if (SV.t && !a.over) p.seek(SV.t);
    function mark(id, X, Y) {
      if (a.over) return; var at = p.t, h = r.hazards.find(function (q) { return q.id === id && at >= q.from && at <= q.to; }), soon = r.hazards.find(function (q) { return q.id === id; }); a.taps++;
      var tone = 'mid', msg = L('Byakiriwe.', 'Noted.', 'Noté.');
      if (h && a.found[h.id] == null) { a.found[h.id] = Math.round((at - h.from) * 10) / 10; if (!solo) { tone = 'ok'; msg = loc(h.x) + '. ' + loc(h.y); } }
      else if (!soon) { a.extra++; if (!solo) msg = L('Icyo nticyari icyago ubu. Komeza urebe.', 'That was not a hazard just then. Keep looking.', 'Ce n’était pas un danger à ce moment. Continuez.'); }
      else if (!solo && !h) msg = L('Gikurikirane: gishobora kuba icyago.', 'Keep an eye on it: it may become a hazard.', 'Surveillez-le : cela peut devenir un danger.');
      $('smFb').innerHTML = '<p class="sm-ping is-' + (solo ? 'mid' : tone) + '">' + msg + '</p>'; if (X != null) { var d = document.createElement('i'); d.className = 'sm-dot'; d.style.left = X / 4 + '%'; d.style.top = Y / 3 + '%'; $('smBox').appendChild(d); setTimeout(function () { d.remove(); }, 700); }
    }
    $('smBox').addEventListener('pointerdown', function (e) {
      if (a.over || !p.playing) return; var b = $('smBox').getBoundingClientRect(), X = (e.clientX - b.left) / b.width * 400, Y = (e.clientY - b.top) / b.height * 300, k = 400 / b.width, at = p.t;
      var near = p.view.hits().filter(function (h) { var px = Math.max(8, 44 * k - h.w) / 2, py = Math.max(8, 44 * k - h.h) / 2; return X > h.x - px && X < h.x + h.w + px && Y > h.y - py && Y < h.y + h.h + py; });
      var live = near.find(function (h) { return r.hazards.some(function (q) { return q.id === h.id && at >= q.from && at <= q.to && a.found[q.id] == null; }); }) || near.find(function (h) { return r.hazards.some(function (q) { return q.id === h.id; }); }) || near[near.length - 1]; mark(live ? live.id : null, X, Y);
    });
    $('smSee').onclick = function () {
      if (!p.playing && p.t >= p.end) return; p.pause(); var hs = p.view.hits().filter(function (h) { return h.x + h.w > 6 && h.x < 394 && h.d < 95 && h.vis > .2; }).sort(function (u, v) { return u.x - v.x; }); p.view.number(hs);
      $('smPick').innerHTML = '<p><b>' + L('Ni ikihe?', 'Which one?', 'Lequel ?') + '</b></p><div class="sm-pick">' + hs.map(function (h, n) { return '<button type="button" class="chip" data-id="' + h.id + '">' + (n + 1) + '. ' + A(KIND[h.k]) + ' (' + Math.round(h.d) + ' m)</button>'; }).join('') + '<button type="button" class="chip" data-id="">' + L('Nta na kimwe', 'None of these', 'Aucun') + '</button></div>';
      $('smPick').querySelectorAll('button').forEach(function (b) { b.onclick = function () { $('smPick').innerHTML = ''; if (b.dataset.id) mark(b.dataset.id); p.play(null, over); $('smSee').focus(); }; }); $('smPick').querySelector('button').focus();
    };
    function over() {
      a.over = true; $('smAsk').remove(); if (solo) { if (i + 1 < SV.list.length) step(1); else finish(); return; }
      say(''); $('smFb').innerHTML = breakdown(r, a); $('smGo').innerHTML = '<p class="muted">' + L('Ongera urebe: buri cyago kirerekanwa n’agasanduku.', 'Replay it: each hazard is now marked with a box.', 'Revoyez la séquence : chaque danger est encadré.') + '</p>' + nextBtn(i, SV.list.length); next(i + 1 >= SV.list.length); $('smLaw').innerHTML = law(r);
      $('smAgain').hidden = $('smSlow').hidden = false; P.splice(P.indexOf(p), 1); p.stop();
      p = Sim.mount($('smBox'), sc, null, function (at, on) { face(on); var now = r.hazards.filter(function (h) { return at >= h.from && at <= h.to; }); sc.show = now.map(function (h) { return h.id; }); say(now.length ? loc(now[0].x) + '. ' + loc(now[0].y) : ''); }); P.push(p); p.seek(p.end);
    }
    var play = function () { p.play(null, a.over ? null : over); };
    $('smPlay').onclick = function () { if (p.playing) p.pause(); else { $('smPick') && ($('smPick').innerHTML = ''); play(); } };
    $('smAgain').onclick = function () { if (!a.over) { a.found = {}; a.extra = a.taps = 0; $('smFb').innerHTML = ''; } p.seek(0); play(); };
    $('smSlow').onclick = function () { var on = p.rate === 1; p.rate = on ? .4 : 1; this.setAttribute('aria-pressed', on); this.classList.toggle('on', on); };
    if (a.over) over(); else face(false);
  }
  function breakdown(r, a) {
    var n = Object.keys(a.found).length;
    return '<div class="explain ' + (n === r.hazards.length ? 'is-ok' : n ? 'is-mid' : 'is-bad') + '"><b>' + L('Wabonye ibyago ' + n + ' kuri ' + r.hazards.length + '.', 'You spotted ' + n + ' of ' + r.hazards.length + ' hazards.', 'Vous avez repéré ' + n + ' dangers sur ' + r.hazards.length + '.') + '</b>' + (a.extra ? ' ' + L('Ahandi wakanze hatari icyago: ' + a.extra + '. Buri nshuro 3 zikuraho inota 1.', 'Taps on other things: ' + a.extra + '. Every 3 take away 1 point.', 'Touches ailleurs : ' + a.extra + '. 3 touches enlèvent 1 point.') : '') + '</div><ul class="sm-hz">' + r.hazards.map(function (h) { var f = a.found[h.id]; return '<li class="' + (f != null ? 'ok' : 'no') + '"><b>' + (f != null ? '✓ ' : '✕ ') + loc(h.x) + '</b><span>' + (f != null ? L('Wayibonye nyuma y’amasegonda ' + f + '.', 'Seen after ' + f + ' s.', 'Vu après ' + f + ' s.') : L('Ntiwayibonye.', 'Missed.', 'Manqué.')) + ' ' + loc(h.y) + '</span></li>'; }).join('') + '</ul>';
  }

  /* ---------- the stopping-distance laboratory ---------- */
  function labStage(r, kmh, free, now) {
    var c = r.lab, st = { kmh: kmh || 40, reaction: c.reaction, grip: c.grip, slope: c.slope }, box = $('smBox');
    var num = function (x) { return Math.round(x); };
    function draw(x, phase) {
      var d = Sim.stopping(st.kmh, st.reaction, st.grip, st.slope), max = Math.ceil(Math.max(free ? d.total : 0, c.dist, 40) * 1.15 / 20) * 20, k = 340 / max, X = function (m) { return 40 + m * k; }, ticks = '', gap = max > 120 ? 40 : 20;
      for (var m = 0; m <= max; m += gap) ticks += '<path d="M' + X(m) + ' 176v6" stroke="#5a6780"/><text x="' + X(m) + '" y="196" text-anchor="middle" font-size="11" fill="#33415c">' + m + ' m</text>';
      box.innerHTML = '<svg class="dg sm-svg" viewBox="0 0 400 300" aria-hidden="true"><rect width="400" height="300" fill="#f4f7fc"/><rect width="400" height="120" fill="' + (st.grip === 'wet' ? '#b9c6d6' : '#cfe4f8') + '"/><path d="M0 120q60-34 130-16t130-8 140 10v14z" fill="#9dc09a"/><rect y="118" width="400" height="58" fill="' + (st.grip === 'wet' ? '#3a4352' : '#4b5361') + '"/><path d="M0 147h400" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 11"/>' + (st.grip === 'wet' ? '<path d="' + Array.from({ length: 34 }, function (_, i) { return 'M' + (i * 47 % 400) + ' ' + (i * 29 % 150) + 'l-4 12'; }).join('') + '" stroke="#fff" opacity=".7"/>' : '') +
        (c.dist ? '<g transform="translate(' + X(c.dist) + ' 164)"><path d="M0-34v36" stroke="#d92121" stroke-width="2" stroke-dasharray="4 3"/><g transform="translate(14 0) scale(.9)" fill="#8a5a3a"><path d="M-9-9h3V0h-3zM6-9h3V0H6z"/><ellipse cy="-13" rx="13" ry="6"/><ellipse cx="-14" cy="-17" rx="4.5" ry="3"/></g></g>' : '') +
        '<g transform="translate(' + X(x) + ' 164)"><rect x="-30" y="-15" width="30" height="11" rx="3" fill="#2f62e6"/><path d="M-25-15l4-8h11l6 8z" fill="#22304c"/><circle cx="-23" cy="-3" r="4.4" fill="#12161f"/><circle cx="-7" cy="-3" r="4.4" fill="#12161f"/>' + (phase === 'brake' || phase === 'end' ? '<rect x="-32" y="-13" width="4" height="5" fill="#ff2a2a"/>' : '') + '</g>' + ticks +
        (free ? '<rect x="' + X(0) + '" y="212" width="' + d.reaction * k + '" height="22" fill="#e09a00"/><rect x="' + X(d.reaction) + '" y="212" width="' + d.braking * k + '" height="22" fill="#c8323a"/><g font-size="12" fill="#131b2b"><rect x="40" y="248" width="11" height="11" fill="#e09a00"/><text x="56" y="258">' + L('Gutekereza', 'Thinking', 'Réaction') + ': ' + num(d.reaction) + ' m</text><rect x="195" y="248" width="11" height="11" fill="#c8323a"/><text x="211" y="258">' + L('Gufata feri', 'Braking', 'Freinage') + ': ' + num(d.braking) + ' m</text><text x="40" y="284" font-size="16" font-weight="700">' + L('Yose hamwe', 'Total', 'Total') + ': ' + num(d.total) + ' m, ' + st.kmh + ' km/h</text></g>' : '<text x="200" y="250" text-anchor="middle" font-size="13" fill="#33415c">' + L('Subiza, urebe aho ihagarara.', 'Answer to see where it stops.', 'Répondez pour voir où elle s’arrête.') + '</text>') + '</svg>';
    }
    function run() {
      cancelAnimationFrame(lab); var d = Sim.stopping(st.kmh, st.reaction, st.grip, st.slope), v = st.kmh / 3.6, dec = v * v / (2 * d.braking), end = st.reaction + v / dec, t0 = 0, far = c.dist && d.total > c.dist;
      var place = function (s) { return s < st.reaction ? v * s : d.reaction + v * (s - st.reaction) - dec * (s - st.reaction) * (s - st.reaction) / 2; }, stop = function () { draw(far ? c.dist - .5 : d.total, 'end'); say(c.dist ? far ? '⚠ ' + L('Metero ' + c.dist + ' ntizihagije: hakenewe hafi ' + num(d.total) + '.', c.dist + ' metres is not enough: about ' + num(d.total) + ' are needed.', c.dist + ' mètres ne suffisent pas : il en faut environ ' + num(d.total) + '.') : L('Yahagaze hasigaye metero ' + num(c.dist - d.total) + '.', 'Stopped with ' + num(c.dist - d.total) + ' metres to spare.', 'Arrêtée avec ' + num(c.dist - d.total) + ' mètres de marge.') : L('Yahagaze kuri metero ' + num(d.total) + '.', 'Stopped after ' + num(d.total) + ' metres.', 'Arrêtée après ' + num(d.total) + ' mètres.')); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return stop();
      lab = requestAnimationFrame(function tick(n) { if (!document.body.contains(box)) return; t0 = t0 || n; var s = (n - t0) / 1000, at = place(Math.min(s, end)); if (s >= end || far && at > c.dist - .5) return stop(); draw(at, s < st.reaction ? 'think' : 'brake'); lab = requestAnimationFrame(tick); });
    }
    draw(0); if (!free) return;
    var pickRow = function (key, label, list) { return '<div class="sm-row"><span id="smL' + key + '">' + label + '</span><div role="group" aria-labelledby="smL' + key + '">' + list.map(function (x) { return '<button type="button" class="chip' + (st[key] === x[0] ? ' active' : '') + '" aria-pressed="' + (st[key] === x[0]) + '" data-key="' + key + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>'; };
    $('smLab').innerHTML = '<section class="card sm-lab"><b>' + L('Gerageza ubwawe', 'Try it yourself', 'Essayez vous-même') + '</b><label class="sm-row"><span>' + L('Umuvuduko', 'Speed', 'Vitesse') + ': <b id="smKmh">' + st.kmh + ' km/h</b></span><input type="range" id="smSpeed" min="20" max="100" step="10" value="' + st.kmh + '"></label>' + pickRow('reaction', L('Umushoferi', 'Driver', 'Conducteur'), [[1, L('Yitonze', 'Alert', 'Attentif')], [1.5, L('Bisanzwe', 'Usual', 'Habituel')], [2.5, L('Arangaye', 'Distracted', 'Distrait')]]) + pickRow('grip', L('Umuhanda', 'Road', 'Route'), [['dry', L('Wumye', 'Dry', 'Sèche')], ['wet', L('Utose', 'Wet', 'Mouillée')]]) + pickRow('slope', L('Ubuhaname', 'Slope', 'Pente'), [[-6, L('Uramanuka', 'Downhill', 'Descente')], [0, L('Uraringaniye', 'Level', 'Plate')], [6, L('Urazamuka', 'Uphill', 'Montée')]]) + '<button type="button" class="btn wide" id="smRun">▶ ' + L('Gerageza feri', 'Test the brakes', 'Tester les freins') + '</button><p class="muted">' + L('Igihe cyo gutekereza: 1, 1.5 cyangwa 2.5 s. Ubuhaname: 6%. Ibiro, amapine na feri bishaje ntibibazwemo.', 'Thinking time: 1, 1.5 or 2.5 s. Slope: 6%. Load, worn tyres and worn brakes are not included.', 'Temps de réaction : 1, 1,5 ou 2,5 s. Pente : 6 %. Charge, pneus et freins usés ne sont pas pris en compte.') + '</p></section>';
    $('smSpeed').oninput = function () { st.kmh = +this.value; $('smKmh').textContent = st.kmh + ' km/h'; cancelAnimationFrame(lab); draw(0); };
    $('smLab').querySelectorAll('[data-key]').forEach(function (b) { b.onclick = function () { var k = b.dataset.key; st[k] = k === 'grip' ? b.dataset.v : +b.dataset.v; $('smLab').querySelectorAll('[data-key=' + k + ']').forEach(function (y) { var on = y === b; y.classList.toggle('active', on); y.setAttribute('aria-pressed', on); }); cancelAnimationFrame(lab); draw(0); }; });
    $('smRun').onclick = run; if (kmh && now) run(); else if (kmh) draw(0);
  }

  /* ---------- the result ---------- */
  function result() {
    var T = total(), p = pct(T[0], T[1]), one = SV.key[0] !== '_', a = advice(), bad = SV.list.map(function (_, n) { return n; }).filter(function (n) { var q = points(n); return q[0] < q[1]; }), cat = (bad.length ? SV.list[bad[0]].s : SV.list[0].s).cats[0];
    view().innerHTML = '<div class="sm sm-end"><button type="button" class="btn ghost sm" ' + act('sim', 'close') + '>← ' + t('back') + '</button><section class="card sm-score">' + ring(p, p >= 70 ? 'ok' : '') + '<div><h1>' + (p === 100 ? L('Byose ni byo', 'All correct', 'Tout est juste') : p >= 70 ? L('Ni byiza', 'Good work', 'Bon travail') : L('Ongera witoze gato', 'A little more practice', 'Encore un peu d’entraînement')) + '</h1><p>' + loc(SV.title) + ' · ' + T.join('/') + (SV.before ? ' · ' + L('ubushize', 'last time', 'dernière fois') + ' ' + SV.before.join('/') : '') + '</p><p class="muted">' + L('Aya manota apima iyi myitozo gusa; si icyemezo cyo gutwara.', 'This measures this exercise only; it does not say you are ready to drive.', 'Ce score ne mesure que cet exercice ; il ne dit pas que vous êtes prêt à conduire.') + '</p></div></section>' +
      '<div class="sm-ends">' + (bad.length && one ? '<button type="button" class="btn" ' + act('sim', 'again', bad) + '>↻ ' + L('Subiramo ibyo wibeshyeho', 'Redo what you missed', 'Refaire les erreurs') + '</button>' : '') + '<button type="button" class="btn ' + (bad.length && one ? 'ghost' : '') + '" ' + (one ? act('sim', 'open', SV.key, SV.mode) : act('sim', 'mix', SV.key.slice(1))) + '>' + L('Ongera byose', 'Start again', 'Recommencer') + '</button><button type="button" class="btn ghost" ' + act('practiseTopic', cat) + '>🎯 ' + L('Ibibazo kuri', 'Questions on', 'Questions sur') + ': ' + catLabel(cat) + '</button></div>' +
      '<h2 class="section-title">' + L('Icyemezo ku kindi', 'Decision by decision', 'Décision par décision') + '</h2><ol class="sm-review">' + SV.list.map(function (x, n) { var r = x.r, q = points(n), an = SV.ans[n], good = q[0] === q[1]; return '<li class="card ' + (good ? 'ok' : 'no') + '">' + (one ? '' : '<small class="muted">' + loc(x.s.title) + '</small>') + (hazard(r) ? '<b>' + loc(r.see) + '</b>' + breakdown(r, an || { found: {}, extra: 0 }) : '<b>' + (good ? '✓ ' : '✕ ') + loc(r.ask.q) + '</b><p class="muted">' + loc(r.see) + '</p><p>' + L('Wahisemo', 'You chose', 'Votre choix') + ': ' + (r.ask.type === 'order' ? an.p.map(function (k) { return loc(r.ask.o[k].x); }).join(' → ') : loc(r.ask.o[an.p].x)) + '</p><p>' + why(r, an) + (r.ask.type === 'order' && !good ? ' <b>' + L('Urutonde rukwiye', 'The right order', 'Le bon ordre') + ':</b> ' + right(r) : '') + '</p>') + '<div class="row">' + '<button type="button" class="btn sm ghost" ' + act('sim', 'look', n) + '>▶ ' + L('Ongera urebe', 'Replay', 'Revoir') + '</button>' + (r.ref ? '<button type="button" class="btn sm ghost" ' + act('openLaw', r.ref.doc, r.ref.page) + '>⚖️ ' + L('Ingingo ya', 'Article', 'Article') + ' ' + r.ref.art + '</button>' : '') + '</div></li>'; }).join('') + '</ol>' +
      (one ? '<button type="button" class="btn sm ghost" ' + act('report', 'sim', SV.key) + '>⚠ ' + L('Menyesha ikosa', 'Report a mistake', 'Signaler une erreur') + '</button>' : '') +
      '<h2 class="section-title">' + L('Ibikurikira', 'What next', 'Et ensuite') + '</h2><div class="links"><button type="button" class="link" ' + (a.s ? act('sim', 'open', a.s.id, 'guided') : act('sim', 'mix', 'test')) + '><span class="t-ico">🛞</span><span class="link-t"><b>' + (a.s ? loc(a.s.title) : L('Isuzuma', 'Assessment', 'Évaluation')) + '</b><span>' + a.why + '</span></span></button></div></div>';
  }

  /* ---------- the way in ---------- */
  var WAIT = null;
  function load() { return WAIT || (WAIT = fetch(window.AMG_DATA('sims')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { DATA = d; }).catch(function (e) { WAIT = null; throw e; })); }
  function show() {
    halt();
    if (!DATA) {
      view().innerHTML = '<p class="muted" role="status">' + L('Tegereza gato...', 'Loading...', 'Chargement...') + '</p>';
      load().then(function () { if (current === 'sim') show(); }).catch(function () { if (current === 'sim') view().innerHTML = '<div class="card"><p>' + L('Imyitozo ntifungutse. Reba interineti wongere ugerageze.', 'The simulator could not load. Check your connection and try again.', 'Le simulateur n’a pas pu se charger. Vérifiez la connexion et réessayez.') + '</p><button type="button" class="btn" ' + act('go', 'sim') + '>↻ ' + L('Ongera', 'Try again', 'Réessayer') + '</button></div>'; }); return;
    }
    if (!SV) return landing();
    if (SV.look != null) return watch(SV.list[SV.look], SV.look, SV.list);
    if (SV.done) return result();
    if (SV.mode === 'compare') return compare();
    var x = SV.list[SV.i]; if (SV.mode === 'watch') return watch(x, SV.i, SV.list);
    return hazard(x.r) ? clip(x, SV.i) : decide(x, SV.i);
  }
  var DO = {
    topic: function (k) { ONLY = topic(k) ? k : 'all'; show(); },
    open: function (id, mode) { open(id, mode); if (current !== 'sim') go('sim'); else show(); }, mix: function (k) { mix(k); show(); }, close: function () { hold(); SV = null; show(); }, resume: function () { var h = HELD; if (!h || h.who !== S.currentPhone) return; HELD = null; SV = h.s; SV.i = h.i; SV.t = 0; if (current !== 'sim') go('sim'); else show(); }, result: function () { SV.look = null; show(); }, look: function (n) { SV.look = n; show(); },
    again: function (list) { var s = SV.list; start({ key: SV.key, title: SV.title, mode: 'guided', part: true, list: list.map(function (n) { return s[n]; }) }); show(); }
  };
  window.SimView = {
    at: function (k) { if (k) ONLY = topic(k) ? k : 'all'; return ONLY; }, topics: TOPIC, topicName: function (k) { return A(topic(k)[1]); },       // the menu (menu.js)
    data: function () { return DATA && DATA.sims; }, load: function (then) { load().then(then).catch(function () { }); },        // for the plan, search and progress
    pic: function (box, id) { box.classList.add('pl-pic'); box.innerHTML = Play.pic('sim-' + id); },
    thumb: function (box, id) { load().then(function () { var s = get(id); if (s && document.body.contains(box)) thumb(box, s); }).catch(function () { }); }, title: function (id) { var s = DATA && get(id); return s ? s.title : null; },       // a still picture of a scenario, for the lessons
    kit: { law: law, verdict: verdict, strip: strip },       // shared with the learning activities (play.js)
    show: show, act: function (name) { if (EX && !EX.done || !DATA && name !== 'open') return; DO[name].apply(null, [].slice.call(arguments, 1)); view().scrollTop = 0; },
    probe: function (id) { if (id === 't') return P[0] ? P[0].t : 0; var h = P[0] && P[0].view.hits && P[0].view.hits().find(function (q) { return q.id === id; }); return h ? [h.x + h.w / 2, h.y + h.h / 2] : null; },       // where an object is now (for the tests)
    leave: function (key) { halt(); if (key !== 'sim' && key !== 'legal') { hold(); SV = null; ONLY = 'all'; } },
    held: function () { return HELD && HELD.who === S.currentPhone ? { title: HELD.s.title, i: HELD.i, n: HELD.s.list.length } : null; }
  };
})();
