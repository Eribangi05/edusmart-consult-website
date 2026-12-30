/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '5e0c49a7cd', ASSETS = 'amg-assets-636b3d9544';
var FILES = ["./", "index.html", "styles.css?v=5e0c49a7cd", "web.css?v=5e0c49a7cd", "theme.css?v=5e0c49a7cd", "academy.css?v=5e0c49a7cd", "people.css?v=5e0c49a7cd", "play3d.css?v=5e0c49a7cd", "icons.js?v=5e0c49a7cd", "web-shim.js?v=5e0c49a7cd", "cloud.js?v=5e0c49a7cd", "engine.js?v=5e0c49a7cd", "reader.js?v=5e0c49a7cd", "officer.js?v=5e0c49a7cd", "lights.js?v=5e0c49a7cd", "diagrams.js?v=5e0c49a7cd", "drive.js?v=5e0c49a7cd", "sim.js?v=5e0c49a7cd", "simview.js?v=5e0c49a7cd", "play.js?v=5e0c49a7cd", "plays.js?v=5e0c49a7cd", "plays2.js?v=5e0c49a7cd", "plays3d.js?v=5e0c49a7cd", "vehicle.js?v=5e0c49a7cd", "yard.js?v=5e0c49a7cd", "road.js?v=5e0c49a7cd", "ground3d.js?v=5e0c49a7cd", "hands3d.js?v=5e0c49a7cd", "cockpit.js?v=5e0c49a7cd", "scene3d.js?v=5e0c49a7cd", "scene3d-views.js?v=5e0c49a7cd", "scene3d-show.js?v=5e0c49a7cd", "examiner.js?v=5e0c49a7cd", "academy.js?v=5e0c49a7cd", "guide.js?v=5e0c49a7cd", "qrcode.js?v=5e0c49a7cd", "people.js?v=5e0c49a7cd", "boot.js?v=5e0c49a7cd", "app.js?v=5e0c49a7cd", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
