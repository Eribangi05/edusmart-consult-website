/* Learning activities ("Kina wige"): the list, the session, the feedback and the result. Each activity lives in plays.js and is registered with
   Play.add({id, ic, title, goal, how, n, cats, make(n) -> rounds, draw(round, api), thumb()}). A round is answered once, with api.done(). Nothing here is
   timed. Results are kept beside the simulations, in progress.sims under "_p_<id>", so that they are saved and synchronised like them. */
(function () {
  'use strict';
  var GAMES = [], PL = null, wait = 0;                    // PL: the open session {g, list, i, ans, part}
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); }, $ = function (id) { return document.getElementById(id); };
  var book = function () { return sess().sims || {}; }, key = function (g) { return '_p_' + g.id; };
  function mix(a) { a = a.slice(); for (var i = a.length - 1, j, x; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function get(id) { return GAMES.find(function (g) { return g.id === id; }); }
  /* the sections of the page. An activity is a learning game (its id) or a road simulation of data/sims.json ("sim-" and its id). What is named nowhere goes
     to the games or to the simulations. The last two sections lead to other parts of the app. */
  var SECT = [
    ['sim', '🛞', ['Gutwara mu muhanda', 'Driving simulations', 'Simulations de conduite'], ['Reba uko byifashe, ufate icyemezo, urebe icyo bitera.', 'Look at the situation, decide, and see what follows.', 'Observez, décidez et voyez la suite.'], ['sim-position', 'sim-priority', 'sim-roundabout', 'sim-overtaking', 'sim-turning', 'sim-meeting', 'sim-pedestrians', 'sim-parking', 'sim-speed', 'sim-distance', 'sim-conditions', 'sim-emergency', 'sim-sharing']],
    ['signs', '🚦', ['Ibyapa n’ibimenyetso', 'Signs and signals', 'Panneaux et signaux'], ['Umupolisi, amatara, ibyapa n’imirongo yo mu muhanda.', 'The officer, the lights, the signs and the lines on the road.', 'L’agent, les feux, les panneaux et les lignes.'], ['cop', 'lights', 'signs', 'lines', 'pairs', 'sort', 'sim-signs', 'sim-lights']],
    ['rules', '⚖️', ['Amategeko y’umuhanda', 'Traffic rules', 'Règles de circulation'], ['Ni nde ubanza guhita, kandi itegeko rivuga iki?', 'Who goes first, and what does the law say?', 'Qui passe d’abord, et que dit la loi ?'], ['order', 'road', 'lanes', 'chief', 'truth', 'fill']],
    ['games', '🧩', ['Imikino yo kwiga', 'Interactive games', 'Jeux interactifs'], ['Sunika, zunguza, kanda, utondeke.', 'Slide, turn, tap and put in order.', 'Glissez, tournez, touchez, rangez.'], ['dial', 'ruler', 'lamps', 'ladder', 'numbers']],
    ['hazard', '🔎', ['Kubona ibyago hakiri kare', 'Hazard perception', 'Perception des dangers'], ['Reba kure, ubone icyateza impanuka.', 'Look far ahead and spot what could cause a crash.', 'Regardez loin et repérez le danger.'], ['find', 'trip', 'night', 'sim-hazards', 'sim-hazards2']],
    ['practical', '🚙', ['Kwitoza gutwara', 'Practical driving', 'Conduite pratique'], ['Wowe ubwawe ufate isitiyari.', 'Take the wheel yourself.', 'Prenez vous-même le volant.'], []],
    ['exam', '📝', ['Kwitegura ikizamini', 'Exam preparation', 'Préparation à l’examen'], ['Isuzume mbere y’ikizamini.', 'Test yourself before the examination.', 'Testez-vous avant l’examen.'], []]
  ];
  /* how each one is played, and how hard it is (1 to 3) */
  var PICK = ['Reba ishusho neza, hanyuma uhitemo igisubizo kimwe.', 'Look at the picture, then choose one answer.', 'Observez l’image, puis choisissez une réponse.'], ORDER = ['Kanda ibintu ukurikije uko bikurikirana. Ikitondetse nabi, ongera ugikandeho.', 'Tap things in the right order. Tap again to undo.', 'Touchez dans le bon ordre. Touchez à nouveau pour annuler.'];
  var HOW = {
    trip: [2, ['Buri ntambwe y’urugendo ifite ikibazo cyayo: reba imbere y’imodoka, hanyuma ufate icyemezo.', 'Each stretch of the trip has its own question: look ahead of the car, then decide.', 'Chaque étape a sa question : regardez devant la voiture, puis décidez.']], road: [2, PICK], lanes: [2, ['Soma ikibazo, uhitemo igisate A, B cyangwa C. Imodoka ihita ijya muri icyo gisate.', 'Read the question and choose lane A, B or C. The car then moves into it.', 'Lisez la question et choisissez la voie A, B ou C. La voiture s’y place.']], lights: [1, PICK], cop: [2, ['Reba amaboko y’umupolisi n’uruhande agufitiye, uhitemo guhagarara cyangwa gukomeza.', 'Look at the officer’s arms and at which side faces you, then choose stop or go.', 'Observez les bras de l’agent et sa position, puis choisissez.']], lines: [1, PICK],
    night: [2, ['Gerageza amatara, urebe icyo ahindura mu muhanda, hanyuma wemeze akwiye.', 'Try the lights, see what changes on the road, then confirm the right ones.', 'Essayez les feux, voyez l’effet sur la route, puis validez.']], signs: [1, PICK], chief: [2, ['Soma amakuru y’ikinyabiziga kiri imbere yawe, wemeze niba cyubahirije itegeko.', 'Read the facts of the vehicle in front of you and decide whether it follows the law.', 'Lisez les faits du véhicule et dites s’il respecte la loi.']], order: [3, ORDER],
    find: [3, ['Kanda ikintu cyose kinyuranyije n’amategeko mu ishusho. Urangije, wemeze ko wabonye byose.', 'Tap everything in the picture that breaks the rules, then confirm that you found them all.', 'Touchez tout ce qui enfreint les règles, puis validez.']], lamps: [1, ['Kanda itara rivugwa ku ishusho y’imodoka.', 'Tap the lamp that is asked for on the car.', 'Touchez le feu demandé sur la voiture.']], ruler: [2, ['Sunika akamenyetso cyangwa ukoreshe utubuto, ugere aho itegeko ribyemera, hanyuma wemeze.', 'Slide the marker or use the buttons until it is where the law allows, then confirm.', 'Faites glisser le curseur jusqu’au bon endroit, puis validez.']],
    dial: [2, ['Zunguza urushinge ku muvuduko ntarengwa, hanyuma wemeze.', 'Turn the needle to the top speed, then confirm.', 'Tournez l’aiguille jusqu’à la vitesse maximale, puis validez.']], ladder: [3, ORDER], fill: [2, ['Soma ingingo y’itegeko, uhitemo umubare ubuzemo.', 'Read the article and choose the missing number.', 'Lisez l’article et choisissez le nombre manquant.']], numbers: [2, ['Kanda ikibaho gifite igisubizo cy’ukuri.', 'Tap the board with the right answer.', 'Touchez le panneau qui porte la bonne réponse.']],
    pairs: [1, ['Kanda icyapa, hanyuma ukande icyo kivuga.', 'Tap a sign, then tap its meaning.', 'Touchez un panneau, puis son sens.']], sort: [1, ['Reba icyapa, uhitemo itsinda ririmo.', 'Look at the sign and choose its group.', 'Regardez le panneau et choisissez son groupe.']], truth: [2, ['Soma ibyo umuntu avuze, uhitemo niba ari ukuri.', 'Read what the person says and choose whether it is true.', 'Lisez l’affirmation et dites si elle est vraie.']]
  }, LEVELS = [['Byoroshye', 'Easy', 'Facile'], ['Biringaniye', 'Medium', 'Moyen'], ['Bikomeye', 'Hard', 'Difficile']];
  var level = function (g) { return (HOW[g.id] || [2])[0]; }, mins = function (g) { return Math.max(2, Math.round(g.n * (g.quick ? .3 : g.id === 'pairs' ? .7 : .5))); }, about = function (g) { return A(LEVELS[level(g) - 1]) + ' · ' + L('iminota ' + mins(g), mins(g) + ' min', mins(g) + ' min'); };
  function rank(id) { for (var i = 0; i < SECT.length; i++) { var k = SECT[i][4].indexOf(id); if (k >= 0) return i * 100 + k; } return /^sim-/.test(id) ? 99 : 399; }
  function shown() { return GAMES.slice().sort(function (a, b) { return rank(a.id) - rank(b.id); }).filter(function (g) { return !g.claims || g.claims().length > 2; }); }      // made from questions: only when there are enough of them
  /* offline: which sign pictures are on this device (they are kept once opened, or all at once from Settings) */
  function look() {
    if (navigator.onLine !== false || !('caches' in window)) { Play.saved = null; return Promise.resolve(); }
    return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^amg-assets/.test(k); }).map(function (k) { return caches.open(k).then(function (c) { return c.keys(); }); })); }).then(function (a) { var h = {}; [].concat.apply([], a).forEach(function (r) { var m = /\/(SIGN_[^/]+)\.png/.exec(decodeURIComponent(r.url)); if (m) h[m[1]] = 1; }); Play.saved = h; }).catch(function () { Play.saved = null; });
  }
  function open(id) { var g = get(id), list = g.make(g.n); if (HELD && HELD.s.g === g) HELD = null; PL = { g: g, list: list, i: 0, ans: [], done: false }; }

  /* ---------- the list ---------- */
  /** Everything that can be done here, in one shape: {id, title, goal, cats, lvl, min, k: its key in progress.sims, go: what a tap does, n} */
  function items() {
    return shown().map(function (g) { return { id: g.id, g: g, title: A(g.title), goal: A(g.goal), all: g.title.concat(g.goal), cats: g.cats, lvl: level(g), min: mins(g), k: key(g), go: act('play', 'intro', g.id), n: L('ibice ' + g.n, g.n + ' rounds', g.n + ' étapes') }; }).concat((window.SimView && SimView.data() || []).map(function (s) {
      var hz = s.rounds.some(function (r) { return r.hazards; }), n = s.rounds.length, w = function (o) { return [o.rw, o.en, o.fr]; };
      return { id: 'sim-' + s.id, title: loc(s.title), goal: loc(s.goal), all: w(s.title).concat(w(s.goal)), cats: s.cats, lvl: s.lvl, min: Math.max(2, Math.round(n * (hz ? 1.2 : .8))), k: s.id, go: act('sim', 'open', s.id), n: n + ' ' + (hz ? L('videwo', 'clips', 'séquences') : L('ibyemezo', 'decisions', 'décisions')) };
    })).sort(function (a, b) { return rank(a.id) - rank(b.id); });
  }
  var sectOf = function (x) { return SECT[Math.min(4, Math.floor(rank(x.id) / 100))]; }, last = function (x) { return book()[x.k]; }, set = function (x) { var a = sess().assignment; return !!a && (a.sims || []).indexOf(x.k) >= 0 && !simDone(sess(), a, x.k); }, well = function (x) { var y = last(x); return !!y && y.last[0] / y.last[1] >= .8; };
  /** the still picture of an activity, taken from its own scene (tools/amategeko/play_pictures.js); drawn when the picture is not on the device */
  function pic(id, big) { return '<img class="pl-img" data-pic="' + id + '" src="assets/play/' + id + '.webp" width="640" height="400" alt="" decoding="async"' + (big ? '' : ' loading="lazy"') + '>'; }
  document.addEventListener('error', function (e) {
    var i = e.target, id = i && i.dataset && i.dataset.pic; if (!id) return; var box = i.parentNode; if (/^sim-/.test(id)) { i.remove(); SimView.thumb(box, id.slice(4)); return; }
    var g = get(id); if (g) { box.innerHTML = g.thumb(); Play.live(box); } else i.remove();
  }, true);

  /** What to do next, best first, each with its reason: the teacher's task, then a weak topic, then what went badly, then something new. */
  function advice(list) {
    var out = [], add = function (x, why) { if (x && !out.some(function (y) { return y.x === x; })) out.push({ x: x, why: why }); }, new_ = list.filter(function (x) { return !last(x); });
    list.filter(set).forEach(function (x) { add(x, L('Umwarimu wawe yaguhaye iki gikorwa.', 'Your teacher gave you this one.', 'Votre enseignant vous a donné cette activité.')); });
    weakCatsFrom(S.qstats, DB.questions).filter(function (w) { return w.seen >= 3 && w.acc < .7; }).slice(0, 2).forEach(function (w) {
      var fit = function (x) { return x.cats.indexOf(w.cat) >= 0 && !out.some(function (y) { return y.x === x; }); }; add(new_.filter(fit).sort(function (x, y) { return x.cats.indexOf(w.cat) - y.cats.indexOf(w.cat) || x.lvl - y.lvl; })[0] || list.filter(function (x) { return fit(x) && !well(x); })[0], L('Ukunze kwibeshya ku bibazo bya: ', 'You often miss questions about: ', 'Vous vous trompez souvent sur : ') + catLabel(w.cat) + '.');
    });
    list.filter(function (x) { return last(x) && !well(x); }).sort(function (x, y) { var p = last(x).last, q = last(y).last; return p[0] / p[1] - q[0] / q[1]; }).slice(0, 2).forEach(function (x) { var z = last(x).last.join('/'); add(x, L('Ubushize wagize ' + z + '. Ongera ugerageze.', 'Last time you scored ' + z + '. Try again.', 'La dernière fois : ' + z + '. Réessayez.')); });
    var turn = {}; new_.slice().sort(function (x, y) { return x.lvl - y.lvl; }).map(function (x) { var s = sectOf(x)[0]; turn[s] = (turn[s] || 0) + 1; return [x, turn[s]]; }).sort(function (x, y) { return x[1] - y[1]; }).map(function (x) { return x[0]; }).forEach(function (x) { add(x, L('Ntarakorwa. Bifata iminota ' + x.min + '.', 'You have not tried it yet. About ' + x.min + ' minutes.', 'Pas encore essayé. Environ ' + x.min + ' minutes.')); });
    list.slice().sort(function (x, y) { return (last(x) || { t: 0 }).t - (last(y) || { t: 0 }).t; }).forEach(function (x) { add(x, L('Wabikoze neza. Ongera witoze kugira ngo utibagirwa.', 'You did it well. Practise again so you do not forget.', 'Réussi. Recommencez pour ne pas oublier.')); });
    return out;
  }
  function badge(x) { var y = last(x); if (!y) return '<span class="sm-tag">' + L('Ntarakorwa', 'Not tried yet', 'Pas encore fait') + '</span>'; return '<span class="sm-tag ' + (well(x) ? 'is-ok' : 'is-mid') + '">' + (well(x) ? '✓ ' : '↻ ') + y.last.join('/') + '</span>'; }
  function bars(n) { return '<span class="pl-lv is-' + n + '"><i aria-hidden="true"><b></b><b></b><b></b></i>' + A(LEVELS[n - 1]) + '</span>'; }
  function card(x, why) {
    var y = last(x), best = y && y.best ? Math.round(y.best[0] / y.best[1] * 100) : 0;
    return '<button type="button" class="sm-card" ' + x.go + '><span class="sm-pic pl-pic">' + pic(x.id) + '<span class="pl-cat">' + A(sectOf(x)[2]) + '</span></span><span class="sm-card-t"><b>' + x.title + '</b><span class="muted">' + (typeof why === 'string' ? why : x.goal) + '</span><span class="sm-meta">' + (set(x) ? '<span class="sm-tag is-mid">👩‍🏫 ' + L('Wahawe n’umwarimu', 'From your teacher', 'De votre enseignant') + '</span>' : '') + badge(x) + bars(x.lvl) + '<small>' + L('iminota ' + x.min, x.min + ' min', x.min + ' min') + '</small></span>' + (y ? '<span class="pl-bar" role="img" aria-label="' + L('Amanota meza kurusha ayandi', 'Best score', 'Meilleur score') + ': ' + best + '%"><i style="width:' + best + '%"></i></span>' : '') + '</span></button>';
  }
  function link(ic, title, sub, go) { return '<button type="button" class="link" ' + go + '><span class="t-ico">' + ic + '</span><span class="link-t"><b>' + title + '</b><span>' + sub + '</span></span></button>'; }

  /* a round that was left in the middle can be taken up again, until the app is closed */
  var HELD = null;
  function hold() { if (!PL || PL.done || PL.redo || !PL.ans.some(Boolean)) return; var i = PL.ans[PL.i] ? PL.i + 1 : PL.i; if (i < PL.list.length) HELD = { who: S.currentPhone, s: PL, i: i }; }
  function held() { return HELD && HELD.who === S.currentPhone ? HELD : null; }
  function going() {
    var h = held(), q = window.SimView && SimView.held && SimView.held(), out = '';
    if (h) out += link('▶', A(h.s.g.title), L('Wari ugeze ku gice cya ' + (h.i + 1) + ' kuri ' + h.s.list.length, 'You stopped at round ' + (h.i + 1) + ' of ' + h.s.list.length, 'Vous en étiez à l’étape ' + (h.i + 1) + ' sur ' + h.s.list.length), act('play', 'resume'));
    if (q) out += link('▶', loc(q.title), L('Wari ugeze ku cyemezo cya ' + (q.i + 1) + ' kuri ' + q.n, 'You stopped at decision ' + (q.i + 1) + ' of ' + q.n, 'Vous en étiez à la décision ' + (q.i + 1) + ' sur ' + q.n), act('sim', 'resume'));
    return out;
  }

  /** The home page opens with this: the next activity, large, and the ones to do after it. */
  function home() {
    var all = items().filter(function (x) { return x.g; }), a = advice(all), did = all.filter(last).length, f = a[0].x;
    return '<section class="pl-home"><div class="sm-hero"><div class="sm-hero-t"><small class="pl-k">' + t('play') + ' · ' + L(did + ' kuri ' + all.length + ' warabikoze', did + ' of ' + all.length + ' tried', did + ' sur ' + all.length + ' essayées') + '</small><h2>' + f.title + '</h2><p>' + f.goal + '</p><div class="row"><button type="button" class="btn sign" ' + f.go + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button><button type="button" class="btn on-ink" ' + act('go', 'sim') + '>🛞 ' + t('sim') + '</button></div></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + pic(f.id, 1) + '</div></div>' +
      '<div class="pl-top"><h2 class="section-title">' + L('Hitamo ikindi gikorwa', 'Choose another activity', 'Choisir une autre activité') + '</h2><button type="button" class="btn sm ghost" ' + act('go', 'play') + '>' + L('Reba byose', 'See all', 'Tout voir') + ' →</button></div><div class="sm-list">' + a.slice(1, 7).map(function (y) { return card(y.x); }).join('') + '</div></section>';
  }
  /** Links to the activities about one topic, for lessons and practice results. */
  function topic(cat, n) { var b = book(); return shown().filter(function (g) { return g.cats.indexOf(cat) >= 0; }).sort(function (x, y) { return !!b[key(x)] - !!b[key(y)]; }).slice(0, n || 3).map(function (g) { return link('🧩', A(g.title), A(g.goal), act('play', 'intro', g.id)); }).join(''); }
  /* the list, narrowed by a word, by section, by what is done, or by how hard it is */
  var F = { q: '', k: 'all', c: 'all' }, seen = function (g) { return book()[key(g)]; }, plain = function (x) { return String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, ''); };
  var FILTERS = [['all', ['Byose', 'All', 'Toutes'], function () { return true; }], ['rec', ['Inama kuri wowe', 'Recommended', 'Conseillées'], null], ['set', ['Wahawe n’umwarimu', 'From your teacher', 'De votre enseignant'], set], ['new', ['Ibitarakorwa', 'Not tried', 'Pas essayées'], function (x) { return !last(x); }], ['low', ['Ibyo kongera', 'Unfinished', 'À refaire'], function (x) { return last(x) && !well(x); }], ['done', ['Ibyakozwe neza', 'Completed', 'Réussies'], well]].concat([1, 2, 3].map(function (n) { return ['l' + n, LEVELS[n - 1], function (x) { return x.lvl === n; }]; }));
  var FEW = 4;                                             // cards of one section before "see all"
  function lists() {
    var f = FILTERS.find(function (x) { return x[0] === F.k; }), q = plain(F.q.trim()), every = items(), rec = F.k === 'rec' ? advice(every).slice(0, 8) : null, free = !q && F.k === 'all';
    var all = every.filter(function (x) { return (rec ? rec.some(function (r) { return r.x === x; }) : f[2](x)) && (F.c === 'all' || sectOf(x)[0] === F.c) && (!q || plain(x.all.join(' ') + ' ' + x.cats.map(catLabel).join(' ')).indexOf(q) >= 0); });
    var out = SECT.map(function (s) {
      if (F.c !== 'all' && F.c !== s[0]) return ''; var l = all.filter(function (x) { return sectOf(x) === s; }), more = s[0] === 'practical' || s[0] === 'exam', html = '';
      if (more) { if (!free) return ''; html = '<div class="links pl-ways">' + ways(s[0]) + '</div>'; }
      else { if (!l.length) return ''; var cut = free && F.c === 'all' && l.length > FEW + 1; html = '<div class="sm-list">' + (cut ? l.slice(0, FEW) : l).map(card).join('') + '</div>' + (cut ? '<button type="button" class="btn ghost pl-more" ' + act('play', 'cat', s[0]) + '>' + L('Reba byose', 'See all', 'Tout voir') + ' (' + l.length + ') →</button>' : ''); }
      return '<section class="pl-sect"><div class="pl-sh"><span class="t-ico" aria-hidden="true">' + s[1] + '</span><div><h2>' + A(s[2]) + '</h2><p>' + A(s[3]) + '</p></div>' + (more ? '' : '<span class="pl-n">' + l.filter(last).length + '/' + l.length + '</span>') + '</div>' + html + '</section>';
    }).join('');
    return out || '<p class="muted pl-none">' + L('Nta gikorwa kibonetse. Hindura ibyo ushakisha.', 'No activity found. Change your search.', 'Aucune activité trouvée. Modifiez la recherche.') + '</p>';
  }
  function ways(k) {
    if (k === 'practical') return '<button type="button" class="pl-wide" ' + act('go', 'academy') + '><span class="pl-pic">' + pic('academy') + '</span><span><b>' + t('academy') + '</b><span>' + L('Imodoka ya manuweri, iya otomatike na moto. Ni wowe utwara, ijwi rikuyobora.', 'Manual car, automatic car and motorcycle. You drive, and a voice guides you.', 'Voiture manuelle, automatique et moto. Vous conduisez, une voix vous guide.') + '</span></span></button>';
    var w = weakCatsFrom(S.qstats, DB.questions).filter(function (x) { return x.seen >= 3 && x.acc < .7; }).slice(0, 3).map(function (x) { return x.cat; });
    return link('📝', t('exam'), L('Ibibazo nk’iby’ikizamini, n’igihe ntarengwa.', 'Questions like the examination, with a time limit.', 'Des questions comme à l’examen, en temps limité.'), act('go', 'exam')) + (w.length ? link('🎯', L('Aho ukunda kwibeshya', 'Your weak topics', 'Vos points faibles'), w.map(catLabel).join(', '), act('drillWeak', w)) : link('🎯', t('practice'), L('Subiza, urebe impamvu ya buri gisubizo.', 'Answer and read the reason behind each answer.', 'Répondez et lisez la raison de chaque réponse.'), act('go', 'practice'))) +
      (window.SimView && SimView.data() ? link('🛞', L('Isuzuma ryo mu muhanda', 'Road assessment', 'Évaluation sur la route'), L('Icyemezo kimwe kuri buri mwitozo. Ibisubizo ku iherezo.', 'One situation from each simulation. Feedback at the end.', 'Une situation par simulation. Bilan à la fin.'), act('sim', 'mix', 'test')) : '');
  }
  /** Before the first round: what it is for, how it is played, how long it takes. Someone who has played it goes straight in. */
  function intro(g) {
    view().innerHTML = '<div class="sm pl-in"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><section class="sm-hero"><div class="sm-hero-t"><small class="pl-k">' + g.cats.map(catLabel).join(' · ') + '</small><h1>' + A(g.title) + '</h1><p>' + A(g.goal) + '</p>' + steps(g) + '<p class="pl-facts"><span>' + L('Ibice ' + g.n, g.n + ' rounds', g.n + ' étapes') + '</span><span>' + about(g) + '</span><span>' + L('Nta gihe ntarengwa', 'No time limit', 'Sans limite de temps') + '</span></p><button type="button" class="btn sign" id="plStart" ' + act('play', 'open', g.id) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + pic(g.id) + '</div></section></div>'; $('plStart').focus({ preventScroll: true });
  }
  function steps(g) { return '<ol class="pl-steps"><li>' + A((HOW[g.id] || [0, PICK])[1]) + '</li><li>' + L('Reba impamvu n’ingingo y’itegeko nyuma ya buri gisubizo.', 'After every answer, read the reason and the article.', 'Après chaque réponse, lisez la raison et l’article.') + '</li><li>' + L('Ku iherezo, subiramo ibyo wibeshyeho gusa.', 'At the end, redo only what you missed.', 'À la fin, refaites seulement ce que vous avez manqué.') + '</li></ol>'; }
  function chips(list, on, name) { return list.map(function (f) { return '<button type="button" class="chip' + (on === f[0] ? ' active' : '') + '" aria-pressed="' + (on === f[0]) + '" ' + act('play', name, f[0]) + '>' + (f[2] || '') + A(f[1]) + '</button>'; }).join(''); }
  /** the chips and the list again, without moving the page */
  function narrow() {
    var a = $('plF'), b = $('plC'); if (!a) return show(); var x = [a.scrollLeft, b.scrollLeft], all = items();
    a.innerHTML = chips(FILTERS.filter(function (f) { return f[0] === 'all' || f[0] === 'rec' || f[0] === F.k || all.some(f[2]); }).map(function (f) { return [f[0], f[1]]; }), F.k, 'filter');
    b.innerHTML = chips([['all', ['Ibyiciro byose', 'All sections', 'Toutes les sections']]].concat(SECT.map(function (s) { return [s[0], s[2], '<span aria-hidden="true">' + s[1] + '</span> ']; })), F.c, 'cat'); a.scrollLeft = x[0]; b.scrollLeft = x[1]; $('plList').innerHTML = lists();
  }
  /** one section by itself, opened from the menu */
  var ONLY = 'all';
  function sectPage() {
    var s = SECT.find(function (x) { return x[0] === ONLY; }); F.c = ONLY;
    view().innerHTML = '<div class="sm-home pl-page"><div class="pl-find"><div class="chips pl-f pl-c" id="plC" role="group" aria-label="' + L('Ibyiciro', 'Sections', 'Sections') + '"></div><div class="chips pl-f" id="plF" role="group" aria-label="' + L('Hitamo ibigaragara', 'Show only', 'Afficher seulement') + '"></div></div><div id="plList" aria-live="off"></div></div>'; narrow(); var c = $('plC'), b = c.querySelector('.active'); if (b) c.scrollLeft = b.offsetLeft - c.offsetLeft - 16;
  }
  function landing() {
    if (window.SimView && !SimView.data()) SimView.load(function () { if (current === 'play' && !PL && $('plList')) landing(); });
    if (ONLY !== 'all') return sectPage();
    var all = items(), a = advice(all), f = a[0], did = all.filter(last), good = all.filter(well).length, on = going(), rec = did.slice().sort(function (x, y) { return last(y).t - last(x).t; }).slice(0, on ? 1 : 2), p = Math.round(did.length / all.length * 100);
    view().innerHTML = '<div class="sm-home pl-page"><section class="sm-hero pl-hero"><div class="sm-hero-p pl-pic" aria-hidden="true">' + pic(f.x.id, 1) + '</div><div class="sm-hero-t"><h1>' + L('Kina wige', 'Play and learn', 'Jouer et apprendre') + '</h1><div class="sm-next"><small>' + L('Icyo tukugira inama yo gukora', 'Recommended next', 'Conseillé maintenant') + '</small><b>' + f.x.title + '</b><span>' + f.why + '</span></div><p class="pl-facts"><span>' + A(LEVELS[f.x.lvl - 1]) + '</span><span>' + L('iminota ' + f.x.min, f.x.min + ' min', f.x.min + ' min') + '</span><span>' + f.x.n + '</span></p><button type="button" class="btn sign" ' + f.x.go + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div></section>' +
      '<div class="pl-prog"><div><b>' + L('Ibikorwa wagerageje', 'Activities tried', 'Activités essayées') + ': ' + did.length + '/' + all.length + '</b><span>' + L('Ibyakozwe neza', 'Completed well', 'Réussies') + ': ' + good + '</span></div><span class="pl-bar" role="img" aria-label="' + p + '%"><i style="width:' + p + '%"></i></span></div>' +
      (on || rec.length ? '<h2 class="section-title">' + L('Komeza', 'Continue', 'Continuer') + '</h2><div class="links pl-on">' + on + rec.map(function (x) { return link('🕘', x.title, L('Ubushize', 'Last time', 'Dernière fois') + ': ' + last(x).last.join('/'), x.go); }).join('') + '</div>' : '') +
      '<h2 class="section-title">' + L('Inama kuri wowe', 'Recommended for you', 'Conseillé pour vous') + '</h2><div class="sm-list pl-rec">' + a.slice(1, 5).map(function (y) { return card(y.x, y.why); }).join('') + '</div>' +
      '<div class="pl-find"><label class="pl-s"><span aria-hidden="true">🔎</span><input id="plS" type="search" value="' + esc(F.q) + '" placeholder="' + L('Shakisha igikorwa…', 'Search activities…', 'Chercher une activité…') + '" aria-label="' + L('Shakisha igikorwa', 'Search activities', 'Chercher une activité') + '"></label><div class="chips pl-f pl-c" id="plC" role="group" aria-label="' + L('Ibyiciro', 'Sections', 'Sections') + '"></div><div class="chips pl-f" id="plF" role="group" aria-label="' + L('Hitamo ibigaragara', 'Show only', 'Afficher seulement') + '"></div></div><div id="plList" aria-live="off"></div>' +
      '<p class="muted sm-note">' + L('Iyi ni imikino yo kwiga. Amategeko akoreshwa hano ava mu Iteka rya Perezida n° 85/01 ryo mu 2002 kandi ategereje gusuzumwa n’umunyamategeko.', 'These are learning activities. The rules come from Presidential Decree 85/01 of 2002 and are still waiting for a lawyer’s review.', 'Ce sont des activités d’apprentissage. Les règles viennent de l’arrêté présidentiel 85/01 de 2002 et attendent la relecture d’un juriste.') + '</p>' + moreLinks(['sim', 'diagrams', 'signs', 'practice']) + '</div>'; narrow();
    $('plS').oninput = function () { F.q = this.value; $('plList').innerHTML = lists(); };
  }

  /* ---------- sound: a short tone for right and wrong, and the question read aloud. The volume and the mute are those of the driving academy ---------- */
  var sound = {
    panel: function () {
      var o = window.Examiner && Examiner.opt; if (!o) return '';
      return '<details class="pl-snd"><summary aria-label="' + L('Ijwi', 'Sound', 'Son') + '">' + (o.mute ? '🔇' : '🔊') + '</summary><div><button type="button" class="btn wide" data-snd-read>▶ ' + L('Soma mu ijwi', 'Read aloud', 'Lire à voix haute') + '</button><label class="ac-sw"><input type="checkbox" data-snd="mute"' + (o.mute ? ' checked' : '') + '> ' + L('Nta jwi na rimwe', 'Mute everything', 'Couper le son') + '</label>' + [['fx', ['Amajwi y’ibisubizo', 'Answer sounds', 'Sons des réponses']], ['vol', ['Ijwi risoma', 'Reading voice', 'Voix de lecture']]].map(function (q) { return '<label class="ac-rg"><span>' + A(q[1]) + '</span><input type="range" min="0" max="1" step="0.1" value="' + (q[0] === 'vol' ? Voice.prefs().vol : o[q[0]]) + '" data-snd="' + q[0] + '"></label>'; }).join('') +
        '<p class="muted" id="sndNote" role="status">' + (S.lang === 'rw' ? L('Ibibazo byose biranditse. Telefone nyinshi nta jwi ry’Ikinyarwanda zigira.', 'Every question is written. Most phones have no Kinyarwanda voice.', 'Toutes les questions sont écrites. La plupart des téléphones n’ont pas de voix kinyarwanda.') : '') + '</p><button type="button" class="btn wide ghost" ' + act('go', 'voice') + '>' + L('Hitamo ijwi', 'Choose the voice', 'Choisir la voix') + '</button></div></details>';
    },
    ring: function (ok) { if (window.Examiner) { Examiner.wake(); Examiner.fx(ok ? 'good' : 'bad'); } },
    /* a new question: the last one is no longer read; the new one is, if the learner asked for that (not where every second counts) */
    fresh: function (quick) { Voice.stop(); if (Voice.prefs().play && !quick) sound.read(); },
    read: function () {
      var fb = $('plFb') || $('smFb'), ask = $('plAsk') || $('smAsk') || $('smNow'), box = fb && fb.innerText.trim() ? fb : ask, note = $('sndNote'); if (!box) return;
      var x = box.cloneNode(true); x.querySelectorAll('' + (S.lang === 'rw' ? '' : '[lang=rw], ') + '.k, [aria-hidden=true], .sm-ping').forEach(function (e) { e.remove(); }); x.querySelectorAll('b, br, div, p, li, small, h2, h3').forEach(function (e) { e.parentNode.insertBefore(document.createTextNode(e.tagName === 'B' && !/:\s*$/.test(e.textContent) ? ' ' : '\n'), e); if (e.tagName !== 'B' && e.tagName !== 'BR') e.appendChild(document.createTextNode('\n')); }); var words = [].map.call(x.querySelectorAll('h2, h3, b, p, .opt, .explain, blockquote'), function (e) { return e.querySelector('p, .opt, .explain, blockquote') || e.parentNode.closest('.explain, p, .opt') ? '' : e.textContent.trim(); }).filter(Boolean).join('\n') || x.textContent.trim();
VoiceView.read(words).then(function (how) { if (how === 'text' && note) note.textContent = L('Iki gikoresho nta jwi ry’uru rurimi gifite. Soma ikibazo cyanditse.', 'This device has no voice in this language. Please read the written question.', 'Cet appareil n’a pas de voix dans cette langue. Lisez la question écrite.'); });
    }
  };
  document.addEventListener('click', function (e) { var c = e.target.closest; if (!c) return; if (e.target.closest('[data-snd-read]')) return sound.read(); var d = document.querySelector('.pl-snd[open]'); if (d && !d.contains(e.target)) d.open = false; });
  document.addEventListener('input', function (e) { var k = e.target.dataset && e.target.dataset.snd; if (!k) return; if (k === 'vol') return Voice.set('vol', +e.target.value); Examiner.set(k, k === 'mute' ? e.target.checked : +e.target.value); if (k === 'fx') sound.ring(true); if (k === 'mute') { var s = e.target.closest('.pl-snd').querySelector('summary'); s.textContent = e.target.checked ? '🔇' : '🔊'; } });

  /* ---------- a round ---------- */
  function dots() { return '<div class="sm-dots" role="img" aria-label="' + (PL.i + 1) + ' ' + t('of') + ' ' + PL.list.length + '">' + PL.list.map(function (_, n) { return '<i class="' + (n === PL.i ? 'on' : n < PL.i ? 'was' + (PL.ans[n] && !PL.ans[n].ok ? ' no' : '') : '') + '"></i>'; }).join('') + '<span>' + (PL.i + 1) + '/' + PL.list.length + '</span></div>'; }
  function law(ref) { return ref ? SimView.kit.law({ status: 'legal', ref: { doc: ref[3] || 'po_85_01_2002', art: ref[0], page: ref[1], quote: ref[2] } }) : ''; }
  function round() {
    var g = PL.g, r = PL.list[PL.i], n = PL.i, last = n + 1 >= PL.list.length;
    view().innerHTML = '<div class="sm pl"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><div class="sm-h"><details class="pl-help"><summary class="btn sm ghost">? ' + L('Uko bikorwa', 'How to play', 'Mode d’emploi') + '</summary>' + steps(g) + '</details></div><div class="sm-cols"><div class="sm-stage">' + SimView.kit.strip(g.ic, A(g.title), A(g.goal), PL.i, PL.list.length) + dots() + '<div class="pl-stage" id="plStage"></div></div><div class="sm-side"><section class="card pl-ask" id="plAsk"></section><div id="plFb" class="sm-fb" aria-live="polite"></div><div id="plGo"></div><div id="plLaw"></div></div></div></div>';
    var api = {
      stage: $('plStage'), ask: $('plAsk'), L: L, A: A, answered: false,
      /** ok: right or not; html: why; o: {ref:[article, page, quote], label: what the round was about, extra: html under the law, right: the right answer} */
      done: function (ok, html, o) {
        if (api.answered) return; api.answered = true; sound.ring(ok); o = o || {}; PL.ans[n] = { ok: !!ok, html: html, label: o.label || '', right: o.right || '', ref: o.ref };
        $('plFb').innerHTML = SimView.kit.verdict(ok, html, !ok && o.right ? '<span class="sm-right"><b>' + L('Igikwiye', 'The right answer', 'La bonne réponse') + ':</b> ' + o.right + '</span>' : '');
        $('plGo').innerHTML = '<button type="button" class="btn wide" id="plNext">' + (last ? L('Reba ibisubizo', 'See the result', 'Voir le bilan') : L('Komeza', 'Continue', 'Continuer')) + ' →</button>'; $('plLaw').innerHTML = law(o.ref) + (o.extra || '');
        var on = function () { clearTimeout(wait); if (!PL) return; if (last) return finish(); PL.i++; show(); view().scrollTop = 0; }; $('plNext').onclick = on; $('plNext').focus({ preventScroll: true });
        if (g.quick && ok) wait = setTimeout(on, 1100); else if (matchMedia('(max-width: 860px)').matches) $('plFb').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    };
    g.draw(r, api); sound.fresh(g.quick);
  }
  /** Answer buttons. list: [{x: text or html, ok, ic}]; pick(k) is told once. */
  function options(box, list, pick) {
    var d = document.createElement('div'); d.className = 'pl-opts' + (list.length === 2 ? ' is-two' : ''); d.innerHTML = list.map(function (o, k) { return '<button type="button" class="opt" data-k="' + k + '"><span class="k">' + (o.ic || k + 1) + '</span><span>' + o.x + '</span></button>'; }).join(''); box.appendChild(d);
    var bs = d.querySelectorAll('.opt'); bs.forEach(function (b) { b.onclick = function () { bs.forEach(function (y, k) { y.disabled = true; if (list[k].ok) y.classList.add('correct'); else if (y === b) y.classList.add('wrong'); }); pick(+b.dataset.k); }; }); return d;
  }

  /* ---------- the result ---------- */
  function finish() {
    PL.done = true; if (PL.redo) { show(); view().scrollTop = 0; return; } var p = sess(), b = p.sims = Object.assign({}, p.sims), k = key(PL.g), x = Object.assign({ n: 0 }, b[k]), T = [PL.ans.filter(function (a) { return a.ok; }).length, PL.list.length];
    PL.before = x.last || null; x.n++; x.t = Date.now(); x.last = T; if (!x.best || T[0] / T[1] >= x.best[0] / x.best[1]) x.best = T; x.ok = (x.ok || 0) + T[0]; x.all = (x.all || 0) + T[1]; x.miss = []; b[k] = x; bumpDaily(); saveProgress(); show(); view().scrollTop = 0;
  }
  function result() {
    var g = PL.g, ok = PL.ans.filter(function (a) { return a.ok; }).length, all = PL.list.length, p = Math.round(ok / all * 100), bad = PL.ans.filter(function (a) { return !a.ok; }), sh = shown(), nx = sh[(sh.indexOf(g) + 1) % sh.length];
    view().innerHTML = '<div class="sm sm-end"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><section class="card sm-score">' + ring(p, p >= 70 ? 'ok' : '') + '<div><h1>' + (p === 100 ? L('Byose ni byo', 'All correct', 'Tout est juste') : p >= 70 ? L('Ni byiza', 'Good work', 'Bon travail') : L('Ongera witoze gato', 'A little more practice', 'Encore un peu d’entraînement')) + '</h1><p>' + A(g.title) + ' · ' + ok + '/' + all + (PL.before ? ' · ' + L('ubushize', 'last time', 'dernière fois') + ' ' + PL.before.join('/') : '') + '</p></div></section>' +
      '<div class="sm-ends">' + (bad.length ? '<button type="button" class="btn sign" ' + act('play', 'redo') + '>↻ ' + L('Subiramo ibyo wibeshyeho', 'Redo what you missed', 'Refaire mes erreurs') + ' (' + bad.length + ')</button>' : '') + '<button type="button" class="btn" ' + act('play', 'open', g.id) + '>↻ ' + L('Ongera ukine', 'Play again', 'Rejouer') + '</button><button type="button" class="btn ghost" ' + act('practiseTopic', g.cats[0]) + '>🎯 ' + L('Ibibazo kuri', 'Questions on', 'Questions sur') + ': ' + catLabel(g.cats[0]) + '</button></div>' +
      (bad.length ? '<h2 class="section-title">' + L('Ibyo ukwiye kwibuka', 'Worth remembering', 'À retenir') + '</h2><ol class="sm-review">' + bad.map(function (a) { return '<li class="card no">' + (a.label ? '<b>' + a.label + '</b>' : '') + (a.right ? '<p><b>' + L('Igikwiye', 'The right answer', 'La bonne réponse') + ':</b> ' + a.right + '</p>' : '') + '<p>' + a.html + '</p>' + (a.ref ? '<div class="row"><button type="button" class="btn sm ghost" ' + act('openLaw', a.ref[3] || 'po_85_01_2002', a.ref[1]) + '>⚖️ ' + L('Ingingo ya', 'Article', 'Article') + ' ' + a.ref[0] + '</button></div>' : '') + '</li>'; }).join('') + '</ol>' : '') +
      '<button type="button" class="btn sm ghost" ' + act('report', 'sim', key(g)) + '>⚠ ' + L('Menyesha ikosa', 'Report a mistake', 'Signaler une erreur') + '</button><h2 class="section-title">' + L('Ibikurikira', 'What next', 'Et ensuite') + '</h2><div class="links"><button type="button" class="link" ' + act('play', 'intro', nx.id) + '><span class="t-ico">🧩</span><span class="link-t"><b>' + A(nx.title) + '</b><span>' + A(nx.goal) + '</span></span></button></div></div>';
  }

  function show() { clearTimeout(wait); if (!PL) return landing(); if (PL.done) return result(); round(); }
  function ready(g, run) {
    if (!g.pics || (navigator.onLine !== false && !Play.saved)) return run();
    look().then(function () { if (g.pics().length >= 12) return run(); toast(L('Nta interineti, kandi amashusho y’ibyapa ntarabikwa kuri iki gikoresho. Yabike muri Igenamiterere igihe ufite interineti.', 'You are offline and the sign pictures are not saved on this device yet. Save them in Settings when you are online.', 'Hors ligne : les images des panneaux ne sont pas encore enregistrées. Enregistrez-les dans les Paramètres une fois connecté.')); });
  }
  var DO = {
    open: function (id) { var g = get(id); ready(g, function () { open(id); if (current !== 'play') go('play'); else show(); view().scrollTop = 0; }); },
    intro: function (id) { var g = get(id); if (seen(g)) return DO.open(id); PL = null; if (current !== 'play') go('play'); intro(g); view().scrollTop = 0; },
    redo: function () { var l = PL.list.filter(function (_, i) { return !PL.ans[i].ok; }); PL = { g: PL.g, list: l, i: 0, ans: [], done: false, redo: true }; show(); },       // a second look: it does not change the saved score
    filter: function (k) { F.k = k; narrow(); }, cat: function (k) { F.c = k; if (ONLY !== 'all') { ONLY = k; return landing(); } narrow(); var y = $('plList'); if (y) y.scrollIntoView({ block: 'nearest' }); }, close: function () { hold(); PL = null; show(); },
    resume: function () { var h = held(); if (!h) return; HELD = null; PL = h.s; PL.i = h.i; if (current !== 'play') go('play'); else show(); }
  };
  window.Play = {
    at: function (k) { if (k) { ONLY = SECT.some(function (s) { return s[0] === k; }) ? k : 'all'; F = { q: '', k: 'all', c: ONLY }; } return ONLY; }, sectName: function (k) { return A(SECT.find(function (s) { return s[0] === k; })[2]); },       // the menu (menu.js)
    add: function (g) { GAMES.push(g); }, list: GAMES, get: get, mix: mix, options: options, show: show, home: home, topic: topic, act: function (n, id) { if (EX && !EX.done) return; DO[n](id); if (n !== 'filter' && n !== 'cat') view().scrollTop = 0; },
    leave: function (k) { clearTimeout(wait); if (window.Examiner && k !== 'academy') Examiner.stop(); if (k !== 'play' && k !== 'legal') { hold(); PL = null; if (ONLY !== 'all') ONLY = F.c = 'all'; } }, session: function () { return PL; }, key: key, title: function (k) { var g = GAMES.find(function (x) { return key(x) === k; }); return g ? { rw: g.title[0], en: g.title[1], fr: g.title[2] } : null; }, shown: shown, pic: pic, sound: sound
  };
})();
