/* The driving academy in the real app: pages, the cockpit by keys and by finger, the examination, teachers, no internet, no WebGL. */
const test = require('node:test'), assert = require('node:assert/strict'), { signedUp, go, fits, offline, page } = require('./_app.js');
const A = (p, ...a) => p.evaluate((x) => { Academy.act(...x); }, a);
const ready = async (p) => { await go(p, 'academy'); await p.waitForFunction(() => Academy.ready()); };
const drive = async (p, cat, id, mode = 'free') => { await A(p, 'cat', cat); await A(p, 'drive', id, mode); await p.waitForSelector('#acad .ac-wheel, #acad canvas'); await p.waitForFunction(() => Academy.probe() && !Academy.probe().d.load, null, { timeout: 40000 }); };
const st = (p) => p.evaluate(() => { const s = Academy.probe().r.s; return { v: s.v, gear: s.gear, on: s.on, steer: s.steer, gas: s.gas, x: s.x, left: s.left }; });

test('pages in three languages: no stray text, no sideways scrolling, the disclaimer is there', async () => {
  const { c, p } = await signedUp(); await ready(p);
  for (const l of ['rw', 'en', 'fr']) { await p.evaluate((x) => { S.lang = x; }, l); for (const a of [['page', 'home'], ['page', 'learn'], ['page', 'busanza'], ['page', 'road'], ['open', 'part', 'slope'], ['open', 'part', 'zigzag'], ['open', 'ex', 'bite'], ['open', 'ex', 'ctrl'], ['test', 'know']]) for (const cat of ['A', 'BA']) {
    await A(p, 'cat', cat); await A(p, ...a); const t = await p.innerText('#view'); assert.ok(t.length > 80 && !/undefined|\[object|NaN|null/.test(t), l + a); assert.ok(await fits(p), 'too wide: ' + l + a); } }
  assert.deepEqual(p.problems, []); await c.close();
});
test('automatic car by keyboard: D only with the brake, gas moves it, the wheel turns it, four views', async () => {
  const { c, p } = await signedUp(); await ready(p); await drive(p, 'BA', 'bends');
  await p.keyboard.press('1'); assert.equal((await st(p)).gear, 'P', 'D without the brake'); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(250); await p.keyboard.press('1'); await p.keyboard.up('ArrowDown'); assert.equal((await st(p)).gear, 'D');
  const a = await st(p); await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => Academy.probe().r.s.v > 1.2); await p.keyboard.up('ArrowUp'); assert.ok((await st(p)).x > a.x);
  await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => Academy.probe().r.s.steer > 0.05); await p.keyboard.up('ArrowRight');
  const cams = new Set(); for (let i = 0; i < 4; i++) { cams.add(await p.evaluate(() => Academy.probe().g.cam)); await p.keyboard.press('v'); await p.waitForTimeout(60); } assert.equal(cams.size, 4); assert.deepEqual(p.problems, []); await c.close();
});
test('manual car: letting the clutch go stalls it and the reason is told; it starts again', async () => {
  const { c, p } = await signedUp(); await ready(p); await drive(p, 'B', 'bite'); await p.keyboard.press('1'); assert.equal((await st(p)).gear, 1);
  await p.evaluate(() => { Academy.probe().d.in.clutch = 0; }); await p.waitForFunction(() => !Academy.probe().r.s.on); assert.match(await p.innerText('.ac-toast'), /stalled/); await c.close();
});
test('touch: the steering wheel follows the finger and the indicator button works; nothing is cut off on small or sideways phones', async () => {
  for (const v of [[360, 640], [390, 844], [667, 375]]) {
    const { c, p } = await signedUp({ viewport: { width: v[0], height: v[1] } }); await ready(p); await drive(p, 'BA', 'bends');
    const w = await p.locator('.ac-wheel').boundingBox(), x = w.x + w.width / 2, y = w.y + w.height / 2, r = w.width * 0.35; await p.mouse.move(x, y - r); await p.mouse.down(); for (let k = 1; k <= 9; k++) await p.mouse.move(x + r * Math.sin(k / 6), y - r * Math.cos(k / 6)); await p.waitForFunction(() => Academy.probe().r.s.steer > 0.05); await p.mouse.up();
    await p.click('.ac-tools [data-c=left]'); assert.equal((await st(p)).left, true);
    const out = await p.evaluate(() => [...document.querySelectorAll('#acad button, #acad .ac-ped, #acad .ac-wheel')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && getComputedStyle(e).visibility !== 'hidden' && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || q.top < -1); }).map((e) => e.className + e.dataset.c)); assert.deepEqual(out, [], String(v)); assert.deepEqual(p.problems, []); await c.close();
  }
});
const exam = (p, cat) => p.evaluate(async (cat) => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms)), q = (k) => document.querySelector(k); Academy.act('cat', cat); Academy.act('exam'); await w(200);
  for (const k of ['seat', 'mirror', 'belt', 'engine', 'look', 'finger', 'horn']) { const b = q('.ac-prep [data-p="' + k + '"]'); if (b) { if (k === 'engine') Academy.probe().d.in.clutch = 1; b.click(); await w(40); } }
  let seen = [], pl, of; for (const t0 = Date.now(); Date.now() - t0 < 60000;) { const a = Academy.probe(); if (!a) break; const D = a.d;
    if (!q('.ac-over').hidden) { seen.push(D.id); const b = q('.ac-over [data-o=next]'); if (!b) break; b.click(); await w(20); continue; }
    if (D.sec) { D.r.s.brake = 1; D.in.brake = 1; D.in.clutch = 1; await w(300); if (!D.r.s.hand && cat !== 'A') q('.ac-tools [data-c=hand]').click(); if (D.r.s.on) q('.ac-tools [data-c=engine]').click(); await w(150); continue; }
    if (of !== D.r) { of = D.r; pl = Vehicle.Pilot(of, Math.abs(of.s.v) > 0.5); seen.push(D.link == null ? D.id : 'way'); }
    for (let i = 0; i < 300 && !D.r.done; i++) { pl.step(1 / 60); Vehicle.tick(D.r, 1 / 60); D.in.clutch = D.r.s.clutch; D.in.gas = 0; D.in.brake = D.r.s.brake; } await w(25); }
  await w(1700); return seen;
}, cat);
for (const cat of ['A', 'B', 'BA']) test('the whole examination, one part after the other, to the report: ' + cat, async () => {
  const { c, p } = await signedUp(); await ready(p); await exam(p, cat); const t = await p.innerText('#view'); assert.match(t, /100%/); assert.match(t, /training score.*not a police mark/s); assert.ok(await fits(p));
  const b = await p.evaluate(() => sess().sims); assert.deepEqual(b._d_t_busanza.last, [100, 100]); assert.equal(Object.keys(b).filter((k) => k.startsWith(`_d_${cat}_`)).length, cat === 'A' ? 4 : 9);
  assert.ok(await p.evaluate(() => { return Object.keys(sess().sims).every((k) => /^\w{1,30}$/.test(k)); }), 'names a backup accepts'); assert.deepEqual(p.problems, []); await c.close();
});
/* the whole examination again, with chosen mistakes slipped into one part */
const examWith = async (ids, at) => {
  const { c, p } = await signedUp(); await ready(p); await p.evaluate(([ids, at]) => { const t = Vehicle.tick; Vehicle.tick = (r, dt) => { if (r.c.id === at && !r.slip) { r.slip = 1; ids.forEach((i) => r.fault(i)); } return t(r, dt); }; window.SAID = []; new MutationObserver(() => { const b = document.querySelector('.ac-over:not([hidden])'); if (b) SAID.push(b.innerText); const o = document.querySelector('.ac-toast'); if (o && o.textContent) SAID.push('toast:' + o.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }, [ids, at]);
  await exam(p, 'BA'); const r = { t: await p.innerText('#view'), said: await p.evaluate(() => SAID.join('\n')), last: await p.evaluate(() => sess().sims._d_t_busanza.last) }; assert.deepEqual(p.problems, []); await c.close(); return r;
};
test('examination, pass mark 80 as in the booklet: four mistakes that take marks off are still a pass, and nothing is said before the report', async () => {
  const r = await examWith(['zigzag.line', 'zigzag.late', 'c.speed', 'c.belt'], 'zigzag'); assert.match(r.t, /You passed the practice examination/); assert.deepEqual(r.last, [80, 100]); assert.doesNotMatch(r.said, /toast:|continuous line|Marks taken off|Work on|again/i);
});
test('examination: below 80 is not a pass', async () => {
  const r = await examWith(['zigzag.line', 'zigzag.late', 'c.speed', 'c.belt', 'c.stall'], 'zigzag'); assert.match(r.t, /did not pass/); assert.match(r.t, /at least 80 out of 100/); assert.deepEqual(r.last, [75, 100]);
});
test('examination: training advice alone is still a pass with 100%', async () => {
  const r = await examWith(['t.seat'], 'zigzag'); assert.match(r.t, /You passed the practice examination/); assert.deepEqual(r.last, [100, 100]);
});
test('without WebGL the ground is drawn from above and the car still drives', async () => {
  const { c, p } = await signedUp(); await ready(p); await p.evaluate(() => { Ground3D.off = true; }); await drive(p, 'BA', 'bends'); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(250); await p.keyboard.press('1'); await p.keyboard.up('ArrowDown'); await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => Academy.probe().r.s.v > 1); await p.keyboard.up('ArrowUp');
  assert.ok(await p.evaluate(() => { const k = document.querySelector('#acad canvas'), d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data, s = new Set(); for (let i = 0; i < d.length; i += 97 * 4) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size > 2; }), 'an empty picture'); assert.deepEqual(p.problems, []); await c.close();
});
test('a teacher gives a driving test; the learner opens it from home; it is found by search', async () => {
  const { c, p } = await signedUp(); await ready(p); const PH = '0788000001';
  await p.evaluate((x) => { S.role = 'owner'; go('dashboard'); candidateDetail(x); }, PH); await p.click('.asg-d:has(#asgDrive) summary'); await p.check('#asgDrive [value=_d_B_slope]'); await p.click('[data-do=assignDrill]'); assert.deepEqual(await p.evaluate((x) => S.progress[x].assignment.sims, PH), ['_d_B_slope']);
  await p.evaluate(() => { S.role = 'candidate'; go('home'); }); await p.click('#asgBox [data-do=academy]'); assert.equal(await p.evaluate(() => current), 'academy'); assert.match(await p.innerText('#view'), /slope/i);
  await go(p, 'search'); await p.fill('#srQ', 'zigzag'); await p.waitForSelector('#srRes [data-do=academy]'); assert.deepEqual(p.problems, []); await c.close();
});
test('the ground opens and drives without internet', async () => {
  const { c, p } = await page(); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller && document.getElementById('gate'));
  await p.evaluate(async () => { S.onboarded = true; await accRegister('0788000001', 'Off', '1234'); S.currentPhone = '0788000001'; await persist(); enterApp(); }); offline(true);
  try { await p.reload(); await p.waitForFunction(() => typeof DB !== 'undefined' && DB.questions.length && !document.getElementById('gate')); await ready(p); await drive(p, 'B', 'zigzag', 'demo'); await p.waitForFunction(() => Academy.probe().r.t > 1); } finally { offline(false); } await c.close();
});
test('every demonstration starts and runs, in 3D and from above, with no error', async () => {
  const { c, p } = await signedUp(); await ready(p);
  for (const [cat, id] of [['B', 'start'], ['B', 'round'], ['BA', 'round'], ['C', 'round'], ['B', 'parallel'], ['BA', 'tpark'], ['B', 'gears'], ['B', 'brake'], ['A', 'eight'], ['A', 'mstop']]) { await drive(p, cat, id, 'demo'); await p.waitForFunction(() => Academy.probe().r.t > 0.6); await p.keyboard.press('v'); await p.waitForTimeout(200); assert.deepEqual(p.problems, [], cat + ' ' + id); await p.evaluate(() => { Academy.leave('x'); }); }
  await c.close();
});
/* real fingers, several at once, as on a phone */
const hand = async (c, p) => {
  const cdp = await c.newCDPSession(p), at = {}, send = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map((k) => ({ x: at[k][0], y: at[k][1], id: +k })) });
  const mid = async (sel, dy = 0.5) => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height * dy]; };
  return { down: async (id, sel, dy) => { at[id] = await mid(sel, dy); await send('touchStart', Object.keys(at)); await p.waitForTimeout(120); }, up: async (id) => { await send('touchEnd', [id]); delete at[id]; await p.waitForTimeout(120); } };
};
test('two fingers: the brake is held and P, R, N, D and the switches answer to the other finger; without the brake D stays closed', async () => {
  for (const v of [[360, 640], [390, 844], [667, 375]]) {
    const { c, p } = await signedUp({ viewport: { width: v[0], height: v[1] }, isMobile: true }); await ready(p); await drive(p, 'BA', 'creep'); const h = await hand(c, p), tap = async (sel) => { await h.down(2, sel); await h.up(2); };
    await tap('[data-g=D]'); assert.equal((await st(p)).gear, 'P', 'D without the brake'); assert.match(await p.innerText('.ac-toast'), /brake/i);
    await h.down(1, '.ac-ped.is-brake', 0.93); for (const g of ['D', 'N', 'R', 'P', 'D']) { await tap('[data-g=' + g + ']'); assert.equal((await st(p)).gear, g, v + ' ' + g); }
    await tap('.ac-tools [data-c=left]'); assert.equal((await st(p)).left, true, 'one touch counts once'); await h.up(1);
    await p.waitForFunction(() => Academy.probe().r.s.v > 0.5); assert.deepEqual(p.problems, []); await c.close();
  }
});
test('one finger: brake, then D within two seconds; later the brake is needed again; gas lets it go at once', async () => {
  const { c, p } = await signedUp({ isMobile: true }); await ready(p); await drive(p, 'BA', 'creep'); const h = await hand(c, p), tap = async (sel) => { await h.down(1, sel); await h.up(1); };
  await tap('.ac-ped.is-brake'); await p.waitForFunction(() => !Academy.probe().d.in.brake); await tap('[data-g=D]'); assert.equal((await st(p)).gear, 'P');
  await tap('.ac-ped.is-brake'); await tap('[data-g=D]'); assert.equal((await st(p)).gear, 'D'); await h.down(1, '.ac-ped.is-gas'); assert.equal(await p.evaluate(() => Academy.probe().d.in.brake), 0); await h.up(1);
  await tap('.ac-tools [data-c=left]'); assert.equal((await st(p)).left, true, 'one touch counts once'); assert.deepEqual(p.problems, []); await c.close();
});
test('an automatic, seen from the seat: a finger held on the gas keeps the gas and the car drives on', async () => {
  const { c, p } = await signedUp({ isMobile: true }); await ready(p); await drive(p, 'BA', 'creep'); const h = await hand(c, p);
  await p.waitForFunction(() => Academy.probe().g.has().cockpit && Academy.probe().g.cam === 'driver', null, { timeout: 40000 });
  await h.down(1, '.ac-ped.is-brake'); await h.up(1); await h.down(1, '[data-g=D]'); await h.up(1); await h.down(1, '.ac-ped.is-gas', 0.3);
  await p.waitForFunction(() => Academy.probe().r.s.v > 2, null, { timeout: 20000 }); const s = await st(p); assert.ok(s.gas > 0.4, 'gas ' + s.gas); await h.up(1);
  await p.waitForFunction(() => Academy.probe().r.s.gas === 0); assert.deepEqual(p.problems, []); await c.close();
});
test('two fingers in the manual car: the clutch is held and the gears answer', async () => {
  const { c, p } = await signedUp({ isMobile: true }); await ready(p); await drive(p, 'B', 'shift'); const h = await hand(c, p);
  await h.down(1, '.ac-ped.is-clutch', 0.1); for (const g of [1, 2, 0, 1]) { await h.down(2, '[data-g="' + g + '"]'); await h.up(2); assert.equal((await st(p)).gear, g); } await h.up(1); assert.deepEqual(p.problems, []); await c.close();
});
for (const cat of ['A', 'B', 'BA', 'C', 'D', 'D1']) test('every button of every page has something to do, no page fails: ' + cat, async () => {
  const { c, p } = await signedUp(); await ready(p); const seen = await p.evaluate(async (cat) => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms)), V = () => document.getElementById('view'), T = [], bad = []; window.addEventListener('error', (e) => bad.push(e.message));
    const say = Academy.act, L = [['page', 'home'], ['page', 'learn'], ['page', 'busanza']]; Academy.act('cat', cat);
      Academy.list().map((x) => x.id.slice(3).split('_')).filter((q) => q[0] === cat).forEach((q) => L.push(['open', Vehicle.part(q[1]) ? 'part' : 'ex', q[1]]));
      for (const a of L) { say(...a); const n = V().querySelectorAll('[data-do=academy]').length; for (let i = 0; i < n; i++) { say('cat', cat); say(...a); const b = V().querySelectorAll('[data-do=academy]')[i]; if (!b) continue; const was = bad.length; b.click(); await w(0); Academy.leave('academy'); const m = document.querySelector('.modal-close'); if (m) m.click(); T.push(cat + a + b.dataset.args); if (bad.length > was) bad.push('at ' + cat + ' ' + a + ' ' + b.dataset.args); if (V().innerText.length < 60) bad.push('empty: ' + cat + a + b.dataset.args); } }
    return { n: T.length, bad }; }, cat);
  assert.deepEqual(seen.bad.slice(0, 6), []); assert.ok(seen.n > 20, String(seen.n)); assert.deepEqual(p.problems, []); await c.close();
});
test('Back works on every page', async () => {
  const { c, p } = await signedUp(); await ready(p);
  await A(p, 'open', 'ex', 'shift'); await p.click('.ac-head button'); assert.match(await p.innerText('#view h1'), /Learn to drive/); await p.click('.ac-head button'); assert.equal(await p.locator('.ac-head button').count(), 0); assert.deepEqual(p.problems, []); await c.close();
});
const view_ = (p) => p.evaluate(() => { const g = Academy.probe().g; return { yaw: g.yaw, pitch: g.pitch, near: g.near, zoom: g.zoom, cam: g.cam }; });
test('looking: up and down, the mouse wheel, two fingers, reset, ten views, the view that follows the situation', async () => {
  const { c, p } = await signedUp({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }); await ready(p); await drive(p, 'BA', 'bends');
  await p.click('[data-x=cam]'); assert.equal(await p.locator('.ac-views button').count(), 11); await p.click('.ac-views [data-v=driver]'); assert.equal((await view_(p)).cam, 'driver');
  const cdp = await c.newCDPSession(p), t = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map((q, i) => ({ x: q[0], y: q[1], id: i + 1 })) });
  await t('touchStart', [[200, 180]]); await t('touchMove', [[200, 210]]); await t('touchMove', [[200, 270]]); await p.waitForTimeout(100); const up = await view_(p); assert.ok(up.pitch > 0.1 && Math.abs(up.yaw) < 0.05, JSON.stringify(up)); await t('touchEnd', []); assert.equal((await view_(p)).pitch, 0, 'the head comes back');
  await t('touchStart', [[170, 200]]); await t('touchStart', [[170, 200], [220, 200]]); await t('touchMove', [[150, 200], [240, 200]]); await t('touchMove', [[130, 200], [260, 200]]); await p.waitForTimeout(100); await t('touchEnd', []); const z = await view_(p); assert.ok(z.near < 0.8 && z.yaw === 0, JSON.stringify(z));
  await p.locator('[data-x=reset]').tap(); assert.equal((await view_(p)).near, 1); await p.waitForFunction(() => !document.querySelector('[data-x=reset]').getBoundingClientRect().width);
  await p.mouse.move(200, 200); await p.mouse.wheel(0, 200); assert.ok((await view_(p)).near > 1); await p.keyboard.press('0'); assert.equal((await view_(p)).near, 1);
  const cams = new Set(); for (let i = 0; i < 10; i++) { cams.add((await view_(p)).cam); await p.keyboard.press('v'); await p.waitForTimeout(40); } assert.deepEqual([...cams], ['driver', 'chase', 'top', 'side', 'hood', 'tail', 'front', 'profile', 'high', 'plan']);
  const was = await st(p); await p.click('[data-x=cam]'); await p.click('.ac-views [data-v=auto]'); await p.waitForFunction(() => Academy.probe().g.cam === 'high'); const is = await st(p); assert.equal(is.x, was.x, 'a change of view does not move the vehicle'); assert.equal(is.gear, was.gear); await p.click('[data-x=cam]'); await p.click('.ac-views [data-v=driver]');
  await p.keyboard.down(','); assert.ok((await view_(p)).yaw < -1); await p.keyboard.up(','); assert.equal((await view_(p)).yaw, 0); assert.deepEqual(p.problems, []); await c.close();
});
test('in the examination only the driver sees: no outside view, by button or by key', async () => {
  const { c, p } = await signedUp(); await ready(p); await A(p, 'cat', 'BA'); await A(p, 'exam'); await p.waitForSelector('#acad'); assert.ok(await p.evaluate(() => { const r = document.querySelector('[data-x=pause]').getBoundingClientRect(); return !!document.elementFromPoint(r.x + 8, r.y + 22).closest('[data-x=pause]'); }), 'the pause button is free'); assert.equal(await p.locator('[data-x=cam]').isVisible(), false); for (let i = 0; i < 3; i++) { await p.keyboard.press('v'); assert.equal((await view_(p)).cam, 'driver'); } assert.deepEqual(p.problems, []); await c.close();
});
test('motorcycle: front and rear brake by finger, by key, and both on the seam; everything fits', async () => {
  for (const v of [[360, 640], [390, 844], [667, 375]]) {
    const { c, p } = await signedUp({ viewport: { width: v[0], height: v[1] } }); await ready(p); await drive(p, 'A', 'mzig'); const s = () => p.evaluate(() => { const s = Academy.probe().r.s; return [s.front, s.rear, s.brake]; });
    const f = await p.locator('.ac-ped.is-front').boundingBox(), r = await p.locator('.ac-ped.is-rear').boundingBox(), y = f.y + 20; assert.ok(f.width >= 44 && r.width >= 44);
    const hold = async (x) => { await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(120); const q = await s(); await p.mouse.up(); await p.waitForTimeout(120); return q; };
    let q = await hold(f.x + 12); assert.ok(q[0] > 0.8 && q[1] === 0, 'front ' + q); q = await hold(r.x + r.width - 12); assert.ok(q[0] === 0 && q[1] > 0.8, 'rear ' + q); q = await hold(f.x + f.width - 2); assert.ok(q[0] > 0.8 && q[1] > 0.8 && q[2] > 0.9, 'both ' + q); assert.deepEqual(await s(), [0, 0, 0]);
    await p.keyboard.down('g'); await p.waitForFunction(() => Academy.probe().r.s.rear > 0.5); assert.equal((await s())[0], 0); await p.keyboard.up('g');
    const out = await p.evaluate(() => [...document.querySelectorAll('#acad button, #acad .ac-ped')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && getComputedStyle(e).visibility !== 'hidden' && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || q.top < -1); }).length); assert.equal(out, 0); assert.deepEqual(p.problems, []); await c.close();
  }
});
test('the plan on the page, the whole way as practice with the small map, and the whole drive again after the examination', async () => {
  const { c, p } = await signedUp({ viewport: { width: 390, height: 844 } }); await ready(p); await A(p, 'page', 'busanza');
  const ink = (q) => p.evaluate((q) => { const e = document.querySelector(q), d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return s.size; }, q);
  for (const cat of ['A', 'B', 'D1']) { await A(p, 'cat', cat); assert.ok(await ink('[data-ac-plan]') > 12, cat); assert.equal(await p.locator('.ac-steps li').count(), cat === 'A' ? 4 : 9); assert.ok(await fits(p)); }
  await A(p, 'cat', 'B'); await A(p, 'route'); await p.waitForSelector('#acad .ac-map canvas'); assert.ok(await ink('.ac-map canvas') > 12); assert.ok(await p.evaluate(() => Academy.probe().d.full && Academy.probe().d.list.length === 9));
  await p.click('.ac-map'); assert.ok(await p.evaluate(() => document.querySelector('.ac-map').getBoundingClientRect().width > innerWidth * 0.8)); await p.click('.ac-map'); await p.evaluate(() => Academy.leave('x'));
  await exam(p, 'A'); await p.waitForSelector('.ac-rep'); await A(p, 'film'); await p.waitForSelector('.is-rep canvas'); const f = await p.evaluate(() => { const R = Academy.probe().d.rep.x.recs, g = R.map((a, i) => i ? Math.hypot(a[0] - R[i - 1][0], a[1] - R[i - 1][1]) : 0); return { n: R.length, t: R[R.length - 1][14], jump: Math.max(...g), back: R.some((a, i) => i && a[14] < R[i - 1][14] - 0.01) }; });
  assert.ok(f.n > 5, JSON.stringify(f)); assert.ok(!f.back, JSON.stringify(f)); assert.deepEqual(p.problems, []); await c.close();
});
