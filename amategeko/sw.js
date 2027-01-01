/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '9bc9eac719', ASSETS = 'amg-assets-89807f86b6';
var FILES = ["./", "index.html", "styles.css?v=9bc9eac719", "web.css?v=9bc9eac719", "theme.css?v=9bc9eac719", "academy.css?v=9bc9eac719", "mission.css?v=9bc9eac719", "people.css?v=9bc9eac719", "play3d.css?v=9bc9eac719", "voice.css?v=9bc9eac719", "controls.css?v=9bc9eac719", "icons.js?v=9bc9eac719", "web-shim.js?v=9bc9eac719", "cloud.js?v=9bc9eac719", "engine.js?v=9bc9eac719", "reader.js?v=9bc9eac719", "officer.js?v=9bc9eac719", "lights.js?v=9bc9eac719", "diagrams.js?v=9bc9eac719", "drive.js?v=9bc9eac719", "sim.js?v=9bc9eac719", "simview.js?v=9bc9eac719", "play.js?v=9bc9eac719", "plays.js?v=9bc9eac719", "plays2.js?v=9bc9eac719", "plays3d.js?v=9bc9eac719", "vehicle.js?v=9bc9eac719", "yard.js?v=9bc9eac719", "cabin.js?v=9bc9eac719", "busanza.js?v=9bc9eac719", "busanza-view.js?v=9bc9eac719", "road.js?v=9bc9eac719", "fleet.js?v=9bc9eac719", "impact.js?v=9bc9eac719", "traffic.js?v=9bc9eac719", "walkers.js?v=9bc9eac719", "cameras.js?v=9bc9eac719", "landmarks.js?v=9bc9eac719", "shops.js?v=9bc9eac719", "yards.js?v=9bc9eac719", "order.js?v=9bc9eac719", "world.js?v=9bc9eac719", "route.js?v=9bc9eac719", "figures3d.js?v=9bc9eac719", "signals3d.js?v=9bc9eac719", "light.js?v=9bc9eac719", "ground3d.js?v=9bc9eac719", "busanza3d.js?v=9bc9eac719", "houses.js?v=9bc9eac719", "flora.js?v=9bc9eac719", "world3d.js?v=9bc9eac719", "hands3d.js?v=9bc9eac719", "cockpit.js?v=9bc9eac719", "scene3d.js?v=9bc9eac719", "scene3d-views.js?v=9bc9eac719", "scene3d-show.js?v=9bc9eac719", "voice.js?v=9bc9eac719", "voice-view.js?v=9bc9eac719", "examiner.js?v=9bc9eac719", "controls.js?v=9bc9eac719", "controls-view.js?v=9bc9eac719", "air.js?v=9bc9eac719", "radio.js?v=9bc9eac719", "mission.js?v=9bc9eac719", "mission-view.js?v=9bc9eac719", "academy.js?v=9bc9eac719", "guide.js?v=9bc9eac719", "qrcode.js?v=9bc9eac719", "people.js?v=9bc9eac719", "menu.js?v=9bc9eac719", "boot.js?v=9bc9eac719", "app.js?v=9bc9eac719", "manifest.webmanifest", "data/questions.json?v=9bc9eac719", "data/signs.json?v=9bc9eac719", "data/glossary.json?v=9bc9eac719", "data/lessons.json?v=9bc9eac719", "data/gazette.json?v=9bc9eac719", "data/meta.json?v=9bc9eac719", "data/register.json?v=9bc9eac719", "data/sims.json?v=9bc9eac719", "data/practical-exam.json?v=9bc9eac719", "data/academy.json?v=9bc9eac719", "data/voice.json?v=9bc9eac719", "data/voice-words.json?v=9bc9eac719", "data/countries.json?v=9bc9eac719", "data/places.json?v=9bc9eac719", "data/terms.json?v=9bc9eac719", "data/radio.json?v=9bc9eac719", "data/missions.json?v=9bc9eac719", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
