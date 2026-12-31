/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e6128c42f9', ASSETS = 'amg-assets-0c02a5416f';
var FILES = ["./", "index.html", "styles.css?v=e6128c42f9", "web.css?v=e6128c42f9", "theme.css?v=e6128c42f9", "academy.css?v=e6128c42f9", "people.css?v=e6128c42f9", "play3d.css?v=e6128c42f9", "voice.css?v=e6128c42f9", "controls.css?v=e6128c42f9", "icons.js?v=e6128c42f9", "web-shim.js?v=e6128c42f9", "cloud.js?v=e6128c42f9", "engine.js?v=e6128c42f9", "reader.js?v=e6128c42f9", "officer.js?v=e6128c42f9", "lights.js?v=e6128c42f9", "diagrams.js?v=e6128c42f9", "drive.js?v=e6128c42f9", "sim.js?v=e6128c42f9", "simview.js?v=e6128c42f9", "play.js?v=e6128c42f9", "plays.js?v=e6128c42f9", "plays2.js?v=e6128c42f9", "plays3d.js?v=e6128c42f9", "vehicle.js?v=e6128c42f9", "yard.js?v=e6128c42f9", "cabin.js?v=e6128c42f9", "busanza.js?v=e6128c42f9", "busanza-view.js?v=e6128c42f9", "road.js?v=e6128c42f9", "fleet.js?v=e6128c42f9", "traffic.js?v=e6128c42f9", "walkers.js?v=e6128c42f9", "cameras.js?v=e6128c42f9", "landmarks.js?v=e6128c42f9", "yards.js?v=e6128c42f9", "order.js?v=e6128c42f9", "world.js?v=e6128c42f9", "route.js?v=e6128c42f9", "figures3d.js?v=e6128c42f9", "signals3d.js?v=e6128c42f9", "ground3d.js?v=e6128c42f9", "busanza3d.js?v=e6128c42f9", "houses.js?v=e6128c42f9", "flora.js?v=e6128c42f9", "world3d.js?v=e6128c42f9", "hands3d.js?v=e6128c42f9", "cockpit.js?v=e6128c42f9", "scene3d.js?v=e6128c42f9", "scene3d-views.js?v=e6128c42f9", "scene3d-show.js?v=e6128c42f9", "voice.js?v=e6128c42f9", "voice-view.js?v=e6128c42f9", "examiner.js?v=e6128c42f9", "controls.js?v=e6128c42f9", "controls-view.js?v=e6128c42f9", "air.js?v=e6128c42f9", "academy.js?v=e6128c42f9", "guide.js?v=e6128c42f9", "qrcode.js?v=e6128c42f9", "people.js?v=e6128c42f9", "menu.js?v=e6128c42f9", "boot.js?v=e6128c42f9", "app.js?v=e6128c42f9", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
