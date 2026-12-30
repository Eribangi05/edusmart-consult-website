/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'a276180d77', ASSETS = 'amg-assets-6a15bf7bdb';
var FILES = ["./", "index.html", "styles.css?v=a276180d77", "web.css?v=a276180d77", "theme.css?v=a276180d77", "academy.css?v=a276180d77", "people.css?v=a276180d77", "play3d.css?v=a276180d77", "controls.css?v=a276180d77", "icons.js?v=a276180d77", "web-shim.js?v=a276180d77", "cloud.js?v=a276180d77", "engine.js?v=a276180d77", "reader.js?v=a276180d77", "officer.js?v=a276180d77", "lights.js?v=a276180d77", "diagrams.js?v=a276180d77", "drive.js?v=a276180d77", "sim.js?v=a276180d77", "simview.js?v=a276180d77", "play.js?v=a276180d77", "plays.js?v=a276180d77", "plays2.js?v=a276180d77", "plays3d.js?v=a276180d77", "vehicle.js?v=a276180d77", "yard.js?v=a276180d77", "road.js?v=a276180d77", "traffic.js?v=a276180d77", "walkers.js?v=a276180d77", "world.js?v=a276180d77", "ground3d.js?v=a276180d77", "houses.js?v=a276180d77", "world3d.js?v=a276180d77", "hands3d.js?v=a276180d77", "cockpit.js?v=a276180d77", "scene3d.js?v=a276180d77", "scene3d-views.js?v=a276180d77", "scene3d-show.js?v=a276180d77", "examiner.js?v=a276180d77", "controls.js?v=a276180d77", "controls-view.js?v=a276180d77", "academy.js?v=a276180d77", "guide.js?v=a276180d77", "qrcode.js?v=a276180d77", "people.js?v=a276180d77", "boot.js?v=a276180d77", "app.js?v=a276180d77", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
