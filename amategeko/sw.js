/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '3212fd2374', ASSETS = 'amg-assets-63353c9fa3';
var FILES = ["./", "index.html", "styles.css?v=3212fd2374", "web.css?v=3212fd2374", "theme.css?v=3212fd2374", "academy.css?v=3212fd2374", "people.css?v=3212fd2374", "play3d.css?v=3212fd2374", "voice.css?v=3212fd2374", "controls.css?v=3212fd2374", "icons.js?v=3212fd2374", "web-shim.js?v=3212fd2374", "cloud.js?v=3212fd2374", "engine.js?v=3212fd2374", "reader.js?v=3212fd2374", "officer.js?v=3212fd2374", "lights.js?v=3212fd2374", "diagrams.js?v=3212fd2374", "drive.js?v=3212fd2374", "sim.js?v=3212fd2374", "simview.js?v=3212fd2374", "play.js?v=3212fd2374", "plays.js?v=3212fd2374", "plays2.js?v=3212fd2374", "plays3d.js?v=3212fd2374", "vehicle.js?v=3212fd2374", "yard.js?v=3212fd2374", "cabin.js?v=3212fd2374", "busanza.js?v=3212fd2374", "busanza-view.js?v=3212fd2374", "road.js?v=3212fd2374", "fleet.js?v=3212fd2374", "traffic.js?v=3212fd2374", "walkers.js?v=3212fd2374", "cameras.js?v=3212fd2374", "landmarks.js?v=3212fd2374", "yards.js?v=3212fd2374", "order.js?v=3212fd2374", "world.js?v=3212fd2374", "route.js?v=3212fd2374", "figures3d.js?v=3212fd2374", "signals3d.js?v=3212fd2374", "ground3d.js?v=3212fd2374", "busanza3d.js?v=3212fd2374", "houses.js?v=3212fd2374", "flora.js?v=3212fd2374", "world3d.js?v=3212fd2374", "hands3d.js?v=3212fd2374", "cockpit.js?v=3212fd2374", "scene3d.js?v=3212fd2374", "scene3d-views.js?v=3212fd2374", "scene3d-show.js?v=3212fd2374", "voice.js?v=3212fd2374", "voice-view.js?v=3212fd2374", "examiner.js?v=3212fd2374", "controls.js?v=3212fd2374", "controls-view.js?v=3212fd2374", "air.js?v=3212fd2374", "academy.js?v=3212fd2374", "guide.js?v=3212fd2374", "qrcode.js?v=3212fd2374", "people.js?v=3212fd2374", "menu.js?v=3212fd2374", "boot.js?v=3212fd2374", "app.js?v=3212fd2374", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
