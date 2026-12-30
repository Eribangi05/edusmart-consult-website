/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'cbc972f787', ASSETS = 'amg-assets-4806b8a086';
var FILES = ["./", "index.html", "styles.css?v=cbc972f787", "web.css?v=cbc972f787", "theme.css?v=cbc972f787", "academy.css?v=cbc972f787", "people.css?v=cbc972f787", "play3d.css?v=cbc972f787", "controls.css?v=cbc972f787", "icons.js?v=cbc972f787", "web-shim.js?v=cbc972f787", "cloud.js?v=cbc972f787", "engine.js?v=cbc972f787", "reader.js?v=cbc972f787", "officer.js?v=cbc972f787", "lights.js?v=cbc972f787", "diagrams.js?v=cbc972f787", "drive.js?v=cbc972f787", "sim.js?v=cbc972f787", "simview.js?v=cbc972f787", "play.js?v=cbc972f787", "plays.js?v=cbc972f787", "plays2.js?v=cbc972f787", "plays3d.js?v=cbc972f787", "vehicle.js?v=cbc972f787", "yard.js?v=cbc972f787", "road.js?v=cbc972f787", "traffic.js?v=cbc972f787", "walkers.js?v=cbc972f787", "landmarks.js?v=cbc972f787", "world.js?v=cbc972f787", "ground3d.js?v=cbc972f787", "world3d.js?v=cbc972f787", "hands3d.js?v=cbc972f787", "cockpit.js?v=cbc972f787", "scene3d.js?v=cbc972f787", "scene3d-views.js?v=cbc972f787", "scene3d-show.js?v=cbc972f787", "examiner.js?v=cbc972f787", "controls.js?v=cbc972f787", "controls-view.js?v=cbc972f787", "academy.js?v=cbc972f787", "guide.js?v=cbc972f787", "qrcode.js?v=cbc972f787", "people.js?v=cbc972f787", "boot.js?v=cbc972f787", "app.js?v=cbc972f787", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
