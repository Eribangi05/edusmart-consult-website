/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'daaf9ddf4f', ASSETS = 'amg-assets-6bdbafa81c';
var FILES = ["./", "index.html", "styles.css?v=daaf9ddf4f", "web.css?v=daaf9ddf4f", "theme.css?v=daaf9ddf4f", "academy.css?v=daaf9ddf4f", "people.css?v=daaf9ddf4f", "play3d.css?v=daaf9ddf4f", "controls.css?v=daaf9ddf4f", "icons.js?v=daaf9ddf4f", "web-shim.js?v=daaf9ddf4f", "cloud.js?v=daaf9ddf4f", "engine.js?v=daaf9ddf4f", "reader.js?v=daaf9ddf4f", "officer.js?v=daaf9ddf4f", "lights.js?v=daaf9ddf4f", "diagrams.js?v=daaf9ddf4f", "drive.js?v=daaf9ddf4f", "sim.js?v=daaf9ddf4f", "simview.js?v=daaf9ddf4f", "play.js?v=daaf9ddf4f", "plays.js?v=daaf9ddf4f", "plays2.js?v=daaf9ddf4f", "plays3d.js?v=daaf9ddf4f", "vehicle.js?v=daaf9ddf4f", "yard.js?v=daaf9ddf4f", "road.js?v=daaf9ddf4f", "traffic.js?v=daaf9ddf4f", "walkers.js?v=daaf9ddf4f", "landmarks.js?v=daaf9ddf4f", "world.js?v=daaf9ddf4f", "ground3d.js?v=daaf9ddf4f", "world3d.js?v=daaf9ddf4f", "hands3d.js?v=daaf9ddf4f", "cockpit.js?v=daaf9ddf4f", "scene3d.js?v=daaf9ddf4f", "scene3d-views.js?v=daaf9ddf4f", "scene3d-show.js?v=daaf9ddf4f", "examiner.js?v=daaf9ddf4f", "controls.js?v=daaf9ddf4f", "controls-view.js?v=daaf9ddf4f", "academy.js?v=daaf9ddf4f", "guide.js?v=daaf9ddf4f", "qrcode.js?v=daaf9ddf4f", "people.js?v=daaf9ddf4f", "boot.js?v=daaf9ddf4f", "app.js?v=daaf9ddf4f", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
