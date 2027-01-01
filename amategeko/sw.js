/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '8533c5ed83', ASSETS = 'amg-assets-b20368d15c';
var FILES = ["./", "index.html", "styles.css?v=8533c5ed83", "web.css?v=8533c5ed83", "theme.css?v=8533c5ed83", "academy.css?v=8533c5ed83", "mission.css?v=8533c5ed83", "people.css?v=8533c5ed83", "play3d.css?v=8533c5ed83", "voice.css?v=8533c5ed83", "controls.css?v=8533c5ed83", "icons.js?v=8533c5ed83", "web-shim.js?v=8533c5ed83", "cloud.js?v=8533c5ed83", "engine.js?v=8533c5ed83", "reader.js?v=8533c5ed83", "officer.js?v=8533c5ed83", "lights.js?v=8533c5ed83", "diagrams.js?v=8533c5ed83", "drive.js?v=8533c5ed83", "sim.js?v=8533c5ed83", "simview.js?v=8533c5ed83", "play.js?v=8533c5ed83", "plays.js?v=8533c5ed83", "plays2.js?v=8533c5ed83", "plays3d.js?v=8533c5ed83", "vehicle.js?v=8533c5ed83", "yard.js?v=8533c5ed83", "cabin.js?v=8533c5ed83", "busanza.js?v=8533c5ed83", "busanza-view.js?v=8533c5ed83", "road.js?v=8533c5ed83", "fleet.js?v=8533c5ed83", "impact.js?v=8533c5ed83", "traffic.js?v=8533c5ed83", "walkers.js?v=8533c5ed83", "cameras.js?v=8533c5ed83", "landmarks.js?v=8533c5ed83", "shops.js?v=8533c5ed83", "yards.js?v=8533c5ed83", "roadside.js?v=8533c5ed83", "order.js?v=8533c5ed83", "world.js?v=8533c5ed83", "route.js?v=8533c5ed83", "regions.js?v=8533c5ed83", "figures3d.js?v=8533c5ed83", "signals3d.js?v=8533c5ed83", "light.js?v=8533c5ed83", "ground3d.js?v=8533c5ed83", "busanza3d.js?v=8533c5ed83", "houses.js?v=8533c5ed83", "flora.js?v=8533c5ed83", "world3d.js?v=8533c5ed83", "hands3d.js?v=8533c5ed83", "cockpit.js?v=8533c5ed83", "scene3d.js?v=8533c5ed83", "scene3d-views.js?v=8533c5ed83", "scene3d-show.js?v=8533c5ed83", "voice.js?v=8533c5ed83", "voice-view.js?v=8533c5ed83", "examiner.js?v=8533c5ed83", "controls.js?v=8533c5ed83", "controls-view.js?v=8533c5ed83", "air.js?v=8533c5ed83", "radio.js?v=8533c5ed83", "mission.js?v=8533c5ed83", "mission-view.js?v=8533c5ed83", "academy.js?v=8533c5ed83", "guide.js?v=8533c5ed83", "qrcode.js?v=8533c5ed83", "people.js?v=8533c5ed83", "menu.js?v=8533c5ed83", "boot.js?v=8533c5ed83", "app.js?v=8533c5ed83", "manifest.webmanifest", "data/questions.json?v=8533c5ed83", "data/signs.json?v=8533c5ed83", "data/glossary.json?v=8533c5ed83", "data/lessons.json?v=8533c5ed83", "data/gazette.json?v=8533c5ed83", "data/meta.json?v=8533c5ed83", "data/register.json?v=8533c5ed83", "data/sims.json?v=8533c5ed83", "data/practical-exam.json?v=8533c5ed83", "data/academy.json?v=8533c5ed83", "data/voice.json?v=8533c5ed83", "data/voice-words.json?v=8533c5ed83", "data/countries.json?v=8533c5ed83", "data/places.json?v=8533c5ed83", "data/terms.json?v=8533c5ed83", "data/radio.json?v=8533c5ed83", "data/missions.json?v=8533c5ed83", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
