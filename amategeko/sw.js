/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b2aa8e9f3b', ASSETS = 'amg-assets-e01b352a0c';
var FILES = ["./", "index.html", "styles.css?v=b2aa8e9f3b", "web.css?v=b2aa8e9f3b", "theme.css?v=b2aa8e9f3b", "academy.css?v=b2aa8e9f3b", "people.css?v=b2aa8e9f3b", "play3d.css?v=b2aa8e9f3b", "controls.css?v=b2aa8e9f3b", "icons.js?v=b2aa8e9f3b", "web-shim.js?v=b2aa8e9f3b", "cloud.js?v=b2aa8e9f3b", "engine.js?v=b2aa8e9f3b", "reader.js?v=b2aa8e9f3b", "officer.js?v=b2aa8e9f3b", "lights.js?v=b2aa8e9f3b", "diagrams.js?v=b2aa8e9f3b", "drive.js?v=b2aa8e9f3b", "sim.js?v=b2aa8e9f3b", "simview.js?v=b2aa8e9f3b", "play.js?v=b2aa8e9f3b", "plays.js?v=b2aa8e9f3b", "plays2.js?v=b2aa8e9f3b", "plays3d.js?v=b2aa8e9f3b", "vehicle.js?v=b2aa8e9f3b", "yard.js?v=b2aa8e9f3b", "road.js?v=b2aa8e9f3b", "traffic.js?v=b2aa8e9f3b", "walkers.js?v=b2aa8e9f3b", "landmarks.js?v=b2aa8e9f3b", "world.js?v=b2aa8e9f3b", "ground3d.js?v=b2aa8e9f3b", "houses.js?v=b2aa8e9f3b", "world3d.js?v=b2aa8e9f3b", "hands3d.js?v=b2aa8e9f3b", "cockpit.js?v=b2aa8e9f3b", "scene3d.js?v=b2aa8e9f3b", "scene3d-views.js?v=b2aa8e9f3b", "scene3d-show.js?v=b2aa8e9f3b", "examiner.js?v=b2aa8e9f3b", "controls.js?v=b2aa8e9f3b", "controls-view.js?v=b2aa8e9f3b", "academy.js?v=b2aa8e9f3b", "guide.js?v=b2aa8e9f3b", "qrcode.js?v=b2aa8e9f3b", "people.js?v=b2aa8e9f3b", "boot.js?v=b2aa8e9f3b", "app.js?v=b2aa8e9f3b", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
