/* controls.js: one way in for everything a learner drives with: keyboard, game controller, steering wheel, pedals, gear lever.
   It only turns devices into driving actions ("steer 0.3", "gas 0.8", "horn"); academy.js hands them to the one vehicle engine, which
   never knows which device was used. No screen in this file (controls-view.js has it), so Node can test it with pretend devices.
   A browser shows a controller only after one of its buttons is pressed or it is moved, and gives no force feedback for wheels. */
(function () {
  'use strict';
  var KEY = 'amg-controls', AX = ['steer', 'gas', 'brake', 'clutch', 'front', 'rear'], GEARS = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'gR'];
  /* actions and the vehicles that have them: m manual car, a automatic car, b motorcycle */
  var FN = { steer: 'mab', gas: 'mab', brake: 'mab', clutch: 'mb', front: 'b', rear: 'b', sl: 'mab', sr: 'mab', hand: 'ma', il: 'mab', ir: 'mab', haz: 'mab', lights: 'mab', horn: 'mab', engine: 'mab', belt: 'ma', cam: 'mab', back: 'mab', lookl: 'mab', lookr: 'mab', pause: 'mab', say: 'mab', zin: 'mab', zout: 'mab', z0: 'mab',
    up: 'mab', down: 'mab', g1: 'mb', g2: 'mb', g3: 'mb', g4: 'mb', g5: 'mb', g6: 'mb', g7: 'mb', g8: 'mb', gR: 'ma', gN: 'mab', gP: 'a', gD: 'a' };
  var HOLD = { sl: 1, sr: 1, gas: 1, brake: 1, clutch: 1, front: 1, rear: 1, back: 1, lookl: 1, lookr: 1 };

  /* ---------- keyboard ---------- */
  function keys(o) { var b = { sl: ['a', 'ArrowLeft'], sr: ['d', 'ArrowRight'], gas: ['w', 'ArrowUp'], brake: ['s', 'ArrowDown'], clutch: ['ShiftLeft'], front: ['f'], rear: ['g'], hand: [' '], il: ['q'], ir: ['e'], haz: ['j'], lights: ['l'], horn: ['h'], engine: ['i'], belt: ['t'], cam: ['c', 'v'], back: ['b', 'x'], lookl: [','], lookr: ['.'], pause: ['Escape'], say: ['m'], zin: ['+', '='], zout: ['-'], z0: ['0'], up: ['PageUp'], down: ['PageDown'], g1: ['1'], g2: ['2'], g3: ['3'], g4: ['4'], g5: ['5'], g6: ['6'], g7: ['7'], g8: ['8'], gR: ['r'], gN: ['n'], gP: ['p'], gD: ['1'] }; Object.keys(o || {}).forEach(function (k) { b[k] = o[k]; }); return b; }
  var PRESET = {
    standard: keys(),
    classic: keys({ sl: ['ArrowLeft'], sr: ['ArrowRight'], gas: ['ArrowUp'], brake: ['ArrowDown'], clutch: ['c'], haz: ['h'], horn: ['o'], belt: ['b'], cam: ['v'], back: ['x'], gD: ['d'] }),   // the keys of the academy before December 2026
    beginner: keys({ sl: ['ArrowLeft'], sr: ['ArrowRight'], gas: ['ArrowUp'], brake: ['ArrowDown'], cam: ['c'], back: ['b'] })
  };
  var NOKEY = { Tab: 1, Enter: 1, ControlLeft: 1, ControlRight: 1, MetaLeft: 1, MetaRight: 1, AltLeft: 1, AltRight: 1, CapsLock: 1, Dead: 1, Unidentified: 1 };
  /* the name of a key: digits by their place (a French keyboard needs Shift for them), letters by what is printed on them */
  function token(e) {
    var c = e.code || '', k = e.key || '', d = /^(?:Digit|Numpad)(\d)$/.exec(c); if (d) return d[1];
    if (/^(Shift|Control|Alt|Meta)/.test(k)) return c || k; if (k === 'Spacebar' || c === 'Space') return ' ';
    if (k.length === 1) { var low = k.toLowerCase(); if (/[a-z]/.test(low)) return low; var m = /^Key([A-Z])$/.exec(c); return m ? m[1].toLowerCase() : low; } return k;
  }

  /* ---------- the devices we know the layout of. Published by others, not measured by us: "ready" ones work at once, the rest start from a guess and are taught ---------- */
  function P(a, r) { return { a: a, r: r, f: -r }; } function B(i) { return { b: i }; } var ST = { a: 0, l: -1, c: 0, r: 1 };
  function gears(from, rev, n) { var o = { gR: B(rev) }; for (var i = 1; i <= (n || 6); i++) o['g' + i] = B(from + i - 1); return o; }
  function mix() { var o = {}; [].forEach.call(arguments, function (x) { Object.keys(x).forEach(function (k) { o[k] = x[k]; }); }); return o; }
  var HAT = { il: { h: 9, d: 6 }, ir: { h: 9, d: 2 }, lights: { h: 9, d: 0 }, cam: { h: 9, d: 4 } };
  var LAY = {
    pad: { steer: ST, gas: B(7), brake: B(6), clutch: B(4), up: B(0), down: B(2), hand: B(1), engine: B(3), horn: B(5), cam: B(8), pause: B(9), lights: B(10), back: B(11), haz: B(12), belt: B(13), il: B(14), ir: B(15), lookl: { a: 2, s: -1 }, lookr: { a: 2, s: 1 } },
    g29: mix(HAT, gears(12, 18), { steer: ST, gas: P(2, 1), brake: P(5, 1), clutch: P(1, 1), up: B(4), down: B(5) }),
    g920: mix(HAT, gears(12, 11), { steer: ST, gas: P(1, 1), brake: P(2, 1), clutch: P(5, 1), up: B(4), down: B(5) }),
    dfgt: mix(HAT, { steer: ST, gas: P(2, 1), brake: P(5, 1), up: B(12), down: B(13) }),
    tm: mix(HAT, { steer: ST, gas: P(5, 1), brake: P(1, 1), clutch: P(6, 1), up: B(1), down: B(0) }),
    th8: gears(0, 7, 7),
    pxn: mix(HAT, gears(16, 22), { steer: ST, gas: P(2, -1), brake: P(5, -1), clutch: P(6, -1), up: B(5), down: B(4) })
  };
  var IDS = { '046d:c24f': ['Logitech G29', 'g29'], '046d:c260': ['Logitech G29', 'g29'], '046d:c266': ['Logitech G923', 'g29'], '046d:c26e': ['Logitech G923', 'g920'], '046d:c262': ['Logitech G920', 'g920'], '046d:c29a': ['Logitech Driving Force GT', 'dfgt'],
    '044f:b677': ['Thrustmaster T150', 'tm'], '044f:b67f': ['Thrustmaster TMX', 'tm'], '044f:b66e': ['Thrustmaster T300', 'tm'], '044f:b66f': ['Thrustmaster T300', 'tm'], '044f:b66d': ['Thrustmaster T300', 'tm'], '044f:b696': ['Thrustmaster T248', 'tm'], '044f:b69d': ['Thrustmaster T248', 'tm'], '044f:b660': ['Thrustmaster TH8A', 'th8', 'shifter'],
    '11ff:3245': ['PXN V10', 'pxn', 'wheel', 1], '11ff:1212': ['PXN V12', 'pxn', 'wheel', 1], '11ff:1112': ['PXN V12 Lite', 'pxn', 'wheel', 1], '11ff:1211': ['PXN V12 Lite', 'pxn', 'wheel', 1], '11ff:2141': ['PXN GT987', 'pxn', 'wheel', 1], '11ff:0511': ['PXN V900', 'pxn', 'wheel', 1] };
  function ids(id) { var m = /Vendor:\s*([0-9a-f]{4}).*?Product:\s*([0-9a-f]{4})/i.exec(id) || /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id); return m ? ('000' + m[1]).slice(-4).toLowerCase() + ':' + ('000' + m[2]).slice(-4).toLowerCase() : ''; }
  function clean(id) { return String(id || '').replace(/\((?:[^()]*(?:Vendor|STANDARD)[^()]*)\)/gi, '').replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); }
  /** what a device is: {key, name, kind pad|wheel|pedals|shifter|other, brand, map, need: must be taught before it drives} */
  function identify(g) {
    var id = g.id || '', v = ids(id), nm = clean(id), k = IDS[v], std = g.mapping === 'standard', o = { key: (v || nm.toLowerCase() || 'unknown') + (std ? '/s' : '/' + g.axes.length + '.' + g.buttons.length), name: nm, brand: 'gen', need: false };
    if (std) { o.kind = 'pad'; o.map = LAY.pad; o.brand = /^054c/.test(v) || /dualsh|dualsense|wireless controller|playstation/i.test(id) ? 'ps' : /^045e/.test(v) || /xbox|xinput/i.test(id) ? 'xb' : 'gen';
      if (o.brand === 'ps') o.name = /^054c:(0ce6|0df2)/.test(v) || /dualsense/i.test(id) ? 'PlayStation DualSense' : /^054c:(05c4|09cc|0ba0)/.test(v) ? 'PlayStation DualShock 4' : nm || 'PlayStation'; if (/xinput/i.test(id)) o.name = 'Xbox / X-input'; if (k) { o.name = k[0]; if (k[2] !== 'shifter') o.kind = 'wheel'; } return o; }
    if (k) { o.name = k[0]; o.kind = k[2] || 'wheel'; o.map = LAY[k[1]]; o.need = !!k[3]; o.lay = 1; return o; }
    if (/^11ff/.test(v) || /\bpxn\b|lite ?star/i.test(id)) { o.kind = 'wheel'; o.map = LAY.pxn; o.need = true; o.name = /pxn/i.test(nm) ? nm : 'PXN'; return o; }
    o.kind = /pedal/i.test(id) ? 'pedals' : /shift|gear ?box|h-?pattern/i.test(id) ? 'shifter' : /wheel|racing|driving|volant|steer/i.test(id) ? 'wheel' : 'other'; o.map = {}; o.need = true; return o;
  }

  /* ---------- what is saved: on this device only, one set of profiles for each account, and what was learned about each controller ---------- */
  var ACC = 'x', DB = null, mem = null;
  var TUNE = { steer: { sens: 1, dead: -1, lin: 1, smooth: 0, deg: 0 }, pedal: { dead: 0.03, top: 0.02, lin: 1 }, key: { steer: 1, gas: 1 }, gear: 'auto', tilt: { on: 0, sens: 1 } };
  function copy(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function db() { if (DB) return DB; try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = mem; } if (!DB || typeof DB !== 'object' || !DB.acc || !DB.dev) DB = { v: 1, dev: {}, acc: {} }; return DB; }
  function save() { mem = DB; try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch (e) { return false; } }
  function fresh(name) { return { name: name || '', preset: 'standard', keys: copy(PRESET.standard), tune: copy(TUNE), maps: {} }; }
  function me() { var d = db(), a = d.acc[ACC]; if (!a || !Array.isArray(a.list) || !a.list.length) a = d.acc[ACC] = { cur: 0, list: [fresh()] }; if (!a.list[a.cur]) a.cur = 0; return a; }
  function cur() { var p = me().list[me().cur]; if (!p.tune || !p.tune.steer || !p.tune.pedal || !p.tune.key) p.tune = copy(TUNE); if (!p.tune.tilt) p.tune.tilt = copy(TUNE.tilt); if (!p.keys) p.keys = copy(PRESET.standard); if (!p.maps) p.maps = {}; return p; }
  function mapOf(d) { var p = cur().maps[d.key] || db().dev[d.key]; d.saved = !!(p && p.map); d.map = d.saved ? p.map : d.def; if (p && p.kind) d.kind = p.kind; else d.kind = d.kind0; d.ok = !!(p && p.ok); d.need = d.need0 && !d.ok; return d; }
  function remember(d, map, ok) { var x = { map: copy(map), kind: d.kind, name: d.name, ok: !!ok }; cur().maps[d.key] = x; db().dev[d.key] = copy(x); save(); all().forEach(mapOf); }

  /* ---------- the devices that are there now ---------- */
  var DEV = {}, HEAR = {}, T = 0;
  function all() { return Object.keys(DEV).map(function (i) { return DEV[i]; }); }
  function emit(n, d) { (HEAR[n] || []).slice().forEach(function (f) { f(d); }); }
  function pads() { try { var l = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []; return [].filter.call(l || [], function (g) { return g && g.connected !== false && g.axes && g.buttons; }); } catch (e) { return []; } }
  function attach(g) { var x = identify(g), d = { i: g.index, id: g.id, key: x.key, name: x.name || '', brand: x.brand, kind0: x.kind, kind: x.kind, def: x.map, need0: x.need, std: g.mapping === 'standard', ax0: [].slice.call(g.axes), alive: [], ax: [], bt: [], was: {}, seen: {}, arm: {}, on: {}, pos: {}, used: false, lev: undefined }; mapOf(d); DEV[g.index] = d; return d; }
  function poll(dt) {
    T += dt || 0; var here = {};
    pads().forEach(function (g) {
      var d = DEV[g.index], nw = !d || d.id !== g.id; if (d && nw) { delete DEV[g.index]; emit('lost', d); } if (nw) d = attach(g); here[g.index] = 1;
      d.ax = [].slice.call(g.axes); d.bt = [].map.call(g.buttons, function (b) { return typeof b === 'number' ? b : Math.max(b.value || 0, b.pressed ? 1 : 0) < 0.02 ? 0 : b.value || 1; });
      d.ax.forEach(function (v, i) { if (!d.alive[i] && (v !== 0 || d.ax0[i] !== 0)) d.alive[i] = true; }); if (nw) emit('found', d);
    });
    Object.keys(DEV).forEach(function (i) { if (!here[i]) { var d = DEV[i]; delete DEV[i]; emit('lost', d); } });
  }

  /* ---------- from raw numbers to actions ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hat(v) { return v > 1.05 || v < -1.05 ? -1 : Math.round((v + 1) * 3.5) % 8; }
  function has(d, s) { return !!s && (s.b != null ? s.b < d.bt.length : s.a != null ? s.a < d.ax.length : s.h < d.ax.length); }
  /* 0..1 of a pedal, a button or a direction. An axis whose foot-off value is at one end reads 0 until the browser has heard from it: that is not half gas */
  function val(d, s) {
    if (!has(d, s)) return 0; if (s.b != null) return clamp(d.bt[s.b], 0, 1);
    if (s.h != null) { if (!d.alive[s.h]) return 0; var h = hat(d.ax[s.h]), q = Math.abs(h - s.d); return h >= 0 && (q < 2 || q === 7) && (q !== 7 || s.d === 0) ? 1 : 0; }
    if (s.s) return d.ax[s.a] * s.s > 0.6 ? 1 : 0; if (Math.abs(s.r) > 0.5 && !d.alive[s.a]) return 0; return clamp((d.ax[s.a] - s.r) / (s.f - s.r), 0, 1);
  }
  function turn(d, s) { if (!has(d, s) || s.a == null) return 0; var v = d.ax[s.a] - s.c, r = s.r - s.c, l = s.l - s.c; return clamp(v * r > 0 ? v / r : l ? -v / l : 0, -1, 1); }
  function shape(x, dead, top, lin) { x = clamp((x - dead) / (1 - dead - top), 0, 1); return lin === 1 ? x : Math.pow(x, lin); }
  function steerOf(d, x) { var t = cur().tune.steer, dz = t.dead < 0 ? (d.kind === 'wheel' ? 0.005 : 0.08) : t.dead; return (x < 0 ? -1 : 1) * clamp(shape(Math.abs(x), dz, 0, t.lin) * t.sens, 0, 1); }

  /* ---------- a phone or tablet that is tilted like a steering wheel. Only another way to say "steer": pedals and gears stay under the fingers.
     st: off | wait (asked, nothing heard yet) | on | none (this device has no such sensor) | no (not allowed) ---------- */
  var FULL = 32, TL = { st: 'off', raw: null, c: null, an: 0, v: null, at: null, n: 0, f: null };
  /* degrees that the right edge of the picture hangs lower than the left one, however the device is held: b, g from the browser, an how far the picture is turned on the device */
  function lean(b, g, an) { var q = Math.PI / 180, B = b * q, G = g * q, a = an * q, x = Math.cos(B) * Math.sin(G), y = -Math.sin(B); return Math.asin(clamp(x * Math.cos(a) - y * Math.sin(a), -1, 1)) / q; }
  function tilted(b, g, an) { if (b == null || g == null) return; an = ((an || 0) + 360) % 360; var x = lean(b, g, an); if (TL.an !== an) { TL.an = an; TL.c = TL.c == null ? null : 0; } TL.raw = x; TL.n++; if (TL.c == null) level(); if (TL.st === 'wait') TL.st = 'on'; }
  /* as it is held now is straight on; held very crooked, level is straight on */
  function level() { TL.c = TL.raw != null && Math.abs(TL.raw) <= 20 ? TL.raw : TL.raw == null ? null : 0; TL.v = null; TL.at = null; }
  function tilt(o, dt) {
    if (TL.st !== 'on' || TL.raw == null || o.steer != null) return; if (TL.at != null) { if (Math.abs(TL.raw - TL.at) < 4) return; TL.at = null; }
    var d = TL.raw - TL.c, x = clamp((Math.abs(d) - 1.5) / (FULL / cur().tune.tilt.sens - 1.5), 0, 1); x = (d < 0 ? -1 : 1) * Math.pow(x, 1.45); TL.v = TL.v == null ? x : TL.v + (x - TL.v) * Math.min(1, (dt || 0.016) / 0.07); o.steer = TL.v; o.tilt = 1;
  }
  function turned() { try { var s = window.screen && screen.orientation; return s && s.angle != null ? s.angle : +window.orientation || 0; } catch (e) { return 0; } }
  var tiltIn = {
    can: function () { return typeof window !== 'undefined' && !!window.DeviceOrientationEvent && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0; },
    state: function () { return TL.st; }, level: level, feed: tilted, lean: lean, full: FULL,
    /** must be called from a tap (an iPhone asks for permission then). Promise of the state */
    start: function () {
      tiltIn.stop(); TL.st = 'wait'; if (!tiltIn.can()) return Promise.resolve(TL.st = 'none'); var E = window.DeviceOrientationEvent, ask; try { ask = E.requestPermission ? E.requestPermission() : 'granted'; } catch (e) { ask = 'denied'; }
      return Promise.resolve(ask).catch(function () { return 'denied'; }).then(function (r) {
        if (TL.st !== 'wait') return TL.st; if (r !== 'granted') return TL.st = 'no'; TL.f = function (e) { tilted(e.beta, e.gamma, turned()); }; window.addEventListener('deviceorientation', TL.f);
        return new Promise(function (ok) { var n = 0; (function look() { if (TL.st !== 'wait') return ok(TL.st); if (++n > 15) { tiltIn.stop(); return ok(TL.st = 'none'); } setTimeout(look, 100); })(); });
      });
    },
    stop: function () { if (TL.f) window.removeEventListener('deviceorientation', TL.f); TL.f = null; TL.st = 'off'; TL.raw = TL.c = TL.v = TL.at = null; }
  };

  /** Everything the devices say now, for one frame. active: the device moved last, so it decides; a finger or a key takes over with yield().
      gas counts only after the pedal was seen released once: a wrong setting or a stuck pedal cannot start the car. */
  function read(dt) {
    var o = { steer: null, gas: 0, brake: 0, clutch: null, front: 0, rear: 0, hold: {}, press: [], lever: undefined, deg: 0, any: false }, tn = cur().tune;
    all().forEach(function (d) {
      if (d.need) return; var m = d.map, x, stays = tn.gear === 'hold' || tn.gear !== 'press' && d.kind !== 'pad';   // a real lever stays in its gear; a button is pressed once
      if (m.steer) { x = turn(d, m.steer); if (d.kind === 'wheel' && d.alive[m.steer.a] && d.on.steer === undefined) d.on.steer = true; if (d.pos.steer !== undefined && Math.abs(x - d.pos.steer) > 0.03 || d.pos.steer === undefined && Math.abs(x) > 0.12) { d.on.steer = true; d.pos.steer = x; if (Math.abs(x) > 0.3) d.seen.steer = 1; } if (d.pos.steer === undefined) d.pos.steer = x;
        if (d.on.steer) { x = steerOf(d, x); var k = tn.steer.smooth ? Math.min(1, (dt || 0.016) / (tn.steer.smooth * 0.25)) : 1; d.sm = d.sm === undefined ? x : d.sm + (x - d.sm) * k; o.steer = d.sm; o.deg = d.kind === 'wheel' ? tn.steer.deg : 0; d.used = true; } }
      ['gas', 'brake', 'front', 'rear'].forEach(function (f) { if (!m[f]) return; x = val(d, m[f]); if (f === 'gas') { if (x < 0.1) d.arm.gas = true; else if (!d.arm.gas) return; } x = shape(x, tn.pedal.dead, tn.pedal.top, tn.pedal.lin); if (x > 0.25) d.seen[f] = 1; if (x > 0) d.used = true; o[f] = Math.max(o[f], x); });
      if (m.clutch) { x = val(d, m.clutch); if (m.clutch.b != null) { if (x > 0.5) { o.hold.clutch = 1; d.seen.clutch = 1; d.used = true; } } else { if (Math.abs(x - (d.pos.clutch || 0)) > 0.03) { d.pos.clutch = x; d.on.clutch = true; if (x > 0.25) d.seen.clutch = 1; } if (d.on.clutch) { o.clutch = Math.max(o.clutch || 0, shape(x, tn.pedal.dead, tn.pedal.top, tn.pedal.lin)); d.used = true; } } }
      Object.keys(m).forEach(function (f) { if (AX.indexOf(f) >= 0) return; var on = val(d, m[f]) > 0.5; if (on) { d.seen[f] = 1; d.used = true; if (HOLD[f]) o.hold[f] = 1; } if (on && !d.was[f] && !HOLD[f] && (!stays || GEARS.indexOf(f) < 0)) o.press.push(f); d.was[f] = on; });
      if (stays && GEARS.some(function (g) { return m[g] && has(d, m[g]); })) { var g = 0; GEARS.forEach(function (q) { if (d.was[q]) g = q === 'gR' ? 'R' : +q.slice(1); }); if (g !== d.lv) { d.lv = g; d.lt = 0; } else d.lt = (d.lt || 0) + (dt || 0.016); if (d.lev === undefined || g || d.lt > 0.12) d.lev = g; o.lever = d.lev; }
      if (d.used) o.any = true;
    });
    tilt(o, dt); return o;
  }
  /* a finger or a key now does this: the device waits until it moves again */
  function yield_(f) { if (f === 'steer') TL.at = TL.raw; all().forEach(function (d) { d.on[f] = false; }); }
  function arm() { all().forEach(function (d) { d.arm = {}; d.used = false; d.sm = undefined; }); }

  /* ---------- learning one control of any device ---------- */
  function learn(d, what, map) {
    map = map || {}; var L = { d: d, t: 0, st: 0, base: d.ax.slice(), real: d.alive.slice(), lo: [], hi: [], first: [], prev: d.ax.slice(), down: d.bt.map(function (v) { return v > 0.5; }), h0: d.ax.map(hat), src: null, k: 0, pick: -1 };
    var isHat = function (i) { return Math.abs(L.base[i]) > 1.05 || Math.abs(d.ax[i]) > 1.05 || i === 9 && d.ax.length > 9; }, taken = function (i, not) { return AX.some(function (f) { return f !== not && map[f] && map[f].a === i; }); };
    L.feed = function (dt) {
      L.t += dt; var i, v, best = -1, far = 0, q;
      for (i = 0; i < d.ax.length; i++) { v = d.ax[i]; if (!d.alive[i]) continue; if (L.first[i] === undefined) { L.first[i] = L.real[i] ? L.base[i] : v; L.lo[i] = L.hi[i] = L.first[i]; } L.lo[i] = Math.min(L.lo[i], v); L.hi[i] = Math.max(L.hi[i], v); }
      if (what === 'left' || what === 'right' || what === 'centre') {
        if (what === 'left') { for (i = 0; i < d.ax.length; i++) if (!isHat(i) && L.first[i] !== undefined) { q = Math.abs(d.ax[i] - (L.real[i] ? L.base[i] : 0)); if (q > far) { far = q; best = i; } } } else { best = map.steer.a; far = Math.abs(d.ax[best] - map.steer.l); }
        if (best < 0) return null; v = d.ax[best]; L.pick = best; L.st = Math.abs(v - (L.hold == null ? 9 : L.hold)) < 0.015 && L.pk === best ? L.st + dt : 0; if (!L.st) { L.hold = v; L.pk = best; }
        if (what === 'centre') { var a = map.steer.l, b = map.steer.r; L.k = 1 - Math.min(1, Math.abs(v - (a + b) / 2) / Math.abs(b - a) * 2); return Math.abs(v - (a + b) / 2) < Math.abs(b - a) * 0.12 && L.st > 0.6 ? { a: best, c: v } : null; }
        L.k = Math.min(1, far / (what === 'left' ? 1 : 2)); if (far > (what === 'left' ? 0.25 : 0.5) && (Math.abs(v) > 0.97 && L.st > 0.3 || L.st > 1.4)) return { a: best, v: v }; return null;
      }
      if (what === 'gas' || what === 'brake' || what === 'clutch' || what === 'front' || what === 'rear') {
        for (i = 0; i < d.bt.length; i++) { if (d.bt[i] > 0.5 && !L.down[i]) L.src = { b: i }; if (L.src && L.src.b === i && d.bt[i] < 0.1 && L.k >= 0) { var ab = L.src; L.src = null; if (!AX.some(function (f) { return f !== what && map[f] && map[f].b === ab.b; })) L.bt = { s: ab, t: L.t }; } }
        for (i = 0; i < d.ax.length; i++) { if (isHat(i) || L.first[i] === undefined || map.steer && map.steer.a === i) continue; q = L.hi[i] - L.lo[i]; if (taken(i, what)) { var o = map.gas && map.gas.a === i && what !== 'gas' ? map.gas : null, e = o && (o.f > o.r ? L.lo[i] : L.hi[i]); if (!o || Math.abs(o.r) > 0.3 || Math.abs(e - o.r) < 0.5) continue; } if (q > far) { far = q; best = i; } }
        L.pick = best; L.k = Math.min(1, far / 1.6); if (best < 0) return null;
        if (far > 0.5) { v = d.ax[best]; L.st = Math.abs(v - L.prev[best]) < 0.01 ? L.st + dt : 0; L.prev = d.ax.slice(); var rest = L.first[best], full = Math.abs(L.hi[best] - rest) > Math.abs(L.lo[best] - rest) ? L.hi[best] : L.lo[best]; if (L.st > 0.3 && Math.abs(v - rest) < far * 0.25) return { a: best, r: v, f: full }; return null; }
        if (L.bt && L.t - L.bt.t > 0.25) return L.bt.s; return null;                                       // a pedal that is only a switch, or the triggers of a controller
      }
      for (i = 0; i < d.bt.length; i++) { if (d.bt[i] > 0.5) { if (!L.down[i]) { if (L.pick !== i) { L.pick = i; L.st = 0; } L.st += dt; if (L.st > 0.12) return { b: i }; return null; } } else L.down[i] = false; }
      for (i = 0; i < d.ax.length; i++) if (isHat(i) && d.alive[i]) { v = hat(d.ax[i]); if (v >= 0 && v % 2 === 0 && v !== L.h0[i]) { L.st += dt; if (L.st > 0.12) return { h: i, d: v }; return null; } if (v < 0) L.h0[i] = -1; }
      if (what === 'any' || L.stick) for (i = 0; i < Math.min(4, d.ax.length); i++) if (d.std && Math.abs(d.ax[i]) > 0.8 && Math.abs(L.base[i]) < 0.3) return { a: i, s: d.ax[i] > 0 ? 1 : -1 };
      L.st = 0; return null;
    };
    return L;
  }
  function same(a, b) { return !!a && !!b && (a.b != null ? a.b === b.b : a.h != null ? a.h === b.h && a.d === b.d : a.a != null && a.a === b.a && a.s === b.s && (a.l != null || b.l != null || a.f === b.f)); }   // one axis may be two pedals, one each way
  function meet(a, b) { return FN[a].split('').some(function (c) { return FN[b].indexOf(c) >= 0; }); }

  var C = {
    FN: FN, AX: AX, GEARS: GEARS, HOLD: HOLD, PRESET: PRESET, TUNE: TUNE, LAY: LAY, token: token, identify: identify, hat: hat, poll: poll, read: read, yield_: yield_, arm: arm, learn: learn, val: val, turn: turn, steerOf: steerOf, has: has, devices: all, tilt: tiltIn,
    on: function (n, f) { (HEAR[n] = HEAR[n] || []).push(f); return function () { HEAR[n] = HEAR[n].filter(function (x) { return x !== f; }); }; },
    account: function (k) { k = String(k || 'x'); if (k !== ACC) { ACC = k; all().forEach(mapOf); } },
    profile: cur, profiles: function () { return me().list; }, index: function () { return me().cur; }, save: save,
    use: function (i) { if (me().list[i]) { me().cur = i; save(); all().forEach(mapOf); } },
    add: function (name) { var p = copy(cur()); p.name = name; me().list.push(p); C.use(me().list.length - 1); }, rename: function (n) { cur().name = n; save(); },
    drop: function (i) { var m = me(); if (m.list.length < 2) return false; m.list.splice(i, 1); if (m.cur >= i && m.cur) m.cur--; save(); all().forEach(mapOf); return true; },
    /** back to the beginning: the keys, the feel, and everything learned about the devices in this profile */
    defaults: function () { var p = cur(), n = p.name; me().list[me().cur] = fresh(n); all().forEach(function (d) { delete db().dev[d.key]; }); save(); all().forEach(mapOf); },
    preset: function (k) { cur().preset = k; cur().keys = copy(PRESET[k]); save(); },
    /** the action of a key in this vehicle ('m', 'a' or 'b') */
    act: function (tok, v) { var k = cur().keys, r = null; Object.keys(FN).some(function (f) { if (k[f] && k[f].indexOf(tok) >= 0 && FN[f].indexOf(v) >= 0) { r = f; return true; } }); return r || (tok === 'Escape' ? 'pause' : null); },
    /** gives an action another key. Returns the actions that already use it, and changes nothing, unless take is true: then they lose it */
    bindKey: function (f, tok, take) { if (NOKEY[tok] || /^F\d/.test(tok) || tok === 'Escape') return ['!']; var p = cur(), h = Object.keys(p.keys).filter(function (g) { return g !== f && p.keys[g].indexOf(tok) >= 0 && meet(f, g); }); if (h.length && !take) return h; h.forEach(function (g) { p.keys[g] = p.keys[g].filter(function (x) { return x !== tok; }); }); p.keys[f] = [tok]; p.preset = 'custom'; save(); return []; },
    bind: function (d, f, src, take) { var m = copy(d.map), h = Object.keys(m).filter(function (g) { return g !== f && same(m[g], src) && meet(f, g); }); if (h.length && !take) return h; h.forEach(function (g) { delete m[g]; }); if (src) m[f] = src; else delete m[f]; remember(d, m, d.ok); return []; },
    learned: function (d, map) { remember(d, map, true); }, trust: function (d) { remember(d, d.map, true); },
    kind: function (d, k) { d.kind = k; remember(d, d.map, d.ok); }, forget: function (d) { delete cur().maps[d.key]; delete db().dev[d.key]; save(); mapOf(d); },
    /** works | wait (assigned, not moved yet) | none (not assigned) | cal (needs calibration) | no (the browser cannot see this input) */
    status: function (d, f) { var s = d.map[f]; if (!s) return 'none'; if (!has(d, s)) return 'no'; if (d.need) return 'cal'; return d.seen[f] ? 'works' : 'wait'; },
    reset: function () { DEV = {}; DB = mem = null; HEAR = {}; ACC = 'x'; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else window.Controls = C;
})();
