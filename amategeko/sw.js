/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '6c6aa28ced', ASSETS = 'amg-assets-4b98941070';
var FILES = ["./", "index.html", "styles.css?v=6c6aa28ced", "web.css?v=6c6aa28ced", "theme.css?v=6c6aa28ced", "academy.css?v=6c6aa28ced", "people.css?v=6c6aa28ced", "play3d.css?v=6c6aa28ced", "voice.css?v=6c6aa28ced", "controls.css?v=6c6aa28ced", "icons.js?v=6c6aa28ced", "web-shim.js?v=6c6aa28ced", "cloud.js?v=6c6aa28ced", "engine.js?v=6c6aa28ced", "reader.js?v=6c6aa28ced", "officer.js?v=6c6aa28ced", "lights.js?v=6c6aa28ced", "diagrams.js?v=6c6aa28ced", "drive.js?v=6c6aa28ced", "sim.js?v=6c6aa28ced", "simview.js?v=6c6aa28ced", "play.js?v=6c6aa28ced", "plays.js?v=6c6aa28ced", "plays2.js?v=6c6aa28ced", "plays3d.js?v=6c6aa28ced", "vehicle.js?v=6c6aa28ced", "yard.js?v=6c6aa28ced", "cabin.js?v=6c6aa28ced", "busanza.js?v=6c6aa28ced", "busanza-view.js?v=6c6aa28ced", "road.js?v=6c6aa28ced", "fleet.js?v=6c6aa28ced", "traffic.js?v=6c6aa28ced", "walkers.js?v=6c6aa28ced", "cameras.js?v=6c6aa28ced", "landmarks.js?v=6c6aa28ced", "yards.js?v=6c6aa28ced", "order.js?v=6c6aa28ced", "world.js?v=6c6aa28ced", "route.js?v=6c6aa28ced", "figures3d.js?v=6c6aa28ced", "signals3d.js?v=6c6aa28ced", "ground3d.js?v=6c6aa28ced", "busanza3d.js?v=6c6aa28ced", "houses.js?v=6c6aa28ced", "flora.js?v=6c6aa28ced", "world3d.js?v=6c6aa28ced", "hands3d.js?v=6c6aa28ced", "cockpit.js?v=6c6aa28ced", "scene3d.js?v=6c6aa28ced", "scene3d-views.js?v=6c6aa28ced", "scene3d-show.js?v=6c6aa28ced", "voice.js?v=6c6aa28ced", "voice-view.js?v=6c6aa28ced", "examiner.js?v=6c6aa28ced", "controls.js?v=6c6aa28ced", "controls-view.js?v=6c6aa28ced", "air.js?v=6c6aa28ced", "academy.js?v=6c6aa28ced", "guide.js?v=6c6aa28ced", "qrcode.js?v=6c6aa28ced", "people.js?v=6c6aa28ced", "menu.js?v=6c6aa28ced", "boot.js?v=6c6aa28ced", "app.js?v=6c6aa28ced", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
