/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c715c8ce29', ASSETS = 'amg-assets-e32194a9b4';
var FILES = ["./", "index.html", "styles.css?v=c715c8ce29", "web.css?v=c715c8ce29", "theme.css?v=c715c8ce29", "academy.css?v=c715c8ce29", "mission.css?v=c715c8ce29", "people.css?v=c715c8ce29", "play3d.css?v=c715c8ce29", "voice.css?v=c715c8ce29", "controls.css?v=c715c8ce29", "icons.js?v=c715c8ce29", "web-shim.js?v=c715c8ce29", "cloud.js?v=c715c8ce29", "engine.js?v=c715c8ce29", "reader.js?v=c715c8ce29", "officer.js?v=c715c8ce29", "lights.js?v=c715c8ce29", "diagrams.js?v=c715c8ce29", "drive.js?v=c715c8ce29", "sim.js?v=c715c8ce29", "simview.js?v=c715c8ce29", "play.js?v=c715c8ce29", "plays.js?v=c715c8ce29", "plays2.js?v=c715c8ce29", "plays3d.js?v=c715c8ce29", "vehicle.js?v=c715c8ce29", "yard.js?v=c715c8ce29", "cabin.js?v=c715c8ce29", "busanza.js?v=c715c8ce29", "busanza-view.js?v=c715c8ce29", "road.js?v=c715c8ce29", "fleet.js?v=c715c8ce29", "impact.js?v=c715c8ce29", "traffic.js?v=c715c8ce29", "walkers.js?v=c715c8ce29", "cameras.js?v=c715c8ce29", "landmarks.js?v=c715c8ce29", "shops.js?v=c715c8ce29", "yards.js?v=c715c8ce29", "roadside.js?v=c715c8ce29", "order.js?v=c715c8ce29", "world.js?v=c715c8ce29", "route.js?v=c715c8ce29", "figures3d.js?v=c715c8ce29", "signals3d.js?v=c715c8ce29", "light.js?v=c715c8ce29", "ground3d.js?v=c715c8ce29", "busanza3d.js?v=c715c8ce29", "houses.js?v=c715c8ce29", "flora.js?v=c715c8ce29", "world3d.js?v=c715c8ce29", "hands3d.js?v=c715c8ce29", "cockpit.js?v=c715c8ce29", "scene3d.js?v=c715c8ce29", "scene3d-views.js?v=c715c8ce29", "scene3d-show.js?v=c715c8ce29", "voice.js?v=c715c8ce29", "voice-view.js?v=c715c8ce29", "examiner.js?v=c715c8ce29", "controls.js?v=c715c8ce29", "controls-view.js?v=c715c8ce29", "air.js?v=c715c8ce29", "radio.js?v=c715c8ce29", "mission.js?v=c715c8ce29", "mission-view.js?v=c715c8ce29", "academy.js?v=c715c8ce29", "guide.js?v=c715c8ce29", "qrcode.js?v=c715c8ce29", "people.js?v=c715c8ce29", "menu.js?v=c715c8ce29", "boot.js?v=c715c8ce29", "app.js?v=c715c8ce29", "manifest.webmanifest", "data/questions.json?v=c715c8ce29", "data/signs.json?v=c715c8ce29", "data/glossary.json?v=c715c8ce29", "data/lessons.json?v=c715c8ce29", "data/gazette.json?v=c715c8ce29", "data/meta.json?v=c715c8ce29", "data/register.json?v=c715c8ce29", "data/sims.json?v=c715c8ce29", "data/practical-exam.json?v=c715c8ce29", "data/academy.json?v=c715c8ce29", "data/voice.json?v=c715c8ce29", "data/voice-words.json?v=c715c8ce29", "data/countries.json?v=c715c8ce29", "data/places.json?v=c715c8ce29", "data/terms.json?v=c715c8ce29", "data/radio.json?v=c715c8ce29", "data/missions.json?v=c715c8ce29", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
