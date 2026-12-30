/* What to do next and where to find it: the study plan with its reasons, the "why" after an answer, search across everything, and reports
   of problems. The rules (which step, in which order, what matches) are in engine.js and tested there; this file only puts them into words.
   Loaded before app.js and used by it, so it may use S, DB, loc, t, act, modal, go only inside functions. */
(function () {
  'use strict';
  var MAIL = 'eribangi@gmail.com';                                      // the contact address that Settings already shows
  var L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); };
  function sims() { return SimView.data() || []; }
  function simById(id) { return sims().find(function (s) { return s.id === id; }); }
  function book() { return sess().sims || {}; }

  /* ---------- the study plan ---------- */
  function steps() { return Engine.plan({ questions: DB.questions, qstats: S.qstats, history: S.history, marks: marksOf(), now: Date.now(), sims: sims(), book: book() }); }
  function words(x) {
    var c = x.cat ? catLabel(x.cat) : '', s = x.id ? simById(x.id) : null, z;
    switch (x.kind) {
      case 'first': return { ic: '🎯', h: L('Tangira umwitozo wa mbere', 'Start your first session', 'Commencez votre première séance'), d: L('Ibibazo 10, nta gihe ntarengwa.', '10 questions, with no time limit.', '10 questions, sans limite de temps.'), a: act('nextStep', 'all', 10) };
      case 'lesson': return { ic: '📚', h: L('Soma isomo: ', 'Read the lesson: ', 'Lisez la leçon : ') + c, d: L('Ni ryo shingiro ry’andi masomo.', 'The other topics build on it.', 'Les autres thèmes s’appuient dessus.'), a: act('lessonOf', x.cat) };
      case 'mistakes': return { ic: '↻', h: L('Kosora aho wibeshye', 'Fix your mistakes', 'Corrigez vos erreurs'), d: L('Ibibazo wibeshyeho utarakosora: ' + x.n, 'Questions you still get wrong: ' + x.n, 'Questions encore fausses : ' + x.n), a: act('nextStep', 'mistakes', 0) };
      case 'topic': return { ic: '🎯', h: L('Kora ku isomo: ', 'Work on: ', 'Travaillez : ') + c, d: L('Ibisubizo by’ukuri ni ' + x.right + ' kuri ' + x.asked + '.', 'You got ' + x.right + ' of ' + x.asked + ' answers right.', x.right + ' bonnes réponses sur ' + x.asked + '.'), a: act('drillWeak', [x.cat]) };
      case 'signs': return { ic: '🚸', h: L('Subiramo ibi byapa: ', 'Look again at these signs: ', 'Revoyez ces panneaux : ') + x.codes.join(', '), d: L('Wibeshye ku bibazo bibyerekeye.', 'You missed questions about them.', 'Vous avez manqué des questions à leur sujet.'), a: act('planSigns', x.codes) };
      case 'due': return { ic: '📅', h: L('Subiramo ibyo wize', 'Review what you learned', 'Révisez vos acquis'), d: L('Ibibazo bigeze igihe cyo gusubirwamo: ' + x.n, 'Questions due for review: ' + x.n, 'Questions à revoir : ' + x.n), a: act('nextStep', 'due', 0) };
      case 'sim': if (!s) return null; z = x.why === 'missed' ? L('Ibyemezo wibeshyeho: ' + x.n + '.', 'Decisions you got wrong: ' + x.n + '.', 'Décisions manquées : ' + x.n + '.') : x.why === 'topic' ? L('Wibeshya kenshi ku isomo “' + c + '”. Bikore mu muhanda.', 'You often miss “' + c + '”. Practise it on the road.', 'Vous vous trompez souvent sur « ' + c + ' ». Exercez-vous sur la route.') : L('Reba uko amategeko akora mu muhanda.', 'See how the rules work on the road.', 'Voyez les règles à l’œuvre sur la route.');
        return { ic: '🛞', h: loc(s.title), d: z, a: act('sim', 'open', x.id, 'guided') };
      case 'law': return { ic: '⚖️', h: L('Soma ingingo ya ' + x.article + ' y’Iteka 85/01', 'Read Article ' + x.article + ' of Decree 85/01', 'Lisez l’article ' + x.article + ' de l’arrêté 85/01'), d: L('Ibibazo ' + x.n + ' wibeshyeho biyishingiyeho.', x.n + ' of the questions you missed come from it.', x.n + ' de vos erreurs en viennent.'), a: act('openLaw', x.doc, x.page) };
      case 'exam': return { ic: '📝', h: L('Kora ikizamini cy’imyitozo', 'Take a practice exam', 'Passez un examen blanc'), d: x.days == null ? L('Umaze kubona ibibazo ' + x.seen + ', nta kizamini urakora.', 'You have seen ' + x.seen + ' questions and not taken an exam yet.', 'Vous avez vu ' + x.seen + ' questions sans passer d’examen.') : L('Iminsi ishize udakoze ikizamini: ' + x.days, 'Days since your last exam: ' + x.days, 'Jours depuis votre dernier examen : ' + x.days), a: act('go', 'exam') };
      case 'new': return { ic: '🎯', h: L('Komeza n’ibibazo bishya', 'Continue with new questions', 'Continuez avec de nouvelles questions'), d: L('Ibibazo utarabona: ' + x.n + ' kuri ' + x.total, 'Not seen yet: ' + x.n + ' of ' + x.total, 'Pas encore vues : ' + x.n + ' sur ' + x.total), a: act('nextStep', 'new', 0) };
    }
    return null;
  }
  /** The next steps after the one the page already offers at the top (skip = its kind). */
  function planHtml(skip) {
    if (isOwner()) return '';
    if (!SimView.data()) SimView.load(function () { var b = document.getElementById('planBox'); if (b) b.outerHTML = planHtml(skip); });
    var list = steps().filter(function (x) { return x.kind !== skip; }).slice(0, 4).map(words).filter(Boolean);
    if (!list.length) return '<section id="planBox" hidden></section>';
    return '<section id="planBox" class="plan"><h2 class="section-title">' + L('Gahunda yawe yo kwiga', 'Your study plan', 'Votre plan d’étude') + '</h2><p class="muted plan-n">' + L('Ishingiye ku byo wasubije kuri iyi porogaramu.', 'Made from your own answers in this app.', 'Établi d’après vos propres réponses.') + '</p><ol class="plan-l">' +
      list.map(function (w) { return '<li><button type="button" class="link" ' + w.a + '><span class="t-ico">' + w.ic + '</span><span class="link-t"><b>' + w.h + '</b><span>' + w.d + '</span></span></button></li>'; }).join('') + '</ol></section>';
  }
  /** One short line above a practice question: why it is being asked now. */
  function reason(q) {
    var st = S.qstats[q.id];
    if (!st || !st.seen) return L('Ni gishya', 'New question', 'Nouvelle question');
    if (Engine.isMistake(st)) return L('Wakibeshyeho: inshuro ' + st.wrong, 'You missed it: ' + st.wrong + ' ×', 'Manquée ' + st.wrong + ' fois');
    if (Engine.dueAt(st) <= Date.now()) return L('Igihe cyo kugisubiramo', 'Time to review it', 'À revoir maintenant');
    return '';
  }

  /* ---------- after an answer: only what the sources say, never an invented explanation ---------- */
  function signOf(o) { return o ? (o.image && DB.signs.find(function (s) { return s.assetId === o.image; })) || signForText(o.rw) : null; }
  function signLine(s, lead) { return '<button type="button" class="why-s" ' + act('signDetail', s.code) + '>' + signImg(s) + '<span><small>' + lead + '</small><b>' + esc(s.code) + '</b> ' + (loc(s.meaning) || '') + '</span></button>'; }
  function simFor(q) {
    var asset = null, s = q.sign && byCode(q.sign); if (s) asset = s.assetId; var art = q.ref ? parseInt(q.ref.article, 10) : 0;
    var fits = function (r) { return (asset && ((r.signs || []).some(function (x) { return x[2] === asset; }) || ((r.drive || {}).objects || []).some(function (o) { return o.code === asset; }))) || (art && ['ref', 'ref2'].some(function (k) { return r[k] && r[k].doc === q.ref.doc && +r[k].art === art; })); };
    return sims().find(function (x) { return x.rounds.some(fits); }) || null;
  }
  function why(q, pick) {
    var right = correctOpt(q), mine = q.options.find(function (o) { return o.id === pick; }), wrong = mine && !mine.correct, out = '';
    var a = signOf(mine), b = signOf(right) || (q.sign && byCode(q.sign)) || null;
    if (wrong && a && a !== b) out += signLine(a, L('Icyo wahisemo gisobanura', 'The sign you chose means', 'Le panneau choisi signifie'));
    if (b) out += signLine(b, signOf(right) ? L('Igisubizo cy’ukuri gisobanura', 'The right answer means', 'La bonne réponse signifie') : L('Icyapa kivugwa', 'The sign in question', 'Le panneau concerné'));
    var s = simFor(q), more = '';
    if (s) more += '<button type="button" class="btn sm ghost" ' + act('sim', 'open', s.id, 'guided') + '>🛞 ' + L('Bikore mu muhanda', 'Practise it on the road', 'Exercez-vous sur la route') + ': ' + loc(s.title) + '</button>';
    if (wrong && (DB.lessons || []).some(function (l) { return l.category === q.category; })) more += '<button type="button" class="btn sm ghost" ' + act('lessonOf', q.category) + '>📚 ' + L('Isomo', 'Lesson', 'Leçon') + ': ' + catLabel(q.category) + '</button>';
    if (wrong && !q.ref && !b) out += '<p class="muted why-n">' + L('Nta ngingo y’itegeko irahuzwa n’iki kibazo.', 'No article of law has been matched to this question yet.', 'Aucun article de loi n’est encore associé à cette question.') + '</p>';
    return out + (more ? '<div class="why-m">' + more + '</div>' : '');
  }
  function planSigns(codes) {
    modal('<h2>🚸 ' + L('Ibyapa wibeshyeho', 'Signs you missed', 'Panneaux manqués') + '</h2><div class="sg-like">' + codes.map(byCode).filter(Boolean).map(function (s) { return '<button type="button" ' + act('signDetail', s.code) + '>' + signImg(s) + '<span><b>' + s.code + '</b>' + (loc(s.meaning) || '') + '</span></button>'; }).join('') + '</div><button type="button" class="btn wide" ' + act('planSignsGo', codes) + '>🎯 ' + t('start_practice') + '</button>');
  }
  function planSignsGo(codes) {
    var list = DB.questions.filter(function (q) { return codes.indexOf(q.sign) >= 0; });
    closeModal(); PR = { queue: Engine.pick('focus', list, S.qstats, {}, Date.now()), i: 0, done: {}, drill: null }; KEEP_PR = true; go('practice');
  }
  function lessonOf(cat) { closeModal(); go('lessons'); var i = (window.__lessonList || []).findIndex(function (l) { return l.id === cat; }); if (i < 0) i = (window.__lessonList || []).findIndex(function (l) { return l.category === cat; }); if (i >= 0) openLesson(i); }
  function openQuestion(id) { var q = DB.questions.find(function (x) { return x.id === id; }); if (!q) return; PR = { queue: [q], i: 0, done: {}, drill: null }; KEEP_PR = true; go('practice'); }

  /* ---------- search across everything, in the three languages at once ---------- */
  var Q = '', ALL = null, IDX = null, IDX_OF = null, timer = 0;
  var KINDS = [['sign', '🚸', ['Ibyapa', 'Signs', 'Panneaux']], ['lesson', '📚', ['Amasomo', 'Lessons', 'Leçons']], ['sim', '🛞', ['Imyitozo yo mu muhanda', 'Road simulations', 'Simulations']], ['drive', '🚙', ['Iga gutwara', 'Driving academy', 'École de conduite']], ['diagram', '🛣', ['Ibishushanyo', 'Diagrams', 'Schémas']], ['mark', '🚦', ['Imirongo n’ibimenyetso', 'Markings and signals', 'Marquages et signaux']], ['term', '📖', ['Amagambo', 'Glossary', 'Glossaire']], ['question', '🎯', ['Ibibazo', 'Questions', 'Questions']], ['law', '⚖️', ['Inyandiko z’amategeko', 'Legal documents', 'Documents juridiques']]];
  function three(x) { return x ? [x.rw, x.en, x.fr].filter(Boolean).join(' ') : ''; }
  function index() {
    if (IDX && IDX_OF === DB.questions && IDX.sims === sims().length + Academy.list().length) return IDX;
    var out = [], add = function (kind, id, head, body, title, sub, go, code, pic) { out.push({ kind: kind, id: id, head: Engine.fold(head), body: Engine.fold(body), title: title, sub: sub, go: go, code: code, pic: pic }); };
    DB.signs.forEach(function (s) { add('sign', s.code, s.code + ' ' + (s.intlName || '') + ' ' + three(s.meaning), three(s.familyLabel), function () { return s.code; }, function () { return loc(s.meaning) || s.intlName || ''; }, ['signDetail', s.code], Engine.fold(s.code).replace(/ /g, ''), s); });
    (DB.lessons || []).forEach(function (l) { add('lesson', l.id || l.category, [l.titleRw, l.titleEn, l.titleFr].join(' '), [l.introRw, l.introEn, l.introFr].concat(l.pointsRw || [], l.pointsEn || [], l.pointsFr || []).join(' '), function () { return lz(l, 'title'); }, function () { return lz(l, 'intro'); }, ['lessonOf', l.id || l.category]); });
    sims().forEach(function (s) { add('sim', s.id, three(s.title), three(s.goal) + ' ' + s.rounds.map(function (r) { return three(r.see); }).join(' '), function () { return loc(s.title); }, function () { return loc(s.goal); }, ['sim', 'open', s.id, 'guided']); });
    Academy.list().forEach(function (d) { add('drive', d.id, three(d.title), 'Busanza', function () { return loc(d.title); }, function () { return t('academy'); }, ['academy', 'given', d.id]); });
    Diagrams.list.forEach(function (d) { add('diagram', d.id, three(d.title), d.quote, function () { return loc(d.title); }, function () { return L('Ingingo ya ', 'Article ', 'Article ') + d.art; }, ['openDiagram', d.id]); });
    MARKINGS.forEach(function (m) { add('mark', m.kind, three(m.name), three(m.meaning), function () { return mkName(m); }, function () { return mkMeaning(m); }, ['openMark', m.group]); });
    DB.glossary.forEach(function (g) { add('term', g.id, three(g.term), three(g.definition), function () { return loc(g.term); }, function () { return loc(g.definition); }, ['openTerm', g.id]); });
    DB.questions.forEach(function (q) { add('question', q.id, three(q.stem), q.id + ' ' + q.options.map(three).join(' ') + ' ' + (q.ref ? q.ref.quote : ''), function () { return loc(q.stem); }, function () { return catLabel(q.category); }, ['openQuestion', q.id]); });
    (DB.gazette || []).forEach(function (g) { add('law', g.file, [g.ref, g.titleRw, g.titleEn, g.titleFr].join(' '), [g.descRw, g.descEn].join(' '), function () { return gTitle(g); }, function () { return g.ref; }, ['openLaw', g.file, 1]); });
    IDX = out; IDX.sims = sims().length + Academy.list().length; IDX_OF = DB.questions; return out;
  }
  function results() {
    var box = document.getElementById('srRes'); if (!box) return;
    if (Engine.fold(Q).length < 2) { box.innerHTML = '<p class="muted">' + L('Andika nibura inyuguti ebyiri. Urugero: ', 'Type at least two letters. For example: ', 'Tapez au moins deux lettres. Par exemple : ') + ['B.5', L('kunyuranaho', 'overtaking', 'dépassement'), L('amatara', 'lights', 'feux')].map(function (x) { return '<button type="button" class="chip" ' + act('searchFor', x) + '>' + x + '</button>'; }).join(' ') + '</p>'; return; }
    var hits = Engine.find(index(), Q), by = {}; hits.forEach(function (h) { (by[h.kind] = by[h.kind] || []).push(h); });
    box.innerHTML = '<p class="muted" role="status">' + L('Ibyabonetse: ', 'Found: ', 'Résultats : ') + hits.length + '</p>' + (hits.length ? KINDS.filter(function (k) { return by[k[0]]; }).map(function (k) {
      var list = by[k[0]], full = ALL === k[0], show = full ? list.slice(0, 80) : list.slice(0, 4);
      return '<section class="sr-g"><h2 class="section-title">' + loc({ rw: k[2][0], en: k[2][1], fr: k[2][2] }) + ' (' + list.length + ')</h2><div class="links">' + show.map(function (h) { return '<button type="button" class="link" ' + act.apply(null, h.go) + '>' + (h.pic ? '<span class="sr-pic">' + signImg(h.pic) + '</span>' : '<span class="t-ico">' + k[1] + '</span>') + '<span class="link-t"><b>' + h.title() + '</b><span>' + h.sub() + '</span></span></button>'; }).join('') + '</div>' + (list.length > show.length && !full ? '<button type="button" class="btn sm ghost" ' + act('searchAll', k[0]) + '>' + L('Erekana byose', 'Show all', 'Tout afficher') + ' (' + list.length + ')</button>' : '') + '</section>';
    }).join('') : '<div class="empty">' + L('Nta cyabonetse. Gerageza irindi jambo.', 'Nothing found. Try another word.', 'Aucun résultat. Essayez un autre mot.') + '<br><button type="button" class="btn sm ghost" ' + act('report', 'missing', Q.slice(0, 60)) + '>⚠ ' + L('Menyesha ko bibura', 'Tell us it is missing', 'Signaler ce manque') + '</button></div>');
  }
  function search() {
    if (!SimView.data()) SimView.load(function () { if (current === 'search') results(); });
    if (!Academy.ready()) Academy.load(function () { if (current === 'search') results(); });
    view().innerHTML = '<div class="find"><input class="search" id="srQ" type="search" autocomplete="off" enterkeyhint="search" aria-label="' + t('search') + '" placeholder="' + L('Icyapa, itegeko, ijambo, ikibazo…', 'A sign, a rule, a word, a question…', 'Un panneau, une règle, un mot…') + '" value="' + esc(Q) + '"/><div id="srRes"></div></div>';
    var i = document.getElementById('srQ'); i.oninput = function () { Q = i.value; ALL = null; clearTimeout(timer); timer = setTimeout(results, 160); };
    if (!Q && !matchMedia('(pointer: coarse)').matches) i.focus(); results();
  }

  /* ---------- reporting a problem: what and where is filled in, nothing in the lessons changes by itself ---------- */
  var REASONS = [['wrong', 'Igisubizo cyangwa ibisobanuro si byo', 'Wrong answer or meaning', 'Réponse ou sens incorrect'], ['unclear', 'Ntibisobanutse', 'Unclear explanation', 'Explication peu claire'], ['translation', 'Ikosa mu rurimi', 'Language or translation', 'Langue ou traduction'], ['image', 'Ishusho ibura cyangwa si yo', 'Picture missing or wrong', 'Image manquante ou fausse'], ['missing', 'Hari ikibura', 'Something is missing', 'Il manque quelque chose'], ['technical', 'Porogaramu ntikora neza', 'The app does not work well', 'L’application fonctionne mal'], ['hard', 'Biragoye gukoresha', 'Hard to use', 'Difficile à utiliser'], ['other', 'Ikindi', 'Other', 'Autre']];
  var KIND = { question: ['Ikibazo', 'Question', 'Question'], sign: ['Icyapa', 'Sign', 'Panneau'], lesson: ['Isomo', 'Lesson', 'Leçon'], sim: ['Umwitozo wo mu muhanda', 'Simulation', 'Simulation'], missing: ['Ibyashakishijwe', 'Search', 'Recherche'], app: ['Porogaramu', 'App', 'Application'] };
  function word(list, k) { var x = list.find(function (r) { return r[0] === k; }); return x ? loc({ rw: x[1], en: x[2], fr: x[3] }) : k; }
  function reasonName(k) { return k === 'typo' ? word(REASONS, 'translation') : word(REASONS, k); }
  function kindName(k) { var x = KIND[k] || KIND.question; return loc({ rw: x[0], en: x[1], fr: x[2] }); }
  function report(kind, id) {
    var q = kind === 'question' && DB.questions.find(function (x) { return x.id === id; }), s = kind === 'sign' && byCode(id), what = q ? loc(q.stem) : s ? s.code + ': ' + (loc(s.meaning) || '') : kind === 'lesson' ? catLabel(id) : kind === 'sim' ? loc((simById(id) || { title: {} }).title) || id : id || '';
    var pre = kind === 'missing' ? 'missing' : kind === 'app' ? 'technical' : 'wrong', from = current;
    modal('<h2>⚠ ' + L('Menyesha ikibazo', 'Report a problem', 'Signaler un problème') + '</h2><p class="muted rp-w"><b>' + kindName(kind) + (id && kind !== 'missing' ? ' · ' + esc(id) : '') + '</b><br>' + esc(what).slice(0, 160) + '</p>' +
      '<fieldset class="rp-r"><legend>' + L('Ikibazo ni ikihe?', 'What is wrong?', 'Quel est le problème ?') + '</legend>' + REASONS.map(function (r) { return '<label><input type="radio" name="rpR" value="' + r[0] + '" ' + (r[0] === pre ? 'checked' : '') + '/> <span>' + word(REASONS, r[0]) + '</span></label>'; }).join('') + '</fieldset>' +
      '<div class="field"><label>' + t('report_note') + '</label><input id="rpNote" maxlength="400" placeholder="' + t('report_note') + '"/></div>' + (online() ? '<p class="muted">' + L('Raporo ijya ku bakozi ba EduSmart Consult, ifatanye na konti yawe. Bashobora kugusubiza muri “Konti yanjye”.', 'The report goes to EduSmart Consult staff with your account. They can answer you in “My account”.', 'Le signalement va au personnel d’EduSmart Consult avec votre compte. Il peut vous répondre dans « Mon compte ».') + '</p>' : '') + '<button type="button" class="btn wide" id="rpGo">' + (online() ? t('report_send') : t('save')) + '</button>');
    document.getElementById('rpGo').onclick = function () {
      var r = { qid: String(id || '').slice(0, 40), kind: kind, stem: what.slice(0, 160), reason: document.querySelector('[name=rpR]:checked').value, note: document.getElementById('rpNote').value.trim(), by: S.name || '', phone: S.currentPhone || '', date: Date.now(), lang: S.lang, at: (window.AMG_BUILD || '') + ' ' + from + ' ' + innerWidth + 'x' + innerHeight };
      S.reports.unshift(r); S.reports.length = Math.min(S.reports.length, 300); persist();
      if (!online()) return byMail(r);
      var go = document.getElementById('rpGo'); go.disabled = true; go.textContent = L('Tegereza...', 'Please wait...', 'Patientez...');
      send(r).then(function (ok) {
        if (!document.getElementById('rpGo')) return;                                          // closed while waiting
        if (!ok) return byMail(r);
        modal('<h2>✓ ' + L('Byoherejwe. Murakoze!', 'Sent. Thank you!', 'Envoyé. Merci !') + '</h2><p>' + L('Abakozi ba EduSmart Consult babibonye. Igisubizo kizaza muri “Konti yanjye”.', 'EduSmart Consult staff have received it. An answer will come in “My account”.', 'Le personnel d’EduSmart Consult l’a reçu. Une réponse arrivera dans « Mon compte ».') + '</p><button type="button" class="btn ghost" ' + act('closeModal') + '>' + L('Funga', 'Close', 'Fermer') + '</button>');
      });
    };
  }
  /** signed in to the online account of the person using the app now */
  function online() { return !!window.Cloud && Cloud.signedIn() && Cloud.ownsPhone(S.currentPhone) && S.role !== 'owner' && navigator.onLine !== false; }
  /** to the Feedback list of the administration page; true only when the server says it has it */
  function send(r) {
    var about = { question: 'question', sim: 'simulation', app: 'other' }[r.kind] || 'content';
    var text = ['⚠ ' + (KIND[r.kind] || KIND.question)[1], r.qid, '|', (REASONS.find(function (x) { return x[0] === r.reason; }) || [0, 0, r.reason])[2], r.note ? '| ' + r.note : '', '| ' + r.stem, '| ' + r.at + ' ' + r.lang].filter(Boolean).join(' ');
    return Cloud.call('POST', '/amg/rate', { topic: about, text: text, version: window.AMG_BUILD || '' }).then(function (j) { return j.ok === true; }, function () { return false; });
  }
  function byMail(r) {
      modal('<h2>✓ ' + L('Byabitswe. Murakoze!', 'Saved. Thank you!', 'Enregistré. Merci !') + '</h2><p>' + L('Byabitswe kuri iki gikoresho kugira ngo ubishinzwe abirebe. Niba ushaka ko bigera ku bakora iyi porogaramu, byohereze kuri imeyili.', 'It is saved on this device for the person in charge. To reach the people who make this app, send it by email.', 'C’est enregistré sur cet appareil pour le responsable. Pour joindre l’équipe de l’application, envoyez-le par e-mail.') + '</p><p class="muted">' + L('Imeyili ntirimo izina ryawe cyangwa telefoni yawe, keretse ubyongeyemo.', 'The email text does not include your name or phone number.', 'Le texte ne contient ni votre nom ni votre numéro.') + '</p><div class="row rp-b"><a class="btn" href="' + mail(r) + '">✉ ' + L('Ohereza kuri imeyili', 'Send by email', 'Envoyer par e-mail') + '</a><button type="button" class="btn ghost" ' + act('closeModal') + '>' + L('Funga', 'Close', 'Fermer') + '</button></div>');
  }
  function mail(r) {
    var body = [kindName(r.kind) + (r.qid ? ': ' + r.qid : ''), reasonName(r.reason), r.stem, r.note, '', 'v ' + r.at + ' ' + r.lang].filter(function (x, n) { return x || n === 4; }).join('\n');
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Amategeko y’Umuhanda: ' + r.reason + ' ' + r.kind + ' ' + r.qid) + '&amp;body=' + encodeURIComponent(body);
  }
  /** The list for the owner: the same thing reported several times is one row; a finished one moves to its own list and can be deleted there. */
  function reportsHtml() {
    var all = S.reports || [], by = {}, order = [];
    all.forEach(function (r, i) { if (r.done) return; var k = (r.kind || 'question') + '|' + r.qid + '|' + r.reason; if (!by[k]) { by[k] = { r: r, n: 0, ids: [], notes: [] }; order.push(k); } by[k].n++; by[k].ids.push(i); if (r.note) by[k].notes.push(r.note); });
    order.sort(function (a, b) { return by[b].n - by[a].n || by[b].r.date - by[a].r.date; }); var done = all.filter(function (r) { return r.done; }).length;
    return '<div class="section-title" id="reports">' + t('reports_title') + ' (' + order.length + ')</div>' + (order.length ? order.map(function (k) {
      var x = by[k], r = x.r; return '<article class="card rp-c"><div class="rp-h"><b>' + kindName(r.kind) + ' ' + esc(r.qid) + '</b><span class="pill">' + esc(reasonName(r.reason)) + '</span>' + (x.n > 1 ? '<span class="pill">×' + x.n + '</span>' : '') + '</div><p>' + esc(r.stem) + '</p>' + x.notes.slice(0, 3).map(function (n) { return '<p class="muted">“' + esc(n) + '”</p>'; }).join('') + '<small class="muted">' + esc(r.by || '-') + ' · ' + new Date(r.date).toLocaleDateString() + (r.lang ? ' · ' + esc(r.lang) : '') + '</small><div class="row">' + (r.kind === 'question' || !r.kind ? '<button type="button" class="btn sm ghost" ' + act('openQuestion', r.qid) + '>' + L('Reba ikibazo', 'Open the question', 'Voir la question') + '</button>' : r.kind === 'sign' ? '<button type="button" class="btn sm ghost" ' + act('signDetail', r.qid) + '>' + L('Reba icyapa', 'Open the sign', 'Voir le panneau') + '</button>' : '') + '<a class="btn sm ghost" href="' + mail(r) + '">✉ ' + L('Ohereza', 'Send', 'Envoyer') + '</a><button type="button" class="btn sm" ' + act('reportDone', x.ids) + '>✓ ' + t('resolve') + '</button></div></article>';
    }).join('') : '<p class="muted">' + t('no_reports') + '</p>') + (done ? '<p class="muted">' + L('Ibyasuzumwe: ', 'Resolved: ', 'Traités : ') + done + ' <button type="button" class="btn sm ghost" ' + act('reportClear') + '>' + L('Siba ibyasuzumwe', 'Delete resolved ones', 'Supprimer les traités') + '</button></p>' : '');
  }

  /* ---------- milestones: what has been learned, never speed, streaks or time spent ---------- */
  var STONE = {
    start: ['🎯', 'Gusubiza ibibazo 10 bya mbere', 'Answer your first 10 questions', 'Répondre à vos 10 premières questions'],
    topics: ['📚', 'Kugerageza amasomo yose', 'Practise every topic', 'S’exercer sur tous les thèmes'],
    fixed: ['↻', 'Gukosora ibibazo 10 wari wibeshyeho', 'Put right 10 questions you had missed', 'Corriger 10 questions manquées'],
    half: ['📈', 'Kumenya neza kimwe cya kabiri cy’ibibazo', 'Know half of the questions well', 'Bien connaître la moitié des questions'],
    known: ['🏅', 'Kumenya neza ibibazo byose', 'Know all the questions well', 'Bien connaître toutes les questions'],
    signs: ['🚸', 'Kumenya ibyapa byose ku makarita', 'Know every sign on the cards', 'Connaître tous les panneaux (cartes)'],
    pass: ['📝', 'Gutsinda ikizamini cy’imyitozo cya mbere', 'Pass a first practice exam', 'Réussir un premier examen blanc'],
    sims: ['🛞', 'Gukora imyitozo yose yo mu muhanda', 'Try every road simulation', 'Essayer toutes les simulations'],
    safe: ['🛡', 'Gufata ibyemezo bikwiye byose muri buri mwitozo', 'Make every right decision in each simulation', 'Prendre toutes les bonnes décisions dans chaque simulation']
  };
  function milestones() {
    if (!SimView.data()) SimView.load(function () { var b = document.getElementById('stones'); if (b) b.outerHTML = milestones(); });
    var list = Engine.milestones({ questions: DB.questions, qstats: S.qstats, history: S.history, cards: sess().cards, signs: DB.signs.length, sims: sims(), book: book() });
    var got = list.filter(function (m) { return m.n >= m.of; }), next = list.filter(function (m) { return m.n < m.of; }).sort(function (a, b) { return b.n / b.of - a.n / a.of; });
    var name = function (m) { var x = STONE[m.id]; return L(x[1], x[2], x[3]); };
    return '<section id="stones" class="stones"><h2 class="section-title">' + L('Intambwe zo kwiga', 'Learning milestones', 'Étapes d’apprentissage') + ' (' + got.length + '/' + list.length + ')</h2><p class="muted">' + L('Zerekana ibyo umaze kumenya. Kwihuta nta cyo byongera.', 'They show what you have learned. Going fast does not count.', 'Elles montrent ce que vous avez appris. La vitesse ne compte pas.') + '</p><ul class="card">' +
      got.map(function (m) { return '<li class="ok"><span aria-hidden="true">' + STONE[m.id][0] + '</span><b>' + name(m) + '</b><em>✓ ' + L('Wabigezeho', 'Reached', 'Atteinte') + '</em></li>'; }).join('') +
      next.map(function (m) { return '<li><span aria-hidden="true">' + STONE[m.id][0] + '</span><b>' + name(m) + '</b><em>' + m.n + '/' + m.of + '</em><i class="bar"><i style="width:' + Math.floor(m.n / m.of * 100) + '%"></i></i></li>'; }).join('') + '</ul></section>';
  }

  /* ---------- what has been checked, and what still waits for a qualified person ---------- */
  function status() {
    if (!SimView.data()) SimView.load(function () { if (current === 'status') status(); });
    var q = DB.questions, held = q.filter(function (x) { return x.review && x.review.status === 'hold'; }), open = q.filter(function (x) { return held.indexOf(x) < 0; }), based = open.filter(function (x) { return x.ref || x.sign; });
    var les = DB.lessons || [], docs = DB.gazette || [], rounds = [].concat.apply([], sims().map(function (s) { return s.rounds; })), legal = rounds.filter(function (r) { return r.status === 'legal'; });
    var of = function (k) { return docs.filter(function (g) { return g.status === k; }).length; };
    var box = function (ic, h, n, rows) { return '<article class="card st-box"><h2><span aria-hidden="true">' + ic + '</span> ' + h.charAt(0).toUpperCase() + h.slice(1) + ' <span class="muted">(' + n + ')</span></h2><dl>' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl></article>'; };
    var nobody = L('Nta we urabikora', 'Nobody yet', 'Personne pour l’instant');
    view().innerHTML = '<div class="st-page"><p class="lead">' + L('Hano turakubwira ibyo twagereranyije n’inyandiko z’amategeko, n’ibigitegereje umuntu ubifitiye ububasha.', 'This page says what we have compared with the legal texts, and what still waits for a qualified person.', 'Cette page indique ce que nous avons comparé aux textes de loi et ce qui attend encore une personne qualifiée.') + '</p>' +
      '<div class="card note-card"><b>' + L('Abagomba gusuzuma', 'Who must check it', 'Qui doit relire') + '</b><dl class="st-who">' +
      [[L('Umunyamategeko w’umuhanda', 'Road law expert', 'Juriste en droit routier')], [L('Umwarimu wo gutwara', 'Driving instructor', 'Moniteur de conduite')], [L('Umusomyi w’Ikinyarwanda', 'Kinyarwanda reader', 'Relecteur de kinyarwanda')]].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + nobody + '</dd></div>'; }).join('') +
      '</dl><p>' + L('Iyi porogaramu ntiyemejwe na Polisi cyangwa urundi rwego rwa Leta.', 'This app is not approved by the Police or any other public body.', 'Cette application n’est approuvée ni par la Police ni par un autre organisme public.') + '</p></div><div class="st-grid">' +
      box('🎯', t('questions'), q.length, [[L('Bifite ingingo y’Iteka 85/01 cyangwa icyapa bishingiyeho', 'Linked to an article of Decree 85/01 or to a sign', 'Liées à un article de l’arrêté 85/01 ou à un panneau'), based.length], [L('Tutarabonera ingingo', 'No article found yet', 'Sans article trouvé'), open.length - based.length], [L('Bihagaritswe, ntibikoreshwa mu kizamini', 'On hold, never used in an exam', 'Suspendues, jamais utilisées en examen'), held.length]]) +
      box('🚸', t('signs'), DB.signs.length, [[L('Ibisobanuro byagereranyijwe n’Iteka 85/01', 'Meanings compared with Decree 85/01', 'Significations comparées à l’arrêté 85/01'), DB.signs.length], [L('Amashusho yasuzumwe n’umuntu ubifitiye ububasha', 'Pictures checked by a qualified person', 'Images vérifiées par une personne qualifiée'), nobody]]) +
      box('📚', t('lessons'), les.length, [[L('Byerekana amagambo y’itegeko', 'Show the words of the law', 'Citent le texte de loi'), les.filter(function (l) { return l.law; }).length], [L('Ni inama z’umutekano gusa', 'Safety advice only', 'Conseils de sécurité seulement'), les.filter(function (l) { return l.advice; }).length]]) +
      (rounds.length ? box('🛞', t('sim'), rounds.length, [[L('Bishingiye ku itegeko', 'Based on the law', 'Fondées sur la loi'), legal.length], [L('Ni inama z’umutekano cyangwa imibare', 'Safety advice or calculation', 'Conseils de sécurité ou calcul'), rounds.length - legal.length]]) : '') +
      box('🛣', t('diagrams'), Diagrams.list.length, [[L('Byerekana ingingo bishingiyeho', 'Name the article they rest on', 'Indiquent leur article'), Diagrams.list.length]]) +
      box('⚖️', t('legal'), docs.length, ['in_force', 'review', 'unofficial'].map(function (k) { return [loc(LIB_STATUS[k].t), of(k)]; })) +
      '</div><p class="muted">' + L('Kugereranya byakozwe n’abakora porogaramu. Ntibisimbura isuzuma ry’umunyamategeko.', 'The comparisons were made by the makers of the app. They do not replace a lawyer’s review.', 'Les comparaisons ont été faites par les auteurs de l’application. Elles ne remplacent pas l’avis d’un juriste.') + '</p>' +
      '<div class="row"><button type="button" class="btn" ' + act('report', 'app', '') + '>⚠ ' + L('Menyesha ikosa', 'Report a mistake', 'Signaler une erreur') + '</button><button type="button" class="btn ghost" ' + act('go', 'legal') + '>⚖️ ' + t('legal') + '</button></div></div>';
  }

  window.Guide = { milestones: milestones, status: status, plan: planHtml, steps: steps, words: words, reason: reason, why: why, search: search, report: report, reports: reportsHtml, reasonName: reasonName,
    actions: {
      lessonOf: lessonOf, planSigns: planSigns, planSignsGo: planSignsGo, openQuestion: openQuestion, report: function (kind, id) { closeModal(); report(kind, id); },
      searchFor: function (x) { Q = x; ALL = null; search(); }, searchAll: function (k) { ALL = k; results(); },
      openMark: function (g) { go('markings'); var c = document.querySelector('#mkTabs [data-k="' + g + '"]'); if (c) c.click(); },
      openTerm: function (id) { var g = DB.glossary.find(function (x) { return x.id === id; }); if (!g) return; modal('<h2>' + loc(g.term) + '</h2><p>' + loc(g.definition) + '</p><div class="row"><button type="button" class="btn ghost" ' + act('speak', loc(g.term) + '. ' + loc(g.definition)) + '>🔊 ' + t('listen') + '</button><button type="button" class="btn ghost" ' + act('go', 'glossary') + '>📖 ' + t('glossary') + '</button></div>'); },
      reportDone: function (ids) { ids.forEach(function (i) { if (S.reports[i]) S.reports[i].done = Date.now(); }); persist(); go('dashboard'); },
      reportClear: function () { S.reports = S.reports.filter(function (r) { return !r.done; }); persist(); go('dashboard'); }
    } };
})();
