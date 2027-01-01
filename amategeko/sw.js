/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'a1b746cf1a', ASSETS = 'amg-assets-b20368d15c';
var FILES = ["./", "index.html", "styles.css?v=a1b746cf1a", "web.css?v=a1b746cf1a", "theme.css?v=a1b746cf1a", "academy.css?v=a1b746cf1a", "mission.css?v=a1b746cf1a", "people.css?v=a1b746cf1a", "play3d.css?v=a1b746cf1a", "voice.css?v=a1b746cf1a", "controls.css?v=a1b746cf1a", "icons.js?v=a1b746cf1a", "web-shim.js?v=a1b746cf1a", "cloud.js?v=a1b746cf1a", "engine.js?v=a1b746cf1a", "reader.js?v=a1b746cf1a", "officer.js?v=a1b746cf1a", "lights.js?v=a1b746cf1a", "diagrams.js?v=a1b746cf1a", "drive.js?v=a1b746cf1a", "sim.js?v=a1b746cf1a", "simview.js?v=a1b746cf1a", "play.js?v=a1b746cf1a", "plays.js?v=a1b746cf1a", "plays2.js?v=a1b746cf1a", "plays3d.js?v=a1b746cf1a", "vehicle.js?v=a1b746cf1a", "yard.js?v=a1b746cf1a", "cabin.js?v=a1b746cf1a", "busanza.js?v=a1b746cf1a", "busanza-view.js?v=a1b746cf1a", "road.js?v=a1b746cf1a", "fleet.js?v=a1b746cf1a", "impact.js?v=a1b746cf1a", "traffic.js?v=a1b746cf1a", "walkers.js?v=a1b746cf1a", "cameras.js?v=a1b746cf1a", "landmarks.js?v=a1b746cf1a", "shops.js?v=a1b746cf1a", "yards.js?v=a1b746cf1a", "roadside.js?v=a1b746cf1a", "order.js?v=a1b746cf1a", "world.js?v=a1b746cf1a", "route.js?v=a1b746cf1a", "regions.js?v=a1b746cf1a", "figures3d.js?v=a1b746cf1a", "signals3d.js?v=a1b746cf1a", "light.js?v=a1b746cf1a", "ground3d.js?v=a1b746cf1a", "busanza3d.js?v=a1b746cf1a", "houses.js?v=a1b746cf1a", "flora.js?v=a1b746cf1a", "world3d.js?v=a1b746cf1a", "hands3d.js?v=a1b746cf1a", "cockpit.js?v=a1b746cf1a", "scene3d.js?v=a1b746cf1a", "scene3d-views.js?v=a1b746cf1a", "scene3d-show.js?v=a1b746cf1a", "voice.js?v=a1b746cf1a", "voice-view.js?v=a1b746cf1a", "examiner.js?v=a1b746cf1a", "controls.js?v=a1b746cf1a", "controls-view.js?v=a1b746cf1a", "air.js?v=a1b746cf1a", "radio.js?v=a1b746cf1a", "mission.js?v=a1b746cf1a", "mission-view.js?v=a1b746cf1a", "academy.js?v=a1b746cf1a", "guide.js?v=a1b746cf1a", "qrcode.js?v=a1b746cf1a", "people.js?v=a1b746cf1a", "menu.js?v=a1b746cf1a", "boot.js?v=a1b746cf1a", "app.js?v=a1b746cf1a", "manifest.webmanifest", "data/questions.json?v=a1b746cf1a", "data/signs.json?v=a1b746cf1a", "data/glossary.json?v=a1b746cf1a", "data/lessons.json?v=a1b746cf1a", "data/gazette.json?v=a1b746cf1a", "data/meta.json?v=a1b746cf1a", "data/register.json?v=a1b746cf1a", "data/sims.json?v=a1b746cf1a", "data/practical-exam.json?v=a1b746cf1a", "data/academy.json?v=a1b746cf1a", "data/voice.json?v=a1b746cf1a", "data/voice-words.json?v=a1b746cf1a", "data/countries.json?v=a1b746cf1a", "data/places.json?v=a1b746cf1a", "data/terms.json?v=a1b746cf1a", "data/radio.json?v=a1b746cf1a", "data/missions.json?v=a1b746cf1a", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
