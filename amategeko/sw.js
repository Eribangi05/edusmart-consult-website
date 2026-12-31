/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '7f34cd04ed', ASSETS = 'amg-assets-4b98941070';
var FILES = ["./", "index.html", "styles.css?v=7f34cd04ed", "web.css?v=7f34cd04ed", "theme.css?v=7f34cd04ed", "academy.css?v=7f34cd04ed", "people.css?v=7f34cd04ed", "play3d.css?v=7f34cd04ed", "voice.css?v=7f34cd04ed", "controls.css?v=7f34cd04ed", "icons.js?v=7f34cd04ed", "web-shim.js?v=7f34cd04ed", "cloud.js?v=7f34cd04ed", "engine.js?v=7f34cd04ed", "reader.js?v=7f34cd04ed", "officer.js?v=7f34cd04ed", "lights.js?v=7f34cd04ed", "diagrams.js?v=7f34cd04ed", "drive.js?v=7f34cd04ed", "sim.js?v=7f34cd04ed", "simview.js?v=7f34cd04ed", "play.js?v=7f34cd04ed", "plays.js?v=7f34cd04ed", "plays2.js?v=7f34cd04ed", "plays3d.js?v=7f34cd04ed", "vehicle.js?v=7f34cd04ed", "yard.js?v=7f34cd04ed", "cabin.js?v=7f34cd04ed", "busanza.js?v=7f34cd04ed", "busanza-view.js?v=7f34cd04ed", "road.js?v=7f34cd04ed", "fleet.js?v=7f34cd04ed", "traffic.js?v=7f34cd04ed", "walkers.js?v=7f34cd04ed", "cameras.js?v=7f34cd04ed", "landmarks.js?v=7f34cd04ed", "yards.js?v=7f34cd04ed", "order.js?v=7f34cd04ed", "world.js?v=7f34cd04ed", "route.js?v=7f34cd04ed", "figures3d.js?v=7f34cd04ed", "signals3d.js?v=7f34cd04ed", "ground3d.js?v=7f34cd04ed", "busanza3d.js?v=7f34cd04ed", "houses.js?v=7f34cd04ed", "flora.js?v=7f34cd04ed", "world3d.js?v=7f34cd04ed", "hands3d.js?v=7f34cd04ed", "cockpit.js?v=7f34cd04ed", "scene3d.js?v=7f34cd04ed", "scene3d-views.js?v=7f34cd04ed", "scene3d-show.js?v=7f34cd04ed", "voice.js?v=7f34cd04ed", "voice-view.js?v=7f34cd04ed", "examiner.js?v=7f34cd04ed", "controls.js?v=7f34cd04ed", "controls-view.js?v=7f34cd04ed", "air.js?v=7f34cd04ed", "academy.js?v=7f34cd04ed", "guide.js?v=7f34cd04ed", "qrcode.js?v=7f34cd04ed", "people.js?v=7f34cd04ed", "menu.js?v=7f34cd04ed", "boot.js?v=7f34cd04ed", "app.js?v=7f34cd04ed", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
