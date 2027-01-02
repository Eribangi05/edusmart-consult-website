/* examiner.js: the sound of the driving academy. The speaking itself is voice.js, the same for the whole app: recordings, natural voices and
   the voices of the device. When there is no voice for the language, a chime plays and the instruction is shown.
   Engine, indicator and other sounds are made here, not downloaded. */
(function () {
  'use strict';
  var KEY = 'amg-academy', O = { voice: 0.9, fx: 0.5, eng: -1, road: 0.5, amb: 0.4, mute: false, text: true, lang: '', easy: false, pol: 'mid', q: 'auto', hands: true, look: 1 }, AC = null, eng = null, said = null;
  try { var sv = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(O).forEach(function (k) { if (typeof sv[k] === typeof O[k]) O[k] = sv[k]; }); } catch (e) { }
  if (O.eng < 0) O.eng = O.fx;                                          // the engine had the volume of the other sounds before
  function W(k) { return O.mute ? 0 : O[k]; }                            // the volume that counts now
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { } }
  function ctx() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume().catch(function () { }); return AC; }
  function beep(f, d, g, type, at) { var a = ctx(); if (!a || !g) return; var o = a.createOscillator(), n = a.createGain(), t = a.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.value = f; n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(g, t + 0.01); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n); n.connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, g, f, q, at) { var a = ctx(); if (!a || !g) return; var n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (var i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n); var s = a.createBufferSource(), l = a.createBiquadFilter(), v = a.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q || 1; v.gain.value = g; s.connect(l); l.connect(v); v.connect(a.destination); s.start(a.currentTime + (at || 0)); }
  function sweep(f, to, d, g, at) { var a = ctx(); if (!a || !g) return; var o = a.createOscillator(), n = a.createGain(), t = a.currentTime + (at || 0); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(to, t + d); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(g, t + 0.02); n.gain.setValueAtTime(g, t + d - 0.02); n.gain.linearRampToValueAtTime(0, t + d); o.connect(n); n.connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  /* the officer's whistle: a high tone that trembles as the pea turns, with breath in it. One long blow: stop; two short ones: go. Our own choice for the training */
  function blow(at, d, vol) {
    var a = ctx(), g = W('fx') * 0.22 * (vol || 1); if (!a || !g) return; var t = a.currentTime + at, n = a.createGain(), l = a.createOscillator(), lg = a.createGain(); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(g, t + 0.03); n.gain.setValueAtTime(g, t + d - 0.05); n.gain.linearRampToValueAtTime(0, t + d); n.connect(a.destination);
    l.type = 'triangle'; l.frequency.value = 38; lg.gain.value = 130; l.connect(lg); [2850, 3120].forEach(function (f, i) { var o = a.createOscillator(), v = a.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f * 0.9, t); o.frequency.linearRampToValueAtTime(f, t + 0.05); lg.connect(o.frequency); v.gain.value = i ? 0.45 : 0.75; o.connect(v); v.connect(n); o.start(t); o.stop(t + d + 0.02); }); l.start(t); l.stop(t + d + 0.02); noise(d, g * 0.5, 3000, 5, at);
  }
  var FX = {
    tick: function () { noise(0.03, W('fx') * 0.5, 2300, 3); }, tock: function () { noise(0.03, W('fx') * 0.4, 1500, 3); }, gear: function () { noise(0.07, W('fx') * 0.8, 420, 2); noise(0.05, W('fx') * 0.6, 900, 3, 0.06); }, grind: function () { noise(0.4, W('fx') * 0.9, 1100, 6); },
    hand: function () { for (var i = 0; i < 4; i++) noise(0.03, W('fx') * 0.6, 1700, 4, i * 0.05); }, start: function () { for (var i = 0; i < 5; i++) noise(0.11, W('fx') * 0.7, 260, 1.5, i * 0.1); }, stall: function () { beep(70, 0.35, W('fx') * 0.4, 'sawtooth'); noise(0.3, W('fx') * 0.5, 200, 1); },
    belt: function () { noise(0.04, W('fx') * 0.9, 2600, 5); }, horn: function () { beep(392, 0.45, W('fx') * 0.25, 'sawtooth'); beep(494, 0.45, W('fx') * 0.25, 'sawtooth'); }, bump: function (k) { if (k === 'car') { noise(0.34, W('fx'), 95, 0.8); noise(0.16, W('fx') * 0.8, 900, 0.9, 0.01); noise(0.3, W('fx') * 0.35, 2600, 1.4, 0.05); return; } if (k === 'tap') { noise(0.1, W('fx') * 0.6, 210, 1); return; } noise(k === 'cone' ? 0.12 : 0.22, W('fx') * 0.9, k === 'cone' ? 700 : 130, 1.2); if (k !== 'cone') noise(0.08, W('fx') * 0.5, 480, 1, 0.02); }, bad: function () { beep(196, 0.3, W('fx') * 0.4, 'triangle'); }, good: function () { beep(660, 0.16, W('fx') * 0.35); beep(880, 0.3, W('fx') * 0.35, 'sine', 0.13); },
    click: function () { noise(0.025, W('fx') * 0.8, 1900, 4); noise(0.02, W('fx') * 0.5, 3100, 5, 0.03); }, lock: function () { noise(0.05, W('fx') * 1.0, 700, 3); noise(0.04, W('fx') * 0.7, 1500, 4, 0.06); }, wipe: function () { noise(0.28, W('fx') * 0.13, 900, 0.8); }, glass: function () { noise(0.9, W('fx') * 0.16, 330, 3); }, whistle: function (q) { if (q.k === 'stop') blow(0, 0.85, q.vol); else { blow(0, 0.17, q.vol); blow(0.27, 0.26, q.vol); } },
    toot: function (q) { var g = W('fx') * 0.2 * q.vol, f = q.k === 'moto' ? 560 : q.k === 'car' ? 410 : 285, l = q.n > 1 ? 0.5 : 0.2; beep(f, l, g, 'sawtooth'); beep(f * 1.26, l, g, 'sawtooth'); if (q.n === 1) { beep(f, 0.16, g, 'sawtooth', 0.32); beep(f * 1.26, 0.16, g, 'sawtooth', 0.32); } },
    /* a patrol behind the learner: two short rising and falling calls, never a long siren. The camera: a shutter. The officer at the window: a radio clicks, two soft tones */
    siren: function () { var g = W('fx') * 0.16; [0, 0.42].forEach(function (t) { sweep(620, 1080, 0.2, g, t); sweep(1080, 640, 0.2, g, t + 0.2); }); },
    shutter: function () { noise(0.03, W('fx') * 0.9, 3400, 3); noise(0.05, W('fx') * 0.7, 1500, 3, 0.07); beep(1320, 0.09, W('fx') * 0.16, 'sine', 0.42); beep(990, 0.16, W('fx') * 0.16, 'sine', 0.52); },
    talk: function () { noise(0.05, W('fx') * 0.5, 2100, 2); noise(0.16, W('fx') * 0.16, 1300, 1.2, 0.05); beep(740, 0.1, W('fx') * 0.16, 'sine', 0.24); },
    air: function () { noise(0.55, W('fx') * 0.3, 2900, 0.9); noise(0.2, W('fx') * 0.3, 1500, 1, 0.5); },
    /* the door of a bus: air and a soft stop; the bell of a passenger who wants to get off */
    door: function () { noise(0.55, W('fx') * 0.5, 2400, 0.7); noise(0.7, W('fx') * 0.35, 500, 0.9, 0.35); noise(0.07, W('fx') * 0.8, 180, 1, 1.25); }, ding: function () { beep(1175, 0.5, W('fx') * 0.3, 'sine'); beep(880, 0.7, W('fx') * 0.25, 'sine', 0.28); },
    chime: function () { beep(784, 0.35, W('voice') * 0.3); beep(988, 0.5, W('voice') * 0.26, 'sine', 0.16); }, alarm: function () { for (var i = 0; i < 3; i++) beep(1050, 0.12, Math.max(W('voice'), W('fx')) * 0.45, 'square', i * 0.16); }
  };
  /* the engine: two tones and a filter that follow the revolutions */
  function motor(rpm, gas, moto) {
    if (!W('eng') || !rpm) { if (eng) { eng.g.gain.setTargetAtTime(0, AC.currentTime, 0.08); } return; }
    var a = ctx(); if (!a) return;
    if (!eng) { eng = { a: a.createOscillator(), b: a.createOscillator(), f: a.createBiquadFilter(), g: a.createGain() }; eng.a.type = 'sawtooth'; eng.b.type = 'square'; eng.f.type = 'lowpass'; eng.g.gain.value = 0; var h = a.createGain(); h.gain.value = 0.35; eng.a.connect(eng.f); eng.b.connect(h); h.connect(eng.f); eng.f.connect(eng.g); eng.g.connect(a.destination); eng.a.start(); eng.b.start(); }
    var f = rpm / 60 * (moto ? 1.5 : 2) * 1.5, t = a.currentTime; eng.a.frequency.setTargetAtTime(f, t, 0.04); eng.b.frequency.setTargetAtTime(f / 2 + 1.5, t, 0.04); eng.f.frequency.setTargetAtTime(220 + rpm * 0.12 + gas * 500, t, 0.05); eng.g.gain.setTargetAtTime(W('eng') * (0.05 + gas * 0.07), t, 0.06);
  }
  /* what the wheels and the place sound like: one endless noise through three filters. s: the vehicle, or null for silence */
  var rd = null, bird = 0;
  function roll(s, moto, dt, wet, busy) {
    if (!rd && (!s || !W('road') && !W('amb'))) return; var a = ctx(); if (!a) return; var t = a.currentTime;
    if (!rd) {
      var n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0), z = 0; for (var i = 0; i < n; i++) c[i] = Math.random() * 2 - 1; for (i = 0; i < 2000; i++) { z = i / 2000; c[i] = c[i] * z + c[n - 2000 + i] * (1 - z); }
      rd = { n: a.createBufferSource() }; rd.n.buffer = b; rd.n.loop = true; rd.n.loopEnd = (n - 2000) / a.sampleRate; [['tyre', 'lowpass', 260, 0.6], ['brake', 'bandpass', 2700, 14], ['air', 'bandpass', 420, 0.4], ['fan', 'bandpass', 900, 0.5], ['wind', 'bandpass', 620, 0.35]].forEach(function (q) { var f = a.createBiquadFilter(), g = a.createGain(); f.type = q[1]; f.frequency.value = q[2]; f.Q.value = q[3]; g.gain.value = 0; rd.n.connect(f); f.connect(g); g.connect(a.destination); rd[q[0]] = { f: f, g: g }; }); rd.n.start();
    }
    var v = s ? Math.abs(s.v) : 0, br = s ? Math.max(s.brake || 0, s.front || 0) : 0, turn = s ? Math.abs(s.steer || 0) : 0, k = Math.min(1, v / 14), set = function (q, g) { rd[q].g.gain.setTargetAtTime(g, t, 0.09); };
    var cb = s && cabin_ || {}, wo = cb.m ? Math.max(cb.m.winL || 0, cb.m.winR || 0) : 0; set('fan', W('road') * 0.05 * (cb.fan || 0)); set('wind', W('road') * wo * (0.05 + 0.3 * k));
    rd.tyre.f.frequency.setTargetAtTime(180 + v * (moto ? 60 : 45), t, 0.1); set('tyre', W('road') * k * (moto ? 0.10 : 0.16) * (1 + (wet ? 0.6 : 0)));
    set('brake', W('road') * (v > 0.4 ? Math.max(br > 0.55 ? (br - 0.5) * 0.35 * Math.min(1, v / 5) : 0, turn > 0.8 && v > 5 ? 0.12 : 0) : 0)); rd.brake.f.frequency.setTargetAtTime(br > 0.55 ? 1900 + v * 70 : 900, t, 0.1);
    set('air', s ? W('amb') * (0.018 + (moto ? k * 0.09 : k * 0.02) + (busy ? 0.02 : 0)) : 0);
    if (s && W('amb') && (bird -= dt || 0) < 0) { bird = 5 + Math.random() * 9; for (var j = 0, f0 = 2600 + Math.random() * 1400; j < 2 + Math.random() * 3; j++) beep(f0 + (j % 2) * 420, 0.09, W('amb') * 0.035, 'sine', j * 0.13); }
  }
  /* another vehicle goes by: near 0..1 */
  function pass(big) { if (!W('amb')) return; noise(1.1, W('amb') * (big ? 0.5 : 0.32), big ? 170 : 300, 0.7); }
  function hush() { Voice.stop(); duck(0); }
  function duck(on) { if (window.Radio) Radio.duck(on); if (eng && AC) eng.f.Q.value = on ? 0.2 : 1; }
  /** Speak one instruction. text: its words in the chosen language. Resolves when it is over, with how it was given. */
  function say(id, text, lang) {
    hush(); said = [id, text, lang]; if (!W('voice')) return Promise.resolve('off'); duck(1);
    return Voice.say({ id: id, text: text, lang: lang, role: 'examiner', vol: W('voice') }).then(function (how) { if (how !== 'cut') duck(0); if (how === 'text') FX.chime(); return how; });
  }
  function has(lang) { return Voice.has(lang, 'examiner'); }
  var cabin_ = null;      // the switches of the open drive (cabin.js): the fan and the open windows are heard
  window.Examiner = { cabin: function (c) { cabin_ = c; }, opt: O, set: function (k, v) { O[k] = v; keep(); if (k === 'voice' && !v) hush(); if (k === 'eng' && !v || k === 'mute' && v) motor(0); if (k === 'mute' && v) hush(); if (k === 'road' || k === 'amb' || k === 'mute') roll(null); }, say: say, again: function () { if (said) say(said[0], said[1], said[2]); }, stop: hush, fx: function (n, k) { if (W('fx') || n === 'alarm') FX[n](k); }, motor: motor, roll: roll, pass: pass, has: has, wake: ctx,
    quiet: function () { hush(); if (eng) { try { eng.a.stop(); eng.b.stop(); } catch (e) { } eng = null; } if (rd) { try { rd.n.stop(); } catch (e) { } rd = null; } if (AC && AC.state === 'running') AC.suspend().catch(function () { }); } };
})();
