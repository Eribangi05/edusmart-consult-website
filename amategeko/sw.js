/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '658fa2c978', ASSETS = 'amg-assets-5ae5a80e9d';
var FILES = ["./", "index.html", "styles.css?v=658fa2c978", "web.css?v=658fa2c978", "theme.css?v=658fa2c978", "academy.css?v=658fa2c978", "people.css?v=658fa2c978", "play3d.css?v=658fa2c978", "controls.css?v=658fa2c978", "icons.js?v=658fa2c978", "web-shim.js?v=658fa2c978", "cloud.js?v=658fa2c978", "engine.js?v=658fa2c978", "reader.js?v=658fa2c978", "officer.js?v=658fa2c978", "lights.js?v=658fa2c978", "diagrams.js?v=658fa2c978", "drive.js?v=658fa2c978", "sim.js?v=658fa2c978", "simview.js?v=658fa2c978", "play.js?v=658fa2c978", "plays.js?v=658fa2c978", "plays2.js?v=658fa2c978", "plays3d.js?v=658fa2c978", "vehicle.js?v=658fa2c978", "yard.js?v=658fa2c978", "road.js?v=658fa2c978", "fleet.js?v=658fa2c978", "traffic.js?v=658fa2c978", "walkers.js?v=658fa2c978", "cameras.js?v=658fa2c978", "landmarks.js?v=658fa2c978", "yards.js?v=658fa2c978", "world.js?v=658fa2c978", "figures3d.js?v=658fa2c978", "ground3d.js?v=658fa2c978", "houses.js?v=658fa2c978", "flora.js?v=658fa2c978", "world3d.js?v=658fa2c978", "hands3d.js?v=658fa2c978", "cockpit.js?v=658fa2c978", "scene3d.js?v=658fa2c978", "scene3d-views.js?v=658fa2c978", "scene3d-show.js?v=658fa2c978", "examiner.js?v=658fa2c978", "controls.js?v=658fa2c978", "controls-view.js?v=658fa2c978", "academy.js?v=658fa2c978", "guide.js?v=658fa2c978", "qrcode.js?v=658fa2c978", "people.js?v=658fa2c978", "boot.js?v=658fa2c978", "app.js?v=658fa2c978", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
