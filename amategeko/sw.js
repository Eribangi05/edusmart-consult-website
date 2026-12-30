/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '90d6d8d104', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=90d6d8d104", "web.css?v=90d6d8d104", "theme.css?v=90d6d8d104", "academy.css?v=90d6d8d104", "people.css?v=90d6d8d104", "play3d.css?v=90d6d8d104", "controls.css?v=90d6d8d104", "icons.js?v=90d6d8d104", "web-shim.js?v=90d6d8d104", "cloud.js?v=90d6d8d104", "engine.js?v=90d6d8d104", "reader.js?v=90d6d8d104", "officer.js?v=90d6d8d104", "lights.js?v=90d6d8d104", "diagrams.js?v=90d6d8d104", "drive.js?v=90d6d8d104", "sim.js?v=90d6d8d104", "simview.js?v=90d6d8d104", "play.js?v=90d6d8d104", "plays.js?v=90d6d8d104", "plays2.js?v=90d6d8d104", "plays3d.js?v=90d6d8d104", "vehicle.js?v=90d6d8d104", "yard.js?v=90d6d8d104", "road.js?v=90d6d8d104", "ground3d.js?v=90d6d8d104", "hands3d.js?v=90d6d8d104", "cockpit.js?v=90d6d8d104", "scene3d.js?v=90d6d8d104", "scene3d-views.js?v=90d6d8d104", "scene3d-show.js?v=90d6d8d104", "examiner.js?v=90d6d8d104", "controls.js?v=90d6d8d104", "controls-view.js?v=90d6d8d104", "academy.js?v=90d6d8d104", "guide.js?v=90d6d8d104", "qrcode.js?v=90d6d8d104", "people.js?v=90d6d8d104", "boot.js?v=90d6d8d104", "app.js?v=90d6d8d104", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
