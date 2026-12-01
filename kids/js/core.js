/* Smart School Kids: saved settings, helpers, and the engine that every game runs inside (stage, rounds, stars, stickers). */
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var KEY = 'smart-school-kids-v1';

  K.S = { name: '', avatar: '🦁', cls: 'N1', lang: 'en', sound: true, voice: true, calm: false, stars: {}, earned: 0, stickers: 0, plays: 0, streak: { last: '', days: 0 }, art: [], welcomed: false };
  K.load = function () {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { K.S[k] = o[k]; }); } catch (e) {}
    if (['N1', 'N2', 'N3'].indexOf(K.S.cls) < 0) K.S.cls = 'N1';
    if (!/^(en|fr|rw)$/.test(K.S.lang)) { var nav = (navigator.language || 'en').slice(0, 2); K.S.lang = /^(fr|rw)$/.test(nav) ? nav : 'en'; }
    K.setLang(K.S.lang); K.applyCalm();
  };
  K.save = function () { try { localStorage.setItem(KEY, JSON.stringify(K.S)); } catch (e) {} };
  K.reset = function () { try { localStorage.removeItem(KEY); } catch (e) {} };
  K.level = function () { return { N1: 1, N2: 2, N3: 3 }[K.S.cls] || 1; };
  K.applyCalm = function () { document.documentElement.classList.toggle('calm', !!K.S.calm); };
  K.reduced = function () { return !!K.S.calm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };

  // small helpers
  K.$ = function (s, r) { return (r || document).querySelector(s); };
  K.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  K.h = function (html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
  K.rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  K.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  K.shuffle = function (arr) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  K.sample = function (arr, n, not) { return K.shuffle(arr.filter(function (x) { return x !== not; })).slice(0, n); };
  K.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  K.today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };

  K.confetti = function (n) {
    if (K.reduced()) return;
    var host = document.createElement('div'); host.className = 'confetti'; host.setAttribute('aria-hidden', 'true');
    var cols = ['#f06595', '#4c6ef5', '#fcc419', '#51cf66', '#845ef7', '#ff6b6b', '#22b8cf'];
    for (var i = 0; i < (n || 40); i++) {
      var p = document.createElement('i'), r = Math.random;
      p.style.cssText = 'left:' + (r() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (r() * 0.4).toFixed(2) + 's;animation-duration:' + (1.4 + r() * 1.2).toFixed(2) + 's;transform:rotate(' + Math.floor(r() * 360) + 'deg)';
      host.appendChild(p);
    }
    document.body.appendChild(host); setTimeout(function () { if (host.parentNode) host.parentNode.removeChild(host); }, 3200);
  };

  // ---------- zones and the game registry ----------
  K.GAMES = {};
  K.game = function (def) { K.GAMES[def.id] = def; };
  K.ZONES = [
    { id: 'letters', color: '#f06595', dark: '#c2255c', games: ['balloon', 'traceL'] },
    { id: 'numbers', color: '#4c6ef5', dark: '#364fc7', games: ['feed', 'count', 'more', 'path', 'traceN'] },
    { id: 'shapes', color: '#fd7e14', dark: '#d9480f', games: ['sorter', 'splash', 'pattern'] },
    { id: 'animals', color: '#40c057', dark: '#2b8a3e', games: ['animals', 'memory'] },
    { id: 'create', color: '#845ef7', dark: '#5f3dc4', games: ['paint', 'piano'] }
  ];
  K.zoneOf = function (gid) { for (var i = 0; i < K.ZONES.length; i++) if (K.ZONES[i].games.indexOf(gid) > -1) return K.ZONES[i]; return K.ZONES[0]; };
  K.allGameIds = function () { var a = []; K.ZONES.forEach(function (z) { a = a.concat(z.games); }); return a; };
  K.nextGameId = function (gid) { var all = K.allGameIds(), i = all.indexOf(gid); return all[(i + 1) % all.length]; };
  K.totalStars = function () { var n = 0; Object.keys(K.S.stars).forEach(function (k) { n += K.S.stars[k] || 0; }); return n; };

  // stars: replays count towards stickers (one new sticker for every 3 stars earned)
  K.award = function (gid, stars) {
    K.S.stars[gid] = Math.max(K.S.stars[gid] || 0, stars);
    K.S.earned += stars; K.S.plays += 1;
    var today = K.today(), st = K.S.streak;
    if (st.last !== today) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      var yd = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
      st.days = st.last === yd ? st.days + 1 : 1; st.last = today;
    }
    var should = Math.min(K.STICKERS.length, Math.floor(K.S.earned / 3)), won = should - K.S.stickers;
    if (won > 0) K.S.stickers = should;
    K.save();
    return won > 0 ? K.S.stickers - 1 : -1;   // index of the newest sticker, or -1
  };
  K.starsToNext = function () { return K.S.stickers >= K.STICKERS.length ? 0 : 3 - (K.S.earned % 3); };

  // ---------- the game engine ----------
  var current = null;
  K.current = function () { return current; };

  function Game(def, root) {
    this.def = def; this.root = root; this.arena = K.$('.g-arena', root); this.promptEl = K.$('.g-prompt-text', root);
    this.level = K.level(); this.rounds = def.rounds || 5; this.round = 0; this.mistakes = 0; this.over = false;
    this.timers = []; this.listeners = []; this.cleanups = []; this.rafs = [];
    this.spoken = '';
  }
  Game.prototype.later = function (fn, ms) { var self = this, id = setTimeout(function () { if (!self.over) fn(); }, ms); this.timers.push(id); return id; };
  Game.prototype.every = function (fn, ms) { var id = setInterval(fn, ms); this.timers.push(id); return id; };
  Game.prototype.listen = function (target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push([target, type, fn, opts]); };
  Game.prototype.loop = function (fn) { var self = this, last = performance.now(), id = { stop: false }; this.rafs.push(id); (function frame(t) { if (id.stop || self.over) return; var dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t); requestAnimationFrame(frame); })(last); };
  Game.prototype.prompt = function (html, spoken) {
    this.promptEl.innerHTML = html; this.spoken = spoken != null ? spoken : html.replace(/<[^>]+>/g, '');
    K.say(this.spoken);
  };
  Game.prototype.kiki = function (msg, pose) {
    var box = K.$('.g-kiki', this.root); if (!box) return;
    var k = K.$('.kiki', box), b = K.$('.bubble', box);
    if (b && msg) { b.textContent = msg; b.classList.add('on'); }
    if (k && pose) { k.className = 'kiki ' + pose; var self = this; this.later(function () { if (k) k.className = 'kiki idle'; if (b) b.classList.remove('on'); }, 1500); }
  };
  Game.prototype.ok = function (el) {
    K.sfx('ok'); if (el) { el.classList.add('hit'); }
    this.kiki(K.pick(K.t('praise')), 'cheer');
  };
  Game.prototype.bad = function (el) {
    this.mistakes++; K.sfx('bad');
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    this.kiki(K.pick(K.t('tryAgain')), 'think');
  };
  Game.prototype.dots = function () {
    var d = K.$('.g-dots', this.root); if (!d) return; var h = '';
    for (var i = 0; i < this.rounds; i++) h += '<i class="' + (i < this.round ? 'done' : (i === this.round ? 'now' : '')) + '"></i>';
    d.innerHTML = h;
  };
  Game.prototype.start = function () { this.dots(); this.def.run(this); };
  // call when one round is solved
  Game.prototype.advance = function (delay) {
    var self = this; this.round++; this.dots();
    this.later(function () {
      if (self.round >= self.rounds) self.finish(); else { self.arena.innerHTML = ''; self.def.round(self, self.round); }
    }, delay == null ? 900 : delay);
  };
  Game.prototype.starsEarned = function () { return this.mistakes <= 1 ? 3 : (this.mistakes <= 3 ? 2 : 1); };
  Game.prototype.finish = function (customStars) {
    if (this.over) return; var stars = customStars || this.starsEarned(); K.sfx('win'); K.confetti(60);
    var sticker = K.award(this.def.id, stars); this.over = true; this.cleanup();
    K.showWin(this.def.id, stars, sticker);
  };
  Game.prototype.cleanup = function () {
    this.over = true;
    this.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    this.rafs.forEach(function (r) { r.stop = true; });
    this.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    this.cleanups.forEach(function (f) { try { f(); } catch (e) {} });
    this.timers = []; this.listeners = []; this.cleanups = [];
  };

  K.startGame = function (id) {
    var def = K.GAMES[id]; if (!def) return;
    K.endGame(); K.shutUp(); K.audioReady();
    var zone = K.zoneOf(id), app = K.$('#app');
    app.className = 'screen stage-screen'; app.style.setProperty('--zc', zone.color); app.style.setProperty('--zd', zone.dark);
    app.innerHTML =
      '<section class="stage" data-game="' + id + '">' +
      '<header class="g-top"><button class="round-btn" data-act="home" aria-label="' + K.esc(K.t('home')) + '">🏠</button><h2>' + K.esc(K.t('g_' + id)) + '</h2>' +
      '<div class="g-dots" aria-hidden="true"></div><button class="round-btn" data-act="mute" aria-label="' + K.esc(K.t('sound')) + '">' + (K.S.sound ? '🔊' : '🔇') + '</button></header>' +
      '<div class="g-prompt"><button class="round-btn small" data-act="say" aria-label="' + K.esc(K.t('listen')) + '">🔊</button><div class="g-prompt-text" aria-live="polite"></div></div>' +
      '<div class="g-arena"></div>' +
      '<div class="g-kiki">' + K.kikiBox(88, 'idle') + '<div class="bubble" role="status"></div></div></section>';
    var root = K.$('.stage', app); var g = new Game(def, root); current = g;
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act');
      if (a === 'home') { K.endGame(); K.go(K.zoneOf(id) ? 'zone:' + K.zoneOf(id).id : 'home'); }
      else if (a === 'mute') { K.S.sound = !K.S.sound; K.save(); b.textContent = K.S.sound ? '🔊' : '🔇'; }
      else if (a === 'say') { K.say(g.spoken); }
    });
    g.start(); return g;
  };
  K.endGame = function () { if (current) { current.cleanup(); current = null; } K.shutUp(); };

  // the win screen
  K.showWin = function (gid, stars, stickerIdx) {
    var old = K.$('.win'); if (old) old.remove();
    var zone = K.zoneOf(gid), next = K.nextGameId(gid);
    var w = document.createElement('div'); w.className = 'win'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', K.t('allDone'));
    var sh = '';
    for (var i = 0; i < 3; i++) sh += '<span class="wstar ' + (i < stars ? 'on' : 'off') + '" style="animation-delay:' + (0.35 + i * 0.4) + 's">★</span>';
    w.innerHTML = '<div class="win-card">' + K.kikiBox(130, 'cheer') + '<h2>' + K.esc(K.pick(K.t('praise'))) + '</h2><div class="wstars" aria-label="' + stars + ' ' + K.esc(K.t('stars')) + '">' + sh + '</div>' +
      (stickerIdx >= 0 ? '<div class="newsticker"><div class="stk">' + K.STICKERS[stickerIdx] + '</div><p>' + K.esc(K.t('newSticker')) + '</p></div>' : '') +
      '<div class="win-act"><button class="btn big" data-w="again">🔁 ' + K.esc(K.t('again')) + '</button><button class="btn big alt" data-w="next">▶ ' + K.esc(K.t('next')) + '</button><button class="btn big ghost" data-w="home">🏠 ' + K.esc(K.t('home')) + '</button></div></div>';
    document.body.appendChild(w);
    for (var j = 0; j < stars; j++) (function (n) { setTimeout(function () { K.sfx('star'); }, 350 + n * 400); })(j);
    if (stickerIdx >= 0) setTimeout(function () { K.sfx('sticker'); }, 350 + stars * 400 + 200);
    K.say(K.pick(K.t('praise')));
    w.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-w]') : null; if (!b) return; var a = b.getAttribute('data-w'); w.remove();
      if (a === 'again') K.play(gid); else if (a === 'next') K.play(next); else K.go('zone:' + zone.id);
    });
    var f = K.$('[data-w="next"]', w); if (f) f.focus();
  };

  // shake / hit styles are in CSS. Pointer helper for drags: returns {x,y} inside element box
  K.rel = function (e, el) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
})();
