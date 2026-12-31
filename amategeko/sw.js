/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '6a68714f42', ASSETS = 'amg-assets-1e046e80e6';
var FILES = ["./", "index.html", "styles.css?v=6a68714f42", "web.css?v=6a68714f42", "theme.css?v=6a68714f42", "academy.css?v=6a68714f42", "people.css?v=6a68714f42", "play3d.css?v=6a68714f42", "controls.css?v=6a68714f42", "icons.js?v=6a68714f42", "web-shim.js?v=6a68714f42", "cloud.js?v=6a68714f42", "engine.js?v=6a68714f42", "reader.js?v=6a68714f42", "officer.js?v=6a68714f42", "lights.js?v=6a68714f42", "diagrams.js?v=6a68714f42", "drive.js?v=6a68714f42", "sim.js?v=6a68714f42", "simview.js?v=6a68714f42", "play.js?v=6a68714f42", "plays.js?v=6a68714f42", "plays2.js?v=6a68714f42", "plays3d.js?v=6a68714f42", "vehicle.js?v=6a68714f42", "yard.js?v=6a68714f42", "cabin.js?v=6a68714f42", "busanza.js?v=6a68714f42", "busanza-view.js?v=6a68714f42", "road.js?v=6a68714f42", "fleet.js?v=6a68714f42", "traffic.js?v=6a68714f42", "walkers.js?v=6a68714f42", "cameras.js?v=6a68714f42", "landmarks.js?v=6a68714f42", "yards.js?v=6a68714f42", "order.js?v=6a68714f42", "world.js?v=6a68714f42", "route.js?v=6a68714f42", "figures3d.js?v=6a68714f42", "signals3d.js?v=6a68714f42", "ground3d.js?v=6a68714f42", "busanza3d.js?v=6a68714f42", "houses.js?v=6a68714f42", "flora.js?v=6a68714f42", "world3d.js?v=6a68714f42", "hands3d.js?v=6a68714f42", "cockpit.js?v=6a68714f42", "scene3d.js?v=6a68714f42", "scene3d-views.js?v=6a68714f42", "scene3d-show.js?v=6a68714f42", "examiner.js?v=6a68714f42", "controls.js?v=6a68714f42", "controls-view.js?v=6a68714f42", "air.js?v=6a68714f42", "academy.js?v=6a68714f42", "guide.js?v=6a68714f42", "qrcode.js?v=6a68714f42", "people.js?v=6a68714f42", "menu.js?v=6a68714f42", "boot.js?v=6a68714f42", "app.js?v=6a68714f42", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
