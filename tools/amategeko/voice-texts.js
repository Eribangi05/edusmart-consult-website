/* The Kinyarwanda sentences the app can read aloud, for making sound files beforehand (tools/amategeko/voices.py make).
     node tools/amategeko/voice-texts.js > texts.json        [{ id, k: name of the file, t: what is said }]
   Only from files that are public anyway. The full question bank is private and is never written here. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const W = path.join(__dirname, '../../amategeko'), core = require(path.join(W, 'voice.js')), read = (f) => fs.readFileSync(path.join(W, f), 'utf8'), json = (f) => JSON.parse(read('data/' + f + '.json'));
core.words(json('voice-words'));
const all = new Set(), add = (t) => { if (t && t !== 'rw' && /[a-z]{2}|^\d+$/i.test(t) && !/\d[a-z]-?\d|<|=/i.test(t)) all.add(t); };
/* every text with { rw, en, fr } and every quoted article of the law */
(function walk(x) { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return; if (typeof x.rw === 'string' && typeof x.en === 'string') add(x.rw); if (typeof x.quote === 'string') add(x.quote); Object.values(x).forEach(walk); })([json('questions'), json('signs'), json('glossary'), json('sims')]);
json('glossary').forEach((g) => add(g.term.rw + '.'));
json('lessons').forEach((l) => { [l.titleRw, l.introRw, ...(l.pointsRw || [])].forEach(add); (l.law || []).forEach((r) => add(r.quote)); });
/* texts written in the code: [Kinyarwanda, English, French] and { rw: ... } */
const S = "(?:'(?:[^'\\\\\\n]|\\\\.)*'|\"(?:[^\"\\\\\\n]|\\\\.)*\")", str = (q) => vm.runInNewContext(q), three = new RegExp('[\\[(]\\s*(' + S + ')\\s*,\\s*' + S + '\\s*,\\s*' + S + '\\s*[\\])]', 'g'), one = new RegExp('\\brw:\\s*(' + S + ')', 'g');
['plays.js', 'plays2.js', 'plays3d.js'].forEach((f) => { for (const m of read(f).matchAll(three)) add(str(m[1])); });
for (const m of read('diagrams.js').matchAll(three)) add(str(m[1])); for (const m of read('diagrams.js').matchAll(one)) add(str(m[1]));
const app = read('app.js'), at = app.indexOf('const MARKINGS = [') + 17, marks = vm.runInNewContext(app.slice(at, app.indexOf('\n]', at) + 2));
marks.forEach((m) => (Array.isArray(m) ? [m[3] + '.', m[5]] : []).forEach(add));
['Igisubizo:', 'Hasigaye iminota itanu.'].forEach(add);
/* what the activities put together from pieces */
[...json('signs').map((s) => s.code), ...['plays.js', 'plays2.js', 'plays3d.js'].flatMap((f) => [...read(f).matchAll(/['"]([A-D][.,]? ?\d{1,2} ?[a-z]?)['"]/g)].map((m) => m[1]))].forEach((c) => all.add(core.spoken(c.replace(/^([A-D])[.,]? ?(\d+) ?/, '$1.$2'), 'rw')));
json('signs').forEach((s) => { const x = s.meaning.rw, cut = x.split(/[;:.(]/)[0].trim(); add(cut); if (x.length > 90) add(x.slice(0, 86).replace(/\s\S*$/, '') + '…'); });      // brief() in plays.js
['Imodoka', 'Bisi', 'Moto', 'Ikamyo'].forEach((w) => 'ABCD'.split('').forEach((l) => all.add(w + ' ' + l))); 'ABCDEF'.split('').forEach((l) => all.add('Igisubizo cy’ukuri cyari mu gisate ' + l)); ['Ni byo.', 'Si byo.', 'Igikwiye:', 'metero 2,5', 'metero 1,5', 'metero 0,5'].forEach(add);
for (let n = 0; n <= 12; n++) ['Hari amakosa ', 'Wakanze '].forEach((w) => all.add(w + n));
for (let n = 5; n <= 300; n += 5) all.add(core.spoken('santimetero ' + n, 'rw'));
for (let n = 0; n <= 500; n++) { if (n <= 60 || n % (n > 200 ? 50 : 5) === 0) ['metero ', 'nimero '].forEach((w) => all.add(core.spoken(w + n, 'rw'))); if (n <= 120 && n % 5 === 0) { all.add(core.spoken(n + ' km/h', 'rw')); all.add(core.spoken('ibirometero ' + n, 'rw')); } }
const out = new Map('ABCDEF'.split('').map((l) => [core.key(l), l])); for (const t of all) core.parts(t, 'rw').forEach((x) => { const k = core.key(x.t); if (!out.has(k)) out.set(k, x.t.replace(/[\s;:,]+$/, '')); });
/* the instructions of the examiner keep their own names */
for (const [k, v] of Object.entries(json('academy').voice)) out.set(k, core.spoken(v.t[0], 'rw'));
process.stdout.write(JSON.stringify([...out].map(([k, t]) => ({ k, t }))));
