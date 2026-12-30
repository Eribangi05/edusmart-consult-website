/* Traffic lights, drawn once and used on the signals page and in the activities. Lights.head(on, o) is the signal alone, around 0,0 (76 x 188);
   Lights.svg(kind) is the picture of a card. on: letters of the lit lamps, r y g; o.flash, o.arrow ('left', 'right', 'up'). */
(function () {
  'use strict';
  var N = 0, HUE = { r: ['#ffd2cc', '#ff3b30', '#b3121a', '#3a1416'], y: ['#fff3c4', '#ffb300', '#c77700', '#3b2c0d'], g: ['#d5ffe6', '#19d36b', '#07803c', '#0e2f1c'] };
  var MAN = { r: '<circle cy="-13.5" r="3.9"/><path d="M0-6.5v9" stroke-width="7.5"/><path d="M-5.8-6v10M5.8-6v10" stroke-width="2.8"/><path d="M-2 4v12.5M2 4v12.5" stroke-width="3.6"/>',
    g: '<circle cx="1.5" cy="-13.5" r="3.9"/><path d="M1-6.5-.3 3" stroke-width="6.8"/><path d="M2-6.5l5 5.5 4 .5M-.5-6.5l-5 4.5-1 5" stroke-width="2.8"/><path d="M.5 4l4 5.5 1.5 7M-1 4l-2 6.5-5.5 5.5" stroke-width="3.6"/>' };
  function defs(id) {
    return '<defs>' + Object.keys(HUE).map(function (k) { var c = HUE[k]; return '<radialGradient id="' + id + k + '" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".38" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient><radialGradient id="' + id + k + 'h"><stop offset=".3" stop-color="' + c[1] + '" stop-opacity=".6"/><stop offset="1" stop-color="' + c[1] + '" stop-opacity="0"/></radialGradient>'; }).join('') +
      '<linearGradient id="' + id + 'b" x2="1"><stop stop-color="#343c4b"/><stop offset=".45" stop-color="#1d232e"/><stop offset="1" stop-color="#10141b"/></linearGradient><pattern id="' + id + 'd" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#fff" opacity=".3"/></pattern></defs>';
  }
  function lens(id, k, y, lit, o) {
    var c = HUE[k], arrow = k === 'g' && o.arrow, man = o.walk, s = '<circle cy="' + y + '" r="24" fill="#0a0d12"/>', face;
    if (arrow) face = '<circle cy="' + y + '" r="21" fill="#0c1a13"/><g transform="translate(0 ' + y + ') rotate(' + { up: 0, right: 90, left: -90 }[arrow] + ')"><path d="M0-15 13-1H5v15H-5V-1h-8z" fill="' + (lit ? 'url(#' + id + 'g)' : c[3]) + '" stroke="' + (lit ? c[1] : c[3]) + '" stroke-width="1.5" stroke-linejoin="round"/><path d="M0-15 13-1H5v15H-5V-1h-8z" fill="url(#' + id + 'd)"/></g>';
    else if (man) face = '<circle cy="' + y + '" r="21" fill="#0c1118"/><g transform="translate(0 ' + y + ')" fill="' + (lit ? c[1] : c[3]) + '" stroke="none"><g fill="' + (lit ? c[1] : c[3]) + '">' + MAN[k].replace(/<path/g, '<path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="' + (lit ? c[1] : c[3]) + '"') + '</g></g>';
    else face = '<circle cy="' + y + '" r="21" fill="' + (lit ? 'url(#' + id + k + ')' : c[3]) + '"/><circle cy="' + y + '" r="21" fill="url(#' + id + 'd)" opacity="' + (lit ? 1 : .35) + '"/>';
    if (lit) { var on = '<circle cy="' + y + '" r="' + (o.small ? 34 : 52) + '" fill="url(#' + id + k + 'h)"/>' + face; s += o.flash ? '<g>' + lens0(id, k, y) + '</g><g class="pl-flash">' + on + '</g>' : on; } else s += face;
    // the hood above the lens, and the light that falls on its inside
    s += '<path d="M-26 ' + (y + 5) + 'a26 26 0 0 1 52 0l-4 1a22 22 0 0 0-44 0z" fill="#0b0e14"/><path d="M-25 ' + (y + 1) + 'a25.5 25.5 0 0 1 50 0" fill="none" stroke="#4b5568" stroke-width="1.2"/>';
    return s + (lit ? '' : '<path d="M-13 ' + (y - 7) + 'q4-8 12-9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".12"/>');
  }
  function lens0(id, k, y) { return '<circle cy="' + y + '" r="21" fill="' + HUE[k][3] + '"/>'; }
  function head(on, o) {
    o = o || {}; var id = 'tl' + (++N) + '_', two = o.walk, ks = two ? ['r', 'g'] : ['r', 'y', 'g'], h = ks.length * 58 + 14, y0 = -h / 2;
    return defs(id) + '<rect x="-42" y="' + (y0 - 6) + '" width="84" height="' + (h + 12) + '" rx="16" fill="#0d1118" stroke="#f3f5f9" stroke-width="2.5"/><rect x="-33" y="' + y0 + '" width="66" height="' + h + '" rx="12" fill="url(#' + id + 'b)"/>' +
      ks.slice(1).map(function (_, i) { return '<path d="M-33 ' + (y0 + 7 + 58 * (i + 1)) + 'h66" stroke="#080a0e" stroke-width="2"/><path d="M-33 ' + (y0 + 8.5 + 58 * (i + 1)) + 'h66" stroke="#4b5568" stroke-width=".8" opacity=".7"/>'; }).join('') +
      ks.map(function (k, i) { return lens(id, k, y0 + 37 + 58 * i, on.indexOf(k) >= 0, o); }).join('');
  }
  var KIND = { light_red: ['r'], light_amber: ['y'], light_green: ['g'], light_red_amber: ['ry'], light_amber_flash: ['y', { flash: 1 }], light_arrow_left: ['g', { arrow: 'left' }], light_arrow_right: ['g', { arrow: 'right' }], light_arrow_straight: ['g', { arrow: 'up' }], light_ped_stop: ['r', { walk: 1 }], light_ped_go: ['g', { walk: 1 }] };
  function scene(kind) {
    var a = KIND[kind], o = a[1] || {}, id = 'ts' + (++N), c = HUE[a[0].slice(-1)][1], i, s = '<defs><linearGradient id="' + id + '" x2="0" y2="1"><stop stop-color="#1b2a4d"/><stop offset=".55" stop-color="#51679a"/><stop offset=".8" stop-color="#e9b98f"/></linearGradient></defs><rect width="260" height="270" fill="url(#' + id + ')"/>';
    s += '<path d="M0 214V150h26v-22h30v40h20v-30h18v76zM166 214v-62h22v-28h28v44h16v-26h28v72z" fill="#24345a"/><path d="M0 214v-36h16v-16h24v26h30v26zM70 214v-24h34v-12h46v16h40v20zM190 214v-30h20v14h18v-34h20v20h12v30z" fill="#1a2745"/>' + [[34, 138], [44, 138], [34, 152], [82, 148], [174, 162], [196, 136], [206, 136], [196, 150], [240, 154], [24, 172], [236, 176]].map(function (w) { return '<rect x="' + w[0] + '" y="' + w[1] + '" width="5" height="7" fill="#ffd98a" opacity=".85"/>'; }).join('');
    s += '<path d="M0 212h260v58H0z" fill="#3a4454"/><path d="M0 211h260v4H0z" fill="#8c97aa"/>';
    if (o.walk) for (i = 0; i < 8; i++) s += '<path d="M' + (12 + i * 32) + ' 226h16l' + (i - 3.5) * 2.4 + ' 30h-19z" fill="#e9edf3"/>'; else s += '<path d="M20 242h46M96 242h20M144 242h20M194 242h46" stroke="#e9edf3" stroke-width="5"/>';
    s += '<ellipse cx="130" cy="246" rx="96" ry="17" fill="' + c + '" opacity=".22"' + (o.flash ? ' class="pl-flash"' : '') + '/><path d="M125 190h10v56h-10z" fill="#76829a"/><path d="M125 190h3.5v56H125z" fill="#a5b0c4"/><path d="M114 244h32v6h-32z" fill="#56617a"/>';
    if (o.flash) s += '<g stroke="' + c + '" stroke-width="5" stroke-linecap="round"><path d="M184 106h18M181 86l15-9M181 126l15 9M76 106H58M79 86l-15-9M79 126l-15 9"/></g>';
    return s + '<g transform="translate(130 ' + (o.walk ? 122 : 106) + ')' + (o.walk ? ' scale(1.12)' : '') + '">' + head(a[0], o) + '</g>';
  }
  window.Lights = { kinds: KIND, head: head, svg: function (kind) { return '<svg class="mk-light" viewBox="0 0 260 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + scene(kind) + '</svg>'; } };
})();
