/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b4b2c82cbd', ASSETS = 'amg-assets-3cb929310e';
var FILES = ["./", "index.html", "styles.css?v=b4b2c82cbd", "web.css?v=b4b2c82cbd", "theme.css?v=b4b2c82cbd", "academy.css?v=b4b2c82cbd", "people.css?v=b4b2c82cbd", "play3d.css?v=b4b2c82cbd", "voice.css?v=b4b2c82cbd", "controls.css?v=b4b2c82cbd", "icons.js?v=b4b2c82cbd", "web-shim.js?v=b4b2c82cbd", "cloud.js?v=b4b2c82cbd", "engine.js?v=b4b2c82cbd", "reader.js?v=b4b2c82cbd", "officer.js?v=b4b2c82cbd", "lights.js?v=b4b2c82cbd", "diagrams.js?v=b4b2c82cbd", "drive.js?v=b4b2c82cbd", "sim.js?v=b4b2c82cbd", "simview.js?v=b4b2c82cbd", "play.js?v=b4b2c82cbd", "plays.js?v=b4b2c82cbd", "plays2.js?v=b4b2c82cbd", "plays3d.js?v=b4b2c82cbd", "vehicle.js?v=b4b2c82cbd", "yard.js?v=b4b2c82cbd", "cabin.js?v=b4b2c82cbd", "busanza.js?v=b4b2c82cbd", "busanza-view.js?v=b4b2c82cbd", "road.js?v=b4b2c82cbd", "fleet.js?v=b4b2c82cbd", "impact.js?v=b4b2c82cbd", "traffic.js?v=b4b2c82cbd", "walkers.js?v=b4b2c82cbd", "cameras.js?v=b4b2c82cbd", "landmarks.js?v=b4b2c82cbd", "yards.js?v=b4b2c82cbd", "order.js?v=b4b2c82cbd", "world.js?v=b4b2c82cbd", "route.js?v=b4b2c82cbd", "figures3d.js?v=b4b2c82cbd", "signals3d.js?v=b4b2c82cbd", "ground3d.js?v=b4b2c82cbd", "busanza3d.js?v=b4b2c82cbd", "houses.js?v=b4b2c82cbd", "flora.js?v=b4b2c82cbd", "world3d.js?v=b4b2c82cbd", "hands3d.js?v=b4b2c82cbd", "cockpit.js?v=b4b2c82cbd", "scene3d.js?v=b4b2c82cbd", "scene3d-views.js?v=b4b2c82cbd", "scene3d-show.js?v=b4b2c82cbd", "voice.js?v=b4b2c82cbd", "voice-view.js?v=b4b2c82cbd", "examiner.js?v=b4b2c82cbd", "controls.js?v=b4b2c82cbd", "controls-view.js?v=b4b2c82cbd", "air.js?v=b4b2c82cbd", "radio.js?v=b4b2c82cbd", "academy.js?v=b4b2c82cbd", "guide.js?v=b4b2c82cbd", "qrcode.js?v=b4b2c82cbd", "people.js?v=b4b2c82cbd", "menu.js?v=b4b2c82cbd", "boot.js?v=b4b2c82cbd", "app.js?v=b4b2c82cbd", "manifest.webmanifest", "data/questions.json?v=b4b2c82cbd", "data/signs.json?v=b4b2c82cbd", "data/glossary.json?v=b4b2c82cbd", "data/lessons.json?v=b4b2c82cbd", "data/gazette.json?v=b4b2c82cbd", "data/meta.json?v=b4b2c82cbd", "data/register.json?v=b4b2c82cbd", "data/sims.json?v=b4b2c82cbd", "data/practical-exam.json?v=b4b2c82cbd", "data/academy.json?v=b4b2c82cbd", "data/voice.json?v=b4b2c82cbd", "data/voice-words.json?v=b4b2c82cbd", "data/countries.json?v=b4b2c82cbd", "data/places.json?v=b4b2c82cbd", "data/terms.json?v=b4b2c82cbd", "data/radio.json?v=b4b2c82cbd", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
