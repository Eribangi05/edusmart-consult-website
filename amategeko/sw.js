/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'd18fd2f51b', ASSETS = 'amg-assets-5ae5a80e9d';
var FILES = ["./", "index.html", "styles.css?v=d18fd2f51b", "web.css?v=d18fd2f51b", "theme.css?v=d18fd2f51b", "academy.css?v=d18fd2f51b", "people.css?v=d18fd2f51b", "play3d.css?v=d18fd2f51b", "controls.css?v=d18fd2f51b", "icons.js?v=d18fd2f51b", "web-shim.js?v=d18fd2f51b", "cloud.js?v=d18fd2f51b", "engine.js?v=d18fd2f51b", "reader.js?v=d18fd2f51b", "officer.js?v=d18fd2f51b", "lights.js?v=d18fd2f51b", "diagrams.js?v=d18fd2f51b", "drive.js?v=d18fd2f51b", "sim.js?v=d18fd2f51b", "simview.js?v=d18fd2f51b", "play.js?v=d18fd2f51b", "plays.js?v=d18fd2f51b", "plays2.js?v=d18fd2f51b", "plays3d.js?v=d18fd2f51b", "vehicle.js?v=d18fd2f51b", "yard.js?v=d18fd2f51b", "busanza.js?v=d18fd2f51b", "busanza-view.js?v=d18fd2f51b", "road.js?v=d18fd2f51b", "fleet.js?v=d18fd2f51b", "traffic.js?v=d18fd2f51b", "walkers.js?v=d18fd2f51b", "cameras.js?v=d18fd2f51b", "landmarks.js?v=d18fd2f51b", "yards.js?v=d18fd2f51b", "world.js?v=d18fd2f51b", "figures3d.js?v=d18fd2f51b", "ground3d.js?v=d18fd2f51b", "busanza3d.js?v=d18fd2f51b", "houses.js?v=d18fd2f51b", "flora.js?v=d18fd2f51b", "world3d.js?v=d18fd2f51b", "hands3d.js?v=d18fd2f51b", "cockpit.js?v=d18fd2f51b", "scene3d.js?v=d18fd2f51b", "scene3d-views.js?v=d18fd2f51b", "scene3d-show.js?v=d18fd2f51b", "examiner.js?v=d18fd2f51b", "controls.js?v=d18fd2f51b", "controls-view.js?v=d18fd2f51b", "academy.js?v=d18fd2f51b", "guide.js?v=d18fd2f51b", "qrcode.js?v=d18fd2f51b", "people.js?v=d18fd2f51b", "boot.js?v=d18fd2f51b", "app.js?v=d18fd2f51b", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
