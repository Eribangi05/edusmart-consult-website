/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b14a2b357f', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=b14a2b357f", "web.css?v=b14a2b357f", "theme.css?v=b14a2b357f", "academy.css?v=b14a2b357f", "people.css?v=b14a2b357f", "play3d.css?v=b14a2b357f", "icons.js?v=b14a2b357f", "web-shim.js?v=b14a2b357f", "cloud.js?v=b14a2b357f", "engine.js?v=b14a2b357f", "reader.js?v=b14a2b357f", "officer.js?v=b14a2b357f", "lights.js?v=b14a2b357f", "diagrams.js?v=b14a2b357f", "drive.js?v=b14a2b357f", "sim.js?v=b14a2b357f", "simview.js?v=b14a2b357f", "play.js?v=b14a2b357f", "plays.js?v=b14a2b357f", "plays2.js?v=b14a2b357f", "plays3d.js?v=b14a2b357f", "vehicle.js?v=b14a2b357f", "yard.js?v=b14a2b357f", "road.js?v=b14a2b357f", "ground3d.js?v=b14a2b357f", "hands3d.js?v=b14a2b357f", "cockpit.js?v=b14a2b357f", "scene3d.js?v=b14a2b357f", "scene3d-views.js?v=b14a2b357f", "scene3d-show.js?v=b14a2b357f", "examiner.js?v=b14a2b357f", "academy.js?v=b14a2b357f", "guide.js?v=b14a2b357f", "qrcode.js?v=b14a2b357f", "people.js?v=b14a2b357f", "boot.js?v=b14a2b357f", "app.js?v=b14a2b357f", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
