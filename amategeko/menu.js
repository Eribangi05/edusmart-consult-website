/* menu.js: the side menu. Categories that open and close, each with the places inside it.
   TO ADD A PAGE: add one row to the category it belongs to in MENU below. Nothing else has to change.
     { id, ic, t, go, at }
       id  a word of your own, different from every other row
       ic  a name from ART in icons.js
       t   [Kinyarwanda, English, French]; leave it out to use the page's own title, t(go)
       go  the page: a name in VIEWS (app.js)
       at  optional: the part of that page. 'academy', 'sim' and 'play' take one, see PART below. Without it the row opens the page itself
       run optional: what to do once the page is open
       when optional: the row is shown only when this answers true
   A category with one row only is shown as a plain row. What the learner opens or closes is remembered on this device. */
(function () {
  'use strict';
  var KEY = 'amg_menu_open', nav = document.getElementById('nav'), was = null, mine = {};
  try { mine = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
  var A = function (x) { return loc({ rw: x[0], en: x[1], fr: x[2] }); };

  var TOP = [{ id: 'home', ic: 'home', go: 'home' }, { id: 'search', ic: 'search', go: 'search' }];
  var MENU = [
    { id: 'manage', ic: 'school', t: ['Ubuyobozi', 'Management', 'Gestion'], rows: [
      { id: 'dashboard', ic: 'school', go: 'dashboard', when: function () { return isOwner(); } },
      { id: 'school', ic: 'school', go: 'school', when: function () { return !!(window.People && People.nav()); } }] },
    { id: 'drive', ic: 'car', t: ['Iga gutwara', 'Driving academy', 'École de conduite'], rows: [
      { id: 'academy', ic: 'grid', go: 'academy', at: 'home', t: ['Ahabanza ho gutwara', 'Overview', 'Vue d’ensemble'] },
      { id: 'missions', ic: 'target', go: 'academy', at: 'mis', t: ['Ubutumwa', 'Missions', 'Missions'] },
      { id: 'kigali', ic: 'compass', go: 'academy', at: 'world', t: ['Gutwara wisanzuye', 'Free Roam', 'Conduite libre'] },
      { id: 'career', ic: 'medal', go: 'academy', at: 'career', t: ['Umwuga', 'Career', 'Carrière'] },
      { id: 'garage', ic: 'car', go: 'academy', at: 'garage', t: ['Igaraje', 'Garage', 'Garage'] },
      { id: 'fines', ic: 'scale', go: 'academy', at: 'fines', t: ['Amande n’amakosa', 'Fines and violations', 'Amendes et fautes'] },
      { id: 'drives', ic: 'chart', go: 'academy', at: 'stats', t: ['Aho ugeze mu gutwara', 'Driving progress', 'Progrès en conduite'] },
      { id: 'steps', ic: 'grad', go: 'academy', at: 'learn', t: ['Iga intambwe ku ntambwe', 'Learn step by step', 'Apprendre pas à pas'] },
      { id: 'busanza', ic: 'flag', go: 'academy', at: 'busanza', t: ['Ikizamini cya Busanza', 'Busanza examination', 'Examen de Busanza'] },
      { id: 'road', ic: 'route', go: 'academy', at: 'road', t: ['Ikizamini cyo mu muhanda', 'Road test', 'Épreuve sur route'] },
      { id: 'tour', ic: 'eye', go: 'academy', t: ['Menya imbere mu kinyabiziga', 'Learn the dashboard', 'Découvrir le tableau de bord'], run: function () { Academy.load(function () { if (current === 'academy') Academy.act('tour'); }); } },
      { id: 'controls', ic: 'wheel', go: 'controls' },
      { id: 'practical', ic: 'openbook', go: 'practical', t: ['Igitabo cy’ikizamini', 'Examination booklet', 'Livret de l’examen'] }] },
    { id: 'sim', ic: 'wheel', t: ['Umuhanda w’imyitozo', 'Road Safety Simulator', 'Simulateur de sécurité routière'], rows: [
      { id: 'sims', ic: 'grid', go: 'sim', at: 'all', t: ['Imyitozo yose', 'All situations', 'Toutes les situations'] },
      { id: 'sim-junction', ic: 'compass', go: 'sim', at: 'junction' }, { id: 'sim-road', ic: 'route', go: 'sim', at: 'road' }, { id: 'sim-people', ic: 'user', go: 'sim', at: 'people' }, { id: 'sim-signs', ic: 'light', go: 'sim', at: 'signs' },
      { id: 'sim-speed', ic: 'timer', go: 'sim', at: 'speed' }, { id: 'sim-hard', ic: 'cloud', go: 'sim', at: 'hard' }, { id: 'sim-hazard', ic: 'warn', go: 'sim', at: 'hazard' }] },
    { id: 'play', ic: 'puzzle', t: ['Kina wige', 'Play and learn', 'Jouer et apprendre'], rows: [
      { id: 'plays', ic: 'grid', go: 'play', at: 'all', t: ['Ibikorwa byose', 'All activities', 'Toutes les activités'] },
      { id: 'play-signs', ic: 'light', go: 'play', at: 'signs' }, { id: 'play-rules', ic: 'scale', go: 'play', at: 'rules' }, { id: 'play-games', ic: 'puzzle', go: 'play', at: 'games' }, { id: 'play-hazard', ic: 'search', go: 'play', at: 'hazard' }] },
    { id: 'learn', ic: 'books', t: ['Amasomo', 'Lessons and study', 'Leçons et révision'], rows: [
      { id: 'lessons', ic: 'books', go: 'lessons' }, { id: 'diagrams', ic: 'route', go: 'diagrams' }, { id: 'flash', ic: 'cards', go: 'flash' }, { id: 'study', ic: 'doc', go: 'study' }] },
    { id: 'test', ic: 'target', t: ['Kwitegura ikizamini', 'Exam preparation', 'Préparation à l’examen'], rows: [
      { id: 'practice', ic: 'target', go: 'practice' }, { id: 'exam', ic: 'doc', go: 'exam' }, { id: 'revision', ic: 'printer', go: 'revision' }] },
    { id: 'law', ic: 'signs', t: ['Ibyapa n’amategeko', 'Signs and law', 'Panneaux et lois'], rows: [
      { id: 'signs', ic: 'signs', go: 'signs' }, { id: 'markings', ic: 'light', go: 'markings' }, { id: 'legal', ic: 'scale', go: 'legal' }, { id: 'glossary', ic: 'openbook', go: 'glossary' }] },
    { id: 'me', ic: 'user', t: ['Konti n’igenamiterere', 'Account and settings', 'Compte et paramètres'], rows: [
      { id: 'account', ic: 'user', go: 'account' }, { id: 'progress', ic: 'chart', go: 'progress' }, { id: 'history', ic: 'clock', go: 'history' }, { id: 'cert', ic: 'medal', go: 'cert' }, 
      { id: 'voice', ic: 'volume', go: 'voice', when: function () { return !!VIEWS.voice; } },        // the voice settings: shown as soon as that page is in the app
      { id: 'settings', ic: 'gear', go: 'settings' }] }];

  /* pages with parts: here() says which part is on the screen, set() chooses one before the page opens, name() is its title */
  var PART = {
    academy: { here: function () { return Academy.at(); }, set: function (k) { Academy.at(k || 'home'); } },
    sim: { here: function () { return SimView.at(); }, set: function (k) { SimView.leave(); SimView.at(k || 'all'); }, name: function (k) { return SimView.topicName(k); } },
    play: { here: function () { return Play.at(); }, set: function (k) { Play.leave(); Play.at(k || 'all'); }, name: function (k) { return Play.sectName(k); } }
  };

  function label(r) { return r.t ? A(r.t) : r.at && PART[r.go].name ? PART[r.go].name(r.at) : t(r.go); }
  function cats() { return MENU.map(function (c) { return { id: c.id, ic: c.ic, t: c.t, rows: c.rows.filter(function (r) { return !r.when || r.when(); }) }; }).filter(function (c) { return c.rows.length; }); }
  /* the row of what is on the screen now. A page such as the study plan, that is not in the menu, has none */
  function here() {
    var all = TOP.concat.apply(TOP, cats().map(function (c) { return c.rows; })).filter(function (r) { return r.go === current && !r.run; }), part = PART[current] && PART[current].here();
    return all.find(function (r) { return r.at === part; }) || all[0] || null;
  }
  function catOf(r) { return r && cats().find(function (c) { return c.rows.length > 1 && c.rows.some(function (x) { return x.id === r.id; }); }) || null; }
  function isOpen(id, cat) { return id in mine ? mine[id] : !!cat && cat.id === id; }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { } }
  function choose(r) { if (EX && !EX.done) return go(r.go); if (PART[r.go]) PART[r.go].set(r.at); go(r.go); if (r.run) r.run(); }

  function button(o, cls) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'navitem' + (cls || ''); b.title = o.name;
    b.innerHTML = '<span class="ni-ico" data-amg="1">' + (window.__amgIcons ? __amgIcons.art(o.ic) : '') + '</span><span class="ni-t"></span>'; b.lastChild.textContent = o.name; return b;
  }
  function row(r) { var b = button({ ic: r.ic, name: label(r) }); b.dataset.nav = r.id; b.onclick = function () { choose(r); }; return b; }
  function toggle(c, b, sub) {
    if (AutoMenu.strip()) { AutoMenu.open(true); if (!sub.hidden) return; }        // the narrow strip of icons: first show the words
    mine[c.id] = sub.hidden; keep(); paint();
    if (sub.hidden) return; var n = nav.getBoundingClientRect(), below = sub.getBoundingClientRect().bottom - n.bottom, above = b.getBoundingClientRect().top - n.top;
    if (below > 0) nav.scrollTop += Math.min(below + 8, above);        // the places just opened come into sight, their category stays in sight
  }
  /* which row is lit and which categories are open; nothing is rebuilt, so the focus stays where it is */
  function paint() {
    var r = here(), cat = catOf(r), id = r && r.id;
    if ((cat && cat.id) !== was) { was = cat && cat.id; if (was && mine[was] === false) { delete mine[was]; keep(); } }        // going into a category that was closed opens it
    nav.querySelectorAll('[data-nav]').forEach(function (b) { var on = b.dataset.nav === id; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    nav.querySelectorAll('.navcat').forEach(function (b) { var k = b.dataset.cat, on = isOpen(k, cat); b.setAttribute('aria-expanded', on); b.classList.toggle('has-here', !!cat && cat.id === k); b.nextSibling.hidden = !on; });
  }
  function build() {
    var y = nav.scrollTop, f = nav.contains(document.activeElement) && document.activeElement.dataset, k = f && (f.nav || f.cat); nav.innerHTML = ''; TOP.forEach(function (r) { nav.appendChild(row(r)); });
    cats().forEach(function (c) {
      if (c.rows.length === 1) return nav.appendChild(row(c.rows[0]));
      var g = document.createElement('div'), b = button({ ic: c.ic, name: A(c.t) }, ' navcat'), sub = document.createElement('div'), a = document.createElement('span');
      g.className = 'nav-g'; b.dataset.cat = c.id; b.setAttribute('aria-controls', 'nav-' + c.id); a.className = 'ni-a'; a.setAttribute('aria-hidden', 'true'); b.appendChild(a);
      sub.className = 'nav-sub'; sub.id = 'nav-' + c.id; sub.setAttribute('role', 'group'); sub.setAttribute('aria-label', A(c.t)); c.rows.forEach(function (r) { sub.appendChild(row(r)); });
      b.onclick = function () { toggle(c, b, sub); }; g.appendChild(b); g.appendChild(sub); nav.appendChild(g);
    });
    paint(); nav.scrollTop = y; var e = k && nav.querySelector('[data-nav="' + k + '"], [data-cat="' + k + '"]'); if (e) e.focus({ preventScroll: true });
  }
  /* where the keyboard starts when the menu opens: the lit row, its closed category, or the first row */
  function first() { var a = nav.querySelector('.navitem.active'); return a && a.offsetParent ? a : nav.querySelector('.navcat.has-here') || nav.querySelector('.navitem'); }
  window.Menu = { build: build, mark: paint, first: first, list: function () { return cats(); }, label: label };
})();
