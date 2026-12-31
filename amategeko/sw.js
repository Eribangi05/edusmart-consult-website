/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c8a5b717c9', ASSETS = 'amg-assets-817739db33';
var FILES = ["./", "index.html", "styles.css?v=c8a5b717c9", "web.css?v=c8a5b717c9", "theme.css?v=c8a5b717c9", "academy.css?v=c8a5b717c9", "people.css?v=c8a5b717c9", "play3d.css?v=c8a5b717c9", "voice.css?v=c8a5b717c9", "controls.css?v=c8a5b717c9", "icons.js?v=c8a5b717c9", "web-shim.js?v=c8a5b717c9", "cloud.js?v=c8a5b717c9", "engine.js?v=c8a5b717c9", "reader.js?v=c8a5b717c9", "officer.js?v=c8a5b717c9", "lights.js?v=c8a5b717c9", "diagrams.js?v=c8a5b717c9", "drive.js?v=c8a5b717c9", "sim.js?v=c8a5b717c9", "simview.js?v=c8a5b717c9", "play.js?v=c8a5b717c9", "plays.js?v=c8a5b717c9", "plays2.js?v=c8a5b717c9", "plays3d.js?v=c8a5b717c9", "vehicle.js?v=c8a5b717c9", "yard.js?v=c8a5b717c9", "cabin.js?v=c8a5b717c9", "busanza.js?v=c8a5b717c9", "busanza-view.js?v=c8a5b717c9", "road.js?v=c8a5b717c9", "fleet.js?v=c8a5b717c9", "impact.js?v=c8a5b717c9", "traffic.js?v=c8a5b717c9", "walkers.js?v=c8a5b717c9", "cameras.js?v=c8a5b717c9", "landmarks.js?v=c8a5b717c9", "yards.js?v=c8a5b717c9", "order.js?v=c8a5b717c9", "world.js?v=c8a5b717c9", "route.js?v=c8a5b717c9", "figures3d.js?v=c8a5b717c9", "signals3d.js?v=c8a5b717c9", "ground3d.js?v=c8a5b717c9", "busanza3d.js?v=c8a5b717c9", "houses.js?v=c8a5b717c9", "flora.js?v=c8a5b717c9", "world3d.js?v=c8a5b717c9", "hands3d.js?v=c8a5b717c9", "cockpit.js?v=c8a5b717c9", "scene3d.js?v=c8a5b717c9", "scene3d-views.js?v=c8a5b717c9", "scene3d-show.js?v=c8a5b717c9", "voice.js?v=c8a5b717c9", "voice-view.js?v=c8a5b717c9", "examiner.js?v=c8a5b717c9", "controls.js?v=c8a5b717c9", "controls-view.js?v=c8a5b717c9", "air.js?v=c8a5b717c9", "radio.js?v=c8a5b717c9", "academy.js?v=c8a5b717c9", "guide.js?v=c8a5b717c9", "qrcode.js?v=c8a5b717c9", "people.js?v=c8a5b717c9", "menu.js?v=c8a5b717c9", "boot.js?v=c8a5b717c9", "app.js?v=c8a5b717c9", "manifest.webmanifest", "data/questions.json?v=c8a5b717c9", "data/signs.json?v=c8a5b717c9", "data/glossary.json?v=c8a5b717c9", "data/lessons.json?v=c8a5b717c9", "data/gazette.json?v=c8a5b717c9", "data/meta.json?v=c8a5b717c9", "data/register.json?v=c8a5b717c9", "data/sims.json?v=c8a5b717c9", "data/practical-exam.json?v=c8a5b717c9", "data/academy.json?v=c8a5b717c9", "data/voice.json?v=c8a5b717c9", "data/voice-words.json?v=c8a5b717c9", "data/countries.json?v=c8a5b717c9", "data/places.json?v=c8a5b717c9", "data/terms.json?v=c8a5b717c9", "data/radio.json?v=c8a5b717c9", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
