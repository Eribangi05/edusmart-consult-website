/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '9ea928e49d', ASSETS = 'amg-assets-0d40689bb6';
var FILES = ["./", "index.html", "styles.css?v=9ea928e49d", "web.css?v=9ea928e49d", "theme.css?v=9ea928e49d", "academy.css?v=9ea928e49d", "people.css?v=9ea928e49d", "play3d.css?v=9ea928e49d", "voice.css?v=9ea928e49d", "controls.css?v=9ea928e49d", "icons.js?v=9ea928e49d", "web-shim.js?v=9ea928e49d", "cloud.js?v=9ea928e49d", "engine.js?v=9ea928e49d", "reader.js?v=9ea928e49d", "officer.js?v=9ea928e49d", "lights.js?v=9ea928e49d", "diagrams.js?v=9ea928e49d", "drive.js?v=9ea928e49d", "sim.js?v=9ea928e49d", "simview.js?v=9ea928e49d", "play.js?v=9ea928e49d", "plays.js?v=9ea928e49d", "plays2.js?v=9ea928e49d", "plays3d.js?v=9ea928e49d", "vehicle.js?v=9ea928e49d", "yard.js?v=9ea928e49d", "cabin.js?v=9ea928e49d", "busanza.js?v=9ea928e49d", "busanza-view.js?v=9ea928e49d", "road.js?v=9ea928e49d", "fleet.js?v=9ea928e49d", "traffic.js?v=9ea928e49d", "walkers.js?v=9ea928e49d", "cameras.js?v=9ea928e49d", "landmarks.js?v=9ea928e49d", "yards.js?v=9ea928e49d", "order.js?v=9ea928e49d", "world.js?v=9ea928e49d", "route.js?v=9ea928e49d", "figures3d.js?v=9ea928e49d", "signals3d.js?v=9ea928e49d", "ground3d.js?v=9ea928e49d", "busanza3d.js?v=9ea928e49d", "houses.js?v=9ea928e49d", "flora.js?v=9ea928e49d", "world3d.js?v=9ea928e49d", "hands3d.js?v=9ea928e49d", "cockpit.js?v=9ea928e49d", "scene3d.js?v=9ea928e49d", "scene3d-views.js?v=9ea928e49d", "scene3d-show.js?v=9ea928e49d", "voice.js?v=9ea928e49d", "voice-view.js?v=9ea928e49d", "examiner.js?v=9ea928e49d", "controls.js?v=9ea928e49d", "controls-view.js?v=9ea928e49d", "air.js?v=9ea928e49d", "academy.js?v=9ea928e49d", "guide.js?v=9ea928e49d", "qrcode.js?v=9ea928e49d", "people.js?v=9ea928e49d", "menu.js?v=9ea928e49d", "boot.js?v=9ea928e49d", "app.js?v=9ea928e49d", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
