/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'ad3da7b1b2', ASSETS = 'amg-assets-4b98941070';
var FILES = ["./", "index.html", "styles.css?v=ad3da7b1b2", "web.css?v=ad3da7b1b2", "theme.css?v=ad3da7b1b2", "academy.css?v=ad3da7b1b2", "people.css?v=ad3da7b1b2", "play3d.css?v=ad3da7b1b2", "voice.css?v=ad3da7b1b2", "controls.css?v=ad3da7b1b2", "icons.js?v=ad3da7b1b2", "web-shim.js?v=ad3da7b1b2", "cloud.js?v=ad3da7b1b2", "engine.js?v=ad3da7b1b2", "reader.js?v=ad3da7b1b2", "officer.js?v=ad3da7b1b2", "lights.js?v=ad3da7b1b2", "diagrams.js?v=ad3da7b1b2", "drive.js?v=ad3da7b1b2", "sim.js?v=ad3da7b1b2", "simview.js?v=ad3da7b1b2", "play.js?v=ad3da7b1b2", "plays.js?v=ad3da7b1b2", "plays2.js?v=ad3da7b1b2", "plays3d.js?v=ad3da7b1b2", "vehicle.js?v=ad3da7b1b2", "yard.js?v=ad3da7b1b2", "cabin.js?v=ad3da7b1b2", "busanza.js?v=ad3da7b1b2", "busanza-view.js?v=ad3da7b1b2", "road.js?v=ad3da7b1b2", "fleet.js?v=ad3da7b1b2", "traffic.js?v=ad3da7b1b2", "walkers.js?v=ad3da7b1b2", "cameras.js?v=ad3da7b1b2", "landmarks.js?v=ad3da7b1b2", "yards.js?v=ad3da7b1b2", "order.js?v=ad3da7b1b2", "world.js?v=ad3da7b1b2", "route.js?v=ad3da7b1b2", "figures3d.js?v=ad3da7b1b2", "signals3d.js?v=ad3da7b1b2", "ground3d.js?v=ad3da7b1b2", "busanza3d.js?v=ad3da7b1b2", "houses.js?v=ad3da7b1b2", "flora.js?v=ad3da7b1b2", "world3d.js?v=ad3da7b1b2", "hands3d.js?v=ad3da7b1b2", "cockpit.js?v=ad3da7b1b2", "scene3d.js?v=ad3da7b1b2", "scene3d-views.js?v=ad3da7b1b2", "scene3d-show.js?v=ad3da7b1b2", "voice.js?v=ad3da7b1b2", "voice-view.js?v=ad3da7b1b2", "examiner.js?v=ad3da7b1b2", "controls.js?v=ad3da7b1b2", "controls-view.js?v=ad3da7b1b2", "air.js?v=ad3da7b1b2", "academy.js?v=ad3da7b1b2", "guide.js?v=ad3da7b1b2", "qrcode.js?v=ad3da7b1b2", "people.js?v=ad3da7b1b2", "menu.js?v=ad3da7b1b2", "boot.js?v=ad3da7b1b2", "app.js?v=ad3da7b1b2", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
