/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '2345839fd5', ASSETS = 'amg-assets-048e8595c3';
var FILES = ["./", "index.html", "styles.css?v=2345839fd5", "web.css?v=2345839fd5", "theme.css?v=2345839fd5", "academy.css?v=2345839fd5", "people.css?v=2345839fd5", "play3d.css?v=2345839fd5", "voice.css?v=2345839fd5", "controls.css?v=2345839fd5", "icons.js?v=2345839fd5", "web-shim.js?v=2345839fd5", "cloud.js?v=2345839fd5", "engine.js?v=2345839fd5", "reader.js?v=2345839fd5", "officer.js?v=2345839fd5", "lights.js?v=2345839fd5", "diagrams.js?v=2345839fd5", "drive.js?v=2345839fd5", "sim.js?v=2345839fd5", "simview.js?v=2345839fd5", "play.js?v=2345839fd5", "plays.js?v=2345839fd5", "plays2.js?v=2345839fd5", "plays3d.js?v=2345839fd5", "vehicle.js?v=2345839fd5", "yard.js?v=2345839fd5", "cabin.js?v=2345839fd5", "busanza.js?v=2345839fd5", "busanza-view.js?v=2345839fd5", "road.js?v=2345839fd5", "fleet.js?v=2345839fd5", "impact.js?v=2345839fd5", "traffic.js?v=2345839fd5", "walkers.js?v=2345839fd5", "cameras.js?v=2345839fd5", "landmarks.js?v=2345839fd5", "shops.js?v=2345839fd5", "yards.js?v=2345839fd5", "order.js?v=2345839fd5", "world.js?v=2345839fd5", "route.js?v=2345839fd5", "figures3d.js?v=2345839fd5", "signals3d.js?v=2345839fd5", "light.js?v=2345839fd5", "ground3d.js?v=2345839fd5", "busanza3d.js?v=2345839fd5", "houses.js?v=2345839fd5", "flora.js?v=2345839fd5", "world3d.js?v=2345839fd5", "hands3d.js?v=2345839fd5", "cockpit.js?v=2345839fd5", "scene3d.js?v=2345839fd5", "scene3d-views.js?v=2345839fd5", "scene3d-show.js?v=2345839fd5", "voice.js?v=2345839fd5", "voice-view.js?v=2345839fd5", "examiner.js?v=2345839fd5", "controls.js?v=2345839fd5", "controls-view.js?v=2345839fd5", "air.js?v=2345839fd5", "radio.js?v=2345839fd5", "academy.js?v=2345839fd5", "guide.js?v=2345839fd5", "qrcode.js?v=2345839fd5", "people.js?v=2345839fd5", "menu.js?v=2345839fd5", "boot.js?v=2345839fd5", "app.js?v=2345839fd5", "manifest.webmanifest", "data/questions.json?v=2345839fd5", "data/signs.json?v=2345839fd5", "data/glossary.json?v=2345839fd5", "data/lessons.json?v=2345839fd5", "data/gazette.json?v=2345839fd5", "data/meta.json?v=2345839fd5", "data/register.json?v=2345839fd5", "data/sims.json?v=2345839fd5", "data/practical-exam.json?v=2345839fd5", "data/academy.json?v=2345839fd5", "data/voice.json?v=2345839fd5", "data/voice-words.json?v=2345839fd5", "data/countries.json?v=2345839fd5", "data/places.json?v=2345839fd5", "data/terms.json?v=2345839fd5", "data/radio.json?v=2345839fd5", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
