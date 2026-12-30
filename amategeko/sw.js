/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'f6e98e1901', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=f6e98e1901", "web.css?v=f6e98e1901", "theme.css?v=f6e98e1901", "academy.css?v=f6e98e1901", "people.css?v=f6e98e1901", "play3d.css?v=f6e98e1901", "icons.js?v=f6e98e1901", "web-shim.js?v=f6e98e1901", "cloud.js?v=f6e98e1901", "engine.js?v=f6e98e1901", "reader.js?v=f6e98e1901", "officer.js?v=f6e98e1901", "lights.js?v=f6e98e1901", "diagrams.js?v=f6e98e1901", "drive.js?v=f6e98e1901", "sim.js?v=f6e98e1901", "simview.js?v=f6e98e1901", "play.js?v=f6e98e1901", "plays.js?v=f6e98e1901", "plays2.js?v=f6e98e1901", "plays3d.js?v=f6e98e1901", "vehicle.js?v=f6e98e1901", "yard.js?v=f6e98e1901", "road.js?v=f6e98e1901", "ground3d.js?v=f6e98e1901", "hands3d.js?v=f6e98e1901", "cockpit.js?v=f6e98e1901", "scene3d.js?v=f6e98e1901", "scene3d-views.js?v=f6e98e1901", "scene3d-show.js?v=f6e98e1901", "examiner.js?v=f6e98e1901", "academy.js?v=f6e98e1901", "guide.js?v=f6e98e1901", "qrcode.js?v=f6e98e1901", "people.js?v=f6e98e1901", "boot.js?v=f6e98e1901", "app.js?v=f6e98e1901", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
