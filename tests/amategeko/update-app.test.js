/* The first visit after an update: the old version is still kept on the device while the new page opens. Needs Playwright. */
const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', svg: 'image/svg+xml' };
const NOW = /var VERSION = '(\w+)'/.exec(fs.readFileSync(path.join(ROOT, 'amategeko/sw.js'), 'utf8'))[1];
let srv, U, browser, old = true, slow = 0;
/* an older version made from this one: another build id, texts without the short notes and kept without a build id */
function was(p, b) {
  if (/amategeko\/(index\.html|sw\.js)$/.test(p)) return b.toString().split(NOW).join('0123456789').replace(/(data\/[\w-]+\.json)\?v=\w+/g, '$1').replace(/amg-assets-\w+/g, 'amg-assets-old');
  if (/plates-own\.webp$/.test(p)) return Buffer.from('old');
  if (/data\/academy\.json$/.test(p)) { const j = JSON.parse(b); delete j.short; return JSON.stringify(j); }
  return b;
}
test.before(async () => {
  srv = http.createServer((q, r) => {
    let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } const x = old ? was(p, b) : b; setTimeout(() => { r.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': p.endsWith('.webp') ? 'max-age=604800' : 'no-cache' }); r.end(x); }, !old && p.endsWith('sw.js') ? slow : 0); });
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); U = `http://127.0.0.1:${srv.address().port}/amategeko/`; browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
});
test.after(async () => { await browser.close(); srv.closeAllConnections(); srv.close(); });
async function visited() {
  old = true; const c = await browser.newContext({ viewport: { width: 900, height: 700 } }), p = await c.newPage(); p.bad = []; p.on('pageerror', (e) => p.bad.push(String(e)));
  await c.route('https://smart-school-cloud-sync-y8bj.onrender.com/**', (r) => r.abort());
  await p.goto(U); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await p.evaluate(async () => { for (let i = 0; i < 100; i++) { const k = await caches.keys(); if (k.some((x) => /0123456789/.test(x))) return; await new Promise((ok) => setTimeout(ok, 100)); } });
  old = false; return { c, p };
}
const build = (p) => p.evaluate(() => /v=(\w+)/.exec(document.querySelector('script[src*="web-shim"]').src)[1]);

test('the page of the new version gets the texts of the new version, also beside the old files', async () => {
  slow = 60000; const { c, p } = await visited();
  try { await p.reload(); assert.equal(await build(p), NOW); assert.ok(await p.evaluate(() => navigator.serviceWorker.controller));
    const r = await p.evaluate(async () => [!!(await (await fetch('data/academy.json')).json()).short, !!(await (await fetch(AMG_DATA('academy'))).json()).short]); assert.deepEqual(r, [false, true]); assert.deepEqual(p.bad, []); } finally { slow = 0; await c.close(); }
});
test('after an update an untouched page opens again by itself, once', async () => {
  slow = 1500; const { c, p } = await visited(); let n = 0; p.on('framenavigated', () => n++);
  try { await p.reload(); await p.waitForTimeout(9000); assert.equal(n, 2); assert.equal(await build(p), NOW); assert.ok((await p.evaluate(() => caches.keys())).some((k) => k.includes(NOW))); assert.deepEqual(p.bad, []); } finally { slow = 0; await c.close(); }
});
test('a page in use is left alone', async () => {
  slow = 1500; const { c, p } = await visited(); let n = 0; p.on('framenavigated', () => n++);
  try { await p.reload(); await p.mouse.click(5, 5); await p.waitForTimeout(9000); assert.equal(n, 1); assert.ok((await p.evaluate(() => caches.keys())).some((k) => k.includes(NOW))); } finally { slow = 0; await c.close(); }
});
test('pictures come new with the new version, although the browser may keep the old ones for a week', async () => {
  const { c, p } = await visited(), get = () => p.evaluate(async () => (await (await fetch('assets/models/plates-own.webp')).arrayBuffer()).byteLength);
  try {
    old = true; assert.equal(await get(), 3); old = false; await p.reload(); for (let i = 0; i < 100; i++) { if (await p.evaluate(async (v) => { const k = await caches.keys(); return k.includes('amg-core-' + v) && !k.some((x) => /0123456789|assets-old/.test(x)); }, NOW).catch(() => false)) break; await new Promise((ok) => setTimeout(ok, 150)); }
    await p.waitForTimeout(400); assert.ok(await get() > 1000);
  } finally { old = true; await c.close(); }
});
