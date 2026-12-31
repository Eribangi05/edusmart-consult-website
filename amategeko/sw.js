/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '67ee33c4ad', ASSETS = 'amg-assets-4b98941070';
var FILES = ["./", "index.html", "styles.css?v=67ee33c4ad", "web.css?v=67ee33c4ad", "theme.css?v=67ee33c4ad", "academy.css?v=67ee33c4ad", "people.css?v=67ee33c4ad", "play3d.css?v=67ee33c4ad", "voice.css?v=67ee33c4ad", "controls.css?v=67ee33c4ad", "icons.js?v=67ee33c4ad", "web-shim.js?v=67ee33c4ad", "cloud.js?v=67ee33c4ad", "engine.js?v=67ee33c4ad", "reader.js?v=67ee33c4ad", "officer.js?v=67ee33c4ad", "lights.js?v=67ee33c4ad", "diagrams.js?v=67ee33c4ad", "drive.js?v=67ee33c4ad", "sim.js?v=67ee33c4ad", "simview.js?v=67ee33c4ad", "play.js?v=67ee33c4ad", "plays.js?v=67ee33c4ad", "plays2.js?v=67ee33c4ad", "plays3d.js?v=67ee33c4ad", "vehicle.js?v=67ee33c4ad", "yard.js?v=67ee33c4ad", "cabin.js?v=67ee33c4ad", "busanza.js?v=67ee33c4ad", "busanza-view.js?v=67ee33c4ad", "road.js?v=67ee33c4ad", "fleet.js?v=67ee33c4ad", "traffic.js?v=67ee33c4ad", "walkers.js?v=67ee33c4ad", "cameras.js?v=67ee33c4ad", "landmarks.js?v=67ee33c4ad", "yards.js?v=67ee33c4ad", "order.js?v=67ee33c4ad", "world.js?v=67ee33c4ad", "route.js?v=67ee33c4ad", "figures3d.js?v=67ee33c4ad", "signals3d.js?v=67ee33c4ad", "ground3d.js?v=67ee33c4ad", "busanza3d.js?v=67ee33c4ad", "houses.js?v=67ee33c4ad", "flora.js?v=67ee33c4ad", "world3d.js?v=67ee33c4ad", "hands3d.js?v=67ee33c4ad", "cockpit.js?v=67ee33c4ad", "scene3d.js?v=67ee33c4ad", "scene3d-views.js?v=67ee33c4ad", "scene3d-show.js?v=67ee33c4ad", "voice.js?v=67ee33c4ad", "voice-view.js?v=67ee33c4ad", "examiner.js?v=67ee33c4ad", "controls.js?v=67ee33c4ad", "controls-view.js?v=67ee33c4ad", "air.js?v=67ee33c4ad", "academy.js?v=67ee33c4ad", "guide.js?v=67ee33c4ad", "qrcode.js?v=67ee33c4ad", "people.js?v=67ee33c4ad", "menu.js?v=67ee33c4ad", "boot.js?v=67ee33c4ad", "app.js?v=67ee33c4ad", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
