/* Smart School Kids: sounds made in the browser (no audio files) and the spoken voice (the device's own voices). */
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var ctx = null;
  function ac() {
    if (ctx) { if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; } return ctx;
  }
  K.audioReady = ac;

  // one soft note: freq in Hz, start offset, length, wave
  function note(f, at, len, type, vol) {
    var c = ac(); if (!c || !K.S.sound) return;
    var t0 = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (len || 0.25));
    o.start(t0); o.stop(t0 + (len || 0.25) + 0.03);
  }
  K.note = note;
  K.NOTES = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0, A: 440.0, B: 493.88, C2: 523.25 };

  var SFX = {
    tap: function () { note(520, 0, 0.08, 'triangle', 0.1); },
    pop: function () { note(700, 0, 0.06, 'square', 0.08); note(1100, 0.04, 0.09, 'triangle', 0.1); },
    ok: function () { note(660, 0, 0.12, 'triangle'); note(880, 0.09, 0.18, 'triangle'); },
    bad: function () { note(240, 0, 0.16, 'sine', 0.12); note(190, 0.12, 0.2, 'sine', 0.1); },
    whoosh: function () { var c = ac(); if (!c || !K.S.sound) return; var t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.25); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.3); },
    star: function () { note(880, 0, 0.18, 'triangle'); note(1320, 0.07, 0.3, 'triangle'); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.11, 0.3, 'triangle', 0.15); }); note(1319, 0.5, 0.5, 'triangle', 0.12); },
    flip: function () { note(380, 0, 0.05, 'square', 0.06); },
    sticker: function () { [784, 988, 1175, 1568].forEach(function (f, i) { note(f, i * 0.09, 0.25, 'sine', 0.14); }); },
    chomp: function () { note(150, 0, 0.1, 'square', 0.1); note(110, 0.08, 0.12, 'square', 0.09); }
  };
  K.sfx = function (n) { if (!K.S.sound) return; var f = SFX[n]; if (f) { try { f(); } catch (e) {} } };

  // spoken voice
  var voices = [];
  function loadVoices() { try { voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch (e) { voices = []; } }
  if ('speechSynthesis' in window) { loadVoices(); try { window.speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {} }
  var LANGTAG = { en: 'en', fr: 'fr', rw: 'rw' };
  // Inside the Android app the phone's own text-to-speech is reached through window.AndroidTTS (the WebView has no speechSynthesis).
  K.canSpeak = function () {
    if (window.AndroidTTS) { try { return !!window.AndroidTTS.available(LANGTAG[K.lang()]); } catch (e) { return false; } }
    if (!('speechSynthesis' in window)) return false;
    var l = LANGTAG[K.lang()]; return voices.some(function (v) { return v.lang && v.lang.toLowerCase().indexOf(l) === 0; });
  };
  K.say = function (text) {
    if (window.AndroidTTS && K.S.voice && text) { try { window.AndroidTTS.speak(String(text).replace(/<[^>]+>/g, ''), LANGTAG[K.lang()]); } catch (e) {} return; }
    if (!K.S.voice || !text || !('speechSynthesis' in window)) return;
    var l = LANGTAG[K.lang()], v = null;
    for (var i = 0; i < voices.length; i++) { if (voices[i].lang && voices[i].lang.toLowerCase().indexOf(l) === 0) { v = voices[i]; break; } }
    if (!v) return;   // no voice for this language on this device: the words stay on screen
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, '')); u.voice = v; u.lang = v.lang; u.rate = 0.85; u.pitch = 1.15;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  };
  K.shutUp = function () { try { if (window.AndroidTTS) window.AndroidTTS.stop(); else if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} };
})();
