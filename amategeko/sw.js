/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '0e01f761d6', ASSETS = 'amg-assets-de185ee734';
var FILES = ["./", "index.html", "styles.css?v=0e01f761d6", "web.css?v=0e01f761d6", "theme.css?v=0e01f761d6", "academy.css?v=0e01f761d6", "mission.css?v=0e01f761d6", "people.css?v=0e01f761d6", "play3d.css?v=0e01f761d6", "voice.css?v=0e01f761d6", "controls.css?v=0e01f761d6", "icons.js?v=0e01f761d6", "web-shim.js?v=0e01f761d6", "cloud.js?v=0e01f761d6", "engine.js?v=0e01f761d6", "reader.js?v=0e01f761d6", "officer.js?v=0e01f761d6", "lights.js?v=0e01f761d6", "diagrams.js?v=0e01f761d6", "drive.js?v=0e01f761d6", "sim.js?v=0e01f761d6", "simview.js?v=0e01f761d6", "play.js?v=0e01f761d6", "plays.js?v=0e01f761d6", "plays2.js?v=0e01f761d6", "plays3d.js?v=0e01f761d6", "vehicle.js?v=0e01f761d6", "yard.js?v=0e01f761d6", "cabin.js?v=0e01f761d6", "busanza.js?v=0e01f761d6", "busanza-view.js?v=0e01f761d6", "road.js?v=0e01f761d6", "fleet.js?v=0e01f761d6", "impact.js?v=0e01f761d6", "traffic.js?v=0e01f761d6", "walkers.js?v=0e01f761d6", "cameras.js?v=0e01f761d6", "landmarks.js?v=0e01f761d6", "shops.js?v=0e01f761d6", "yards.js?v=0e01f761d6", "roadside.js?v=0e01f761d6", "order.js?v=0e01f761d6", "world.js?v=0e01f761d6", "route.js?v=0e01f761d6", "regions.js?v=0e01f761d6", "figures3d.js?v=0e01f761d6", "signals3d.js?v=0e01f761d6", "light.js?v=0e01f761d6", "ground3d.js?v=0e01f761d6", "busanza3d.js?v=0e01f761d6", "houses.js?v=0e01f761d6", "flora.js?v=0e01f761d6", "world3d.js?v=0e01f761d6", "hands3d.js?v=0e01f761d6", "cockpit.js?v=0e01f761d6", "scene3d.js?v=0e01f761d6", "scene3d-views.js?v=0e01f761d6", "scene3d-show.js?v=0e01f761d6", "voice.js?v=0e01f761d6", "voice-view.js?v=0e01f761d6", "examiner.js?v=0e01f761d6", "controls.js?v=0e01f761d6", "controls-view.js?v=0e01f761d6", "air.js?v=0e01f761d6", "radio.js?v=0e01f761d6", "mission.js?v=0e01f761d6", "mission-view.js?v=0e01f761d6", "academy.js?v=0e01f761d6", "guide.js?v=0e01f761d6", "qrcode.js?v=0e01f761d6", "people.js?v=0e01f761d6", "menu.js?v=0e01f761d6", "boot.js?v=0e01f761d6", "app.js?v=0e01f761d6", "manifest.webmanifest", "data/questions.json?v=0e01f761d6", "data/signs.json?v=0e01f761d6", "data/glossary.json?v=0e01f761d6", "data/lessons.json?v=0e01f761d6", "data/gazette.json?v=0e01f761d6", "data/meta.json?v=0e01f761d6", "data/register.json?v=0e01f761d6", "data/sims.json?v=0e01f761d6", "data/practical-exam.json?v=0e01f761d6", "data/academy.json?v=0e01f761d6", "data/voice.json?v=0e01f761d6", "data/voice-words.json?v=0e01f761d6", "data/countries.json?v=0e01f761d6", "data/places.json?v=0e01f761d6", "data/terms.json?v=0e01f761d6", "data/radio.json?v=0e01f761d6", "data/missions.json?v=0e01f761d6", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
