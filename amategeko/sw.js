/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '6ba3ff302d', ASSETS = 'amg-assets-73ebdd821e';
var FILES = ["./", "index.html", "styles.css?v=6ba3ff302d", "web.css?v=6ba3ff302d", "theme.css?v=6ba3ff302d", "academy.css?v=6ba3ff302d", "people.css?v=6ba3ff302d", "play3d.css?v=6ba3ff302d", "controls.css?v=6ba3ff302d", "icons.js?v=6ba3ff302d", "web-shim.js?v=6ba3ff302d", "cloud.js?v=6ba3ff302d", "engine.js?v=6ba3ff302d", "reader.js?v=6ba3ff302d", "officer.js?v=6ba3ff302d", "lights.js?v=6ba3ff302d", "diagrams.js?v=6ba3ff302d", "drive.js?v=6ba3ff302d", "sim.js?v=6ba3ff302d", "simview.js?v=6ba3ff302d", "play.js?v=6ba3ff302d", "plays.js?v=6ba3ff302d", "plays2.js?v=6ba3ff302d", "plays3d.js?v=6ba3ff302d", "vehicle.js?v=6ba3ff302d", "yard.js?v=6ba3ff302d", "cabin.js?v=6ba3ff302d", "busanza.js?v=6ba3ff302d", "busanza-view.js?v=6ba3ff302d", "road.js?v=6ba3ff302d", "fleet.js?v=6ba3ff302d", "traffic.js?v=6ba3ff302d", "walkers.js?v=6ba3ff302d", "cameras.js?v=6ba3ff302d", "landmarks.js?v=6ba3ff302d", "yards.js?v=6ba3ff302d", "world.js?v=6ba3ff302d", "figures3d.js?v=6ba3ff302d", "ground3d.js?v=6ba3ff302d", "busanza3d.js?v=6ba3ff302d", "houses.js?v=6ba3ff302d", "flora.js?v=6ba3ff302d", "world3d.js?v=6ba3ff302d", "hands3d.js?v=6ba3ff302d", "cockpit.js?v=6ba3ff302d", "scene3d.js?v=6ba3ff302d", "scene3d-views.js?v=6ba3ff302d", "scene3d-show.js?v=6ba3ff302d", "examiner.js?v=6ba3ff302d", "controls.js?v=6ba3ff302d", "controls-view.js?v=6ba3ff302d", "air.js?v=6ba3ff302d", "academy.js?v=6ba3ff302d", "guide.js?v=6ba3ff302d", "qrcode.js?v=6ba3ff302d", "people.js?v=6ba3ff302d", "menu.js?v=6ba3ff302d", "boot.js?v=6ba3ff302d", "app.js?v=6ba3ff302d", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
