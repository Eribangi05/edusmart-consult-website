/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e97963a204', ASSETS = 'amg-assets-73ebdd821e';
var FILES = ["./", "index.html", "styles.css?v=e97963a204", "web.css?v=e97963a204", "theme.css?v=e97963a204", "academy.css?v=e97963a204", "people.css?v=e97963a204", "play3d.css?v=e97963a204", "controls.css?v=e97963a204", "icons.js?v=e97963a204", "web-shim.js?v=e97963a204", "cloud.js?v=e97963a204", "engine.js?v=e97963a204", "reader.js?v=e97963a204", "officer.js?v=e97963a204", "lights.js?v=e97963a204", "diagrams.js?v=e97963a204", "drive.js?v=e97963a204", "sim.js?v=e97963a204", "simview.js?v=e97963a204", "play.js?v=e97963a204", "plays.js?v=e97963a204", "plays2.js?v=e97963a204", "plays3d.js?v=e97963a204", "vehicle.js?v=e97963a204", "yard.js?v=e97963a204", "cabin.js?v=e97963a204", "busanza.js?v=e97963a204", "busanza-view.js?v=e97963a204", "road.js?v=e97963a204", "fleet.js?v=e97963a204", "traffic.js?v=e97963a204", "walkers.js?v=e97963a204", "cameras.js?v=e97963a204", "landmarks.js?v=e97963a204", "yards.js?v=e97963a204", "world.js?v=e97963a204", "figures3d.js?v=e97963a204", "ground3d.js?v=e97963a204", "busanza3d.js?v=e97963a204", "houses.js?v=e97963a204", "flora.js?v=e97963a204", "world3d.js?v=e97963a204", "hands3d.js?v=e97963a204", "cockpit.js?v=e97963a204", "scene3d.js?v=e97963a204", "scene3d-views.js?v=e97963a204", "scene3d-show.js?v=e97963a204", "examiner.js?v=e97963a204", "controls.js?v=e97963a204", "controls-view.js?v=e97963a204", "air.js?v=e97963a204", "academy.js?v=e97963a204", "guide.js?v=e97963a204", "qrcode.js?v=e97963a204", "people.js?v=e97963a204", "boot.js?v=e97963a204", "app.js?v=e97963a204", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
