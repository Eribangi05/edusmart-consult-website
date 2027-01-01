/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b57ef60d60', ASSETS = 'amg-assets-b20368d15c';
var FILES = ["./", "index.html", "styles.css?v=b57ef60d60", "web.css?v=b57ef60d60", "theme.css?v=b57ef60d60", "academy.css?v=b57ef60d60", "mission.css?v=b57ef60d60", "people.css?v=b57ef60d60", "play3d.css?v=b57ef60d60", "voice.css?v=b57ef60d60", "controls.css?v=b57ef60d60", "icons.js?v=b57ef60d60", "web-shim.js?v=b57ef60d60", "cloud.js?v=b57ef60d60", "engine.js?v=b57ef60d60", "reader.js?v=b57ef60d60", "officer.js?v=b57ef60d60", "lights.js?v=b57ef60d60", "diagrams.js?v=b57ef60d60", "drive.js?v=b57ef60d60", "sim.js?v=b57ef60d60", "simview.js?v=b57ef60d60", "play.js?v=b57ef60d60", "plays.js?v=b57ef60d60", "plays2.js?v=b57ef60d60", "plays3d.js?v=b57ef60d60", "vehicle.js?v=b57ef60d60", "yard.js?v=b57ef60d60", "cabin.js?v=b57ef60d60", "busanza.js?v=b57ef60d60", "busanza-view.js?v=b57ef60d60", "road.js?v=b57ef60d60", "fleet.js?v=b57ef60d60", "impact.js?v=b57ef60d60", "traffic.js?v=b57ef60d60", "walkers.js?v=b57ef60d60", "cameras.js?v=b57ef60d60", "landmarks.js?v=b57ef60d60", "shops.js?v=b57ef60d60", "yards.js?v=b57ef60d60", "roadside.js?v=b57ef60d60", "order.js?v=b57ef60d60", "world.js?v=b57ef60d60", "route.js?v=b57ef60d60", "regions.js?v=b57ef60d60", "figures3d.js?v=b57ef60d60", "signals3d.js?v=b57ef60d60", "light.js?v=b57ef60d60", "ground3d.js?v=b57ef60d60", "busanza3d.js?v=b57ef60d60", "houses.js?v=b57ef60d60", "flora.js?v=b57ef60d60", "world3d.js?v=b57ef60d60", "hands3d.js?v=b57ef60d60", "cockpit.js?v=b57ef60d60", "scene3d.js?v=b57ef60d60", "scene3d-views.js?v=b57ef60d60", "scene3d-show.js?v=b57ef60d60", "voice.js?v=b57ef60d60", "voice-view.js?v=b57ef60d60", "examiner.js?v=b57ef60d60", "controls.js?v=b57ef60d60", "controls-view.js?v=b57ef60d60", "air.js?v=b57ef60d60", "radio.js?v=b57ef60d60", "mission.js?v=b57ef60d60", "mission-view.js?v=b57ef60d60", "academy.js?v=b57ef60d60", "guide.js?v=b57ef60d60", "qrcode.js?v=b57ef60d60", "people.js?v=b57ef60d60", "menu.js?v=b57ef60d60", "boot.js?v=b57ef60d60", "app.js?v=b57ef60d60", "manifest.webmanifest", "data/questions.json?v=b57ef60d60", "data/signs.json?v=b57ef60d60", "data/glossary.json?v=b57ef60d60", "data/lessons.json?v=b57ef60d60", "data/gazette.json?v=b57ef60d60", "data/meta.json?v=b57ef60d60", "data/register.json?v=b57ef60d60", "data/sims.json?v=b57ef60d60", "data/practical-exam.json?v=b57ef60d60", "data/academy.json?v=b57ef60d60", "data/voice.json?v=b57ef60d60", "data/voice-words.json?v=b57ef60d60", "data/countries.json?v=b57ef60d60", "data/places.json?v=b57ef60d60", "data/terms.json?v=b57ef60d60", "data/radio.json?v=b57ef60d60", "data/missions.json?v=b57ef60d60", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
