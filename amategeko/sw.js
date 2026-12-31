/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '0551312e6b', ASSETS = 'amg-assets-1e046e80e6';
var FILES = ["./", "index.html", "styles.css?v=0551312e6b", "web.css?v=0551312e6b", "theme.css?v=0551312e6b", "academy.css?v=0551312e6b", "people.css?v=0551312e6b", "play3d.css?v=0551312e6b", "controls.css?v=0551312e6b", "icons.js?v=0551312e6b", "web-shim.js?v=0551312e6b", "cloud.js?v=0551312e6b", "engine.js?v=0551312e6b", "reader.js?v=0551312e6b", "officer.js?v=0551312e6b", "lights.js?v=0551312e6b", "diagrams.js?v=0551312e6b", "drive.js?v=0551312e6b", "sim.js?v=0551312e6b", "simview.js?v=0551312e6b", "play.js?v=0551312e6b", "plays.js?v=0551312e6b", "plays2.js?v=0551312e6b", "plays3d.js?v=0551312e6b", "vehicle.js?v=0551312e6b", "yard.js?v=0551312e6b", "cabin.js?v=0551312e6b", "busanza.js?v=0551312e6b", "busanza-view.js?v=0551312e6b", "road.js?v=0551312e6b", "fleet.js?v=0551312e6b", "traffic.js?v=0551312e6b", "walkers.js?v=0551312e6b", "cameras.js?v=0551312e6b", "landmarks.js?v=0551312e6b", "yards.js?v=0551312e6b", "order.js?v=0551312e6b", "world.js?v=0551312e6b", "route.js?v=0551312e6b", "figures3d.js?v=0551312e6b", "signals3d.js?v=0551312e6b", "ground3d.js?v=0551312e6b", "busanza3d.js?v=0551312e6b", "houses.js?v=0551312e6b", "flora.js?v=0551312e6b", "world3d.js?v=0551312e6b", "hands3d.js?v=0551312e6b", "cockpit.js?v=0551312e6b", "scene3d.js?v=0551312e6b", "scene3d-views.js?v=0551312e6b", "scene3d-show.js?v=0551312e6b", "examiner.js?v=0551312e6b", "controls.js?v=0551312e6b", "controls-view.js?v=0551312e6b", "air.js?v=0551312e6b", "academy.js?v=0551312e6b", "guide.js?v=0551312e6b", "qrcode.js?v=0551312e6b", "people.js?v=0551312e6b", "boot.js?v=0551312e6b", "app.js?v=0551312e6b", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
