/* Smart School Kids: letter and number games. Each game is { id, rounds, run(g), round(g, i) }; see core.js for what "g" can do. */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  K.test = K.test || {};
  function maxN(g) { return [5, 8, 10][g.level - 1]; }
  var BCOL = ['#f06595', '#4c6ef5', '#fcc419', '#40c057', '#845ef7', '#ff6b6b', '#22b8cf', '#fd7e14'];

  /* ---------- Balloon Pop ---------- */
  K.game({
    id: 'balloon', rounds: 6,
    run: function (g) { this.round(g, 0); },
    round: function (g, i) {
      var pool = [['A', 'E', 'I', 'O', 'U', 'B', 'M'], 'ABCDEFGHIJKLMN'.split(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')][g.level - 1];
      var target = K.pick(pool), opts = K.shuffle([target].concat(K.sample(pool, 4, target)));
      g.prompt(K.t('p_balloon', { x: '<b class="big-letter">' + target + ' ' + target.toLowerCase() + '</b>' }), K.t('p_balloon', { x: target }));
      var html = '<div class="sky"><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i></div>';
      opts.forEach(function (L, n) {
        var dur = 9 + Math.random() * 5, delay = -(dur * (0.12 + Math.random() * 0.45));
        html += '<button class="balloon" data-l="' + L + '"' + (L === target ? ' data-ok="1"' : '') + ' aria-label="' + L + '" style="left:' + (6 + n * 18 + K.rand(0, 4)) + '%;--d:' + dur.toFixed(1) + 's;--dl:' + delay.toFixed(1) + 's">' + K.balloon(L, BCOL[(n + i) % BCOL.length]) + '</button>';
      });
      g.arena.innerHTML = html; g.arena.style.setProperty('--ah', (g.arena.clientHeight + 200) + 'px');
      var done = false;
      g.listen(g.arena, 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.balloon') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) { done = true; K.sfx('pop'); b.classList.add('pop'); g.ok(); g.advance(800); }
        else { g.bad(b); }
      });
    }
  });

  /* ---------- Trace a letter / number ---------- */
  function traceGame(id, pools, promptKey) {
    return {
      id: id, rounds: 3,
      run: function (g) { this.round(g, 0); },
      round: function (g, i) {
        var pool = pools[g.level - 1], ch = K.pick(pool);
        if (g.last === ch) ch = K.pick(pool); g.last = ch;
        g.prompt(K.t(promptKey, { x: '<b class="big-letter">' + ch + '</b>' }), K.t(promptKey, { x: ch }));
        g.arena.innerHTML = '<div class="trace-wrap"><canvas class="trace-guide" width="360" height="360"></canvas><canvas class="trace-draw" width="360" height="360"></canvas></div>' +
          '<div class="trace-btns"><button class="btn ghost" data-t="clear">' + K.esc(K.t('clear')) + '</button><button class="btn alt" data-t="check">✔ ' + K.esc(K.t('done')) + '</button></div><div class="trace-meter"><i></i></div>';
        var guide = $('.trace-guide', g.arena), draw = $('.trace-draw', g.arena), gx = guide.getContext('2d'), dx = draw.getContext('2d');
        function glyph(c, fill, stroke) {
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 300px Manrope, Arial, sans-serif';
          if (fill) { c.fillStyle = fill; c.fillText(ch, 180, 196); }
          if (stroke) { c.setLineDash([10, 9]); c.lineWidth = 3; c.strokeStyle = stroke; c.strokeText(ch, 180, 196); c.setLineDash([]); }
        }
        glyph(gx, '#eef1f5', '#9aa5b5');
        var mk = document.createElement('canvas'); mk.width = mk.height = 360; var mx = mk.getContext('2d'); glyph(mx, '#000', null);
        var mask = mx.getImageData(0, 0, 360, 360).data, maskN = 0, p;
        for (p = 3; p < mask.length; p += 4) if (mask[p] > 100) maskN++;
        var color = getComputedStyle($('.stage')).getPropertyValue('--zc').trim() || '#f06595';
        dx.lineCap = 'round'; dx.lineJoin = 'round'; dx.lineWidth = 34; dx.strokeStyle = color;
        var down = false, lx = 0, ly = 0, solved = false, drew = false;
        function pt(e) { var r = draw.getBoundingClientRect(); return { x: (e.clientX - r.left) * 360 / r.width, y: (e.clientY - r.top) * 360 / r.height }; }
        function measure() {
          var d = dx.getImageData(0, 0, 360, 360).data, tot = 0, cov = 0, q;
          for (q = 3; q < d.length; q += 4) { if (d[q] > 100) { tot++; if (mask[q] > 100) cov++; } }
          return { cov: maskN ? cov / maskN : 0, out: tot ? (tot - cov) / tot : 1, tot: tot };
        }
        function meter(m) { var bar = $('.trace-meter i', g.arena); if (bar) bar.style.width = Math.min(100, Math.round(m.cov / 0.7 * 100)) + '%'; }
        function success() {
          if (solved) return; solved = true; K.sfx('ok'); gx.clearRect(0, 0, 360, 360); glyph(gx, color, null); g.ok(); g.advance(1100);
        }
        function check(auto) {
          if (solved || !drew) return; var m = measure(); meter(m);
          if (m.cov >= 0.7 && m.out <= 0.5) success();
          else if (!auto) { g.bad(); dx.clearRect(0, 0, 360, 360); drew = false; meter({ cov: 0 }); }
        }
        g.listen(draw, 'pointerdown', function (e) { if (solved) return; down = true; draw.setPointerCapture && draw.setPointerCapture(e.pointerId); var q = pt(e); lx = q.x; ly = q.y; dx.beginPath(); dx.arc(lx, ly, 17, 0, 7); dx.fillStyle = color; dx.fill(); drew = true; e.preventDefault(); });
        g.listen(draw, 'pointermove', function (e) { if (!down) return; var q = pt(e); dx.beginPath(); dx.moveTo(lx, ly); dx.lineTo(q.x, q.y); dx.stroke(); lx = q.x; ly = q.y; });
        g.listen(draw, 'pointerup', function () { if (!down) return; down = false; check(true); });
        g.listen(draw, 'pointercancel', function () { down = false; });
        g.listen($('.trace-btns', g.arena), 'click', function (e) {
          var b = e.target.closest ? e.target.closest('[data-t]') : null; if (!b) return;
          if (b.getAttribute('data-t') === 'clear') { dx.clearRect(0, 0, 360, 360); drew = false; meter({ cov: 0 }); } else check(false);
        });
        K.test.solve = function () { dx.drawImage(mk, 0, 0); dx.globalCompositeOperation = 'source-in'; dx.fillStyle = color; dx.fillRect(0, 0, 360, 360); dx.globalCompositeOperation = 'source-over'; drew = true; check(false); };
        g.cleanups.push(function () { K.test.solve = null; });
      }
    };
  }
  K.game(traceGame('traceL', [['I', 'L', 'T', 'H', 'E', 'O', 'C'], 'ILTHEOCAUVKMNXZ'.split(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')], 'p_traceL'));
  K.game(traceGame('traceN', [['1', '2', '3', '4', '5'], ['1', '2', '3', '4', '5', '6', '7', '8'], ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']], 'p_traceN'));

  /* ---------- Feed the Monster ---------- */
  K.game({
    id: 'feed', rounds: 4,
    run: function (g) { g.lastN = 0; this.round(g, 0); },
    round: function (g, i) {
      var n; do { n = K.rand(1, maxN(g)); } while (n === g.lastN && maxN(g) > 1); g.lastN = n;
      var fruit = K.pick(K.FRUITS), total = Math.min(12, n + 3), eaten = 0, locked = false;
      g.prompt(K.t('p_feed', { n: '<b class="big-letter">' + n + '</b>' }), K.t('p_feed', { n: K.numWord(n) }));
      var fr = ''; for (var k = 0; k < total; k++) fr += '<button class="fruit" aria-label="' + fruit + '" style="animation-delay:' + (k * 0.05) + 's">' + fruit + '</button>';
      g.arena.innerHTML = '<div class="feed"><div class="want" aria-hidden="true">' + n + '</div><div class="monster-box">' + K.monster(K.pick(['#7048e8', '#f06595', '#20c997', '#ff922b']), 190) + '</div><div class="eaten" aria-live="polite">0</div><div class="fruits">' + fr + '</div></div>';
      var mon = $('.monster-box', g.arena), cnt = $('.eaten', g.arena);
      g.listen($('.fruits', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.fruit') : null; if (!b || b.disabled || locked) return;
        if (eaten >= n) { g.bad(b); g.kiki(K.t('tooMany', { n: n }), 'think'); return; }
        b.disabled = true; eaten++; K.sfx('chomp');
        var a = b.getBoundingClientRect(), m = mon.getBoundingClientRect(), ghost = document.createElement('span'); ghost.className = 'fruit-fly'; ghost.textContent = fruit;
        ghost.style.cssText = 'left:' + (a.left + a.width / 2) + 'px;top:' + (a.top + a.height / 2) + 'px';
        document.body.appendChild(ghost); b.style.visibility = 'hidden';
        var dx = (m.left + m.width / 2) - (a.left + a.width / 2), dy = (m.top + m.height * 0.62) - (a.top + a.height / 2);
        if (ghost.animate) { var an = ghost.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + (dy - 40) + 'px)) scale(1.2)', offset: 0.6 }, { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.2)' }], { duration: 520, easing: 'ease-in' }); an.onfinish = function () { ghost.remove(); }; } else ghost.remove();
        setTimeout(function () { ghost.remove(); }, 800);
        cnt.textContent = eaten; cnt.classList.remove('bump'); void cnt.offsetWidth; cnt.classList.add('bump'); mon.classList.remove('munch'); void mon.offsetWidth; mon.classList.add('munch');
        K.say(K.numWord(eaten));
        if (eaten === n) { locked = true; g.later(function () { mon.classList.add('happy'); g.ok(); g.kiki(K.t('yum'), 'cheer'); }, 450); g.advance(1500); }
      });
    }
  });

  /* ---------- How many? ---------- */
  K.game({
    id: 'count', rounds: 6,
    run: function (g) { g.lastN = 0; this.round(g, 0); },
    round: function (g, i) {
      var top = maxN(g), n; do { n = K.rand(1, top); } while (n === g.lastN && top > 1); g.lastN = n;
      var pics = ['🍎', '🐟', '🌟', '🦋', '🎈', '🐞', '🍓', '🐥'], pic = K.pick(pics);
      g.prompt(K.t('p_count'), K.t('p_count'));
      var opts = [n], cand = []; for (var x = Math.max(1, n - 2); x <= Math.min(top + 1, n + 2); x++) if (x !== n) cand.push(x);
      opts = K.shuffle(opts.concat(K.sample(cand, 2)));
      var items = ''; for (var k = 0; k < n; k++) items += '<span class="cobj" style="animation-delay:' + (k * 0.12) + 's">' + pic + '</span>';
      var ans = opts.map(function (v) { return '<button class="ans"' + (v === n ? ' data-ok="1"' : '') + ' data-n="' + v + '"><b>' + v + '</b><small>' + K.esc(K.numWord(v)) + '</small></button>'; }).join('');
      g.arena.innerHTML = '<div class="objs">' + items + '</div><div class="answers">' + ans + '</div>';
      for (var s = 1; s <= n; s++) (function (c) { g.later(function () { K.sfx('tap'); }, c * 120); })(s);
      var done = false;
      g.listen($('.answers', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.ans') : null; if (!b || done) return;
        if (b.getAttribute('data-ok')) { done = true; g.ok(b); K.say(K.numWord(n)); g.advance(1000); } else g.bad(b);
      });
    }
  });

  /* ---------- Which has more? ---------- */
  K.game({
    id: 'more', rounds: 5,
    run: function (g) { this.round(g, 0); },
    round: function (g, i) {
      var top = maxN(g), a = K.rand(1, top), b; do { b = K.rand(1, top); } while (b === a || (g.level === 1 && Math.abs(a - b) < 2 && top > 3));
      var pic = K.pick(['🍌', '🍓', '🐟', '🎈', '⭐', '🥚']);
      g.prompt(K.t('p_more'), K.t('p_more'));
      function plate(n) { var s = ''; for (var k = 0; k < n; k++) s += '<span class="cobj" style="animation-delay:' + (k * 0.08) + 's">' + pic + '</span>'; return '<button class="plate"' + (n === Math.max(a, b) ? ' data-ok="1"' : '') + ' data-n="' + n + '"><div class="plate-items">' + s + '</div></button>'; }
      g.arena.innerHTML = '<div class="plates">' + plate(a) + '<div class="vs" aria-hidden="true">?</div>' + plate(b) + '</div>';
      var done = false;
      g.listen($('.plates', g.arena), 'click', function (e) {
        var p = e.target.closest ? e.target.closest('.plate') : null; if (!p || done) return;
        if (p.getAttribute('data-ok')) { done = true; g.ok(p); K.say(K.numWord(Math.max(a, b))); g.advance(1000); } else g.bad(p);
      });
    }
  });

  /* ---------- Number path ---------- */
  K.game({
    id: 'path', rounds: 2,
    run: function (g) { this.round(g, 0); },
    round: function (g, i) {
      var n = maxN(g), cols = n <= 5 ? 3 : (n <= 8 ? 4 : 5), rows = 2, cells = [], r, c;
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) cells.push([c, r]);
      cells = K.shuffle(cells).slice(0, n);
      g.prompt(K.t('p_path'), K.t('p_path'));
      var pos = cells.map(function (cl) { return { x: (cl[0] + 0.5) / cols * 100 + K.rand(-4, 4), y: (cl[1] + 0.5) / rows * 100 + K.rand(-8, 8) }; });
      var html = '<svg class="pathsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="" fill="none" stroke="#ffd43b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
      pos.forEach(function (p, k) { html += '<button class="bub' + (k === 0 ? ' next' : '') + '" data-n="' + (k + 1) + '" style="left:' + p.x + '%;top:' + p.y + '%">' + (k + 1) + '</button>'; });
      g.arena.innerHTML = '<div class="pathbox">' + html + '</div>';
      var expect = 1, line = $('polyline', g.arena), pts = [];
      g.listen($('.pathbox', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('.bub') : null; if (!b || b.classList.contains('ok')) return;
        var v = +b.getAttribute('data-n');
        if (v === expect) {
          K.sfx('pop'); b.classList.remove('next'); b.classList.add('ok'); K.say(K.numWord(v)); pts.push(pos[v - 1].x + ',' + pos[v - 1].y); line.setAttribute('points', pts.join(' ')); expect++;
          var nx = $('.bub[data-n="' + expect + '"]', g.arena); if (nx) nx.classList.add('next');
          if (expect > n) { g.ok(); g.advance(1000); }
        } else g.bad(b);
      });
    }
  });
})();
