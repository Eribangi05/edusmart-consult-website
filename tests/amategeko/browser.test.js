/* Opens the real app in Chromium. Needs Playwright (npm i playwright). Uses the free sample content; the cloud server is not contacted. */
const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', webmanifest: 'application/manifest+json', svg: 'image/svg+xml' };
const CLOUD = 'https://smart-school-cloud-sync-y8bj.onrender.com/**';
let srv, U, browser, online = true;
test.before(async () => {
  srv = http.createServer((q, r) => {
    if (!online) return q.socket.destroy();
    let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(b); });
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); U = `http://127.0.0.1:${srv.address().port}/amategeko/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
});
test.after(async () => { await browser.close(); srv.closeAllConnections(); srv.close(); });

async function open(o = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', hasTouch: true, ...o });
  await c.route(CLOUD, (r) => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.problems = [];
  p.on('pageerror', (e) => p.problems.push(String(e))); p.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) p.problems.push(m.text()); });
  await p.goto(U); await p.waitForFunction(() => typeof S !== 'undefined' && document.getElementById('gate'));
  return { c, p };
}
async function signedUp(o = {}, name = 'Test') {
  const x = await open(o);
  await x.p.evaluate(async (n) => { S.onboarded = true; S.lang = 'en'; await accRegister('0788000001', n, '1234'); S.currentPhone = '0788000001'; await persist(); enterApp(); }, name);
  return x;
}
const go = (p, k) => p.evaluate((x) => go(x), k);
const fits = (p) => p.evaluate(() => { const v = document.getElementById('view'); return v.scrollWidth <= v.clientWidth + 1; });

test('every screen opens in three languages on a phone, with no error and no sideways scrolling', async () => {
  const { c, p } = await signedUp();
  for (const lang of ['rw', 'en', 'fr']) {
    await p.evaluate((l) => { S.lang = l; buildNav(); }, lang);
    for (const k of await p.evaluate(() => Object.keys(VIEWS).filter((x) => x !== 'dashboard'))) {
      await go(p, k); assert.ok((await p.innerText('#view')).trim().length > 10, lang + ' ' + k); assert.ok(await fits(p), 'too wide: ' + lang + ' ' + k);
      assert.ok(!/undefined|\[object|NaN/.test(await p.innerText('#view')), 'stray text: ' + lang + ' ' + k);
    }
  }
  // Phones differ in their letters: the same screens must also fit when every letter takes more room.
  await p.addStyleTag({ content: 'body, button, input, select { letter-spacing: .08em !important }' });
  for (const lang of ['rw', 'en', 'fr']) {
    await p.evaluate((l) => { S.lang = l; buildNav(); }, lang);
    for (const k of await p.evaluate(() => Object.keys(VIEWS).filter((x) => x !== 'dashboard'))) { await go(p, k); assert.ok(await fits(p), 'too wide with wide letters: ' + lang + ' ' + k); }
  }
  assert.deepEqual(p.problems, []); await c.close();
});
test('exam: answers survive a reload, blank answers are pointed out, and it is marked once', async () => {
  const { c, p } = await signedUp();
  await go(p, 'exam'); await p.click('#exStart'); await p.click('#exOpts .opt >> nth=1'); await p.click('#exNext'); await p.click('#exOpts .opt >> nth=0');
  const before = await p.evaluate(() => EX.qs.map((x) => [x.q.id, x.pick, x.opts.map((o) => o.id).join('')]));
  await p.reload(); await p.waitForSelector('#exOpts');
  assert.deepEqual(await p.evaluate(() => EX.qs.map((x) => [x.q.id, x.pick, x.opts.map((o) => o.id).join('')])), before); assert.equal(await p.evaluate(() => EX.i), 1);
  await p.evaluate(() => { EX.i = 19; renderExam(); }); await p.click('#exSubmit'); assert.match(await p.innerText('#askBox'), /18/);
  await p.evaluate(() => { closeAsk(true); submitExam(); submitExam(); }); await p.waitForSelector('.result-hero');
  assert.equal(await p.evaluate(() => S.history.length), 1); assert.equal(await p.evaluate(() => Object.values(S.qstats).reduce((a, x) => a + x.seen, 0)), 20);
  assert.deepEqual(p.problems, []); await c.close();
});
test('practice: article shown, saved questions, mistakes list, summary; going back keeps the answer', async () => {
  const { c, p } = await signedUp();
  await go(p, 'practice'); await p.selectOption('#prLen', '10');
  await p.evaluate(() => { PR.queue = [DB.questions.find((q) => q.ref), ...DB.questions.filter((q) => !q.ref && Engine.usable(q)).slice(0, 2)]; renderPractice(); });
  await p.click('#prMark'); await p.click('#prOpts .opt[data-correct=false]');
  assert.match(await p.innerText('.law-ref'), /Article \d+/); await p.click('#prNext'); await p.click('#prPrev');
  assert.equal(await p.locator('#prOpts .wrong').count(), 1); await p.click('#prOpts .opt >> nth=0', { force: true }); assert.equal(await p.evaluate(() => S.qstats[PR.queue[0].id].seen), 1);
  await p.click('#prNext'); for (let i = 0; i < 2; i++) { await p.click('#prOpts .opt[data-correct=true]'); await p.click('#prNext'); }
  assert.match(await p.innerText('#prSummary'), /2 \/ 3/);
  for (const m of ['mistakes', 'marks']) { await p.click(`#prModes [data-args*=${m}]`); assert.equal(await p.evaluate(() => PR.queue.length), 1, m); }
  assert.deepEqual(p.problems, []); await c.close();
});
test('library: four sections with the facts of each document; the reader draws pages, searches and jumps', async () => {
  const { c, p } = await signedUp();
  await go(p, 'legal'); assert.equal(await p.locator('h2.section-title').count(), 4); assert.equal(await p.locator('.lib-doc').count(), 8);
  assert.match(await p.innerText('#view'), /014\/2026/);
  await p.evaluate(() => openGazette(1)); await p.waitForSelector('#rdPage canvas'); assert.equal(await p.innerText('#rdN'), '147');
  await p.fill('#legSearch', 'umuvuduko ntarengwa'); await p.waitForSelector('.rd-hit'); await p.click('.rd-hit >> nth=2');
  await p.waitForFunction(() => +document.getElementById('rdPage').dataset.page > 1 && +document.getElementById('rdPage').dataset.page === LEG.page);
  const n = await p.evaluate(() => { document.getElementById('rdNext').click(); document.getElementById('rdNext').click(); return LEG.page; }); await p.waitForFunction((x) => LEG.page === x + 2, n);
  assert.ok(await p.evaluate(() => { const v = document.querySelector('#rdPage canvas'), d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; let k = 0; for (let i = 0; i < d.length; i += 400) if (d[i] < 120) k++; return k > 20; }), 'the page is not blank');
  assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await c.close();
});
test('names and notes are shown as text, never run', async () => {
  const bad = '<img src=x onerror="window.__hit=1"><script>window.__hit=1</script>\'"`';
  const { c, p } = await signedUp({}, bad);
  await p.evaluate((b) => { S.reports = [{ qid: 'q', stem: b, reason: b, note: b, by: b, date: 1 }]; S.school = { name: b, location: b, contact: b }; S.owner = { name: b }; S.progress['0788000001'].assignment = { cats: ['rusange'], note: b }; updateCandidateChip(); }, bad);
  for (const k of ['home', 'cert', 'settings', 'history', 'revision']) await go(p, k);
  await p.evaluate(() => { S.role = 'owner'; go('dashboard'); candidateDetail('0788000001'); printHtml(classReport()); }); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.__hit), undefined); assert.equal(await p.locator('#view script, #view img[src=x]').count(), 0); assert.deepEqual(p.problems, []); await c.close();
});
test('a full storage is reported', async () => {
  const { c, p } = await signedUp();
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; return persist(); });
  assert.ok(await p.isVisible('#storeWarn')); await c.close();
});
test('backup without PINs, a damaged file changes nothing, restore can be undone', async () => {
  const { c, p } = await signedUp();
  const r = await p.evaluate(async () => {
    S.role = 'owner'; let file = ''; api.saveText = async (o) => { file = o.content; return { ok: true }; }; api.openText = async () => ({ ok: true, content: file }); window.confirmAll = setInterval(() => closeAsk(true), 20);
    await backupData(); const secret = /pinHash|salt/.test(file), good = file;
    file = good.slice(0, -20); await restoreData(); const kept = S.accounts.length;
    await accRegister('0788000002', 'Second', '2222'); file = good; await restoreData(); const after = S.accounts.map((a) => a.phone);
    await undoRestore(); return { secret, kept, after, back: S.accounts.length, pin: await accAuth('0788000002', '2222') };
  });
  assert.deepEqual(r, { secret: false, kept: 1, after: ['0788000001'], back: 2, pin: true }); await c.close();
});
test('five wrong PINs lock the account; an old PIN is upgraded', async () => {
  const { c, p } = await signedUp();
  const r = await p.evaluate(async () => {
    const a = accGet('0788000001'); a.salt = 'ab'; delete a.rounds; a.pinHash = await sha256Hex('ab' + '1234'); const old = await accAuth(a.phone, '1234') || await (async () => { a.pinHash = await sha256Hex('ab:1234'); return accAuth(a.phone, '1234'); })();
    for (let i = 0; i < 5; i++) await guardedPin('k', () => accAuth(a.phone, '0000')); return { old, rounds: a.rounds, wait: lockLeft('k') > 0 };
  });
  assert.deepEqual(r, { old: true, rounds: 210000, wait: true }); await c.close();
});
test('dashboard: search, filter, sort', async () => {
  const { c, p } = await signedUp();
  await p.evaluate(async () => { for (const [ph, n, pct] of [['0788000002', 'Aline', 90], ['0788000003', 'Zuba', 40]]) { await accRegister(ph, n, '1234'); S.progress[ph] = { qstats: {}, history: [0, 1].map((d) => ({ date: Date.now() - d, score: pct / 5, total: 20, pct, passed: pct >= 60 })) }; } S.progress['0788000001'].history = [{ date: Date.now(), score: 18, total: 20, pct: 90, passed: true }]; S.role = 'owner'; go('dashboard'); });
  const names = () => p.locator('#dbRows b:first-child').allInnerTexts().then((x) => x.filter((n) => /Aline|Zuba|Test/.test(n)));
  await p.selectOption('#dbSort', 'name'); assert.deepEqual(await names(), ['Aline', 'Test', 'Zuba']);
  await p.selectOption('#dbShow', 'ready'); assert.deepEqual(await names(), ['Aline']); await p.selectOption('#dbShow', 'all'); await p.fill('#dbQ', 'zub'); assert.deepEqual(await names(), ['Zuba']);
  assert.ok(await fits(p)); await c.close();
});
test('the study plan comes from the learner\'s own answers and gives its reason', async () => {
  const { c, p } = await signedUp();
  await p.waitForSelector('#planBox .link'); assert.match(await p.innerText('#planBox'), /Read the lesson/);
  await p.evaluate(() => { const q = DB.questions.filter((x) => x.category === 'ibyapa').slice(0, 5); q.forEach((x) => recordAnswer(x.id, false)); go('home'); });
  const plan = await p.innerText('#planBox'); assert.match(plan, /Work on: Road signs/); assert.match(plan, /You got 0 of 5 answers right/); assert.doesNotMatch(plan, /Read the lesson/);
  await p.click('#planBox [data-do=drillWeak]'); assert.ok(await p.evaluate(() => PR.queue.length && PR.queue.every((q) => q.category === 'ibyapa'))); assert.match(await p.innerText('.q-why'), /You missed it: 1/);
  assert.deepEqual(p.problems, []); await c.close();
});
test('after a wrong answer: the meaning of the sign chosen, the right one, and where to learn it; nothing of this in an exam', async () => {
  const { c, p } = await signedUp(); await p.waitForSelector('#planBox .link');
  const id = await p.evaluate(() => { const q = DB.questions.find((x) => Engine.usable(x) && x.options.some((o) => !o.correct && signForText(o.rw)) && x.options.some((o) => o.correct && signForText(o.rw))) || DB.questions.find((x) => Engine.usable(x) && x.sign && byCode(x.sign)); ACTIONS.openQuestion(q.id); return q.id; });
  assert.ok(id); await p.click('#prOpts .opt[data-correct=false]'); assert.ok(await p.locator('.why-s').count() >= 1); await p.click('.why-s >> nth=0'); assert.ok(await p.isVisible('.sg-mean')); await p.evaluate(() => closeModal());
  assert.ok(await fits(p)); await go(p, 'exam'); await p.click('#exStart'); await p.click('#exOpts .opt >> nth=0'); assert.equal(await p.locator('.why-s, .law-ref, .q-why').count(), 0); assert.deepEqual(p.problems, []); await c.close();
});
test('search finds signs, terms, questions and simulations in any language, and opens them', async () => {
  const { c, p } = await signedUp(); await p.click('.home-s'); await p.fill('#srQ', 'b2a'); await p.waitForSelector('.sr-g'); assert.match(await p.innerText('.sr-g >> nth=0'), /B\.2a/);
  await p.click('.sr-g .link >> nth=0'); assert.match(await p.innerText('.sg-d h2'), /B\.2a/); await p.evaluate(() => closeModal());
  for (const [q, kind] of [['kunyuranaho', 'sim'], ['OVERTAKING', 'sim'], ['depassement', 'sim'], ['inzira nyabagendwa', 'openTerm'], ['014/2026', 'openLaw']]) { await p.fill('#srQ', q); await p.waitForSelector(`#srRes [data-do=${kind}]`); }
  await p.fill('#srQ', 'zzzz'); await p.waitForSelector('#srRes [data-do=report]'); await p.fill('#srQ', '<img src=x>'); await p.waitForTimeout(250); assert.equal(await p.locator('#srRes img[src=x]').count(), 0); assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await c.close();
});
test('the question list draws 40 at a time and is searched in every language', async () => {
  const { c, p } = await signedUp(); await p.evaluate(() => { const q = DB.questions.slice(); while (DB.questions.length < 100) DB.questions.push(...q.map((x, i) => ({ ...x, id: x.id + DB.questions.length + i }))); go('study'); });
  assert.equal(await p.locator('#stuList .card:not(.note-card)').count(), 40); await p.click('[data-do=studyMore]'); assert.equal(await p.locator('#stuList .card:not(.note-card)').count(), 80);
  await p.fill('#stuSearch', 'ikinyabiziga'); await p.waitForTimeout(250); const n = await p.locator('#stuList .card:not(.note-card)').count(); assert.ok(n > 0 && n <= 40); assert.deepEqual(p.problems, []); await c.close();
});
test('a report keeps what and where; the owner sees equal reports once and can finish them; the lesson content does not change', async () => {
  const { c, p } = await signedUp(); const before = await p.evaluate(() => JSON.stringify(DB.signs));
  for (let i = 0; i < 2; i++) { await p.evaluate(() => signDetail('B.2a')); await p.click('.sg-d [data-do=report]'); await p.fill('#rpNote', '<b>note</b> ' + i); await p.click('#rpGo'); const href = await p.getAttribute('.modal a.btn', 'href'); assert.ok(href.startsWith('mailto:') && href.includes('B.2a') && !href.includes('0788000001')); await p.evaluate(() => closeModal()); }
  await p.evaluate(() => { S.role = 'owner'; go('dashboard'); }); assert.equal(await p.locator('.rp-c').count(), 1); assert.match(await p.innerText('.rp-c'), /×2/); assert.match(await p.innerText('.rp-c'), /<b>note<\/b>/);
  await p.click('.rp-c [data-do=reportDone]'); assert.equal(await p.locator('.rp-c').count(), 0); assert.equal(await p.evaluate(() => S.reports.length), 2); await p.click('[data-do=reportClear]'); assert.equal(await p.evaluate(() => S.reports.length), 0);
  assert.equal(await p.evaluate(() => JSON.stringify(DB.signs)), before); assert.deepEqual(p.problems, []); await c.close();
});
test('flashcards remember what is known; "not yet" comes back', async () => {
  const { c, p } = await signedUp(); await go(p, 'flash'); const n = await p.evaluate(() => FC.deck.length);
  await p.click('#fcFlip'); await p.click('#fcNo'); assert.equal(await p.evaluate(() => FC.deck.length), n + 1); await p.click('#fcCard'); await p.click('#fcYes');
  assert.equal(await p.evaluate(() => Object.keys(sess().cards).length), 2); await c.close();
});
test('works without internet after the first visit', async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 800 } }), p = await c.newPage();
  await p.goto(U); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller && document.getElementById('gate'));
  await p.evaluate(async () => { S.onboarded = true; await accRegister('0788000001', 'Off', '1234'); S.currentPhone = '0788000001'; await persist(); enterApp(); await fetch('assets/gazette/law_014_2026.idx.json'); });
  online = false; srv.closeAllConnections();
  try { await p.reload(); await p.waitForFunction(() => typeof DB !== 'undefined' && DB.questions.length && !document.getElementById('gate')); await p.evaluate(() => go('practice')); assert.ok(await p.isVisible('#prOpts')); await p.evaluate(() => go('sim')); await p.waitForSelector('.sm-card'); await p.evaluate(() => SimView.act('open', 'signs', 'guided')); assert.ok(await p.isVisible('#smAsk')); } finally { online = true; }
  await c.close();
});
test('buttons are big enough for a finger and pictures have names', async () => {
  const { c, p } = await signedUp({ isMobile: true });
  for (const k of ['practice', 'legal', 'flash']) {
    await go(p, k); const small = await p.evaluate(() => [...document.querySelectorAll('#view button, #view select, #view a.btn')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => b.outerHTML.slice(0, 90))); assert.deepEqual(small, [], k);
    assert.equal(await p.locator('#view img:not([alt])').count(), 0, k);
  }
  await c.close();
});
test('diagrams: question first, then the steps; every scene ends; back to the same practice question', async () => {
  const { c, p } = await signedUp({ reducedMotion: 'reduce' });
  for (const id of await p.evaluate(() => Diagrams.list.map((d) => d.id))) {
    await p.evaluate((i) => ACTIONS.openDiagram(i), id); await p.click('#dgAsk .opt >> nth=0'); assert.equal(await p.locator('#dgAsk .correct').count(), 1);
    await p.click('#dgPlay'); assert.equal(await p.evaluate(() => DG.m.playing), false); const n = await p.locator('#dgSteps li').count();
    for (let i = await p.evaluate(() => DG.m.step); i < n; i++) await p.click('#dgNext');
    assert.ok(await p.isDisabled('#dgNext')); assert.match(await p.innerText('#dgNow'), new RegExp(`^${n}/${n}`)); assert.ok(await fits(p));
  }
  await go(p, 'practice'); await p.evaluate(() => { PR.queue = [DB.questions.find((q) => Diagrams.forQuestion(q.id)), ...PR.queue.slice(0, 3)]; renderPractice(); });
  assert.equal(await p.locator('.dg-link').count(), 0, 'no hint before the answer'); await p.click('#prOpts .opt >> nth=0'); await p.click('.dg-link button'); await p.waitForSelector('#dgBox svg');
  await p.evaluate(() => ACTIONS.closeDiagram()); assert.equal(await p.locator('#prOpts .correct').count(), 1); assert.equal(await p.evaluate(() => PR.queue.length), 4);
  await go(p, 'exam'); await p.click('#exStart'); await p.evaluate(() => ACTIONS.openDiagram('right')); assert.equal(await p.locator('#dgBox').count(), 0, 'never during an exam');
  assert.deepEqual(p.problems, []); await c.close();
});
test('library: search, filter, saved pages and last page read; signs: neighbours and their questions', async () => {
  const { c, p } = await signedUp();
  await go(p, 'legal'); await p.fill('#libQ', '014/2026'); assert.equal(await p.locator('.lib-doc').count(), 1); await p.click('.lib-more summary'); await p.waitForSelector('.lib-facts code'); assert.match(await p.innerText('.lib-facts'), /Nobody yet/);
  await p.fill('#libQ', ''); await p.click('#libSt [data-k=unofficial]'); assert.equal(await p.locator('.lib-doc').count(), 1); await p.click('#libSt [data-k=""]');
  await p.evaluate(() => openLaw('law_014_2026', 9)); await p.waitForSelector('#rdPage canvas'); await p.click('#rdMark'); await p.click('#rdNext'); await p.waitForFunction(() => document.getElementById('rdPage').dataset.page === '10');
  assert.equal(await p.locator('.rd-marks .chip').innerText(), '9'); await p.click('#rdFull'); assert.ok(await p.evaluate(() => document.getElementById('reader').getBoundingClientRect().height >= innerHeight - 1)); await p.keyboard.press('Escape'); assert.ok(await p.isVisible('.rd-top'));
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.reading.law_014_2026); assert.deepEqual(await p.evaluate(() => S.reading.law_014_2026), { last: 10, marks: [9] });
  await p.waitForFunction(() => DB.signs.length && !document.getElementById('gate')); await p.evaluate(() => signDetail('A.1a')); assert.ok(await p.locator('.sg-like button').count() >= 2);
  const code = await p.evaluate(() => { const s = DB.signs[3]; DB.questions[0].media = { assetId: s.assetId }; ACTIONS.signPractice(s.code); return questionsWithSign(s).length; }); assert.equal(await p.evaluate(() => PR.queue.length), code);
  assert.deepEqual(p.problems, []); await c.close();
});
test('phone menu, icons and exam overview', async () => {
  const { c, p } = await signedUp();
  assert.equal(await p.locator('#tabs button').count(), 5); assert.ok(!(await p.isVisible('.sidebar'))); await p.click('#tabMore'); await p.waitForFunction(() => getComputedStyle(document.querySelector('.sidebar')).visibility === 'visible');
  await p.click('[data-cat=drive]'); await p.click('[data-nav=academy]'); assert.ok(!(await p.evaluate(() => document.body.classList.contains('amg-nav-open'))));
  for (const k of await p.evaluate(() => Object.keys(VIEWS).filter((x) => x !== 'dashboard'))) { await go(p, k); if (k === 'sim') await p.waitForSelector('.sm-card'); await p.waitForTimeout(k === 'sim' ? 150 : 20); assert.doesNotMatch(await p.innerText('body'), /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u, 'a symbol without its icon: ' + k); }
  await go(p, 'exam'); await p.click('#exStart'); await p.click('#exOpts .opt >> nth=0'); assert.match(await p.innerText('#exNav'), /1\/20/); await p.click('#exNav'); assert.equal(await p.locator('.modal .ex-grid .done').count(), 1); await p.click('.modal .ex-grid button >> nth=7'); assert.equal(await p.evaluate(() => EX.i), 7);
  assert.deepEqual(p.problems, []); await c.close();
});
test('a new person: welcome, the four introduction screens once, then registration', async () => {
  const { c, p } = await open(); const h = () => p.innerText('#gate h1');
  assert.ok(await p.isVisible('#wcNew')); assert.ok(await p.isVisible('#wcIn')); await p.click('#wcNew');
  const first = await h(); await p.click('#obNext'); await p.click('#obBack'); assert.equal(await h(), first);
  for (let i = 0; i < 3; i++) await p.click('#obNext'); assert.ok(!(await p.isVisible('#obSkip'))); await p.click('#obNext'); await p.waitForSelector('.pp-kinds');
  await p.reload(); await p.waitForSelector('#wcNew'); await p.click('#wcNew'); await p.waitForSelector('.pp-kinds'); assert.ok(!(await p.$('#obNext')), 'the introduction came back');   // saved
  await p.click('#rgBack'); await p.click('#wcIntro'); await p.click('#obSkip'); await p.evaluate(() => localRegister());   // without a server the account stays on this device
  await p.fill('#rgName', 'Aline'); await p.fill('#rgPhone', '078'); await p.fill('#rgPin', '1234'); await p.fill('#rgPin2', '1235');
  await p.click('#rgGo'); assert.equal(await p.getAttribute('#rgPhone', 'aria-invalid'), 'true'); await p.fill('#rgPhone', '0788000009'); assert.ok(!(await p.isVisible('#rgErr')));
  await p.click('#rgGo'); assert.equal(await p.getAttribute('#rgPin2', 'aria-invalid'), 'true'); await p.fill('#rgPin2', '1234'); await p.press('#rgPin2', 'Enter');
  await p.waitForFunction(() => !document.getElementById('gate')); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.currentPhone === '0788000009' && !document.getElementById('gate'));   // still signed in
  await go(p, 'settings'); await p.click('text=Reba uko porogaramu ikora'); await p.click('#obSkip'); assert.ok(!(await p.$('#gate')));                       // again from Settings
  await p.evaluate(() => logout()); assert.equal(await p.locator('.cand-btn').count(), 1); assert.deepEqual(p.problems, []); await c.close();
});
test('login: changing the language keeps what was typed, PINs can be shown, wrong PINs still lock', async () => {
  const { c, p } = await open(); await p.click('#wcIn'); await p.fill('#cgPhone', '0788000001'); await p.fill('#cgPin', '4321');
  assert.equal(await p.getAttribute('#cgPin', 'type'), 'password'); await p.click('.pin-eye'); assert.equal(await p.getAttribute('#cgPin', 'type'), 'text');
  await p.click('#gateLang [lang=en]'); assert.equal(await p.inputValue('#cgPhone'), '0788000001'); assert.equal(await p.inputValue('#cgPin'), '4321'); assert.equal(await p.getAttribute('#cgPin', 'type'), 'password'); assert.equal(await p.innerText('#gate h1'), 'Log in');
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'en'); await p.click('#cgGo'); await p.waitForFunction(() => /Could not reach/.test(document.getElementById('cgErr').textContent));
  await p.evaluate(async () => { await accRegister('0788000001', 'Eric', '1234'); introScreen(() => {}, 0); }); await p.click('#obNext'); const t2 = await p.innerText('.in-dots + h1'); await p.click('#gateLang [lang=fr]');
  assert.notEqual(await p.innerText('#gate h1'), t2); assert.equal(await p.getAttribute('.in-dots', 'aria-label'), '2 / 4');
  await p.evaluate(() => pinPrompt('0788000001'));
  for (let i = 0; i < 5; i++) { await p.fill('#pinIn', '9999'); await p.click('#pinGo'); await p.waitForFunction(() => document.getElementById('pinErr').textContent && !document.getElementById('pinGo').getAttribute('aria-busy')); }
  await p.fill('#pinIn', '1234'); await p.click('#pinGo'); await p.waitForFunction(() => document.getElementById('pinErr').textContent); assert.ok(await p.$('#gate'), 'the lock was skipped');
  await p.click('#pinHelp'); assert.ok(await p.isVisible('#phNew')); await p.click('#phBack'); assert.ok(await p.isVisible('#pinIn')); assert.deepEqual(p.problems, []); await c.close();
});
test('login fits small phones with the keyboard open, and works when the photo cannot load', async () => {
  const { c, p } = await open({ viewport: { width: 360, height: 640 } });
  for (const lang of ['rw', 'en', 'fr']) for (const f of ['welcomeScreen', 'registerScreen', 'schoolSetup', 'ownerSetup']) {
    await p.evaluate(([l, f]) => { S.lang = l; window.eval(f + '()'); }, [lang, f]); assert.ok(await p.evaluate(() => { const g = document.getElementById('gate'); return g.scrollWidth <= g.clientWidth; }), 'too wide: ' + lang + ' ' + f);
  }
  await p.evaluate(() => Cloud.signInGate()); await p.setViewportSize({ width: 360, height: 340 }); await p.focus('#cgPin'); await p.locator('#cgGo').scrollIntoViewIfNeeded();
  assert.ok(await p.evaluate(() => { const b = document.getElementById('cgGo').getBoundingClientRect(), i = document.getElementById('cgPin').getBoundingClientRect(); return b.bottom <= innerHeight && i.top >= 0; }), 'the PIN and the button do not fit together');
  await c.close();
  const x = await open(); await x.c.route('**/assets/photos/*.webp', (r) => r.abort()); await x.p.reload(); await x.p.waitForSelector('#gate.no-photo'); assert.ok(await x.p.isVisible('#wcNew')); await x.c.close();
});

/* ---------- the road safety simulator ---------- */
const sim = (p, ...a) => p.evaluate((x) => SimView.act(...x), a);
const option = (p, k) => p.evaluate((n) => document.querySelector(`#smAsk .opt[data-k="${n}"]`).click(), k);
async function simHome(o) { const x = await signedUp(o); await x.p.click('#tabMore').catch(() => {}); await go(x.p, 'sim'); await x.p.waitForSelector('.sm-card'); return x; }
test('simulator: list, a wrong and a right answer, the law and back, result, progress after a reload', async () => {
  const { c, p } = await simHome(); assert.equal(await p.locator('.sm-card').count(), 17); assert.match(await p.innerText('.sm-next'), /good place to start/);
  await p.click('.sm-card >> nth=0'); await p.waitForSelector('#smAsk'); assert.equal(await p.locator('.sm-zone').count(), 2);
  await p.click('#smHint'); assert.ok(await p.isVisible('#smHintT')); await p.locator('.sm-zone >> nth=0').click(); await p.waitForSelector('#smFb .is-bad'); assert.match(await p.innerText('#smFb'), /The right choice/); assert.ok(await p.isVisible('#smWrong'));
  await p.click('.sm-law .btn >> nth=0'); await p.waitForSelector('.rd-top'); await p.evaluate(() => ACTIONS.closeGazette()); await p.waitForSelector('#smFb .is-bad');
  await p.click('.lang-btn >> nth=0', { force: true }).catch(() => {}); await p.evaluate(() => { S.lang = 'rw'; buildNav(); go('sim'); }); assert.match(await p.innerText('#smFb'), /Igikwiye/); await p.evaluate(() => { S.lang = 'en'; go('sim'); });
  await p.click('#smNext'); await option(p, 1); await p.waitForSelector('#smFb .is-ok'); await p.click('#smNext'); await option(p, 0); await p.click('#smNext');
  await p.waitForSelector('.sm-score'); assert.match(await p.innerText('.sm-score'), /2\/3/); assert.equal(await p.locator('.sm-review .no').count(), 1);
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && !document.getElementById('gate')); await go(p, 'sim'); await p.waitForSelector('.sm-card'); assert.match(await p.innerText('.sm-card >> nth=0'), /2\/3/); assert.match(await p.innerText('.sm-next'), /still get wrong: 1/);
  assert.deepEqual(p.problems, []); await c.close();
});
test('simulator: every situation of every scenario runs right, wrong and in each mode', async () => {
  const { c, p } = await simHome({ reducedMotion: 'reduce' }), list = JSON.parse(fs.readFileSync(path.join(ROOT, 'amategeko/data/sims.json'), 'utf8')).sims;
  for (const s of list) {
    if (s.rounds.some((r) => r.hazards)) continue;
    for (const right of [true, false]) {
      await sim(p, 'open', s.id, right ? 'guided' : 'solo');
      for (let i = 0; i < s.rounds.length; i++) {
        const q = s.rounds[i].ask, n = q.o.length; if (q.type === 'order') { for (const k of right ? q.o.map((_, x) => x) : q.o.map((_, x) => n - 1 - x)) await option(p, k); } else await option(p, right ? q.o.findIndex((o) => o.ok) : q.o.findIndex((o) => !o.ok));
        if (right) { assert.ok(await p.locator('#smFb .is-ok').count(), s.id + i); assert.ok(await p.locator('#smLaw .sm-law').count()); if (s.rounds[i].bad) await p.click('#smWrong'); await p.click('#smNext'); }
      }
      assert.match(await p.innerText('.sm-score p >> nth=0'), new RegExp((right ? s.rounds.length : 0) + '/' + s.rounds.length)); assert.ok(await fits(p));
    }
    for (const mode of s.rounds.some((r) => r.bad) ? ['watch', 'compare'] : ['watch']) { await sim(p, 'open', s.id, mode); assert.ok(await p.locator('#smNext').count()); assert.ok(await fits(p), s.id + ' ' + mode); while (await p.locator('.sm-dots').count() && await p.evaluate(() => !/^(\d+)\/\1$/.test(document.querySelector('.sm-dots span').textContent))) await p.click('#smNext'); }
  }
  assert.deepEqual(p.problems, []); await c.close();
});
test('simulator: hazards are found by tapping, by the button and listed when missed', async () => {
  const { c, p } = await simHome(); await sim(p, 'open', 'hazards', 'guided'); const reach = (t) => p.waitForFunction((x) => SimView.probe('t') >= x, t, { timeout: 60000, polling: 100 }); await p.click('#smPlay'); await reach(4.7);   // the time of the scene, not of the clock: a slow computer draws it slower
  const b = await p.locator('#smBox').boundingBox(); for (let i = 0; i < 12 && !(await p.locator('.sm-ping.is-ok').count()); i++) { const at = await p.evaluate(() => SimView.probe('pc')); assert.ok(at, 'the car is in view'); await p.mouse.click(b.x + at[0] / 400 * b.width, b.y + at[1] / 300 * b.height); await p.waitForTimeout(60); } await p.waitForSelector('.sm-ping.is-ok');
  await reach(8.2); await p.click('#smSee'); await p.locator('#smPick .chip', { hasText: 'Ball' }).click(); assert.match(await p.innerText('#smFb'), /child may run/); assert.match(await p.innerText('#smNow'), /2/);
  await p.waitForSelector('#smNext', { timeout: 60000 }); assert.equal(await p.locator('.sm-hz .ok').count(), 2); assert.equal(await p.locator('.sm-hz .no').count(), 2); assert.deepEqual(p.problems, []); await c.close();
});
test('simulator: brake laboratory, assessment, challenge, and never during an exam', async () => {
  const { c, p } = await simHome({ reducedMotion: 'reduce' }); await sim(p, 'open', 'distance', 'guided'); await option(p, 1); await p.waitForSelector('#smLab input');
  const d = async () => +(await p.innerText('.sm-svg text[font-size="16"]').catch(() => p.textContent('.sm-svg text[font-size="16"]'))).match(/(\d+) m/)[1], one = await d(); await p.click('[data-key=slope][data-v="-6"]'); assert.ok(await d() > one); await p.locator('#smSpeed').fill('80'); assert.ok(await d() > 2 * one); await p.click('#smRun'); assert.match(await p.innerText('#smNow'), /not enough/);
  await sim(p, 'mix', 'test'); assert.match(await p.innerText('.sm-dots'), /1\/17/); assert.equal(await p.locator('#smHint').count(), 0); await sim(p, 'mix', 'challenge'); assert.match(await p.innerText('.sm-dots'), /1\/8/); assert.equal(await p.locator('#smAgain:visible').count(), 0);
  await go(p, 'exam'); await p.click('#exStart'); await sim(p, 'open', 'priority', 'guided'); assert.equal(await p.locator('#smAsk').count(), 0); assert.ok(await p.evaluate(() => EX && !EX.done)); assert.deepEqual(p.problems, []); await c.close();
});
test('a teacher gives a simulation; the learner sees it, does it, and the teacher sees that it is done', async () => {
  const { c, p } = await signedUp(); const PH = '0788000001';
  await p.evaluate(() => new Promise((ok) => SimView.load(ok)));
  await p.evaluate((x) => { S.role = 'owner'; go('dashboard'); candidateDetail(x); }, PH);
  await p.click('.asg-d summary'); await p.check('.asgSim[value=parking]'); await p.fill('#asgNote', 'Before Friday'); await p.click('[data-do=assignDrill]');
  assert.match(await p.innerText('#dbRows'), /0\/1/); assert.deepEqual(await p.evaluate((x) => S.progress[x].assignment.sims, PH), ['parking']);
  await p.evaluate(() => { S.role = 'candidate'; go('home'); }); assert.match(await p.innerText('#asgBox'), /Before Friday/); assert.ok(await fits(p));
  await p.click('#asgBox [data-do=sim]'); assert.equal(await p.evaluate(() => current), 'sim');
  await p.evaluate((x) => { const r = S.progress[x]; r.sims = { parking: { t: Date.now() + 5, n: 1, last: [3, 4], best: [3, 4], miss: [1], ok: 3, all: 4 } }; go('home'); }, PH); assert.match(await p.innerText('#asgBox'), /You have finished/);
  await p.evaluate((x) => { S.role = 'owner'; go('dashboard'); candidateDetail(x); }, PH); assert.match(await p.innerText('.asg-s:has([value=parking])'), /done.*3 of 4/s);
  const at = await p.evaluate((x) => S.progress[x].assignment.date, PH); await p.fill('#asgNote', 'Well done'); await p.click('[data-do=assignDrill]'); assert.equal(await p.evaluate((x) => S.progress[x].assignment.date, PH), at, 'a new note does not undo the work');
  assert.match(await p.innerText('#dbRows'), /1\/1/); assert.deepEqual(p.problems, []); await c.close();
});
test('milestones and the review status page tell the truth in three languages', async () => {
  const { c, p } = await signedUp();
  await p.evaluate(() => { DB.questions.slice(0, 10).forEach((q) => recordAnswer(q.id, true)); go('progress'); }); await p.waitForFunction(() => document.querySelectorAll('#stones li').length === 9);
  assert.match(await p.innerText('#stones li.ok'), /first 10 questions/); assert.equal(await p.locator('#stones li.ok').count(), 1);
  for (const l of ['rw', 'en', 'fr']) { await p.evaluate((x) => { S.lang = x; go('status'); }, l); await p.waitForFunction(() => document.querySelectorAll('.st-box').length === 6); assert.ok(await fits(p)); assert.doesNotMatch(await p.innerText('#view'), /undefined|NaN/); }
  const sum = await p.evaluate(() => { const q = [...document.querySelectorAll('.st-box')][0]; return [[...q.querySelectorAll('dd')].reduce((a, d) => a + +d.textContent, 0), DB.questions.length]; }); assert.equal(sum[0], sum[1]);
  assert.deepEqual(p.problems, []); await c.close();
});
test('lessons: the law it rests on, the diagram, the simulation, and back to the same lesson', async () => {
  const { c, p } = await signedUp(); await go(p, 'lessons'); await p.evaluate(() => new Promise((ok) => SimView.load(ok)));
  const n = await p.evaluate(() => window.__lessonList.findIndex((l) => l.dg && l.law)); assert.ok(n >= 0);
  const title = await p.evaluate((i) => { openLesson(i); return document.querySelector('.ls-h h1').textContent; }, n); assert.ok(await p.isVisible('.ls-law'));
  await p.click('#view [data-do=openDiagram]'); await p.click('[data-do=closeDiagram] >> nth=0'); assert.equal(await p.innerText('.ls-h h1'), title);
  await p.click('.ls-law [data-do=openLaw] >> nth=0'); await p.click('[data-do=closeGazette] >> nth=0'); assert.equal(await p.innerText('.ls-h h1'), title);
  assert.deepEqual(p.problems, []); await c.close();
});

test('free access: everyone gets the full content, it stays offline, and the server can end it', async () => {
  const read = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'amategeko/data', n + '.json'))), bundle = {};
  for (const n of ['questions', 'signs', 'glossary', 'lessons', 'gazette']) bundle[n] = read(n);
  bundle.questions = [...bundle.questions, ...bundle.questions.map((q) => ({ ...q, id: 'x' + q.id }))];                 // a stand-in: the real full set is private
  const { c, p } = await signedUp(); let answer = 'open', asked = [];
  await c.route(CLOUD, (r) => {
    if (!r.request().url().includes('/v1/theory/open') || answer === 'down') return r.abort();
    asked.push(r.request().url()); const same = r.request().url().includes('have=v1');
    return r.fulfill({ status: answer === 'open' ? 200 : 403, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(answer !== 'open' ? { ok: false, error: 'closed' } : same ? { ok: true, version: 'v1', unchanged: true } : { ok: true, version: 'v1', bundle }) });
  });
  const again = async () => { await p.reload(); await p.waitForFunction(() => typeof DB !== 'undefined' && DB.questions.length && document.querySelector('#view').innerText.length > 20); await p.waitForTimeout(500); return p.evaluate(() => ({ n: DB.questions.length, chip: !!document.getElementById('amgChip'), teach: canTeach() })); };
  assert.deepEqual(await again(), { n: 80, chip: false, teach: false });
  await go(p, 'settings'); assert.equal(await p.locator('input[placeholder*="AMG-"]').count(), 0, 'no code box while access is free');
  answer = 'down'; assert.equal((await again()).n, 80, 'kept on the device');
  answer = 'open'; await again(); assert.match(asked.at(-1), /have=v1/, 'the content is not downloaded twice');
  answer = 'closed'; await again(); assert.deepEqual(await again(), { n: 40, chip: true, teach: false }, 'locked again');
  answer = 'open'; await again(); assert.equal((await again()).n, 80); assert.deepEqual(p.problems, []); await c.close();
});

const plainText = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const LAW_PAGES = {}; const lawPage = (doc, n) => plainText((LAW_PAGES[doc] ||= JSON.parse(fs.readFileSync(path.join(ROOT, 'amategeko/assets/gazette', doc + '.idx.json'))))[n - 1]);
/* on a phone the answer glides into view: press only once the page has come to rest, as a finger would */
const next = async (p) => { await p.evaluate(() => new Promise((ok) => { let y = -1, n = 0; const f = () => { const b = document.getElementById('plNext'), t = b ? b.getBoundingClientRect().top : 0; n = t === y ? n + 1 : 0; y = t; if (n > 2) ok(); else requestAnimationFrame(f); }; f(); })); await p.click('#plNext', { timeout: 30000 }); };
async function answerRound(p) {      // does whatever the round asks for, without knowing the answer
  await p.evaluate(async () => {
    const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
    if ($('.pl-mc')) { for (let g = 0; g < 60 && !$('#plNext'); g++) { const c = all('.pl-mc:not(:disabled)')[0]; if (!c) break; c.click(); for (const o of all('.pl-opts .opt:not(:disabled)')) { o.click(); if (c.disabled) break; } } return; }
    if ($('.pl-area')) all('.pl-area')[0].click();
    if ($('.pl-spot, .pl-balloon')) return $('.pl-spot, .pl-balloon').click();
    if ($('#plOk')) return $('#plOk').click();
    for (const o of all('.pl-opts .opt')) { if ($('#plNext')) break; if (!o.disabled) o.click(); }
  });
  await p.waitForSelector('#plNext');
}

for (const lang of ['rw', 'en', 'fr']) test('learning activities: every activity plays to the end and quotes the decree correctly, ' + lang, async () => {
  const { c, p } = await signedUp({ reducedMotion: 'reduce' }); await p.evaluate((l) => { S.lang = l; buildNav(); }, lang); await go(p, 'play');
  // every activity and every simulation is in one section; the number activity needs more questions than the sample has, so it is not listed here
  await p.waitForFunction(() => SimView.data()); let cards = 0; for (const k of ['sim', 'signs', 'rules', 'games', 'hazard']) { await p.evaluate((x) => Play.act('cat', x), k); cards += await p.locator('#plList .sm-card').count(); assert.ok(await fits(p), k); }
  assert.equal(cards, await p.evaluate(() => Play.shown().length + SimView.data().length)); assert.ok(cards >= 34); await p.evaluate(() => Play.act('cat', 'all'));
  for (const id of await p.evaluate(() => Play.list.filter((g) => !g.claims || g.claims().length > 2).map((g) => g.id))) {
    await p.evaluate((i) => { const g = Play.get(i); g.quick = false; if (g.items && i !== 'sort' && !g.whole) { g.whole = true; g.make = () => g.items; } Play.act('open', i); }, id);      // every item, not a sample of them
    const n = await p.evaluate(() => Play.session().list.length); assert.ok(n >= 3, id + ' has rounds');
    for (let k = 0; k < n; k++) {
      await answerRound(p); const text = await p.innerText('#view'); assert.ok(!/undefined|\[object|NaN|null/.test(text), `${id} ${k + 1}: ${text.slice(0, 300)}`); assert.ok(await fits(p), 'too wide: ' + id + ' ' + (k + 1)); await next(p);
    }
    const s = await p.evaluate(() => { const x = Play.session(), g = x.g; return { done: x.done, ans: x.ans.length, saved: sess().sims['_p_' + g.id].last[1], refs: [...x.ans.map((a) => a.ref), ...(g.items || []).flatMap((i) => (i.spots || []).map((q) => q.ref))].filter(Boolean) }; });
    assert.ok(s.done && s.ans === n && s.saved === n, id + ' is saved');
    if (['cop', 'ruler', 'dial', 'lamps', 'night', 'find', 'order', 'lights', 'lines', 'road', 'chief', 'ladder', 'lanes', 'trip'].includes(id)) assert.ok(s.refs.length, id + ' names its articles');
    for (const r of s.refs) for (const part of r[2].split('…').filter((x) => x.trim())) { const q = plainText(part); assert.ok(q.length > 8 && lawPage(r[3] || 'po_85_01_2002', r[1]).includes(q), `${id}: article ${r[0]}, page ${r[1]}: ${q}`); }
  }
  assert.deepEqual(p.problems, []); await c.close();
});

test('learning activities: touch targets, dragging, keyboard and leaving', async () => {
  const { c, p } = await signedUp();
  await p.evaluate(() => { const g = Play.get('ruler'); g.make = () => [g.items[0], g.items[0]]; Play.act('open', 'ruler'); });
  const val = () => p.inputValue('#plAsk input[type=range]'), was = await val(), b = await p.locator('.pl-stage').boundingBox();
  await p.mouse.move(b.x + b.width * .4, b.y + b.height * .57); await p.mouse.down(); await p.mouse.move(b.x + b.width * .7, b.y + b.height * .57, { steps: 4 }); await p.mouse.up(); assert.notEqual(await val(), was, 'the drawing can be dragged');
  const mid = await val(); await p.focus('#plAsk input[type=range]'); await p.keyboard.press('ArrowLeft'); assert.notEqual(await val(), mid, 'the arrow keys work');
  for (const id of ['cop', 'dial', 'lamps', 'night', 'pairs', 'ruler', 'lights', 'lines', 'numbers']) { await p.evaluate((i) => Play.act('open', i), id); const small = await p.evaluate(() => [...document.querySelectorAll('.pl-spot, .pl-balloon, .pl .opt, .pl-stalk .chip, .pl-mc, .pl .btn, .pl-row input')].map((e) => [e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 40)).map(([n, r]) => n + ' ' + r.width + 'x' + r.height)); assert.deepEqual(small, [], id); }
  await go(p, 'home'); await go(p, 'play'); assert.equal(await p.locator('.sm-hero').count(), 1, 'leaving closes the round'); assert.deepEqual(p.problems, []); await c.close();
});

test('learning activities: without internet the sign activities use only pictures kept on the device', async () => {
  const { c, p } = await signedUp({ serviceWorkers: 'allow' }); await go(p, 'play');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); 
  await c.setOffline(true); await p.evaluate(() => Play.act('open', 'pairs')); await p.waitForSelector('.toast, #toast'); assert.equal(await p.evaluate(() => Play.session()), null, 'no round with missing pictures');
  await p.evaluate(() => Play.act('open', 'lines')); assert.equal(await p.locator('.pl-stage canvas').count(), 1, 'drawn activities still work');
  await c.setOffline(false); await p.evaluate(async () => { for (const s of DB.signs) if (s.assetId) await fetch('assets/signs/images/' + s.assetId + '.png'); });
  await c.setOffline(true); await p.evaluate(() => Play.act('open', 'pairs')); await p.waitForSelector('.pl-mc img'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.pl-mc img')].filter((i) => !i.naturalWidth).length), 0); assert.deepEqual(p.problems, []); await c.close();
});

test('traffic lights: every light card shows the right lamps, its article and nothing cut off', async () => {
  const { c, p } = await signedUp(); await go(p, 'markings'); await p.locator('#mkTabs .chip').nth(1).click();
  assert.equal(await p.locator('.mk-light').count(), 10); assert.ok(await fits(p));
  const cards = await p.evaluate(() => [...document.querySelectorAll('.mk-card')].map((k) => { const v = k.querySelector('.mk-light').getBoundingClientRect(), h = k.querySelector('.mk-light rect[rx="16"]').getBoundingClientRect(); return { inside: h.top >= v.top && h.bottom <= v.bottom + 1, lit: [...k.querySelectorAll('circle[fill$="h)"]')].map((x) => x.getAttribute('fill').slice(-3, -2)).join(''), src: k.querySelector('.mk-src').textContent }; }));
  assert.deepEqual(cards.map((x) => x.lit), ['r', 'y', 'g', 'ry', 'g', 'g', 'g', 'y', 'r', 'g']); assert.ok(cards.every((x) => x.inside));
  assert.deepEqual(cards.map((x) => (/Article (\d+)/.exec(x.src) || [])[1] || ''), ['104', '104', '104', '', '104', '104', '104', '107', '104', '104']); assert.deepEqual(p.problems, []); await c.close();
});

test('activities: pictures, recommendations with a reason, taking up a round again, sound', async () => {
  const { c, p } = await signedUp(); await go(p, 'play'); await p.waitForFunction(() => SimView.data()); await p.waitForSelector('.pl-rec .sm-card');
  const names = await p.evaluate(() => { Play.act('cat', 'all'); return Play.shown().map((g) => g.id).concat(SimView.data().map((s) => 'sim-' + s.id), 'academy', 'officer-stop_all-front', 'officer-arms_side-front', 'officer-arms_side-back', 'officer-side_arms-side'); });
  for (const n of names) assert.ok(fs.existsSync(path.join(__dirname, '..', '..', 'amategeko/assets/play', n + '.webp')), 'picture of ' + n);
  // a weak topic comes first, with its reason; a teacher's task goes before it
  const hero = () => p.innerText('.pl-hero .sm-next'); await p.evaluate(() => { const q = DB.questions.filter((x) => x.category === 'amatara').slice(0, 3); q.forEach((x) => { S.qstats[x.id] = { seen: 4, correct: 1, wrong: 3 }; }); go('home'); go('play'); });
  assert.match(await hero(), /You often miss questions about/); await p.evaluate(() => { sess().assignment = { cats: [], sims: ['roundabout'], date: 1 }; go('home'); go('play'); }); assert.match(await hero(), /Roundabouts[\s\S]*teacher/);
  // half-done rounds wait for the learner
  await p.evaluate(() => { const g = Play.get('lines'); g.make = () => g.items.slice(0, 4); Play.act('open', 'lines'); }); await p.click('.pl-opts .opt'); await next(p); await p.click('.pl-opts .opt'); await p.evaluate(() => go('home')); await go(p, 'play');
  assert.match(await p.innerText('.pl-on'), /round 3 of 4/); await p.click('.pl-on .link'); assert.deepEqual(await p.evaluate(() => [Play.session().i, Play.session().ans.filter(Boolean).length]), [2, 2]);
  await p.evaluate(() => { SimView.act('open', 'position'); }); await p.waitForSelector('#smAsk .opt:not([disabled])', { timeout: 15000 }); await p.click('#smAsk .opt'); await p.evaluate(() => go('play')); assert.match(await p.innerText('.pl-on'), /decision 2 of 3/);
  // sound: the mute counts for the answers
  await p.evaluate(() => { window.RANG = []; const f = Examiner.fx; Examiner.fx = (n) => RANG.push([n, Examiner.opt.mute]); Play.act('open', 'lines'); }); await p.click('.pl-snd summary'); await p.check('.pl-snd [data-snd=mute]'); assert.equal(await p.evaluate(() => Examiner.opt.mute), true); await p.uncheck('.pl-snd [data-snd=mute]'); await p.click('.pl-q'); assert.equal(await p.locator('.pl-snd[open]').count(), 0); await p.click('.pl-opts .opt'); assert.equal(await p.evaluate(() => RANG.length), 1);
  assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await c.close();
});

test('activities: the officer can be seen again, slowly, and beside similar signals', async () => {
  const { c, p } = await signedUp(); await p.evaluate(() => { const g = Play.get('cop'); g.make = () => [g.items[3], g.items[0]]; Play.act('open', 'cop'); }); if (!await p.evaluate(() => Scene3D.on())) { await c.close(); return; }
  assert.equal(await p.locator('.pl-alike').count(), 0, 'no meanings before the answer'); await p.evaluate(() => { window.ACT = []; const g = Scene3D.engine().g, f = g.act; g.act = (k, n) => { ACT.push(k); f(k, n); }; }); await p.click('.pl-tools [data-t=again]'); await p.waitForFunction(() => ACT.join().includes('lower,arms_side'), null, { timeout: 20000 });
  await p.click('.pl-tools [data-t=slow]'); assert.equal(await p.getAttribute('.pl-tools [data-t=slow]', 'aria-pressed'), 'true'); await p.click('.pl-opts .opt'); await p.click('.pl-alike summary'); assert.equal(await p.locator('.pl-alike figure').count(), 4); assert.equal(await p.locator('.pl-alike .is-me').count(), 1);
  await p.evaluate(() => { ACT.length = 0; }); await p.click('.pl-tools [data-t=again]'); await p.waitForFunction(() => ACT.join().includes('lower,arms_side'), null, { timeout: 20000 }); assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await c.close();
});

test('activities: introduction, search, filters, redo, and a teacher gives one', async () => {
  const { c, p } = await signedUp(); await go(p, 'home'); assert.equal(await p.locator('.pl-home .sm-card').count(), 3); assert.match(await p.innerText('#tabs'), /Drive/); await go(p, 'play');
  await p.fill('#plS', 'horn'); const list = p.locator('#plList .sm-card'), few = await list.count(); await p.fill('#plS', 'zzzz'); assert.equal(await list.count(), 0); await p.fill('#plS', ''); assert.ok(few < await list.count());
  await p.click('[data-args*=l3]'); assert.ok(await list.count() >= 3); await p.click('.pl-f [data-args*=all]');
  await p.evaluate(() => Play.act('intro', 'road')); assert.equal(await p.locator('.pl-steps li').count(), 3); assert.equal(await p.evaluate(() => Play.session()), null); await p.click('#plStart');
  const n = await p.evaluate(() => Play.session().list.length); for (let i = 0; i < n; i++) { await p.evaluate((k) => { const o = [...document.querySelectorAll('.pl-opts .opt')], r = Play.session().list[Play.session().i], ok = o.findIndex((b) => b.innerText.includes(r.o[r.go][1])); o[k < 2 ? (ok + 1) % 3 : ok].click(); }, i); await next(p); }
  const saved = () => p.evaluate(() => JSON.stringify(sess().sims._p_road)), was = await saved(); assert.deepEqual(JSON.parse(was).last, [n - 2, n]);
  await p.click('[data-args*=redo]'); assert.equal(await p.evaluate(() => Play.session().list.length), 2); for (let i = 0; i < 2; i++) { await answerRound(p); await next(p); } assert.equal(await saved(), was, 'a second look keeps the score');
  await p.evaluate(() => Play.act('intro', 'road')); assert.ok(await p.evaluate(() => !!Play.session()), 'played before: straight in');
  await p.evaluate(() => { S.role = 'owner'; go('dashboard'); candidateDetail(S.currentPhone); document.querySelectorAll('.asg-d').forEach((d) => { d.open = true; }); }); await p.check('.asgSim[value=_p_cop]'); await p.evaluate(() => assignDrill(S.currentPhone));
  await p.evaluate(() => candidateDetail(S.currentPhone)); assert.ok(await p.isChecked('.asgSim[value=_p_cop]'), 'kept when the teacher opens it again'); await p.evaluate(() => { closeModal(); S.role = 'candidate'; go('home'); });
  assert.match(await p.innerText('#asgBox'), /What does the officer order/); assert.match(await p.innerText('.pl-home .sm-card >> nth=0'), /officer/); await p.evaluate(() => { const s = sess(); s.sims = { ...s.sims, _p_cop: { n: 1, t: Date.now() + 9, last: [8, 8], best: [8, 8] } }; go('home'); }); assert.match(await p.innerText('#asgBox'), /done/);
  assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await c.close();
});
test('forgotten PIN: a temporary PIN opens only the screen for a new one', async () => {
  const { c, p } = await open(); await c.unroute(CLOUD); const seen = [];
  await c.route(CLOUD, async (r) => {
    const u = r.request().url(), b = r.request().postDataJSON() || {}; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    const say = (status, j) => r.fulfill({ status, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(j) });
    if (u.endsWith('/login')) { seen.push(b); return b.new_pin ? say(200, { ok: true, token: 'act_x', user: { id: '1', phone: '0788000009', name: 'Test' } }) : say(403, { ok: false, error: 'new_pin_required', message: 'x' }); }
    if (u.endsWith('/sync')) return say(200, { ok: true, changes: [], cursor: 0, skipped: [] }); return say(404, { ok: false });
  });
  await p.evaluate(() => { S.onboarded = true; S.lang = 'en'; Cloud.signInGate(); }); await p.fill('#cgPhone', '0788000009'); await p.fill('#cgPin', '123456'); await p.click('#cgGo');
  await p.waitForSelector('#ngPin'); assert.equal(await p.evaluate(() => S.cloud), null, 'not signed in yet');
  await p.fill('#ngPin', '123456'); await p.fill('#ngPin2', '123456'); await p.click('#ngGo'); assert.match(await p.innerText('#ngErr'), /different/);
  await p.fill('#ngPin', '4321'); await p.fill('#ngPin2', '4321'); await p.click('#ngGo'); await p.waitForFunction(() => S.cloud && S.currentPhone === '0788000009');
  assert.deepEqual(seen.map((x) => [x.pin, x.new_pin]), [['123456', undefined], ['123456', '4321']]); assert.equal(await p.evaluate(() => accAuth('0788000009', '4321').then((x) => !!x)), true, 'the device knows the new PIN'); assert.deepEqual(p.problems, []); await c.close();
});
test('a report from an online account reaches the server; when that fails the email way is offered', async () => {
  const { c, p } = await signedUp(); await p.evaluate(() => { S.cloud = { phone: S.currentPhone, token: 'act_x', shadow: {}, localU: {}, user: {} }; const real = Cloud.call; window.sent = []; window.works = true; Cloud.call = (m, u, b) => (u === '/amg/rate' ? (window.sent.push(b), window.works ? Promise.resolve({ ok: true }) : Promise.reject(new Error('down'))) : real(m, u, b)); });
  await p.evaluate(() => signDetail('B.2a')); await p.click('.sg-d [data-do=report]'); assert.match(await p.innerText('.modal'), /EduSmart Consult staff with your account/); await p.fill('#rpNote', 'too small'); await p.click('#rpGo'); await p.waitForFunction(() => /Sent\. Thank you/.test(document.querySelector('.modal').innerText));
  const s = await p.evaluate(() => window.sent[0]); assert.equal(s.topic, 'content'); assert.match(s.text, /B\.2a.*too small/); assert.ok(!s.text.includes('0788000001')); await p.evaluate(() => { closeModal(); window.works = false; signDetail('B.2a'); });
  await p.click('.sg-d [data-do=report]'); await p.click('#rpGo'); await p.waitForSelector('.modal a[href^="mailto:"]'); assert.equal(await p.evaluate(() => S.reports.length), 2); assert.deepEqual(p.problems, []); await c.close();
});
test('home: the exam, then driving, come first; driving is one tap away in the bottom bar; what can wait is lower', async () => {
  const { c, p } = await signedUp({ viewport: { width: 360, height: 740 } }); await go(p, 'home'); const top = (q) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top, q);
  assert.ok(await top('.now [data-args*=exam]') < 740, 'the exam button is on the first screen'); assert.ok(await top('.home-drive') < await top('.pl-home') && await top('.pl-home') < await top('#ppNudge'));
  for (const l of ['rw', 'en', 'fr']) { await p.evaluate((x) => { S.lang = x; go('home'); }, l); assert.ok(await fits(p), l); assert.equal(await p.evaluate(() => [...document.querySelectorAll('.home-drive b, .home > .links b')].filter((e) => e.scrollWidth > e.clientWidth + 1).length), 0, l); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#tabs .tab > span:last-child')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getClientRects()[0].height > 20).map((e) => e.textContent)), [], l); }
  await p.evaluate(() => { S.lang = 'en'; go('home'); }); await p.click('#ppNudge [data-args*=hide]'); assert.equal(await p.innerText('#ppNudge'), '');
  await p.click('.home-drive .ac-kgl >> nth=0'); await p.waitForSelector('.km-now .btn'); assert.ok(await top('.km-now .btn') < 400); await go(p, 'home'); await p.click('.home-drive .ac-kgl >> nth=1'); await p.waitForFunction(() => Academy.at() === 'busanza');
  await p.click('#tabs .tab >> nth=1'); await p.waitForFunction(() => Academy.at() === 'home'); assert.equal(await p.getAttribute('#tabs .tab >> nth=1', 'aria-current'), 'page'); assert.deepEqual(p.problems, []); await c.close();
});

test('a phone held sideways shows the question with all its answers, in practice and in the exam', async () => {
  for (const [w, h] of [[844, 390], [667, 375]]) {
    const { c, p } = await signedUp({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const seen = (box) => p.evaluate((b) => { const bar = document.querySelector('#app.exam-active .q-actions') || document.getElementById('tabs'), end = bar.getBoundingClientRect().top, q = document.getElementById('qStem').getBoundingClientRect(), o = [...document.querySelectorAll(b + ' .opt')].map((e) => e.getBoundingClientRect()); return { top: q.top >= 0, beside: o[0].left >= q.right, all: o.every((r) => r.top >= 0 && r.bottom <= end) }; }, box);
    // the question with the longest answers, in Kinyarwanda: a random one would fit on some days only
    await p.evaluate(() => { window.longest = () => { const len = (q) => q.options.reduce((n, o) => n + o.rw.length, 0); return DB.questions.filter((x) => !x.media).sort((a, b) => len(b) - len(a)); }; });
    await p.evaluate(() => { go('practice'); S.lang = 'rw'; PR.queue = longest().slice(0, 5); PR.i = 0; renderPractice(); }); assert.deepEqual(await seen('#prOpts'), { top: true, beside: true, all: true }, 'practice ' + w); assert.ok(await fits(p));
    await go(p, 'exam'); await p.click('#exStart'); await p.waitForSelector('#exOpts'); await p.evaluate(() => { EX.qs[0].q = longest()[0]; EX.qs[0].opts = EX.qs[0].q.options; renderExam(); }); assert.deepEqual(await seen('#exOpts'), { top: true, beside: true, all: true }, 'exam ' + w); assert.equal(await p.evaluate(() => view().scrollTop), 0); await c.close();
  }
});
test('a long wait for the server is explained, and the words of a finished wait are left alone', async () => {
  const { c, p } = await signedUp(); await p.evaluate(() => { const a = document.createElement('div'), b = document.createElement('div'); a.id = 'wA'; b.id = 'wB'; document.body.append(a, b); gateWait('wA', 'Please wait...'); gateWait('wB', 'Please wait...'); gateErr('wB', 'Wrong PIN'); });
  await p.waitForFunction(() => /can take a minute/.test(document.getElementById('wA').textContent), null, { timeout: 9000 }); assert.equal(await p.textContent('#wB'), 'Wrong PIN'); await c.close();
});
test('after an exam: the missed questions again in one tap, the topic that cost most, and what the learner chose', async () => {
  const { c, p } = await signedUp({ viewport: { width: 390, height: 844 } }); await go(p, 'exam'); await p.click('#exStart');
  const miss = await p.evaluate(() => { EX.qs.forEach((it, i) => { const ok = it.q.options.find((o) => o.correct).id; it.pick = i < 5 ? (i ? it.q.options.find((o) => !o.correct).id : null) : ok; }); const ids = EX.qs.slice(0, 5).map((it) => it.q.id); submitExam(); return ids; });
  assert.match(await p.innerText('.result-hero h1'), /15 \/ 20/); assert.equal(await p.locator('.wrong-ans').count(), 5); assert.match(await p.innerText('.wrong-ans >> nth=0'), /Not answered/); assert.equal(await p.locator('.law-fold[open]').count(), 0); assert.ok(await fits(p));
  const top = await p.evaluate((ids) => { const n = {}; ids.forEach((i) => { const k = DB.questions.find((q) => q.id === i).category; n[k] = (n[k] || 0) + 1; }); return Object.keys(n).filter((k) => n[k] === Math.max(...Object.values(n))).map(catLabel); }, miss); const said = await p.innerText('.rs-next > p b'); assert.ok(top.includes(said), said);
  await p.click('.rs-next [data-do=redoMissed]'); assert.deepEqual((await p.evaluate(() => PR.queue.map((q) => q.id))).sort(), miss.slice().sort()); assert.ok(await p.isVisible('#prOpts'));
  await go(p, 'exam'); await p.click('#exStart'); await p.evaluate(() => { EX.qs.forEach((it) => { it.pick = it.q.options.find((o) => o.correct).id; }); submitExam(); }); assert.equal(await p.locator('.rs-next').count(), 0); await c.close();
});
test('signs are listed with their meaning, and the long list of answers keeps the articles folded', async () => {
  const { c, p } = await signedUp({ viewport: { width: 360, height: 740 } }); await go(p, 'signs'); const n = await p.evaluate(() => DB.signs.length); assert.equal(await p.locator('.sign-card p').count(), n); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.sign-card p')].every((e, i) => e.textContent.trim().length > 5 && e.scrollWidth <= e.clientWidth + 1))); assert.ok(await fits(p));
  await go(p, 'study'); assert.ok(await p.locator('.law-fold').count() > 5); assert.equal(await p.locator('.law-fold[open]').count(), 0); await p.click('.law-fold summary >> nth=0'); assert.match(await p.innerText('.law-fold[open] .law-ref'), /Article \d+/); await c.close();
});
test('the page asks for a few files only, so that the first visit is quick', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'amategeko/index.html'), 'utf8'); assert.equal((html.match(/<script /g) || []).length, 1); assert.equal((html.match(/rel="stylesheet"/g) || []).length, 1); assert.doesNotMatch(html, /appicon/);
});
