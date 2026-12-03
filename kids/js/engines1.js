/* Pre-Primary Smart School App: game engines, part 1.
   An engine turns a small description (a word bank, some bins, some steps...) into a complete game, so one piece of code
   powers many lessons. Pictures are emoji; if a phone is too old to draw one, the word is shown in its place. */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  K.test = K.test || {};
  K.engines = K.engines || {};
  K.ITEMS = K.ITEMS || {};
  var ITEMS = K.ITEMS;

  /* ---- vocabulary: K.W('lion', emoji, 'English|Français|Kinyarwanda') ---- */
  K.W = function (id, e, names) { var p = names.split('|'); ITEMS[id] = { id: id, e: e, n: { en: p[0], fr: p[1] || p[0], rw: p[2] || p[0] } }; return ITEMS[id]; };
  K.T = function (x) { return typeof x === 'string' ? x : K.w(x); };                       // text in the current language
  K.F = function (tpl, vars) { var s = K.T(tpl); Object.keys(vars || {}).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); }); return s; };
  K.nm = function (id) { return ITEMS[id] ? K.w(ITEMS[id].n) : id; };
  K.tx = function (s) { var p = s.split('|'); return { en: p[0], fr: p[1] || p[0], rw: p[2] || p[0] }; };   // 'a|b|c' -> text object

  // can this phone draw the emoji? (compares it with the "missing glyph" box)
  var emojiCache = {}, cv = null;
  K.emojiOK = function (e) {
    if (e in emojiCache) return emojiCache[e];
    var ok = true;
    try {
      if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = 40; }
      var c = cv.getContext('2d', { willReadFrequently: true });
      var draw = function (s) { c.clearRect(0, 0, 40, 40); c.font = '28px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textBaseline = 'top'; c.fillText(s, 3, 3); return c.getImageData(0, 0, 40, 40).data; };
      var a = draw(e), b = draw('􏿾'), same = true, any = false, i;
      for (i = 0; i < a.length; i += 4) { if (a[i + 3] > 20) any = true; if (a[i + 3] !== b[i + 3]) same = false; }
      ok = any && !same;
    } catch (x) { ok = true; }
    emojiCache[e] = ok; return ok;
  };
  K.em = function (e) { return K.emojiOK(e) ? e : '□'; };
  K.pic = function (id) {
    var i = ITEMS[id]; if (!i) return '';
    if (K.IMG && K.IMG[id]) return '<span class="em"><img class="bookpic" src="' + K.IMG[id] + '" alt="" draggable="false"></span>';
    return K.emojiOK(i.e) ? '<span class="em">' + i.e + '</span>' : '<span class="em txtpic">' + K.esc(K.nm(id)) + '</span>';
  };
  var L = function (g, a) { return a[Math.min(g.level, a.length) - 1]; };
  K.L = L;
  var nm = K.nm, F = K.F, T = K.T, esc = K.esc;
  function bigName(s) { return '<b class="big-letter">' + esc(s) + '</b>'; }
  function pickNot(arr, last) { var x; var tries = 0; do { x = K.pick(arr); tries++; } while (x === last && arr.length > 1 && tries < 20); return x; }

  /* ---- find: a name is given, tap the matching picture ---- */
  K.engines.find = function (cfg) {
    return {
      rounds: cfg.rounds || 6,
      run: function (g) { g.last = ''; this.round(g, 0); },
      round: function (g) {
        var tgt = pickNot(cfg.bank, g.last); g.last = tgt;
        var n = Math.min(L(g, cfg.n || [3, 4, 6]), cfg.bank.length), opts = K.shuffle([tgt].concat(K.sample(cfg.bank, n - 1, tgt)));
        g.prompt(F(cfg.prompt, { x: bigName(nm(tgt)) }), F(cfg.prompt, { x: nm(tgt) }));
        g.arena.innerHTML = '<div class="anigrid c' + n + '">' + opts.map(function (id) { return '<button class="ani"' + (id === tgt ? ' data-ok="1"' : '') + ' data-id="' + id + '" aria-label="' + esc(nm(id)) + '"><span class="ani-e">' + K.pic(id) + '</span></button>'; }).join('') + '</div>';
        var done = false;
        g.listen($('.anigrid', g.arena), 'click', function (e) {
          var b = e.target.closest ? e.target.closest('.ani') : null; if (!b || done) return;
          if (b.getAttribute('data-ok')) { done = true; b.classList.add('hop'); b.insertAdjacentHTML('beforeend', '<span class="ani-name">' + esc(nm(tgt)) + '</span>'); g.ok(b); g.advance(1300); } else g.bad(b);
        });
      }
    };
  };

  /* ---- name: a picture is shown, tap its word ---- */
  K.engines.name = function (cfg) {
    return {
      rounds: cfg.rounds || 6,
      run: function (g) { g.last = ''; this.round(g, 0); },
      round: function (g) {
        var tgt = pickNot(cfg.bank, g.last); g.last = tgt;
        var opts = K.shuffle([tgt].concat(K.sample(cfg.bank, 2, tgt)));
        g.prompt(T(cfg.prompt), T(cfg.prompt));
        g.arena.innerHTML = '<div class="bigpic">' + K.pic(tgt) + '</div><div class="answers">' + opts.map(function (id) { return '<button class="ans txt"' + (id === tgt ? ' data-ok="1"' : '') + '><b>' + esc(nm(id)) + '</b></button>'; }).join('') + '</div>';
        var done = false;
        g.listen($('.answers', g.arena), 'click', function (e) {
          var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return;
          if (b.getAttribute('data-ok')) { done = true; g.ok(b); K.say(nm(tgt)); g.advance(1100); } else g.bad(b);
        });
      }
    };
  };

  /* ---- relate: a picture is shown, tap the picture that goes with it ---- */
  K.engines.relate = function (cfg) {
    return {
      rounds: cfg.rounds || 6,
      run: function (g) { g.last = -1; this.round(g, 0); },
      round: function (g) {
        var pi; do { pi = K.rand(0, cfg.pairs.length - 1); } while (pi === g.last && cfg.pairs.length > 1); g.last = pi;
        var a = cfg.pairs[pi][0], b = cfg.pairs[pi][1];
        var valid = cfg.pairs.filter(function (p) { return p[0] === a; }).map(function (p) { return p[1]; });
        var pool = []; cfg.pairs.forEach(function (p) { if (valid.indexOf(p[1]) < 0 && pool.indexOf(p[1]) < 0) pool.push(p[1]); });
        var n = Math.min(L(g, cfg.n || [3, 3, 4]), pool.length + 1), opts = K.shuffle([b].concat(K.sample(pool, n - 1)));
        g.prompt(F(cfg.prompt, { x: bigName(nm(a)) }), F(cfg.prompt, { x: nm(a) }));
        g.arena.innerHTML = '<div class="relhead"><div class="rel-a">' + K.pic(a) + '<small>' + esc(nm(a)) + '</small></div></div><div class="anigrid c' + (n > 3 ? 4 : n) + '">' +
          opts.map(function (id) { return '<button class="ani"' + (id === b ? ' data-ok="1"' : '') + ' data-id="' + id + '" aria-label="' + esc(nm(id)) + '"><span class="ani-e">' + K.pic(id) + '</span><span class="ani-cap">' + esc(nm(id)) + '</span></button>'; }).join('') + '</div>';
        var done = false;
        g.listen($('.anigrid', g.arena), 'click', function (e) {
          var x = e.target.closest ? e.target.closest('.ani') : null; if (!x || done) return;
          if (x.getAttribute('data-ok')) { done = true; x.classList.add('hop'); g.ok(x); K.say(nm(b)); g.advance(1300); } else g.bad(x);
        });
      }
    };
  };

  /* ---- sort: put each picture into the right box (tap the picture, then the box, or drag it) ---- */
  K.engines.sort = function (cfg) {
    return {
      rounds: cfg.rounds || 2,
      run: function (g) { this.round(g, 0); },
      round: function (g) {
        var per = L(g, cfg.per || [4, 6, 6]), bins = cfg.bins, byBin = {};
        bins.forEach(function (b) { byBin[b.id] = []; });
        cfg.items.forEach(function (it) { if (byBin[it[1]]) byBin[it[1]].push(it[0]); });
        var take = Math.ceil(per / bins.length), items = [];
        bins.forEach(function (b) { K.sample(byBin[b.id], take).forEach(function (id) { items.push([id, b.id]); }); });
        items = K.shuffle(items).slice(0, per);
        g.prompt(T(cfg.prompt), T(cfg.prompt));
        g.arena.innerHTML = '<div class="sortgame"><div class="sg-tray">' + items.map(function (it) { return '<button class="sg-item" data-id="' + it[0] + '" data-bin="' + it[1] + '" aria-label="' + esc(nm(it[0])) + '"><span class="sg-e">' + K.pic(it[0]) + '</span><small>' + esc(nm(it[0])) + '</small></button>'; }).join('') + '</div>' +
          '<div class="sg-bins c' + bins.length + '">' + bins.map(function (b) { return '<button class="sg-bin" data-bin="' + b.id + '"><span class="sg-be">' + K.em(b.e) + '</span><b>' + esc(T(b.t)) + '</b><span class="sg-fill"></span></button>'; }).join('') + '</div></div>';
        var tray = $('.sg-tray', g.arena), sel = null, left = items.length, dragged = false;
        function place(item, bin) {
          if (!item || !bin) return;
          if (item.getAttribute('data-bin') === bin.getAttribute('data-bin')) {
            K.sfx('pop'); bin.classList.add('hit'); setTimeout(function () { bin.classList.remove('hit'); }, 350);
            $('.sg-fill', bin).insertAdjacentHTML('beforeend', '<span class="mini">' + $('.sg-e', item).innerHTML + '</span>');
            item.classList.add('gone'); sel = null; left--;
            if (left === 0) { g.ok(); g.advance(900); }
          } else { g.bad(item); bin.classList.remove('shake'); void bin.offsetWidth; bin.classList.add('shake'); }
        }
        g.listen(tray, 'click', function (e) {
          if (dragged) { dragged = false; return; }
          var b = e.target.closest ? e.target.closest('.sg-item') : null; if (!b || b.classList.contains('gone')) return;
          K.$$('.sg-item', tray).forEach(function (x) { x.classList.toggle('sel', x === b && !b.classList.contains('sel')); }); sel = b.classList.contains('sel') ? b : null; K.sfx('tap'); K.say(nm(b.getAttribute('data-id')));
        });
        g.listen($('.sg-bins', g.arena), 'click', function (e) { var bin = e.target.closest ? e.target.closest('.sg-bin') : null; if (bin && sel) place(sel, bin); });
        // dragging with a finger or mouse
        var drag = null;
        g.listen(tray, 'pointerdown', function (e) {
          var b = e.target.closest ? e.target.closest('.sg-item') : null; if (!b || b.classList.contains('gone')) return;
          drag = { el: b, x: e.clientX, y: e.clientY, ghost: null };
        });
        g.listen(document, 'pointermove', function (e) {
          if (!drag) return;
          if (!drag.ghost && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 10) {
            var gh = drag.el.cloneNode(true); gh.className = 'sg-ghost'; document.body.appendChild(gh); drag.ghost = gh; drag.el.classList.add('lifted'); K.say(nm(drag.el.getAttribute('data-id')));
          }
          if (drag.ghost) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; e.preventDefault(); }
        }, { passive: false });
        function drop(e) {
          if (!drag) return; var d = drag; drag = null;
          if (d.ghost) {
            dragged = true; d.ghost.style.display = 'none';
            var under = document.elementFromPoint(e.clientX, e.clientY), bin = under && under.closest ? under.closest('.sg-bin') : null;
            d.ghost.remove(); d.el.classList.remove('lifted'); if (bin) place(d.el, bin);
            setTimeout(function () { dragged = false; }, 50);
          }
        }
        g.listen(document, 'pointerup', drop); g.listen(document, 'pointercancel', drop);
        g.cleanups.push(function () { K.$$('.sg-ghost').forEach(function (x) { x.remove(); }); });
      }
    };
  };

  /* ---- order: put the steps in the right order ---- */
  K.engines.order = function (cfg) {
    return {
      rounds: Math.min(cfg.rounds || 2, cfg.seqs.length),
      run: function (g) { g.seqs = K.shuffle(cfg.seqs.slice()); this.round(g, 0); },
      round: function (g, i) {
        var seq = g.seqs[i % g.seqs.length], steps = seq.s.map(function (s, k) { return { i: k, s: s }; });
        g.prompt(F(cfg.prompt, { x: seq.t ? T(seq.t) : '' }), F(cfg.prompt, { x: seq.t ? T(seq.t) : '' }));
        function face(s) { if (s && s.c) return '<span class="st-e"><i class="chipc" style="background:' + s.c + '"></i></span>' + (s.n ? '<small>' + esc(T(s.n)) + '</small>' : ''); if (s && s.t != null) return '<span class="st-e txtbig">' + esc(s.t) + '</span>'; return typeof s === 'string' ? '<span class="st-e">' + K.pic(s) + '</span><small>' + esc(nm(s)) + '</small>' : '<span class="st-e">' + (s.e ? K.em(s.e) : '') + '</span>' + (s.n ? '<small>' + esc(T(s.n)) + '</small>' : ''); }
        g.arena.innerHTML = '<div class="ordergame"><div class="slots">' + steps.map(function (s, k) { return '<div class="slot" data-k="' + k + '"><b>' + (k + 1) + '</b></div>'; }).join('') + '</div>' +
          '<div class="steps">' + K.shuffle(steps).map(function (s) { return '<button class="step" data-i="' + s.i + '">' + face(s.s) + '</button>'; }).join('') + '</div></div>';
        var next = 0, box = $('.ordergame', g.arena);
        g.listen($('.steps', g.arena), 'click', function (e) {
          var b = e.target.closest ? e.target.closest('.step') : null; if (!b || b.classList.contains('placed')) return;
          if (+b.getAttribute('data-i') === next) {
            K.sfx('pop'); b.classList.add('placed'); var slot = $('.slot[data-k="' + next + '"]', box); slot.innerHTML = '<b>' + (next + 1) + '</b>' + b.innerHTML; slot.classList.add('filled'); b.classList.add('gone'); next++;
            if (next === steps.length) { g.ok(); g.advance(1100); }
          } else g.bad(b);
        });
      }
    };
  };

  /* ---- odd: three belong together, one does not ---- */
  K.engines.odd = function (cfg) {
    return {
      rounds: cfg.rounds || 6,
      run: function (g) { g.last = ''; this.round(g, 0); },
      round: function (g) {
        var a, b; do { a = K.pick(cfg.groups); b = K.pick(cfg.groups); } while (a === b || (a.id + b.id) === g.last); g.last = a.id + b.id;
        var odd = K.pick(b.items), three = K.sample(a.items, 3), opts = K.shuffle(three.concat([odd]));
        g.prompt(T(cfg.prompt), T(cfg.prompt));
        g.arena.innerHTML = '<div class="anigrid c4">' + opts.map(function (id) { return '<button class="ani"' + (id === odd ? ' data-ok="1"' : '') + ' aria-label="' + esc(nm(id)) + '"><span class="ani-e">' + K.pic(id) + '</span></button>'; }).join('') + '</div>';
        var done = false;
        g.listen($('.anigrid', g.arena), 'click', function (e) {
          var x = e.target.closest ? e.target.closest('.ani') : null; if (!x || done) return;
          if (x.getAttribute('data-ok')) { done = true; x.classList.add('hop'); x.insertAdjacentHTML('beforeend', '<span class="ani-name">' + esc(nm(odd)) + '</span>'); g.ok(x); g.advance(1300); } else g.bad(x);
        });
      }
    };
  };

  /* ---- match: turn the cards and find the pairs that belong together ---- */
  K.engines.match = function (cfg) {
    return {
      rounds: 1,
      run: function (g) {
        var pairs = Math.min(L(g, cfg.n || [3, 4, 5]), cfg.pairs.length), pick = K.sample(cfg.pairs, pairs), first = null, lock = false, found = 0;
        g.prompt(T(cfg.prompt), T(cfg.prompt));
        g.starsEarned = function () { return this.mistakes <= pairs ? 3 : (this.mistakes <= pairs * 2 ? 2 : 1); };
        var cards = []; pick.forEach(function (p, k) { cards.push({ k: k, f: p[0] }); cards.push({ k: k, f: p[1] }); }); cards = K.shuffle(cards);
        function face(f) { return typeof f === 'string' && ITEMS[f] ? K.pic(f) : '<span class="em">' + esc(T(f)) + '</span>'; }
        g.arena.innerHTML = '<div class="memgrid c' + (pairs * 2) + '">' + cards.map(function (c, i) { return '<button class="mcard" data-k="' + c.k + '" data-i="' + i + '" aria-label="?"><span class="mf mb">❓</span><span class="mf mfront">' + face(c.f) + '</span></button>'; }).join('') + '</div>';
        g.listen($('.memgrid', g.arena), 'click', function (e) {
          var c = e.target.closest ? e.target.closest('.mcard') : null; if (!c || lock || c.classList.contains('up') || c.classList.contains('done')) return;
          c.classList.add('up'); K.sfx('flip'); if (!first) { first = c; return; }
          var a = first, b = c; first = null; lock = true;
          if (a.getAttribute('data-k') === b.getAttribute('data-k')) { g.later(function () { a.classList.add('done'); b.classList.add('done'); K.sfx('ok'); lock = false; found++; if (found === pairs) { g.ok(); g.advance(700); } }, 450); }
          else { g.mistakes++; g.later(function () { a.classList.remove('up'); b.classList.remove('up'); lock = false; }, 950); }
        });
      }
    };
  };

  /* ---- quiz: a picture and a question, a few answers ---- */
  K.engines.quiz = function (cfg) {
    return {
      rounds: cfg.rounds || 6,
      run: function (g) { g.pool = K.shuffle((cfg.qs || []).slice()); g.qi = 0; this.round(g, 0); },
      round: function (g) {
        var q = cfg.gen ? cfg.gen(g) : g.pool[g.qi++ % g.pool.length];
        g.prompt(T(q.q), T(q.q));
        var opts = K.shuffle(q.a.slice());
        var pic = q.p ? '<div class="quizpic">' + (q.p.charAt && q.p.charAt(0) === '<' ? q.p : K.em(q.p)) + '</div>' : '';
        g.arena.innerHTML = pic + '<div class="qopts' + (opts.length > 3 ? ' four' : '') + '">' + opts.map(function (o) {
          return '<button class="qopt"' + (o.ok ? ' data-ok="1"' : '') + '>' + (o.h ? '<span class="qe">' + o.h + '</span>' : '') + (o.e ? '<span class="qe">' + K.em(o.e) + '</span>' : '') + (o.t ? '<b>' + esc(T(o.t)) + '</b>' : '') + '</button>';
        }).join('') + '</div>';
        var done = false;
        g.listen($('.qopts', g.arena), 'click', function (e) {
          var b = e.target.closest ? e.target.closest('.qopt') : null; if (!b || done) return;
          if (b.getAttribute('data-ok')) { done = true; g.ok(b); g.advance(1100); } else g.bad(b);
        });
      }
    };
  };
})();
