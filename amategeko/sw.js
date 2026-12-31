/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'fde690e127', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=fde690e127", "web.css?v=fde690e127", "theme.css?v=fde690e127", "academy.css?v=fde690e127", "people.css?v=fde690e127", "play3d.css?v=fde690e127", "voice.css?v=fde690e127", "controls.css?v=fde690e127", "icons.js?v=fde690e127", "web-shim.js?v=fde690e127", "cloud.js?v=fde690e127", "engine.js?v=fde690e127", "reader.js?v=fde690e127", "officer.js?v=fde690e127", "lights.js?v=fde690e127", "diagrams.js?v=fde690e127", "drive.js?v=fde690e127", "sim.js?v=fde690e127", "simview.js?v=fde690e127", "play.js?v=fde690e127", "plays.js?v=fde690e127", "plays2.js?v=fde690e127", "plays3d.js?v=fde690e127", "vehicle.js?v=fde690e127", "yard.js?v=fde690e127", "cabin.js?v=fde690e127", "busanza.js?v=fde690e127", "busanza-view.js?v=fde690e127", "road.js?v=fde690e127", "fleet.js?v=fde690e127", "traffic.js?v=fde690e127", "walkers.js?v=fde690e127", "cameras.js?v=fde690e127", "landmarks.js?v=fde690e127", "yards.js?v=fde690e127", "order.js?v=fde690e127", "world.js?v=fde690e127", "route.js?v=fde690e127", "figures3d.js?v=fde690e127", "signals3d.js?v=fde690e127", "ground3d.js?v=fde690e127", "busanza3d.js?v=fde690e127", "houses.js?v=fde690e127", "flora.js?v=fde690e127", "world3d.js?v=fde690e127", "hands3d.js?v=fde690e127", "cockpit.js?v=fde690e127", "scene3d.js?v=fde690e127", "scene3d-views.js?v=fde690e127", "scene3d-show.js?v=fde690e127", "voice.js?v=fde690e127", "voice-view.js?v=fde690e127", "examiner.js?v=fde690e127", "controls.js?v=fde690e127", "controls-view.js?v=fde690e127", "air.js?v=fde690e127", "academy.js?v=fde690e127", "guide.js?v=fde690e127", "qrcode.js?v=fde690e127", "people.js?v=fde690e127", "menu.js?v=fde690e127", "boot.js?v=fde690e127", "app.js?v=fde690e127", "manifest.webmanifest", "data/questions.json?v=fde690e127", "data/signs.json?v=fde690e127", "data/glossary.json?v=fde690e127", "data/lessons.json?v=fde690e127", "data/gazette.json?v=fde690e127", "data/meta.json?v=fde690e127", "data/register.json?v=fde690e127", "data/sims.json?v=fde690e127", "data/practical-exam.json?v=fde690e127", "data/academy.json?v=fde690e127", "data/voice.json?v=fde690e127", "data/voice-words.json?v=fde690e127", "data/countries.json?v=fde690e127", "data/places.json?v=fde690e127", "data/terms.json?v=fde690e127", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
