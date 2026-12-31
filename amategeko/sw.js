/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '81f087e59c', ASSETS = 'amg-assets-89807f86b6';
var FILES = ["./", "index.html", "styles.css?v=81f087e59c", "web.css?v=81f087e59c", "theme.css?v=81f087e59c", "academy.css?v=81f087e59c", "people.css?v=81f087e59c", "play3d.css?v=81f087e59c", "voice.css?v=81f087e59c", "controls.css?v=81f087e59c", "icons.js?v=81f087e59c", "web-shim.js?v=81f087e59c", "cloud.js?v=81f087e59c", "engine.js?v=81f087e59c", "reader.js?v=81f087e59c", "officer.js?v=81f087e59c", "lights.js?v=81f087e59c", "diagrams.js?v=81f087e59c", "drive.js?v=81f087e59c", "sim.js?v=81f087e59c", "simview.js?v=81f087e59c", "play.js?v=81f087e59c", "plays.js?v=81f087e59c", "plays2.js?v=81f087e59c", "plays3d.js?v=81f087e59c", "vehicle.js?v=81f087e59c", "yard.js?v=81f087e59c", "cabin.js?v=81f087e59c", "busanza.js?v=81f087e59c", "busanza-view.js?v=81f087e59c", "road.js?v=81f087e59c", "fleet.js?v=81f087e59c", "impact.js?v=81f087e59c", "traffic.js?v=81f087e59c", "walkers.js?v=81f087e59c", "cameras.js?v=81f087e59c", "landmarks.js?v=81f087e59c", "shops.js?v=81f087e59c", "yards.js?v=81f087e59c", "order.js?v=81f087e59c", "world.js?v=81f087e59c", "route.js?v=81f087e59c", "figures3d.js?v=81f087e59c", "signals3d.js?v=81f087e59c", "light.js?v=81f087e59c", "ground3d.js?v=81f087e59c", "busanza3d.js?v=81f087e59c", "houses.js?v=81f087e59c", "flora.js?v=81f087e59c", "world3d.js?v=81f087e59c", "hands3d.js?v=81f087e59c", "cockpit.js?v=81f087e59c", "scene3d.js?v=81f087e59c", "scene3d-views.js?v=81f087e59c", "scene3d-show.js?v=81f087e59c", "voice.js?v=81f087e59c", "voice-view.js?v=81f087e59c", "examiner.js?v=81f087e59c", "controls.js?v=81f087e59c", "controls-view.js?v=81f087e59c", "air.js?v=81f087e59c", "radio.js?v=81f087e59c", "academy.js?v=81f087e59c", "guide.js?v=81f087e59c", "qrcode.js?v=81f087e59c", "people.js?v=81f087e59c", "menu.js?v=81f087e59c", "boot.js?v=81f087e59c", "app.js?v=81f087e59c", "manifest.webmanifest", "data/questions.json?v=81f087e59c", "data/signs.json?v=81f087e59c", "data/glossary.json?v=81f087e59c", "data/lessons.json?v=81f087e59c", "data/gazette.json?v=81f087e59c", "data/meta.json?v=81f087e59c", "data/register.json?v=81f087e59c", "data/sims.json?v=81f087e59c", "data/practical-exam.json?v=81f087e59c", "data/academy.json?v=81f087e59c", "data/voice.json?v=81f087e59c", "data/voice-words.json?v=81f087e59c", "data/countries.json?v=81f087e59c", "data/places.json?v=81f087e59c", "data/terms.json?v=81f087e59c", "data/radio.json?v=81f087e59c", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
  if (/\/(assets|vendor)\//.test(u.pathname)) {       // pictures, documents and the document reader: kept once opened. 'no-cache': the browser asks whether its own older copy is still right, or an update could mix old pictures with a new program
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) {
      return m || fetch(r.mode === 'same-origin' || r.mode === 'cors' || r.mode === 'no-cors' ? new Request(r.url, { cache: 'no-cache', headers: r.headers, credentials: 'same-origin' }) : r).then(function (res) { if (res.status === 200) { var cp = res.clone(); caches.open(ASSETS).then(function (c) { c.put(r, cp); }).catch(function () {}); } return res; });
    }));
    return;
  }
  e.respondWith(core(r).then(function (m) { return m || fetch(r).catch(function () { return core(r, true).then(function (x) { return x || Response.error(); }); }); }));
});
