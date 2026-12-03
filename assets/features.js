/* Upgrade wave v2: quote wizard, download centre, resources hub, live status, ask-a-question assistant, update and offline notices,
   remembered language. Plain ES5 like the rest of the site. Every part is a no-op on pages that do not contain its markup. */
(function () {
  'use strict';
  var C = window.EDUSMART || {}, ROOT = window.EDU_ROOT || '', L = window.EDU_LANG || 'en';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }

  var S = {
    en: { copy: 'Copy', copied: 'Copied', checking: 'Checking...', up: 'Operational', unk: 'Not checked from this browser', slow: 'Slow', waking: 'Waking up', down: 'Not reachable', allOk: 'All systems operational', someBad: 'Some services need attention', checkedAt: 'Checked at', reach: 'Online', unreach: 'Not reachable now',
      update: 'A new version of this site is available.', refresh: 'Refresh', offline: 'You are offline. Saved pages still work.', online: 'You are back online.', iosInstall: 'To install: tap Share, then Add to Home Screen.', ask: 'Ask a question',
      qNeed: 'Please choose at least one option.', qOrg: 'Please choose the type of organisation.', qContact: 'Please fill in your name, organisation and a valid email.', qConsent: 'Please tick the box to agree.', qFail: 'Your request could not be sent. Please email {email} or call {phone}.',
      sNeeds: 'Needs', sOrg: 'Organisation', sPeople: 'Users', sPlace: 'Place', sTime: 'Start', sBudget: 'Budget', sVia: 'Contact by', sCall: 'Call', sName: 'Name', sEmail: 'Email', next: 'Next', send: 'Send my request', sending: 'Sending...',
      results: '{n} results', one: '1 result', histNote: 'Last 30 days from the uptime monitor.', waText: 'Hello EduSmart Consult, I sent a quote request. Reference {ref}.', ics: 'Call with EduSmart Consult' },
    fr: { copy: 'Copier', copied: 'Copié', checking: 'Vérification...', up: 'En service', unk: 'Non vérifié depuis ce navigateur', slow: 'Lent', waking: 'Démarrage', down: 'Injoignable', allOk: 'Tous les systèmes fonctionnent', someBad: 'Certains services demandent de l\'attention', checkedAt: 'Vérifié à', reach: 'En ligne', unreach: 'Injoignable pour le moment',
      update: 'Une nouvelle version de ce site est disponible.', refresh: 'Actualiser', offline: 'Vous êtes hors ligne. Les pages enregistrées fonctionnent encore.', online: 'Vous êtes de nouveau en ligne.', iosInstall: 'Pour installer : touchez Partager, puis Sur l\'écran d\'accueil.', ask: 'Poser une question',
      qNeed: 'Veuillez choisir au moins une option.', qOrg: 'Veuillez choisir le type d\'organisation.', qContact: 'Veuillez indiquer votre nom, votre organisation et un e-mail valide.', qConsent: 'Veuillez cocher la case pour accepter.', qFail: 'La demande n\'a pas pu être envoyée. Écrivez-nous à {email} ou appelez le {phone}.',
      sNeeds: 'Besoins', sOrg: 'Organisation', sPeople: 'Utilisateurs', sPlace: 'Lieu', sTime: 'Début', sBudget: 'Budget', sVia: 'Contact par', sCall: 'Appel', sName: 'Nom', sEmail: 'E-mail', next: 'Suivant', send: 'Envoyer ma demande', sending: 'Envoi...',
      results: '{n} résultats', one: '1 résultat', histNote: '30 derniers jours, selon le moniteur de disponibilité.', waText: 'Bonjour EduSmart Consult, j\'ai envoyé une demande de devis. Référence {ref}.', ics: 'Appel avec EduSmart Consult' },
    rw: { copy: 'Gukoporora', copied: 'Byakoporowe', checking: 'Turi gusuzuma...', up: 'Irakora', unk: 'Ntisuzumwe kuri iyi navigateur', slow: 'Itinda', waking: 'Iri gukanguka', down: 'Ntiboneka', allOk: 'Serivisi zose zirakora', someBad: 'Zimwe serivisi zirasaba kwitabwaho', checkedAt: 'Byasuzumwe saa', reach: 'Iriho', unreach: 'Ntiboneka ubu',
      update: 'Hari verisiyo nshya y\'uru rubuga.', refresh: 'Ongera upakire', offline: 'Nta murongo wa interineti. Paji zibitswe zirakora.', online: 'Interineti yagarutse.', iosInstall: 'Gushyiraho: kanda Share, hanyuma Add to Home Screen.', ask: 'Baza ikibazo',
      qNeed: 'Hitamo nibura kimwe.', qOrg: 'Hitamo ubwoko bw\'ikigo.', qContact: 'Andika izina ryawe, ikigo n\'imeyili nyayo.', qConsent: 'Kanda ahabugenewe kugira ngo wemere.', qFail: 'Ubusabe ntibwoherejwe. Twandikire kuri {email} cyangwa uhamagare {phone}.',
      sNeeds: 'Ibyo mukeneye', sOrg: 'Ikigo', sPeople: 'Abakoresha', sPlace: 'Aho muri', sTime: 'Itangiriro', sBudget: 'Ingengo y\'imari', sVia: 'Uburyo bwo kubandikira', sCall: 'Guhamagara', sName: 'Izina', sEmail: 'Imeyili', next: 'Komeza', send: 'Ohereza ubusabe bwanjye', sending: 'Birimo koherezwa...',
      results: 'Ibisubizo {n}', one: 'Igisubizo 1', histNote: 'Iminsi 30 ishize, ivuye mu igenzura.', waText: 'Muraho EduSmart Consult, nohereje ubusabe bw\'igiciro. Nimero {ref}.', ics: 'Guhamagarana na EduSmart Consult' }
  };
  function t(k, v) { var s = (S[L] && S[L][k]) || S.en[k] || k; if (v) Object.keys(v).forEach(function (n) { s = s.replace('{' + n + '}', v[n]); }); return s; }
  function toast(msg, label, fn, keep) {
    var old = $('.f-toast'); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'f-toast'; d.setAttribute('role', 'status');
    var sp = document.createElement('span'); sp.textContent = msg; d.appendChild(sp);
    if (label) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', function () { d.remove(); if (fn) fn(); }); d.appendChild(b); }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', L === 'fr' ? 'Fermer' : L === 'rw' ? 'Funga' : 'Close'); x.addEventListener('click', function () { d.remove(); }); d.appendChild(x);
    document.body.appendChild(d); if (!keep) setTimeout(function () { if (d.parentNode) d.remove(); }, 6000);
  }
  function waUrl(text) { return 'https://wa.me/' + (C.phoneIntl || '250782368555') + '?text=' + encodeURIComponent(text); }

  // ---------------- copy buttons (demo logins, checksums)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.f-copy'); if (!b) return;
    var v = b.getAttribute('data-copy') || '';
    function ok() { b.classList.add('done'); b.textContent = t('copied'); setTimeout(function () { b.classList.remove('done'); b.textContent = t('copy'); }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok, function () {});
    else { var ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (x) {} ta.remove(); }
  });
  $$('.f-copy').forEach(function (b) { b.textContent = t('copy'); });

  // ---------------- remembered language: choosing EN, FR or RW once is kept for the next visit
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.lang-switch a'); if (a) store('edu-lang', a.getAttribute('hreflang') || 'en'); });
  try {
    var pref = store('edu-lang');
    if (document.documentElement.lang === 'en' && (pref === 'fr' || pref === 'rw') && !/[?&]lang=en/.test(location.search) && location.protocol.indexOf('http') === 0) {
      var alt = $('link[rel=alternate][hreflang=' + pref + ']');
      if (alt) location.replace(alt.getAttribute('href').replace(/^https?:\/\/[^/]+\//, location.pathname.replace(/[^/]*$/, '')) + location.hash);
    }
  } catch (e) {}

  // ---------------- update notice, online/offline notice, install button, offline page list
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    var had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (had) toast(t('update'), t('refresh'), function () { location.reload(); }, true); had = true; });
  }
  var wasOffline = false;
  window.addEventListener('offline', function () { wasOffline = true; toast(t('offline')); });
  window.addEventListener('online', function () { if (wasOffline) toast(t('online')); });
  var deferred = null, ins = $$('.js-install');
  window.addEventListener('beforeinstallprompt', function (e) { deferred = e; ins.forEach(function (b) { b.hidden = false; }); });
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
  if (ios) ins.forEach(function (b) { b.hidden = false; });
  ins.forEach(function (b) { b.addEventListener('click', function () { if (deferred) { deferred.prompt(); deferred = null; b.hidden = true; } else if (ios) toast(t('iosInstall')); }); });
  var offList = $('#offList');
  if (offList && window.caches) {
    caches.keys().then(function (ks) { return ks.length ? caches.open(ks[ks.length - 1]) : null; }).then(function (c) { return c ? c.keys() : []; }).then(function (rs) {
      var seen = {}, items = [];
      rs.forEach(function (r) { var p = new URL(r.url).pathname; if (!/\.html$|\/$/.test(p) || /offline\.html/.test(p) || seen[p]) return; seen[p] = 1; items.push(p); });
      if (!items.length) return;
      offList.innerHTML = '';
      items.sort().forEach(function (p) { var li = document.createElement('li'), a = document.createElement('a'); a.href = p; a.textContent = (p.split('/').pop() || 'index.html').replace(/\.html$/, '').replace(/-/g, ' ') || 'home'; li.appendChild(a); offList.appendChild(li); });
    }).catch(function () {});
  }

  // ---------------- demo centre: is the demo server answering?
  $$('[data-ping]').forEach(function (card) {
    var out = $('[data-live]', card), url = card.getAttribute('data-ping'); if (!out) return;
    out.textContent = t('checking');
    var ctl = window.AbortController ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 20000);
    fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctl && ctl.signal }).then(function () { out.className = 'f-live ok'; out.textContent = t('reach'); }).catch(function () { out.className = 'f-live bad'; out.textContent = t('waking'); });
  });

  // ---------------- quote wizard
  var qf = $('#quoteForm');
  if (qf) {
    var sets = $$('fieldset[data-step]', qf), cur = 0, KEY = 'edu-quote-draft';
    var back = $('#qBack'), next = $('#qNext'), send = $('#qSend'), bar = $('#qBar'), stepLis = $$('#qSteps li'), msg = $('#qMsg');
    var date = $('#qDate'); if (date) { var td = new Date(); date.min = td.getFullYear() + '-' + ('0' + (td.getMonth() + 1)).slice(-2) + '-' + ('0' + td.getDate()).slice(-2); }
    function vals() {
      var d = {}; $$('input,select,textarea', qf).forEach(function (el) {
        if (!el.name || el.name === 'website') return;
        if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
        d[el.name] = d[el.name] ? d[el.name] + ', ' + el.value : el.value;
      }); return d;
    }
    function save() { try { store(KEY, JSON.stringify({ v: vals(), s: cur })); } catch (e) {} }
    function restore() {
      var qs = new URLSearchParams(location.search), want = (qs.get('need') || '').toLowerCase();
      try {
        var sv = JSON.parse(store(KEY) || 'null');
        if (sv && sv.v) { $$('input,select,textarea', qf).forEach(function (el) { if (!el.name || el.name === 'website' || el.name === 'consent' || sv.v[el.name] == null) return; if (el.type === 'checkbox' || el.type === 'radio') el.checked = sv.v[el.name].split(', ').indexOf(el.value) > -1; else el.value = sv.v[el.name]; }); }
      } catch (e) {}
      if (want) $$('input[name=needs]', qf).forEach(function (el) { if (el.value.toLowerCase().indexOf(want) > -1) el.checked = true; });
    }
    function err(i, m) { var e = $('[data-err]', sets[i]); if (!e) return; e.hidden = !m; e.textContent = m || ''; }
    function valid(i) {
      var d = vals(); err(i, '');
      if (i === 0 && !d.needs) { err(i, t('qNeed')); return false; }
      if (i === 1 && !d.orgtype) { err(i, t('qOrg')); return false; }
      if (i === 3) {
        if (!d.name || !d.organisation || !d.email || !/^\S+@\S+\.\S+$/.test(d.email)) { err(i, t('qContact')); return false; }
        if (!d.consent) { err(i, t('qConsent')); return false; }
      }
      return true;
    }
    function summary() {
      var d = vals(), rows = [['sNeeds', d.needs], ['sOrg', d.orgtype], ['sPeople', d.size], ['sPlace', [d.place, d.country].filter(Boolean).join(', ')], ['sTime', d.timeline], ['sBudget', d.budget], ['sVia', d.contactvia], ['sCall', [d.calldate, d.calltime].filter(Boolean).join(' ')]];
      var box = $('#qSummary'); box.innerHTML = ''; var dl = document.createElement('dl');
      rows.forEach(function (r) { if (!r[1]) return; var a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = t(r[0]); b.textContent = r[1]; dl.appendChild(a); dl.appendChild(b); });
      box.appendChild(dl);
    }
    function show(i, focus) {
      cur = i; sets.forEach(function (s, n) { s.hidden = n !== i; });
      stepLis.forEach(function (li, n) { li.classList.toggle('on', n === i); li.classList.toggle('done', n < i); });
      bar.style.width = ((i + 1) / sets.length * 100) + '%';
      back.hidden = i === 0; next.hidden = i === sets.length - 1; send.hidden = i !== sets.length - 1;
      if (i === sets.length - 1) summary();
      if (focus) { var lg = $('legend', sets[i]); if (lg) { lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); } window.scrollTo({ top: Math.max(0, qf.getBoundingClientRect().top + window.scrollY - 140), behavior: 'smooth' }); }
      save();
    }
    restore(); show(0, false);
    next.addEventListener('click', function () { if (valid(cur)) show(cur + 1, true); });
    back.addEventListener('click', function () { show(cur - 1, true); });
    qf.addEventListener('input', save); qf.addEventListener('change', save);
    qf.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && cur < sets.length - 1) { e.preventDefault(); if (valid(cur)) show(cur + 1, true); } });
    function icsFile(d, ref) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.calldate || ''); if (!m) return null;
      var h = /Morning/.test(d.calltime || '') ? 9 : /Afternoon/.test(d.calltime || '') ? 14 : 10;
      var st = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], h - 2, 0, 0)), en = new Date(st.getTime() + 3600000);
      function f(x) { return x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
      return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EduSmart Consult//Quote//EN', 'BEGIN:VEVENT', 'UID:' + ref + '@edusmartconsult.rw', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(st), 'DTEND:' + f(en), 'SUMMARY:' + t('ics') + ' (' + ref + ')', 'DESCRIPTION:Requested time. We will confirm by ' + (d.contactvia || 'email') + '.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    }
    qf.addEventListener('submit', function (e) {
      e.preventDefault(); msg.className = 'msg'; msg.textContent = '';
      if (qf.elements.website && qf.elements.website.value) return;
      for (var i = 0; i < sets.length; i++) { if (!valid(i)) { show(i, true); return; } }
      var d = vals(), now = new Date();
      var ref = 'EDU-Q-' + now.getFullYear() + ('0' + (now.getMonth() + 1)).slice(-2) + ('0' + now.getDate()).slice(-2) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      d.reference = ref; d.category = 'Quote request';
      var text = Object.keys(d).map(function (k) { return k + ': ' + d[k]; }).join('\n');
      var payload = Object.assign({ _subject: '[Website] Quote ' + ref + ' | ' + d.organisation + (d.country ? ' (' + d.country + ')' : '') }, d);
      send.disabled = true; send.textContent = t('sending');
      function done() {
        store(KEY, null); qf.hidden = true; $('#qSteps').hidden = true; $('.f-bar').hidden = true;
        var box = $('#qDone'); box.classList.remove('hidden'); $('#qRef').textContent = ref;
        $('#qWa').href = waUrl(t('waText', { ref: ref }) + '\n' + text.split('\n').slice(0, 8).join('\n'));
        var ics = icsFile(d, ref), ib = $('#qIcs');
        if (ics && ib) { ib.hidden = false; ib.addEventListener('click', function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'edusmart-call.ics'; document.body.appendChild(a); a.click(); a.remove(); }); }
        box.focus(); window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.scrollY - 140), behavior: 'smooth' });
      }
      function fail() { send.disabled = false; send.textContent = t('send'); msg.className = 'msg err'; msg.textContent = t('qFail', { email: C.email || '', phone: C.phone || '' }); }
      if (window.EDU_STORE) window.EDU_STORE('quote', d, text);
      try { if (C.cloud && C.cloud.baseUrl) fetch(C.cloud.baseUrl + '/v1/public/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: d.name, email: d.email, organisation: d.organisation, message: text }), keepalive: true }).catch(function () {}); } catch (x) {}
      if (C.formEndpoint) fetch(C.formEndpoint, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(function (r) { if (!r.ok) throw new Error(); done(); }).catch(fail);
      else { location.href = 'mailto:' + (C.email || '') + '?subject=' + encodeURIComponent(payload._subject) + '&body=' + encodeURIComponent(text); done(); }
    });
  }

  // ---------------- download centre filters
  var dlGrid = $('#dlGrid');
  if (dlGrid) {
    var dq = $('#dlQ'), plat = 'all', cards = $$('.f-app', dlGrid);
    function dlRun() {
      var q = (dq.value || '').toLowerCase().trim(), n = 0;
      cards.forEach(function (c) {
        var okP = plat === 'all' || c.getAttribute('data-plat').split(' ').indexOf(plat) > -1, okQ = !q || c.getAttribute('data-text').indexOf(q) > -1, on = okP && okQ;
        c.hidden = !on; if (on) n++;
        $$('.f-file', c).forEach(function (f) { f.hidden = plat !== 'all' && f.getAttribute('data-plat') !== plat; });
      });
      $('#dlEmpty').classList.toggle('hidden', n > 0);
    }
    dq.addEventListener('input', dlRun);
    $$('#dlPlat .chip').forEach(function (b) { b.addEventListener('click', function () { plat = b.getAttribute('data-plat'); $$('#dlPlat .chip').forEach(function (x) { x.classList.toggle('on', x === b); }); dlRun(); }); });
    var h = (location.hash || '').slice(1); if (h) { var el = document.getElementById(h); if (el) el.scrollIntoView({ block: 'center' }); }
  }

  // ---------------- resources hub
  var resGrid = $('#resGrid');
  if (resGrid) {
    var rq = $('#resQ'), rt = $('#resTag'), rs = $('#resSort'), type = 'all', rc = $$('.f-res', resGrid);
    function resRun() {
      var q = (rq.value || '').toLowerCase().trim(), tag = rt.value, n = 0;
      rc.sort(function (a, b) { return rs.value === 'az' ? a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent) : (b.getAttribute('data-date') || '').localeCompare(a.getAttribute('data-date') || ''); }).forEach(function (c) { resGrid.appendChild(c); });
      rc.forEach(function (c) {
        var on = (type === 'all' || c.getAttribute('data-type') === type) && (!tag || c.getAttribute('data-tag') === tag) && (!q || c.getAttribute('data-text').indexOf(q) > -1);
        c.hidden = !on; if (on) n++;
      });
      $('#resCount').textContent = n === 1 ? t('one') : t('results', { n: n }); $('#resEmpty').classList.toggle('hidden', n > 0);
    }
    [rq, rt, rs].forEach(function (x) { x.addEventListener('input', resRun); x.addEventListener('change', resRun); });
    $$('#resType .chip').forEach(function (b) { b.addEventListener('click', function () { type = b.getAttribute('data-type'); $$('#resType .chip').forEach(function (x) { x.classList.toggle('on', x === b); }); resRun(); }); });
    var qp = new URLSearchParams(location.search); if (qp.get('q')) rq.value = qp.get('q');
    resRun();
  }

  // ---------------- live status
  var stList = $('#stList');
  if (stList) {
    var svcs = []; try { svcs = JSON.parse(stList.getAttribute('data-services')); } catch (e) {}
    var res = {};
    var known = {};
    function paint(id, cls, label, ms) {
      var li = $('li[data-id=' + id + ']', stList); if (!li) return;
      if (cls === 'unk' && known[id]) { cls = known[id].up ? 'ok' : 'bad'; label = known[id].up ? t('up') : t('down'); ms = known[id].ms; }
      res[id] = cls;
      $('.f-dot', li).className = 'f-dot s ' + cls; $('.f-state', li).textContent = label; $('.f-ms', li).textContent = ms ? ms + ' ms' : '';
      var vals = Object.keys(res).map(function (k) { return res[k]; }), bad = vals.filter(function (v) { return v === 'bad'; }).length, pend = svcs.length - vals.length, warn = vals.filter(function (v) { return v === 'warn'; }).length;
      var dot = $('#stDot'), head = $('#stHead'), sub = $('#stSub');
      dot.className = 'f-dot ' + (bad ? 'bad' : warn ? 'warn' : pend ? '' : 'ok');
      head.textContent = pend ? t('checking') : (bad ? t('someBad') : t('allOk'));
      sub.textContent = t('checkedAt') + ' ' + new Date().toLocaleTimeString();
    }
    function timed(p, id, slowAfter, wake, ext) {
      var t0 = Date.now();
      return p.then(function (ok) { var ms = Date.now() - t0; if (!ok) paint(id, 'bad', t('down'), 0); else if (ms > slowAfter) paint(id, 'warn', wake ? t('waking') : t('slow'), ms); else paint(id, 'ok', t('up'), ms); }).catch(function () { var fast = Date.now() - t0 < 2500; if (ext && fast) paint(id, 'unk', t('unk'), 0); else paint(id, 'bad', t('down'), 0); });
    }
    function wait(ms) { if (!window.AbortController) return {}; var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return { signal: c.signal }; }
    function runAll() {
      res = {}; svcs.forEach(function (s) { var li = $('li[data-id=' + s.id + ']', stList); $('.f-dot', li).className = 'f-dot s'; $('.f-state', li).textContent = t('checking'); $('.f-ms', li).textContent = ''; });
      $('#stDot').className = 'f-dot'; $('#stHead').textContent = t('checking');
      svcs.forEach(function (s) {
        if (s.kind === 'same') timed(fetch(ROOT + s.url, Object.assign({ cache: 'no-store' }, wait(15000))).then(function (r) { return r.ok; }), s.id, 3000);
        else if (s.kind === 'cors') timed(fetch(s.url, Object.assign({ cache: 'no-store' }, wait(70000))).then(function (r) { return r.ok; }), s.id, 8000, true, true);
        else if (s.kind === 'ping') timed(fetch(s.url, Object.assign({ mode: 'no-cors', cache: 'no-store' }, wait(s.slow ? 70000 : 20000))).then(function () { return true; }), s.id, s.slow ? 8000 : 4000, !!s.slow, true);
        else if (s.kind === 'cloud') {
          var b = C.cloud && C.cloud.baseUrl; if (!b) { paint(s.id, 'warn', t('slow'), 0); return; }
          timed(fetch(b + '/v1/public/status', Object.assign({ cache: 'no-store' }, wait(70000))).then(function (r) { return r.json().then(function (j) { return r.ok && j.ok; }); }), s.id, 8000, true);
        }
      });
    }
    $('#stAgain').addEventListener('click', runAll); runAll();
    fetch(ROOT + 'assets/data/status-history.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (h) {
      svcs.forEach(function (s) { var l = h.services && h.services[s.id] && h.services[s.id].last; if (l && Date.now() - Date.parse(l.t) < 900000) { known[s.id] = l; if (res[s.id] === undefined || $('li[data-id=' + s.id + '] .f-state', stList).textContent === t('unk')) paint(s.id, 'unk', t('unk'), 0); } });
      var days = []; for (var i = 29; i >= 0; i--) { var d = new Date(Date.now() - i * 86400000); days.push(d.toISOString().slice(0, 10)); }
      svcs.forEach(function (s) {
        var li = $('li[data-id=' + s.id + ']', stList), box = $('.f-hist', li), hs = h.services && h.services[s.id] && h.services[s.id].days || {};
        box.innerHTML = ''; days.forEach(function (day) { var x = hs[day], i = document.createElement('i'); if (x && x.n) { var p = x.ok / x.n; i.className = p >= 0.99 ? 'ok' : p >= 0.9 ? 'warn' : 'bad'; i.title = day + ': ' + Math.round(p * 100) + '%'; } else i.title = day; box.appendChild(i); });
      });
      $('#stHistNote').textContent = t('histNote');
    }).catch(function () { $$('.f-hist', stList).forEach(function (b) { b.hidden = true; }); });
  }

  // ---------------- assistant: answers from a small question list, then hands over to a person on WhatsApp
  (function () {
    if (/\/(editor|search|404|offline)\.html$/.test(location.pathname)) return;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'f-ask'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/></svg><span></span>';
    $('span', btn).textContent = t('ask'); document.body.appendChild(btn);
    var panel = null, data = null, log, input, human, lastQ = '';
    function add(cls, text, link) {
      var m = document.createElement('div'); m.className = 'f-msg ' + cls; m.textContent = text;
      if (link) { m.appendChild(document.createElement('br')); var a = document.createElement('a'); a.href = link; a.textContent = (data.ui[L] || data.ui.en).more + ' →'; m.appendChild(a); }
      log.appendChild(m); log.scrollTop = log.scrollHeight;
    }
    function ui() { return data.ui[L] || data.ui.en; }
    function words(s) { return (s || '').toLowerCase().replace(/[^a-z0-9à-ÿ' ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; }); }
    function answer(item) { add('bot', item.a[L] || item.a.en, ROOT + item.link); }
    function ask(q) {
      lastQ = q; add('me', q); human.href = waUrl(ui().wa + q);
      var ws = words(q), best = null, bs = 0;
      data.items.forEach(function (it) {
        var hay = ' ' + words(it.kw + ' ' + (it.q[L] || '') + ' ' + (it.q.en || '') + ' ' + (it.a[L] || '')).join(' ') + ' ', sc = 0;
        ws.forEach(function (w) { if (hay.indexOf(' ' + w) > -1) sc += (it.kw.indexOf(w) > -1 ? 2 : 1); });
        if (sc > bs) { bs = sc; best = it; }
      });
      setTimeout(function () { if (best && bs >= 2) answer(best); else add('bot', ui().none); }, 250);
    }
    function build() {
      panel = document.createElement('div'); panel.className = 'f-chat'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', ui().title);
      panel.innerHTML = '<header><span></span><button type="button" aria-label=""></button></header><div class="f-log" aria-live="polite"></div><div class="f-chips"></div><form><input type="text" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit"></button></form><a class="f-human" target="_blank" rel="noopener"></a>';
      $('header span', panel).textContent = ui().title; var cb = $('header button', panel); cb.textContent = '×'; cb.setAttribute('aria-label', ui().close);
      log = $('.f-log', panel); input = $('input', panel); input.placeholder = ui().ph; input.setAttribute('aria-label', ui().ph); $('form button', panel).textContent = ui().send;
      human = $('.f-human', panel); human.textContent = ui().human; human.href = waUrl(ui().wa);
      var chips = $('.f-chips', panel); data.items.slice(0, 6).forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.textContent = it.q[L] || it.q.en; b.addEventListener('click', function () { lastQ = it.q[L] || it.q.en; add('me', lastQ); human.href = waUrl(ui().wa + lastQ); setTimeout(function () { answer(it); }, 200); }); chips.appendChild(b); });
      cb.addEventListener('click', close);
      $('form', panel).addEventListener('submit', function (e) { e.preventDefault(); var q = input.value.trim(); if (!q) return; input.value = ''; ask(q); });
      panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      document.body.appendChild(panel); add('bot', ui().hello);
    }
    function open() {
      function go() { if (!panel) build(); panel.classList.add('open'); btn.hidden = true; btn.setAttribute('aria-expanded', 'true'); setTimeout(function () { input.focus(); }, 50); }
      if (data) return go();
      fetch(ROOT + 'assets/faq.json').then(function (r) { return r.json(); }).then(function (j) { data = j; go(); }).catch(function () { location.href = waUrl('Hello EduSmart Consult'); });
    }
    function close() { panel.classList.remove('open'); btn.hidden = false; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    btn.addEventListener('click', open);
  })();
})();
