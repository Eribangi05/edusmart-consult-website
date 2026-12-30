/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '12e05a568f', ASSETS = 'amg-assets-61f3248e60';
var FILES = ["./", "index.html", "styles.css?v=12e05a568f", "web.css?v=12e05a568f", "theme.css?v=12e05a568f", "academy.css?v=12e05a568f", "people.css?v=12e05a568f", "play3d.css?v=12e05a568f", "controls.css?v=12e05a568f", "icons.js?v=12e05a568f", "web-shim.js?v=12e05a568f", "cloud.js?v=12e05a568f", "engine.js?v=12e05a568f", "reader.js?v=12e05a568f", "officer.js?v=12e05a568f", "lights.js?v=12e05a568f", "diagrams.js?v=12e05a568f", "drive.js?v=12e05a568f", "sim.js?v=12e05a568f", "simview.js?v=12e05a568f", "play.js?v=12e05a568f", "plays.js?v=12e05a568f", "plays2.js?v=12e05a568f", "plays3d.js?v=12e05a568f", "vehicle.js?v=12e05a568f", "yard.js?v=12e05a568f", "road.js?v=12e05a568f", "traffic.js?v=12e05a568f", "world.js?v=12e05a568f", "ground3d.js?v=12e05a568f", "world3d.js?v=12e05a568f", "hands3d.js?v=12e05a568f", "cockpit.js?v=12e05a568f", "scene3d.js?v=12e05a568f", "scene3d-views.js?v=12e05a568f", "scene3d-show.js?v=12e05a568f", "examiner.js?v=12e05a568f", "controls.js?v=12e05a568f", "controls-view.js?v=12e05a568f", "academy.js?v=12e05a568f", "guide.js?v=12e05a568f", "qrcode.js?v=12e05a568f", "people.js?v=12e05a568f", "boot.js?v=12e05a568f", "app.js?v=12e05a568f", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
