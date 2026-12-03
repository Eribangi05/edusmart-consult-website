/* Product comparison (products page) and solution finder (solution-finder page).
   Product details are read from the site's own product cards, in the visitor's language, so there is one source of truth.
   No data leaves the browser: answers are not stored or sent anywhere. */
(function () {
  'use strict';
  var L = (document.documentElement.lang || 'en').slice(0, 2);
  if (L !== 'fr' && L !== 'rw') L = 'en';

  var TX = {
    en: {
      pick: 'Compare', sel: '{n} of {m} selected', open: 'Compare', clear: 'Clear', ctitle: 'Compare products', close: 'Close',
      rCat: 'Category', rStatus: 'Status', rPlat: 'Devices', rOff: 'Works offline', rAbout: 'What it does', yes: 'Yes', ns: 'Not stated', more: 'Details',
      step: 'Step {n} of {t}', back: 'Back', next: 'Next', see: 'See suggestions', again: 'Start again',
      q1: 'Who are you?', q2: 'What do you need most?', q3: 'How is your internet connection?',
      a: { school: 'School leader or teacher', ngo: 'NGO or development partner', gov: 'Government or local authority', research: 'Research organisation', business: 'Business or entrepreneur', community: 'Savings group or community organisation', family: 'Parent, learner or individual' },
      n: { run: 'Software to run daily work', data: 'Collect and use data in the field', research: 'Research, monitoring and evaluation', train: 'Training for staff or teachers', inclusive: 'Support for inclusive education', custom: 'A custom system, website or ICT support', learn: 'Learning apps for children or students', finance: 'Manage savings, budgets or money' },
      c: { offline: 'Often poor or none: it must work offline', online: 'Usually good: online is fine' },
      rTitle: 'Our suggestions', rServ: 'Services that fit', rProd: 'Products that fit',
      rNote: 'Based on your answers and our published product descriptions. A short conversation will confirm what suits you best.',
      noProd: 'No product matches closely. A consultation can design a solution for you.', prodFail: 'Products could not be loaded here.', cta: 'Request a consultation', wa: 'Chat on WhatsApp', all: 'View all products',
      waText: 'Hello EduSmart Consult, I used the solution finder. I am: {a}. I need: {b}. Internet: {c}.'
    },
    fr: {
      pick: 'Comparer', sel: '{n} sur {m} sélectionnés', open: 'Comparer', clear: 'Effacer', ctitle: 'Comparer les produits', close: 'Fermer',
      rCat: 'Catégorie', rStatus: 'Statut', rPlat: 'Appareils', rOff: 'Fonctionne hors ligne', rAbout: 'À quoi il sert', yes: 'Oui', ns: 'Non indiqué', more: 'Détails',
      step: 'Étape {n} sur {t}', back: 'Retour', next: 'Suivant', see: 'Voir les suggestions', again: 'Recommencer',
      q1: 'Qui êtes-vous ?', q2: 'De quoi avez-vous le plus besoin ?', q3: 'Comment est votre connexion Internet ?',
      a: { school: 'Responsable d’école ou enseignant', ngo: 'ONG ou partenaire de développement', gov: 'Administration publique ou collectivité locale', research: 'Organisation de recherche', business: 'Entreprise ou entrepreneur', community: 'Groupe d’épargne ou organisation communautaire', family: 'Parent, apprenant ou particulier' },
      n: { run: 'Un logiciel pour gérer le travail quotidien', data: 'Collecter et utiliser des données sur le terrain', research: 'Recherche, suivi et évaluation', train: 'Formation du personnel ou des enseignants', inclusive: 'Appui à l’éducation inclusive', custom: 'Un système sur mesure, un site web ou un appui informatique', learn: 'Applications d’apprentissage pour enfants ou étudiants', finance: 'Gérer l’épargne, les budgets ou l’argent' },
      c: { offline: 'Souvent faible ou absente : cela doit fonctionner hors ligne', online: 'Généralement bonne : le mode en ligne convient' },
      rTitle: 'Nos suggestions', rServ: 'Services adaptés', rProd: 'Produits adaptés',
      rNote: 'D’après vos réponses et les descriptions publiées de nos produits. Un court échange confirmera ce qui vous convient le mieux.',
      noProd: 'Aucun produit ne correspond précisément. Une consultation peut concevoir une solution pour vous.', prodFail: 'Les produits n’ont pas pu être chargés ici.', cta: 'Demander une consultation', wa: 'Discuter sur WhatsApp', all: 'Voir tous les produits',
      waText: 'Bonjour EduSmart Consult, j’ai utilisé l’outil de recherche de solution. Je suis : {a}. Mon besoin : {b}. Internet : {c}.'
    },
    rw: {
      pick: 'Gereranya', sel: 'Wahisemo {n} kuri {m}', open: 'Gereranya', clear: 'Siba', ctitle: 'Gereranya ibicuruzwa', close: 'Funga',
      rCat: 'Icyiciro', rStatus: 'Uko bimeze', rPlat: 'Igikoresho', rOff: 'Ikora nta interineti', rAbout: 'Icyo gikora', yes: 'Yego', ns: 'Ntibyavuzwe', more: 'Ibisobanuro',
      step: 'Intambwe ya {n} kuri {t}', back: 'Subira inyuma', next: 'Komeza', see: 'Reba ibyo tugutekerezaho', again: 'Tangira bundi bushya',
      q1: 'Uri nde?', q2: 'Ni iki ukeneye cyane?', q3: 'Interineti yawe imeze ite?',
      a: { school: 'Umuyobozi w’ishuri cyangwa umwarimu', ngo: 'Umuryango udaharanira inyungu cyangwa umufatanyabikorwa mu iterambere', gov: 'Ubuyobozi bwa Leta cyangwa inzego z’ibanze', research: 'Ikigo cy’ubushakashatsi', business: 'Ikigo cy’ubucuruzi cyangwa rwiyemezamirimo', community: 'Itsinda ryo kuzigama cyangwa umuryango w’abaturage', family: 'Umubyeyi, umunyeshuri cyangwa umuntu ku giti cye' },
      n: { run: 'Porogaramu yo gucunga imirimo ya buri munsi', data: 'Gukusanya no gukoresha amakuru mu murima', research: 'Ubushakashatsi, gukurikirana no gusuzuma', train: 'Amahugurwa y’abakozi cyangwa abarimu', inclusive: 'Ubufasha mu burezi budaheza', custom: 'Porogaramu cyangwa urubuga bikorewe wowe, cyangwa ubufasha mu ikoranabuhanga', learn: 'Porogaramu zo kwiga z’abana cyangwa abanyeshuri', finance: 'Gucunga ubwizigame, ingengo y’imari cyangwa amafaranga' },
      c: { offline: 'Akenshi ni mbi cyangwa ntayihari: igomba gukora nta interineti', online: 'Akenshi ni nziza: gukoresha interineti nta kibazo' },
      rTitle: 'Ibyo tugutekerezaho', rServ: 'Serivisi zikubereye', rProd: 'Ibicuruzwa bikubereye',
      rNote: 'Bishingiye ku bisubizo byawe no ku bisobanuro by’ibicuruzwa byacu. Ikiganiro kigufi kizemeza icyakubera cyiza kurusha ibindi.',
      noProd: 'Nta gicuruzwa gihuye neza. Ubujyanama bushobora gukora igisubizo kikubereye.', prodFail: 'Ibicuruzwa ntibyabashije gupakirwa hano.', cta: 'Saba inama n’ubujyanama', wa: 'Tubwire kuri WhatsApp', all: 'Reba ibicuruzwa byose',
      waText: 'Mwiriwe EduSmart Consult, nakoresheje igikoresho cyo gushaka igisubizo. Ndi: {a}. Nkeneye: {b}. Interineti: {c}.'
    }
  };
  var T = TX[L];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function node(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function txt(e) { return e ? e.textContent.trim() : ''; }

  // read one product card (live page or fetched page) into a plain object
  function card(c) {
    var a = $('h3 a', c), logo = $('img.plogo', c), st = $('.pbadge[class*="st-"]', c), p = $('.pbody > p', c);
    return {
      id: c.id, name: txt(a) || c.id, href: a ? a.getAttribute('href') : '#', logo: logo ? logo.getAttribute('src') : '',
      cat: txt($('.pcat', c)), status: txt(st) || c.getAttribute('data-status') || '', plat: txt($('.pplat', c)),
      off: !!$('.pbadge.off', c), sum: txt(p)
    };
  }

  /* ---------------- product comparison ---------------- */
  function initCompare() {
    var cards = $$('#all .pcard');
    if (!cards.length || typeof HTMLDialogElement === 'undefined' || typeof document.createElement('dialog').showModal !== 'function') return;
    var MAX = 3, chosen = [];

    var bar = node('div', 'cmp-bar'); bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', T.ctitle);
    var count = node('span', 'cmp-count'); count.setAttribute('aria-live', 'polite');
    var bOpen = node('button', 'btn btn-gold btn-sm', T.open); bOpen.type = 'button';
    var bClear = node('button', 'btn btn-ghost btn-sm', T.clear); bClear.type = 'button';
    bar.appendChild(count); bar.appendChild(bOpen); bar.appendChild(bClear); document.body.appendChild(bar);

    var dlg = node('dialog', 'cmp-dialog'); dlg.setAttribute('aria-labelledby', 'cmpH');
    var head = node('div', 'cmp-head'), h2 = node('h2', null, T.ctitle); h2.id = 'cmpH';
    var x = node('button', 'cmp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', T.close);
    head.appendChild(h2); head.appendChild(x);
    var body = node('div', 'cmp-scroll'); dlg.appendChild(head); dlg.appendChild(body); document.body.appendChild(dlg);
    x.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

    function boxes() { return $$('.cmp-pick input'); }
    function refresh() {
      count.textContent = fmt(T.sel, { n: chosen.length, m: MAX });
      bar.hidden = chosen.length === 0;
      bOpen.disabled = chosen.length < 2;
      boxes().forEach(function (b) { if (!b.checked) b.disabled = chosen.length >= MAX; });
      cards.forEach(function (c) { c.classList.toggle('cmp-on', chosen.indexOf(c.id) > -1); });
    }
    cards.forEach(function (c) {
      var foot = $('.pfoot', c); if (!foot) return;
      var lab = node('label', 'cmp-pick'), inp = document.createElement('input'); inp.type = 'checkbox';
      inp.setAttribute('aria-label', T.pick + ': ' + card(c).name);
      lab.appendChild(inp); lab.appendChild(node('span', null, T.pick)); foot.appendChild(lab);
      inp.addEventListener('change', function () {
        var i = chosen.indexOf(c.id);
        if (inp.checked && i < 0 && chosen.length < MAX) chosen.push(c.id);
        else if (!inp.checked && i > -1) chosen.splice(i, 1);
        else if (inp.checked) inp.checked = false;
        refresh();
      });
    });
    bClear.addEventListener('click', function () { chosen = []; boxes().forEach(function (b) { b.checked = false; }); refresh(); });
    bOpen.addEventListener('click', function () {
      var items = chosen.map(function (id) { return card(document.getElementById(id)); });
      var tbl = node('table', 'cmp-table'), cap = node('caption', 'sr-only', T.ctitle); tbl.appendChild(cap);
      var tr = node('tr'); tr.appendChild(node('th')); tr.firstChild.setAttribute('scope', 'col'); tr.firstChild.appendChild(node('span', 'sr-only', T.ctitle));
      items.forEach(function (p) {
        var th = node('th'); th.setAttribute('scope', 'col'); var d = node('div', 'cmp-prod');
        if (p.logo) { var im = node('img'); im.src = p.logo; im.alt = ''; im.width = 44; im.height = 44; d.appendChild(im); }
        var a = node('a', null, p.name); a.href = p.href; d.appendChild(a); th.appendChild(d); tr.appendChild(th);
      });
      var thead = node('thead'); thead.appendChild(tr); tbl.appendChild(thead);
      var tb = node('tbody');
      function row(label, get) {
        var r = node('tr'), th = node('th', null, label); th.setAttribute('scope', 'row'); r.appendChild(th);
        items.forEach(function (p) { var td = node('td'); var v = get(p); if (v && v.nodeType) td.appendChild(v); else td.textContent = v; r.appendChild(td); });
        tb.appendChild(r);
      }
      row(T.rCat, function (p) { return p.cat; });
      row(T.rStatus, function (p) { return p.status; });
      row(T.rPlat, function (p) { return p.plat; });
      row(T.rOff, function (p) { return p.off ? T.yes : T.ns; });
      row(T.rAbout, function (p) { return p.sum; });
      row('', function (p) { var a = node('a', 'btn btn-outline btn-sm', T.more); a.href = p.href; return a; });
      tbl.appendChild(tb); body.textContent = ''; body.appendChild(tbl); dlg.showModal();
    });
    refresh();
  }

  /* ---------------- solution finder ---------------- */
  var SERV = {
    run: ['software-development', 'ict-support'], data: ['data-information', 'research-consulting'], research: ['research-consulting', 'data-information'],
    train: ['education-training', 'elearning'], inclusive: ['inclusive-education', 'education-training'], custom: ['software-development', 'ict-support'],
    learn: ['elearning', 'education-training'], finance: ['admin-support', 'software-development']
  };
  // product id: [audiences it suits, needs it meets]. Only released, pilot or on-request products that are meant for general use.
  var PROD = {
    'smart-school-app': [['school', 'family'], ['run', 'learn', 'train']], 'smart-school-cloud': [['school'], ['run']], 'lessonplan': [['school'], ['run', 'train']],
    'timetable': [['school'], ['run']], 'teacherdesk-pro': [['school'], ['run']], 'smart-school-kids': [['family', 'school'], ['learn']],
    'ubumenyi-bw-abana': [['family', 'school'], ['learn']], 'studentlearn': [['family'], ['learn']], 'kidsreads-rwanda': [['family', 'school'], ['learn']],
    'little-math-stars': [['family', 'school'], ['learn']], 'mindgym-mathematics': [['family', 'school'], ['learn']], 'amategeko': [['family', 'business'], ['learn']],
    'ikimina': [['community', 'ngo'], ['finance', 'run']], 'budgetwise': [['family', 'community'], ['finance']],
    'fmis': [['ngo', 'research', 'gov', 'business'], ['data', 'research', 'run']], 'umudugudu-connect': [['gov', 'community'], ['run', 'data']],
    'nightshift-manager': [['business'], ['run']]
  };
  var QS = [['q1', 'a', 'aud'], ['q2', 'n', 'need'], ['q3', 'c', 'net']];

  function initFinder() {
    var root = document.getElementById('finder'); if (!root) return;
    var ans = {}, step = 0, catalog = null;

    function serviceName(slug) {
      var a = $('nav.nav a[href$="' + slug + '.html"]'); if (!a) return slug;
      var c = a.cloneNode(true); $$('small', c).forEach(function (s) { s.remove(); }); return txt(c) || slug;
    }
    function loadCatalog() {
      if (catalog) return Promise.resolve(catalog);
      return fetch('products.html', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('x'); return r.text(); }).then(function (h) {
        var doc = new DOMParser().parseFromString(h, 'text/html'); catalog = {};
        $$('.pcard', doc).forEach(function (c) { catalog[c.id] = card(c); }); return catalog;
      });
    }
    function recommend(cat) {
      var out = [];
      Object.keys(PROD).forEach(function (id, i) {
        var p = cat[id]; if (!p) return;
        var need = PROD[id][1].indexOf(ans.need) > -1; if (!need) return;
        var s = 3 + (PROD[id][0].indexOf(ans.aud) > -1 ? 2 : 0) + (ans.net === 'offline' && p.off ? 2 : 0);
        out.push({ p: p, s: s, i: i });
      });
      out.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
      return out.slice(0, 3).map(function (o) { return o.p; });
    }

    function question() {
      var q = QS[step]; root.textContent = '';
      var prog = node('div', 'fnd-progress'); prog.appendChild(node('span', null, fmt(T.step, { n: step + 1, t: 3 })));
      var bar = node('div', 'fnd-bar'), i = document.createElement('i'); i.style.width = Math.round((step + 1) / 3 * 100) + '%'; bar.appendChild(i); prog.appendChild(bar);
      var f = node('form'); f.addEventListener('submit', function (e) { e.preventDefault(); });
      var fs = node('fieldset'), lg = node('legend', null, T[q[0]]); lg.tabIndex = -1; fs.appendChild(lg);
      var opts = node('div', 'fnd-opts'), next = node('button', 'btn btn-primary', step === 2 ? T.see : T.next); next.type = 'button'; next.disabled = !ans[q[2]];
      Object.keys(T[q[1]]).forEach(function (k) {
        var lab = node('label', 'fnd-opt'), inp = document.createElement('input'); inp.type = 'radio'; inp.name = q[2]; inp.value = k; inp.checked = ans[q[2]] === k;
        inp.addEventListener('change', function () { ans[q[2]] = k; next.disabled = false; });
        lab.appendChild(inp); lab.appendChild(document.createElement('i')); lab.appendChild(node('span', null, T[q[1]][k])); opts.appendChild(lab);
      });
      fs.appendChild(opts); f.appendChild(fs);
      var nav = node('div', 'fnd-nav'), back = node('button', 'btn btn-outline', T.back); back.type = 'button'; back.disabled = step === 0;
      back.addEventListener('click', function () { step--; question(); });
      next.addEventListener('click', function () { if (!ans[q[2]]) return; step++; if (step < 3) question(); else results(); });
      nav.appendChild(back); nav.appendChild(next); f.appendChild(nav);
      root.appendChild(prog); root.appendChild(f); lg.focus({ preventScroll: true });
    }

    function results() {
      root.textContent = '';
      var box = node('div', 'fnd-res'), h = node('h2', null, T.rTitle); h.tabIndex = -1; box.appendChild(h);
      box.appendChild(node('p', 'fnd-note', T.rNote));
      box.appendChild(node('h3', null, T.rServ));
      var ul = node('ul', 'fnd-list');
      SERV[ans.need].forEach(function (s) { var li = node('li'), a = node('a', null, serviceName(s)); a.href = s + '.html'; li.appendChild(a); ul.appendChild(li); });
      box.appendChild(ul);
      box.appendChild(node('h3', null, T.rProd));
      var holder = node('div', 'fnd-prods'); box.appendChild(holder);

      var cta = node('div', 'fnd-cta');
      var c1 = node('a', 'btn btn-primary', T.cta); c1.href = 'request.html';
      var num = (window.EDUSMART && window.EDUSMART.phoneIntl) || '250782368555';
      var c2 = node('a', 'btn btn-outline', T.wa); c2.target = '_blank'; c2.rel = 'noopener';
      c2.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(fmt(T.waText, { a: T.a[ans.aud], b: T.n[ans.need], c: T.c[ans.net] }));
      var c3 = node('a', 'btn btn-outline', T.all); c3.href = 'products.html';
      var again = node('button', 'btn btn-outline', T.again); again.type = 'button';
      again.addEventListener('click', function () { ans = {}; step = 0; question(); });
      [c1, c2, c3, again].forEach(function (b) { cta.appendChild(b); }); box.appendChild(cta);
      root.appendChild(box); h.focus({ preventScroll: true });

      loadCatalog().then(function (cat) {
        var list = recommend(cat);
        if (!list.length) { holder.appendChild(node('p', 'fnd-note', T.noProd)); return; }
        list.forEach(function (p) {
          var d = node('div', 'fnd-prod');
          if (p.logo) { var im = node('img'); im.src = p.logo; im.alt = ''; im.width = 56; im.height = 56; d.appendChild(im); }
          var b = node('div'), t = node('h3'), a = node('a', null, p.name); a.href = p.href; t.appendChild(a); b.appendChild(t);
          b.appendChild(node('p', null, p.sum));
          var m = node('div', 'fnd-meta'); [p.status, p.plat].forEach(function (v) { if (v) m.appendChild(node('span', null, v)); }); b.appendChild(m);
          d.appendChild(b); holder.appendChild(d);
        });
      }).catch(function () { holder.appendChild(node('p', 'fnd-note', T.prodFail)); });
    }
    question();
  }

  function run() { initCompare(); initFinder(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
