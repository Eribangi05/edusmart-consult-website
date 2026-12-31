/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '43d52ccabb', ASSETS = 'amg-assets-048e8595c3';
var FILES = ["./", "index.html", "styles.css?v=43d52ccabb", "web.css?v=43d52ccabb", "theme.css?v=43d52ccabb", "academy.css?v=43d52ccabb", "people.css?v=43d52ccabb", "play3d.css?v=43d52ccabb", "voice.css?v=43d52ccabb", "controls.css?v=43d52ccabb", "icons.js?v=43d52ccabb", "web-shim.js?v=43d52ccabb", "cloud.js?v=43d52ccabb", "engine.js?v=43d52ccabb", "reader.js?v=43d52ccabb", "officer.js?v=43d52ccabb", "lights.js?v=43d52ccabb", "diagrams.js?v=43d52ccabb", "drive.js?v=43d52ccabb", "sim.js?v=43d52ccabb", "simview.js?v=43d52ccabb", "play.js?v=43d52ccabb", "plays.js?v=43d52ccabb", "plays2.js?v=43d52ccabb", "plays3d.js?v=43d52ccabb", "vehicle.js?v=43d52ccabb", "yard.js?v=43d52ccabb", "cabin.js?v=43d52ccabb", "busanza.js?v=43d52ccabb", "busanza-view.js?v=43d52ccabb", "road.js?v=43d52ccabb", "fleet.js?v=43d52ccabb", "impact.js?v=43d52ccabb", "traffic.js?v=43d52ccabb", "walkers.js?v=43d52ccabb", "cameras.js?v=43d52ccabb", "landmarks.js?v=43d52ccabb", "shops.js?v=43d52ccabb", "yards.js?v=43d52ccabb", "order.js?v=43d52ccabb", "world.js?v=43d52ccabb", "route.js?v=43d52ccabb", "figures3d.js?v=43d52ccabb", "signals3d.js?v=43d52ccabb", "light.js?v=43d52ccabb", "ground3d.js?v=43d52ccabb", "busanza3d.js?v=43d52ccabb", "houses.js?v=43d52ccabb", "flora.js?v=43d52ccabb", "world3d.js?v=43d52ccabb", "hands3d.js?v=43d52ccabb", "cockpit.js?v=43d52ccabb", "scene3d.js?v=43d52ccabb", "scene3d-views.js?v=43d52ccabb", "scene3d-show.js?v=43d52ccabb", "voice.js?v=43d52ccabb", "voice-view.js?v=43d52ccabb", "examiner.js?v=43d52ccabb", "controls.js?v=43d52ccabb", "controls-view.js?v=43d52ccabb", "air.js?v=43d52ccabb", "radio.js?v=43d52ccabb", "academy.js?v=43d52ccabb", "guide.js?v=43d52ccabb", "qrcode.js?v=43d52ccabb", "people.js?v=43d52ccabb", "menu.js?v=43d52ccabb", "boot.js?v=43d52ccabb", "app.js?v=43d52ccabb", "manifest.webmanifest", "data/questions.json?v=43d52ccabb", "data/signs.json?v=43d52ccabb", "data/glossary.json?v=43d52ccabb", "data/lessons.json?v=43d52ccabb", "data/gazette.json?v=43d52ccabb", "data/meta.json?v=43d52ccabb", "data/register.json?v=43d52ccabb", "data/sims.json?v=43d52ccabb", "data/practical-exam.json?v=43d52ccabb", "data/academy.json?v=43d52ccabb", "data/voice.json?v=43d52ccabb", "data/voice-words.json?v=43d52ccabb", "data/countries.json?v=43d52ccabb", "data/places.json?v=43d52ccabb", "data/terms.json?v=43d52ccabb", "data/radio.json?v=43d52ccabb", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
