/* radio.js: the radio of the car: music that the learner brings, and stations of data/radio.json. Music files stay on this device (IndexedDB);
   nothing is sent anywhere. A station is only contacted when the learner presses it. The examiner's voice always comes first: the radio goes down.
     Radio.show(box, A)     draws the panel in box; A gives the text in the language of the app
     Radio.hold(on)         the drive is paused      Radio.duck(on)  somebody speaks      Radio.off()  the drive is over
     Radio.ready(A)         the songs and stations are fetched, for the touch screen of the car (headunit.js), which uses the same player:
     Radio.state()  Radio.tab('music' | 'air')  Radio.pick(i)  Radio.go()  Radio.step(1 | -1)  Radio.volume(0 to 1)  Radio.mute(on)
     Radio.now()            what plays, for the screen of the car, or '' */
(function () {
  'use strict';
  var KEY = 'amg-radio', MAX = 80 * 1048576, au = null, list = null, stations = [], cur = null, url = null, vol = 0.6, want = false, held = false, low = false, box = null, A = null, say = '', soft = null, db = null, tab = 'music', loading = null, bad = 0, mute = false;
  try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.vol >= 0 && o.vol <= 1) vol = o.vol; if (o.tab === 'air') tab = 'air'; } catch (e) { /* the usual volume */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify({ vol: vol, tab: tab })); } catch (e) { /* full: only for now */ } }
  var W = {
    radio: ['Radiyo', 'Radio', 'Radio'], music: ['Umuziki wanjye', 'My music', 'Ma musique'], air: ['Amaradiyo', 'Stations', 'Stations'], add: ['Ongeraho umuziki', 'Add music', 'Ajouter de la musique'], play: ['Cuza', 'Play', 'Lire'], stop: ['Hagarika', 'Pause', 'Pause'], next: ['Ikurikira', 'Next', 'Suivant'], prev: ['Ibanza', 'Previous', 'Précédent'], vol: ['Ijwi', 'Volume', 'Volume'], del: ['Siba', 'Remove', 'Retirer'], close: ['Funga', 'Close', 'Fermer'],
    none: ['Nta muziki urimo. Hitamo indirimbo ziri kuri iki gikoresho.', 'No music yet. Choose songs from this device.', 'Pas encore de musique. Choisissez des titres sur cet appareil.'], here: ['Indirimbo ziguma kuri iki gikoresho gusa.', 'The songs stay on this device only.', 'Les titres restent sur cet appareil.'], net: ['Radiyo ikenera interineti: hafi MB 1 ku munota.', 'Stations need the internet: about 1 MB a minute.', 'Les stations demandent internet : environ 1 Mo par minute.'],
    fail: ['Ntibishoboye gucurangwa.', 'This cannot be played.', 'Lecture impossible.'], full: ['Umwanya wabaye muto: indirimbo iraguma kugeza ufunze porogaramu.', 'Too little space: the song stays until you close the app.', 'Espace insuffisant : le titre reste jusqu’à la fermeture.'], big: ['Dosiye nini cyane (ntirenza MB 80).', 'The file is too big (80 MB at most).', 'Fichier trop lourd (80 Mo maximum).'], wait: ['Irafunguka…', 'Connecting…', 'Connexion…']
  };
  function L(k) { return A ? A(W[k]) : ''; }
  /* ---- the songs on the device ---- */
  function store() { return db || (db = new Promise(function (ok, no) { var r = indexedDB.open('amg-radio', 1); r.onupgradeneeded = function () { r.result.createObjectStore('songs', { keyPath: 'id' }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; r.onblocked = no; })); }
  function ask(mode, f) { return store().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { no(t.error); }; }); }); }
  function load() {
    return loading || (loading = Promise.all([ask('readonly', function (s) { return s.getAll(); }).catch(function () { return []; }), fetch(window.AMG_DATA ? window.AMG_DATA('radio') : 'data/radio.json').then(function (r) { return r.json(); }).catch(function () { return {}; })]).then(function (r) { list = (r[0] || []).sort(function (a, b) { return a.at - b.at; }); stations = (r[1].stations || []).map(function (q) { return Object.assign({ air: 1 }, q); }); if (!stations.length) tab = 'music'; draw(); }));
  }
  function add(files) {
    var n = 0, job = load(); [].forEach.call(files || [], function (f) {
      job = job.then(function () { if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i.test(f.name)) { say = f.name + ': ' + L('fail'); return; } if (f.size > MAX) { say = L('big'); return; }
        var q = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), at: Date.now() + n++, t: f.name.replace(/\.\w{2,5}$/, '').replace(/_+/g, ' ').slice(0, 90), blob: f }; list.push(q); return ask('readwrite', function (s) { s.put(q); }).catch(function () { say = L('full'); }); });
    }); say = ''; return job.then(function () { draw(); });
  }
  function drop(q) { if (cur === q) { stop(); cur = null; } list.splice(list.indexOf(q), 1); ask('readwrite', function (s) { s.delete(q.id); }).catch(function () { }); draw(); }
  /* ---- the sound ---- */
  function box_() {
    if (au) return au; au = new Audio(); au.preload = 'none'; au.volume = 0.5; soft = au.volume === 0.5;                  /* phones by Apple keep the volume to their own buttons: there the radio is silent while somebody speaks */
    au.addEventListener('ended', function () { if (cur && !cur.air) step(1); }); au.addEventListener('playing', function () { bad = 0; if (say === L('wait')) say = ''; draw(); }); au.addEventListener('pause', draw);
    au.addEventListener('error', function () { if (!cur || !want) return; say = cur.t + ': ' + L('fail'); if (!cur.air && list.length > 1 && ++bad < list.length) step(1, 1); else { want = false; draw(); } }); return au;
  }
  function loud() { if (!au) return; if (soft) { au.volume = vol * (low ? 0.22 : 1); au.muted = mute; } else au.muted = low || mute; }
  function free() { if (url) URL.revokeObjectURL(url); url = null; }
  function run() { if (!cur || !want || held) return; var p = au.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') { want = false; draw(); } }); }
  function play(q, quiet) { box_(); if (!quiet) say = q.air ? L('wait') : ''; if (cur !== q || q.air) { au.pause(); free(); cur = q; au.src = q.air ? q.url : (url = URL.createObjectURL(q.blob)); } want = true; loud(); run(); draw(); }
  function stop() { want = false; if (au) { au.pause(); if (cur && cur.air) { au.removeAttribute('src'); au.load(); } } say = ''; draw(); }
  function step(d, quiet) { var l = cur && cur.air || !cur && tab === 'air' ? stations : list || []; if (!l.length) return; play(l[(Math.max(0, l.indexOf(cur)) + (cur ? d : 0) + l.length) % l.length], quiet); }
  /* ---- the panel ---- */
  var IC = { play: 'M7 4.500v15l12-7.500z', stop: 'M6.500 5h4v14h-4zm7 0h4v14h-4z', next: 'M5 5v14l9-7zm10 0h3v14h-3z', prev: 'M19 5v14l-9-7zM6 5h3v14H6z', x: 'M6.400 5 12 10.600 17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400L12 13.400 6.400 19 5 17.600 10.600 12 5 6.400z', add: 'M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z' };
  function ic(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' + IC[k] + '"/></svg>'; }
  function btn(k, r, label, i, c) { return '<button type="button" data-r="' + r + '"' + (i != null ? ' data-i="' + i + '"' : '') + ' class="' + (c || '') + '" aria-label="' + label + '" title="' + label + '">' + ic(k) + '</button>'; }
  function draw() {
    if (!box || box.hidden || !A) return; var l = tab === 'air' ? stations : list || [], foc = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset : null, fr = foc && foc.r, fi = foc && foc.i, top = box.querySelector('ul'), y = top ? top.scrollTop : 0;
    box.innerHTML = '<div class="rd-top"><b>' + L('radio') + '</b>' + (stations.length ? '<span class="rd-tabs">' + ['music', 'air'].map(function (k) { return '<button type="button" data-r="' + k + '" aria-pressed="' + (tab === k) + '">' + L(k) + '</button>'; }).join('') + '</span>' : '') + btn('x', 'close', L('close')) + '</div><p class="rd-now" role="status"></p>' +
      '<div class="rd-keys">' + btn('prev', 'prev', L('prev')) + btn(want ? 'stop' : 'play', 'go', L(want ? 'stop' : 'play'), null, 'is-go') + btn('next', 'next', L('next')) + (soft === false ? '' : '<input type="range" min="0" max="100" step="5" value="' + Math.round(vol * 100) + '" aria-label="' + L('vol') + '"/>') + '</div><ul></ul>' +
      (tab === 'music' ? '<label class="rd-add">' + ic('add') + '<span>' + L('add') + '</span><input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac" multiple/></label>' : '') + '<small>' + L(tab === 'air' ? 'net' : l.length ? 'here' : 'none') + '</small>';
    box.querySelector('.rd-now').textContent = say || (cur ? cur.t : ''); var u = box.querySelector('ul'); u.hidden = !l.length;
    l.forEach(function (q, i) { var e = document.createElement('li'); e.innerHTML = '<button type="button" data-r="song" data-i="' + i + '" class="' + (q === cur ? 'is-on' : '') + '"><span></span></button>' + (q.air ? '' : btn('x', 'del', L('del'), i)); e.querySelector('span').textContent = q.t; if (q.of) { var s = document.createElement('small'); s.textContent = q.of; e.querySelector('button').appendChild(s); } u.appendChild(e); }); u.scrollTop = y;
    if (fr) { var b = box.querySelector('[data-r="' + fr + '"]' + (fi != null ? '[data-i="' + fi + '"]' : '')); if (b) b.focus({ preventScroll: true }); }
  }
  function go() { if (want) stop(); else if (cur) play(cur); else step(0); }
  function volume(v) { vol = Math.max(0, Math.min(1, v)); if (vol) mute = false; loud(); keep(); draw(); }
  function state() { return { on: want, cur: cur, tab: tab, say: say, vol: vol, mute: mute, loading: want && say === L('wait'), stations: stations, songs: list || [], own: soft === false }; }
  function tap(e) {
    var b = e.target.closest('button'); if (!b) return; var r = b.dataset.r, l = tab === 'air' ? stations : list || [], q = l[+b.dataset.i];
    if (r === 'close') { box.hidden = true; if (box.gone) box.gone(); } else if (r === 'music' || r === 'air') { tab = r; keep(); draw(); } else if (r === 'go') go(); else if (r === 'next') step(1); else if (r === 'prev') step(-1); else if (r === 'song' && q) play(q); else if (r === 'del' && q) drop(q);
  }
  function show(el, tr) {
    A = tr; if (box !== el) { box = el; ['pointerdown', 'pointerup', 'touchstart', 'mousedown'].forEach(function (k) { el.addEventListener(k, function (e) { e.stopPropagation(); }); }); el.addEventListener('click', function (e) { e.stopPropagation(); tap(e); });
      el.addEventListener('input', function (e) { if (e.target.type === 'range') { vol = e.target.value / 100; if (vol) mute = false; loud(); keep(); } }); el.addEventListener('change', function (e) { if (e.target.type === 'file') add(e.target.files); }); }
    draw(); return load();
  }
  window.Radio = { show: show, ready: function (tr) { A = tr; return load(); }, state: state, go: go, step: function (d) { step(d); }, volume: volume, mute: function (on) { mute = on == null ? !mute : !!on; loud(); }, tab: function (k) { if (k === 'music' || k === 'air' && stations.length) { tab = k; keep(); draw(); } }, pick: function (i) { var l = tab === 'air' ? stations : list || []; if (l[i]) play(l[i]); }, hold: function (on) { held = !!on; if (!au) return; if (held) au.pause(); else { if (cur && cur.air && want) au.src = cur.url; run(); } }, duck: function (on) { low = !!on; loud(); }, off: function () { stop(); held = low = mute = false; free(); cur = null; box = null; }, now: function () { return want && cur ? cur.t : ''; }, name: function () { return W.radio; }, add: add, probe: function () { return { au: au, list: list, cur: cur, want: want, stations: stations, vol: vol, low: low }; } };
})();
