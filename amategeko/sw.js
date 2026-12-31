/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '7b420c3fe2', ASSETS = 'amg-assets-da8f8b995b';
var FILES = ["./", "index.html", "styles.css?v=7b420c3fe2", "web.css?v=7b420c3fe2", "theme.css?v=7b420c3fe2", "academy.css?v=7b420c3fe2", "people.css?v=7b420c3fe2", "play3d.css?v=7b420c3fe2", "voice.css?v=7b420c3fe2", "controls.css?v=7b420c3fe2", "icons.js?v=7b420c3fe2", "web-shim.js?v=7b420c3fe2", "cloud.js?v=7b420c3fe2", "engine.js?v=7b420c3fe2", "reader.js?v=7b420c3fe2", "officer.js?v=7b420c3fe2", "lights.js?v=7b420c3fe2", "diagrams.js?v=7b420c3fe2", "drive.js?v=7b420c3fe2", "sim.js?v=7b420c3fe2", "simview.js?v=7b420c3fe2", "play.js?v=7b420c3fe2", "plays.js?v=7b420c3fe2", "plays2.js?v=7b420c3fe2", "plays3d.js?v=7b420c3fe2", "vehicle.js?v=7b420c3fe2", "yard.js?v=7b420c3fe2", "cabin.js?v=7b420c3fe2", "busanza.js?v=7b420c3fe2", "busanza-view.js?v=7b420c3fe2", "road.js?v=7b420c3fe2", "fleet.js?v=7b420c3fe2", "impact.js?v=7b420c3fe2", "traffic.js?v=7b420c3fe2", "walkers.js?v=7b420c3fe2", "cameras.js?v=7b420c3fe2", "landmarks.js?v=7b420c3fe2", "shops.js?v=7b420c3fe2", "yards.js?v=7b420c3fe2", "order.js?v=7b420c3fe2", "world.js?v=7b420c3fe2", "route.js?v=7b420c3fe2", "figures3d.js?v=7b420c3fe2", "signals3d.js?v=7b420c3fe2", "light.js?v=7b420c3fe2", "ground3d.js?v=7b420c3fe2", "busanza3d.js?v=7b420c3fe2", "houses.js?v=7b420c3fe2", "flora.js?v=7b420c3fe2", "world3d.js?v=7b420c3fe2", "hands3d.js?v=7b420c3fe2", "cockpit.js?v=7b420c3fe2", "scene3d.js?v=7b420c3fe2", "scene3d-views.js?v=7b420c3fe2", "scene3d-show.js?v=7b420c3fe2", "voice.js?v=7b420c3fe2", "voice-view.js?v=7b420c3fe2", "examiner.js?v=7b420c3fe2", "controls.js?v=7b420c3fe2", "controls-view.js?v=7b420c3fe2", "air.js?v=7b420c3fe2", "radio.js?v=7b420c3fe2", "academy.js?v=7b420c3fe2", "guide.js?v=7b420c3fe2", "qrcode.js?v=7b420c3fe2", "people.js?v=7b420c3fe2", "menu.js?v=7b420c3fe2", "boot.js?v=7b420c3fe2", "app.js?v=7b420c3fe2", "manifest.webmanifest", "data/questions.json?v=7b420c3fe2", "data/signs.json?v=7b420c3fe2", "data/glossary.json?v=7b420c3fe2", "data/lessons.json?v=7b420c3fe2", "data/gazette.json?v=7b420c3fe2", "data/meta.json?v=7b420c3fe2", "data/register.json?v=7b420c3fe2", "data/sims.json?v=7b420c3fe2", "data/practical-exam.json?v=7b420c3fe2", "data/academy.json?v=7b420c3fe2", "data/voice.json?v=7b420c3fe2", "data/voice-words.json?v=7b420c3fe2", "data/countries.json?v=7b420c3fe2", "data/places.json?v=7b420c3fe2", "data/terms.json?v=7b420c3fe2", "data/radio.json?v=7b420c3fe2", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
