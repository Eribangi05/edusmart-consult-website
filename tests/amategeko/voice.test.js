/* The part of the voice that needs no browser: words, sentences, the choice of a voice, speed without a change of pitch. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../../amategeko'), V = require(A + '/voice.js'), W = JSON.parse(fs.readFileSync(A + '/data/voice-words.json', 'utf8')); V.words(W);
const dev = (name, lang, o = {}) => ({ name, lang, voiceURI: name, localService: true, ...o });
const none = { by: {}, ex: {} };

test('every pronunciation rule is a working pattern', () => { for (const k of ['all', 'rw', 'en', 'fr']) for (const [p, r] of W[k]) { new RegExp(p, 'g'); assert.equal(typeof r, 'string'); } });

test('units, signs and symbols are spoken as words, and nothing else changes', () => {
  assert.equal(V.spoken('Umuvuduko ntarengwa ni 50 km/h.', 'rw'), 'Umuvuduko ntarengwa ni kilometero mirongo itanu ku isaha.');
  assert.equal(V.spoken('mu ntera ya 200 m, cyangwa 75 cm', 'rw'), 'mu ntera ya metero magana abiri, cyangwa santimetero 75');
  assert.equal(V.spoken('Drive at 20km/h or less, 1 m away.', 'en'), 'Drive at 20 kilometres per hour or less, 1 metre away.');
  assert.equal(V.spoken('Keep 11 m and 2.1 m.', 'en'), 'Keep 11 metres and 2.1 metres.');
  assert.equal(V.spoken('À 30 km/h, gardez 2 m (Art. 66).', 'fr'), 'À 30 kilomètres à l’heure, gardez 2 mètres (article 66).');
  assert.equal(V.spoken('✅ <b>Yes</b> &amp; no → <i>stop</i> 🔊', 'en'), 'Yes & no stop');
  assert.equal(V.spoken('Icyapa B.6', 'rw'), 'Icyapa B 6');
  assert.equal(V.spoken('Iteka n° 85/01 ryo mu 2002', 'rw'), 'Iteka nimero 85/01 ryo mu 2002');
  const plain = 'Hagarara ku buhaname, umare amasegonda arenga atatu.'; assert.equal(V.spoken(plain, 'rw'), plain);
});

test('sentences: pauses, numbered steps, long passages, nothing lost', () => {
  const s = V.sentences('1. Hagarara. 2. Reba impande zose! Hanyuma ugende.'); assert.deepEqual(s.map((x) => x.t), ['1. Hagarara.', '2. Reba impande zose!', 'Hanyuma ugende.']); assert.ok(s[0].gap > 0); assert.equal(s[2].gap, 0);
  assert.deepEqual(V.sentences('Keep 2.50 m. Go.').map((x) => x.t), ['Keep 2.50 m.', 'Go.']);
  const two = V.sentences('A.\n\nSecond paragraph.'); assert.ok(two[0].gap >= 500);
  const long = 'word, '.repeat(200).trim(), cut = V.sentences(long, 200); assert.ok(cut.every((x) => x.t.length <= 200)); assert.equal(cut.map((x) => x.t).join(' '), long);
  assert.deepEqual(V.sentences('   '), []);
  const g = V.group(V.sentences('One. Two. Three.'), 240); assert.equal(g.length, 1); assert.equal(g[0].t, 'One. Two. Three.');
});

test('all lines of the examiner and all lessons can be cut and spoken in three languages', () => {
  const T = JSON.parse(fs.readFileSync(A + '/data/academy.json', 'utf8')).voice;
  for (const v of Object.values(T)) ['rw', 'en', 'fr'].forEach((l, i) => { const x = V.spoken(v.t[i], l); assert.ok(x); assert.ok(!/[<>{}→✓]|undefined/.test(x)); assert.ok(V.sentences(x).length); });
});

test('Kinyarwanda is never given to another language, nor to a voice nobody checked', () => {
  const list = V.fromDevice([dev('Samantha', 'en-US'), dev('Google français', 'fr-FR'), dev('Google Swahili', 'sw-KE'), dev('eSpeak Kinyarwanda', 'rw')]);
  assert.deepEqual(V.auto(list, 'rw'), []); assert.deepEqual(V.order(list, none, 'rw'), []); assert.equal(list.length, 2);
  const rw = V.fromDevice([dev('Some voice', 'rw-RW')]); assert.equal(rw.length, 1); assert.deepEqual(V.auto(rw, 'rw'), [], 'offered, not chosen'); assert.equal(V.order(rw, { by: { rw: { v: rw[0].id } }, ex: {} }, 'rw')[0].id, rw[0].id, 'the learner may choose it');
  assert.deepEqual(V.order(rw, { by: { en: { v: rw[0].id } }, ex: {} }, 'en'), [], 'a Kinyarwanda voice does not read English either');
});

test('the best voice of the device comes first, joke voices never', () => {
  const l = V.fromDevice([dev('Zarvox', 'en-US'), dev('eSpeak English', 'en'), dev('Daniel', 'en-GB'), dev('Ava (Premium)', 'en-US'), dev('Microsoft Denise Online (Natural)', 'fr-FR', { localService: false })]);
  assert.ok(!l.some((v) => v.name === 'Zarvox')); assert.equal(V.auto(l, 'en')[0].name, 'Ava'); assert.equal(V.auto(l, 'en').at(-1).name, 'eSpeak English');
  assert.equal(l.find((v) => v.name === 'Daniel').gender, 'm'); assert.equal(V.auto(l, 'fr')[0].gender, 'f'); assert.equal(V.fromDevice([dev('Voice 7', 'en-US')])[0].gender, '', 'an unknown gender stays unknown');
});

test('a checked recording comes before a computer voice; each language and the examiner keep their own choice', () => {
  const v = (id, kind, lang, checked) => ({ id, kind, lang, checked, good: 1 }), list = [v('d', 'device', 'en'), v('s', 'studio', 'rw', true), v('r', 'rec', 'rw', true), v('u', 'studio', 'rw', false), v('e', 'device', 'en')];
  assert.deepEqual(V.auto(list, 'rw').map((x) => x.id), ['r', 's']);
  const p = { by: { rw: { v: 's' }, en: { v: 'e' } }, ex: { en: { v: 'd' } } }; assert.equal(V.order(list, p, 'rw')[0].id, 's'); assert.equal(V.order(list, p, 'en')[0].id, 'e'); assert.equal(V.order(list, p, 'en', 'examiner')[0].id, 'd'); assert.equal(V.order(list, p, 'rw', 'examiner')[0].id, 's');
  assert.equal(V.order(list, { by: { en: { v: 'gone' } }, ex: {} }, 'en')[0].id, 'd', 'a voice of another phone falls back to the automatic one');
});

test('speed changes the length and not the pitch', () => {
  const sr = 24000, x = new Float32Array(sr * 2); for (let i = 0; i < x.length; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * 220 * i / sr);
  const pitch = (a) => { let n = 0; const from = Math.floor(a.length * 0.1), to = Math.floor(a.length * 0.9); for (let i = from; i < to; i++) if (a[i - 1] < 0 && a[i] >= 0) n++; return n * sr / (to - from); };
  for (const r of [0.75, 1.2, 1.35]) { const y = V.stretch(x, sr, r); assert.ok(Math.abs(y.length - x.length / r) < 5, 'length ' + r); assert.ok(Math.abs(pitch(y) - 220) < 6, r + ': ' + pitch(y)); const e = Math.sqrt(y.slice(sr * 0.2, sr).reduce((s, v) => s + v * v, 0) / (sr * 0.8)); assert.ok(Math.abs(e - 0.3536) < 0.04, 'loudness ' + e); assert.ok(y.every(Number.isFinite)); }
  assert.equal(V.stretch(x, sr, 1), x);
});

test('recorded voices listed in voice.json have their files, a language and an honest label', () => {
  const R = JSON.parse(fs.readFileSync(A + '/data/voice.json', 'utf8')), credit = fs.readFileSync(A + '/assets/voice/LICENSE', 'utf8');
  for (const v of R.voices || []) {
    assert.ok(v.id && V.LANGS.includes(v.lang)); assert.ok(['person', 'computer'].includes(v.made)); assert.equal(typeof v.checked, 'boolean');
    for (const f of Object.values(v.files || {})) assert.ok(fs.existsSync(A + '/assets/voice/' + f), f);
    if (v.set) { const have = new Set(fs.readdirSync(A + '/assets/voice/' + v.id)); for (const k of R.sets[v.set].split(' ')) assert.ok(have.has(k + '.mp3'), v.id + ' ' + k); assert.ok(credit.includes(v.id)); }
  }
});

test('the sound files made beforehand cover the examiner, the lessons, the signs and the public questions', () => {
  const R = JSON.parse(fs.readFileSync(A + '/data/voice.json', 'utf8')), set = new Set(R.sets.c4ir.split(' ')), read = (f) => JSON.parse(fs.readFileSync(A + '/data/' + f + '.json', 'utf8')), miss = [];
  const need = (t) => V.parts(t, 'rw').forEach((x) => { if (!set.has(V.key(x.t))) miss.push(x.t); });
  read('lessons').forEach((l) => need([l.titleRw, l.introRw, ...l.pointsRw].join('\n'))); read('signs').forEach((s) => need(s.meaning.rw)); read('glossary').forEach((g) => need(g.term.rw + '. ' + g.definition.rw));
  read('questions').forEach((q) => { need(q.stem.rw + '\n' + q.options.map((o, i) => o.rw && 'ABCDEF'[i] + ', ' + o.rw).filter(Boolean).join('\n')); need((q.explanation || {}).rw || ''); q.options.forEach((o) => need('Igisubizo: ' + o.rw)); });
  assert.deepEqual(miss, [], 'run voice-texts.js and voice-make.py: see docs/amategeko-voice.md'); assert.ok(Object.keys(read('academy').voice).filter((k) => set.has(k)).length >= 42);
});

test('a text is cut into the sentences the files are named after; the letter of an answer stands alone', () => {
  assert.deepEqual(V.parts('Hagarara. Reba!\nA, Amatara ndanga', 'rw').map((x) => x.t), ['Hagarara.', 'Reba!', 'A', 'Amatara ndanga']);
});
