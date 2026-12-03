/* Smart School Kids: Magic Paint (brush, fill bucket, stamps, pictures to colour) and Piano Songs. */
(function () {
  'use strict';
  var K = window.K, $ = K.$;
  K.test = K.test || {};

  /* ---------- Magic Paint ---------- */
  var PCOL = ['#e03131', '#f76707', '#fcc419', '#40c057', '#1c7ed6', '#7048e8', '#e64980', '#8a5a2b', '#212529', '#ffffff'];
  var STAMPS = ['⭐', '🌈', '🐘', '🦁', '🌸', '🦋', '❤️', '🚀'];
  var W = 640, H = 480;
  K.game({
    id: 'paint', rounds: 1,
    run: function (g) {
      g.prompt(K.t('p_paint'), K.t('p_paint'));
      var pics = ['blank', 'sun', 'house', 'fish', 'flower'];
      g.arena.innerHTML =
        '<div class="paint">' +
        '<div class="p-pics" role="group" aria-label="' + K.esc(K.t('pickPic')) + '">' + pics.map(function (p, i) { return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-pic="' + p + '">' + (p === 'blank' ? '□ ' + K.esc(K.t('blank')) : ({ sun: '☀️', house: '🏠', fish: '🐟', flower: '🌼' })[p]) + '</button>'; }).join('') + '</div>' +
        '<div class="p-main"><div class="p-tools">' +
        '<div class="p-colours" role="group" aria-label="colours">' + PCOL.map(function (c, i) { return '<button class="sw' + (i === 0 ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>'; }).join('') + '</div>' +
        '<div class="p-modes" role="group"><button class="tool on" data-m="brush" aria-label="' + K.esc(K.t('brush')) + '" title="' + K.esc(K.t('brush')) + '">🖌️</button><button class="tool" data-m="bucket" aria-label="' + K.esc(K.t('bucket')) + '" title="' + K.esc(K.t('bucket')) + '">🪣</button><button class="tool" data-m="eraser" aria-label="' + K.esc(K.t('eraser')) + '" title="' + K.esc(K.t('eraser')) + '">🧽</button><button class="tool" data-m="stamp" aria-label="' + K.esc(K.t('stamp')) + '" title="' + K.esc(K.t('stamp')) + '">⭐</button></div>' +
        '<div class="p-sizes" role="group"><button class="sz" data-s="8" aria-label="' + K.esc(K.t('size')) + ' 1"><i style="width:8px;height:8px"></i></button><button class="sz on" data-s="18" aria-label="' + K.esc(K.t('size')) + ' 2"><i style="width:16px;height:16px"></i></button><button class="sz" data-s="34" aria-label="' + K.esc(K.t('size')) + ' 3"><i style="width:26px;height:26px"></i></button></div>' +
        '<div class="p-stamps" hidden>' + STAMPS.map(function (s, i) { return '<button class="st' + (i === 0 ? ' on' : '') + '" data-st="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
        '<div class="p-acts"><button class="btn small ghost" data-a="undo">↶ ' + K.esc(K.t('undo')) + '</button><button class="btn small ghost" data-a="clear">🗑 ' + K.esc(K.t('clear')) + '</button></div></div>' +
        '<div class="p-board"><canvas class="p-paint" width="' + W + '" height="' + H + '"></canvas><canvas class="p-line" width="' + W + '" height="' + H + '"></canvas></div></div>' +
        '<div class="p-foot"><button class="btn alt" data-a="save">💾 ' + K.esc(K.t('save')) + '</button><button class="btn ghost" data-a="dl">⬇ ' + K.esc(K.t('download')) + '</button></div></div>';
      var paint = $('.p-paint', g.arena), line = $('.p-line', g.arena), px = paint.getContext('2d'), lx = line.getContext('2d');
      var mode = 'brush', color = PCOL[0], size = 18, stamp = STAMPS[0], down = false, last = null, undo = [];
      px.lineCap = 'round'; px.lineJoin = 'round';
      function snap() { try { undo.push(px.getImageData(0, 0, W, H)); if (undo.length > 10) undo.shift(); } catch (e) {} }
      function pt(e) { var r = paint.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
      function drawPic(name) {
        lx.clearRect(0, 0, W, H); undo = [];
        if (name === 'blank' || !K.PICTURES[name]) return;
        lx.save(); lx.scale(W / 400, H / 300); lx.lineWidth = 5; lx.lineCap = 'round'; lx.lineJoin = 'round'; lx.strokeStyle = '#212529';
        K.PICTURES[name].forEach(function (d) { lx.stroke(new Path2D(d)); }); lx.restore();
      }
      // fill the region under (x, y) that is bounded by the outline drawing
      function fill(x, y, col) {
        x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
        var ld = lx.getImageData(0, 0, W, H).data, pd = px.getImageData(0, 0, W, H), d = pd.data;
        if (ld[(y * W + x) * 4 + 3] > 90) return;   // tapped on the outline itself
        var c = document.createElement('canvas').getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 1, 1); var rgb = c.getImageData(0, 0, 1, 1).data;
        var seen = new Uint8Array(W * H), stack = [y * W + x], idx, cx, cy, o;
        while (stack.length) {
          idx = stack.pop(); if (seen[idx]) continue; seen[idx] = 1; o = idx * 4; if (ld[o + 3] > 90) continue;
          d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255; cx = idx % W; cy = (idx / W) | 0;
          if (cx > 0) stack.push(idx - 1); if (cx < W - 1) stack.push(idx + 1); if (cy > 0) stack.push(idx - W); if (cy < H - 1) stack.push(idx + W);
        }
        px.putImageData(pd, 0, 0);
      }
      function compose(w, h) {
        var c = document.createElement('canvas'); c.width = w; c.height = h; var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(paint, 0, 0, w, h); cx.drawImage(line, 0, 0, w, h); return c;
      }
      g.listen(line, 'pointerdown', function (e) {
        var p = pt(e); e.preventDefault(); snap();
        if (mode === 'bucket') { fill(p.x, p.y, color); K.sfx('whoosh'); return; }
        if (mode === 'stamp') { px.font = '72px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText(stamp, p.x, p.y); K.sfx('pop'); return; }
        down = true; last = p; line.setPointerCapture && line.setPointerCapture(e.pointerId);
        px.globalCompositeOperation = mode === 'eraser' ? 'destination-out' : 'source-over'; px.strokeStyle = color; px.fillStyle = color; px.lineWidth = mode === 'eraser' ? size * 1.6 : size;
        px.beginPath(); px.arc(p.x, p.y, px.lineWidth / 2, 0, 7); px.fill();
      });
      g.listen(line, 'pointermove', function (e) { if (!down) return; var p = pt(e); px.beginPath(); px.moveTo(last.x, last.y); px.lineTo(p.x, p.y); px.stroke(); last = p; });
      function up() { down = false; px.globalCompositeOperation = 'source-over'; }
      g.listen(line, 'pointerup', up); g.listen(line, 'pointercancel', up);
      g.listen($('.paint', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
        function one(sel, el) { K.$$(sel, g.arena).forEach(function (x) { x.classList.toggle('on', x === el); }); }
        if (b.hasAttribute('data-pic')) { one('[data-pic]', b); drawPic(b.getAttribute('data-pic')); px.clearRect(0, 0, W, H); K.sfx('tap'); }
        else if (b.hasAttribute('data-c')) { color = b.getAttribute('data-c'); one('.sw', b); if (mode === 'eraser' || mode === 'stamp') { mode = 'brush'; one('.tool', $('[data-m="brush"]', g.arena)); $('.p-stamps', g.arena).hidden = true; } K.sfx('tap'); }
        else if (b.hasAttribute('data-m')) { mode = b.getAttribute('data-m'); one('.tool', b); $('.p-stamps', g.arena).hidden = mode !== 'stamp'; K.sfx('tap'); }
        else if (b.hasAttribute('data-s')) { size = +b.getAttribute('data-s'); one('.sz', b); K.sfx('tap'); }
        else if (b.hasAttribute('data-st')) { stamp = b.getAttribute('data-st'); one('.st', b); K.sfx('tap'); }
        else if (b.getAttribute('data-a') === 'undo') { var s = undo.pop(); if (s) px.putImageData(s, 0, 0); }
        else if (b.getAttribute('data-a') === 'clear') { snap(); px.clearRect(0, 0, W, H); K.sfx('whoosh'); }
        else if (b.getAttribute('data-a') === 'save') {
          var th = compose(320, 240), url = ''; try { url = th.toDataURL('image/jpeg', 0.72); } catch (er) {}
          if (url) { K.S.art.unshift(url); K.S.art = K.S.art.slice(0, 6); K.save(); }
          b.textContent = '✔ ' + K.t('saved'); g.finish(3);
        } else if (b.getAttribute('data-a') === 'dl') { var a = document.createElement('a'); a.download = 'my-picture.png'; a.href = compose(W, H).toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }
      });
      K.test.paint = { fill: function (x, y, c) { fill(x, y, c); }, pixel: function (x, y) { var d = px.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2], d[3]]; }, pic: drawPic };
      g.cleanups.push(function () { K.test.paint = null; });
    }
  });

  /* ---------- Piano Songs ---------- */
  var KEYS = [['C', '#e03131'], ['D', '#f76707'], ['E', '#fcc419'], ['F', '#40c057'], ['G', '#1c7ed6'], ['A', '#7048e8'], ['B', '#e64980'], ['C2', '#e03131']];
  var SONGS = {
    song1: 'C C G G A A G F F E E D D C'.split(' '),
    song2: 'E E F G G F E D C C D E E D D'.split(' '),
    song3: 'E D C D E E E D D D E G G'.split(' ')
  };
  K.game({
    id: 'piano', rounds: 1,
    run: function (g) {
      g.prompt(K.t('p_piano'), K.t('p_piano'));
      var keys = KEYS.map(function (k) { return '<button class="key" data-note="' + k[0] + '" style="--kc:' + k[1] + '"><span>' + k[0].replace('2', '') + '</span></button>'; }).join('');
      g.arena.innerHTML = '<div class="piano"><div class="p-songs" role="group"><button class="chip on" data-song="free">🎹 ' + K.esc(K.t('free')) + '</button>' +
        ['song1', 'song2', 'song3'].map(function (s) { return '<button class="chip" data-song="' + s + '">🎵 ' + K.esc(K.t(s)) + '</button>'; }).join('') + '</div><div class="notes-float" aria-hidden="true"></div><div class="keys">' + keys + '</div>' +
        '<div class="p-foot"><button class="btn alt" data-done="1">✔ ' + K.esc(K.t('done')) + '</button></div></div>';
      var seq = null, idx = 0, finished = false;
      function mark() { K.$$('.key', g.arena).forEach(function (k) { k.classList.remove('next'); }); if (seq && idx < seq.length) { var n = $('.key[data-note="' + seq[idx] + '"]', g.arena); if (n) n.classList.add('next'); } }
      function float(k) {
        var f = $('.notes-float', g.arena), s = document.createElement('span'); s.textContent = K.pick(['♪', '♫', '🎵']); var r = k.getBoundingClientRect(), b = f.getBoundingClientRect();
        s.style.left = (r.left - b.left + r.width / 2) + 'px'; f.appendChild(s); setTimeout(function () { s.remove(); }, 1400);
      }
      g.listen($('.keys', g.arena), 'pointerdown', function (e) {
        var k = e.target.closest ? e.target.closest('.key') : null; if (!k) return; e.preventDefault();
        var nt = k.getAttribute('data-note'); K.audioReady(); K.note(K.NOTES[nt], 0, 0.55, 'triangle', 0.22); k.classList.add('down'); setTimeout(function () { k.classList.remove('down'); }, 160); if (!K.reduced()) float(k);
        if (seq && !finished) {
          if (seq[idx] === nt) { idx++; if (idx >= seq.length) { finished = true; g.ok(); g.later(function () { g.finish(); }, 700); } else mark(); }
          else { g.mistakes++; k.classList.add('shake'); setTimeout(function () { k.classList.remove('shake'); }, 300); }
        }
      });
      g.listen($('.piano', g.arena), 'click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
        if (b.hasAttribute('data-song')) { var s = b.getAttribute('data-song'); K.$$('[data-song]', g.arena).forEach(function (x) { x.classList.toggle('on', x === b); }); seq = SONGS[s] || null; idx = 0; finished = false; mark(); K.sfx('tap'); g.prompt(s === 'free' ? K.t('p_piano') : K.t('follow'), s === 'free' ? K.t('p_piano') : K.t('follow')); }
        else if (b.hasAttribute('data-done')) { g.finish(2); }
      });
    }
  });
})();
