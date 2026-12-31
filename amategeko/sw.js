/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '94b40c6cdc', ASSETS = 'amg-assets-4b98941070';
var FILES = ["./", "index.html", "styles.css?v=94b40c6cdc", "web.css?v=94b40c6cdc", "theme.css?v=94b40c6cdc", "academy.css?v=94b40c6cdc", "people.css?v=94b40c6cdc", "play3d.css?v=94b40c6cdc", "voice.css?v=94b40c6cdc", "controls.css?v=94b40c6cdc", "icons.js?v=94b40c6cdc", "web-shim.js?v=94b40c6cdc", "cloud.js?v=94b40c6cdc", "engine.js?v=94b40c6cdc", "reader.js?v=94b40c6cdc", "officer.js?v=94b40c6cdc", "lights.js?v=94b40c6cdc", "diagrams.js?v=94b40c6cdc", "drive.js?v=94b40c6cdc", "sim.js?v=94b40c6cdc", "simview.js?v=94b40c6cdc", "play.js?v=94b40c6cdc", "plays.js?v=94b40c6cdc", "plays2.js?v=94b40c6cdc", "plays3d.js?v=94b40c6cdc", "vehicle.js?v=94b40c6cdc", "yard.js?v=94b40c6cdc", "cabin.js?v=94b40c6cdc", "busanza.js?v=94b40c6cdc", "busanza-view.js?v=94b40c6cdc", "road.js?v=94b40c6cdc", "fleet.js?v=94b40c6cdc", "traffic.js?v=94b40c6cdc", "walkers.js?v=94b40c6cdc", "cameras.js?v=94b40c6cdc", "landmarks.js?v=94b40c6cdc", "yards.js?v=94b40c6cdc", "order.js?v=94b40c6cdc", "world.js?v=94b40c6cdc", "route.js?v=94b40c6cdc", "figures3d.js?v=94b40c6cdc", "signals3d.js?v=94b40c6cdc", "ground3d.js?v=94b40c6cdc", "busanza3d.js?v=94b40c6cdc", "houses.js?v=94b40c6cdc", "flora.js?v=94b40c6cdc", "world3d.js?v=94b40c6cdc", "hands3d.js?v=94b40c6cdc", "cockpit.js?v=94b40c6cdc", "scene3d.js?v=94b40c6cdc", "scene3d-views.js?v=94b40c6cdc", "scene3d-show.js?v=94b40c6cdc", "voice.js?v=94b40c6cdc", "voice-view.js?v=94b40c6cdc", "examiner.js?v=94b40c6cdc", "controls.js?v=94b40c6cdc", "controls-view.js?v=94b40c6cdc", "air.js?v=94b40c6cdc", "academy.js?v=94b40c6cdc", "guide.js?v=94b40c6cdc", "qrcode.js?v=94b40c6cdc", "people.js?v=94b40c6cdc", "menu.js?v=94b40c6cdc", "boot.js?v=94b40c6cdc", "app.js?v=94b40c6cdc", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
