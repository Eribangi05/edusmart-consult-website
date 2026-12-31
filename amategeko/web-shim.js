/* Browser replacement for the Electron bridge (window.api) used by the Windows app.
   The site ships a small part of the content. The full content is fetched from the Smart School Cloud server and kept in this
   browser, so the app then also works without a connection. Since 2026-12-30 it is free for everyone, until the server says
   otherwise (AMG_FREE_ACCESS=off there): then a code from EduSmart Consult is needed again and the unlock button comes back. */
(function () {
  'use strict';
  var CLOUD = 'https://smart-school-cloud-sync-y8bj.onrender.com';
  window.AMG_PLATFORM = 'web';
  var SCRIPT = document.currentScript && document.currentScript.src;
  var BASE = SCRIPT ? new URL('.', SCRIPT).href : './';
  /* the texts carry the same build id as the scripts, so that new scripts never meet the texts of an older version still kept on the device */
  var BUILD = (/[?&]v=(\w+)/.exec(SCRIPT || '') || [])[1];
  window.AMG_DATA = function (n) { return BASE + 'data/' + n + '.json' + (BUILD ? '?v=' + BUILD : ''); };
  var NAMES = ['questions', 'signs', 'glossary', 'lessons', 'gazette'];

  // ---- storage that never throws (private windows and blocked storage fall back to memory)
  var mem = {};
  function ls(k, v) {
    try {
      if (v === undefined) return mem[k] != null ? mem[k] : localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      delete mem[k]; return true;
    } catch (e) { if (v === undefined) return mem[k] == null ? null : mem[k]; if (v === null) delete mem[k]; else mem[k] = v; return false; }   // false = kept only until the page closes
  }
  // for local testing only: on localhost the server address can be pointed at a local copy of the cloud server
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && ls('amg_cloud')) CLOUD = ls('amg_cloud');
  window.AMG_CLOUD_URL = CLOUD;
  function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function deviceId() {
    var d = ls('amg_dev');
    if (!d) { d = 'web-' + Math.random().toString(36).slice(2) + Date.now().toString(36); ls('amg_dev', d); }
    return d;
  }

  var state = { mode: 'sample', data: {}, meta: null, label: '', expires: null, notice: '', free: ls('amg_open_closed') !== '1', paid: false };      // paid: unlocked by a code or an account

  function unlockCall(code, have) {
    return fetch(CLOUD + '/v1/theory/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code, device: deviceId(), have: have || null }) })
      .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
  }
  function storeFull(code, j) {
    ls('amg_code', code);
    ls('amg_full', JSON.stringify({ version: j.version, bundle: j.bundle, label: j.label, expires: j.expires_at }));
  }

  function getJSON(name) { return fetch(window.AMG_DATA(name)).then(function (r) { if (!r.ok) throw new Error(name); return r.json(); }); }

  // ---- free access: the saved copy opens at once and is checked quietly; the first time we wait a few seconds, then start with what the site has
  function useOpen(o) { state.data = o.bundle; state.mode = 'full'; }
  function openAccess() {
    var saved = parse(ls('amg_open_full')); if (saved && saved.bundle && state.free) useOpen(saved); else saved = null;
    if (navigator.onLine === false) return null;
    var late = !!saved, ask = fetch(CLOUD + '/v1/theory/open' + (saved ? '?have=' + encodeURIComponent(saved.version) : '')).then(function (r) { return r.json(); }).then(function (j) {
      if (j.ok) {
        ls('amg_open_closed', null); state.free = true; if (!j.bundle) return;
        ls('amg_open_full', JSON.stringify({ version: j.version, bundle: j.bundle })); useOpen(j);
        if (late && window.__amgContent) window.__amgContent(); return;
      }
      if (j.error === 'closed') { ls('amg_open_full', null); ls('amg_open_closed', '1'); state.free = false; }      // the content already on the screen stays until the page is opened again
    }).catch(function () { /* offline or the server is waking up: tried again at the next visit */ });
    if (saved) return null;
    return Promise.race([ask, new Promise(function (go) { setTimeout(function () { late = true; go(); }, 5000); })]);
  }

  var ready = Promise.all(NAMES.concat(['meta']).map(getJSON)).then(function (all) {
    NAMES.forEach(function (n, i) { state.data[n] = all[i]; });
    state.meta = all[NAMES.length];
    if (state.meta && state.meta.bundledFull) { state.mode = 'full'; state.paid = true; state.label = 'Full version'; return; }   // the Android app carries the full content, so no code is needed
    var code = ls('amg_code'); var full = parse(ls('amg_full'));
    if (!code) {                                                                          // full content that came with a cloud account
      var acct = parse(ls('amg_acct_full'));
      if (acct && acct.bundle) { state.data = acct.bundle; state.mode = 'full'; state.paid = true; state.label = acct.label || ''; state.expires = acct.expires; return; }
      return openAccess();
    }
    if (full && full.bundle) {
      state.data = full.bundle; state.mode = 'full'; state.paid = true; state.label = full.label || ''; state.expires = full.expires;
      if (navigator.onLine) unlockCall(code, full.version).then(function (j) {          // quiet re-check: revoked codes stop working
        if (j.ok && j.bundle) storeFull(code, j);
        else if (!j.ok && (j.error === 'invalid_code' || j.error === 'code_expired')) { ls('amg_code', null); ls('amg_full', null); if (!state.free) ls('amg_notice', j.message || 'Your code is no longer valid.'); }
      }).catch(function () {});
      return;
    }
    return unlockCall(code, null).then(function (j) {                                     // code known but content not cached yet
      if (j.ok && j.bundle) { storeFull(code, j); state.data = j.bundle; state.mode = 'full'; state.paid = true; state.label = j.label || ''; state.expires = j.expires_at; }
      else if (!j.ok && (j.error === 'invalid_code' || j.error === 'code_expired' || j.error === 'code_used_up')) { ls('amg_code', null); state.notice = state.free ? '' : j.message || ''; }
    }).catch(function () { state.notice = 'You are offline, so the sample is shown. Connect once to load the full version again.'; }).then(function () { if (state.mode !== 'full') return openAccess(); });
  });

  // ---- file helpers used by backup, restore and school logo
  function download(name, content, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: type || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function pickFile(accept, asDataUrl) {
    return new Promise(function (resolve) {
      var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; document.body.appendChild(i);
      i.onchange = function () {
        var f = i.files && i.files[0]; i.remove(); if (!f) return resolve(null);
        if (asDataUrl && f.size > 2 * 1024 * 1024) return resolve({ error: 'too_big' });
        var fr = new FileReader(); fr.onload = function () { resolve({ result: fr.result }); }; fr.onerror = function () { resolve(null); };
        asDataUrl ? fr.readAsDataURL(f) : fr.readAsText(f);
      };
      i.click();
    });
  }

  window.api = {
    // A visitor is one learner on their own device, so a default school is filled in and the "register your school" step is skipped.
    getStore: function () { return Promise.resolve(parse(ls('amg_store')) || { school: { name: "Amategeko y'Umuhanda", location: '', contact: '' } }); },
    setStore: function (o) { return Promise.resolve(ls('amg_store', JSON.stringify(o))); },     // false when the browser could not save
    // one copy of the data as it was before a restore
    setUndo: function (o) { var ok = ls('amg_undo', o ? JSON.stringify(o) : null); if (!ok) { delete mem.amg_undo; } return Promise.resolve(ok); },
    getUndo: function () { return Promise.resolve(parse(ls('amg_undo'))); },
    canSetupOwner: function () { return state.paid; },         // teacher accounts still need a school code
    needsCode: function () { return !state.free; },
    openExternal: function (u) { window.open(u, '_blank', 'noopener'); return Promise.resolve(true); },
    loadQuestions: function () { return state.data.questions; },
    loadSigns: function () { return state.data.signs; },
    loadGlossary: function () { return state.data.glossary; },
    loadLessons: function () { return state.data.lessons; },
    loadGazette: function () { return state.data.gazette; },
    loadRegister: function () { return getJSON('register').catch(function () { return null; }); },
    gazetteIndex: function (n) { return fetch(BASE + 'assets/gazette/' + n + '.idx.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); },
    gazettePath: function (n) { return BASE + 'assets/gazette/' + n + '.pdf'; },
    assetPath: function () { return BASE + 'assets'; },
    // full content unlocked through a cloud account (no code needed on this device)
    applyAccountContent: function (j) {
      ls('amg_acct_full', JSON.stringify({ version: j.version, bundle: j.bundle, label: j.label, expires: j.expires_at }));
      if (!state.paid) setTimeout(function () { location.reload(); }, 400);
      return Promise.resolve(true);
    },
    clearAccountContent: function () { var had = !!ls('amg_acct_full'); ls('amg_acct_full', null); if (had && !ls('amg_code')) setTimeout(function () { location.reload(); }, 400); return Promise.resolve(true); },
    loadContentUpdate: function () { return Promise.resolve(null); },
    importContentUpdate: function () { return Promise.resolve({ ok: false }); },
    clearContentUpdate: function () { return Promise.resolve(true); },
    pickImage: function () { return pickFile('image/*', true).then(function (r) { return r && r.error ? r : (r ? { dataUrl: r.result } : null); }); },
    licenseInfo: function () { return Promise.resolve({ activated: true, machineId: 'WEB' }); },
    activate: function () { return Promise.resolve({ ok: true }); },
    saveText: function (o) { download(o.defaultName || 'amategeko.txt', o.content || '', /json/i.test(o.defaultName || '') ? 'application/json' : 'text/csv'); return Promise.resolve({ ok: true }); },
    openText: function () { return pickFile('.json,application/json', false).then(function (r) { return r ? { ok: true, content: r.result } : { ok: false, canceled: true }; }); },
    setFullscreen: function (on) {
      try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* not allowed here */ }
      return Promise.resolve(true);
    }
  };
  window.__amgReady = ready;

  // ---- works without internet after the first visit (sw.js keeps the app files; pictures and documents are kept once opened, or all at once from Settings)
  var canOffline = 'serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  if (canOffline) window.addEventListener('load', function () { navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE, updateViaCache: 'none' }).catch(function () {}); });
  /* the first visit after an update still runs beside the files of the old version. As soon as the new version is kept on the device the page
     opens once more by itself, but only when nothing has been pressed yet: never in the middle of a drive or a test */
  if (canOffline && navigator.serviceWorker.controller) (function () {
    var used = false, done = false; ['pointerdown', 'keydown', 'wheel', 'touchstart', 'gamepadconnected'].forEach(function (k) { window.addEventListener(k, function () { used = true; }, { capture: true, passive: true }); });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (used || done) return; done = true; location.reload(); });
  })();
  window.Offline = {
    available: canOffline && 'caches' in window,
    // saves every picture and document; tell(done, total) reports progress; resolves with the number that failed
    saveAll: function (tell) {
      return fetch(BASE + 'assets.json').then(function (r) { return r.json(); }).then(function (list) {
        return caches.open(list.cache).then(function (c) {
          var i = 0, done = 0, bad = 0;
          function next() {
            if (i >= list.files.length) return null;
            var u = BASE + list.files[i++];
            return c.match(u).then(function (hit) { return hit || c.add(u); }).catch(function () { bad++; }).then(function () { tell(++done, list.files.length); return next(); });
          }
          return Promise.all([next(), next(), next(), next()]).then(function () { return bad; });
        });
      });
    }
  };

  // ---- sample banner, unlock dialog and small-screen menu (added once the app has drawn itself)
  var CSS_ID = 'amg-web-ui';
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function lang() { try { var s = parse(ls('amg_store')); return (s && s.lang) || 'rw'; } catch (e) { return 'rw'; } }
  var T = {
    rw: { sample: 'Verisiyo y’ubuntu', unlock: 'Fungura byose', full: 'Verisiyo yuzuye', title: 'Fungura verisiyo yuzuye', intro: 'Injiza kode wahawe n’ishuri ryawe cyangwa na EduSmart Consult.', code: 'Kode', go: 'Fungura', bad: 'Kode ntiyemewe.', net: 'Nta murongo wa interineti. Ongera ugerageze.', get: 'Nta kode ufite? Tuvugishe', close: 'Funga', left: 'Ibibazo', of: 'kuri', menu: 'Menu', busy: 'Tegereza…', done: 'Byafunguwe!' },
    en: { sample: 'Free sample', unlock: 'Unlock full version', full: 'Full version', title: 'Unlock the full version', intro: 'Enter the code from your driving school or from EduSmart Consult.', code: 'Code', go: 'Unlock', bad: 'That code is not valid.', net: 'No internet connection. Try again.', get: 'No code? Contact us', close: 'Close', left: 'Questions', of: 'of', menu: 'Menu', busy: 'Please wait…', done: 'Unlocked!' },
    fr: { sample: 'Échantillon gratuit', unlock: 'Débloquer tout', full: 'Version complète', title: 'Débloquer la version complète', intro: 'Saisissez le code de votre auto-école ou d’EduSmart Consult.', code: 'Code', go: 'Débloquer', bad: 'Ce code n’est pas valide.', net: 'Pas de connexion. Réessayez.', get: 'Pas de code ? Contactez-nous', close: 'Fermer', left: 'Questions', of: 'sur', menu: 'Menu', busy: 'Patientez…', done: 'Débloqué !' }
  };
  function tt(k) { return (T[lang()] || T.en)[k]; }

  function openUnlock() {
    var old = document.getElementById('amgUnlock'); if (old) old.remove();
    var d = el('div', { id: 'amgUnlock', class: 'amg-overlay', role: 'dialog', 'aria-modal': 'true' },
      '<div class="amg-box"><h3>' + tt('title') + '</h3><p>' + tt('intro') + '</p>' +
      '<label>' + tt('code') + '<input id="amgCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AMG-XXXX-XXXX"></label>' +
      '<div id="amgErr" class="amg-err" aria-live="polite"></div>' +
      '<div class="amg-row"><button id="amgGo" class="amg-btn">' + tt('go') + '</button><button id="amgX" class="amg-btn amg-ghost">' + tt('close') + '</button></div>' +
      '<a class="amg-link" href="../contact.html">' + tt('get') + '</a></div>');
    document.body.appendChild(d);
    var inp = d.querySelector('#amgCode'), err = d.querySelector('#amgErr'), go = d.querySelector('#amgGo');
    inp.focus();
    d.querySelector('#amgX').onclick = function () { d.remove(); };
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    function run() {
      var code = inp.value.trim(); if (!code) return;
      err.textContent = ''; go.disabled = true; go.textContent = tt('busy');
      unlockCall(code, null).then(function (j) {
        if (j.ok && j.bundle) { storeFull(code, j); ls('amg_notice', null); go.textContent = tt('done'); setTimeout(function () { location.reload(); }, 500); }
        else { err.textContent = j.message || tt('bad'); go.disabled = false; go.textContent = tt('go'); }
      }).catch(function () { err.textContent = tt('net'); go.disabled = false; go.textContent = tt('go'); });
    }
    go.onclick = run; inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
  }

  function decorate() {
    if (!document.getElementById('app')) return;
    var right = document.querySelector('.topbar-right'), old = document.getElementById('amgChip'); if (state.free && old) old.remove();      // nothing to buy while access is free
    if (right && !state.free && !document.getElementById('amgChip')) {
      var chip = el('button', { id: 'amgChip', class: 'amg-chip ' + (state.mode === 'full' ? 'is-full' : 'is-sample'), type: 'button' });
      chip.textContent = state.mode === 'full' ? '✓ ' + tt('full') : '🔓 ' + tt('unlock');
      if (state.mode !== 'full') chip.onclick = openUnlock; else chip.title = state.label || '';
      right.insertBefore(chip, right.firstChild);
    }
    if (!document.querySelector('.amg-backdrop')) {
      var back = el('div', { class: 'amg-backdrop' }); back.onclick = function () { document.body.classList.remove('amg-nav-open'); }; document.body.appendChild(back);
    }
  }
  function refreshChip() { var c = document.getElementById('amgChip'), t = state.mode === 'full' ? '✓ ' + tt('full') : '🔓 ' + tt('unlock'); if (c && c.textContent !== t) c.textContent = t; }

  function showNotice() {
    var n = ls('amg_notice') || state.notice; if (!n) return;
    ls('amg_notice', null);
    var b = el('div', { class: 'amg-notice' }, '<span></span><button type="button" aria-label="x">×</button>'); b.firstChild.textContent = n;
    b.lastChild.onclick = function () { b.remove(); }; document.body.appendChild(b);
  }

  // ---- errors are shown, not swallowed: a visitor (or we) can then see what went wrong
  function showFail(msg) {
    if (!msg || /ResizeObserver|Script error/i.test(String(msg))) return;
    var b = document.getElementById('amgFail');
    if (!b) { b = el('div', { id: 'amgFail', class: 'amg-notice amg-fail' }, '<span></span><button type="button" aria-label="x">×</button>'); b.lastChild.onclick = function () { b.remove(); }; document.body.appendChild(b); }
    b.firstChild.textContent = 'Problem: ' + String(msg).slice(0, 200) + '. Reload the page. If it continues, tell EduSmart Consult what this message says.';
  }
  window.addEventListener('error', function (e) { showFail(e.message); });
  window.addEventListener('unhandledrejection', function (e) { showFail(e.reason && e.reason.message ? e.reason.message : e.reason); });

  window.__amgAfterStart = function () {
    var app = document.getElementById('app'); if (!app) return;
    var busy = false, pending = false;
    // setTimeout, not requestAnimationFrame: rAF is tied to painting and can stop firing while the tab is in the
    // background (a visitor switches apps, then comes back), which would leave "pending" stuck forever and silently
    // stop the app's icons and top-bar chip from ever updating again.
    var obs = new MutationObserver(function () {
      if (busy || pending) return; pending = true;               // one pass per batch, and our own edits are never observed
      setTimeout(function () {
        pending = false; busy = true; obs.disconnect();
        try { decorate(); refreshChip(); if (window.__amgIcons) window.__amgIcons.upgrade(document.body); } catch (e) { /* cosmetic only */ }
        obs.observe(app, { childList: true, subtree: true }); busy = false;
      }, 0);
    });
    try { decorate(); showNotice(); if (window.__amgIcons) window.__amgIcons.upgrade(document.body); } catch (e) { /* cosmetic only */ }
    obs.observe(app, { childList: true, subtree: true });
  };
})();
