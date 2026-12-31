/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c74dcd7ee6', ASSETS = 'amg-assets-1e046e80e6';
var FILES = ["./", "index.html", "styles.css?v=c74dcd7ee6", "web.css?v=c74dcd7ee6", "theme.css?v=c74dcd7ee6", "academy.css?v=c74dcd7ee6", "people.css?v=c74dcd7ee6", "play3d.css?v=c74dcd7ee6", "voice.css?v=c74dcd7ee6", "controls.css?v=c74dcd7ee6", "icons.js?v=c74dcd7ee6", "web-shim.js?v=c74dcd7ee6", "cloud.js?v=c74dcd7ee6", "engine.js?v=c74dcd7ee6", "reader.js?v=c74dcd7ee6", "officer.js?v=c74dcd7ee6", "lights.js?v=c74dcd7ee6", "diagrams.js?v=c74dcd7ee6", "drive.js?v=c74dcd7ee6", "sim.js?v=c74dcd7ee6", "simview.js?v=c74dcd7ee6", "play.js?v=c74dcd7ee6", "plays.js?v=c74dcd7ee6", "plays2.js?v=c74dcd7ee6", "plays3d.js?v=c74dcd7ee6", "vehicle.js?v=c74dcd7ee6", "yard.js?v=c74dcd7ee6", "cabin.js?v=c74dcd7ee6", "busanza.js?v=c74dcd7ee6", "busanza-view.js?v=c74dcd7ee6", "road.js?v=c74dcd7ee6", "fleet.js?v=c74dcd7ee6", "traffic.js?v=c74dcd7ee6", "walkers.js?v=c74dcd7ee6", "cameras.js?v=c74dcd7ee6", "landmarks.js?v=c74dcd7ee6", "yards.js?v=c74dcd7ee6", "order.js?v=c74dcd7ee6", "world.js?v=c74dcd7ee6", "route.js?v=c74dcd7ee6", "figures3d.js?v=c74dcd7ee6", "signals3d.js?v=c74dcd7ee6", "ground3d.js?v=c74dcd7ee6", "busanza3d.js?v=c74dcd7ee6", "houses.js?v=c74dcd7ee6", "flora.js?v=c74dcd7ee6", "world3d.js?v=c74dcd7ee6", "hands3d.js?v=c74dcd7ee6", "cockpit.js?v=c74dcd7ee6", "scene3d.js?v=c74dcd7ee6", "scene3d-views.js?v=c74dcd7ee6", "scene3d-show.js?v=c74dcd7ee6", "voice.js?v=c74dcd7ee6", "voice-view.js?v=c74dcd7ee6", "examiner.js?v=c74dcd7ee6", "controls.js?v=c74dcd7ee6", "controls-view.js?v=c74dcd7ee6", "air.js?v=c74dcd7ee6", "academy.js?v=c74dcd7ee6", "guide.js?v=c74dcd7ee6", "qrcode.js?v=c74dcd7ee6", "people.js?v=c74dcd7ee6", "menu.js?v=c74dcd7ee6", "boot.js?v=c74dcd7ee6", "app.js?v=c74dcd7ee6", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
