/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '87b9ea4c73', ASSETS = 'amg-assets-e32194a9b4';
var FILES = ["./", "index.html", "styles.css?v=87b9ea4c73", "web.css?v=87b9ea4c73", "theme.css?v=87b9ea4c73", "academy.css?v=87b9ea4c73", "mission.css?v=87b9ea4c73", "people.css?v=87b9ea4c73", "play3d.css?v=87b9ea4c73", "voice.css?v=87b9ea4c73", "controls.css?v=87b9ea4c73", "icons.js?v=87b9ea4c73", "web-shim.js?v=87b9ea4c73", "cloud.js?v=87b9ea4c73", "engine.js?v=87b9ea4c73", "reader.js?v=87b9ea4c73", "officer.js?v=87b9ea4c73", "lights.js?v=87b9ea4c73", "diagrams.js?v=87b9ea4c73", "drive.js?v=87b9ea4c73", "sim.js?v=87b9ea4c73", "simview.js?v=87b9ea4c73", "play.js?v=87b9ea4c73", "plays.js?v=87b9ea4c73", "plays2.js?v=87b9ea4c73", "plays3d.js?v=87b9ea4c73", "vehicle.js?v=87b9ea4c73", "yard.js?v=87b9ea4c73", "cabin.js?v=87b9ea4c73", "busanza.js?v=87b9ea4c73", "busanza-view.js?v=87b9ea4c73", "road.js?v=87b9ea4c73", "fleet.js?v=87b9ea4c73", "impact.js?v=87b9ea4c73", "traffic.js?v=87b9ea4c73", "walkers.js?v=87b9ea4c73", "cameras.js?v=87b9ea4c73", "landmarks.js?v=87b9ea4c73", "shops.js?v=87b9ea4c73", "yards.js?v=87b9ea4c73", "roadside.js?v=87b9ea4c73", "order.js?v=87b9ea4c73", "world.js?v=87b9ea4c73", "route.js?v=87b9ea4c73", "figures3d.js?v=87b9ea4c73", "signals3d.js?v=87b9ea4c73", "light.js?v=87b9ea4c73", "ground3d.js?v=87b9ea4c73", "busanza3d.js?v=87b9ea4c73", "houses.js?v=87b9ea4c73", "flora.js?v=87b9ea4c73", "world3d.js?v=87b9ea4c73", "hands3d.js?v=87b9ea4c73", "cockpit.js?v=87b9ea4c73", "scene3d.js?v=87b9ea4c73", "scene3d-views.js?v=87b9ea4c73", "scene3d-show.js?v=87b9ea4c73", "voice.js?v=87b9ea4c73", "voice-view.js?v=87b9ea4c73", "examiner.js?v=87b9ea4c73", "controls.js?v=87b9ea4c73", "controls-view.js?v=87b9ea4c73", "air.js?v=87b9ea4c73", "radio.js?v=87b9ea4c73", "mission.js?v=87b9ea4c73", "mission-view.js?v=87b9ea4c73", "academy.js?v=87b9ea4c73", "guide.js?v=87b9ea4c73", "qrcode.js?v=87b9ea4c73", "people.js?v=87b9ea4c73", "menu.js?v=87b9ea4c73", "boot.js?v=87b9ea4c73", "app.js?v=87b9ea4c73", "manifest.webmanifest", "data/questions.json?v=87b9ea4c73", "data/signs.json?v=87b9ea4c73", "data/glossary.json?v=87b9ea4c73", "data/lessons.json?v=87b9ea4c73", "data/gazette.json?v=87b9ea4c73", "data/meta.json?v=87b9ea4c73", "data/register.json?v=87b9ea4c73", "data/sims.json?v=87b9ea4c73", "data/practical-exam.json?v=87b9ea4c73", "data/academy.json?v=87b9ea4c73", "data/voice.json?v=87b9ea4c73", "data/voice-words.json?v=87b9ea4c73", "data/countries.json?v=87b9ea4c73", "data/places.json?v=87b9ea4c73", "data/terms.json?v=87b9ea4c73", "data/radio.json?v=87b9ea4c73", "data/missions.json?v=87b9ea4c73", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
