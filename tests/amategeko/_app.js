/* Shared by the academy tests. Opens the real app in Chromium. Needs Playwright (npm i playwright). Uses the free sample content; the cloud server is not contacted. */
const test = require('node:test'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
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

async function open({ unapproved, ...o } = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', hasTouch: true, ...o });
  await c.route(CLOUD, (r) => r.abort());
  if (unapproved) await c.route('**/data/voice.json*', (r) => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'amategeko/data/voice.json'), 'utf8')); j.voices.forEach((v) => { v.checked = false; }); return r.fulfill({ json: j }); });   // as if nobody had approved a voice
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
module.exports = { open, signedUp, go, fits, offline: (x) => { online = !x; if (x) srv.closeAllConnections(); }, page: () => browser.newContext({ viewport: { width: 390, height: 800 } }).then(async (c) => { const p = await c.newPage(); await p.goto(U); return { c, p }; }) };
