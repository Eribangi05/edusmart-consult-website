/* The voice in the real app. The voices of the device and the server are stand-ins: this proves what is asked for, when, and that it stops; not how it sounds. */
const test = require('node:test'), assert = require('node:assert/strict');
const { open, signedUp, go, fits } = require('./_app.js');
const fake = ({ names, ms }) => {
  const list = names.map(([name, lang]) => ({ name, lang, voiceURI: name, localService: true, default: false })); window.SAID = []; window.CANCEL = 0; let cur = null;
  const syn = new EventTarget(); Object.assign(syn, { getVoices: () => list, speak(u) { SAID.push({ t: u.text, v: u.voice && u.voice.name, l: u.lang, r: u.rate, p: u.pitch, vol: u.volume }); syn.speaking = true; cur = u; setTimeout(() => { if (cur !== u) return; cur = null; syn.speaking = false; if (u.onend) u.onend({}); }, ms); }, cancel() { CANCEL++; cur = null; syn.speaking = false; }, pause() { }, resume() { }, speaking: false, pending: false });
  Object.defineProperty(window, 'speechSynthesis', { value: syn, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
};
const DEVICE = [['Samantha', 'en-US'], ['Daniel', 'en-GB'], ['Thomas', 'fr-FR']];
async function app(names = DEVICE, ms = 60, o = {}) { const x = await signedUp(o); await x.p.evaluate(fake, { names, ms }); return x; }
const said = (p) => p.evaluate(() => SAID);
const how = (p, o) => p.evaluate((x) => Voice.say(x), o);

test('Kinyarwanda pages are not read by an English voice: the learner is told to read', async () => {
  const { c, p } = await app(DEVICE, 60, { unapproved: true }); await p.evaluate(() => { S.lang = 'rw'; }); await go(p, 'lessons'); await p.evaluate(() => openLesson(0)); await p.click('.ls-h .btn');
  await p.waitForSelector('#voiceBar.is-none'); assert.deepEqual(await said(p), []); assert.match(await p.innerText('#voiceBar .vb-t'), /Hitamo ijwi.*usome umwandiko/); assert.deepEqual(p.problems, []); await c.close();
});
test('English and French are read with a voice of that language, sentence by sentence', async () => {
  const { c, p } = await app(); await go(p, 'lessons'); await p.evaluate(() => openLesson(0)); await p.click('.ls-h .btn'); await p.waitForFunction(() => SAID.length > 2); const s = await said(p); assert.ok(s.every((x) => /^en/.test(x.l))); assert.ok(s.every((x) => x.t.length <= 200)); assert.ok(await p.isVisible('#voiceBar'));
  await p.evaluate(() => { Voice.stop(); SAID = []; S.lang = 'fr'; openLesson(0); }); await p.click('.ls-h .btn'); await p.waitForFunction(() => SAID.length); assert.equal((await said(p))[0].v, 'Thomas'); await c.close();
});
test('pause, go on, repeat, stop; a new text ends the old one; leaving the page is silent', async () => {
  const { c, p } = await app(DEVICE, 400); await p.evaluate(() => { window.R = []; VoiceView.read('One is here. Two is here. Three is here.').then((x) => R.push(x)); }); await p.waitForFunction(() => SAID.length === 1);
  await p.click('[data-vb=play]'); assert.equal(await p.evaluate(() => Voice.now().paused), true); await p.waitForTimeout(700); assert.equal((await said(p)).length, 1, 'silent while paused');
  await p.click('[data-vb=play]'); await p.waitForFunction(() => SAID.length === 2); assert.equal((await said(p))[1].t, 'One is here.', 'goes on with the sentence that was cut'); await p.waitForFunction(() => SAID.length === 3); await p.click('[data-vb=again]'); await p.waitForFunction(() => SAID.length === 4); assert.equal((await said(p))[3].t, 'Two is here.');
  await p.evaluate(() => { VoiceView.read('Another text.').then((x) => R.push(x)); }); await p.waitForFunction(() => R.length === 1); assert.equal(await p.evaluate(() => R[0]), 'cut'); await p.waitForFunction(() => SAID.at(-1).t === 'Another text.');
  await go(p, 'signs'); assert.equal(await p.evaluate(() => Voice.now()), null); const n = (await said(p)).length; await p.waitForTimeout(900); assert.equal((await said(p)).length, n); assert.equal(await p.isVisible('#voiceBar'), false); assert.deepEqual(p.problems, []); await c.close();
});
test('settings: samples, a voice for each language, speed, volume, kept after a reload; nothing plays by itself', async () => {
  const { c, p } = await app(DEVICE, 60, { unapproved: true }); await go(p, 'settings'); await p.click('[data-args*=voice]'); await p.waitForSelector('.vo-v[data-row]'); await p.waitForTimeout(300); assert.deepEqual(await said(p), []); assert.ok(await fits(p));
  await p.click('.vo-v[data-row]:has-text("Daniel") .btn'); await p.waitForFunction(() => SAID.length); assert.equal((await said(p))[0].v, 'Daniel'); assert.deepEqual(await p.evaluate(() => Voice.prefs().by), {}, 'listening does not choose');
  await p.click('.vo-v[data-row]:has-text("Daniel") label'); await p.click('[data-vl=fr]'); await p.click('.vo-v[data-row]:has-text("Thomas") label'); await p.evaluate(() => { for (const [k, v] of [['rate', '1.2'], ['vol', '0.5']]) { const e = document.querySelector(`[data-vs=${k}]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } });
  assert.equal(await p.innerText('#vo-rate'), '1.20×'); const P = await p.evaluate(() => Voice.prefs()); assert.match(P.by.en.v, /Daniel/); assert.match(P.by.fr.v, /Thomas/);
  await p.evaluate(() => { SAID = []; return Voice.say({ text: 'Hello.', lang: 'en' }); }); const s = (await said(p))[0]; assert.equal(s.v, 'Daniel'); assert.ok(Math.abs(s.r - 1.152) < 0.001); assert.equal(s.vol, 0.5);
  await p.click('[data-vl=rw]'); assert.match(await p.innerText('.vo-note'), /checked by a Kinyarwanda speaker yet/); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && window.Voice); assert.equal(await p.evaluate(() => Voice.prefs().rate), 1.2);
  await p.evaluate(() => Voice.reset()); assert.deepEqual(await p.evaluate(() => [Voice.prefs().rate, Voice.prefs().by]), [1, {}]); await c.close();
});
test('the page fits phones and computers in three languages', async () => {
  for (const [w, h] of [[360, 740], [390, 844], [844, 390], [820, 1180], [1366, 768]]) { const { c, p } = await app(DEVICE, 60, { viewport: { width: w, height: h } }); for (const l of ['rw', 'en', 'fr']) { await p.evaluate((x) => { S.lang = x; }, l); await go(p, 'voice'); await p.waitForSelector('.vo-l'); assert.ok(await fits(p), `${w} ${l}`); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#vo button, #vo select')].filter((b) => b.offsetHeight && b.offsetHeight < 44).map((b) => b.textContent.slice(0, 30))), [], `${w} ${l}`); } await c.close(); }
});
test('practice: each new question is read when asked for, the old one never goes on', async () => {
  const { c, p } = await app(DEVICE, 5000); await go(p, 'practice'); await p.waitForSelector('#prOpts .opt'); assert.equal((await said(p)).length, 0); await p.click('#prListen'); await p.waitForFunction(() => SAID.length === 1); const first = await p.evaluate(() => Voice.now().o.text); await p.click('#prOpts .opt'); await p.click('#prNext'); await p.waitForFunction((t) => Voice.now() && Voice.now().o.text !== t && SAID.length === 2, first); await p.click('#prListen'); assert.equal(await p.evaluate(() => Voice.now()), null); await c.close();
});
test('the examiner: own voice and volume, no player over the road, a chime and "text" without a voice', async () => {
  const { c, p } = await app(DEVICE, 60, { unapproved: true }); await p.evaluate(() => { Examiner.set('voice', 0.7); Voice.choose('en', Voice.list('en').find((v) => v.name === 'Daniel').id, '', 'examiner'); });
  assert.equal(await p.evaluate(() => Examiner.say('go', 'Start the test.', 'en')), 'device'); const s = (await said(p))[0]; assert.equal(s.v, 'Daniel'); assert.equal(s.vol, 0.7); assert.equal(await p.locator('#voiceBar:visible').count(), 0); assert.equal(await p.evaluate(() => Voice.chosen('en').name), 'Samantha');
  assert.equal(await p.evaluate(() => Examiner.say('go', 'Tangira ikizamini.', 'rw')), 'text'); assert.equal((await said(p)).length, 1); assert.equal(await p.evaluate(() => Examiner.has('rw')), 'text'); await p.evaluate(() => Examiner.set('voice', 0)); assert.equal(await p.evaluate(() => Examiner.say('go', 'Start.', 'en')), 'off'); await c.close();
});

/* a second of sound, as the server would send it */
function wav(sec = 0.4) { const sr = 24000, n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(i / 17)), 44 + i * 2); return b; }
async function withServer(checked, say) {
  const x = await app(), asked = [], cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  await x.c.route('**/v1/voice/**', (r) => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); if (/voices$/.test(q.url())) return r.fulfill({ json: { ok: true, voices: [{ id: 'one', name: 'Aline', gender: 'f', styles: ['natural', 'teacher', 'examiner'], langs: [{ lang: 'rw', checked }] }] }, headers: cors }); asked.push(q.postDataJSON()); return say ? say(r, asked, cors) : r.fulfill({ body: wav(), contentType: 'audio/wav', headers: cors }); });
  await x.p.evaluate(async () => { S.cloud = { token: 'act_x', phone: S.currentPhone, localU: {}, shadow: {} }; await Voice.server(); }); return { ...x, asked };
}
test('a natural Kinyarwanda voice of the server: used by itself only when a speaker has checked it, kept on the device', async () => {
  let x = await withServer(false); assert.equal(await how(x.p, { text: 'Tangira ikizamini.', lang: 'rw' }), 'text'); assert.equal(x.asked.length, 0); await x.p.evaluate(() => { S.lang = 'en'; }); await go(x.p, 'voice'); await x.p.click('[data-vl=rw]'); assert.match(await x.p.innerText('.vo-v[data-row]'), /Not yet checked by a Kinyarwanda speaker/); await x.p.click('.vo-v[data-row] label'); assert.equal(await how(x.p, { text: 'Tangira ikizamini.', lang: 'rw' }), 'studio'); assert.equal(x.asked.length, 1); await x.c.close();
  x = await withServer(true); assert.equal(await how(x.p, { text: 'Tangira.', lang: 'rw', role: 'examiner' }), 'studio'); assert.deepEqual(x.asked[0], { voice: 'one', lang: 'rw', style: 'examiner', text: 'Tangira.' }); assert.equal(await how(x.p, { text: 'Tangira.', lang: 'rw', role: 'examiner' }), 'studio'); assert.equal(x.asked.length, 1, 'not asked for twice'); assert.deepEqual(x.p.problems, []); await x.c.close();
});
test('the server fails: before the first word another way is found, in the middle it waits and never changes the voice', async () => {
  let x = await withServer(true, (r, a, h) => r.fulfill({ status: 503, json: { ok: false }, headers: h })); assert.equal(await how(x.p, { text: 'Tangira.', lang: 'rw' }), 'text'); await x.c.close();
  x = await withServer(true, (r, a, h) => a.length > 1 ? r.abort() : r.fulfill({ body: wav(), contentType: 'audio/wav', headers: h })); await x.p.evaluate(() => { S.lang = 'rw'; VoiceView.read('Interuro ya mbere.\n\nInteruro ya kabiri.'); }); await x.p.waitForFunction(() => Voice.now() && Voice.now().lost); assert.deepEqual(await said(x.p), []); assert.equal(await x.p.isVisible('[data-vb=play]'), true); await x.c.close();
});

test('a Kinyarwanda voice made beforehand reads a lesson once chosen, sentence by sentence, and never half a text', async () => {
  const { c, p } = await app([], 60, { unapproved: true }); await p.evaluate(() => { S.lang = 'rw'; return Voice.load(); }); await go(p, 'voice'); await p.waitForSelector('.vo-v[data-row="rec:c4ir-3"]');
  assert.match(await p.innerText('.vo-v[data-row="rec:c4ir-3"]'), /Umugabo[\s\S]*ntararigenzura/); assert.match(await p.innerText('#vo'), /KiNLP[\s\S]*CC BY 4\.0/); assert.equal(await p.evaluate(() => Voice.chosen('rw')), null, 'not chosen by itself');
  const seen = []; p.on('request', (r) => { if (/assets\/voice\//.test(r.url())) seen.push(r.url().split('/voice/')[1]); });
  await p.check('input[value="rec:c4ir-3"]'); await go(p, 'lessons'); await p.evaluate(() => openLesson(0)); await p.click('.ls-h .btn'); await p.waitForFunction(() => Voice.now() && Voice.now().i >= 1, null, { timeout: 15000 });
  assert.ok(seen.length >= 2); assert.ok(seen.every((x) => /^c4ir-3\/[0-9a-f]{16}\.mp3$/.test(x))); assert.equal(await p.evaluate(() => Voice.now().voice.id), 'rec:c4ir-3'); await p.evaluate(() => Voice.stop());
  const n = seen.length; await p.evaluate(() => VoiceView.read('Kwambara umukandara w\'umutekano ni itegeko ku bari imbere n\'inyuma. Iyi nteruro nta jwi igira hano.')); assert.equal(seen.length, n, 'nothing is played when one sentence is missing');
  assert.match(await p.innerText('#voiceBar .vb-t'), /Soma umwandiko/); assert.equal(await p.evaluate(() => Voice.has('rw', 'examiner')), 'recording');
  const ex = p.waitForRequest(/c4ir-3\/hello\.mp3/); p.evaluate(() => { Examiner.say('hello', 'Murakaza neza', 'rw'); }); await ex; assert.deepEqual(p.problems, []); await c.close();
});
test('an approved Kinyarwanda voice reads without being chosen, also for the examiner; the warning is gone and the learner can still choose another', async () => {
  const { c, p } = await app(); await p.evaluate(() => { S.lang = 'rw'; return Voice.load(); }); assert.match(await p.evaluate(() => Voice.chosen('rw').id), /^rec:c4ir-/);
  await go(p, 'voice'); await p.waitForSelector('.vo-v[data-row="rec:c4ir-3"]'); assert.doesNotMatch(await p.innerText('#vo'), /ntararigenzura/); assert.match(await p.innerText('#vo'), /C4IR Rwanda[\s\S]*CC BY 4\.0/);
  const mp3 = p.waitForRequest(/assets\/voice\/c4ir-\d\/[0-9a-f]{16}\.mp3/); await go(p, 'lessons'); await p.evaluate(() => openLesson(0)); await p.click('.ls-h .btn'); await mp3; await p.evaluate(() => Voice.stop());
  const ex = p.waitForRequest(/c4ir-\d\/hello\.mp3/); p.evaluate(() => { Examiner.say('hello', 'Murakaza neza', 'rw'); }); await ex; await p.evaluate(() => Voice.stop());
  await go(p, 'voice'); await p.check('input[value="rec:c4ir-3"]'); assert.equal(await p.evaluate(() => Voice.chosen('rw').id), 'rec:c4ir-3'); assert.deepEqual(await said(p), [], 'no phone voice reads Kinyarwanda'); assert.deepEqual(p.problems, []); await c.close();
});
