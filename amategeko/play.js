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
  var GROUPS = [       // the order of the list, by what the learner does; an activity named nowhere goes to the last group
    [['Uratwaye', 'Behind the wheel', 'Au volant'], ['trip', 'road', 'lanes', 'lights', 'cop', 'lines', 'night', 'signs']],
    [['Reba neza, ufate icyemezo', 'Look closely and decide', 'Observez et décidez'], ['chief', 'order', 'find', 'lamps']],
    [['Imibare yo mu itegeko', 'The numbers in the law', 'Les nombres de la loi'], ['ruler', 'dial', 'ladder', 'fill', 'numbers']],
    [['Ibyapa n’amategeko', 'Signs and rules', 'Panneaux et règles'], ['pairs', 'sort', 'truth']]
  ];
  /* how each one is played, and how hard it is (1 to 3) */
  var PICK = ['Reba ishusho neza, hanyuma uhitemo igisubizo kimwe.', 'Look at the picture, then choose one answer.', 'Observez l’image, puis choisissez une réponse.'], ORDER = ['Kanda ibintu ukurikije uko bikurikirana. Ikitondetse nabi, ongera ugikandeho.', 'Tap things in the right order. Tap again to undo.', 'Touchez dans le bon ordre. Touchez à nouveau pour annuler.'];
  var HOW = {
    trip: [2, ['Buri ntambwe y’urugendo ifite ikibazo cyayo: reba imbere y’imodoka, hanyuma ufate icyemezo.', 'Each stretch of the trip has its own question: look ahead of the car, then decide.', 'Chaque étape a sa question : regardez devant la voiture, puis décidez.']], road: [2, PICK], lanes: [2, ['Soma ikibazo, uhitemo igisate A, B cyangwa C. Imodoka ihita ijya muri icyo gisate.', 'Read the question and choose lane A, B or C. The car then moves into it.', 'Lisez la question et choisissez la voie A, B ou C. La voiture s’y place.']], lights: [1, PICK], cop: [2, ['Reba amaboko y’umupolisi n’uruhande agufitiye, uhitemo guhagarara cyangwa gukomeza.', 'Look at the officer’s arms and at which side faces you, then choose stop or go.', 'Observez les bras de l’agent et sa position, puis choisissez.']], lines: [1, PICK],
    night: [2, ['Gerageza amatara, urebe icyo ahindura mu muhanda, hanyuma wemeze akwiye.', 'Try the lights, see what changes on the road, then confirm the right ones.', 'Essayez les feux, voyez l’effet sur la route, puis validez.']], signs: [1, PICK], chief: [2, ['Soma amakuru y’ikinyabiziga kiri imbere yawe, wemeze niba cyubahirije itegeko.', 'Read the facts of the vehicle in front of you and decide whether it follows the law.', 'Lisez les faits du véhicule et dites s’il respecte la loi.']], order: [3, ORDER],
    find: [3, ['Kanda ikintu cyose kinyuranyije n’amategeko mu ishusho. Urangije, wemeze ko wabonye byose.', 'Tap everything in the picture that breaks the rules, then confirm that you found them all.', 'Touchez tout ce qui enfreint les règles, puis validez.']], lamps: [1, ['Kanda itara rivugwa ku ishusho y’imodoka.', 'Tap the lamp that is asked for on the car.', 'Touchez le feu demandé sur la voiture.']], ruler: [2, ['Sunika akamenyetso cyangwa ukoreshe utubuto, ugere aho itegeko ribyemera, hanyuma wemeze.', 'Slide the marker or use the buttons until it is where the law allows, then confirm.', 'Faites glisser le curseur jusqu’au bon endroit, puis validez.']],
    dial: [2, ['Zunguza urushinge ku muvuduko ntarengwa, hanyuma wemeze.', 'Turn the needle to the top speed, then confirm.', 'Tournez l’aiguille jusqu’à la vitesse maximale, puis validez.']], ladder: [3, ORDER], fill: [2, ['Soma ingingo y’itegeko, uhitemo umubare ubuzemo.', 'Read the article and choose the missing number.', 'Lisez l’article et choisissez le nombre manquant.']], numbers: [2, ['Kanda igipirizo gifite igisubizo cy’ukuri.', 'Tap the balloon with the right answer.', 'Touchez le ballon qui porte la bonne réponse.']],
    pairs: [1, ['Kanda icyapa, hanyuma ukande icyo kivuga.', 'Tap a sign, then tap its meaning.', 'Touchez un panneau, puis son sens.']], sort: [1, ['Reba icyapa, uhitemo itsinda ririmo.', 'Look at the sign and choose its group.', 'Regardez le panneau et choisissez son groupe.']], truth: [2, ['Soma ibyo umuntu avuze, uhitemo niba ari ukuri.', 'Read what the person says and choose whether it is true.', 'Lisez l’affirmation et dites si elle est vraie.']]
  }, LEVELS = [['Byoroshye', 'Easy', 'Facile'], ['Biringaniye', 'Medium', 'Moyen'], ['Bikomeye', 'Hard', 'Difficile']];
  var level = function (g) { return (HOW[g.id] || [2])[0]; }, mins = function (g) { return Math.max(2, Math.round(g.n * (g.quick ? .3 : g.id === 'pairs' ? .7 : .5))); }, about = function (g) { return A(LEVELS[level(g) - 1]) + ' · ' + L('iminota ' + mins(g), mins(g) + ' min', mins(g) + ' min'); };
  /** what the teacher gave and is not done yet */
  function given(g) { var a = sess().assignment; return !!a && (a.sims || []).indexOf(key(g)) >= 0 && !simDone(sess(), a, key(g)); }
  function rank(g) { for (var i = 0; i < GROUPS.length; i++) { var k = GROUPS[i][1].indexOf(g.id); if (k >= 0) return i * 100 + k; } return 999; }
  function shown() { return GAMES.slice().sort(function (a, b) { return rank(a) - rank(b); }).filter(function (g) { return !g.claims || g.claims().length > 2; }); }      // made from questions: only when there are enough of them
  /* offline: which sign pictures are on this device (they are kept once opened, or all at once from Settings) */
  function look() {
    if (navigator.onLine !== false || !('caches' in window)) { Play.saved = null; return Promise.resolve(); }
    return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^amg-assets/.test(k); }).map(function (k) { return caches.open(k).then(function (c) { return c.keys(); }); })); }).then(function (a) { var h = {}; [].concat.apply([], a).forEach(function (r) { var m = /\/(SIGN_[^/]+)\.png/.exec(decodeURIComponent(r.url)); if (m) h[m[1]] = 1; }); Play.saved = h; }).catch(function () { Play.saved = null; });
  }
  function open(id) { var g = get(id), list = g.make(g.n); PL = { g: g, list: list, i: 0, ans: [], done: false }; }

  /* ---------- the list ---------- */
  function badge(g) { var x = book()[key(g)]; if (!x) return '<span class="sm-tag">' + L('Ntarakorwa', 'Not tried yet', 'Pas encore fait') + '</span>'; return '<span class="sm-tag ' + (x.last[0] === x.last[1] ? 'is-ok' : 'is-mid') + '">' + (x.last[0] === x.last[1] ? '✓ ' : '↻ ') + x.last.join('/') + '</span>'; }
  function next() {
    var set = shown().find(given); if (set) return { g: set, why: L('Umwarimu wawe yaguhaye iki gikorwa.', 'Your teacher gave you this one.', 'Votre enseignant vous a donné cette activité.') };
    var b = book(), fresh = shown().find(function (g) { return !b[key(g)]; }); if (fresh) return { g: fresh, why: L('Ntarakorwa. Bifata iminota mike.', 'You have not tried it yet. It takes a few minutes.', 'Pas encore essayé. Quelques minutes suffisent.') };
    var low = shown().slice().sort(function (x, y) { var p = b[key(x)].last, q = b[key(y)].last; return p[0] / p[1] - q[0] / q[1]; })[0], z = b[key(low)].last;
    return { g: low, why: z[0] < z[1] ? L('Ubushize wagize ' + z.join('/') + '. Ongera ugerageze.', 'Last time you scored ' + z.join('/') + '. Try again.', 'La dernière fois : ' + z.join('/') + '. Réessayez.') : L('Byose warabikoze neza. Ongera witoze kugira ngo utibagirwa.', 'You did them all well. Practise again so you do not forget.', 'Tout est réussi. Recommencez pour ne pas oublier.') };
  }
  function card(g) { return '<button type="button" class="sm-card" ' + act('play', 'intro', g.id) + '><span class="sm-pic pl-pic" aria-hidden="true">' + g.thumb() + '</span><span class="sm-card-t"><b>' + A(g.title) + '</b><span class="muted">' + A(g.goal) + '</span><span class="sm-meta">' + (given(g) ? '<span class="sm-tag is-mid">👩‍🏫 ' + L('Wahawe n’umwarimu', 'From your teacher', 'De votre enseignant') + '</span>' : '') + badge(g) + '<small>' + about(g) + '</small></span></span></button>'; }
  /** The home page opens with this: the next activity, large, and the ones to do after it. */
  function home() {
    var a = next(), b = book(), all = shown(), did = all.filter(function (g) { return b[key(g)]; }).length, i = all.indexOf(a.g), rest = all.slice(i + 1).concat(all.slice(0, i)), more = rest.filter(function (g) { return !b[key(g)]; }).concat(rest.filter(function (g) { return b[key(g)]; })).slice(0, 6);
    return '<section class="pl-home"><div class="sm-hero"><div class="sm-hero-t"><small class="pl-k">' + t('play') + ' · ' + L(did + ' kuri ' + all.length + ' warabikoze', did + ' of ' + all.length + ' tried', did + ' sur ' + all.length + ' essayées') + '</small><h2>' + A(a.g.title) + '</h2><p>' + A(a.g.goal) + '</p><div class="row"><button type="button" class="btn sign" ' + act('play', 'intro', a.g.id) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button><button type="button" class="btn on-ink" ' + act('go', 'sim') + '>🛞 ' + t('sim') + '</button></div></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + a.g.thumb() + '</div></div>' +
      '<div class="pl-top"><h2 class="section-title">' + L('Hitamo ikindi gikorwa', 'Choose another activity', 'Choisir une autre activité') + '</h2><button type="button" class="btn sm ghost" ' + act('go', 'play') + '>' + L('Reba byose', 'See all', 'Tout voir') + ' (' + all.length + ') →</button></div><div class="sm-list">' + more.map(card).join('') + '</div></section>';
  }
  /** Links to the activities about one topic, for lessons and practice results. */
  function topic(cat, n) { var b = book(); return shown().filter(function (g) { return g.cats.indexOf(cat) >= 0; }).sort(function (x, y) { return !!b[key(x)] - !!b[key(y)]; }).slice(0, n || 3).map(function (g) { return '<button type="button" class="link" ' + act('play', 'intro', g.id) + '><span class="t-ico">🧩</span><span class="link-t"><b>' + A(g.title) + '</b><span>' + A(g.goal) + '</span></span></button>'; }).join(''); }
  /* the list, narrowed by a word, by what is done, or by how hard it is */
  var F = { q: '', k: 'all' }, seen = function (g) { return book()[key(g)]; }, full = function (g) { var x = seen(g); return !!x && x.last[0] / x.last[1] >= .8; }, plain = function (x) { return String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, ''); };
  var FILTERS = [['all', ['Byose', 'All', 'Toutes'], function () { return true; }], ['set', ['Wahawe n’umwarimu', 'From your teacher', 'De votre enseignant'], given], ['new', ['Ibitarakorwa', 'Not tried', 'Pas essayées'], function (g) { return !seen(g); }], ['low', ['Ibyo kongera', 'Try again', 'À refaire'], function (g) { return seen(g) && !full(g); }], ['done', ['Ibyakozwe neza', 'Done well', 'Réussies'], full]].concat([1, 2, 3].map(function (n) { return ['l' + n, LEVELS[n - 1], function (g) { return level(g) === n; }]; }));
  function lists() {
    var test = FILTERS.find(function (f) { return f[0] === F.k; })[2], q = plain(F.q.trim()), all = shown().filter(function (g) { return test(g) && (!q || plain(g.title.join(' ') + ' ' + g.goal.join(' ') + ' ' + g.cats.map(catLabel).join(' ')).indexOf(q) >= 0); });
    if (!all.length) return '<p class="muted pl-none">' + L('Nta gikorwa kibonetse. Hindura ibyo ushakisha.', 'No activity found. Change your search.', 'Aucune activité trouvée. Modifiez la recherche.') + '</p>';
    return GROUPS.map(function (x, i) { var l = all.filter(function (g) { return Math.min(GROUPS.length - 1, Math.floor(rank(g) / 100)) === i; }); return l.length ? '<h2 class="section-title">' + A(x[0]) + '</h2>' + (i || q || F.k !== 'all' ? '' : '<button type="button" class="link pl-sim" ' + act('go', 'sim') + '><span class="t-ico">🛞</span><span class="link-t"><b>' + t('sim') + '</b><span>' + L('Ibihe byo mu muhanda bikurikirana: fata ibyemezo urebe icyo bitera.', 'Whole road situations: decide and see what follows.', 'Des situations complètes : décidez et voyez la suite.') + '</span></span></button>') + '<div class="sm-list">' + l.map(card).join('') + '</div>' : ''; }).join('');
  }
  /** Before the first round: what it is for, how it is played, how long it takes. Someone who has played it goes straight in. */
  function intro(g) {
    view().innerHTML = '<div class="sm pl-in"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><section class="sm-hero"><div class="sm-hero-t"><small class="pl-k">' + g.cats.map(catLabel).join(' · ') + '</small><h1>' + A(g.title) + '</h1><p>' + A(g.goal) + '</p>' + steps(g) + '<p class="pl-facts"><span>' + L('Ibice ' + g.n, g.n + ' rounds', g.n + ' étapes') + '</span><span>' + about(g) + '</span><span>' + L('Nta gihe ntarengwa', 'No time limit', 'Sans limite de temps') + '</span></p><button type="button" class="btn sign" id="plStart" ' + act('play', 'open', g.id) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + g.thumb() + '</div></section></div>'; Play.live(view()); $('plStart').focus({ preventScroll: true });
  }
  function steps(g) { return '<ol class="pl-steps"><li>' + A((HOW[g.id] || [0, PICK])[1]) + '</li><li>' + L('Reba impamvu n’ingingo y’itegeko nyuma ya buri gisubizo.', 'After every answer, read the reason and the article.', 'Après chaque réponse, lisez la raison et l’article.') + '</li><li>' + L('Ku iherezo, subiramo ibyo wibeshyeho gusa.', 'At the end, redo only what you missed.', 'À la fin, refaites seulement ce que vous avez manqué.') + '</li></ol>'; }
  function landing() {
    var a = next(), b = book(), did = shown().filter(function (g) { return b[key(g)]; }).length;
    view().innerHTML = '<div class="sm-home"><section class="sm-hero"><div class="sm-hero-t"><h1>' + L('Kina wige', 'Play and learn', 'Jouer et apprendre') + '</h1><p>' + L('Kora ku bintu, ubisunike, ubihuze. Buri gisubizo kikwereka impamvu n’ingingo y’itegeko.', 'Touch things, move them, match them. Every answer shows the reason and the article.', 'Touchez, déplacez, associez. Chaque réponse montre la raison et l’article.') + '</p>' +
      '<div class="sm-next"><small>' + L('Icyo tukugira inama yo gukora', 'Recommended next', 'Conseillé maintenant') + '</small><b>' + A(a.g.title) + '</b><span>' + a.why + '</span></div><button type="button" class="btn sign" ' + act('play', 'intro', a.g.id) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + a.g.thumb() + '</div></section>' +
      '<p class="pl-sum">' + L('Umaze gukina ' + did + ' kuri ' + shown().length + '. Nta gihe ntarengwa, kandi ibibazo birahinduka buri gihe.', 'You have tried ' + did + ' of ' + shown().length + '. There is no time limit and the rounds change every time.', 'Vous en avez essayé ' + did + ' sur ' + shown().length + '. Sans limite de temps, et les questions changent à chaque fois.') + '</p>' +
      '<div class="pl-find"><label class="pl-s"><span aria-hidden="true">🔎</span><input id="plS" type="search" value="' + esc(F.q) + '" placeholder="' + L('Shakisha igikorwa…', 'Search activities…', 'Chercher une activité…') + '" aria-label="' + L('Shakisha igikorwa', 'Search activities', 'Chercher une activité') + '"></label><div class="chips pl-f">' + FILTERS.filter(function (f) { return f[0] === 'all' || f[0] === F.k || shown().some(f[2]); }).map(function (f) { return '<button type="button" class="chip' + (F.k === f[0] ? ' active' : '') + '" aria-pressed="' + (F.k === f[0]) + '" ' + act('play', 'filter', f[0]) + '>' + A(f[1]) + '</button>'; }).join('') + '</div></div><div id="plList">' + lists() + '</div>' +
      '<p class="muted sm-note">' + L('Iyi ni imikino yo kwiga. Amategeko akoreshwa hano ava mu Iteka rya Perezida n° 85/01 ryo mu 2002 kandi ategereje gusuzumwa n’umunyamategeko.', 'These are learning activities. The rules come from Presidential Decree 85/01 of 2002 and are still waiting for a lawyer’s review.', 'Ce sont des activités d’apprentissage. Les règles viennent de l’arrêté présidentiel 85/01 de 2002 et attendent la relecture d’un juriste.') + '</p>' + moreLinks(['sim', 'diagrams', 'signs', 'practice']) + '</div>'; Play.live(view());
    $('plS').oninput = function () { F.q = this.value; $('plList').innerHTML = lists(); Play.live($('plList')); };
  }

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
        if (api.answered) return; api.answered = true; o = o || {}; PL.ans[n] = { ok: !!ok, html: html, label: o.label || '', right: o.right || '', ref: o.ref };
        $('plFb').innerHTML = SimView.kit.verdict(ok, html, !ok && o.right ? '<span class="sm-right"><b>' + L('Igikwiye', 'The right answer', 'La bonne réponse') + ':</b> ' + o.right + '</span>' : '');
        $('plGo').innerHTML = '<button type="button" class="btn wide" id="plNext">' + (last ? L('Reba ibisubizo', 'See the result', 'Voir le bilan') : L('Komeza', 'Continue', 'Continuer')) + ' →</button>'; $('plLaw').innerHTML = law(o.ref) + (o.extra || '');
        var on = function () { clearTimeout(wait); if (!PL) return; if (last) return finish(); PL.i++; show(); view().scrollTop = 0; }; $('plNext').onclick = on; $('plNext').focus({ preventScroll: true });
        if (g.quick && ok) wait = setTimeout(on, 1100); else if (matchMedia('(max-width: 860px)').matches) $('plFb').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    };
    g.draw(r, api);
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
    filter: function (k) { F.k = k; show(); }, close: function () { PL = null; show(); }
  };
  window.Play = {
    add: function (g) { GAMES.push(g); }, list: GAMES, get: get, mix: mix, options: options, show: show, home: home, topic: topic, act: function (n, id) { if (EX && !EX.done) return; DO[n](id); if (n !== 'filter') view().scrollTop = 0; },
    leave: function (k) { clearTimeout(wait); if (k !== 'play' && k !== 'legal') PL = null; }, session: function () { return PL; }, key: key, title: function (k) { var g = GAMES.find(function (x) { return key(x) === k; }); return g ? { rw: g.title[0], en: g.title[1], fr: g.title[2] } : null; }, shown: shown
  };
})();
