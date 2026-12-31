/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'ec6eb553bc', ASSETS = 'amg-assets-e0c1581afb';
var FILES = ["./", "index.html", "styles.css?v=ec6eb553bc", "web.css?v=ec6eb553bc", "theme.css?v=ec6eb553bc", "academy.css?v=ec6eb553bc", "people.css?v=ec6eb553bc", "play3d.css?v=ec6eb553bc", "controls.css?v=ec6eb553bc", "icons.js?v=ec6eb553bc", "web-shim.js?v=ec6eb553bc", "cloud.js?v=ec6eb553bc", "engine.js?v=ec6eb553bc", "reader.js?v=ec6eb553bc", "officer.js?v=ec6eb553bc", "lights.js?v=ec6eb553bc", "diagrams.js?v=ec6eb553bc", "drive.js?v=ec6eb553bc", "sim.js?v=ec6eb553bc", "simview.js?v=ec6eb553bc", "play.js?v=ec6eb553bc", "plays.js?v=ec6eb553bc", "plays2.js?v=ec6eb553bc", "plays3d.js?v=ec6eb553bc", "vehicle.js?v=ec6eb553bc", "yard.js?v=ec6eb553bc", "cabin.js?v=ec6eb553bc", "busanza.js?v=ec6eb553bc", "busanza-view.js?v=ec6eb553bc", "road.js?v=ec6eb553bc", "fleet.js?v=ec6eb553bc", "traffic.js?v=ec6eb553bc", "walkers.js?v=ec6eb553bc", "cameras.js?v=ec6eb553bc", "landmarks.js?v=ec6eb553bc", "yards.js?v=ec6eb553bc", "world.js?v=ec6eb553bc", "figures3d.js?v=ec6eb553bc", "ground3d.js?v=ec6eb553bc", "busanza3d.js?v=ec6eb553bc", "houses.js?v=ec6eb553bc", "flora.js?v=ec6eb553bc", "world3d.js?v=ec6eb553bc", "hands3d.js?v=ec6eb553bc", "cockpit.js?v=ec6eb553bc", "scene3d.js?v=ec6eb553bc", "scene3d-views.js?v=ec6eb553bc", "scene3d-show.js?v=ec6eb553bc", "examiner.js?v=ec6eb553bc", "controls.js?v=ec6eb553bc", "controls-view.js?v=ec6eb553bc", "air.js?v=ec6eb553bc", "academy.js?v=ec6eb553bc", "guide.js?v=ec6eb553bc", "qrcode.js?v=ec6eb553bc", "people.js?v=ec6eb553bc", "boot.js?v=ec6eb553bc", "app.js?v=ec6eb553bc", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
