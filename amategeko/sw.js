/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '1fc509a0dd', ASSETS = 'amg-assets-94a0e9cab3';
var FILES = ["./", "index.html", "styles.css?v=1fc509a0dd", "web.css?v=1fc509a0dd", "theme.css?v=1fc509a0dd", "academy.css?v=1fc509a0dd", "people.css?v=1fc509a0dd", "play3d.css?v=1fc509a0dd", "controls.css?v=1fc509a0dd", "icons.js?v=1fc509a0dd", "web-shim.js?v=1fc509a0dd", "cloud.js?v=1fc509a0dd", "engine.js?v=1fc509a0dd", "reader.js?v=1fc509a0dd", "officer.js?v=1fc509a0dd", "lights.js?v=1fc509a0dd", "diagrams.js?v=1fc509a0dd", "drive.js?v=1fc509a0dd", "sim.js?v=1fc509a0dd", "simview.js?v=1fc509a0dd", "play.js?v=1fc509a0dd", "plays.js?v=1fc509a0dd", "plays2.js?v=1fc509a0dd", "plays3d.js?v=1fc509a0dd", "vehicle.js?v=1fc509a0dd", "yard.js?v=1fc509a0dd", "road.js?v=1fc509a0dd", "traffic.js?v=1fc509a0dd", "walkers.js?v=1fc509a0dd", "landmarks.js?v=1fc509a0dd", "world.js?v=1fc509a0dd", "ground3d.js?v=1fc509a0dd", "houses.js?v=1fc509a0dd", "world3d.js?v=1fc509a0dd", "hands3d.js?v=1fc509a0dd", "cockpit.js?v=1fc509a0dd", "scene3d.js?v=1fc509a0dd", "scene3d-views.js?v=1fc509a0dd", "scene3d-show.js?v=1fc509a0dd", "examiner.js?v=1fc509a0dd", "controls.js?v=1fc509a0dd", "controls-view.js?v=1fc509a0dd", "academy.js?v=1fc509a0dd", "guide.js?v=1fc509a0dd", "qrcode.js?v=1fc509a0dd", "people.js?v=1fc509a0dd", "boot.js?v=1fc509a0dd", "app.js?v=1fc509a0dd", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
