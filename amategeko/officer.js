/* The traffic officer: one jointed figure, drawn once and posed by turning the shoulder, elbow and wrist. Used by the signals page, the
   simulator and the diagrams. It is a generic officer (navy uniform, high-visibility vest, white gloves), not a copy of an official uniform or badge.
   Officer.svg(pose, {view, still}) returns a whole <svg>; poses are listed at the bottom. The movement is CSS (theme.css, .of-j): with
   reduced motion the figure stands still in the pose that carries the meaning. */
(function () {
  'use strict';
  var NAVY = '#1d2c55', DARK = '#131d3b', LITE = '#2b3e73', SKIN = '#7a4a2e', SHADE = '#613820', VEST = '#d6ef35', VSH = '#b4cc1f', BAND = '#eef1f4', GLOVE = '#fbfcfe', LINE = '#aeb7c6', BLACK = '#0d1222';
  function p(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || '') + '/>'; }
  function ln(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  /* a joint: k is the angle that carries the meaning, a and b the ends of the movement */
  var F = null;          // a number 0..1: a frozen picture between a and b, turned with plain attributes so that it also works inside an <img>
  function joint(x, y, j, inner) {
    var v = typeof j === 'number' ? { k: j } : j, move = v.a != null;
    if (F != null) return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (move ? v.a + (v.b - v.a) * F : v.k).toFixed(1) + ')">' + inner + '</g>';
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="of-j' + (move ? ' of-' + (v.m || 'hold') : '') + '" style="--k:' + v.k + 'deg' + (move ? ';--a:' + v.a + 'deg;--b:' + v.b + 'deg' : '') + '">' + inner + '</g></g>';
  }
  /* hands hang down from the wrist at 0,0 */
  var HAND = {
    rest: p('M-5.4-1h10.8c1.4 5 1.6 10 .4 14.500-.7 3.400-3 5.500-5.600 5.500-3.200 0-5-2.200-5.500-5.500-.5-4.500-.5-9.500-.1-14.500z', GLOVE) + ln('M-1.600 10v7M1.800 10v7', LINE, .9) + p('M4.800 2c3 1 4.200 4.500 3.400 8.500-.4 1.800-2.600 1.800-3 0z', GLOVE),
    open: p('M-6-1H6l1.200 11.500c0 2.500-14.400 2.500-14.400 0z', GLOVE) + ln('M-5.400 10.500-6.200 20M-1.900 11.500-2.200 24M1.900 11.500 2.200 24M5.400 10.500 6 20.500', GLOVE, 3.500) + ln('M6.200 3.500C9.500 5 11 8 12 11.500', GLOVE, 3.600) + ln('M-3.600 11.500v7M0 12v8M3.600 11.500v7', LINE, .8) + ln('M-4.500 5.500q4.500 2.500 9 0', LINE, .8),
    lamp: '<circle cy="25" r="26" fill="#ff2a2a" opacity=".25"/><circle cy="25" r="17" fill="#ff2a2a" opacity=".4"/>' + p('M-4 6h8v8h-8z', '#262f49') + '<circle cy="25" r="11.5" fill="#ff3030" stroke="#262f49" stroke-width="3"/><circle cx="-3" cy="21" r="3" fill="#ffc0c0"/>' + p('M-6-1H6l1 8c0 5-14 5-14 0z', GLOVE),
    flat: p('M-5-1H5l.8 8c0 6-1.200 11-3 14.500-1 1.800-3.600 1.800-4.600 0C-4.600 17-6 12-5.800 7z', GLOVE) + ln('M5 3c2.500 1.500 3.200 4 3 7', GLOVE, 3)
  };
  function arm(x, y, sh, el, wr, hand, flip) {
    var fore = p('M-7.600-3C-8.200 10-7 24-5.800 36H5.800C7.200 24 8.200 10 7.600-3 5-8-5-8-7.600-3z', NAVY) + p('M2.500-5C5 8 4.500 24 3 36h2.800C7.200 24 8.200 10 7.600-3z', DARK, ' opacity=".55"') + p('M-6.400 31.500h12.800v5.500H-6.400z', LITE) + joint(0, 36, wr, '<g' + (flip ? ' transform="scale(-1 1)"' : '') + '>' + HAND[hand] + '</g>');
    return joint(x, y, sh, p('M-9.500 0C-10.500 14-9.500 28-7.600 42-5 47 5 47 7.600 42 9.500 28 10.500 14 9.500 0 8-11-8-11-9.500 0z', NAVY) + p('M4-7C7 10 6 28 3 45c2 0 3.600-1 4.600-3C9.500 28 10.500 14 9.500 0 9-4 7-6.500 4-7z', DARK, ' opacity=".55"') + joint(0, 42, el, fore));
  }

  /* ---------- the body ---------- */
  var SHADOW = '<ellipse cx="100" cy="292" rx="40" ry="6" fill="#0b1220" opacity=".22"/>';
  var LEGS = p('M78 156h43c2 24 1 40-1 60-1 22-2 42-3 64h-13c-1-24-2-44-3.500-68L99.500 182 98 212c-1 24-2 44-3 68H82c-1-22-2-42-3-64-2-20-3-36-1-60z', NAVY) + ln('M88.500 190c0 30 0 60 .5 86M110.500 190c0 30 0 60-.5 86', DARK, 1.300) + ln('M99.500 164v18', DARK, 1.500) + ln('M80 164c-1 40 1 80 3 115M119.500 164c1 40-1 80-3 115', '#c8323a', 1.500) +
    p('M81 277h14.500l1 9c0 4-1 6-4 6H76.500c-3 0-3.500-3-1.500-5 2.500-2.500 5.500-5 6-10zM118 277h-14.500l-1 9c0 4 1 6 4 6h16c3 0 3.500-3 1.500-5-2.500-2.500-5.500-5-6-10z', BLACK) + ln('M77 288.500h18M122 288.500h-18', '#3a4258', 1.200);
  var TORSO = p('M69 86c2-8 12-11 22-14h18c10 3 20 6 22 14 1 24-5 46-8 72H77c-3-26-9-48-8-72z', NAVY);
  var BELT = p('M76.500 153h47v9h-47z', BLACK) + p('M95.500 153.500h9v8h-9z', '#d9b44a') + p('M97.700 155.500h4.600v4h-4.600z', BLACK) + p('M80 152h9v13c0 1.500-9 1.500-9 0z', '#262f49') + p('M112 151h8v15c0 1.500-8 1.500-8 0z', '#262f49');
  function vest(back) {
    var s = p(back ? 'M74 80c5-4 11-5.500 17-7.500q9 5 18 0c6 2 12 3.500 17 7.500 1 22-2 48-4.500 72h-43C76 128 73 102 74 80z' : 'M74 80c5-4 9-5 14-6.700L100 104l12-30.700c5 1.700 9 2.700 14 6.700 1 22-2 48-4.500 72h-43C76 128 73 102 74 80z', VEST) + p('M118 76c3 1 5.500 2 8 4 1 22-2 48-4.500 72h-7c3-26 5-52 3.500-76z', VSH, ' opacity=".7"');
    s += p('M75.300 112h49.400l-.7 8.500H76.100zM77.300 131h45.400l-.8 8.500H78.100z', BAND) + p('M81 77l6-2.200 2 77.200h-6.500zM119 77l-6-2.200-2 77.200h6.500z', BAND) + ln('M75.500 116.200h49M77.700 135.200h44.600', '#c3cad4', .9);
    return s + (back ? '<rect x="80" y="90" width="40" height="15" rx="2" fill="' + DARK + '"/><text x="100" y="101.300" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="10.500" font-weight="800" letter-spacing=".5" fill="#fff">POLICE</text>' : ln('M100 104v48', VSH, 1.300) + '<rect x="103.500" y="98" width="15" height="6" rx="1" fill="' + DARK + '"/><circle cx="90" cy="98" r="0" fill="none"/>');
  }
  var STRAPS = p('M70 82c3-4 9-6.500 15-8.500l2 4.500c-6 1.500-11 4-15 7.500zM130 82c-3-4-9-6.500-15-8.500l-2 4.500c6 1.500 11 4 15 7.500z', DARK) + ln('M75 80.500l7-3M125 80.500l-7-3', '#d9b44a', 1.400);
  var FRONT_HEAD = '<g class="of-head">' + p('M91.500 58h17v15c-3 6-14 6-17 0z', SHADE) + p('M88 71.500 100 84l12-12.500 4 5L104 93l-4-4-4 4-12-16.500z', LITE) + p('M97.500 85h5l1.800 14-4.300 6-4.300-6z', BLACK) +
    p('M82.500 43c-3-.5-3.800 3-3 6.500.7 3 2.300 5 4.300 4.500zM117.500 43c3-.5 3.800 3 3 6.500-.7 3-2.300 5-4.300 4.500z', SKIN) + p('M83 34h34c1 12 .5 20-3 27-3 5.500-8.500 9-14 9s-11-3.500-14-9c-3.500-7-4-15-3-27z', SKIN) + p('M108 34h9c1 12 .5 20-3 27-3 5.500-8.500 9-14 9 7-5 10-16 8-36z', SHADE, ' opacity=".45"') +
    ln('M88.500 44.500q3.500-2 7 0M104.500 44.500q3.500-2 7 0', '#22140d', 1.700) + '<ellipse cx="92" cy="48.700" rx="2.700" ry="1.800" fill="#fff"/><ellipse cx="108" cy="48.700" rx="2.700" ry="1.800" fill="#fff"/><circle cx="92.200" cy="48.700" r="1.500" fill="#1b100a"/><circle cx="107.800" cy="48.700" r="1.500" fill="#1b100a"/>' + ln('M99.500 48.500c-.5 3-1.800 5-1.500 6.500.8 1 3 1 4 .2', SHADE, 1.300) + ln('M94.500 61.500q5.500 2.800 11 0', '#3f2115', 1.700) +
    p('M82.500 37c.3 4 .3 6 .8 8.500l2.200-8zM117.500 37c-.3 4-.3 6-.8 8.500l-2.200-8z', '#17100c') +
    p('M75 25c1-11 13-16 25-16s24 5 25 16c.2 3-2 5-5 6H80c-3-1-5.200-3-5-6z', NAVY) + p('M112 11c8 2.500 12.500 7 13 14 .2 3-2 5-5 6h-9c4-6 4-14 1-20z', DARK, ' opacity=".55"') + p('M81.500 29.500h37V36h-37z', '#f2f4f7') + p('M81.500 29.500h5v3.200h-5zM91.500 29.500h5v3.200h-5zM101.500 29.500h5v3.200h-5zM111.500 29.500h5v3.200h-5zM86.500 32.700h5V36h-5zM96.500 32.700h5V36h-5zM106.500 32.700h5V36h-5z', DARK) + p('M80.500 35.500h39c1.500 0 1.200 2.500-.5 3.700-9 5-29 5-38 0-1.700-1.200-2-3.700-.5-3.700z', BLACK) + ln('M85 38.800c8 2.700 22 2.700 30 0', '#4a5470', 1) + '<circle cx="100" cy="21.500" r="4.600" fill="#d9b44a"/><circle cx="100" cy="21.500" r="2.300" fill="' + NAVY + '"/></g>';
  var BACK_HEAD = '<g class="of-head">' + p('M91.500 56h17v18h-17z', SHADE) + p('M87 73q13 8 26 0l2 6q-15 7-30 0z', LITE) + p('M82.500 43c-3-.5-3.800 3-3 6.500.7 3 2.300 5 4.300 4.500zM117.500 43c3-.5 3.800 3 3 6.500-.7 3-2.300 5-4.300 4.500z', SKIN) + p('M83 34h34c1 12 .5 19-3 25-3 4-8 6-14 6s-11-2-14-6c-3.500-6-4-13-3-25z', '#17100c') + p('M87 58c3 5 8 7 13 7s10-2 13-7c-2 8-7 11-13 11s-11-3-13-11z', SKIN) +
    p('M75 25c1-11 13-16 25-16s24 5 25 16c.2 3-2 5-5 6H80c-3-1-5.200-3-5-6z', NAVY) + p('M112 11c8 2.500 12.500 7 13 14 .2 3-2 5-5 6h-9c4-6 4-14 1-20z', DARK, ' opacity=".55"') + p('M81.500 29.500h37v7.500h-37z', '#f2f4f7') + p('M81.500 29.500h5v3.700h-5zM91.500 29.500h5v3.700h-5zM101.500 29.500h5v3.700h-5zM111.500 29.500h5v3.700h-5zM86.500 33.200h5V37h-5zM96.500 33.200h5V37h-5zM106.500 33.200h5V37h-5z', DARK) + '</g>';
  /* from the side, facing left */
  var SIDE_LEGS = p('M87 156h27c2 22 1 40-1 60l-2 64H98l-4-62c-3-20-8-40-7-62z', DARK) + p('M85 156h27c2 24-1 42-4 62l-3 62H92l-1-62c-3-20-7-40-6-62z', NAVY) + ln('M99 164c0 40-1 80-1 115', '#c8323a', 1.500) + p('M92 277h13.500l1 12c0 2-1 3-3 3H77c-3 0-3.500-3-1-4.500 6-2.500 13-4 16-10.500z', BLACK) + ln('M77 289h28', '#3a4258', 1.200);
  var SIDE_BODY = p('M84 92c1-10 8-16 16-18 10 0 17 6 18 16 2 22-2 46-4 68H85c-3-22-4-44-1-66z', NAVY) + p('M84.500 86c3-6 8-9 13-11h9c6 2 9.500 6 11 12 2 21-1 45-3 66H85.500c-3-21-4-46-1-67z', VEST) + p('M84 112h34.300l-.5 8.500H83.700zM84 131h33l-.8 8.500H84.700z', BAND) + ln('M84 116.200h34M84.300 135.200h32', '#c3cad4', .9) + p('M84.700 153h30v9h-30z', BLACK) + p('M95 152h9v13c0 1.500-9 1.500-9 0z', '#262f49');
  var SIDE_HEAD = '<g class="of-head">' + p('M94 56h15l1 18c-4 5-14 5-17 0z', SHADE) + p('M90 74q10 7 21-1l2 6q-13 7-24 1z', LITE) + p('M87 34h29c2 10 1 20-3 25-3 4-8 5-11 6-3 3-10 4-13 1-2-2-1-5-1.500-7l-1-3c-2-.5-3.500-1.500-3-3l3-6c-.8-4-.5-9 .5-13z', SKIN) + p('M106 34h10c2 10 1 20-3 25-2 2-4 3-6 3.500 2-8 1-18-1-28.500z', '#17100c') + p('M104 45c3-2 6 0 5.500 4-.5 3.500-3 5.500-5 4.500z', SKIN) + ln('M105.500 47.500q2 1 .5 4', SHADE, 1) + ln('M88 44.500q3-1.500 5.500 0', '#22140d', 1.700) + '<ellipse cx="90.300" cy="48.500" rx="1.700" ry="1.700" fill="#fff"/><circle cx="89.700" cy="48.500" r="1.200" fill="#1b100a"/>' + ln('M88 60.500q3 .8 5.500-.6', '#3f2115', 1.600) +
    p('M83 26c0-11 10-17 20-17 11 0 19 6 19 15 0 4-2 6-5 7H87c-2-1-4-2.500-4-5z', NAVY) + p('M85.500 29.500H118V36H85.500z', '#f2f4f7') + p('M85.500 29.500h5v3.200h-5zM95.500 29.500h5v3.200h-5zM105.500 29.500h5v3.200h-5zM90.500 32.700h5V36h-5zM100.500 32.700h5V36h-5zM110.500 32.700h5V36h-5z', DARK) + p('M91 35.500c-6 0-15 1.500-18 5-1 1.500 0 2.500 2 2 5-1.500 10-2.500 17-2.500z', BLACK) + '<circle cx="86.500" cy="22" r="3" fill="#d9b44a"/></g>';
  /* an arm pointing at the viewer: only the sleeve end and the palm are seen */
  function towards(x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="0" cy="3" rx="13" ry="13.500" fill="' + DARK + '"/><g class="of-push">' + '<circle r="11.500" cy="1" fill="' + NAVY + '"/><circle r="9.500" cy="0" fill="' + LITE + '"/><g transform="translate(0 7) scale(1.55) rotate(180)">' + HAND.open + '</g></g></g>'; }

  /* ---------- poses. L is the arm on the left of the picture. Angles: 0 hangs down, 90 points left, -90 points right, 180 straight up ---------- */
  var DOWN_L = [5, 4, 0, 'rest'], DOWN_R = [-5, -4, 0, 'rest'];
  var POSES = {
    rest: { L: DOWN_L, R: DOWN_R },
    stop_all: { L: [{ k: 174, a: 12, b: 174 }, { k: 4, a: 26, b: 4 }, 0, 'open'], R: DOWN_R },
    arms_side: { L: [{ k: 90, a: 14, b: 90 }, { k: 0, a: 20, b: 0 }, 0, 'flat'], R: [{ k: -90, a: -14, b: -90 }, { k: 0, a: -20, b: 0 }, 0, 'flat'] },
    arm_left: { L: [{ k: 90, a: 14, b: 90 }, { k: 0, a: 20, b: 0 }, 0, 'flat'], R: DOWN_R },
    stop_front: { L: 'to', R: DOWN_R },
    beckon: { L: DOWN_L, R: [{ k: -62, a: -56, b: -66, m: 'wave' }, { k: -88, a: -40, b: -128, m: 'wave' }, { k: -14, a: 12, b: -34, m: 'wave' }, 'open'] },
    slow: { L: DOWN_L, R: [{ k: -76, a: -96, b: -58, m: 'wave' }, { k: -8, a: -10, b: -4, m: 'wave' }, { k: 4, a: 14, b: -8, m: 'wave' }, 'flat'] },
    lamp: { L: DOWN_L, R: [{ k: -58, a: -34, b: -82, m: 'wave' }, { k: -10, a: -4, b: -16, m: 'wave' }, 0, 'lamp'] },
    side: { side: 1 }, side_arms: { side: 1, near: 1 }
  };
  POSES.go = POSES.beckon;
  function figure(name, view) {
    var q = POSES[name] || POSES.rest, back = view === 'back', side = q.side || view === 'side';
    if (side) return SHADOW + SIDE_LEGS + SIDE_BODY + SIDE_HEAD + (q.near ? towards(101, 90) : arm(101, 90, name === 'stop_all' ? { k: 176, a: 8, b: 176 } : 3, 6, 0, name === 'stop_all' ? 'open' : 'rest'));
    var put = function (a, x, flip) { return a === 'to' ? towards(x, 88) : arm(x, 87, a[0], a[1], a[2], a[3], flip); };
    return SHADOW + LEGS + TORSO + vest(back) + BELT + STRAPS + (back ? BACK_HEAD : FRONT_HEAD) + put(q.L, 72, false) + put(q.R, 128, true);
  }
  /* pictures for the driver's seat (canvas): eleven steps of each movement, made when first needed */
  var PICS = {};
  function frame(name, view, f, again) {
    var n = Math.round(Math.max(0, Math.min(1, f)) * 10), k = name + view + n, im = PICS[k];
    if (!im) { F = n / 10; var body = figure(name, view); F = null; im = PICS[k] = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="426" height="516" viewBox="-42 -46 284 344">' + body + '</svg>'); }
    if (!im.complete && again) im.addEventListener('load', again, { once: true }); return im;
  }
  /* how far the movement is at time t (seconds): the same rhythm as the CSS */
  function beat(name, t) {
    if (/beckon|go|slow/.test(name)) return .5 - .5 * Math.cos(t / 1.5 * Math.PI); var x = (t % 4.6) / 4.6, e = function (z) { return z * z * (3 - 2 * z); };
    return x < .08 ? 0 : x < .3 ? e((x - .08) / .22) : x < .88 ? 1 : e((1 - x) / .12);
  }
  window.Officer = {
    frame: frame, beat: beat,
    poses: Object.keys(POSES),
    /** o.view: front (default), back or side; o.still: no movement; o.box: another viewBox; o.inner: only the drawing, without <svg> */
    svg: function (name, o) {
      o = o || {}; var f = figure(name, o.view);
      return o.inner ? '<g' + (o.still ? ' class="of-still"' : '') + '>' + f + '</g>' : '<svg class="of' + (o.still ? ' of-still' : '') + '" viewBox="' + (o.box || '-42 -46 284 344') + '" aria-hidden="true" focusable="false"' + (o.more || '') + '>' + f + '</svg>';
    }
  };
})();
