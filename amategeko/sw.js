/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b1ae0b48dc', ASSETS = 'amg-assets-9e54ae1f17';
var FILES = ["./", "index.html", "styles.css?v=b1ae0b48dc", "web.css?v=b1ae0b48dc", "theme.css?v=b1ae0b48dc", "academy.css?v=b1ae0b48dc", "people.css?v=b1ae0b48dc", "play3d.css?v=b1ae0b48dc", "controls.css?v=b1ae0b48dc", "icons.js?v=b1ae0b48dc", "web-shim.js?v=b1ae0b48dc", "cloud.js?v=b1ae0b48dc", "engine.js?v=b1ae0b48dc", "reader.js?v=b1ae0b48dc", "officer.js?v=b1ae0b48dc", "lights.js?v=b1ae0b48dc", "diagrams.js?v=b1ae0b48dc", "drive.js?v=b1ae0b48dc", "sim.js?v=b1ae0b48dc", "simview.js?v=b1ae0b48dc", "play.js?v=b1ae0b48dc", "plays.js?v=b1ae0b48dc", "plays2.js?v=b1ae0b48dc", "plays3d.js?v=b1ae0b48dc", "vehicle.js?v=b1ae0b48dc", "yard.js?v=b1ae0b48dc", "cabin.js?v=b1ae0b48dc", "busanza.js?v=b1ae0b48dc", "busanza-view.js?v=b1ae0b48dc", "road.js?v=b1ae0b48dc", "fleet.js?v=b1ae0b48dc", "traffic.js?v=b1ae0b48dc", "walkers.js?v=b1ae0b48dc", "cameras.js?v=b1ae0b48dc", "landmarks.js?v=b1ae0b48dc", "yards.js?v=b1ae0b48dc", "world.js?v=b1ae0b48dc", "route.js?v=b1ae0b48dc", "figures3d.js?v=b1ae0b48dc", "signals3d.js?v=b1ae0b48dc", "ground3d.js?v=b1ae0b48dc", "busanza3d.js?v=b1ae0b48dc", "houses.js?v=b1ae0b48dc", "flora.js?v=b1ae0b48dc", "world3d.js?v=b1ae0b48dc", "hands3d.js?v=b1ae0b48dc", "cockpit.js?v=b1ae0b48dc", "scene3d.js?v=b1ae0b48dc", "scene3d-views.js?v=b1ae0b48dc", "scene3d-show.js?v=b1ae0b48dc", "examiner.js?v=b1ae0b48dc", "controls.js?v=b1ae0b48dc", "controls-view.js?v=b1ae0b48dc", "air.js?v=b1ae0b48dc", "academy.js?v=b1ae0b48dc", "guide.js?v=b1ae0b48dc", "qrcode.js?v=b1ae0b48dc", "people.js?v=b1ae0b48dc", "boot.js?v=b1ae0b48dc", "app.js?v=b1ae0b48dc", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
