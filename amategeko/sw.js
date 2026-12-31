/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '760fa654cb', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=760fa654cb", "web.css?v=760fa654cb", "theme.css?v=760fa654cb", "academy.css?v=760fa654cb", "people.css?v=760fa654cb", "play3d.css?v=760fa654cb", "voice.css?v=760fa654cb", "controls.css?v=760fa654cb", "icons.js?v=760fa654cb", "web-shim.js?v=760fa654cb", "cloud.js?v=760fa654cb", "engine.js?v=760fa654cb", "reader.js?v=760fa654cb", "officer.js?v=760fa654cb", "lights.js?v=760fa654cb", "diagrams.js?v=760fa654cb", "drive.js?v=760fa654cb", "sim.js?v=760fa654cb", "simview.js?v=760fa654cb", "play.js?v=760fa654cb", "plays.js?v=760fa654cb", "plays2.js?v=760fa654cb", "plays3d.js?v=760fa654cb", "vehicle.js?v=760fa654cb", "yard.js?v=760fa654cb", "cabin.js?v=760fa654cb", "busanza.js?v=760fa654cb", "busanza-view.js?v=760fa654cb", "road.js?v=760fa654cb", "fleet.js?v=760fa654cb", "traffic.js?v=760fa654cb", "walkers.js?v=760fa654cb", "cameras.js?v=760fa654cb", "landmarks.js?v=760fa654cb", "yards.js?v=760fa654cb", "order.js?v=760fa654cb", "world.js?v=760fa654cb", "route.js?v=760fa654cb", "figures3d.js?v=760fa654cb", "signals3d.js?v=760fa654cb", "ground3d.js?v=760fa654cb", "busanza3d.js?v=760fa654cb", "houses.js?v=760fa654cb", "flora.js?v=760fa654cb", "world3d.js?v=760fa654cb", "hands3d.js?v=760fa654cb", "cockpit.js?v=760fa654cb", "scene3d.js?v=760fa654cb", "scene3d-views.js?v=760fa654cb", "scene3d-show.js?v=760fa654cb", "voice.js?v=760fa654cb", "voice-view.js?v=760fa654cb", "examiner.js?v=760fa654cb", "controls.js?v=760fa654cb", "controls-view.js?v=760fa654cb", "air.js?v=760fa654cb", "academy.js?v=760fa654cb", "guide.js?v=760fa654cb", "qrcode.js?v=760fa654cb", "people.js?v=760fa654cb", "menu.js?v=760fa654cb", "boot.js?v=760fa654cb", "app.js?v=760fa654cb", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
