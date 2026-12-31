/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'de1b901d2e', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=de1b901d2e", "web.css?v=de1b901d2e", "theme.css?v=de1b901d2e", "academy.css?v=de1b901d2e", "people.css?v=de1b901d2e", "play3d.css?v=de1b901d2e", "voice.css?v=de1b901d2e", "controls.css?v=de1b901d2e", "icons.js?v=de1b901d2e", "web-shim.js?v=de1b901d2e", "cloud.js?v=de1b901d2e", "engine.js?v=de1b901d2e", "reader.js?v=de1b901d2e", "officer.js?v=de1b901d2e", "lights.js?v=de1b901d2e", "diagrams.js?v=de1b901d2e", "drive.js?v=de1b901d2e", "sim.js?v=de1b901d2e", "simview.js?v=de1b901d2e", "play.js?v=de1b901d2e", "plays.js?v=de1b901d2e", "plays2.js?v=de1b901d2e", "plays3d.js?v=de1b901d2e", "vehicle.js?v=de1b901d2e", "yard.js?v=de1b901d2e", "cabin.js?v=de1b901d2e", "busanza.js?v=de1b901d2e", "busanza-view.js?v=de1b901d2e", "road.js?v=de1b901d2e", "fleet.js?v=de1b901d2e", "impact.js?v=de1b901d2e", "traffic.js?v=de1b901d2e", "walkers.js?v=de1b901d2e", "cameras.js?v=de1b901d2e", "landmarks.js?v=de1b901d2e", "yards.js?v=de1b901d2e", "order.js?v=de1b901d2e", "world.js?v=de1b901d2e", "route.js?v=de1b901d2e", "figures3d.js?v=de1b901d2e", "signals3d.js?v=de1b901d2e", "ground3d.js?v=de1b901d2e", "busanza3d.js?v=de1b901d2e", "houses.js?v=de1b901d2e", "flora.js?v=de1b901d2e", "world3d.js?v=de1b901d2e", "hands3d.js?v=de1b901d2e", "cockpit.js?v=de1b901d2e", "scene3d.js?v=de1b901d2e", "scene3d-views.js?v=de1b901d2e", "scene3d-show.js?v=de1b901d2e", "voice.js?v=de1b901d2e", "voice-view.js?v=de1b901d2e", "examiner.js?v=de1b901d2e", "controls.js?v=de1b901d2e", "controls-view.js?v=de1b901d2e", "air.js?v=de1b901d2e", "academy.js?v=de1b901d2e", "guide.js?v=de1b901d2e", "qrcode.js?v=de1b901d2e", "people.js?v=de1b901d2e", "menu.js?v=de1b901d2e", "boot.js?v=de1b901d2e", "app.js?v=de1b901d2e", "manifest.webmanifest", "data/questions.json?v=de1b901d2e", "data/signs.json?v=de1b901d2e", "data/glossary.json?v=de1b901d2e", "data/lessons.json?v=de1b901d2e", "data/gazette.json?v=de1b901d2e", "data/meta.json?v=de1b901d2e", "data/register.json?v=de1b901d2e", "data/sims.json?v=de1b901d2e", "data/practical-exam.json?v=de1b901d2e", "data/academy.json?v=de1b901d2e", "data/voice.json?v=de1b901d2e", "data/voice-words.json?v=de1b901d2e", "data/countries.json?v=de1b901d2e", "data/places.json?v=de1b901d2e", "data/terms.json?v=de1b901d2e", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
