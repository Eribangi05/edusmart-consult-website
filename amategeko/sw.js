/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '7931f205cc', ASSETS = 'amg-assets-93b5a19aac';
var FILES = ["./", "index.html", "styles.css?v=7931f205cc", "web.css?v=7931f205cc", "theme.css?v=7931f205cc", "academy.css?v=7931f205cc", "mission.css?v=7931f205cc", "people.css?v=7931f205cc", "play3d.css?v=7931f205cc", "voice.css?v=7931f205cc", "controls.css?v=7931f205cc", "icons.js?v=7931f205cc", "web-shim.js?v=7931f205cc", "cloud.js?v=7931f205cc", "engine.js?v=7931f205cc", "reader.js?v=7931f205cc", "officer.js?v=7931f205cc", "lights.js?v=7931f205cc", "diagrams.js?v=7931f205cc", "drive.js?v=7931f205cc", "sim.js?v=7931f205cc", "simview.js?v=7931f205cc", "play.js?v=7931f205cc", "plays.js?v=7931f205cc", "plays2.js?v=7931f205cc", "plays3d.js?v=7931f205cc", "vehicle.js?v=7931f205cc", "yard.js?v=7931f205cc", "cabin.js?v=7931f205cc", "busanza.js?v=7931f205cc", "busanza-view.js?v=7931f205cc", "road.js?v=7931f205cc", "fleet.js?v=7931f205cc", "impact.js?v=7931f205cc", "traffic.js?v=7931f205cc", "walkers.js?v=7931f205cc", "cameras.js?v=7931f205cc", "landmarks.js?v=7931f205cc", "shops.js?v=7931f205cc", "yards.js?v=7931f205cc", "roadside.js?v=7931f205cc", "order.js?v=7931f205cc", "world.js?v=7931f205cc", "route.js?v=7931f205cc", "regions.js?v=7931f205cc", "figures3d.js?v=7931f205cc", "signals3d.js?v=7931f205cc", "light.js?v=7931f205cc", "ground3d.js?v=7931f205cc", "busanza3d.js?v=7931f205cc", "houses.js?v=7931f205cc", "flora.js?v=7931f205cc", "world3d.js?v=7931f205cc", "hands3d.js?v=7931f205cc", "cockpit.js?v=7931f205cc", "scene3d.js?v=7931f205cc", "scene3d-views.js?v=7931f205cc", "scene3d-show.js?v=7931f205cc", "voice.js?v=7931f205cc", "voice-view.js?v=7931f205cc", "examiner.js?v=7931f205cc", "controls.js?v=7931f205cc", "controls-view.js?v=7931f205cc", "air.js?v=7931f205cc", "radio.js?v=7931f205cc", "mission.js?v=7931f205cc", "mission-view.js?v=7931f205cc", "academy.js?v=7931f205cc", "guide.js?v=7931f205cc", "qrcode.js?v=7931f205cc", "people.js?v=7931f205cc", "menu.js?v=7931f205cc", "boot.js?v=7931f205cc", "app.js?v=7931f205cc", "manifest.webmanifest", "data/questions.json?v=7931f205cc", "data/signs.json?v=7931f205cc", "data/glossary.json?v=7931f205cc", "data/lessons.json?v=7931f205cc", "data/gazette.json?v=7931f205cc", "data/meta.json?v=7931f205cc", "data/register.json?v=7931f205cc", "data/sims.json?v=7931f205cc", "data/practical-exam.json?v=7931f205cc", "data/academy.json?v=7931f205cc", "data/voice.json?v=7931f205cc", "data/voice-words.json?v=7931f205cc", "data/countries.json?v=7931f205cc", "data/places.json?v=7931f205cc", "data/terms.json?v=7931f205cc", "data/radio.json?v=7931f205cc", "data/missions.json?v=7931f205cc", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
