/* Smart School Kids: all pictures are drawn here as SVG. Nothing to download, works offline. */
(function () {
  'use strict';
  var K = window.K = window.K || {};

  // Kiki the crowned crane (umusambi). Poses are CSS classes on the wrapper: idle, cheer, think, sad.
  K.kiki = function (size) {
    size = size || 120;
    return '<svg class="kiki-svg" viewBox="0 0 160 190" width="' + size + '" height="' + Math.round(size * 190 / 160) + '" role="img" aria-label="Kiki the crane">' +
      '<g class="kk-legs" stroke="#6b4a2b" stroke-width="5" stroke-linecap="round"><line x1="68" y1="140" x2="66" y2="180"/><line x1="92" y1="140" x2="94" y2="180"/><path d="M52 182h20M88 182h20" /></g>' +
      '<g class="kk-body"><ellipse cx="80" cy="112" rx="46" ry="42" fill="#8fa3b8"/><ellipse cx="80" cy="124" rx="30" ry="28" fill="#dfe8f1"/>' +
      '<g class="kk-wing kk-wl"><path d="M38 100c-16 6-22 30-10 44 14-4 26-18 24-42z" fill="#6f87a0"/></g><g class="kk-wing kk-wr"><path d="M122 100c16 6 22 30 10 44-14-4-26-18-24-42z" fill="#6f87a0"/></g></g>' +
      '<g class="kk-head"><path d="M66 70c-2-14 4-28 14-28s16 14 14 28z" fill="#8fa3b8"/><circle cx="80" cy="64" r="30" fill="#f3f6fa"/>' +
      '<g class="kk-crown" fill="#f6b823" stroke="#d99a00" stroke-width="2" stroke-linejoin="round"><path d="M80 36 L72 8"/><path d="M80 36 L80 4"/><path d="M80 36 L88 8"/><path d="M72 40 L58 16"/><path d="M88 40 L102 16"/></g>' +
      '<g fill="#f6b823"><circle cx="72" cy="8" r="4"/><circle cx="80" cy="4" r="4"/><circle cx="88" cy="8" r="4"/><circle cx="58" cy="16" r="4"/><circle cx="102" cy="16" r="4"/></g>' +
      '<ellipse cx="60" cy="68" rx="9" ry="7" fill="#e03131" opacity=".85"/><ellipse cx="100" cy="68" rx="9" ry="7" fill="#e03131" opacity=".85"/>' +
      '<g class="kk-eyes"><ellipse class="kk-eye" cx="66" cy="58" rx="8" ry="10" fill="#fff" stroke="#243447" stroke-width="2"/><ellipse class="kk-eye" cx="94" cy="58" rx="8" ry="10" fill="#fff" stroke="#243447" stroke-width="2"/>' +
      '<circle class="kk-pupil" cx="67" cy="60" r="4.5" fill="#243447"/><circle class="kk-pupil" cx="95" cy="60" r="4.5" fill="#243447"/><circle cx="69" cy="57" r="1.6" fill="#fff"/><circle cx="97" cy="57" r="1.6" fill="#fff"/></g>' +
      '<path class="kk-beak" d="M72 76 L88 76 L80 96z" fill="#f08c00" stroke="#c96f00" stroke-width="2" stroke-linejoin="round"/></g></svg>';
  };

  // one wrapper that animates: <div class="kiki idle">
  K.kikiBox = function (size, pose) { return '<div class="kiki ' + (pose || 'idle') + '" aria-hidden="false">' + K.kiki(size) + '</div>'; };

  var SH = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="12" y="12" width="76" height="76" rx="8"/>',
    triangle: '<polygon points="50,10 92,86 8,86" stroke-linejoin="round"/>',
    star: '<polygon points="50,6 62,38 96,38 68,58 79,92 50,71 21,92 32,58 4,38 38,38" stroke-linejoin="round"/>',
    heart: '<path d="M50 88 C10 58 6 30 26 20 C40 14 50 26 50 32 C50 26 60 14 74 20 C94 30 90 58 50 88Z" stroke-linejoin="round"/>'
  };
  K.shapeSvg = function (name, fill, px, opts) {
    opts = opts || {};
    return '<svg viewBox="0 0 100 100" width="' + px + '" height="' + px + '" class="shape-svg" aria-hidden="true"><g fill="' + (opts.hole ? 'rgba(255,255,255,.55)' : fill) + '" stroke="' + (opts.hole ? '#8a6b4a' : 'rgba(0,0,0,.25)') + '" stroke-width="' + (opts.hole ? 4 : 3) +
      '"' + (opts.hole ? ' stroke-dasharray="7 6"' : '') + '>' + SH[name] + '</g></svg>';
  };

  K.monster = function (color, size) {
    color = color || '#7048e8';
    return '<svg class="monster-svg" viewBox="0 0 200 220" width="' + size + '" height="' + Math.round(size * 1.1) + '" role="img" aria-label="Hungry monster">' +
      '<ellipse cx="100" cy="210" rx="60" ry="8" fill="rgba(0,0,0,.15)"/>' +
      '<path d="M30 120 C30 50 70 16 100 16 C130 16 170 50 170 120 C170 180 140 206 100 206 C60 206 30 180 30 120Z" fill="' + color + '"/>' +
      '<path d="M52 30 L38 4 L72 20Z M148 30 L162 4 L128 20Z" fill="' + color + '"/>' +
      '<g class="mo-eyes"><circle cx="72" cy="78" r="22" fill="#fff"/><circle cx="128" cy="78" r="22" fill="#fff"/><circle class="mo-pupil" cx="74" cy="80" r="10" fill="#243447"/><circle class="mo-pupil" cx="126" cy="80" r="10" fill="#243447"/></g>' +
      '<g class="mo-mouth"><ellipse cx="100" cy="150" rx="40" ry="26" fill="#5b1a1a"/><ellipse cx="100" cy="160" rx="26" ry="12" fill="#e64980"/><path d="M64 140 l8 14 8-14z M120 140 l8 14 8-14z" fill="#fff"/></g></svg>';
  };

  K.pot = function (color, size) {
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="M18 40 L26 90 Q50 98 74 90 L82 40Z" fill="' + color + '" stroke="rgba(0,0,0,.25)" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="50" cy="40" rx="32" ry="10" fill="' + color + '" stroke="rgba(0,0,0,.25)" stroke-width="3"/><ellipse cx="50" cy="40" rx="24" ry="6" fill="#fff" opacity=".35"/>' +
      '<path d="M28 40 C28 14 72 14 72 40" fill="none" stroke="#8a6b4a" stroke-width="4"/></svg>';
  };

  K.balloon = function (letter, color) {
    return '<svg viewBox="0 0 80 120" width="82" height="123" aria-hidden="true"><ellipse cx="40" cy="42" rx="34" ry="40" fill="' + color + '"/><ellipse cx="27" cy="26" rx="8" ry="13" fill="#fff" opacity=".4"/>' +
      '<path d="M40 82 l-6 10 h12z" fill="' + color + '"/><path d="M40 92 C34 102 46 108 40 118" fill="none" stroke="#8a8f99" stroke-width="2"/>' +
      '<text x="40" y="56" text-anchor="middle" font-size="38" font-weight="800" fill="#fff" font-family="Manrope,Arial,sans-serif">' + letter + '</text></svg>';
  };

  K.sun = function (px) {
    var rays = ''; for (var i = 0; i < 12; i++) rays += '<line x1="50" y1="6" x2="50" y2="18" transform="rotate(' + (i * 30) + ' 50 50)"/>';
    return '<svg viewBox="0 0 100 100" width="' + px + '" height="' + px + '" aria-hidden="true"><g stroke="#f59f00" stroke-width="5" stroke-linecap="round" class="sun-rays">' + rays + '</g><circle cx="50" cy="50" r="24" fill="#ffd43b" stroke="#f59f00" stroke-width="3"/>' +
      '<circle cx="42" cy="46" r="3" fill="#7a4b00"/><circle cx="58" cy="46" r="3" fill="#7a4b00"/><path d="M40 58 Q50 68 60 58" stroke="#7a4b00" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  };

  // zone icons (large, friendly)
  K.zoneIcon = function (z) {
    var m = {
      letters: '<text x="50" y="68" text-anchor="middle" font-size="62" font-weight="800" font-family="Manrope,Arial,sans-serif" fill="#fff">Aa</text>',
      numbers: '<text x="50" y="70" text-anchor="middle" font-size="64" font-weight="800" font-family="Manrope,Arial,sans-serif" fill="#fff">123</text>',
      shapes: '<circle cx="34" cy="38" r="18" fill="#fff"/><rect x="50" y="46" width="34" height="34" rx="5" fill="#ffe066"/><polygon points="26,86 46,54 66,86" fill="#ffa8a8"/>',
      animals: '<text x="50" y="72" text-anchor="middle" font-size="64">🐘</text>',
      create: '<path d="M22 70 L62 18 L82 34 L42 84 L18 88Z" fill="#fff" stroke="#ffd43b" stroke-width="4" stroke-linejoin="round"/><circle cx="76" cy="26" r="8" fill="#ffd43b"/>',
      nature: '<text x="50" y="72" text-anchor="middle" font-size="64">🌳</text>',
      body: '<text x="50" y="72" text-anchor="middle" font-size="64">💪</text>',
      community: '<text x="50" y="72" text-anchor="middle" font-size="64">🏡</text>',
      feelings: '<text x="50" y="72" text-anchor="middle" font-size="64">😊</text>'
    };
    return '<svg viewBox="0 0 100 100" width="76" height="76" aria-hidden="true">' + (m[z] || '') + '</svg>';
  };

  // outline drawings for the colouring page: each is a list of canvas path strings (400 x 300 box)
  K.PICTURES = {
    sun: ['M200 150 m-60 0 a60 60 0 1 0 120 0 a60 60 0 1 0 -120 0', 'M200 60 L200 30', 'M200 240 L200 270', 'M110 150 L80 150', 'M290 150 L320 150', 'M136 86 L116 66', 'M264 214 L284 234', 'M264 86 L284 66', 'M136 214 L116 234', 'M175 135 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0', 'M225 135 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0', 'M170 170 Q200 200 230 170'],
    house: ['M80 150 L200 50 L320 150Z', 'M100 150 L100 260 L300 260 L300 150', 'M175 260 L175 190 L225 190 L225 260', 'M120 175 L120 215 L160 215 L160 175Z', 'M240 175 L240 215 L280 215 L280 175Z', 'M260 60 L260 100 L290 125 L290 60Z'],
    fish: ['M110 150 Q200 60 300 150 Q200 240 110 150Z', 'M110 150 L50 100 L50 200Z', 'M270 135 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', 'M200 105 Q220 60 250 100', 'M200 195 Q220 240 250 200', 'M170 120 Q190 150 170 180'],
    flower: []
  };
  (function () {
    var p = ['M170 110 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0'];
    for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 - Math.PI / 2, cx = Math.round(200 + Math.cos(a) * 58), cy = Math.round(110 + Math.sin(a) * 58); p.push('M' + (cx - 30) + ' ' + cy + ' a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0'); }
    p.push('M200 232 L200 292', 'M200 270 Q150 240 138 262 Q158 288 200 276', 'M200 262 Q250 232 262 254 Q242 282 200 268');
    K.PICTURES.flower = p;
  })();
})();
