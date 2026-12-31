/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '614e95c8e7', ASSETS = 'amg-assets-0c02a5416f';
var FILES = ["./", "index.html", "styles.css?v=614e95c8e7", "web.css?v=614e95c8e7", "theme.css?v=614e95c8e7", "academy.css?v=614e95c8e7", "people.css?v=614e95c8e7", "play3d.css?v=614e95c8e7", "voice.css?v=614e95c8e7", "controls.css?v=614e95c8e7", "icons.js?v=614e95c8e7", "web-shim.js?v=614e95c8e7", "cloud.js?v=614e95c8e7", "engine.js?v=614e95c8e7", "reader.js?v=614e95c8e7", "officer.js?v=614e95c8e7", "lights.js?v=614e95c8e7", "diagrams.js?v=614e95c8e7", "drive.js?v=614e95c8e7", "sim.js?v=614e95c8e7", "simview.js?v=614e95c8e7", "play.js?v=614e95c8e7", "plays.js?v=614e95c8e7", "plays2.js?v=614e95c8e7", "plays3d.js?v=614e95c8e7", "vehicle.js?v=614e95c8e7", "yard.js?v=614e95c8e7", "cabin.js?v=614e95c8e7", "busanza.js?v=614e95c8e7", "busanza-view.js?v=614e95c8e7", "road.js?v=614e95c8e7", "fleet.js?v=614e95c8e7", "traffic.js?v=614e95c8e7", "walkers.js?v=614e95c8e7", "cameras.js?v=614e95c8e7", "landmarks.js?v=614e95c8e7", "yards.js?v=614e95c8e7", "order.js?v=614e95c8e7", "world.js?v=614e95c8e7", "route.js?v=614e95c8e7", "figures3d.js?v=614e95c8e7", "signals3d.js?v=614e95c8e7", "ground3d.js?v=614e95c8e7", "busanza3d.js?v=614e95c8e7", "houses.js?v=614e95c8e7", "flora.js?v=614e95c8e7", "world3d.js?v=614e95c8e7", "hands3d.js?v=614e95c8e7", "cockpit.js?v=614e95c8e7", "scene3d.js?v=614e95c8e7", "scene3d-views.js?v=614e95c8e7", "scene3d-show.js?v=614e95c8e7", "voice.js?v=614e95c8e7", "voice-view.js?v=614e95c8e7", "examiner.js?v=614e95c8e7", "controls.js?v=614e95c8e7", "controls-view.js?v=614e95c8e7", "air.js?v=614e95c8e7", "academy.js?v=614e95c8e7", "guide.js?v=614e95c8e7", "qrcode.js?v=614e95c8e7", "people.js?v=614e95c8e7", "menu.js?v=614e95c8e7", "boot.js?v=614e95c8e7", "app.js?v=614e95c8e7", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
