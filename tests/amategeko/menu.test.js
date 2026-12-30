/* The menu that hides itself, and the bars that step aside while reading. */
const test = require('node:test'), assert = require('node:assert/strict'), { signedUp, go, fits } = require('./_app.js');
const width = (p) => p.evaluate(() => document.querySelector('.sidebar').offsetWidth), main = (p) => p.evaluate(() => document.querySelector('.main').offsetWidth);
test('computer: a strip of icons, opens under the mouse over the page, closes again, and can be kept open', async () => {
  const { c, p } = await signedUp({ viewport: { width: 1280, height: 720 }, hasTouch: false }); await p.mouse.move(700, 400); await p.waitForTimeout(500); assert.equal(await width(p), 68); const m = await main(p); assert.equal(m, 1212);
  await p.mouse.move(20, 300); await p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 252); assert.equal(await main(p), m, 'the page does not move');
  await p.click('#nav .navitem:nth-of-type(3)'); assert.equal(await p.evaluate(() => current), 'academy'); await p.mouse.move(700, 400); await p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 68);
  await p.focus('#nav .navitem'); await p.keyboard.press('Tab'); await p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 252); await p.keyboard.press('Escape'); await p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 68);
  await p.click('#navBtn'); await p.waitForFunction(() => document.querySelector('.main').offsetWidth === 1028); await p.reload(); await p.waitForFunction(() => document.querySelector('.sidebar')?.offsetWidth === 252 && !document.body.classList.contains('nav-auto')); assert.deepEqual(p.problems, []); await c.close();
});
test('tablet by touch: the button opens the menu, a touch beside it closes it, a choice closes it', async () => {
  const { c, p } = await signedUp({ viewport: { width: 1024, height: 768 }, isMobile: true }); const open = () => p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 252), shut = () => p.waitForFunction(() => document.querySelector('.sidebar').offsetWidth === 68);
  const menu = async () => { const b = await p.locator('#navBtn').boundingBox(); await p.touchscreen.tap(b.x + 22, b.y + 22); };   // tap() would look for the button under the open menu
  await menu(); await open(); await p.waitForTimeout(500); await open(); await p.touchscreen.tap(800, 500); await shut(); await p.evaluate(() => go('home')); await menu(); await open(); await p.tap('#nav .navitem:nth-of-type(2)'); await shut(); assert.equal(await p.evaluate(() => current), 'play'); assert.deepEqual(p.problems, []); await c.close();
});
test('phone: reading down hides both bars, going up or opening a page brings them back; the page still fits', async () => {
  for (const v of [[360, 640], [844, 390]]) {
    const { c, p } = await signedUp({ viewport: { width: v[0], height: v[1] }, isMobile: true }); await go(p, 'signs'); await p.waitForTimeout(400); const h = () => p.evaluate(() => document.getElementById('view').clientHeight), off = () => p.evaluate(() => document.body.classList.contains('bars-off')), to = (y) => p.evaluate((n) => { document.getElementById('view').scrollTop += n; }, y), a = await h();
    await to(60); await p.waitForTimeout(50); assert.equal(await off(), false); await to(200); await p.waitForFunction((x) => document.getElementById('view').clientHeight >= x + 100, a); assert.ok(await fits(p)); await p.waitForTimeout(350); await to(-40); await p.waitForFunction((x) => document.getElementById('view').clientHeight === x, a);
    await p.waitForTimeout(350); await to(300); await p.waitForFunction(() => document.body.classList.contains('bars-off')); await go(p, 'glossary'); assert.equal(await off(), false); assert.deepEqual(p.problems, []); await c.close();
  }
});
