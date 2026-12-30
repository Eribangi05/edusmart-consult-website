/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '2414536a0d', ASSETS = 'amg-assets-cd95eb72c6';
var FILES = ["./", "index.html", "styles.css?v=2414536a0d", "web.css?v=2414536a0d", "theme.css?v=2414536a0d", "academy.css?v=2414536a0d", "people.css?v=2414536a0d", "play3d.css?v=2414536a0d", "controls.css?v=2414536a0d", "icons.js?v=2414536a0d", "web-shim.js?v=2414536a0d", "cloud.js?v=2414536a0d", "engine.js?v=2414536a0d", "reader.js?v=2414536a0d", "officer.js?v=2414536a0d", "lights.js?v=2414536a0d", "diagrams.js?v=2414536a0d", "drive.js?v=2414536a0d", "sim.js?v=2414536a0d", "simview.js?v=2414536a0d", "play.js?v=2414536a0d", "plays.js?v=2414536a0d", "plays2.js?v=2414536a0d", "plays3d.js?v=2414536a0d", "vehicle.js?v=2414536a0d", "yard.js?v=2414536a0d", "road.js?v=2414536a0d", "world.js?v=2414536a0d", "ground3d.js?v=2414536a0d", "world3d.js?v=2414536a0d", "hands3d.js?v=2414536a0d", "cockpit.js?v=2414536a0d", "scene3d.js?v=2414536a0d", "scene3d-views.js?v=2414536a0d", "scene3d-show.js?v=2414536a0d", "examiner.js?v=2414536a0d", "controls.js?v=2414536a0d", "controls-view.js?v=2414536a0d", "academy.js?v=2414536a0d", "guide.js?v=2414536a0d", "qrcode.js?v=2414536a0d", "people.js?v=2414536a0d", "boot.js?v=2414536a0d", "app.js?v=2414536a0d", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
