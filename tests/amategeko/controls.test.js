/* The input system (controls.js) with PRETEND devices: these tests prove the logic, not that a real wheel was tried. */
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../../amategeko/controls.js'), F = require('./_pads.js');
let P = []; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => P }, configurable: true });
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const start = (...l) => { C.reset(); for (const k in store) delete store[k]; P = l; l.forEach((p, i) => { p.index = i; }); C.poll(0.016); };
const step = (n = 1) => { let r; for (let i = 0; i < n; i++) { C.poll(0.016); const x = C.read(0.016); r = r ? { ...x, press: r.press.concat(x.press) } : x; } return r; };
const teach = (what, map, moves) => { const d = C.devices()[0], L = C.learn(d, what, map); for (const [f, n = 40] of moves) { f(); for (let i = 0; i < n; i++) { C.poll(0.016); const r = L.feed(0.016); if (r) return r; } } return null; };

test('devices are recognised by what the browser reports', () => {
  const id = (i, m = '', a = 10, b = 25) => C.identify({ id: i, mapping: m, axes: Array(a).fill(0), buttons: Array(b).fill(0) });
  assert.equal(id('G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)').name, 'Logitech G29'); assert.equal(id('046d-c262-Logitech G920').name, 'Logitech G920'); assert.equal(id('G29 (Vendor: 046d Product: c24f)').need, false);
  const v9 = id('PXN-V9 (Vendor: 11ff Product: 9999)'); assert.deepEqual([v9.kind, v9.need, v9.name], ['wheel', true, 'PXN-V9'], 'a PXN is a wheel, with a layout that must be taught');
  const x = id('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', 4, 17); assert.deepEqual([x.kind, x.brand, x.need], ['pad', 'xb', false]); assert.equal(id('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'standard', 4, 17).name, 'PlayStation DualSense');
  assert.equal(id('USB Pedals (Vendor: 1234 Product: 0001)').kind, 'pedals'); assert.equal(id('Something (Vendor: 1234 Product: 0002)').need, true); assert.ok(!/[<>]/.test(id('<img src=x>').name));
});
test('Xbox controller: stick, triggers and buttons drive at once', () => {
  const p = F.xbox(); start(p); assert.equal(step().steer, null, 'untouched: it does not take the wheel from the finger'); p.axes[0] = 1; assert.equal(step().steer, 1); p.axes[0] = 0; assert.equal(step().steer, 0); p.set(7, 1); assert.ok(step().gas > 0.99); p.set(7, 0); assert.equal(step().gas, 0);
  p.set(4, 1); assert.equal(step().hold.clutch, 1); p.set(0, 1); assert.deepEqual(step(5).press, ['up'], 'one press, one gear'); C.yield_('steer'); assert.equal(step().steer, null, 'a finger took over');
});
test('Logitech G29: pedals rest at the other end, and are not half pressed before the first message', () => {
  const w = F.g29(); start(w); assert.deepEqual([step().gas, step().brake], [0, 0], 'the browser says 0 until a pedal moves'); w.wake(); assert.equal(step().gas, 0); w.axes[2] = -1; const r = step(); assert.ok(r.gas > 0.99 && r.brake === 0); w.axes[2] = 1; w.axes[1] = -1; assert.ok(step().clutch > 0.99);
  w.set(12, 1); assert.equal(step().lever, 1); w.set(12, 0); assert.equal(step(2).lever, 1, 'passing through the middle is not neutral yet'); assert.equal(step(12).lever, 0); w.set(18, 1); assert.equal(step().lever, 'R');
});
test('a pedal that is down when the drive begins gives no gas until it is released', () => {
  const w = F.g29(); start(w); w.wake(); w.axes[2] = -1; assert.equal(step(20).gas, 0); w.axes[2] = 1; step(); w.axes[2] = -1; assert.ok(step().gas > 0.9); C.arm(); assert.equal(step(5).gas, 0); });
test('PXN V9 does nothing before the setup, learns itself, is remembered, and works after plugging in again', () => {
  const w = F.pxn(); start(w); w.wake(); w.axes[w.at.gas] = 1; assert.equal(step(5).gas, 0); w.axes[w.at.gas] = -1; step(); const d = C.devices()[0], m = {};
  let r = teach('left', m, [[() => { w.axes[0] = -0.4; }, 12], [() => { w.axes[0] = -1; }]]); assert.equal(r.a, 0); assert.equal(r.v, -1); m.steer = { a: 0, l: r.v, r: 1, c: 0 };
  r = teach('right', m, [[() => { w.axes[0] = 0.98; }]]); m.steer.r = r.v; r = teach('centre', m, [[() => { w.axes[0] = 0.02; }, 60]]); m.steer.c = r.c; assert.equal(r.c, 0.02);
  for (const f of ['gas', 'brake', 'clutch']) { const a = w.at[f]; m[f] = teach(f, m, [[() => { w.axes[a] = 0 }, 4], [() => { w.axes[a] = 1; }, 60], [() => { w.axes[a] = -1; }]]); assert.deepEqual(m[f], { a, r: -1, f: 1 }, f); }
  for (const g of C.GEARS.filter((x) => !/[78]/.test(x))) { w.lever(g); m[g] = teach(g, m, [[() => { }, 20]]); } assert.equal(m.g1.b, w.at.g1); assert.equal(m.gR.b, w.at.gR); w.lever(); C.learned(d, m); step();
  w.axes[w.at.gas] = 1; r = step(); assert.ok(r.gas > 0.99 && r.brake === 0); w.lever('gR'); assert.equal(step().lever, 'R'); assert.equal(C.status(d, 'gR'), 'works'); assert.equal(C.status(d, 'g7'), 'none');
  P = []; C.poll(0.016); assert.equal(step().gas, 0); assert.equal(C.devices().length, 0); w.axes[w.at.gas] = -1; P = [w]; step(); w.axes[w.at.gas] = 1; assert.ok(step().gas > 0.99, 'no second setup');
});
test('learning: reversed pedals, one axis for two pedals, a pedal held down, the lever still in the last gear', () => {
  const w = F.wheel(); start(w); w.axes[1] = -1; w.axes[2] = 1; C.poll(0.016); C.devices()[0].alive[1] = C.devices()[0].alive[2] = true;
  assert.deepEqual(teach('gas', {}, [[() => { w.axes[1] = 1; }, 60], [() => { w.axes[1] = -1; }]]), { a: 1, r: -1, f: 1 }); assert.deepEqual(teach('brake', {}, [[() => { w.axes[2] = -1; }, 60], [() => { w.axes[2] = 1; }]]), { a: 2, r: 1, f: -1 });
  const m = { gas: teach('gas', {}, [[() => { w.axes[3] = -0.2; }, 2], [() => { w.axes[3] = -1; }], [() => { w.axes[3] = 0; }]]) }; assert.deepEqual(m.gas, { a: 3, r: 0, f: -1 }); const b = teach('brake', m, [[() => { w.axes[3] = 1; }], [() => { w.axes[3] = 0; }]]); assert.deepEqual(b, { a: 3, r: 0, f: 1 }); assert.equal(teach('brake', m, [[() => { w.axes[3] = -1; }], [() => { w.axes[3] = 0; }]]), null, 'the gas again is not the brake');
  w.set(3, 1); C.poll(0.016); assert.equal(teach('g2', {}, [[() => { }, 30]]), null); assert.deepEqual(teach('g2', {}, [[() => { w.set(3, 0); w.set(4, 1); }, 30]]), { b: 4 });
  w.axes[9] = 1.2857; C.poll(0.016); assert.deepEqual(teach('il', {}, [[() => { w.axes[9] = 5 / 7; }, 30]]), { h: 9, d: 6 });
});
test('separate pedals and wheel work together; the cable of one comes out', () => {
  const w = F.g29(), q = F.xbox(); start(w, q); w.wake(); step(); q.set(7, 0.5); w.axes[0] = -0.5; const r = step(); assert.ok(Math.abs(r.steer + 0.5) < 0.02 && r.gas > 0.4); const lost = []; C.on('lost', (d) => lost.push([d.name, d.used])); P = [w, null]; assert.equal(step().gas, 0); assert.deepEqual(lost.map((x) => x[1]), [true]);
});
test('feel: sensitivity, dead area, curve, smoothing', () => {
  const p = F.xbox(); start(p); const t = C.profile().tune.steer; p.axes[0] = 0.05; assert.equal(step().steer, null); p.axes[0] = 0.54; const a = step().steer; assert.ok(Math.abs(a - 0.5) < 0.01); t.lin = 2; assert.ok(step().steer < a); t.lin = 1; t.sens = 1.5; assert.ok(step().steer > a); t.sens = 1; t.smooth = 1; p.axes[0] = -1; assert.ok(step().steer > -0.9); assert.ok(step(120).steer < -0.98);
});
test('keyboard: layouts have no key with two jobs, conflicts are found, digits work on a French keyboard', () => {
  start(); for (const [n, k] of Object.entries(C.PRESET)) for (const v of 'mab') { const seen = {}; for (const [f, l] of Object.entries(k)) if (C.FN[f].includes(v)) for (const t of l) { assert.ok(!seen[t], n + ' ' + v + ': ' + t + ' is ' + seen[t] + ' and ' + f); seen[t] = f; } }
  assert.equal(C.act('w', 'm'), 'gas'); assert.equal(C.act('ArrowUp', 'm'), 'gas'); assert.equal(C.act('ShiftLeft', 'm'), 'clutch'); assert.equal(C.act('ShiftLeft', 'a'), null); assert.equal(C.act('1', 'm'), 'g1'); assert.equal(C.act('1', 'a'), 'gD'); assert.equal(C.act('Escape', 'b'), 'pause');
  assert.deepEqual(C.bindKey('horn', 'q'), ['il']); assert.equal(C.act('q', 'm'), 'il', 'nothing changed'); assert.deepEqual(C.bindKey('horn', 'q', true), []); assert.equal(C.act('q', 'm'), 'horn'); assert.deepEqual(C.profile().keys.il, []); assert.equal(C.profile().preset, 'custom'); assert.deepEqual(C.bindKey('horn', 'Tab'), ['!']); C.defaults(); assert.equal(C.act('q', 'm'), 'il');
  assert.equal(C.token({ key: '&', code: 'Digit1' }), '1'); assert.equal(C.token({ key: 'W', code: 'KeyZ' }), 'w'); assert.equal(C.token({ key: 'Shift', code: 'ShiftLeft' }), 'ShiftLeft'); assert.equal(C.token({ key: 'ц', code: 'KeyW' }), 'w');
});
test('profiles: each account has its own, they survive a restart, broken storage does no harm', () => {
  start(); C.account('a'); C.add('Wheel'); C.bindKey('horn', 'k', true); assert.equal(C.profiles().length, 2); C.use(0); assert.equal(C.act('k', 'm'), null); C.account('b'); assert.equal(C.profiles().length, 1); C.reset(); C.account('a'); assert.equal(C.profiles()[1].name, 'Wheel'); C.use(1); assert.equal(C.act('k', 'm'), 'horn'); assert.ok(C.drop(1)); assert.ok(!C.drop(0)); C.reset(); store['amg-controls'] = '{broken'; assert.equal(C.act('w', 'm'), 'gas');
});
test('buttons of a device: a second job is refused until confirmed', () => { const p = F.xbox(); start(p); const d = C.devices()[0]; assert.deepEqual(C.bind(d, 'horn', { b: 1 }), ['hand']); assert.deepEqual(C.bind(d, 'horn', { b: 1 }, true), []); p.set(1, 1); assert.deepEqual(step().press, ['horn']); assert.equal(C.status(d, 'hand'), 'none'); C.bind(d, 'say', { b: 40 }, true); assert.equal(C.status(d, 'say'), 'no'); });
