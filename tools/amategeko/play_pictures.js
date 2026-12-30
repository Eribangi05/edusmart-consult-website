/* Takes the still pictures of the activity cards from the real scenes:  node tools/amategeko/play_pictures.js [id,id...]
   -> amategeko/assets/play/<game>.webp and sim-<scenario>.webp (640 x 400). Run tools/amategeko/stamp.py afterwards. Needs Playwright. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'amategeko/assets/play'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
/* which moment shows best what the activity is about: game: round, second; scenario: round, second, point of view */
const GAME = { trip: [0, 1], road: ['crowd', 1], lanes: [0, 1], lights: [0, 1], cop: [0, 1], lines: [8, 4], night: [3, 1], signs: [0, 1], chief: [0, 1], order: [0, 1], find: [0, 1], lamps: [0, 1], ruler: [0, 1], dial: [2, 1], ladder: [0, 1], fill: [0, 1], numbers: [0, 1], pairs: [0, 1], sort: [0, 1], truth: [0, 1] };
const SIM = { position: [0, 3, 'chase'], priority: [0, 3, 'above'], roundabout: [0, 3, 'above'], overtaking: [0, 2, 'chase'], signs: [0, 3, ''], pedestrians: [0, 3, 'chase'], hazards: [0, 6, ''], distance: [1, 2.4, 'chase'], lights: [2, 2.2, ''], conditions: [2, 2.6, ''], parking: [0, 3, 'chase'], speed: [0, 3, ''], sharing: [1, 2, 'chase'], turning: [2, 2, 'chase'], meeting: [0, 1.8, 'chase'], emergency: [0, 2.2, 'above'], hazards2: [0, 7, ''] };
const only = (process.argv[2] || '').split(',').filter(Boolean), want = (k) => !only.length || only.includes(k);
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[p.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, '127.0.0.1', async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }), p = await c.newPage();
  await c.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort()); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/amategeko/`); await p.waitForFunction(() => typeof S !== 'undefined' && document.getElementById('gate'));
  await p.evaluate(async () => { S.onboarded = true; S.lang = 'en'; await accRegister('0788000001', 'Test', '1234'); S.currentPhone = '0788000001'; await persist(); enterApp(); await new Promise((r) => SimView.load(r)); });
  await p.addStyleTag({ content: '#plStage,#smBox{width:640px!important;height:400px!important;aspect-ratio:auto!important;border-radius:0!important;position:fixed!important;left:0;top:0;z-index:99999}.p3-pic{width:640px!important;height:400px!important;border-radius:0!important;position:fixed!important;left:0;top:0;z-index:99999}.s3-cams,.s3-look,.dg-me,.dg-tag,.s3-label,.sm-zones,.sm-tick,.pl-tag{display:none!important}#side,.sidebar,nav,.topbar,.p3-note{display:none!important}#plStage .pl-law,#plStage p{font-size:27px!important;line-height:1.6}' });
  const shot = async (sel, file, square) => {
    await p.evaluate(() => new Promise((f) => { if (!window.Scene3D || !Scene3D.on()) return f(); Scene3D.engine().g.ready(f); setTimeout(f, 9000); })); await p.waitForTimeout(500);
    const png = await (await p.$(sel)).screenshot({ type: 'png', clip: undefined }), url = await p.evaluate(async ([s, sq]) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = sq ? 320 : 640; k.height = sq ? 320 : 400; if (sq) k.getContext('2d').drawImage(i, 120, 0, 400, 400, 0, 0, 320, 320); else k.getContext('2d').drawImage(i, 0, 0, 640, 400); return k.toDataURL('image/webp', .8); }, [png.toString('base64'), !!square]);
    fs.writeFileSync(path.join(OUT, file + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  };
  for (const id of Object.keys(GAME).filter(want)) {
    await p.evaluate(([id, i]) => { const G = Play.get(id); if (G.items && id !== 'sort') G.make = () => G.items.slice(); Play.act('open', id); const q = Play.session(); q.i = typeof i === 'string' ? q.list.findIndex((x) => x.id === i) : Math.min(i, q.list.length - 1); Play.show(); }, [id, GAME[id][0]]); await p.waitForTimeout(GAME[id][1] * 1000);
    const free = id === 'truth' ? '.p3-pic' : '#plStage'; if (await p.$(free)) await shot(free, id); else console.log('no picture', id);
  }
  for (const s of Object.keys(SIM).filter((k) => want('sim-' + k))) {
    const [i, at, cam] = SIM[s]; await p.evaluate(([s, i, at, cam]) => { const r = SimView.data().find((x) => x.id === s).rounds[i]; if (r.drive) delete r.drive.you; Play.act('close'); document.getElementById('view').innerHTML = '<div class="sm-stage"><div class="sm-box" id="smBox"></div></div>'; const q = window.PIC = Sim.mount(document.getElementById('smBox'), r, null, null); if (cam) { const b = document.querySelector('[data-cam="' + cam + '"]'); if (b) b.click(); } q.seek(r.ask ? Math.min(r.ask.at, at) : at); }, [s, i, at, cam]);
    await shot('#smBox', 'sim-' + s); await p.evaluate(() => PIC.stop());
  }
  if (want('officer')) for (const [pose, view] of [['stop_all', 'front'], ['arms_side', 'front'], ['arms_side', 'back'], ['side_arms', 'side']]) {       // the signals that look alike
    await p.evaluate(([pose, view]) => { Play.act('close'); document.getElementById('view').innerHTML = '<div class="sm-stage"><div class="sm-box" id="smBox"></div></div>'; const s = Play.get('cop').scene(); Object.assign(s.drive.objects[0], { pose, view, flip: view === 'side' ? 1 : 0 }); s.view3 = 'cop'; window.PIC = Sim.mount(document.getElementById('smBox'), s, null, null); for (let i = 0; i < 12; i++) PIC.redraw(); }, [pose, view]);
    await shot('#smBox', `officer-${pose}-${view}`, true); await p.evaluate(() => PIC.stop());
  }
  if (want('academy')) {                                   // the driving academy: the test car on the practice ground, from behind
    await p.addStyleTag({ content: '#acad{position:fixed!important;inset:0!important;width:1400px;height:900px;z-index:99998}' }); await p.evaluate(() => new Promise((r) => Academy.load(r))); await p.evaluate(() => { Academy.act('cat', 'B'); Academy.act('drive', 'zigzag', 'free'); }); await p.waitForSelector('#acad canvas');
    await p.evaluate(() => new Promise((r) => { const g = Academy.probe().g; g.set('chase'); g.yaw = .5; g.ready(r); setTimeout(r, 15000); })); await p.waitForTimeout(2500);
    const url = await p.evaluate(() => { const D = Academy.probe(), g = D.g, od = g.draw.bind(g); let got = null; g.draw = (s, o) => { od(s, o); if (!got) { const c = document.querySelector('#acad canvas'), k = document.createElement('canvas'), h = c.height, w = Math.min(c.width, h * 1.6); k.width = 640; k.height = 400; k.getContext('2d').drawImage(c, (c.width - w) / 2, (h - w / 1.6) / 2, w, w / 1.6, 0, 0, 640, 400); got = k.toDataURL('image/webp', .82); } }; return new Promise((r) => { const t = setInterval(() => { if (got) { clearInterval(t); r(got); } }, 50); }); });
    fs.writeFileSync(path.join(OUT, 'academy.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); srv.close();
});
