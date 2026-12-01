/* Smart School Kids: shapes, colours, patterns, animals and memory. */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  var SHCOL = { circle: '#fa5252', square: '#4c6ef5', triangle: '#fab005', star: '#ae3ec9', heart: '#e64980' };
  var shapeName = function (id) { for (var i = 0; i < K.SHAPES.length; i++) if (K.SHAPES[i][0] === id) return K.w(K.SHAPES[i][1]); return id; };

  /* ---------- Shape sorter (drag and drop) ---------- */
  K.game({
    id: 'sorter', rounds: 1,
    run: function (g) {
      var names = ['circle', 'triangle', 'star', 'square', 'heart'].slice(0, g.level + 2), n = names.length;
      g.prompt(K.t('p_sorter'), K.t('p_sorter'));
      var holeOrder = K.shuffle(names), pieceOrder = K.shuffle(names), html = '';
      holeOrder.forEach(function (s, k) { html += '<div class="hole" data-shape="' + s + '" style="left:' + ((k + 1) / (n + 1) * 100) + '%;top:30%">' + K.shapeSvg(s, '', 92, { hole: true }) + '</div>'; });
      pieceOrder.forEach(function (s, k) { html += '<div class="piece" role="button" tabindex="0" aria-label="' + K.esc(shapeName(s)) + '" data-shape="' + s + '" data-hx="' + ((k + 1) / (n + 1) * 100) + '" style="left:' + ((k + 1) / (n + 1) * 100) + '%;top:80%">' + K.shapeSvg(s, SHCOL[s], 92) + '</div>'; });
      g.arena.innerHTML = '<div class="sorter">' + html + '</div>';
      var box = $('.sorter', g.arena), placed = 0, drag = null;
      function frac(e) { var r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, r: r }; }
      g.listen(box, 'pointerdown', function (e) {
        var p = e.target.closest ? e.target.closest('.piece') : null; if (!p || p.classList.contains('placed')) return;
        drag = p; p.classList.add('drag'); p.classList.remove('back'); box.setPointerCapture && box.setPointerCapture(e.pointerId); K.sfx('tap'); K.say(shapeName(p.getAttribute('data-shape'))); e.preventDefault();
      });
      g.listen(box, 'pointermove', function (e) { if (!drag) return; var f = frac(e); drag.style.left = f.x + '%'; drag.style.top = f.y + '%'; });
      function release(e) {
        if (!drag) return; var f = frac(e), p = drag, s = p.getAttribute('data-shape'); drag = null; p.classList.remove('drag');
        var near = null, best = 1e9;
        $$holes().forEach(function (h) { var hx = parseFloat(h.style.left), hy = parseFloat(h.style.top), d = Math.sqrt(Math.pow((hx - f.x) * f.r.width / 100, 2) + Math.pow((hy - f.y) * f.r.height / 100, 2)); if (d < best) { best = d; near = h; } });
        if (near && best < 70 && !near.classList.contains('filled')) {
          if (near.getAttribute('data-shape') === s) {
            p.classList.add('placed'); near.classList.add('filled'); p.style.left = near.style.left; p.style.top = near.style.top; K.sfx('ok'); g.kiki(shapeName(s), 'cheer'); placed++;
            if (placed === n) { g.ok(); g.advance(800); }
            return;
          }
          g.bad(near);
        }
        p.classList.add('back'); p.style.left = p.getAttribute('data-hx') + '%'; p.style.top = '80%';
      }
      function $$holes() { return K.$$('.hole', g.arena); }
      g.listen(box, 'pointerup', release); g.listen(box, 'pointercancel', release);
    }
  });

  /* ---------- Colour splash ---------- */
  K.game({
    id: 'splash', rounds: 6,
    run: function (g) { g.pool = K.COLOURS.slice(0, [4, 6, 7][g.level - 1]); g.lastC = ''; this.round(g, 0); },
    round: function (g, i) {
      var tgt; do { tgt = K.pick(g.pool); } while (tgt[0] === g.lastC); g.lastC = tgt[0];
      var cnt = [4, 5, 6][g.level - 1], opts = K.shuffle([tgt].concat(K.sample(g.pool, cnt - 1, tgt)));
      var word = K.w(tgt[2]);
      g.prompt(K.t('p_splash', { x: '<b class="big-letter">' + K.esc(word) + '</b>' }), K.t('p_splash', { x: word }));
      var pots = opts.map(function (c) { return '<button class="pot"' + (c === tgt ? ' data-ok="1"' : '') + ' data-c="' + c[0] + '" aria-label="' + K.esc(K.w(c[2])) + '">' + K.pot(c[1], 96) + '</button>'; }).join('');
      g.arena.innerHTML = '<div class="splashwall">' + (g.blobs || '') + '</div><div class="pots">' + pots + '</div>';
      var wall = $('.splashwall', g.arena), done = false;
      g.listen($('.pots', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.pot') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) {
          done = true; K.sfx('whoosh');
          var x = K.rand(10, 80), y = K.rand(8, 70), sz = K.rand(90, 150);
          var blob = '<svg class="blob" viewBox="0 0 100 100" style="left:' + x + '%;top:' + y + '%;width:' + sz + 'px;height:' + sz + 'px"><path d="M50 6 C70 2 92 18 90 42 C98 62 80 94 52 92 C30 100 6 80 10 54 C2 32 24 8 50 6Z" fill="' + tgt[1] + '" opacity=".92"/><circle cx="28" cy="30" r="6" fill="#fff" opacity=".5"/></svg>';
          g.blobs = (g.blobs || '') + blob; wall.insertAdjacentHTML('beforeend', blob); g.ok(b); g.advance(900);
        } else g.bad(b);
      });
    }
  });

  /* ---------- Pattern train ---------- */
  K.game({
    id: 'pattern', rounds: 5,
    run: function (g) { this.round(g, 0); },
    round: function (g, i) {
      var kinds = [['AB'], ['AB', 'AAB', 'ABB'], ['AAB', 'ABB', 'ABC', 'AABB']][g.level - 1], kind = K.pick(kinds), syms = [];
      var shapes = K.shuffle(['circle', 'square', 'triangle', 'star', 'heart']), cols = K.shuffle(['#fa5252', '#4c6ef5', '#fab005', '#40c057', '#ae3ec9']);
      var useShape = Math.random() < 0.5;
      var key = function (c) { var k = c.charCodeAt(0) - 65; return useShape ? { sh: shapes[k], col: '#4c6ef5', id: shapes[k] } : { sh: 'circle', col: cols[k], id: cols[k] }; };
      var L = Math.min(7, kind.length * 2 + 1), seq = [], k;
      for (k = 0; k < L; k++) seq.push(key(kind.charAt(k % kind.length)));
      var ans = key(kind.charAt(L % kind.length)), pool = [];
      for (k = 0; k < 4; k++) { var o = key(String.fromCharCode(65 + k)); if (o.id !== ans.id) pool.push(o); }
      var opts = K.shuffle([ans].concat(K.sample(pool, 2)));
      g.prompt(K.t('p_pattern'), K.t('p_pattern'));
      var car = function (s) { return '<div class="car"><div class="car-box">' + K.shapeSvg(s.sh, s.col, 52) + '</div><i class="wh w1"></i><i class="wh w2"></i></div>'; };
      var train = '<div class="engine" aria-hidden="true">🚂</div>' + seq.map(car).join('') + '<div class="car q"><div class="car-box">?</div><i class="wh w1"></i><i class="wh w2"></i></div>';
      var optH = opts.map(function (o) { return '<button class="opt"' + (o.id === ans.id ? ' data-ok="1"' : '') + '>' + K.shapeSvg(o.sh, o.col, 72) + '</button>'; }).join('');
      g.arena.innerHTML = '<div class="track"><div class="train">' + train + '</div></div><div class="answers">' + optH + '</div>';
      var done = false;
      g.listen($('.answers', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.opt') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) { done = true; var q = $('.car.q .car-box', g.arena); q.innerHTML = K.shapeSvg(ans.sh, ans.col, 52); $('.car.q', g.arena).classList.add('fill'); g.ok(b); g.advance(1100); } else g.bad(b);
      });
    }
  });

  /* ---------- Animal friends ---------- */
  K.game({
    id: 'animals', rounds: 6,
    run: function (g) { g.lastA = ''; this.round(g, 0); },
    round: function (g, i) {
      var tgt; do { tgt = K.pick(K.ANIMALS); } while (tgt[0] === g.lastA); g.lastA = tgt[0];
      var cnt = [3, 4, 6][g.level - 1], opts = K.shuffle([tgt].concat(K.sample(K.ANIMALS, cnt - 1, tgt)));
      var nm = K.w(tgt[2]);
      g.prompt(K.t('p_animals', { x: '<b class="big-letter">' + K.esc(nm) + '</b>' }), K.t('p_animals', { x: nm }));
      g.arena.innerHTML = '<div class="anigrid c' + cnt + '">' + opts.map(function (a) { return '<button class="ani"' + (a === tgt ? ' data-ok="1"' : '') + ' data-id="' + a[0] + '" aria-label="' + K.esc(K.w(a[2])) + '"><span class="ani-e">' + a[1] + '</span></button>'; }).join('') + '</div>';
      var done = false;
      g.listen($('.anigrid', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.ani') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) { done = true; b.classList.add('hop'); b.insertAdjacentHTML('beforeend', '<span class="ani-name">' + K.esc(nm) + '</span>'); g.ok(b); g.advance(1300); } else g.bad(b);
      });
    }
  });

  /* ---------- Memory match ---------- */
  K.game({
    id: 'memory', rounds: 1,
    run: function (g) {
      var pairs = [3, 4, 6][g.level - 1], pics = K.sample(K.ANIMALS, pairs), deck = K.shuffle(pics.concat(pics)), first = null, lock = false, found = 0;
      g.prompt(K.t('p_memory'), K.t('p_memory'));
      g.starsEarned = function () { return this.mistakes <= pairs ? 3 : (this.mistakes <= pairs * 2 ? 2 : 1); };
      g.arena.innerHTML = '<div class="memgrid c' + (pairs * 2) + '">' + deck.map(function (a, k) { return '<button class="mcard" data-k="' + a[0] + '" data-i="' + k + '" aria-label="?"><span class="mf mb">❓</span><span class="mf mfront">' + a[1] + '</span></button>'; }).join('') + '</div>';
      g.listen($('.memgrid', g.arena), 'click', function (e) {
        var c = e.target.closest ? e.target.closest('.mcard') : null; if (!c || lock || c.classList.contains('up') || c.classList.contains('done')) return;
        c.classList.add('up'); K.sfx('flip');
        if (!first) { first = c; return; }
        var a = first, b = c; first = null; lock = true;
        if (a.getAttribute('data-k') === b.getAttribute('data-k')) {
          g.later(function () { a.classList.add('done'); b.classList.add('done'); K.sfx('ok'); g.kiki(K.w(K.ANIMALS.filter(function (x) { return x[0] === a.getAttribute('data-k'); })[0][2]), 'cheer'); lock = false; found++; if (found === pairs) { g.ok(); g.advance(700); } }, 450);
        } else {
          g.mistakes++;
          g.later(function () { a.classList.remove('up'); b.classList.remove('up'); lock = false; }, 950);
        }
      });
    }
  });
})();
