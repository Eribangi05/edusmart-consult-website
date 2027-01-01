/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'f8e6e2b023', ASSETS = 'amg-assets-e32194a9b4';
var FILES = ["./", "index.html", "styles.css?v=f8e6e2b023", "web.css?v=f8e6e2b023", "theme.css?v=f8e6e2b023", "academy.css?v=f8e6e2b023", "mission.css?v=f8e6e2b023", "people.css?v=f8e6e2b023", "play3d.css?v=f8e6e2b023", "voice.css?v=f8e6e2b023", "controls.css?v=f8e6e2b023", "icons.js?v=f8e6e2b023", "web-shim.js?v=f8e6e2b023", "cloud.js?v=f8e6e2b023", "engine.js?v=f8e6e2b023", "reader.js?v=f8e6e2b023", "officer.js?v=f8e6e2b023", "lights.js?v=f8e6e2b023", "diagrams.js?v=f8e6e2b023", "drive.js?v=f8e6e2b023", "sim.js?v=f8e6e2b023", "simview.js?v=f8e6e2b023", "play.js?v=f8e6e2b023", "plays.js?v=f8e6e2b023", "plays2.js?v=f8e6e2b023", "plays3d.js?v=f8e6e2b023", "vehicle.js?v=f8e6e2b023", "yard.js?v=f8e6e2b023", "cabin.js?v=f8e6e2b023", "busanza.js?v=f8e6e2b023", "busanza-view.js?v=f8e6e2b023", "road.js?v=f8e6e2b023", "fleet.js?v=f8e6e2b023", "impact.js?v=f8e6e2b023", "traffic.js?v=f8e6e2b023", "walkers.js?v=f8e6e2b023", "cameras.js?v=f8e6e2b023", "landmarks.js?v=f8e6e2b023", "shops.js?v=f8e6e2b023", "yards.js?v=f8e6e2b023", "roadside.js?v=f8e6e2b023", "order.js?v=f8e6e2b023", "world.js?v=f8e6e2b023", "route.js?v=f8e6e2b023", "figures3d.js?v=f8e6e2b023", "signals3d.js?v=f8e6e2b023", "light.js?v=f8e6e2b023", "ground3d.js?v=f8e6e2b023", "busanza3d.js?v=f8e6e2b023", "houses.js?v=f8e6e2b023", "flora.js?v=f8e6e2b023", "world3d.js?v=f8e6e2b023", "hands3d.js?v=f8e6e2b023", "cockpit.js?v=f8e6e2b023", "scene3d.js?v=f8e6e2b023", "scene3d-views.js?v=f8e6e2b023", "scene3d-show.js?v=f8e6e2b023", "voice.js?v=f8e6e2b023", "voice-view.js?v=f8e6e2b023", "examiner.js?v=f8e6e2b023", "controls.js?v=f8e6e2b023", "controls-view.js?v=f8e6e2b023", "air.js?v=f8e6e2b023", "radio.js?v=f8e6e2b023", "mission.js?v=f8e6e2b023", "mission-view.js?v=f8e6e2b023", "academy.js?v=f8e6e2b023", "guide.js?v=f8e6e2b023", "qrcode.js?v=f8e6e2b023", "people.js?v=f8e6e2b023", "menu.js?v=f8e6e2b023", "boot.js?v=f8e6e2b023", "app.js?v=f8e6e2b023", "manifest.webmanifest", "data/questions.json?v=f8e6e2b023", "data/signs.json?v=f8e6e2b023", "data/glossary.json?v=f8e6e2b023", "data/lessons.json?v=f8e6e2b023", "data/gazette.json?v=f8e6e2b023", "data/meta.json?v=f8e6e2b023", "data/register.json?v=f8e6e2b023", "data/sims.json?v=f8e6e2b023", "data/practical-exam.json?v=f8e6e2b023", "data/academy.json?v=f8e6e2b023", "data/voice.json?v=f8e6e2b023", "data/voice-words.json?v=f8e6e2b023", "data/countries.json?v=f8e6e2b023", "data/places.json?v=f8e6e2b023", "data/terms.json?v=f8e6e2b023", "data/radio.json?v=f8e6e2b023", "data/missions.json?v=f8e6e2b023", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
