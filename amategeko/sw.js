/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '5f6ffbaf4a', ASSETS = 'amg-assets-e32194a9b4';
var FILES = ["./", "index.html", "styles.css?v=5f6ffbaf4a", "web.css?v=5f6ffbaf4a", "theme.css?v=5f6ffbaf4a", "academy.css?v=5f6ffbaf4a", "mission.css?v=5f6ffbaf4a", "people.css?v=5f6ffbaf4a", "play3d.css?v=5f6ffbaf4a", "voice.css?v=5f6ffbaf4a", "controls.css?v=5f6ffbaf4a", "icons.js?v=5f6ffbaf4a", "web-shim.js?v=5f6ffbaf4a", "cloud.js?v=5f6ffbaf4a", "engine.js?v=5f6ffbaf4a", "reader.js?v=5f6ffbaf4a", "officer.js?v=5f6ffbaf4a", "lights.js?v=5f6ffbaf4a", "diagrams.js?v=5f6ffbaf4a", "drive.js?v=5f6ffbaf4a", "sim.js?v=5f6ffbaf4a", "simview.js?v=5f6ffbaf4a", "play.js?v=5f6ffbaf4a", "plays.js?v=5f6ffbaf4a", "plays2.js?v=5f6ffbaf4a", "plays3d.js?v=5f6ffbaf4a", "vehicle.js?v=5f6ffbaf4a", "yard.js?v=5f6ffbaf4a", "cabin.js?v=5f6ffbaf4a", "busanza.js?v=5f6ffbaf4a", "busanza-view.js?v=5f6ffbaf4a", "road.js?v=5f6ffbaf4a", "fleet.js?v=5f6ffbaf4a", "impact.js?v=5f6ffbaf4a", "traffic.js?v=5f6ffbaf4a", "walkers.js?v=5f6ffbaf4a", "cameras.js?v=5f6ffbaf4a", "landmarks.js?v=5f6ffbaf4a", "shops.js?v=5f6ffbaf4a", "yards.js?v=5f6ffbaf4a", "order.js?v=5f6ffbaf4a", "world.js?v=5f6ffbaf4a", "route.js?v=5f6ffbaf4a", "figures3d.js?v=5f6ffbaf4a", "signals3d.js?v=5f6ffbaf4a", "light.js?v=5f6ffbaf4a", "ground3d.js?v=5f6ffbaf4a", "busanza3d.js?v=5f6ffbaf4a", "houses.js?v=5f6ffbaf4a", "flora.js?v=5f6ffbaf4a", "world3d.js?v=5f6ffbaf4a", "hands3d.js?v=5f6ffbaf4a", "cockpit.js?v=5f6ffbaf4a", "scene3d.js?v=5f6ffbaf4a", "scene3d-views.js?v=5f6ffbaf4a", "scene3d-show.js?v=5f6ffbaf4a", "voice.js?v=5f6ffbaf4a", "voice-view.js?v=5f6ffbaf4a", "examiner.js?v=5f6ffbaf4a", "controls.js?v=5f6ffbaf4a", "controls-view.js?v=5f6ffbaf4a", "air.js?v=5f6ffbaf4a", "radio.js?v=5f6ffbaf4a", "mission.js?v=5f6ffbaf4a", "mission-view.js?v=5f6ffbaf4a", "academy.js?v=5f6ffbaf4a", "guide.js?v=5f6ffbaf4a", "qrcode.js?v=5f6ffbaf4a", "people.js?v=5f6ffbaf4a", "menu.js?v=5f6ffbaf4a", "boot.js?v=5f6ffbaf4a", "app.js?v=5f6ffbaf4a", "manifest.webmanifest", "data/questions.json?v=5f6ffbaf4a", "data/signs.json?v=5f6ffbaf4a", "data/glossary.json?v=5f6ffbaf4a", "data/lessons.json?v=5f6ffbaf4a", "data/gazette.json?v=5f6ffbaf4a", "data/meta.json?v=5f6ffbaf4a", "data/register.json?v=5f6ffbaf4a", "data/sims.json?v=5f6ffbaf4a", "data/practical-exam.json?v=5f6ffbaf4a", "data/academy.json?v=5f6ffbaf4a", "data/voice.json?v=5f6ffbaf4a", "data/voice-words.json?v=5f6ffbaf4a", "data/countries.json?v=5f6ffbaf4a", "data/places.json?v=5f6ffbaf4a", "data/terms.json?v=5f6ffbaf4a", "data/radio.json?v=5f6ffbaf4a", "data/missions.json?v=5f6ffbaf4a", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
