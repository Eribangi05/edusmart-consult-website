/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e7b4d18db7', ASSETS = 'amg-assets-7071001d5c';
var FILES = ["./", "index.html", "styles.css?v=e7b4d18db7", "web.css?v=e7b4d18db7", "theme.css?v=e7b4d18db7", "academy.css?v=e7b4d18db7", "people.css?v=e7b4d18db7", "play3d.css?v=e7b4d18db7", "controls.css?v=e7b4d18db7", "icons.js?v=e7b4d18db7", "web-shim.js?v=e7b4d18db7", "cloud.js?v=e7b4d18db7", "engine.js?v=e7b4d18db7", "reader.js?v=e7b4d18db7", "officer.js?v=e7b4d18db7", "lights.js?v=e7b4d18db7", "diagrams.js?v=e7b4d18db7", "drive.js?v=e7b4d18db7", "sim.js?v=e7b4d18db7", "simview.js?v=e7b4d18db7", "play.js?v=e7b4d18db7", "plays.js?v=e7b4d18db7", "plays2.js?v=e7b4d18db7", "plays3d.js?v=e7b4d18db7", "vehicle.js?v=e7b4d18db7", "yard.js?v=e7b4d18db7", "road.js?v=e7b4d18db7", "traffic.js?v=e7b4d18db7", "walkers.js?v=e7b4d18db7", "world.js?v=e7b4d18db7", "ground3d.js?v=e7b4d18db7", "world3d.js?v=e7b4d18db7", "hands3d.js?v=e7b4d18db7", "cockpit.js?v=e7b4d18db7", "scene3d.js?v=e7b4d18db7", "scene3d-views.js?v=e7b4d18db7", "scene3d-show.js?v=e7b4d18db7", "examiner.js?v=e7b4d18db7", "controls.js?v=e7b4d18db7", "controls-view.js?v=e7b4d18db7", "academy.js?v=e7b4d18db7", "guide.js?v=e7b4d18db7", "qrcode.js?v=e7b4d18db7", "people.js?v=e7b4d18db7", "boot.js?v=e7b4d18db7", "app.js?v=e7b4d18db7", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
