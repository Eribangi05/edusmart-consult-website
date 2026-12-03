/* Smart School Kids: the screens (welcome, home map, zones, stickers, parents) and start-up. */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  var GICON = { balloon: '🎈', traceL: '✏️', feed: '🍎', count: '🔢', more: '⚖️', path: '🔗', traceN: '✍️', sorter: '🧩', splash: '🎨', pattern: '🚂', animals: '🐘', memory: '🃏', paint: '🖌️', piano: '🎹' };
  function gicon(g) { var d = K.GAMES[g]; return (d && d.e) || GICON[g] || '🎮'; }
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; var b = $('#installBtn'); if (b) b.hidden = false; });

  function app() { return $('#app'); }
  function stars(n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += '<span class="' + (i < n ? 'on' : '') + '">★</span>'; return s; }
  function zoneStars(z) { var n = 0; z.games.forEach(function (g) { n += K.S.stars[g] || 0; }); return n; }

  function topbar(back) {
    var langs = ['en', 'fr', 'rw'].map(function (l) { return '<button class="lg' + (K.lang() === l ? ' on' : '') + '" data-lang="' + l + '" aria-pressed="' + (K.lang() === l) + '">' + l.toUpperCase() + '</button>'; }).join('');
    return '<header class="topbar">' + (back ? '<button class="round-btn" data-go="home" aria-label="' + K.esc(K.t('home')) + '">🏠</button>' : '<div class="me"><img class="brandlogo" src="icons/logo-96.webp" alt="" width="52" height="52"><span class="av">' + K.S.avatar + '</span><b>' + K.esc(K.S.name || K.t('friend')) + '</b></div>') +
      '<div class="spacer"></div><div class="total" aria-label="' + K.totalStars() + ' ' + K.esc(K.t('stars')) + '">★ ' + K.totalStars() + '</div><div class="langs" role="group" aria-label="' + K.esc(K.t('language')) + '">' + langs + '</div>' +
      '<button class="round-btn" data-act="mute" aria-label="' + K.esc(K.t('sound')) + '">' + (K.S.sound ? '🔊' : '🔇') + '</button><button class="round-btn" data-go="parents" aria-label="' + K.esc(K.t('parents')) + '">⚙️</button></header>';
  }
  function decor() {
    return '<div class="decor" aria-hidden="true"><div class="sun">' + K.sun(110) + '</div><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i><span class="bird b1">🕊️</span><span class="bird b2">🦋</span><span class="bal bl1">🎈</span><span class="bal bl2">🎈</span></div>';
  }
  function setScreen(cls, html, zone) {
    var a = app(); a.className = 'screen ' + cls; if (zone) { a.style.setProperty('--zc', zone.color); a.style.setProperty('--zd', zone.dark); } else { a.style.removeProperty('--zc'); a.style.removeProperty('--zd'); }
    a.innerHTML = html; window.scrollTo(0, 0);
  }

  /* ----- welcome (first visit) ----- */
  function welcome() {
    var cls = K.S.cls, av = K.S.avatar;
    setScreen('welcome-screen',
      decor() + '<div class="welcome"><div class="langs center" role="group">' + ['en', 'fr', 'rw'].map(function (l) { return '<button class="lg' + (K.lang() === l ? ' on' : '') + '" data-lang="' + l + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div>' +
      '<div class="hero-kiki">' + K.kikiBox(130, 'cheer') + '<div class="bubble on">' + K.esc(K.t('hello')) + '</div></div>' +
      '<img class="brandlogo big" src="icons/logo-256.webp" alt="" width="180" height="180"><h1 class="sr-only">' + K.esc(K.t('title')) + '</h1><p class="tag">' + K.esc(K.t('tagline')) + '</p>' +
      '<label class="field"><span>' + K.esc(K.t('askName')) + '</span><input id="nm" maxlength="14" autocomplete="off" placeholder="' + K.esc(K.t('namePh')) + '" value="' + K.esc(K.S.name) + '"></label>' +
      '<div class="field"><span>' + K.esc(K.t('pickFriend')) + '</span><div class="avs" role="radiogroup">' + K.AVATARS.map(function (a) { return '<button class="avb' + (a === av ? ' on' : '') + '" data-av="' + a + '" role="radio" aria-checked="' + (a === av) + '">' + a + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><span>' + K.esc(K.t('whichClass')) + '</span><div class="clss" role="radiogroup">' + ['N1', 'N2', 'N3'].map(function (c) { return '<button class="clb' + (c === cls ? ' on' : '') + '" data-cls="' + c + '" role="radio" aria-checked="' + (c === cls) + '">' + K.esc(K.t(c.toLowerCase())) + '</button>'; }).join('') + '</div></div>' +
      '<button class="btn huge" data-act="begin">▶ ' + K.esc(K.t('start')) + '</button></div>');
  }

  /* ----- home ----- */
  function home() {
    var next = K.starsToNext(), pct = K.S.stickers >= K.STICKERS.length ? 100 : Math.round((3 - next) / 3 * 100);
    var zones = K.ZONES.map(function (z) {
      var got = zoneStars(z), max = z.games.length * 3;
      return '<button class="zone" data-go="zone:' + z.id + '" style="--zc:' + z.color + ';--zd:' + z.dark + '"><span class="zi">' + K.zoneIcon(z.id) + '</span><b>' + K.esc(K.t('zone_' + z.id)) + '</b><small>' + z.games.length + ' ' + K.esc(K.t('games')) + ' &middot; ★ ' + got + '/' + max + '</small></button>';
    }).join('');
    zones += '<button class="zone gold" data-go="stickers"><span class="zi"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 62,38 94,38 68,58 78,90 50,70 22,90 32,58 6,38 38,38" fill="#fff"/></svg></span><b>' + K.esc(K.t('myStickers')) + '</b><small>' + K.S.stickers + ' / ' + K.STICKERS.length + '</small></button>';
    var nextTxt = next === 1 ? K.t('toNext1') : K.t('toNext', { n: next });
    var msg = K.S.plays ? K.t('welcomeBack', { n: K.S.name || K.t('friend') }) : K.t('hello');
    setScreen('home-screen',
      decor() + topbar(false) + '<main class="home"><section class="hero"><div class="hero-kiki">' + K.kikiBox(150, 'idle') + '<div class="bubble on">' + K.esc(msg) + '</div></div>' +
      '<div class="nextstk" aria-label="' + K.esc(nextTxt) + '"><span class="ns-e">' + (K.S.stickers < K.STICKERS.length ? K.STICKERS[K.S.stickers] : '🏆') + '</span><div class="ns-bar"><i style="width:' + pct + '%"></i></div><small>' + (K.S.stickers < K.STICKERS.length ? K.esc(nextTxt) : '🎉') + '</small></div></section>' +
      '<p class="gamecount">' + K.esc(K.t('gamesWorlds', { n: K.gameCount(), w: K.ZONES.length })) + '</p><div class="surprise"><button class="btn big" data-act="surprise">🎲 ' + K.esc(K.t('surprise')) + '</button></div><section class="zones" aria-label="games">' + zones + '</section>' +
      '<section class="extras"><div class="extra streak"><span>☀️</span><b>' + (K.S.streak.days || 0) + '</b><small>' + (K.lang() === 'fr' ? 'jours de suite' : K.lang() === 'rw' ? 'iminsi ikurikiranye' : 'days in a row') + '</small></div></section></main>');
  }

  /* ----- zone ----- */
  function zone(id) {
    var z = K.ZONES.filter(function (x) { return x.id === id; })[0]; if (!z) return home();
    var cards = z.games.map(function (g) {
      return '<button class="gcard" data-play="' + g + '"><span class="gi">' + K.em(gicon(g)) + '</span><b>' + K.esc(K.t('g_' + g)) + '</b><span class="gskill">' + K.esc(K.t('sk_' + ((K.GAMES[g] && K.GAMES[g].skill) || 'logic'))) + '</span><div class="gstars" aria-label="' + (K.S.stars[g] || 0) + '/3">' + stars(K.S.stars[g] || 0) + '</div></button>';
    }).join('');
    setScreen('zone-screen', decor() + topbar(true) + '<main class="zonepage"><h1><span class="zi2">' + K.zoneIcon(id) + '</span>' + K.esc(K.t('zone_' + id)) + '</h1><p class="about">' + K.esc(K.t('about_' + id)) + ' &middot; ' + z.games.length + ' ' + K.esc(K.t('games')) + '</p><div class="gcards">' + cards + '</div></main>', z);
  }

  /* ----- stickers ----- */
  function stickers() {
    var grid = K.STICKERS.map(function (s, i) { var on = i < K.S.stickers; return '<div class="stk-cell ' + (on ? 'on' : 'off') + '" style="animation-delay:' + (i * 0.03) + 's" ' + (on ? '' : 'title="' + K.esc(K.t('locked')) + '"') + '>' + (on ? s : '?') + '</div>'; }).join('');
    var pics = K.S.art.length ? '<div class="pics">' + K.S.art.map(function (u) { return '<img src="' + u + '" alt="" width="160" height="120">'; }).join('') + '</div>' : '<p class="muted">' + K.esc(K.t('noPictures')) + '</p>';
    setScreen('stickers-screen', decor() + topbar(true) + '<main class="stickerpage"><h1>🌟 ' + K.esc(K.t('myStickers')) + ' <small>' + K.S.stickers + ' / ' + K.STICKERS.length + '</small></h1><div class="stk-grid">' + grid + '</div><h2>' + K.esc(K.t('myPictures')) + '</h2>' + pics + '</main>');
  }

  /* ----- parents (hold the button for two seconds) ----- */
  function parents(open) {
    if (!open) {
      setScreen('parents-screen', topbar(true) + '<main class="gate"><h1>⚙️ ' + K.esc(K.t('parents')) + '</h1><p>' + K.esc(K.t('gate')) + '</p><button class="holdbtn" id="hold"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#dee2e6" stroke-width="10"/><circle id="ring" cx="60" cy="60" r="52" fill="none" stroke="#4c6ef5" stroke-width="10" stroke-linecap="round" stroke-dasharray="327" stroke-dashoffset="327" transform="rotate(-90 60 60)"/></svg><span>' + K.esc(K.t('gateHold')) + '</span></button></main>');
      var btn = $('#hold'), ring = $('#ring'), t0 = 0, raf = 0, ok = false;
      function tick() { var p = Math.min(1, (performance.now() - t0) / 2000); ring.setAttribute('stroke-dashoffset', String(327 * (1 - p))); if (p >= 1 && !ok) { ok = true; parents(true); return; } raf = requestAnimationFrame(tick); }
      function stop() { cancelAnimationFrame(raf); if (!ok) ring.setAttribute('stroke-dashoffset', '327'); }
      btn.addEventListener('pointerdown', function (e) { t0 = performance.now(); tick(); e.preventDefault(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { btn.addEventListener(n, stop); });
      btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { ok = true; parents(true); } });
      return;
    }
    var rows = K.ZONES.map(function (z) { return '<tr class="wrow"><th colspan="2">' + K.esc(K.t('zone_' + z.id)) + '</th></tr>' + z.games.map(function (g) { return '<tr><td>' + K.em(gicon(g)) + ' ' + K.esc(K.t('g_' + g)) + ' <small class="muted">' + K.esc(K.t('sk_' + ((K.GAMES[g] && K.GAMES[g].skill) || 'logic'))) + '</small></td><td class="gstars">' + stars(K.S.stars[g] || 0) + '</td></tr>'; }).join(''); }).join('');
    var tg = function (k, on) { return '<button class="sw-tg' + (on ? ' on' : '') + '" data-tg="' + k + '" role="switch" aria-checked="' + on + '"><i></i></button>'; };
    setScreen('parents-screen', topbar(true) + '<main class="settings"><h1>⚙️ ' + K.esc(K.t('parents')) + '</h1>' +
      '<div class="card"><label class="row"><span>' + K.esc(K.t('askName')) + '</span><input id="pnm" maxlength="14" value="' + K.esc(K.S.name) + '"></label>' +
      '<div class="row"><span>' + K.esc(K.t('whichClass')) + '</span><div class="clss">' + ['N1', 'N2', 'N3'].map(function (c) { return '<button class="clb' + (c === K.S.cls ? ' on' : '') + '" data-cls="' + c + '">' + K.esc(K.t(c.toLowerCase())) + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><span>' + K.esc(K.t('sound')) + '</span>' + tg('sound', K.S.sound) + '</div><div class="row"><span>' + K.esc(K.t('voice')) + (K.canSpeak() ? '' : ' <small class="muted">(' + (K.lang() === 'rw' ? 'nta jwi kuri iki gikoresho' : K.lang() === 'fr' ? 'pas de voix sur cet appareil' : 'no voice on this device') + ')</small>') + '</span>' + tg('voice', K.S.voice) + '</div>' +
      '<div class="row"><span>' + K.esc(K.t('calm')) + '</span>' + tg('calm', K.S.calm) + '</div></div>' +
      '<div class="card"><h2>' + K.esc(K.t('progress')) + '</h2><table class="prog">' + rows + '</table></div>' +
      '<div class="card"><p class="muted">🔒 ' + K.esc(K.t('privacy')) + '</p><p class="muted tiny">' + K.esc(K.t('credit')) + '</p><div class="rowbtns"><button class="btn" id="installBtn" ' + (deferredInstall ? '' : 'hidden') + '>' + K.esc(K.t('install')) + '</button><a class="btn alt" href="../pre-primary.html">' + K.esc(K.t('getApp')) + '</a><button class="btn ghost danger" data-act="reset">' + K.esc(K.t('resetAll')) + '</button></div></div></main>');
    var pn = $('#pnm'); if (pn) pn.addEventListener('input', function () { K.S.name = pn.value.slice(0, 14); K.save(); });
    var ib = $('#installBtn'); if (ib) ib.addEventListener('click', function () { if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; ib.hidden = true; } });
  }

  /* ----- routing ----- */
  function route() {
    K.endGame(); var w = $('.win'); if (w) w.remove();
    var h = (location.hash || '').replace(/^#/, '');
    if (!K.S.welcomed && h !== 'welcome') { welcome(); return; }
    if (h.indexOf('play-') === 0 && K.GAMES[h.slice(5)]) { K.startGame(h.slice(5)); return; }
    if (h.indexOf('zone:') === 0) zone(h.slice(5)); else if (h === 'stickers') stickers(); else if (h === 'parents') parents(false); else if (h === 'welcome') welcome(); else home();
  }
  K.go = function (r) { if (location.hash === '#' + r || (!location.hash && r === 'home')) route(); else location.hash = '#' + r; };
  K.play = function (id) { if (location.hash === '#play-' + id) K.startGame(id); else location.hash = '#play-' + id; };
  window.addEventListener('hashchange', route);

  document.addEventListener('click', function (e) {
    var kk = e.target.closest ? e.target.closest('.hero-kiki .kiki') : null;
    if (kk) { K.audioReady(); K.sfx('star'); kk.className = 'kiki'; void kk.offsetWidth; kk.className = 'kiki cheer'; K.say(K.S.name || K.t('title')); setTimeout(function () { kk.className = 'kiki idle'; }, 1400); return; }
    var t = e.target.closest ? e.target.closest('[data-go],[data-play],[data-lang],[data-av],[data-cls],[data-act],[data-tg]') : null; if (!t) return;
    if (t.closest('.stage')) return;   // the game handles its own buttons
    K.audioReady();
    if (t.hasAttribute('data-go')) { K.sfx('tap'); K.go(t.getAttribute('data-go')); }
    else if (t.hasAttribute('data-play')) { K.sfx('tap'); K.play(t.getAttribute('data-play')); }
    else if (t.hasAttribute('data-lang')) { K.S.lang = t.getAttribute('data-lang'); K.setLang(K.S.lang); K.save(); route(); }
    else if (t.hasAttribute('data-av')) { K.S.avatar = t.getAttribute('data-av'); K.$$('.avb').forEach(function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); K.sfx('tap'); }
    else if (t.hasAttribute('data-cls')) { K.S.cls = t.getAttribute('data-cls'); K.save(); K.$$('.clb').forEach(function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); K.sfx('tap'); }
    else if (t.hasAttribute('data-tg')) { var k = t.getAttribute('data-tg'); K.S[k] = !K.S[k]; K.save(); t.classList.toggle('on', K.S[k]); t.setAttribute('aria-checked', K.S[k]); if (k === 'calm') K.applyCalm(); }
    else if (t.getAttribute('data-act') === 'begin') { var nm = $('#nm'); K.S.name = nm ? nm.value.trim().slice(0, 14) : ''; K.S.welcomed = true; K.save(); K.sfx('ok'); K.confetti(30); location.hash = '#home'; route(); }
    else if (t.getAttribute('data-act') === 'surprise') { var all = K.allGameIds(), low = all.filter(function (g) { return !(K.S.stars[g] > 0); }), pool = low.length ? low : all; K.sfx('star'); K.play(K.pick(pool)); }
    else if (t.getAttribute('data-act') === 'mute') { K.S.sound = !K.S.sound; K.save(); K.$$('[data-act="mute"]').forEach(function (b) { b.textContent = K.S.sound ? '🔊' : '🔇'; }); }
    else if (t.getAttribute('data-act') === 'reset') { if (window.confirm(K.t('resetAsk'))) { K.reset(); location.hash = ''; location.reload(); } }
  });

  // keep the language and the name when the input changes on the welcome screen
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'nm') { K.S.name = e.target.value.slice(0, 14); } });

  K.load();
  document.documentElement.lang = K.lang();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }
  route();
})();
