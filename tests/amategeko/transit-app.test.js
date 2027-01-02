/* A bus mission in the real app: people get in at Nyabugogo, the door and the panel work, the last metres lead into the bay at Remera, everybody gets off and the report comes.
   The road between the two stations is skipped; the bus is put down a hundred metres before the end and driven from there with wheel, gas and brake only.
   The waits are long because a machine without a graphics card draws only a few pictures a second. */
const test = require('node:test'), assert = require('node:assert/strict'), { signedUp, go } = require('./_app.js');
test('a whole mission: boarding, the way into the bay, everybody off, the report', { timeout: 600000 }, async () => {
  const { c, p } = await signedUp({ viewport: { width: 844, height: 390 } }); await go(p, 'academy'); await p.waitForFunction(() => Academy.ready()); await p.evaluate(() => World.load()); await p.waitForFunction(() => World.ready(), null, { timeout: 30000 });
  await p.evaluate(() => TransitView.start('bus1')); await p.waitForFunction(() => TransitView.trip(), null, { timeout: 40000 }); assert.equal(await p.evaluate(() => Academy.probe().d.way.bay), 'R1'); assert.match(await p.innerText('.ac-over'), /Remera/); await p.click('[data-o="resume"]');
  /* the panel: no text over a button on a sideways phone */
  const box = await p.evaluate(() => ['.tr-n', '.tr-oc', '.tr-dr'].map((k) => { const r = document.querySelector(k).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })); for (const i of [1, 2]) { assert.ok(box[0][3] <= box[i][1] + 1, 'the name stands above the buttons'); assert.ok(box[i][3] - box[i][1] >= 44); }
  await p.click('.tr-dr'); await p.waitForFunction(() => TransitView.trip().want === 1 || TransitView.trip().want === true); await p.waitForFunction(() => Transit.load(TransitView.trip()) > 0, null, { timeout: 120000 });
  /* time goes faster until all sit */
  const on = await p.evaluate(() => { const T = TransitView.trip(), s = Academy.probe().r.s; for (let i = 0, n = 0; i < 12000 && n < 300; i++) { Transit.tick(T, 1 / 30, s); if (Transit.load(T) === 28) n++; } return Transit.load(T); }); assert.equal(on, 28); await p.click('.tr-dr'); await p.waitForFunction(() => !Transit.may(TransitView.trip()) && TransitView.trip().door < 0.02, null, { timeout: 60000 });
  await p.evaluate(() => {
    const P = Academy.probe(), D = P.d, r = D.r, s = r.s, v = D.v, T = TransitView.trip(), H = Math.hypot, N = (a) => Math.atan2(Math.sin(a), Math.cos(a)), l = D.way.pts.map((q) => q.slice()), w = v.wb / 2; if (r.c.traf) { r.c.traf.n = 0; r.c.traf.list.length = 0; }
    const last = T.stops.length - 1; T.stops.forEach((q, i) => { if (i < last) q.st = 'past'; }); T.people.forEach((q) => { if (q.in) q.to = last; }); T.i = last; T.ph = 'drive';
    let i = l.findIndex((q) => q[2] > D.way.len - 95); s.h = Math.atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]); s.x = l[i][0] - Math.cos(s.h) * w; s.y = l[i][1] - Math.sin(s.h) * w; s.v = 0;
    const tick = Vehicle.tick; Vehicle.tick = function (R, dt) { if (R === r && T.ph === 'drive') {
      const mx = s.x + Math.cos(s.h) * w, my = s.y + Math.sin(s.h) * w; let bd = 1e9, j = i; for (let k = i; k < Math.min(l.length, i + 24); k++) { const d = H(l[k][0] - mx, l[k][1] - my); if (d < bd) { bd = d; j = k; } } i = j; let k = i; while (k < l.length - 1 && l[k][2] < l[i][2] + w + 2) k++;
      s.belt = true; s.easy = true; s.hand = 0; if (!s.on) Vehicle.engine(s, true); if (s.gear === 0) Vehicle.shift(s, 1); const a = N(Math.atan2(l[k][1] - s.y, l[k][0] - s.x) - s.h); s.steerT = Math.max(-1, Math.min(1, Math.atan(2 * Math.sin(a) / Math.max(3, H(l[k][0] - s.x, l[k][1] - s.y)) * v.wb) / (v.max * Math.PI / 180)));
      const left = l[l.length - 1][2] - l[i][2], e = Math.min(3, Math.sqrt(1.6 * Math.max(0, left - 1.2))) - s.v; if (left < 1.4) { s.gas = 0; s.brake = 0.6; } else if (e > -0.15) { s.gas = Math.max(0, Math.min(0.7, 0.15 + e * 0.35)); s.brake = 0; } else { s.gas = 0; s.brake = Math.min(0.7, -e * 0.3); } } return tick.apply(this, arguments); };
  });
  await p.waitForFunction(() => { const T = TransitView.trip(), s = Academy.probe().r.s; return T.place && T.place.ok && Math.abs(s.v) < 0.05 && Terminal.of(s.x, s.y); }, null, { timeout: 300000 });
  const at = await p.evaluate(() => { const s = Academy.probe().r.s, b = Terminal.bay('R1'); return { d: Math.hypot(s.x - b.x, s.y - b.y), hits: Academy.probe().r.m.hits || 0, bay: Academy.probe().d.nav.bay, t: document.querySelector('.ac-nav').innerText }; }); assert.ok(at.d < 3, 'in the bay: ' + at.d); assert.equal(at.hits, 0); assert.equal(at.bay, 'R1'); assert.match(at.t, /Bay R1/);
  await p.click('.tr-dr'); await p.waitForFunction(() => TransitView.trip().ph === 'stop', null, { timeout: 60000 }); await p.waitForFunction(() => Transit.load(TransitView.trip()) < 28, null, { timeout: 120000 }); await p.evaluate(() => { const T = TransitView.trip(), s = Academy.probe().r.s; for (let i = 0; i < 9000 && T.ph !== 'done'; i++) Transit.tick(T, 1 / 30, s); });
  await p.waitForSelector('.tr-rp', { timeout: 60000 }); const t = await p.innerText('.ac-over'); assert.match(t, /28\/28/); assert.deepEqual(p.problems, []); await c.close();
});
