/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '61b1df3546', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=61b1df3546", "web.css?v=61b1df3546", "theme.css?v=61b1df3546", "academy.css?v=61b1df3546", "people.css?v=61b1df3546", "play3d.css?v=61b1df3546", "voice.css?v=61b1df3546", "controls.css?v=61b1df3546", "icons.js?v=61b1df3546", "web-shim.js?v=61b1df3546", "cloud.js?v=61b1df3546", "engine.js?v=61b1df3546", "reader.js?v=61b1df3546", "officer.js?v=61b1df3546", "lights.js?v=61b1df3546", "diagrams.js?v=61b1df3546", "drive.js?v=61b1df3546", "sim.js?v=61b1df3546", "simview.js?v=61b1df3546", "play.js?v=61b1df3546", "plays.js?v=61b1df3546", "plays2.js?v=61b1df3546", "plays3d.js?v=61b1df3546", "vehicle.js?v=61b1df3546", "yard.js?v=61b1df3546", "cabin.js?v=61b1df3546", "busanza.js?v=61b1df3546", "busanza-view.js?v=61b1df3546", "road.js?v=61b1df3546", "fleet.js?v=61b1df3546", "traffic.js?v=61b1df3546", "walkers.js?v=61b1df3546", "cameras.js?v=61b1df3546", "landmarks.js?v=61b1df3546", "yards.js?v=61b1df3546", "order.js?v=61b1df3546", "world.js?v=61b1df3546", "route.js?v=61b1df3546", "figures3d.js?v=61b1df3546", "signals3d.js?v=61b1df3546", "ground3d.js?v=61b1df3546", "busanza3d.js?v=61b1df3546", "houses.js?v=61b1df3546", "flora.js?v=61b1df3546", "world3d.js?v=61b1df3546", "hands3d.js?v=61b1df3546", "cockpit.js?v=61b1df3546", "scene3d.js?v=61b1df3546", "scene3d-views.js?v=61b1df3546", "scene3d-show.js?v=61b1df3546", "voice.js?v=61b1df3546", "voice-view.js?v=61b1df3546", "examiner.js?v=61b1df3546", "controls.js?v=61b1df3546", "controls-view.js?v=61b1df3546", "air.js?v=61b1df3546", "academy.js?v=61b1df3546", "guide.js?v=61b1df3546", "qrcode.js?v=61b1df3546", "people.js?v=61b1df3546", "menu.js?v=61b1df3546", "boot.js?v=61b1df3546", "app.js?v=61b1df3546", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
