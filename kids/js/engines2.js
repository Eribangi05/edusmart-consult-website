/* Pre-Primary Smart School App: game engines, part 2 (maths, catching, shadows, hunts, memory patterns, movement, body). */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  var E = K.engines, L = K.L, T = K.T, F = K.F, nm = K.nm, esc = K.esc;
  var NUMS = [5, 8, 10];
  function top(g) { return L(g, NUMS); }

  function numOptions(correct, hi) {
    var c = [], x; for (x = Math.max(0, correct - 3); x <= Math.min(hi + 3, correct + 3); x++) if (x !== correct) c.push(x);
    return K.shuffle([correct].concat(K.sample(c, 2)));
  }
  function repeatPic(id, n, cls) { var s = ''; for (var i = 0; i < n; i++) s += '<span class="cobj ' + (cls || '') + '" style="animation-delay:' + (i * 0.07) + 's">' + K.pic(id) + '</span>'; return s; }
  function numgame(g, o) {
    g.prompt(o.prompt, o.spoken || o.prompt);
    g.arena.innerHTML = '<div class="objs wide">' + o.pic + '</div><div class="answers">' + o.opts.map(function (v) { return '<button class="ans"' + (v === o.ok ? ' data-ok="1"' : '') + ' data-n="' + v + '"><b>' + v + '</b><small>' + esc(K.numWord(v)) + '</small></button>'; }).join('') + '</div>';
    var done = false;
    g.listen($('.answers', g.arena), 'click', function (e) {
      var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return;
      if (b.getAttribute('data-ok')) { done = true; g.ok(b); K.say(K.numWord(o.ok)); g.advance(1100); } else g.bad(b);
    });
  }

  /* add: how many altogether? */
  E.add = function (cfg) {
    return { rounds: 6, run: function (g) { this.round(g, 0); }, round: function (g) {
      var hi = top(g), a = K.rand(1, hi - 1), b = K.rand(1, hi - a), pic = K.pick(cfg.bank);
      numgame(g, { pic: '<span class="grp">' + repeatPic(pic, a) + '</span><span class="op">+</span><span class="grp">' + repeatPic(pic, b) + '</span>', prompt: T(cfg.prompt), opts: numOptions(a + b, hi), ok: a + b });
    } };
  };
  /* sub: how many are left? */
  E.sub = function (cfg) {
    return { rounds: 6, run: function (g) { this.round(g, 0); }, round: function (g) {
      var hi = top(g), n = K.rand(2, hi), k = K.rand(1, n - 1), pic = K.pick(cfg.bank), s = '', i;
      for (i = 0; i < n; i++) s += '<span class="cobj' + (i >= n - k ? ' gone' : '') + '" style="animation-delay:' + (i * 0.07) + 's">' + K.pic(pic) + (i >= n - k ? '<i class="cross">✖</i>' : '') + '</span>';
      numgame(g, { pic: s, prompt: T(cfg.prompt), opts: numOptions(n - k, hi), ok: n - k });
    } };
  };
  /* missing: find the missing number */
  E.missing = function (cfg) {
    return { rounds: 6, run: function (g) { this.round(g, 0); }, round: function (g) {
      var hi = top(g), start = K.rand(0, Math.max(0, hi - 4)), len = 5, hole = K.rand(1, 3), s = '', ans = start + hole, i;
      for (i = 0; i < len; i++) s += '<span class="numtile' + (i === hole ? ' q' : '') + '">' + (i === hole ? '?' : start + i) + '</span>';
      numgame(g, { pic: s, prompt: T(cfg.prompt), opts: numOptions(ans, hi), ok: ans });
    } };
  };
  /* nextnum: what comes after / before? */
  E.nextnum = function (cfg) {
    return { rounds: 6, run: function (g) { this.round(g, 0); }, round: function (g) {
      var hi = top(g), after = Math.random() < 0.6, x = after ? K.rand(0, hi - 1) : K.rand(1, hi), ans = after ? x + 1 : x - 1;
      var tpl = after ? cfg.after : cfg.before;
      numgame(g, { pic: '<span class="numtile big">' + x + '</span>', prompt: F(tpl, { x: x }), spoken: F(tpl, { x: K.numWord(x) }), opts: numOptions(ans, hi), ok: ans });
    } };
  };

  /* share: give out the same number to each child */
  E.share = function (cfg) {
    return { rounds: 3, run: function (g) { this.round(g, 0); }, round: function (g) {
      var n = K.pick(L(g, [[4], [4, 6], [4, 6, 8]])), pic = K.pick(cfg.bank), left = n, got = [0, 0], kids = ['👦', '👧'];
      g.prompt(F(cfg.prompt, { n: n }), F(cfg.prompt, { n: K.numWord(n) }));
      g.arena.innerHTML = '<div class="sharegame"><div class="basket" data-left="' + n + '">' + repeatPic(pic, n) + '</div><div class="kids">' + kids.map(function (k, i) {
        return '<button class="kid" data-k="' + i + '"><span class="kface">' + K.em(k) + '</span><span class="plate2"></span><b>0</b></button>'; }).join('') + '</div></div>';
      var basket = $('.basket', g.arena);
      g.listen($('.kids', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.kid') : null; if (!b || left <= 0) return;
        var i = +b.getAttribute('data-k'), it = $('.cobj:not(.taken)', basket); if (!it) return;
        it.classList.add('taken'); it.style.visibility = 'hidden'; got[i]++; left--; K.sfx('pop'); $('.plate2', b).insertAdjacentHTML('beforeend', K.pic(pic)); $('b', b).textContent = got[i]; K.say(K.numWord(got[i]));
        if (left === 0) {
          if (got[0] === got[1]) { g.ok(); g.advance(1000); }
          else { g.bad(); g.later(function () { g.round_reset = true; K.engines.share(cfg).round(g, 0); }, 1100); }
        }
      });
    } };
  };

  /* money: pay the exact price with coins */
  E.money = function (cfg) {
    return { rounds: 5, run: function (g) { this.round(g, 0); }, round: function (g) {
      var coins = L(g, [[1, 5, 10], [5, 10, 20, 50], [10, 20, 50, 100]]), step = L(g, [5, 5, 10]), max = L(g, [20, 70, 190]);
      var target = step * K.rand(1, Math.floor(max / step)), sum = 0;
      g.prompt(F(cfg.prompt, { n: target }), F(cfg.prompt, { n: target }));
      g.arena.innerHTML = '<div class="moneygame" data-target="' + target + '"><div class="price">' + target + ' <small>FRW</small></div><div class="paid">0 <small>FRW</small></div><div class="coins">' +
        coins.map(function (c) { return '<button class="coin" data-v="' + c + '" aria-label="' + c + '"><b>' + c + '</b></button>'; }).join('') + '</div><button class="btn ghost small" data-r="1">↺ ' + esc(K.t('clear')) + '</button></div>';
      var paid = $('.paid', g.arena), box = $('.moneygame', g.arena);
      function show() { paid.innerHTML = sum + ' <small>FRW</small>'; }
      g.listen(box, 'click', function (e) {
        var c = e.target.closest ? e.target.closest('.coin') : null, r = e.target.closest ? e.target.closest('[data-r]') : null;
        if (r) { sum = 0; show(); return; }
        if (!c) return; sum += +c.getAttribute('data-v'); K.sfx('tap'); show();
        if (sum === target) { g.ok(); g.advance(1000); }
        else if (sum > target) { g.bad(paid); g.later(function () { sum = 0; show(); }, 700); }
      });
    } };
  };

  /* clock: read the hour */
  E.clock = function (cfg) {
    function face(h) {
      var ticks = '', nums = '', i;
      for (i = 1; i <= 12; i++) { var a = i * 30 * Math.PI / 180; nums += '<text x="' + (100 + Math.sin(a) * 74).toFixed(1) + '" y="' + (108 - Math.cos(a) * 74).toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#243447" font-family="Manrope,Arial,sans-serif">' + i + '</text>'; }
      return '<svg class="clocksvg" viewBox="0 0 200 200" role="img" aria-label="clock"><circle cx="100" cy="100" r="92" fill="#fff" stroke="#4c6ef5" stroke-width="8"/>' + nums +
        '<line x1="100" y1="100" x2="100" y2="38" stroke="#243447" stroke-width="5" stroke-linecap="round"/><line x1="100" y1="100" x2="100" y2="62" stroke="#e03131" stroke-width="8" stroke-linecap="round" transform="rotate(' + (h * 30) + ' 100 100)"/><circle cx="100" cy="100" r="7" fill="#243447"/></svg>';
    }
    return { rounds: 5, run: function (g) { g.lastH = 0; this.round(g, 0); }, round: function (g) {
      var hi = L(g, [6, 9, 12]), h; do { h = K.rand(1, hi); } while (h === g.lastH); g.lastH = h;
      var opts = [h]; while (opts.length < 3) { var o = K.rand(1, 12); if (opts.indexOf(o) < 0) opts.push(o); } opts = K.shuffle(opts);
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="bigpic clockwrap">' + face(h) + '</div><div class="answers">' + opts.map(function (v) { return '<button class="ans"' + (v === h ? ' data-ok="1"' : '') + ' data-n="' + v + '"><b>' + v + ':00</b></button>'; }).join('') + '</div>';
      var done = false;
      g.listen($('.answers', g.arena), 'click', function (e) { var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return; if (b.getAttribute('data-ok')) { done = true; g.ok(b); g.advance(1100); } else g.bad(b); });
    } };
  };

  /* compare: which is bigger / smaller */
  E.compare = function (cfg) {
    return { rounds: 6, run: function (g) { this.round(g, 0); }, round: function (g) {
      var id = K.pick(cfg.bank), big = Math.random() < 0.5, left = Math.random() < 0.5, prompt = big ? cfg.big : cfg.small;
      g.prompt(T(prompt), T(prompt));
      var sizes = L(g, [[130, 60], [120, 76], [110, 86]]), a = sizes[0], b = sizes[1];
      function one(sz, ok) { return '<button class="cmp"' + (ok ? ' data-ok="1"' : '') + ' style="font-size:' + sz + 'px"><span class="em">' + (K.emojiOK(K.ITEMS[id].e) ? K.ITEMS[id].e : '●') + '</span></button>'; }
      var first = left ? one(a, big) : one(b, !big), second = left ? one(b, !big) : one(a, big);
      g.arena.innerHTML = '<div class="cmprow">' + first + second + '</div>';
      var done = false;
      g.listen($('.cmprow', g.arena), 'click', function (e) { var x = e.target.closest ? e.target.closest('.cmp') : null; if (!x || done) return; if (x.getAttribute('data-ok')) { done = true; g.ok(x); g.advance(1000); } else g.bad(x); });
    } };
  };

  /* rain: tap the right things while they fall */
  E.rain = function (cfg) {
    return { rounds: 1, run: function (g) {
      var goal = L(g, [6, 8, 10]), got = 0, spawned = 0, speedLo = L(g, [6.5, 5.5, 4.5]);
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="raingame"><div class="rain-meter"><i></i></div><div class="rain-field"></div></div>';
      var field = $('.rain-field', g.arena), bar = $('.rain-meter i', g.arena);
      function spawn() {
        if (g.over) return; var good = Math.random() < 0.55 || spawned < 2, id = K.pick(good ? cfg.good : cfg.bad); spawned++;
        var d = document.createElement('button'); d.className = 'fall'; if (good) d.setAttribute('data-ok', '1'); d.setAttribute('aria-label', nm(id));
        d.innerHTML = K.pic(id); d.style.left = K.rand(4, 84) + '%'; d.style.animationDuration = (speedLo + Math.random() * 2).toFixed(1) + 's';
        d.addEventListener('animationend', function () { d.remove(); }); field.appendChild(d);
      }
      spawn(); spawn(); g.every(spawn, 850);
      g.listen(field, 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.fall') : null; if (!b) return;
        if (b.getAttribute('data-ok')) { b.classList.add('pop'); K.sfx('pop'); got++; bar.style.width = (got / goal * 100) + '%'; setTimeout(function () { b.remove(); }, 200); if (got >= goal) { g.ok(); g.advance(700); } }
        else { g.bad(b); b.classList.add('pop'); setTimeout(function () { b.remove(); }, 200); }
      });
    } };
  };

  /* shadow: which picture makes this shadow? */
  E.shadow = function (cfg) {
    return { rounds: 6, run: function (g) { g.last = ''; this.round(g, 0); }, round: function (g) {
      var tgt, tries = 0; do { tgt = K.pick(cfg.bank); tries++; } while ((tgt === g.last || !K.emojiOK(K.ITEMS[tgt].e)) && tries < 30); g.last = tgt;
      var pool = cfg.bank.filter(function (x) { return K.emojiOK(K.ITEMS[x].e); }), opts = K.shuffle([tgt].concat(K.sample(pool, 2, tgt)));
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="bigpic"><span class="em shadow">' + K.ITEMS[tgt].e + '</span></div><div class="anigrid c3">' + opts.map(function (id) { return '<button class="ani"' + (id === tgt ? ' data-ok="1"' : '') + ' aria-label="' + esc(nm(id)) + '"><span class="ani-e">' + K.pic(id) + '</span></button>'; }).join('') + '</div>';
      var done = false;
      g.listen($('.anigrid', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.ani') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) { done = true; $('.shadow', g.arena).classList.add('lit'); g.ok(b); K.say(nm(tgt)); g.advance(1300); } else g.bad(b);
      });
    } };
  };

  /* hunt: find every shape / every thing of one kind in a busy picture */
  E.hunt = function (cfg) {
    var COLS = ['#fa5252', '#4c6ef5', '#fab005', '#40c057', '#ae3ec9', '#fd7e14'];
    return { rounds: 3, run: function (g) { g.last = ''; this.round(g, 0); }, round: function (g) {
      var targetId, targetLabel, items = [], i, count = L(g, [3, 4, 5]), total = L(g, [9, 12, 15]);
      if (cfg.mode === 'shapes') {
        var names = ['circle', 'square', 'triangle', 'star', 'heart'], t = pickNot(names, g.last); g.last = t; targetId = t; targetLabel = K.w(K.SHAPES.filter(function (s) { return s[0] === t; })[0][1]);
        for (i = 0; i < total; i++) { var isT = i < count, nmx = isT ? t : K.pick(names.filter(function (x) { return x !== t; })); items.push({ ok: isT, html: K.shapeSvg(nmx, COLS[K.rand(0, 5)], 56) }); }
      } else {
        var grp = pickNot(cfg.groups, g.last); g.last = grp; targetLabel = T(grp.n);
        var others = cfg.groups.filter(function (x) { return x !== grp; }), pool = []; others.forEach(function (o) { pool = pool.concat(o.items); });
        for (i = 0; i < total; i++) { var isT2 = i < count; var id = isT2 ? K.pick(grp.items) : K.pick(pool); items.push({ ok: isT2, html: K.pic(id), label: nm(id) }); }
      }
      items = K.shuffle(items);
      g.prompt(F(cfg.prompt, { x: '<b class="big-letter">' + esc(targetLabel) + '</b>' }), F(cfg.prompt, { x: targetLabel }));
      var cols = L(g, [3, 4, 5]), rows = Math.ceil(total / cols);
      g.arena.innerHTML = '<div class="huntbox" style="grid-template-columns:repeat(' + cols + ',1fr)">' + items.map(function (it) { return '<button class="hunt-item"' + (it.ok ? ' data-ok="1"' : '') + ' aria-label="' + esc(it.label || targetLabel) + '" style="transform:translate(' + K.rand(-6, 6) + 'px,' + K.rand(-6, 6) + 'px) rotate(' + K.rand(-14, 14) + 'deg)">' + it.html + '</button>'; }).join('') + '</div><div class="hunt-count"><b>0</b> / ' + count + '</div>';
      var found = 0, cnt = $('.hunt-count b', g.arena);
      g.listen($('.huntbox', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.hunt-item') : null; if (!b || b.classList.contains('found')) return;
        if (b.getAttribute('data-ok')) { b.classList.add('found'); K.sfx('pop'); found++; cnt.textContent = found; if (found === count) { g.ok(); g.advance(1000); } } else g.bad(b);
      });
    } };
    function pickNot(arr, last) { var x, n = 0; do { x = K.pick(arr); n++; } while (x === last && arr.length > 1 && n < 20); return x; }
  };

  /* echo: watch the lights and sounds, then repeat them */
  E.echo = function (cfg) {
    return { rounds: 3, run: function (g) { this.round(g, 0); }, round: function (g, i) {
      var len = 2 + i + (g.level - 1), seq = [], k, pos = 0, ready = false, pads = cfg.pads;
      for (k = 0; k < len; k++) seq.push(K.rand(0, pads.length - 1));
      g.prompt(T(cfg.watch), T(cfg.watch));
      g.arena.innerHTML = '<div class="pads c' + pads.length + '">' + pads.map(function (p, n) { return '<button class="pad" data-i="' + n + '" style="--pc:' + p.c + '" aria-label="' + n + '">' + (p.e ? '<span>' + K.em(p.e) + '</span>' : '') + '</button>'; }).join('') + '</div>';
      var box = $('.pads', g.arena); K.test.seq = seq;
      function light(n) { var p = $('.pad[data-i="' + n + '"]', box); if (!p) return; p.classList.add('lit'); K.note(pads[n].f, 0, 0.45, 'triangle', 0.2); setTimeout(function () { p.classList.remove('lit'); }, 380); }
      function play() { ready = false; box.classList.remove('go'); g.prompt(T(cfg.watch), T(cfg.watch)); seq.forEach(function (n, j) { g.later(function () { light(n); }, 800 + j * 700); }); g.later(function () { ready = true; pos = 0; box.classList.add('go'); g.prompt(T(cfg.go), T(cfg.go)); }, 800 + seq.length * 700 + 200); }
      play();
      g.listen(box, 'pointerdown', function (e) {
        var p = e.target.closest ? e.target.closest('.pad') : null; if (!p || !ready) return; e.preventDefault();
        var n = +p.getAttribute('data-i'); light(n);
        if (n === seq[pos]) { pos++; if (pos === seq.length) { ready = false; g.ok(); g.advance(900); } }
        else { g.bad(p); ready = false; g.later(play, 1000); }
      });
      g.cleanups.push(function () { K.test.seq = null; });
    } };
  };

  /* copy: copy the row of beads */
  E.copy = function (cfg) {
    return { rounds: 3, run: function (g) { this.round(g, 0); }, round: function (g) {
      var n = L(g, [4, 5, 6]), cols = K.sample(cfg.colors, L(g, [3, 3, 4])), seq = [], i, pos = 0;
      for (i = 0; i < n; i++) seq.push(cols[K.rand(0, cols.length - 1)]);
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="copygame" data-seq="' + seq.join(',') + '"><div class="beadrow target">' + seq.map(function (c) { return '<i class="bead" style="background:' + c + '"></i>'; }).join('') + '</div><div class="beadrow mine">' +
        seq.map(function (c, k) { return '<i class="bead empty" data-k="' + k + '"></i>'; }).join('') + '</div><div class="palette">' + cols.map(function (c) { return '<button class="pcol" data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>'; }).join('') + '</div></div>';
      g.listen($('.palette', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.pcol') : null; if (!b || pos >= n) return;
        if (b.getAttribute('data-c') === seq[pos]) { var s = $('.bead[data-k="' + pos + '"]', g.arena); s.classList.remove('empty'); s.style.background = seq[pos]; K.sfx('pop'); pos++; if (pos === n) { g.ok(); g.advance(1000); } }
        else g.bad(b);
      });
    } };
  };

  /* move: copy the action, then tap done */
  E.move = function (cfg) {
    return { rounds: 6, run: function (g) { g.acts = K.shuffle(cfg.actions.slice()); this.round(g, 0); }, round: function (g, i) {
      var a = g.acts[i % g.acts.length], secs = cfg.secs || 5;
      g.prompt(F(cfg.prompt, { x: '<b class="big-letter">' + esc(T(a.n)) + '</b>' }), F(cfg.prompt, { x: T(a.n) }));
      g.arena.innerHTML = '<div class="movegame"><div class="moveanim">' + K.em(a.e) + '</div><div class="movetimer"><i style="animation-duration:' + secs + 's"></i></div><button class="btn big alt movedone" data-ok="1">✔ ' + esc(K.t('done')) + '</button></div>';
      var done = false;
      g.listen($('.movedone', g.arena), 'click', function () { if (done) return; done = true; g.ok(); g.advance(800); });
    } };
  };

  /* breathe: slow breaths with a growing circle */
  E.breathe = function (cfg) {
    return { rounds: 1, run: function (g) {
      var cycles = cfg.cycles || 3, c = 0;
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="breathe"><div class="bcircle"><span class="btxt"></span></div><button class="btn big" data-start="1">▶ ' + esc(K.t('play')) + '</button></div>';
      var circle = $('.bcircle', g.arena), txt = $('.btxt', g.arena), btn = $('[data-start]', g.arena);
      g.listen(btn, 'click', function () {
        btn.hidden = true;
        function cycle() {
          if (c >= cycles) { g.ok(); g.advance(500); return; }
          txt.textContent = T(cfg.inn); circle.classList.add('big'); K.note(330, 0, 1.2, 'sine', 0.08);
          g.later(function () { txt.textContent = T(cfg.out); circle.classList.remove('big'); K.note(262, 0, 1.2, 'sine', 0.08); }, 4000);
          g.later(function () { c++; cycle(); }, 8000);
        }
        cycle();
      });
    } };
  };

  /* body: tap the named part of the body */
  E.body = function (cfg) {
    var SKIN = '#c68642', SHIRT = '#4c6ef5', PANTS = '#364fc7';
    var svg = '<svg class="bodysvg" viewBox="0 0 200 350" role="img" aria-label="child">' +
      '<g data-part="leg"><rect x="70" y="215" width="27" height="100" rx="12" fill="' + PANTS + '"/><rect x="103" y="215" width="27" height="100" rx="12" fill="' + PANTS + '"/></g>' +
      '<g data-part="foot"><ellipse cx="80" cy="326" rx="22" ry="10" fill="#243447"/><ellipse cx="120" cy="326" rx="22" ry="10" fill="#243447"/></g>' +
      '<g data-part="arm"><rect x="24" y="112" width="28" height="82" rx="14" fill="' + SHIRT + '" transform="rotate(14 38 120)"/><rect x="148" y="112" width="28" height="82" rx="14" fill="' + SHIRT + '" transform="rotate(-14 162 120)"/></g>' +
      '<g data-part="hand"><circle cx="30" cy="206" r="15" fill="' + SKIN + '"/><circle cx="170" cy="206" r="15" fill="' + SKIN + '"/></g>' +
      '<g data-part="tummy"><rect x="56" y="108" width="88" height="112" rx="22" fill="' + SHIRT + '"/><circle cx="100" cy="172" r="26" fill="#5c7cfa"/></g>' +
      '<g data-part="head"><circle cx="100" cy="58" r="42" fill="' + SKIN + '"/><path d="M58 60 Q56 12 100 12 Q144 12 142 60 Q100 30 58 60Z" fill="#2b1b12"/></g>' +
      '<g data-part="ears"><circle cx="58" cy="64" r="11" fill="#b87333"/><circle cx="142" cy="64" r="11" fill="#b87333"/></g>' +
      '<g data-part="eyes"><circle cx="84" cy="58" r="9" fill="#fff"/><circle cx="116" cy="58" r="9" fill="#fff"/><circle cx="85" cy="59" r="4.5" fill="#243447"/><circle cx="117" cy="59" r="4.5" fill="#243447"/></g>' +
      '<g data-part="nose"><ellipse cx="100" cy="74" rx="8" ry="6" fill="#a9652b"/></g>' +
      '<g data-part="mouth"><path d="M82 90 Q100 106 118 90" stroke="#7a1f1f" stroke-width="5" fill="#fff" stroke-linecap="round"/></g></svg>';
    return { rounds: 8, run: function (g) { g.last = ''; this.round(g, 0); }, round: function (g) {
      var part, n = 0; do { part = K.pick(cfg.parts); n++; } while (part[0] === g.last && n < 20); g.last = part[0];
      var name = K.w(K.tx(part[1]));
      g.prompt(F(cfg.prompt, { x: '<b class="big-letter">' + esc(name) + '</b>' }), F(cfg.prompt, { x: name }));
      g.arena.innerHTML = '<div class="bodywrap" data-target="' + part[0] + '">' + svg + '</div>';
      var done = false;
      g.listen($('.bodywrap', g.arena), 'click', function (e) {
        var p = e.target.closest ? e.target.closest('[data-part]') : null; if (!p || done) return;
        if (p.getAttribute('data-part') === part[0]) { done = true; p.classList.add('hitpart'); g.ok(); K.say(name); g.advance(1100); } else { g.bad(); }
      });
    } };
  };

  /* ---- letters: first letter of a word, and the missing letter ---- */
  var AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  function bare(id) { var s = nm(id); if (K.lang() === 'fr') s = s.replace(/^(le |la |l’|les )/i, ''); return s; }
  function plain(s) { return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s; }
  function wordOK(id) { return /^[A-Za-z]{3,10}$/.test(plain(bare(id))) && K.emojiOK(K.ITEMS[id].e); }
  function lettersFor(target) { return K.shuffle([target].concat(K.sample(AZ, 2, target))); }
  K.test.wordFor = function (id) { return plain(bare(id)).toUpperCase(); };
  E.firstletter = function (cfg) {
    return { rounds: 6, run: function (g) { g.last = ''; this.round(g, 0); }, round: function (g) {
      var pool = cfg.bank.filter(wordOK), id; do { id = K.pick(pool); } while (id === g.last && pool.length > 1); g.last = id;
      var w = plain(bare(id)).toUpperCase(), L1 = w.charAt(0), opts = lettersFor(L1);
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="bigpic">' + K.pic(id) + '</div><div class="wordcap">' + esc(bare(id)) + '</div><div class="answers">' + opts.map(function (l) { return '<button class="ans"' + (l === L1 ? ' data-ok="1"' : '') + ' data-l="' + l + '"><b>' + l + '</b></button>'; }).join('') + '</div>';
      var done = false;
      g.listen($('.answers', g.arena), 'click', function (e) { var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return; if (b.getAttribute('data-ok')) { done = true; g.ok(b); K.say(bare(id)); g.advance(1100); } else g.bad(b); });
    } };
  };
  E.missingletter = function (cfg) {
    return { rounds: 6, run: function (g) { g.last = ''; this.round(g, 0); }, round: function (g) {
      var pool = cfg.bank.filter(wordOK), id; do { id = K.pick(pool); } while (id === g.last && pool.length > 1); g.last = id;
      var w = plain(bare(id)).toUpperCase(), hole = K.rand(0, w.length - 1), miss = w.charAt(hole), opts = lettersFor(miss);
      g.prompt(T(cfg.prompt), T(cfg.prompt));
      g.arena.innerHTML = '<div class="bigpic">' + K.pic(id) + '</div><div class="wordtiles">' + w.split('').map(function (c, i) { return '<span class="wt' + (i === hole ? ' q' : '') + '">' + (i === hole ? '?' : c) + '</span>'; }).join('') + '</div><div class="answers">' + opts.map(function (l) { return '<button class="ans"' + (l === miss ? ' data-ok="1"' : '') + ' data-l="' + l + '"><b>' + l + '</b></button>'; }).join('') + '</div>';
      var done = false;
      g.listen($('.answers', g.arena), 'click', function (e) { var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return; if (b.getAttribute('data-ok')) { done = true; $('.wt.q', g.arena).textContent = miss; g.ok(b); K.say(bare(id)); g.advance(1200); } else g.bad(b); });
    } };
  };
})();
