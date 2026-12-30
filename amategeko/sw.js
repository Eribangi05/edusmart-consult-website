/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '619e02397d', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=619e02397d", "web.css?v=619e02397d", "theme.css?v=619e02397d", "academy.css?v=619e02397d", "people.css?v=619e02397d", "play3d.css?v=619e02397d", "icons.js?v=619e02397d", "web-shim.js?v=619e02397d", "cloud.js?v=619e02397d", "engine.js?v=619e02397d", "reader.js?v=619e02397d", "officer.js?v=619e02397d", "lights.js?v=619e02397d", "diagrams.js?v=619e02397d", "drive.js?v=619e02397d", "sim.js?v=619e02397d", "simview.js?v=619e02397d", "play.js?v=619e02397d", "plays.js?v=619e02397d", "plays2.js?v=619e02397d", "plays3d.js?v=619e02397d", "vehicle.js?v=619e02397d", "yard.js?v=619e02397d", "road.js?v=619e02397d", "ground3d.js?v=619e02397d", "hands3d.js?v=619e02397d", "cockpit.js?v=619e02397d", "scene3d.js?v=619e02397d", "scene3d-views.js?v=619e02397d", "scene3d-show.js?v=619e02397d", "examiner.js?v=619e02397d", "academy.js?v=619e02397d", "guide.js?v=619e02397d", "qrcode.js?v=619e02397d", "people.js?v=619e02397d", "boot.js?v=619e02397d", "app.js?v=619e02397d", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
