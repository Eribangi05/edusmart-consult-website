/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b725577194', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=b725577194", "web.css?v=b725577194", "theme.css?v=b725577194", "academy.css?v=b725577194", "people.css?v=b725577194", "play3d.css?v=b725577194", "voice.css?v=b725577194", "controls.css?v=b725577194", "icons.js?v=b725577194", "web-shim.js?v=b725577194", "cloud.js?v=b725577194", "engine.js?v=b725577194", "reader.js?v=b725577194", "officer.js?v=b725577194", "lights.js?v=b725577194", "diagrams.js?v=b725577194", "drive.js?v=b725577194", "sim.js?v=b725577194", "simview.js?v=b725577194", "play.js?v=b725577194", "plays.js?v=b725577194", "plays2.js?v=b725577194", "plays3d.js?v=b725577194", "vehicle.js?v=b725577194", "yard.js?v=b725577194", "cabin.js?v=b725577194", "busanza.js?v=b725577194", "busanza-view.js?v=b725577194", "road.js?v=b725577194", "fleet.js?v=b725577194", "impact.js?v=b725577194", "traffic.js?v=b725577194", "walkers.js?v=b725577194", "cameras.js?v=b725577194", "landmarks.js?v=b725577194", "yards.js?v=b725577194", "order.js?v=b725577194", "world.js?v=b725577194", "route.js?v=b725577194", "figures3d.js?v=b725577194", "signals3d.js?v=b725577194", "ground3d.js?v=b725577194", "busanza3d.js?v=b725577194", "houses.js?v=b725577194", "flora.js?v=b725577194", "world3d.js?v=b725577194", "hands3d.js?v=b725577194", "cockpit.js?v=b725577194", "scene3d.js?v=b725577194", "scene3d-views.js?v=b725577194", "scene3d-show.js?v=b725577194", "voice.js?v=b725577194", "voice-view.js?v=b725577194", "examiner.js?v=b725577194", "controls.js?v=b725577194", "controls-view.js?v=b725577194", "air.js?v=b725577194", "radio.js?v=b725577194", "academy.js?v=b725577194", "guide.js?v=b725577194", "qrcode.js?v=b725577194", "people.js?v=b725577194", "menu.js?v=b725577194", "boot.js?v=b725577194", "app.js?v=b725577194", "manifest.webmanifest", "data/questions.json?v=b725577194", "data/signs.json?v=b725577194", "data/glossary.json?v=b725577194", "data/lessons.json?v=b725577194", "data/gazette.json?v=b725577194", "data/meta.json?v=b725577194", "data/register.json?v=b725577194", "data/sims.json?v=b725577194", "data/practical-exam.json?v=b725577194", "data/academy.json?v=b725577194", "data/voice.json?v=b725577194", "data/voice-words.json?v=b725577194", "data/countries.json?v=b725577194", "data/places.json?v=b725577194", "data/terms.json?v=b725577194", "data/radio.json?v=b725577194", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
