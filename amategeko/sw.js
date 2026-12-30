/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'bae6e763c0', ASSETS = 'amg-assets-636b3d9544';
var FILES = ["./", "index.html", "styles.css?v=bae6e763c0", "web.css?v=bae6e763c0", "theme.css?v=bae6e763c0", "academy.css?v=bae6e763c0", "people.css?v=bae6e763c0", "play3d.css?v=bae6e763c0", "icons.js?v=bae6e763c0", "web-shim.js?v=bae6e763c0", "cloud.js?v=bae6e763c0", "engine.js?v=bae6e763c0", "reader.js?v=bae6e763c0", "officer.js?v=bae6e763c0", "lights.js?v=bae6e763c0", "diagrams.js?v=bae6e763c0", "drive.js?v=bae6e763c0", "sim.js?v=bae6e763c0", "simview.js?v=bae6e763c0", "play.js?v=bae6e763c0", "plays.js?v=bae6e763c0", "plays2.js?v=bae6e763c0", "plays3d.js?v=bae6e763c0", "vehicle.js?v=bae6e763c0", "yard.js?v=bae6e763c0", "road.js?v=bae6e763c0", "ground3d.js?v=bae6e763c0", "hands3d.js?v=bae6e763c0", "cockpit.js?v=bae6e763c0", "scene3d.js?v=bae6e763c0", "scene3d-views.js?v=bae6e763c0", "scene3d-show.js?v=bae6e763c0", "examiner.js?v=bae6e763c0", "academy.js?v=bae6e763c0", "guide.js?v=bae6e763c0", "qrcode.js?v=bae6e763c0", "people.js?v=bae6e763c0", "boot.js?v=bae6e763c0", "app.js?v=bae6e763c0", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
