/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '97394c3c43', ASSETS = 'amg-assets-89807f86b6';
var FILES = ["./", "index.html", "styles.css?v=97394c3c43", "web.css?v=97394c3c43", "theme.css?v=97394c3c43", "academy.css?v=97394c3c43", "people.css?v=97394c3c43", "play3d.css?v=97394c3c43", "voice.css?v=97394c3c43", "controls.css?v=97394c3c43", "icons.js?v=97394c3c43", "web-shim.js?v=97394c3c43", "cloud.js?v=97394c3c43", "engine.js?v=97394c3c43", "reader.js?v=97394c3c43", "officer.js?v=97394c3c43", "lights.js?v=97394c3c43", "diagrams.js?v=97394c3c43", "drive.js?v=97394c3c43", "sim.js?v=97394c3c43", "simview.js?v=97394c3c43", "play.js?v=97394c3c43", "plays.js?v=97394c3c43", "plays2.js?v=97394c3c43", "plays3d.js?v=97394c3c43", "vehicle.js?v=97394c3c43", "yard.js?v=97394c3c43", "cabin.js?v=97394c3c43", "busanza.js?v=97394c3c43", "busanza-view.js?v=97394c3c43", "road.js?v=97394c3c43", "fleet.js?v=97394c3c43", "impact.js?v=97394c3c43", "traffic.js?v=97394c3c43", "walkers.js?v=97394c3c43", "cameras.js?v=97394c3c43", "landmarks.js?v=97394c3c43", "shops.js?v=97394c3c43", "yards.js?v=97394c3c43", "order.js?v=97394c3c43", "world.js?v=97394c3c43", "route.js?v=97394c3c43", "figures3d.js?v=97394c3c43", "signals3d.js?v=97394c3c43", "light.js?v=97394c3c43", "ground3d.js?v=97394c3c43", "busanza3d.js?v=97394c3c43", "houses.js?v=97394c3c43", "flora.js?v=97394c3c43", "world3d.js?v=97394c3c43", "hands3d.js?v=97394c3c43", "cockpit.js?v=97394c3c43", "scene3d.js?v=97394c3c43", "scene3d-views.js?v=97394c3c43", "scene3d-show.js?v=97394c3c43", "voice.js?v=97394c3c43", "voice-view.js?v=97394c3c43", "examiner.js?v=97394c3c43", "controls.js?v=97394c3c43", "controls-view.js?v=97394c3c43", "air.js?v=97394c3c43", "radio.js?v=97394c3c43", "academy.js?v=97394c3c43", "guide.js?v=97394c3c43", "qrcode.js?v=97394c3c43", "people.js?v=97394c3c43", "menu.js?v=97394c3c43", "boot.js?v=97394c3c43", "app.js?v=97394c3c43", "manifest.webmanifest", "data/questions.json?v=97394c3c43", "data/signs.json?v=97394c3c43", "data/glossary.json?v=97394c3c43", "data/lessons.json?v=97394c3c43", "data/gazette.json?v=97394c3c43", "data/meta.json?v=97394c3c43", "data/register.json?v=97394c3c43", "data/sims.json?v=97394c3c43", "data/practical-exam.json?v=97394c3c43", "data/academy.json?v=97394c3c43", "data/voice.json?v=97394c3c43", "data/voice-words.json?v=97394c3c43", "data/countries.json?v=97394c3c43", "data/places.json?v=97394c3c43", "data/terms.json?v=97394c3c43", "data/radio.json?v=97394c3c43", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
