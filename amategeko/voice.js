/* voice.js: everything the app says goes through here. One engine for lessons, questions, signs, activities and the examiner.
   Where a voice can come from, all in the language of the text:
     rec     a person's recording, or narration made beforehand: data/voice.json, files in assets/voice/
     studio  a natural voice made by the server (POST /v1/voice/say); it appears only when the server has one, and is kept on the device once heard
     device  a voice installed on the phone or computer
   When there is none, the learner reads the text. A voice of another language never reads Kinyarwanda, and a Kinyarwanda voice that no
   Kinyarwanda speaker has checked is offered in the settings but never chosen by itself.
   The first part (words, sentences, choice, stretch) has no browser in it and runs in Node for the tests. Screens: voice-view.js. */
(function () {
  'use strict';
  var LANGS = ['rw', 'en', 'fr'], WORDS = { all: [], rw: [], en: [], fr: [], tens_rw: {} }, RATE = [0.75, 1.35], PITCH = [0.8, 1.2];
  var clamp = function (v, a, b) { v = +v; return v >= a && v <= b ? v : v < a ? a : v > b ? b : 1; };

  /* ---------- from the written text to what is said ---------- */
  function plain(s) {
    return String(s == null ? '' : s).replace(/<\/(p|li|h\d|div|tr)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&#39;/g, '’').replace(/&quot;/g, '"').replace(/&lt;|&gt;/g, ' ').replace(/&amp;/g, '&')
      .replace(/[\u2190-\u21ff\u2300-\u23ff\u2500-\u27bf\u2b00-\u2bff\ufe0f\u200d]|[\ud83c-\ud83e][\udc00-\udfff]/g, ' ').replace(/[«»“”"*_#|•{}\[\]<>]/g, ' ').replace(/\s*[—–]\s*/g, ', ').replace(/…/g, '.').replace(/[ \t\u00a0\u202f]+/g, ' ').replace(/ ([.,;:!?])(?=\s|$)/g, '$1').trim();
  }
  function spoken(text, lang) {
    var s = plain(text), run = function (r) { try { s = s.replace(new RegExp(r[0], 'g'), r[1]); } catch (e) { } };
    (WORDS.all || []).forEach(run); (WORDS[lang] || []).forEach(run);
    if (lang === 'rw') s = s.replace(/(^|[\s(])(\d{2,3})(?=[\s;:!?)]|[.,](?:\s|$)|$)/g, function (m, a, n, at) { return WORDS.tens_rw && WORDS.tens_rw[n] && !/(^|\s)[A-F]$/.test(s.slice(0, at)) ? a + WORDS.tens_rw[n] : m; });
    return s.replace(/[ \t]+/g, ' ').trim();
  }
  /** Sentences with the silence after each one, in milliseconds. max: the longest piece; a longer sentence is cut at a comma or a space. */
  function sentences(s, max) {
    var out = []; max = max || 220;
    s.split(/\n+/).forEach(function (par) {
      par = par.trim(); if (!par) return;
      var bits = [], from = 0, re = /([.!?;:]+)\s+/g, m;
      while ((m = re.exec(par))) {
        var before = par.slice(from, m.index), end = m[1].slice(-1);
        if (end === '.' && /(^|\s)([A-Z]|\d{1,2}|Art|No|Dr|St|M|Mme)$/.test(before) && !/\d{2,}$/.test(before) && before.length < 5) continue;       // "1. Hagarara": the number stays with its sentence
        if (before.trim()) bits.push([before.trim() + m[1], end === ':' ? 180 : end === ';' ? 220 : 330]); from = re.lastIndex;
      }
      if (par.slice(from).trim()) bits.push([par.slice(from).trim(), 330]);
      bits.forEach(function (b) {
        var t = b[0]; while (t.length > max) { var k = t.lastIndexOf(', ', max); if (k < max * 0.4) k = t.lastIndexOf(' ', max); if (k < 1) k = max; out.push({ t: t.slice(0, k + 1).trim(), gap: 90 }); t = t.slice(k + 1).trim(); }
        if (t) out.push({ t: t, gap: b[1] });
      });
      if (out.length) out[out.length - 1].gap = 520;
    });
    if (out.length) out[out.length - 1].gap = 0; return out;
  }
  /** Joins short sentences for a voice that is fetched: fewer requests and a more natural melody. */
  function group(list, max) { var out = []; list.forEach(function (x) { var l = out[out.length - 1]; if (l && l.gap < 500 && l.t.length + x.t.length < max) { l.t += ' ' + x.t; l.gap = x.gap; } else out.push({ t: x.t, gap: x.gap }); }); return out; }
  /** The pieces in which a text is looked up among the sound files made beforehand: whole sentences; the letter of an answer or the number of a sign on its own. */
  function parts(text, lang) { var out = []; sentences(spoken(text, lang), 420).forEach(function (x) { var m = /^([A-F])[.,] (.+)$/.exec(x.t) || /^([A-F] \d{1,2}(?: [a-z])?)[.,:]? ([A-Z].+)$/.exec(x.t); if (m) out.push({ t: m[1], gap: 120 }); out.push({ t: m ? m[2] : x.t, gap: x.gap }); }); return out; }
  /** The name of the sound file of a piece. A full stop, a colon or nothing at the end sound the same. */
  function key(t) { return hash(t.replace(/[\s;:,.]+$/, '')); }
  function hash(s) { var a = 0x811c9dc5, b = 0x1b873593; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); } return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); }

  /* ---------- which voice ---------- */
  var JOKE = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|hysterical|pipe organ|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;
  var WOMEN = /\b(female|samantha|karen|moira|tessa|fiona|victoria|allison|ava|susan|serena|kate|martha|catherine|zira|hazel|libby|sonia|jenny|aria|michelle|ana|emma|amelie|amélie|audrey|aurelie|aurélie|marie|virginie|hortense|julie|denise|eloise|sylvie|celeste|céleste)\b/i, MEN = /\b(male|daniel|alex|aaron|oliver|arthur|gordon|rishi|tom|nathan|evan|david|mark|george|ryan|thomas|guy|christopher|eric|roger|steffan|brian|andrew|nicolas|paul|claude|henri|antoine|jean)\b/i;
  function gender(n) { return /female/i.test(n) || WOMEN.test(n) ? 'f' : MEN.test(n) ? 'm' : ''; }
  /** The voices of the device that can be used. x: what getVoices() gives */
  function fromDevice(x) {
    var seen = {}; return (x || []).filter(function (v) { var l = String(v.lang || '').toLowerCase().slice(0, 2); return LANGS.indexOf(l) >= 0 && !JOKE.test(v.name) && !(l === 'rw' && /espeak/i.test(v.name)); }).map(function (v) {
      var good = /natural|neural|enhanced|premium|siri/i.test(v.name) ? 3 : /google/i.test(v.name) ? 2 : /espeak|compact/i.test(v.name) ? 0 : 1, tag = String(v.lang).replace('_', '-');
      return { id: 'dev:' + (v.voiceURI || v.name) + '|' + tag, kind: 'device', name: String(v.name).replace(/\s*\((?:enhanced|premium)\)/i, ''), lang: tag.slice(0, 2).toLowerCase(), tag: tag, gender: gender(v.name), styles: [], pitch: true, offline: !!v.localService, good: good, checked: false, raw: v };
    }).filter(function (v) { return seen[v.id] ? false : (seen[v.id] = 1); });
  }
  /** The voices a language may use without being asked, best first. */
  function auto(list, lang) {
    var rank = { rec: 30, studio: 20, device: 10 };
    return list.filter(function (v) { return v.lang === lang && (v.checked || v.kind === 'device' && lang !== 'rw'); }).sort(function (a, b) { return rank[b.kind] - rank[a.kind] || (b.good || 0) - (a.good || 0) || (b.offline ? 1 : 0) - (a.offline ? 1 : 0); });
  }
  /** What to try, in order: the learner's own choice, then the automatic ones. */
  function order(list, prefs, lang, role) {
    var ex = role === 'examiner' && prefs.ex[lang], p = ex || prefs.by[lang] || {}, own = p.v && list.find(function (v) { return v.id === p.v && v.lang === lang; }), rest = auto(list, lang);
    return own ? [own].concat(rest.filter(function (v) { return v !== own; })) : rest;
  }

  /* ---------- speed and pitch of recorded sound, each on its own (waveform overlap: the voice does not turn into a cartoon) ---------- */
  function stretch(x, sr, tempo) {
    if (Math.abs(tempo - 1) < 0.01 || x.length < sr * 0.1) return x;
    var W = Math.round(sr * 0.03) & ~1, H = W / 2, S = Math.round(sr * 0.012), n = Math.floor(x.length / tempo), out = new Float32Array(n + W), win = new Float32Array(W), i, at = 0;
    for (i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
    for (i = 0; i < H; i++) out[i] = x[i] * (1 - win[i]);                                       // the very first half has nothing to overlap with
    for (var o = 0; o + W <= n + H; o += H) {
      var want = Math.round(o * tempo), best = want, top = -Infinity;
      if (o) { var next = at + H; for (var d = -S; d <= S; d += 2) { var c = want + d, sum = 0; if (c < 0 || c + W >= x.length || next + H >= x.length) continue; for (i = 0; i < H; i += 4) sum += x[next + i] * x[c + i]; if (sum > top) { top = sum; best = c; } } }
      if (best + W > x.length) break; for (i = 0; i < W; i++) out[o + i] += x[best + i] * win[i]; at = best;
    }
    return out.subarray(0, n);
  }

  var CORE = { plain: plain, spoken: spoken, sentences: sentences, group: group, parts: parts, key: key, hash: hash, fromDevice: fromDevice, auto: auto, order: order, stretch: stretch, words: function (w) { if (w) WORDS = w; return WORDS; }, clamp: clamp, RATE: RATE, PITCH: PITCH, LANGS: LANGS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = CORE; return; }

  /* ================= in the browser ================= */
  var KEY = 'amg-voice', P = blank(), files = { rw: {}, en: {}, fr: {} }, people = [], studio = [], AC = null, job = null, last = null, subs = [], buf = {}, bufN = [], ready = null, asked = null;
  function blank() { return { by: {}, ex: {}, rate: 1, pitch: 1, vol: 0.9, play: false, u: 0 }; }
  function clean(o) {
    var d = blank(), one = function (m) { var r = {}; LANGS.forEach(function (l) { var x = m && m[l]; if (x && typeof x === 'object') r[l] = { v: String(x.v || '').slice(0, 200), style: String(x.style || '').slice(0, 20) }; }); return r; };
    if (!o || typeof o !== 'object') return d; d.by = one(o.by); d.ex = one(o.ex); d.rate = clamp(o.rate, RATE[0], RATE[1]); d.pitch = clamp(o.pitch, PITCH[0], PITCH[1]); d.vol = typeof o.vol === 'number' && o.vol >= 0 && o.vol <= 1 ? o.vol : 0.9; d.play = !!o.play; d.u = +o.u || 0; return d;
  }
  try { P = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { }
  function keep() { P.u = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } if (window.Cloud) Cloud.changed(); }
  function tell(what) { subs.slice().forEach(function (f) { try { f(what); } catch (e) { } }); }
  function here() { return typeof S !== 'undefined' && S.lang || 'rw'; }
  function base() { return String(window.AMG_CLOUD_URL || 'https://smart-school-cloud-sync-y8bj.onrender.com').replace(/\/$/, '') + '/v1/voice'; }
  function token() { return typeof S !== 'undefined' && S.cloud && S.cloud.token || ''; }
  function ctx() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } } if (AC.state !== 'running') AC.resume().catch(function () { }); return AC; }
  function raw() { try { return window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { return []; } }

  /** Loads what the voices need: once. The recordings and words are in the app; the server is asked once a session, by itself, without waiting. */
  function load() {
    if (ready) return ready; var get = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };
    var at = function (n) { return window.AMG_DATA ? window.AMG_DATA(n) : 'data/' + n + '.json'; }; ready = Promise.all([get(at('voice')), get(at('voice-words'))]).then(function (r) {
      LANGS.forEach(function (l) { files[l] = r[0][l] || {}; }); if (r[1].rw) WORDS = r[1];
      var sets = {}; Object.keys(r[0].sets || {}).forEach(function (k) { sets[k] = {}; r[0].sets[k].split(' ').forEach(function (h) { sets[k][h] = 1; }); });
      people = (r[0].voices || []).filter(function (v) { return v && v.id && LANGS.indexOf(v.lang) >= 0; }).map(function (v) { return { id: 'rec:' + v.id, kind: 'rec', name: String(v.name || v.id), lang: v.lang, tag: v.tag || v.lang, gender: v.gender || '', styles: [], style: v.style || '', pitch: true, offline: true, checked: !!v.checked, made: v.made || 'person', good: v.made === 'computer' ? 1 : 2, files: v.files || {}, dir: v.id + '/', set: sets[v.set] || null }; });
      LANGS.forEach(function (l) { if (Object.keys(files[l]).length) people.push({ id: 'rec:main-' + l, kind: 'rec', name: '', lang: l, tag: l, gender: '', styles: [], pitch: true, offline: true, checked: true, made: 'person', good: 3, files: files[l], set: null }); });
      if (window.speechSynthesis && !raw().length) return new Promise(function (y) { var t = setTimeout(y, 900); try { speechSynthesis.addEventListener('voiceschanged', function () { clearTimeout(t); y(); tell('voices'); }, { once: true }); } catch (e) { y(); } });
    }); return ready;
  }
  function server() {
    if (asked) return asked; if (navigator.onLine === false) return Promise.resolve([]);
    asked = fetch(base() + '/voices').then(function (r) { return r.ok ? r.json() : { voices: [] }; }).then(function (j) {
      studio = []; (j.voices || []).forEach(function (v) { (v.langs || []).forEach(function (l) { if (LANGS.indexOf(l.lang) >= 0) studio.push({ id: 'studio:' + v.id + ':' + l.lang, key: v.id, kind: 'studio', name: v.name, lang: l.lang, tag: l.lang, gender: v.gender || '', styles: v.styles || [], pitch: true, offline: false, checked: !!l.checked, made: 'computer', good: 2 }); }); });
      tell('voices'); return studio;
    }).catch(function () { asked = null; return []; }); return asked;
  }
  function all(lang) { var l = people.concat(token() ? studio : [], fromDevice(raw())); return lang ? l.filter(function (v) { return v.lang === lang; }) : l; }

  /* ---------- sound files: read, kept, played ---------- */
  function decode(b) { var a = ctx(); return a ? new Promise(function (y, n) { var p = a.decodeAudioData(b, y, n); if (p && p.catch) p.catch(n); }) : Promise.reject(new Error('no sound')); }
  function kept(k, make) { if (buf[k]) return buf[k]; bufN.push(k); if (bufN.length > 24) delete buf[bufN.shift()]; var p = buf[k] = make(); p.catch(function () { delete buf[k]; bufN = bufN.filter(function (x) { return x !== k; }); }); return p; }
  function file(f) { return kept(f, function () { return fetch('assets/voice/' + f).then(function (r) { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(decode); }); }
  /* narration from the server stays on the device: 400 pieces at most, 120 days */
  var STORE = 'voice-amg', MAX = 400, DAYS = 120 * 864e5;
  function made(v, text, style) {
    var k = hash([v.key, v.lang, style, text].join('\n')), url = 'https://voice.invalid/' + k; return kept(k, function () {
      var box = window.caches ? caches.open(STORE).catch(function () { return null; }) : Promise.resolve(null);
      return box.then(function (c) {
        return (c ? c.match(url) : Promise.resolve(null)).then(function (m) {
          if (m && Date.now() - (+m.headers.get('x-at') || 0) < DAYS) return m.arrayBuffer();
          var stop = window.AbortController ? new AbortController() : null, w = stop && setTimeout(function () { stop.abort(); }, 25000);
          return fetch(base() + '/say', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ voice: v.key, lang: v.lang, style: style, text: text }), signal: stop ? stop.signal : undefined }).then(function (r) {
            clearTimeout(w); if (!r.ok || !/^audio\//.test(r.headers.get('Content-Type') || '')) throw new Error('server ' + r.status); return r.arrayBuffer();
          }).then(function (b) { if (c) c.put(url, new Response(b.slice(0), { headers: { 'x-at': String(Date.now()), 'Content-Type': 'audio/mpeg' } })).then(function () { return c.keys(); }).then(function (ks) { return Promise.all(ks.slice(0, Math.max(0, ks.length - MAX)).map(function (x) { return c.delete(x); })); }).catch(function () { }); return b; });
        });
      }).then(decode);
    });
  }
  function fit(b, rate, pitch) {
    var a = ctx(), tempo = rate / pitch; if (Math.abs(tempo - 1) < 0.01) return b;
    var x = stretch(b.getChannelData(0), b.sampleRate, tempo), r = a.createBuffer(1, Math.max(1, x.length), b.sampleRate); r.getChannelData(0).set(x); return r;
  }

  /* ---------- one job at a time ---------- */
  function hushed(j) { clearTimeout(j.t); clearTimeout(j.w); var s = j.src; j.src = null; if (s) { s.onended = null; try { s.stop(); } catch (e) { } } if (j.utter) { j.utter.onend = j.utter.onerror = j.utter.onstart = null; j.utter = null; } if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { } }
  function end(j, how) { if (j.over) return; j.over = true; hushed(j); if (job === j) { job = null; } tell('end'); j.y(how); }
  function stop() { if (job) end(job, 'cut'); else if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { } }
  function pause() { var j = job; if (!j || j.paused) return; if (j.src) j.at = (j.at || 0) + (AC.currentTime - j.t0) * j.pr; j.paused = true; hushed(j); tell('pause'); }
  function resume() { var j = job; if (!j || !j.paused) return; j.paused = false; ctx(); tell('play'); piece(j); }
  function repeat() { var j = job; if (j) { hushed(j); j.at = 0; if (j.gone && j.i) j.i--; j.gone = false; j.paused = false; ctx(); tell('play'); return piece(j); } if (last) return say(last); }
  function vol(j) { return clamp(j.vol == null ? P.vol : j.vol, 0, 1); }

  function piece(j) {
    if (job !== j || j.paused) return; if (j.i >= j.list.length) return end(j, j.how);
    var c = j.list[j.i], v = j.v, done = function () { if (job !== j || j.paused) return; hushedPiece(j); j.at = 0; j.i++; j.gone = true; j.sounded = true; j.t = setTimeout(function () { j.gone = false; piece(j); }, c.gap / P.rate); };
    j.gone = false; tell('piece');
    if (v.kind === 'device') return talk(j, c, done);
    j.wait = true; tell('wait');
    var take = function (x) { return x.f ? file(x.f) : made(v, x.t, j.style); }, get = take(c), more = j.list[j.i + 1]; if (more) get.then(function () { if (job === j) take(more).catch(function () { }); }).catch(function () { });
    get.then(function (b) {
      if (job !== j || j.paused || j.list[j.i] !== c) return; j.wait = false; var a = ctx(), rate = j.rate || P.rate, pitch = j.pitch || P.pitch, g = a.createGain(), s = a.createBufferSource(); s.buffer = fit(b, rate, pitch); s.playbackRate.value = pitch; g.gain.value = vol(j); s.connect(g); g.connect(a.destination); j.src = s; j.gain = g; j.pr = pitch; j.t0 = a.currentTime; if ((j.at || 0) >= s.buffer.duration - 0.05) j.at = 0; s.onended = done; s.start(0, j.at || 0); tell('play');
    }).catch(function () { if (job !== j || j.list[j.i] !== c) return; j.wait = false; if (j.sounded) { j.paused = true; j.lost = true; hushed(j); tell('lost'); } else fallback(j); });      // never another voice in the middle of a text
  }
  function hushedPiece(j) { clearTimeout(j.w); if (j.src) { j.src.onended = null; j.src = null; } if (j.utter) { j.utter.onend = j.utter.onerror = null; j.utter = null; } }
  function talk(j, c, done) {
    var go_ = function () {
      if (job !== j || j.paused || j.list[j.i] !== c) return; var u = new SpeechSynthesisUtterance(c.t), v = j.v; u.voice = v.raw; u.lang = v.raw.lang; u.rate = 0.96 * (j.rate || P.rate); u.pitch = j.pitch || P.pitch; u.volume = vol(j); j.utter = u; j.how = 'device'; j.wait = false;
      u.onend = done; u.onerror = function () { if (job !== j || j.utter !== u) return; if (j.sounded) done(); else fallback(j); };
      j.w = setTimeout(function () { if (job === j && j.utter === u) { try { speechSynthesis.cancel(); } catch (e) { } done(); } }, 5000 + c.t.length * 150 / u.rate);                     // some phones never say that they have finished
      try { speechSynthesis.speak(u); } catch (e) { fallback(j); return; } tell('play');
    };
    if (speechSynthesis.speaking || speechSynthesis.pending) { try { speechSynthesis.cancel(); } catch (e) { } j.t = setTimeout(go_, 70); } else go_();
  }
  function fallback(j) { hushed(j); if (!next(j)) end(j, 'text'); }
  /* the files of a voice for a text: one of its own, or every sentence of it. All or nothing: half a text would mislead */
  function recorded(v, o, lang) {
    var f = o.id && (v.files[o.id] || v.set && v.set[o.id] && v.dir + o.id + '.mp3'); if (f) return [{ t: plain(o.text), f: f, gap: 0 }]; if (!v.set) return null;
    var l = parts(o.text, lang).map(function (x) { var h = key(x.t); return v.set[h] && { t: x.t, f: v.dir + h + '.mp3', gap: x.gap }; }); return l.every(Boolean) ? l : null;
  }
  /* the next voice that has this text */
  function next(j) {
    while (j.chain.length) {
      var v = j.chain.shift(), list = null, o = j.o;
      if (v.kind === 'rec') { list = recorded(v, o, j.lang); }
      else if (v.kind === 'studio') { if (navigator.onLine !== false || window.caches) list = group(sentences(spoken(o.text, j.lang), 260), 260); }
      else list = sentences(spoken(o.text, j.lang), 200);
      if (!list || !list.length) continue; var ex = j.role === 'examiner' && P.ex[j.lang], own = ex || P.by[j.lang] || {}, st = o.style || own.style || (j.role === 'examiner' ? 'examiner' : j.role === 'lesson' ? 'teacher' : 'natural');
      j.v = v; j.list = list; j.i = 0; j.at = 0; j.style = v.styles.indexOf(st) >= 0 ? st : v.styles[0] || ''; j.how = v.kind === 'rec' ? 'recording' : v.kind; j.sounded = false; piece(j); return true;
    }
    return false;
  }
  /** o: { text, lang, id, role: 'examiner' | 'lesson' | '', voice (only this one), style, rate, pitch, vol, quiet: no bar }. Stops what is being said.
      Resolves at the end with 'recording', 'studio', 'device', 'text' (no voice: read it), 'off' or 'cut'. */
  function say(o) {
    if (typeof o === 'string') o = { text: o }; stop(); var j = { o: o, lang: o.lang || here(), role: o.role || '', rate: o.rate, pitch: o.pitch, vol: o.vol, i: 0, list: [], chain: [], wait: true }; last = o; ctx(); job = j;
    var p = new Promise(function (y) { j.y = y; }); if (!plain(o.text) || vol(j) === 0) { end(j, 'off'); return p; }
    tell('start'); load().then(function () { if (job !== j) return; j.chain = o.voice ? all(j.lang).filter(function (v) { return v.id === o.voice; }) : order(all(), P, j.lang, j.role); if (!next(j)) end(j, 'text'); }); return p;
  }
  /** 'recording', 'studio', 'device' or 'text': how this language would be read now */
  function has(lang, role) { return load().then(function () { var v = order(all(), P, lang, role).filter(function (x) { return role === 'examiner' || x.kind !== 'rec' || x.set || P.by[lang] && P.by[lang].v === x.id; })[0]; return !v ? 'text' : v.kind === 'rec' ? 'recording' : v.kind; }); }
  function live() { if (job && job.gain) job.gain.gain.value = vol(job); }

  window.Voice = {
    core: CORE, prefs: function () { return P; }, say: say, stop: stop, pause: pause, resume: resume, repeat: repeat, has: has, load: load, server: server, list: all,
    chosen: function (lang, role) { return order(all(), P, lang, role)[0] || null; },
    now: function () { return job && { text: job.list[job.i] && job.list[job.i].t || '', i: job.i, n: job.list.length, paused: !!job.paused, wait: !!job.wait, lost: !!job.lost, voice: job.v, lang: job.lang, o: job.o, role: job.role }; },
    set: function (k, v) { if (k === 'rate') P.rate = clamp(v, RATE[0], RATE[1]); else if (k === 'pitch') P.pitch = clamp(v, PITCH[0], PITCH[1]); else if (k === 'vol') { P.vol = Math.min(1, Math.max(0, +v || 0)); live(); } else if (k === 'play') P.play = !!v; keep(); tell('set'); },
    /** role 'examiner' or ''; an empty id goes back to the automatic choice */
    choose: function (lang, id, style, role) { var m = role === 'examiner' ? P.ex : P.by; if (id) m[lang] = { v: id, style: style || '' }; else delete m[lang]; keep(); tell('set'); },
    reset: function () { stop(); P = blank(); keep(); tell('set'); },
    on: function (f) { subs.push(f); }, wake: ctx,
    /* the same choices on the learner's other devices (cloud.js) */
    doc: function () { return P.u ? JSON.parse(JSON.stringify(P)) : null; }, take: function (d) { P = clean(d); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } tell('set'); }
  };
  window.addEventListener('pagehide', stop); document.addEventListener('visibilitychange', function () { if (document.hidden) { if (job && job.role === 'examiner') stop(); else pause(); } });
  if (window.speechSynthesis) try { speechSynthesis.addEventListener('voiceschanged', function () { tell('voices'); }); } catch (e) { }
})();
