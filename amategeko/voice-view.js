/* voice-view.js: what the learner sees of the voice: the small player at the bottom, and the page "Voice" with every voice, samples and settings.
   The speaking itself is voice.js. Loaded before app.js: S, loc, t, act, go, view and DB exist once the app has started. */
(function () {
  'use strict';
  var V = window.Voice, C = V.core, L = function (rw, en, fr) { return loc({ rw: rw, en: en, fr: fr }); }, $ = function (s) { return document.querySelector(s); };
  var NAME = { rw: 'Kinyarwanda', en: 'English', fr: 'Français' }, U = { lang: '', sex: '', sample: 0, all: false, row: '', at: 0 }, LINES = null;

  /* ---------- the player ---------- */
  var bar = null, off = 0;
  function make() {
    if (bar) return; bar = document.createElement('div'); bar.id = 'voiceBar'; bar.className = 'vb'; bar.hidden = true; bar.setAttribute('role', 'region');
    bar.innerHTML = '<span class="vb-w" aria-hidden="true"><i></i><i></i><i></i></span><p class="vb-t"></p><button type="button" data-vb="play"></button><button type="button" data-vb="again"></button><button type="button" data-vb="set"></button><button type="button" data-vb="stop"></button>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-vb]'); if (!b) return; var k = b.dataset.vb, n = V.now(); if (k === 'play') { if (n && !n.paused) V.pause(); else V.resume(); } if (k === 'again') V.repeat(); if (k === 'stop') { V.stop(); hide(); } if (k === 'set') { V.stop(); hide(); if (typeof closeModal === 'function') closeModal(); go('voice'); } });
  }
  function put(k, sym, words) { var b = bar.querySelector('[data-vb=' + k + ']'); if (b.dataset.s !== sym + words) { b.dataset.s = sym + words; b.textContent = sym; b.setAttribute('aria-label', words); b.title = words; } }
  function hide() { clearTimeout(off); if (bar) bar.hidden = true; document.body.classList.remove('has-voice'); }
  function draw(what) {
    if (what === 'set' || what === 'voices') return; make(); var n = V.now(); clearTimeout(off);
    if (!n) { off = setTimeout(hide, 250); return; } if (n.role === 'examiner' || n.o.quiet) return hide();
    bar.hidden = false; document.body.classList.add('has-voice'); bar.setAttribute('aria-label', L('Ijwi risoma', 'Reading aloud', 'Lecture à voix haute')); bar.className = 'vb' + (n.paused ? ' is-off' : n.wait ? ' is-wait' : '');
    bar.querySelector('.vb-t').textContent = n.lost ? L('Interineti yacitse. Kanda ukomeze.', 'The connection was lost. Press play to go on.', 'Connexion perdue. Appuyez pour continuer.') : n.wait ? L('Tegereza gato...', 'Loading...', 'Chargement...') : n.text;
    put('play', n.paused ? '▶' : '⏸', n.paused ? L('Komeza', 'Resume', 'Reprendre') : L('Hagarika gato', 'Pause', 'Pause')); put('again', '↻', L('Subiramo iyi nteruro', 'Repeat this sentence', 'Répéter cette phrase')); put('set', '⚙', L('Igenamiterere ry’ijwi', 'Voice settings', 'Réglages de la voix')); put('stop', '✕', L('Hagarika', 'Stop', 'Arrêter'));
    ['play', 'again'].forEach(function (k) { bar.querySelector('[data-vb=' + k + ']').hidden = false; });
  }
  /* no voice for this language: say so once, plainly, with the way to the settings */
  function none(lang) {
    make(); clearTimeout(off); bar.hidden = false; bar.className = 'vb is-none'; document.body.classList.add('has-voice'); var some = V.list(lang).length;
    bar.querySelector('.vb-t').textContent = some ? L('Hitamo ijwi mu igenamiterere, cyangwa usome umwandiko.', 'Choose a voice in the settings, or read the text.', 'Choisissez une voix dans les réglages, ou lisez le texte.')
      : lang === 'rw' ? L('Nta jwi ry’Ikinyarwanda riraboneka. Soma umwandiko.', 'There is no Kinyarwanda voice yet. Please read the text.', 'Il n’y a pas encore de voix en kinyarwanda. Lisez le texte.') : L('Iki gikoresho nta jwi ry’uru rurimi gifite. Soma umwandiko.', 'This device has no voice in this language. Please read the text.', 'Cet appareil n’a pas de voix dans cette langue. Lisez le texte.');
    ['play', 'again'].forEach(function (k) { bar.querySelector('[data-vb=' + k + ']').hidden = true; }); put('set', '⚙', L('Igenamiterere ry’ijwi', 'Voice settings', 'Réglages de la voix')); put('stop', '✕', L('Funga', 'Close', 'Fermer')); off = setTimeout(hide, 9000);
  }
  V.on(draw);
  /** Reads a text of the app aloud, with the player. role: 'lesson' for longer reading. quiet: no player and no message (the exam). */
  function read(text, role, quiet) { var lang = S.lang; return V.say({ text: text, lang: lang, role: role || '', quiet: quiet }).then(function (how) { if (how === 'text' && !quiet) none(lang); return how; }); }

  /* ---------- the page ---------- */
  var STYLES = { natural: ['Bisanzwe', 'Conversational', 'Naturel'], teacher: ['Umwarimu', 'Instructor', 'Moniteur'], calm: ['Ituje', 'Calm and friendly', 'Calme et amical'], examiner: ['Ukoresha ikizamini', 'Examiner', 'Examinateur'], lively: ['Ishishikaza', 'Lively', 'Dynamique'], formal: ['Isoma inyandiko', 'Formal reading', 'Lecture soutenue'] };
  /* the samples are texts of the app itself, already in three languages */
  function samples() {
    var v = LINES && LINES.voice || {}, x = [], say = function (k) { return v[k] && { rw: v[k].t[0], en: v[k].t[1], fr: v[k].t[2] }; }, sign = DB.signs.find(function (s) { return s.meaning && s.meaning.rw.length > 45; }) || DB.signs[0], l = (DB.lessons || [])[0];
    if (say('slope')) x.push([['Amabwiriza yo gutwara', 'Driving instruction', 'Consigne de conduite'], say('slope')]); if (say('finish')) x.push([['Ukoresha ikizamini', 'Examiner', 'Examinateur'], say('finish')]);
    if (sign && sign.meaning) x.push([['Icyapa', 'Traffic sign', 'Panneau'], sign.meaning]);
    if (l && l.pointsRw) x.push([['Umutekano wo mu muhanda', 'Road safety', 'Sécurité routière'], { rw: l.pointsRw[0], en: l.pointsEn[0], fr: (l.pointsFr || l.pointsRw)[0] }]);
    if (say('good')) x.push([['Gushimira', 'Encouragement', 'Encouragement'], { rw: v.good.t[0] + ' ' + v.fair.t[0], en: v.good.t[1] + ' ' + v.fair.t[1], fr: v.good.t[2] + ' ' + v.fair.t[2] }]);
    return x;
  }
  function accent(v) {
    var r = (v.tag.split('-')[1] || '').toUpperCase(); if (!/^[A-Z]{2}$/.test(r)) return ''; try { return new Intl.DisplayNames([S.lang === 'rw' ? 'fr' : S.lang], { type: 'region' }).of(r); } catch (e) { return r; }
  }
  function facts(v) {
    var x = [v.gender === 'f' ? L('Umugore', 'Female', 'Femme') : v.gender === 'm' ? L('Umugabo', 'Male', 'Homme') : '', v.lang === 'rw' ? '' : accent(v), v.kind === 'rec' && v.made === 'person' ? L('Ryafashwe ku muntu', 'Recorded by a person', 'Enregistré par une personne') : v.kind === 'device' ? L('Iryo muri iki gikoresho', 'On this device', 'Sur cet appareil') : L('Ryakozwe na mudasobwa', 'Computer voice', 'Voix de synthèse'), v.kind === 'device' && v.offline ? '' : v.kind === 'device' ? L('Rikenera interineti', 'Needs internet', 'Nécessite internet') : L('Rikenera interineti inshuro ya mbere', 'Needs internet the first time', 'Nécessite internet la première fois')]; return x.filter(Boolean).join(' · ');
  }
  function title(v) { return v.name || L('Ijwi ryafashwe', 'Recorded voice', 'Voix enregistrée'); }
  function row(v, on) {
    var warn = v.lang === 'rw' && !v.checked ? '<em class="vo-warn">⚠ ' + L('Umunyarwanda ntararigenzura', 'Not yet checked by a Kinyarwanda speaker', 'Pas encore vérifiée par un locuteur kinyarwanda') + '</em>' : '';
    return '<li class="vo-v' + (on ? ' is-on' : '') + '" data-row="' + esc(v.id) + '"><label><input type="radio" name="voV" value="' + esc(v.id) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(title(v)) + '</b><small>' + esc(facts(v)) + '</small>' + warn + '</span></label><button type="button" class="btn ghost" data-vo="hear" data-id="' + esc(v.id) + '" aria-label="' + esc(L('Umva: ', 'Listen: ', 'Écouter : ') + title(v)) + '">▶ ' + L('Umva', 'Listen', 'Écouter') + '</button></li>';
  }
  function slider(k, words, min, max, val, show) { return '<label class="vo-s"><span>' + words + '</span><output id="vo-' + k + '">' + show + '</output><input type="range" data-vs="' + k + '" min="' + min + '" max="' + max + '" step="0.05" value="' + val + '"></label>'; }
  var x2 = function (n) { return (Math.round(n * 100) / 100).toFixed(2) + '×'; }, pc = function (n) { return Math.round(n * 100) + '%'; };
  function sw(k, on, words, sub) { return '<label class="vo-sw"><input type="checkbox" data-vc="' + k + '"' + (on ? ' checked' : '') + '><span><b>' + words + '</b><small>' + sub + '</small></span></label>'; }

  function show() {
    U.lang = U.lang || S.lang; view().innerHTML = '<div class="vo" id="vo"></div>'; page(); V.server();
    Promise.all([V.load(), LINES || fetch('data/academy.json').then(function (r) { return r.json(); }).then(function (d) { LINES = d; }).catch(function () { })]).then(function () { if ($('#vo')) page(); });
  }
  function page() {
    var box = $('#vo'); if (!box) return; var P = V.prefs(), l = U.lang, list = V.list(l), own = P.by[l] || {}, now = V.chosen(l), ex = P.ex[l] || {}, E = window.Examiner && Examiner.opt, sex = list.some(function (v) { return v.gender === 'f'; }) && list.some(function (v) { return v.gender === 'm'; });
    if (!sex) U.sex = ''; var see = list.filter(function (v) { return !U.sex || v.gender === U.sex; }), few = U.all ? see : see.slice().sort(function (a, b) { return (b.id === own.v) - (a.id === own.v) || (b.kind !== 'device') - (a.kind !== 'device') || (b.good || 0) - (a.good || 0); }).slice(0, 6), has = !!(own.v && list.some(function (v) { return v.id === own.v; })), sm = samples(), s = sm[U.sample] || sm[0], cur = has ? list.find(function (v) { return v.id === own.v; }) : now;
    var keepY = box.parentNode.scrollTop, foc = document.activeElement && document.activeElement.dataset && box.contains(document.activeElement) ? document.activeElement : null, fk = foc && ['vo', 'vl', 'vg', 'vs', 'vc', 'vx'].map(function (k) { return foc.dataset[k] !== undefined ? '[data-' + k + '="' + foc.dataset[k] + '"]' + (foc.dataset.id ? '[data-id="' + CSS.escape(foc.dataset.id) + '"]' : '') : ''; }).filter(Boolean)[0] || foc && foc.name === 'voV' && 'input[name=voV][value="' + CSS.escape(foc.value) + '"]';
    box.innerHTML = '<p class="vo-in">' + L('Hitamo ijwi wifuza kuri buri rurimi. Umva mbere yo guhitamo. Buri gihe ushobora no gusoma gusa.', 'Choose the voice you like for each language. Listen before you choose. You can always read instead.', 'Choisissez la voix que vous préférez pour chaque langue. Écoutez avant de choisir. Vous pouvez toujours lire.') + '</p>' +
      '<div class="vo-g"><section class="card"><div class="vo-l" role="group" aria-label="' + L('Ururimi rw’ijwi', 'Language of the voice', 'Langue de la voix') + '">' + C.LANGS.map(function (k) { return '<button type="button" data-vl="' + k + '" aria-pressed="' + (k === l) + '" lang="' + k + '">' + NAME[k] + '</button>'; }).join('') + '</div>' +
      (l === 'rw' && !now ? '<p class="vo-note">' + (list.length ? L('Nta jwi ry’Ikinyarwanda ryagenzuwe n’umuntu uvuga Ikinyarwanda. Ushobora kumva ariboneka hasi, ukihitiramo.', 'No Kinyarwanda voice here has been checked by a Kinyarwanda speaker yet. You can listen to those below and decide for yourself.', 'Aucune voix en kinyarwanda n’a encore été vérifiée par un locuteur. Écoutez celles ci-dessous et décidez vous-même.') : L('Nta jwi ry’Ikinyarwanda riraboneka kuri iki gikoresho. Porogaramu ntisomesha Ikinyarwanda ijwi ry’urundi rurimi, kuko ryakivuga nabi. Soma umwandiko.', 'No Kinyarwanda voice is available on this device yet. The app never lets a voice of another language read Kinyarwanda, because it would be pronounced wrongly. Please read the text.', 'Aucune voix en kinyarwanda n’est encore disponible sur cet appareil. L’application ne fait jamais lire le kinyarwanda par la voix d’une autre langue, car la prononciation serait fausse. Lisez le texte.')) + '</p>' : '') +
      (sm.length ? '<label class="vo-p"><span>' + L('Interuro yo kumva', 'Sample sentence', 'Phrase d’essai') + '</span><select data-vx="sample">' + sm.map(function (x, i) { return '<option value="' + i + '"' + (i === U.sample ? ' selected' : '') + '>' + loc({ rw: x[0][0], en: x[0][1], fr: x[0][2] }) + '</option>'; }).join('') + '</select></label><blockquote class="vo-q" lang="' + l + '">' + esc(s[1][l] || '') + '</blockquote>' : '') +
      (sex ? '<div class="chips vo-x" role="group" aria-label="' + L('Ijwi ry’umugore cyangwa iry’umugabo', 'Female or male voice', 'Voix de femme ou d’homme') + '">' + [['', L('Yose', 'All', 'Toutes')], ['f', L('Umugore', 'Female', 'Femme')], ['m', L('Umugabo', 'Male', 'Homme')]].map(function (g) { return '<button type="button" class="chip' + (U.sex === g[0] ? ' active' : '') + '" data-vg="' + g[0] + '" aria-pressed="' + (U.sex === g[0]) + '">' + g[1] + '</button>'; }).join('') + '</div>' : '') +
      (list.length ? '<ul class="vo-list" role="radiogroup" aria-label="' + L('Amajwi', 'Voices', 'Voix') + '"><li class="vo-v' + (has ? '' : ' is-on') + '"><label><input type="radio" name="voV" value=""' + (has ? '' : ' checked') + '><span><b>' + L('Byikoresha', 'Automatic', 'Automatique') + '</b><small>' + (now && !has ? esc(title(now)) : l === 'rw' && !C.auto(list, l).length ? L('Gusoma gusa', 'Reading only', 'Lecture seule') : L('Ijwi ryiza riboneka kuri iki gikoresho', 'The best voice found on this device', 'La meilleure voix trouvée sur cet appareil')) + '</small></span></label></li>' + few.map(function (v) { return row(v, has && v.id === own.v); }).join('') + '</ul>' +
        '<div class="vo-b">' + (see.length > few.length ? '<button type="button" class="btn ghost" data-vo="more">' + L('Erekana yose', 'Show all', 'Tout afficher') + ' (' + see.length + ')</button>' : '') + (few.length > 1 ? '<button type="button" class="btn ghost" data-vo="compare">' + L('Gereranya: umva rimwe rimwe', 'Compare: hear one after another', 'Comparer : écouter l’une après l’autre') + '</button>' : '') + '<button type="button" class="btn ghost" data-vo="stop">' + L('Hagarika', 'Stop', 'Arrêter') + '</button></div>' : '') +
      (cur && cur.styles.length > 1 ? '<label class="vo-p"><span>' + L('Uburyo bwo kuvuga', 'Way of speaking', 'Style') + '</span><select data-vx="style"' + (has ? '' : ' disabled') + '><option value="">' + L('Bijyanye n’aho uri', 'Fits what is read', 'Selon le contenu') + '</option>' + cur.styles.filter(function (k) { return STYLES[k]; }).map(function (k) { return '<option value="' + k + '"' + (own.style === k ? ' selected' : '') + '>' + loc({ rw: STYLES[k][0], en: STYLES[k][1], fr: STYLES[k][2] }) + '</option>'; }).join('') + '</select></label>' : cur ? '<p class="muted vo-f">' + L('Iri jwi rifite uburyo bumwe bwo kuvuga.', 'This voice has one way of speaking.', 'Cette voix n’a qu’un seul style.') + '</p>' : '') + '</section>' +
      '<div><section class="card"><h2>' + L('Uko bisomwa', 'How it reads', 'Lecture') + '</h2>' + slider('rate', L('Umuvuduko', 'Speed', 'Vitesse'), C.RATE[0], C.RATE[1], P.rate, x2(P.rate)) + slider('pitch', L('Uburebure bw’ijwi', 'Pitch', 'Hauteur'), C.PITCH[0], C.PITCH[1], P.pitch, x2(P.pitch)) + slider('vol', L('Ingano y’ijwi', 'Volume', 'Volume'), 0, 1, P.vol, pc(P.vol)) +
      '<p class="muted vo-f">' + L('Kuri iPhone, amajwi amwe ntavuga iyo telefone iri kuri “silent”. Hari n’amajwi ya telefone adahindura uburebure.', 'On an iPhone some voices stay silent while the phone is on silent. Some phone voices do not change their pitch.', 'Sur iPhone, certaines voix restent muettes en mode silencieux. Certaines voix du téléphone ne changent pas de hauteur.') + '</p></section>' +
      '<section class="card"><h2>' + L('Gusoma byikoresha', 'Automatic reading', 'Lecture automatique') + '</h2>' + sw('practice', S.listenMode, L('Ibibazo byo kwitoza', 'Practice questions', 'Questions d’entraînement'), L('Buri kibazo gishya gisomwa', 'Every new question is read', 'Chaque nouvelle question est lue')) + sw('play', P.play, L('Kina wige', 'Play and learn', 'Jouer et apprendre'), L('Buri gikorwa gishya gisomwa', 'Every new activity is read', 'Chaque nouvelle activité est lue')) + '</section>' +
      (E ? '<section class="card"><h2>' + L('Ukoresha ikizamini cya Busanza', 'Busanza examiner', 'Examinateur de Busanza') + '</h2>' + sw('examiner', E.voice > 0 && !E.mute, L('Ijwi ry’ukoresha ikizamini', 'Examiner’s voice', 'Voix de l’examinateur'), L('Amabwiriza yanditse arakomeza kugaragara', 'The written instructions stay on the screen', 'Les consignes écrites restent affichées')) + slider('ex', L('Ingano y’ijwi rye', 'Volume', 'Volume'), 0, 1, E.voice, pc(E.voice)) +
        '<label class="vo-p"><span>' + L('Ijwi rye', 'Voice', 'Voix') + ' (' + NAME[l] + ')</span><select data-vx="ex"><option value="">' + L('Nk’iryo wahisemo', 'The same as above', 'La même que ci-dessus') + '</option>' + list.map(function (v) { return '<option value="' + esc(v.id) + '"' + (ex.v === v.id ? ' selected' : '') + '>' + esc(title(v)) + '</option>'; }).join('') + '</select></label><p class="muted vo-f">' + L('Ni ijwi ry’umwitozo, si iry’umupolisi.', 'This is a training voice, not a police officer’s.', 'C’est une voix d’entraînement, pas celle d’un policier.') + '</p></section>' : '') +
      '<button type="button" class="btn ghost wide" data-vo="reset">↺ ' + L('Subizaho ibisanzwe', 'Restore the recommended settings', 'Rétablir les réglages conseillés') + '</button></div></div><p id="voSay" class="vo-live" role="status"></p>';
    if (U.row) { var r = box.querySelector('[data-row="' + CSS.escape(U.row) + '"]'); if (r) r.classList.add('is-now'); } if (fk) { var f = box.querySelector(fk); if (f) f.focus({ preventScroll: true }); } box.parentNode.scrollTop = keepY;
  }
  function mark(id) { U.row = id; document.querySelectorAll('.vo-v.is-now').forEach(function (e) { e.classList.remove('is-now'); }); var r = id && $('[data-row="' + CSS.escape(id) + '"]'); if (r) r.classList.add('is-now'); }
  function hear(id) {
    var s = samples(), x = s[U.sample] || s[0], v = V.list(U.lang).find(function (y) { return y.id === id; }), own = V.prefs().by[U.lang] || {}; if (!x || !v) return Promise.resolve('text'); var run = V.say({ text: x[1][U.lang], lang: U.lang, voice: id, style: own.v === id ? own.style : '', quiet: true }); mark(id);      // say() ends the sample before it, which clears the mark
    return run.then(function (how) { if (U.row === id && how !== 'cut') mark(''); if (how === 'text') toast('⚠ ' + L('Iri jwi ntirikoze. Gerageza irindi.', 'This voice did not work. Try another one.', 'Cette voix n’a pas fonctionné. Essayez-en une autre.')); return how; });
  }
  function compare() { var my = ++U.at, ids = [].map.call(document.querySelectorAll('.vo-v[data-row]'), function (e) { return e.dataset.row; }); (function one(i) { if (my !== U.at || i >= ids.length || !$('#vo')) return; hear(ids[i]).then(function (how) { if (how !== 'cut') setTimeout(function () { one(i + 1); }, 500); }); })(0); }
  function said(x) { var p = $('#voSay'); if (p) p.textContent = x; toast('✓ ' + x); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#vo button'); if (!b) return; var d = b.dataset;
    if (d.vl) { U.lang = d.vl; U.sex = ''; U.all = false; U.at++; V.stop(); U.row = ''; page(); } else if (d.vg !== undefined) { U.sex = d.vg; page(); }
    else if (d.vo === 'hear') { U.at++; if (U.row === d.id && V.now()) { V.stop(); mark(''); } else hear(d.id); } else if (d.vo === 'more') { U.all = true; page(); } else if (d.vo === 'compare') compare(); else if (d.vo === 'stop') { U.at++; V.stop(); mark(''); }
    else if (d.vo === 'reset') { U.at++; V.reset(); S.listenMode = false; persist(); if (window.Examiner) { Examiner.set('voice', 0.9); Examiner.set('mute', false); } page(); said(L('Byasubiye uko byari', 'Settings restored', 'Réglages rétablis')); }
  });
  document.addEventListener('input', function (e) { var k = e.target.dataset && e.target.dataset.vs; if (!k || !e.target.closest('#vo')) return; var n = +e.target.value; if (k === 'ex') { Examiner.set('voice', n); if (n) Examiner.set('mute', false); var c = $('[data-vc=examiner]'); if (c) c.checked = n > 0; } else V.set(k, n); $('#vo-' + k).textContent = k === 'vol' || k === 'ex' ? pc(n) : x2(n); });
  document.addEventListener('change', function (e) {
    var x = e.target; if (!x.closest || !x.closest('#vo')) return; var d = x.dataset, P = V.prefs();
    if (x.name === 'voV') { V.choose(U.lang, x.value, ''); page(); said(L('Ijwi ryabitswe', 'Voice saved', 'Voix enregistrée')); }
    else if (d.vx === 'sample') { U.sample = +x.value; page(); } else if (d.vx === 'style') { V.choose(U.lang, (P.by[U.lang] || {}).v, x.value); said(L('Byabitswe', 'Saved', 'Enregistré')); } else if (d.vx === 'ex') { V.choose(U.lang, x.value, '', 'examiner'); said(L('Byabitswe', 'Saved', 'Enregistré')); }
    else if (d.vc === 'practice') { S.listenMode = x.checked; persist(); } else if (d.vc === 'play') V.set('play', x.checked); else if (d.vc === 'examiner') { if (x.checked) { Examiner.set('mute', false); if (!Examiner.opt.voice) Examiner.set('voice', 0.9); } else Examiner.set('voice', 0); page(); }
  });
  V.on(function (w) { if (w === 'voices' && $('#vo')) page(); });
  window.VoiceView = { show: show, read: read, hide: hide, leave: function () { U.at++; U.row = ''; U.lang = ''; V.stop(); hide(); } };
})();
