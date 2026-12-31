/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'f06e221ade', ASSETS = 'amg-assets-03cdb69d49';
var FILES = ["./", "index.html", "styles.css?v=f06e221ade", "web.css?v=f06e221ade", "theme.css?v=f06e221ade", "academy.css?v=f06e221ade", "people.css?v=f06e221ade", "play3d.css?v=f06e221ade", "voice.css?v=f06e221ade", "controls.css?v=f06e221ade", "icons.js?v=f06e221ade", "web-shim.js?v=f06e221ade", "cloud.js?v=f06e221ade", "engine.js?v=f06e221ade", "reader.js?v=f06e221ade", "officer.js?v=f06e221ade", "lights.js?v=f06e221ade", "diagrams.js?v=f06e221ade", "drive.js?v=f06e221ade", "sim.js?v=f06e221ade", "simview.js?v=f06e221ade", "play.js?v=f06e221ade", "plays.js?v=f06e221ade", "plays2.js?v=f06e221ade", "plays3d.js?v=f06e221ade", "vehicle.js?v=f06e221ade", "yard.js?v=f06e221ade", "cabin.js?v=f06e221ade", "busanza.js?v=f06e221ade", "busanza-view.js?v=f06e221ade", "road.js?v=f06e221ade", "fleet.js?v=f06e221ade", "traffic.js?v=f06e221ade", "walkers.js?v=f06e221ade", "cameras.js?v=f06e221ade", "landmarks.js?v=f06e221ade", "yards.js?v=f06e221ade", "order.js?v=f06e221ade", "world.js?v=f06e221ade", "route.js?v=f06e221ade", "figures3d.js?v=f06e221ade", "signals3d.js?v=f06e221ade", "ground3d.js?v=f06e221ade", "busanza3d.js?v=f06e221ade", "houses.js?v=f06e221ade", "flora.js?v=f06e221ade", "world3d.js?v=f06e221ade", "hands3d.js?v=f06e221ade", "cockpit.js?v=f06e221ade", "scene3d.js?v=f06e221ade", "scene3d-views.js?v=f06e221ade", "scene3d-show.js?v=f06e221ade", "voice.js?v=f06e221ade", "voice-view.js?v=f06e221ade", "examiner.js?v=f06e221ade", "controls.js?v=f06e221ade", "controls-view.js?v=f06e221ade", "air.js?v=f06e221ade", "academy.js?v=f06e221ade", "guide.js?v=f06e221ade", "qrcode.js?v=f06e221ade", "people.js?v=f06e221ade", "menu.js?v=f06e221ade", "boot.js?v=f06e221ade", "app.js?v=f06e221ade", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
