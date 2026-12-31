/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e618a1a9a3', ASSETS = 'amg-assets-2effe40875';
var FILES = ["./", "index.html", "styles.css?v=e618a1a9a3", "web.css?v=e618a1a9a3", "theme.css?v=e618a1a9a3", "academy.css?v=e618a1a9a3", "people.css?v=e618a1a9a3", "play3d.css?v=e618a1a9a3", "voice.css?v=e618a1a9a3", "controls.css?v=e618a1a9a3", "icons.js?v=e618a1a9a3", "web-shim.js?v=e618a1a9a3", "cloud.js?v=e618a1a9a3", "engine.js?v=e618a1a9a3", "reader.js?v=e618a1a9a3", "officer.js?v=e618a1a9a3", "lights.js?v=e618a1a9a3", "diagrams.js?v=e618a1a9a3", "drive.js?v=e618a1a9a3", "sim.js?v=e618a1a9a3", "simview.js?v=e618a1a9a3", "play.js?v=e618a1a9a3", "plays.js?v=e618a1a9a3", "plays2.js?v=e618a1a9a3", "plays3d.js?v=e618a1a9a3", "vehicle.js?v=e618a1a9a3", "yard.js?v=e618a1a9a3", "cabin.js?v=e618a1a9a3", "busanza.js?v=e618a1a9a3", "busanza-view.js?v=e618a1a9a3", "road.js?v=e618a1a9a3", "fleet.js?v=e618a1a9a3", "traffic.js?v=e618a1a9a3", "walkers.js?v=e618a1a9a3", "cameras.js?v=e618a1a9a3", "landmarks.js?v=e618a1a9a3", "yards.js?v=e618a1a9a3", "order.js?v=e618a1a9a3", "world.js?v=e618a1a9a3", "route.js?v=e618a1a9a3", "figures3d.js?v=e618a1a9a3", "signals3d.js?v=e618a1a9a3", "ground3d.js?v=e618a1a9a3", "busanza3d.js?v=e618a1a9a3", "houses.js?v=e618a1a9a3", "flora.js?v=e618a1a9a3", "world3d.js?v=e618a1a9a3", "hands3d.js?v=e618a1a9a3", "cockpit.js?v=e618a1a9a3", "scene3d.js?v=e618a1a9a3", "scene3d-views.js?v=e618a1a9a3", "scene3d-show.js?v=e618a1a9a3", "voice.js?v=e618a1a9a3", "voice-view.js?v=e618a1a9a3", "examiner.js?v=e618a1a9a3", "controls.js?v=e618a1a9a3", "controls-view.js?v=e618a1a9a3", "air.js?v=e618a1a9a3", "academy.js?v=e618a1a9a3", "guide.js?v=e618a1a9a3", "qrcode.js?v=e618a1a9a3", "people.js?v=e618a1a9a3", "menu.js?v=e618a1a9a3", "boot.js?v=e618a1a9a3", "app.js?v=e618a1a9a3", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
