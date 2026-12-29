const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const E = require('../../amategeko/engine.js');
const DATA = path.join(__dirname, '../../amategeko/data');
const Q = JSON.parse(fs.readFileSync(path.join(DATA, 'questions.json'), 'utf8'));
const opt = (id, rw, correct) => ({ id, rw, en: rw, fr: rw, correct: !!correct });
const make = (n) => Array.from({ length: n }, (_, i) => ({ id: 'q' + i, category: i % 2 ? 'x' : 'y', stem: { rw: 'Ikibazo ' + i }, options: [opt('a', 'one', true), opt('b', 'two'), opt('c', 'three'), opt('d', 'four')] }));

test('options that name letters keep their order; "none of these" stays last', () => {
  const letters = { options: [opt('a', 'x', true), opt('b', 'y'), opt('c', 'A na B ni ibisubizo by’ukuri'), opt('d', 'Nta gisubizo cy’ukuri kirimo')] };
  for (let i = 0; i < 40; i++) assert.equal(E.orderOptions(letters).map((o) => o.id).join(''), 'abcd');
  const none = { options: [opt('a', 'x', true), opt('b', 'y'), opt('c', 'z'), opt('d', 'Nta gisubizo cy’ukuri kirimo')] }; const seen = new Set();
  for (let i = 0; i < 80; i++) { const o = E.orderOptions(none).map((x) => x.id).join(''); assert.equal(o[3], 'd'); seen.add(o); }
  assert.ok(seen.size > 3);
});
test('an exam has 20 different questions, skips held ones, and survives a reload', () => {
  const qs = make(30); qs[0].review = { status: 'hold' };
  const saved = JSON.parse(JSON.stringify(E.newExam(qs, 1000)));
  assert.equal(new Set(saved.items.map((x) => x.id)).size, 20); assert.ok(!saved.items.some((x) => x.id === 'q0'));
  saved.items[3].pick = 'b'; saved.i = 3;
  const ex = E.reviveExam(saved, qs); assert.equal(ex.qs[3].pick, 'b'); assert.equal(ex.i, 3); assert.equal(ex.endAt, 1000 + E.EXAM_MS);
  assert.deepEqual(ex.qs[0].opts.map((o) => o.id), saved.items[0].order);
  assert.equal(E.reviveExam({ ...saved, done: true }, qs), null); assert.equal(E.reviveExam(saved, qs.slice(0, 5)), null);
});
test('12 of 20 passes, 11 fails, blanks are counted', () => {
  const qs = make(20), run = (n) => { const ex = E.reviveExam(E.newExam(qs, 0), qs); ex.qs.forEach((it, i) => { it.pick = i < n ? 'a' : null; }); return E.scoreExam(ex); };
  assert.equal(run(12).passed, true); assert.equal(run(11).passed, false); assert.equal(run(11).blank, 9);
});
test('a wrong answer returns to the start and leaves the mistakes list after two right answers', () => {
  let s = E.record(null, true, 'd1', 1); s = E.record(s, true, 'd1', 2); s = E.record(s, false, 'd1', 3);
  assert.equal(s.box, 0); assert.ok(E.isMistake(s)); s = E.record(s, true, 'd1', 4); assert.ok(E.isMistake(s)); s = E.record(s, true, 'd1', 5); assert.ok(!E.isMistake(s));
  assert.deepEqual([s.seen, s.correct, s.wrong], [5, 4, 1]);
});
test('two devices add up, and merging again changes nothing', () => {
  const base = { qstats: { q1: { box: 2, seen: 3, correct: 2, wrong: 1 } }, history: [{ date: 1, score: 10, total: 20 }] };
  const a = { ...base, qstats: { q1: E.record(base.qstats.q1, true, 'A', 10) } }, b = { ...base, qstats: { q1: E.record(base.qstats.q1, false, 'B', 20) }, history: [{ date: 2, score: 15, total: 20 }, ...base.history] };
  const m = E.mergeProgress(a, b, true); assert.equal(m.qstats.q1.seen, 5); assert.equal(m.qstats.q1.box, 0); assert.equal(m.history.length, 2);
  assert.deepEqual(E.mergeProgress(m, a, false), m); assert.deepEqual(E.mergeProgress(b, m, true), m);
});
test('a reset on one device is not undone by the other', () => {
  const old = { qstats: { q1: { box: 2, seen: 2, correct: 2, wrong: 0, t: 50 } }, history: [{ date: 50, score: 1, total: 20 }], marks: { q1: 50, q2: 150 }, cards: { 'A.1a': [2, 50], 'A.2': [1, 150] } };
  const m = E.mergeProgress(old, { qstats: {}, history: [], resetAt: 100 }, true);
  assert.deepEqual(m.qstats, {}); assert.equal(m.history.length, 0); assert.deepEqual(m.marks, { q2: 150 }); assert.deepEqual(m.cards, { 'A.2': [1, 150] });
});
test('readiness: one right answer is not 50%', () => {
  const qs = make(40); assert.equal(E.readiness(qs, { q0: E.record(null, true, 'd', 1) }, []).pct, 1);
  const all = {}; qs.forEach((q) => { all[q.id] = { box: 2, seen: 2, correct: 2, wrong: 0 }; });
  assert.equal(E.readiness(qs, all, []).pct, 60); assert.equal(E.readiness(qs, all, [{ pct: 100 }, { pct: 100 }, { pct: 100 }]).pct, 100);
});
test('backups: bad files are refused and unknown fields dropped', () => {
  const good = { format: 'amategeko-backup-v2', date: 5, counts: { accounts: 1 }, school: { name: 'S', logo: 'javascript:alert(1)' }, accounts: [{ phone: '0788000001', name: 'A', pinHash: 'x' }], progress: { '0788000001': { qstats: { q1: { seen: 1, correct: 1 } }, history: [] }, evil: {} }, reports: [] };
  const r = E.checkBackup(JSON.stringify(good)); assert.ok(r.ok); assert.equal(r.data.accounts[0].pinHash, undefined); assert.equal(r.data.school.logo, null); assert.deepEqual(Object.keys(r.data.progress), ['0788000001']);
  for (const bad of ['{', '{}', JSON.stringify({ ...good, accounts: undefined }), JSON.stringify({ ...good, counts: { accounts: 2 } }), JSON.stringify({ ...good, accounts: [{ phone: 'x' }] })]) assert.equal(E.checkBackup(bad).ok, false);
});
test('content: every question has one right answer, no text of another question, and references that exist', () => {
  const lib = JSON.parse(fs.readFileSync(path.join(DATA, 'gazette.json'), 'utf8'));
  for (const q of Q) {
    assert.equal(q.options.filter((o) => o.correct).length, 1, q.id);
    for (const o of q.options) assert.ok(!/\s\d{1,3}\.\s+\S+.*[:?]\s*$/.test(o.rw || ''), q.id + ' option ' + o.id);
    if (q.ref) { const d = lib.find((g) => g.file === q.ref.doc); assert.ok(d && q.ref.page <= d.pages && q.ref.quote.length > 20, q.id); }
  }
  for (const g of lib) {
    assert.ok(fs.existsSync(path.join(DATA, '../assets/gazette', g.file + '.pdf')), g.file);
    assert.ok(['law', 'signs', 'licence', 'other'].includes(g.section) && g.titleRw && g.ref && g.issuer.rw && g.status && g.checked, g.id);
  }
});
test('the document register matches the PDFs in the app', () => {
  const crypto = require('node:crypto'), dir = path.join(__dirname, '../../amategeko/'), reg = JSON.parse(fs.readFileSync(dir + 'data/register.json')).documents;
  const lib = JSON.parse(fs.readFileSync(dir + 'data/gazette.json'));
  assert.deepEqual([...new Set(lib.map((g) => g.file))].sort(), Object.keys(reg).sort());
  for (const [f, r] of Object.entries(reg)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(dir + 'assets/gazette/' + f + '.pdf')).digest('hex'), r.sha256, f);
    for (const x of r.relations) assert.ok(x.ref || reg[x.file], f);
  }
});
test('every diagram quotes words that are really on the page it names, and says it is not reviewed', () => {
  const dir = path.join(__dirname, '../../amategeko/'), window = {}; new Function('window', fs.readFileSync(dir + 'diagrams.js', 'utf8'))(window);
  const plain = (x) => x.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9.']+/g, ' ').trim();
  for (const s of window.Diagrams.list) {
    const pages = JSON.parse(fs.readFileSync(dir + 'assets/gazette/' + s.doc + '.idx.json')), text = plain(pages.slice(s.page - 1, s.page + 1).join(' '));
    assert.ok(plain(pages.join(' ')).includes('ingingo ' + s.art), s.id);
    for (const part of s.quote.split('…')) { const q = plain(part).replace(/\.$/, ''); if (q) assert.ok(text.includes(q), s.id + ': ' + q); }
    assert.equal(s.review, 'pending'); assert.ok(s.steps.every((x) => x.rw && x.en && x.fr)); assert.ok(s.actors.every((a) => a.p.length === s.steps.length + 1), s.id);
  }
});

/* ---------- the road safety simulator ---------- */
const SIM_DIR = path.join(__dirname, '../../amategeko/');
const sims = () => JSON.parse(fs.readFileSync(SIM_DIR + 'data/sims.json', 'utf8')).sims;
const simEngine = () => { const window = {}; new Function('window', 'document', fs.readFileSync(SIM_DIR + 'sim.js', 'utf8'))(window, {}); return window.Sim; };
test('simulator: ten scenarios, complete in three languages, each decision with a hint, reasons and one right answer', () => {
  const list = sims(), full = (x, where) => { for (const l of ['rw', 'en', 'fr']) assert.ok(x && x[l] && x[l].trim(), where + ' ' + l); };
  assert.equal(list.length, 10); assert.equal(new Set(list.map((s) => s.id)).size, 10);
  for (const s of list) {
    full(s.title, s.id); full(s.goal, s.id); assert.ok([1, 2, 3].includes(s.lvl)); assert.ok(s.rounds.length >= 3, s.id);
    s.rounds.forEach((r, i) => {
      const w = s.id + ' ' + i; full(r.see, w); assert.ok(['legal', 'best', 'model'].includes(r.status), w); assert.equal(!!r.ref, r.status === 'legal', w + ': a legal rule names its article, advice does not');
      if (r.hazards) { assert.ok(r.hazards.length >= 3); for (const h of r.hazards) { full(h.x, w); full(h.y, w); assert.ok(h.from < h.to && h.to <= r.T, w); assert.ok(r.drive.objects.some((o) => o.id === h.id), w); } return; }
      full(r.ask.q, w); full(r.ask.hint, w); r.say.forEach((x) => full(x[1], w)); if (r.bad) full(r.bad.say, w);
      if (r.ask.type === 'order') full(r.ask.why, w); else { assert.equal(r.ask.o.filter((o) => o.ok).length, 1, w); r.ask.o.forEach((o) => full(o.y, w)); } r.ask.o.forEach((o) => full(o.x, w));
    });
  }
});
test('simulator: every article is quoted from the page it names, and every sign picture exists', () => {
  const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const s of sims()) for (const r of s.rounds) {
    for (const k of ['ref', 'ref2']) if (r[k]) {
      const pages = JSON.parse(fs.readFileSync(SIM_DIR + 'assets/gazette/' + r[k].doc + '.idx.json')), text = plain(pages[r[k].page - 1]), q = r[k].quote;
      if (r[k].doc === 'law_014_2026') { assert.ok(text.includes(plain('Uruhande rugenderwamo n’ikinyabiziga mu')) && text.includes(plain('muhanda ni urw’iburyo'))); continue; }        // three columns: a sentence is cut at the end of each line
      assert.ok(text.includes(plain(q)), s.id + ': ' + q);
    }
    const signs = (r.signs || []).map((x) => x[2]).concat(((r.drive || {}).objects || []).filter((o) => o.code).map((o) => o.code));
    for (const c of signs) assert.ok(fs.existsSync(SIM_DIR + 'assets/signs/images/' + c + '.png'), c);
  }
});
test('simulator: from the driver\'s seat nobody is ever hit, and traffic keeps to the right', () => {
  const { curve } = simEngine(), wide = { car: 1.75, bus: 2.4, truck: 2.4, moto: .8, bike: .6, ped: .5, child: .4, cow: 1.6, carside: 4, motoside: 2, cones: 2.2 };
  for (const s of sims()) s.rounds.forEach((r, i) => {
    if (!r.drive) return;
    for (const v of [null, r.bad]) {
      if (v === undefined) continue; const cam = curve((v && v.cam) || r.drive.cam), T = (v && v.T) || r.T;
      for (const o of r.drive.objects) {
        if (!wide[o.k]) continue; const m = (v && v.move && v.move[o.id]) || o.m, x = m ? curve(m.map((q) => [q[0], q[1]])) : () => o.x, z = m ? curve(m.map((q) => [q[0], q[2]])) : () => o.z;
        for (let t = 0; t <= T; t += .05) { const d = z(t) - cam(t); assert.ok(!(Math.abs(x(t) - 1.75) < .9 + wide[o.k] / 2 && d < 1.2 && d > -4), `${s.id} ${i} ${o.id} at ${t.toFixed(1)} s`); }
        if (o.front && !(r.hazards || []).some((h) => h.id === o.id) && s.id !== 'signs') assert.ok(x(0) < 0, 'oncoming traffic on the left of the driver: ' + s.id);
      }
    }
  });
});
test('simulator: stopping distances follow the published formula and match the answers', () => {
  const { stopping } = simEngine(), m = (...a) => Math.round(stopping(...a).total);
  assert.deepEqual([30, 40, 50, 60].map((k) => m(k, 1.5, 'wet', 0)), [21, 31, 44, 58]); assert.equal(m(40, 1.5, 'dry', 0), 28); assert.equal(m(80, 1.5, 'dry', 0), 79);
  assert.ok(Math.abs(stopping(80, 1, 'dry', 0).braking / stopping(40, 1, 'dry', 0).braking - 4) < 1e-9); assert.ok(m(50, 1.5, 'dry', -6) > m(50, 1.5, 'dry', 0) && m(50, 1.5, 'dry', 6) < m(50, 1.5, 'dry', 0));
});
