/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '8a0785517c', ASSETS = 'amg-assets-0c02a5416f';
var FILES = ["./", "index.html", "styles.css?v=8a0785517c", "web.css?v=8a0785517c", "theme.css?v=8a0785517c", "academy.css?v=8a0785517c", "people.css?v=8a0785517c", "play3d.css?v=8a0785517c", "voice.css?v=8a0785517c", "controls.css?v=8a0785517c", "icons.js?v=8a0785517c", "web-shim.js?v=8a0785517c", "cloud.js?v=8a0785517c", "engine.js?v=8a0785517c", "reader.js?v=8a0785517c", "officer.js?v=8a0785517c", "lights.js?v=8a0785517c", "diagrams.js?v=8a0785517c", "drive.js?v=8a0785517c", "sim.js?v=8a0785517c", "simview.js?v=8a0785517c", "play.js?v=8a0785517c", "plays.js?v=8a0785517c", "plays2.js?v=8a0785517c", "plays3d.js?v=8a0785517c", "vehicle.js?v=8a0785517c", "yard.js?v=8a0785517c", "cabin.js?v=8a0785517c", "busanza.js?v=8a0785517c", "busanza-view.js?v=8a0785517c", "road.js?v=8a0785517c", "fleet.js?v=8a0785517c", "traffic.js?v=8a0785517c", "walkers.js?v=8a0785517c", "cameras.js?v=8a0785517c", "landmarks.js?v=8a0785517c", "yards.js?v=8a0785517c", "order.js?v=8a0785517c", "world.js?v=8a0785517c", "route.js?v=8a0785517c", "figures3d.js?v=8a0785517c", "signals3d.js?v=8a0785517c", "ground3d.js?v=8a0785517c", "busanza3d.js?v=8a0785517c", "houses.js?v=8a0785517c", "flora.js?v=8a0785517c", "world3d.js?v=8a0785517c", "hands3d.js?v=8a0785517c", "cockpit.js?v=8a0785517c", "scene3d.js?v=8a0785517c", "scene3d-views.js?v=8a0785517c", "scene3d-show.js?v=8a0785517c", "voice.js?v=8a0785517c", "voice-view.js?v=8a0785517c", "examiner.js?v=8a0785517c", "controls.js?v=8a0785517c", "controls-view.js?v=8a0785517c", "air.js?v=8a0785517c", "academy.js?v=8a0785517c", "guide.js?v=8a0785517c", "qrcode.js?v=8a0785517c", "people.js?v=8a0785517c", "menu.js?v=8a0785517c", "boot.js?v=8a0785517c", "app.js?v=8a0785517c", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
var CORE = 'amg-core-' + VERSION;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CORE).then(function (c) { return c.addAll(FILES.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('amg-') === 0 && k !== CORE && k !== ASSETS; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function core(r, loose) { return caches.open(CORE).then(function (c) { return c.match(r, { ignoreSearch: !!loose }); }); }
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {                         // the page itself: newest when online, the saved one when not
    if (u.href.split(/[?#]/)[0].replace(/index\.html$/, '') !== self.registration.scope) return;
    e.respondWith(fetch(r).then(function (res) { return res.ok ? res : Promise.reject(); }).catch(function () { return core('index.html').then(function (m) { return m || Response.error(); }); }));
    return;
  }
  if (/\/(assets|vendor)\//.test(u.pathname)) {       // pictures, documents and the document reader: kept once opened
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) {
      return m || fetch(r).then(function (res) { if (res.status === 200) { var cp = res.clone(); caches.open(ASSETS).then(function (c) { c.put(r, cp); }).catch(function () {}); } return res; });
    }));
    return;
  }
  e.respondWith(core(r).then(function (m) { return m || fetch(r).catch(function () { return core(r, true).then(function (x) { return x || Response.error(); }); }); }));
});
