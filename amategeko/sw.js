/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'd080c99dd8', ASSETS = 'amg-assets-b20368d15c';
var FILES = ["./", "index.html", "styles.css?v=d080c99dd8", "web.css?v=d080c99dd8", "theme.css?v=d080c99dd8", "academy.css?v=d080c99dd8", "mission.css?v=d080c99dd8", "people.css?v=d080c99dd8", "play3d.css?v=d080c99dd8", "voice.css?v=d080c99dd8", "controls.css?v=d080c99dd8", "icons.js?v=d080c99dd8", "web-shim.js?v=d080c99dd8", "cloud.js?v=d080c99dd8", "engine.js?v=d080c99dd8", "reader.js?v=d080c99dd8", "officer.js?v=d080c99dd8", "lights.js?v=d080c99dd8", "diagrams.js?v=d080c99dd8", "drive.js?v=d080c99dd8", "sim.js?v=d080c99dd8", "simview.js?v=d080c99dd8", "play.js?v=d080c99dd8", "plays.js?v=d080c99dd8", "plays2.js?v=d080c99dd8", "plays3d.js?v=d080c99dd8", "vehicle.js?v=d080c99dd8", "yard.js?v=d080c99dd8", "cabin.js?v=d080c99dd8", "busanza.js?v=d080c99dd8", "busanza-view.js?v=d080c99dd8", "road.js?v=d080c99dd8", "fleet.js?v=d080c99dd8", "impact.js?v=d080c99dd8", "traffic.js?v=d080c99dd8", "walkers.js?v=d080c99dd8", "cameras.js?v=d080c99dd8", "landmarks.js?v=d080c99dd8", "shops.js?v=d080c99dd8", "yards.js?v=d080c99dd8", "roadside.js?v=d080c99dd8", "order.js?v=d080c99dd8", "world.js?v=d080c99dd8", "route.js?v=d080c99dd8", "regions.js?v=d080c99dd8", "figures3d.js?v=d080c99dd8", "signals3d.js?v=d080c99dd8", "light.js?v=d080c99dd8", "ground3d.js?v=d080c99dd8", "busanza3d.js?v=d080c99dd8", "houses.js?v=d080c99dd8", "flora.js?v=d080c99dd8", "world3d.js?v=d080c99dd8", "hands3d.js?v=d080c99dd8", "cockpit.js?v=d080c99dd8", "scene3d.js?v=d080c99dd8", "scene3d-views.js?v=d080c99dd8", "scene3d-show.js?v=d080c99dd8", "voice.js?v=d080c99dd8", "voice-view.js?v=d080c99dd8", "examiner.js?v=d080c99dd8", "controls.js?v=d080c99dd8", "controls-view.js?v=d080c99dd8", "air.js?v=d080c99dd8", "radio.js?v=d080c99dd8", "mission.js?v=d080c99dd8", "mission-view.js?v=d080c99dd8", "academy.js?v=d080c99dd8", "guide.js?v=d080c99dd8", "qrcode.js?v=d080c99dd8", "people.js?v=d080c99dd8", "menu.js?v=d080c99dd8", "boot.js?v=d080c99dd8", "app.js?v=d080c99dd8", "manifest.webmanifest", "data/questions.json?v=d080c99dd8", "data/signs.json?v=d080c99dd8", "data/glossary.json?v=d080c99dd8", "data/lessons.json?v=d080c99dd8", "data/gazette.json?v=d080c99dd8", "data/meta.json?v=d080c99dd8", "data/register.json?v=d080c99dd8", "data/sims.json?v=d080c99dd8", "data/practical-exam.json?v=d080c99dd8", "data/academy.json?v=d080c99dd8", "data/voice.json?v=d080c99dd8", "data/voice-words.json?v=d080c99dd8", "data/countries.json?v=d080c99dd8", "data/places.json?v=d080c99dd8", "data/terms.json?v=d080c99dd8", "data/radio.json?v=d080c99dd8", "data/missions.json?v=d080c99dd8", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
