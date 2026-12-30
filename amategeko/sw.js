/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'f0e265b47c', ASSETS = 'amg-assets-44cbc79b74';
var FILES = ["./", "index.html", "styles.css?v=f0e265b47c", "web.css?v=f0e265b47c", "theme.css?v=f0e265b47c", "academy.css?v=f0e265b47c", "people.css?v=f0e265b47c", "play3d.css?v=f0e265b47c", "icons.js?v=f0e265b47c", "web-shim.js?v=f0e265b47c", "cloud.js?v=f0e265b47c", "engine.js?v=f0e265b47c", "reader.js?v=f0e265b47c", "officer.js?v=f0e265b47c", "lights.js?v=f0e265b47c", "diagrams.js?v=f0e265b47c", "drive.js?v=f0e265b47c", "sim.js?v=f0e265b47c", "simview.js?v=f0e265b47c", "play.js?v=f0e265b47c", "plays.js?v=f0e265b47c", "plays2.js?v=f0e265b47c", "plays3d.js?v=f0e265b47c", "vehicle.js?v=f0e265b47c", "yard.js?v=f0e265b47c", "road.js?v=f0e265b47c", "ground3d.js?v=f0e265b47c", "hands3d.js?v=f0e265b47c", "cockpit.js?v=f0e265b47c", "scene3d.js?v=f0e265b47c", "scene3d-views.js?v=f0e265b47c", "scene3d-show.js?v=f0e265b47c", "examiner.js?v=f0e265b47c", "academy.js?v=f0e265b47c", "guide.js?v=f0e265b47c", "qrcode.js?v=f0e265b47c", "people.js?v=f0e265b47c", "boot.js?v=f0e265b47c", "app.js?v=f0e265b47c", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
