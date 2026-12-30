/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '192ceab227', ASSETS = 'amg-assets-4881876b0e';
var FILES = ["./", "index.html", "styles.css?v=192ceab227", "web.css?v=192ceab227", "theme.css?v=192ceab227", "academy.css?v=192ceab227", "people.css?v=192ceab227", "play3d.css?v=192ceab227", "icons.js?v=192ceab227", "web-shim.js?v=192ceab227", "cloud.js?v=192ceab227", "engine.js?v=192ceab227", "reader.js?v=192ceab227", "officer.js?v=192ceab227", "lights.js?v=192ceab227", "diagrams.js?v=192ceab227", "drive.js?v=192ceab227", "sim.js?v=192ceab227", "simview.js?v=192ceab227", "play.js?v=192ceab227", "plays.js?v=192ceab227", "plays2.js?v=192ceab227", "vehicle.js?v=192ceab227", "yard.js?v=192ceab227", "road.js?v=192ceab227", "ground3d.js?v=192ceab227", "cockpit.js?v=192ceab227", "scene3d.js?v=192ceab227", "scene3d-views.js?v=192ceab227", "examiner.js?v=192ceab227", "academy.js?v=192ceab227", "guide.js?v=192ceab227", "qrcode.js?v=192ceab227", "people.js?v=192ceab227", "boot.js?v=192ceab227", "app.js?v=192ceab227", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
