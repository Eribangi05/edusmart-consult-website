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
  function shown() { return GAMES.filter(function (g) { return !g.claims || g.claims().length > 2; }); }      // made from questions: only when there are enough of them
  /* offline: which sign pictures are on this device (they are kept once opened, or all at once from Settings) */
  function look() {
    if (navigator.onLine !== false || !('caches' in window)) { Play.saved = null; return Promise.resolve(); }
    return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^amg-assets/.test(k); }).map(function (k) { return caches.open(k).then(function (c) { return c.keys(); }); })); }).then(function (a) { var h = {}; [].concat.apply([], a).forEach(function (r) { var m = /\/(SIGN_[^/]+)\.png/.exec(decodeURIComponent(r.url)); if (m) h[m[1]] = 1; }); Play.saved = h; }).catch(function () { Play.saved = null; });
  }
  function open(id) { var g = get(id), list = g.make(g.n); PL = { g: g, list: list, i: 0, ans: [], done: false }; }

  /* ---------- the list ---------- */
  function badge(g) { var x = book()[key(g)]; if (!x) return '<span class="sm-tag">' + L('Ntarakorwa', 'Not tried yet', 'Pas encore fait') + '</span>'; return '<span class="sm-tag ' + (x.last[0] === x.last[1] ? 'is-ok' : 'is-mid') + '">' + (x.last[0] === x.last[1] ? '✓ ' : '↻ ') + x.last.join('/') + '</span>'; }
  function next() {
    var b = book(), fresh = shown().find(function (g) { return !b[key(g)]; }); if (fresh) return { g: fresh, why: L('Ntarakorwa. Bifata iminota mike.', 'You have not tried it yet. It takes a few minutes.', 'Pas encore essayé. Quelques minutes suffisent.') };
    var low = shown().slice().sort(function (x, y) { var p = b[key(x)].last, q = b[key(y)].last; return p[0] / p[1] - q[0] / q[1]; })[0], z = b[key(low)].last;
    return { g: low, why: z[0] < z[1] ? L('Ubushize wagize ' + z.join('/') + '. Ongera ugerageze.', 'Last time you scored ' + z.join('/') + '. Try again.', 'La dernière fois : ' + z.join('/') + '. Réessayez.') : L('Byose warabikoze neza. Ongera witoze kugira ngo utibagirwa.', 'You did them all well. Practise again so you do not forget.', 'Tout est réussi. Recommencez pour ne pas oublier.') };
  }
  function landing() {
    var a = next(), b = book(), did = shown().filter(function (g) { return b[key(g)]; }).length;
    view().innerHTML = '<div class="sm-home"><section class="sm-hero"><div class="sm-hero-t"><h1>' + L('Kina wige', 'Play and learn', 'Jouer et apprendre') + '</h1><p>' + L('Kora ku bintu, ubisunike, ubihuze. Buri gisubizo kikwereka impamvu n’ingingo y’itegeko.', 'Touch things, move them, match them. Every answer shows the reason and the article.', 'Touchez, déplacez, associez. Chaque réponse montre la raison et l’article.') + '</p>' +
      '<div class="sm-next"><small>' + L('Icyo tukugira inama yo gukora', 'Recommended next', 'Conseillé maintenant') + '</small><b>' + A(a.g.title) + '</b><span>' + a.why + '</span></div><button type="button" class="btn sign" ' + act('play', 'open', a.g.id) + '>▶ ' + L('Tangira', 'Start', 'Commencer') + '</button></div><div class="sm-hero-p pl-pic" aria-hidden="true">' + a.g.thumb() + '</div></section>' +
      '<p class="pl-sum">' + L('Umaze gukina ' + did + ' kuri ' + shown().length + '. Nta gihe ntarengwa, kandi ibibazo birahinduka buri gihe.', 'You have tried ' + did + ' of ' + shown().length + '. There is no time limit and the rounds change every time.', 'Vous en avez essayé ' + did + ' sur ' + shown().length + '. Sans limite de temps, et les questions changent à chaque fois.') + '</p>' +
      '<div class="sm-list">' + shown().map(function (g) { return '<button type="button" class="sm-card" ' + act('play', 'open', g.id) + '><span class="sm-pic pl-pic" aria-hidden="true">' + g.thumb() + '</span><span class="sm-card-t"><b>' + A(g.title) + '</b><span class="muted">' + A(g.goal) + '</span><span class="sm-meta">' + badge(g) + '</span></span></button>'; }).join('') + '</div>' +
      '<p class="muted sm-note">' + L('Iyi ni imikino yo kwiga. Amategeko akoreshwa hano ava mu Iteka rya Perezida n° 85/01 ryo mu 2002 kandi ategereje gusuzumwa n’umunyamategeko.', 'These are learning activities. The rules come from Presidential Decree 85/01 of 2002 and are still waiting for a lawyer’s review.', 'Ce sont des activités d’apprentissage. Les règles viennent de l’arrêté présidentiel 85/01 de 2002 et attendent la relecture d’un juriste.') + '</p>' + moreLinks(['sim', 'diagrams', 'signs', 'practice']) + '</div>'; Play.live(view());
  }

  /* ---------- a round ---------- */
  function dots() { return '<div class="sm-dots" role="img" aria-label="' + (PL.i + 1) + ' ' + t('of') + ' ' + PL.list.length + '">' + PL.list.map(function (_, n) { return '<i class="' + (n === PL.i ? 'on' : n < PL.i ? 'was' : '') + '"></i>'; }).join('') + '<span>' + (PL.i + 1) + '/' + PL.list.length + '</span></div>'; }
  function law(ref) { return ref ? SimView.kit.law({ status: 'legal', ref: { doc: ref[3] || 'po_85_01_2002', art: ref[0], page: ref[1], quote: ref[2] } }) : ''; }
  function round() {
    var g = PL.g, r = PL.list[PL.i], n = PL.i, last = n + 1 >= PL.list.length;
    view().innerHTML = '<div class="sm pl"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><div class="sm-h"><h1>' + A(g.title) + '</h1></div><div class="sm-cols"><div class="sm-stage">' + dots() + '<div class="pl-stage" id="plStage"></div></div><div class="sm-side"><section class="card pl-ask" id="plAsk"></section><div id="plFb" class="sm-fb" aria-live="polite"></div><div id="plGo"></div><div id="plLaw"></div></div></div></div>';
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
    PL.done = true; var p = sess(), b = p.sims = Object.assign({}, p.sims), k = key(PL.g), x = Object.assign({ n: 0 }, b[k]), T = [PL.ans.filter(function (a) { return a.ok; }).length, PL.list.length];
    PL.before = x.last || null; x.n++; x.t = Date.now(); x.last = T; if (!x.best || T[0] / T[1] >= x.best[0] / x.best[1]) x.best = T; x.ok = (x.ok || 0) + T[0]; x.all = (x.all || 0) + T[1]; x.miss = []; b[k] = x; bumpDaily(); saveProgress(); show(); view().scrollTop = 0;
  }
  function result() {
    var g = PL.g, ok = PL.ans.filter(function (a) { return a.ok; }).length, all = PL.list.length, p = Math.round(ok / all * 100), bad = PL.ans.filter(function (a) { return !a.ok; }), sh = shown(), nx = sh[(sh.indexOf(g) + 1) % sh.length];
    view().innerHTML = '<div class="sm sm-end"><button type="button" class="btn ghost sm" ' + act('play', 'close') + '>← ' + t('back') + '</button><section class="card sm-score">' + ring(p, p >= 70 ? 'ok' : '') + '<div><h1>' + (p === 100 ? L('Byose ni byo', 'All correct', 'Tout est juste') : p >= 70 ? L('Ni byiza', 'Good work', 'Bon travail') : L('Ongera witoze gato', 'A little more practice', 'Encore un peu d’entraînement')) + '</h1><p>' + A(g.title) + ' · ' + ok + '/' + all + (PL.before ? ' · ' + L('ubushize', 'last time', 'dernière fois') + ' ' + PL.before.join('/') : '') + '</p></div></section>' +
      '<div class="sm-ends"><button type="button" class="btn" ' + act('play', 'open', g.id) + '>↻ ' + L('Ongera ukine', 'Play again', 'Rejouer') + '</button><button type="button" class="btn ghost" ' + act('practiseTopic', g.cats[0]) + '>🎯 ' + L('Ibibazo kuri', 'Questions on', 'Questions sur') + ': ' + catLabel(g.cats[0]) + '</button></div>' +
      (bad.length ? '<h2 class="section-title">' + L('Ibyo ukwiye kwibuka', 'Worth remembering', 'À retenir') + '</h2><ol class="sm-review">' + bad.map(function (a) { return '<li class="card no">' + (a.label ? '<b>' + a.label + '</b>' : '') + (a.right ? '<p><b>' + L('Igikwiye', 'The right answer', 'La bonne réponse') + ':</b> ' + a.right + '</p>' : '') + '<p>' + a.html + '</p>' + (a.ref ? '<div class="row"><button type="button" class="btn sm ghost" ' + act('openLaw', a.ref[3] || 'po_85_01_2002', a.ref[1]) + '>⚖️ ' + L('Ingingo ya', 'Article', 'Article') + ' ' + a.ref[0] + '</button></div>' : '') + '</li>'; }).join('') + '</ol>' : '') +
      '<button type="button" class="btn sm ghost" ' + act('report', 'sim', key(g)) + '>⚠ ' + L('Menyesha ikosa', 'Report a mistake', 'Signaler une erreur') + '</button><h2 class="section-title">' + L('Ibikurikira', 'What next', 'Et ensuite') + '</h2><div class="links"><button type="button" class="link" ' + act('play', 'open', nx.id) + '><span class="t-ico">🧩</span><span class="link-t"><b>' + A(nx.title) + '</b><span>' + A(nx.goal) + '</span></span></button></div></div>';
  }

  function show() { clearTimeout(wait); if (!PL) return landing(); if (PL.done) return result(); round(); }
  var DO = { open: function (id) {
    var g = get(id), run = function () { open(id); if (current !== 'play') go('play'); else show(); view().scrollTop = 0; }; if (!g.pics || (navigator.onLine !== false && !Play.saved)) return run();
    look().then(function () { if (g.pics().length >= 12) return run(); toast(L('Nta interineti, kandi amashusho y’ibyapa ntarabikwa kuri iki gikoresho. Yabike muri Igenamiterere igihe ufite interineti.', 'You are offline and the sign pictures are not saved on this device yet. Save them in Settings when you are online.', 'Hors ligne : les images des panneaux ne sont pas encore enregistrées. Enregistrez-les dans les Paramètres une fois connecté.')); });
  }, close: function () { PL = null; show(); } };
  window.Play = {
    add: function (g) { GAMES.push(g); }, list: GAMES, get: get, mix: mix, options: options, show: show, act: function (n, id) { if (EX && !EX.done) return; DO[n](id); view().scrollTop = 0; },
    leave: function (k) { clearTimeout(wait); if (k !== 'play' && k !== 'legal') PL = null; }, session: function () { return PL; }
  };
})();
