/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c0c62eecda', ASSETS = 'amg-assets-73ebdd821e';
var FILES = ["./", "index.html", "styles.css?v=c0c62eecda", "web.css?v=c0c62eecda", "theme.css?v=c0c62eecda", "academy.css?v=c0c62eecda", "people.css?v=c0c62eecda", "play3d.css?v=c0c62eecda", "controls.css?v=c0c62eecda", "icons.js?v=c0c62eecda", "web-shim.js?v=c0c62eecda", "cloud.js?v=c0c62eecda", "engine.js?v=c0c62eecda", "reader.js?v=c0c62eecda", "officer.js?v=c0c62eecda", "lights.js?v=c0c62eecda", "diagrams.js?v=c0c62eecda", "drive.js?v=c0c62eecda", "sim.js?v=c0c62eecda", "simview.js?v=c0c62eecda", "play.js?v=c0c62eecda", "plays.js?v=c0c62eecda", "plays2.js?v=c0c62eecda", "plays3d.js?v=c0c62eecda", "vehicle.js?v=c0c62eecda", "yard.js?v=c0c62eecda", "cabin.js?v=c0c62eecda", "busanza.js?v=c0c62eecda", "busanza-view.js?v=c0c62eecda", "road.js?v=c0c62eecda", "fleet.js?v=c0c62eecda", "traffic.js?v=c0c62eecda", "walkers.js?v=c0c62eecda", "cameras.js?v=c0c62eecda", "landmarks.js?v=c0c62eecda", "yards.js?v=c0c62eecda", "world.js?v=c0c62eecda", "figures3d.js?v=c0c62eecda", "ground3d.js?v=c0c62eecda", "busanza3d.js?v=c0c62eecda", "houses.js?v=c0c62eecda", "flora.js?v=c0c62eecda", "world3d.js?v=c0c62eecda", "hands3d.js?v=c0c62eecda", "cockpit.js?v=c0c62eecda", "scene3d.js?v=c0c62eecda", "scene3d-views.js?v=c0c62eecda", "scene3d-show.js?v=c0c62eecda", "examiner.js?v=c0c62eecda", "controls.js?v=c0c62eecda", "controls-view.js?v=c0c62eecda", "air.js?v=c0c62eecda", "academy.js?v=c0c62eecda", "guide.js?v=c0c62eecda", "qrcode.js?v=c0c62eecda", "people.js?v=c0c62eecda", "menu.js?v=c0c62eecda", "boot.js?v=c0c62eecda", "app.js?v=c0c62eecda", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
