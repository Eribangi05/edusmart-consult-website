/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'bf90a3bba5', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=bf90a3bba5", "web.css?v=bf90a3bba5", "theme.css?v=bf90a3bba5", "academy.css?v=bf90a3bba5", "people.css?v=bf90a3bba5", "play3d.css?v=bf90a3bba5", "controls.css?v=bf90a3bba5", "icons.js?v=bf90a3bba5", "web-shim.js?v=bf90a3bba5", "cloud.js?v=bf90a3bba5", "engine.js?v=bf90a3bba5", "reader.js?v=bf90a3bba5", "officer.js?v=bf90a3bba5", "lights.js?v=bf90a3bba5", "diagrams.js?v=bf90a3bba5", "drive.js?v=bf90a3bba5", "sim.js?v=bf90a3bba5", "simview.js?v=bf90a3bba5", "play.js?v=bf90a3bba5", "plays.js?v=bf90a3bba5", "plays2.js?v=bf90a3bba5", "plays3d.js?v=bf90a3bba5", "vehicle.js?v=bf90a3bba5", "yard.js?v=bf90a3bba5", "road.js?v=bf90a3bba5", "ground3d.js?v=bf90a3bba5", "hands3d.js?v=bf90a3bba5", "cockpit.js?v=bf90a3bba5", "scene3d.js?v=bf90a3bba5", "scene3d-views.js?v=bf90a3bba5", "scene3d-show.js?v=bf90a3bba5", "examiner.js?v=bf90a3bba5", "controls.js?v=bf90a3bba5", "controls-view.js?v=bf90a3bba5", "academy.js?v=bf90a3bba5", "guide.js?v=bf90a3bba5", "qrcode.js?v=bf90a3bba5", "people.js?v=bf90a3bba5", "boot.js?v=bf90a3bba5", "app.js?v=bf90a3bba5", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
