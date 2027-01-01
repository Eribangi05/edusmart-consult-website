/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '261b788c92', ASSETS = 'amg-assets-b20368d15c';
var FILES = ["./", "index.html", "styles.css?v=261b788c92", "web.css?v=261b788c92", "theme.css?v=261b788c92", "academy.css?v=261b788c92", "mission.css?v=261b788c92", "people.css?v=261b788c92", "play3d.css?v=261b788c92", "voice.css?v=261b788c92", "controls.css?v=261b788c92", "icons.js?v=261b788c92", "web-shim.js?v=261b788c92", "cloud.js?v=261b788c92", "engine.js?v=261b788c92", "reader.js?v=261b788c92", "officer.js?v=261b788c92", "lights.js?v=261b788c92", "diagrams.js?v=261b788c92", "drive.js?v=261b788c92", "sim.js?v=261b788c92", "simview.js?v=261b788c92", "play.js?v=261b788c92", "plays.js?v=261b788c92", "plays2.js?v=261b788c92", "plays3d.js?v=261b788c92", "vehicle.js?v=261b788c92", "yard.js?v=261b788c92", "cabin.js?v=261b788c92", "busanza.js?v=261b788c92", "busanza-view.js?v=261b788c92", "road.js?v=261b788c92", "fleet.js?v=261b788c92", "impact.js?v=261b788c92", "traffic.js?v=261b788c92", "walkers.js?v=261b788c92", "cameras.js?v=261b788c92", "landmarks.js?v=261b788c92", "shops.js?v=261b788c92", "yards.js?v=261b788c92", "roadside.js?v=261b788c92", "order.js?v=261b788c92", "world.js?v=261b788c92", "route.js?v=261b788c92", "regions.js?v=261b788c92", "figures3d.js?v=261b788c92", "signals3d.js?v=261b788c92", "light.js?v=261b788c92", "ground3d.js?v=261b788c92", "busanza3d.js?v=261b788c92", "houses.js?v=261b788c92", "flora.js?v=261b788c92", "world3d.js?v=261b788c92", "hands3d.js?v=261b788c92", "cockpit.js?v=261b788c92", "scene3d.js?v=261b788c92", "scene3d-views.js?v=261b788c92", "scene3d-show.js?v=261b788c92", "voice.js?v=261b788c92", "voice-view.js?v=261b788c92", "examiner.js?v=261b788c92", "controls.js?v=261b788c92", "controls-view.js?v=261b788c92", "air.js?v=261b788c92", "radio.js?v=261b788c92", "mission.js?v=261b788c92", "mission-view.js?v=261b788c92", "academy.js?v=261b788c92", "guide.js?v=261b788c92", "qrcode.js?v=261b788c92", "people.js?v=261b788c92", "menu.js?v=261b788c92", "boot.js?v=261b788c92", "app.js?v=261b788c92", "manifest.webmanifest", "data/questions.json?v=261b788c92", "data/signs.json?v=261b788c92", "data/glossary.json?v=261b788c92", "data/lessons.json?v=261b788c92", "data/gazette.json?v=261b788c92", "data/meta.json?v=261b788c92", "data/register.json?v=261b788c92", "data/sims.json?v=261b788c92", "data/practical-exam.json?v=261b788c92", "data/academy.json?v=261b788c92", "data/voice.json?v=261b788c92", "data/voice-words.json?v=261b788c92", "data/countries.json?v=261b788c92", "data/places.json?v=261b788c92", "data/terms.json?v=261b788c92", "data/radio.json?v=261b788c92", "data/missions.json?v=261b788c92", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
