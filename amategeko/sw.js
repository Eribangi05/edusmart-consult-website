/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '6066ae4a10', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=6066ae4a10", "web.css?v=6066ae4a10", "theme.css?v=6066ae4a10", "academy.css?v=6066ae4a10", "people.css?v=6066ae4a10", "play3d.css?v=6066ae4a10", "voice.css?v=6066ae4a10", "controls.css?v=6066ae4a10", "icons.js?v=6066ae4a10", "web-shim.js?v=6066ae4a10", "cloud.js?v=6066ae4a10", "engine.js?v=6066ae4a10", "reader.js?v=6066ae4a10", "officer.js?v=6066ae4a10", "lights.js?v=6066ae4a10", "diagrams.js?v=6066ae4a10", "drive.js?v=6066ae4a10", "sim.js?v=6066ae4a10", "simview.js?v=6066ae4a10", "play.js?v=6066ae4a10", "plays.js?v=6066ae4a10", "plays2.js?v=6066ae4a10", "plays3d.js?v=6066ae4a10", "vehicle.js?v=6066ae4a10", "yard.js?v=6066ae4a10", "cabin.js?v=6066ae4a10", "busanza.js?v=6066ae4a10", "busanza-view.js?v=6066ae4a10", "road.js?v=6066ae4a10", "fleet.js?v=6066ae4a10", "traffic.js?v=6066ae4a10", "walkers.js?v=6066ae4a10", "cameras.js?v=6066ae4a10", "landmarks.js?v=6066ae4a10", "yards.js?v=6066ae4a10", "order.js?v=6066ae4a10", "world.js?v=6066ae4a10", "route.js?v=6066ae4a10", "figures3d.js?v=6066ae4a10", "signals3d.js?v=6066ae4a10", "ground3d.js?v=6066ae4a10", "busanza3d.js?v=6066ae4a10", "houses.js?v=6066ae4a10", "flora.js?v=6066ae4a10", "world3d.js?v=6066ae4a10", "hands3d.js?v=6066ae4a10", "cockpit.js?v=6066ae4a10", "scene3d.js?v=6066ae4a10", "scene3d-views.js?v=6066ae4a10", "scene3d-show.js?v=6066ae4a10", "voice.js?v=6066ae4a10", "voice-view.js?v=6066ae4a10", "examiner.js?v=6066ae4a10", "controls.js?v=6066ae4a10", "controls-view.js?v=6066ae4a10", "air.js?v=6066ae4a10", "academy.js?v=6066ae4a10", "guide.js?v=6066ae4a10", "qrcode.js?v=6066ae4a10", "people.js?v=6066ae4a10", "menu.js?v=6066ae4a10", "boot.js?v=6066ae4a10", "app.js?v=6066ae4a10", "manifest.webmanifest", "data/questions.json?v=6066ae4a10", "data/signs.json?v=6066ae4a10", "data/glossary.json?v=6066ae4a10", "data/lessons.json?v=6066ae4a10", "data/gazette.json?v=6066ae4a10", "data/meta.json?v=6066ae4a10", "data/register.json?v=6066ae4a10", "data/sims.json?v=6066ae4a10", "data/practical-exam.json?v=6066ae4a10", "data/academy.json?v=6066ae4a10", "data/voice.json?v=6066ae4a10", "data/voice-words.json?v=6066ae4a10", "data/countries.json?v=6066ae4a10", "data/places.json?v=6066ae4a10", "data/terms.json?v=6066ae4a10", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
