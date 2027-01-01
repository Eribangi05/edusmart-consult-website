/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e6f70cb192', ASSETS = 'amg-assets-89807f86b6';
var FILES = ["./", "index.html", "styles.css?v=e6f70cb192", "web.css?v=e6f70cb192", "theme.css?v=e6f70cb192", "academy.css?v=e6f70cb192", "people.css?v=e6f70cb192", "play3d.css?v=e6f70cb192", "voice.css?v=e6f70cb192", "controls.css?v=e6f70cb192", "icons.js?v=e6f70cb192", "web-shim.js?v=e6f70cb192", "cloud.js?v=e6f70cb192", "engine.js?v=e6f70cb192", "reader.js?v=e6f70cb192", "officer.js?v=e6f70cb192", "lights.js?v=e6f70cb192", "diagrams.js?v=e6f70cb192", "drive.js?v=e6f70cb192", "sim.js?v=e6f70cb192", "simview.js?v=e6f70cb192", "play.js?v=e6f70cb192", "plays.js?v=e6f70cb192", "plays2.js?v=e6f70cb192", "plays3d.js?v=e6f70cb192", "vehicle.js?v=e6f70cb192", "yard.js?v=e6f70cb192", "cabin.js?v=e6f70cb192", "busanza.js?v=e6f70cb192", "busanza-view.js?v=e6f70cb192", "road.js?v=e6f70cb192", "fleet.js?v=e6f70cb192", "impact.js?v=e6f70cb192", "traffic.js?v=e6f70cb192", "walkers.js?v=e6f70cb192", "cameras.js?v=e6f70cb192", "landmarks.js?v=e6f70cb192", "shops.js?v=e6f70cb192", "yards.js?v=e6f70cb192", "order.js?v=e6f70cb192", "world.js?v=e6f70cb192", "route.js?v=e6f70cb192", "figures3d.js?v=e6f70cb192", "signals3d.js?v=e6f70cb192", "light.js?v=e6f70cb192", "ground3d.js?v=e6f70cb192", "busanza3d.js?v=e6f70cb192", "houses.js?v=e6f70cb192", "flora.js?v=e6f70cb192", "world3d.js?v=e6f70cb192", "hands3d.js?v=e6f70cb192", "cockpit.js?v=e6f70cb192", "scene3d.js?v=e6f70cb192", "scene3d-views.js?v=e6f70cb192", "scene3d-show.js?v=e6f70cb192", "voice.js?v=e6f70cb192", "voice-view.js?v=e6f70cb192", "examiner.js?v=e6f70cb192", "controls.js?v=e6f70cb192", "controls-view.js?v=e6f70cb192", "air.js?v=e6f70cb192", "radio.js?v=e6f70cb192", "academy.js?v=e6f70cb192", "guide.js?v=e6f70cb192", "qrcode.js?v=e6f70cb192", "people.js?v=e6f70cb192", "menu.js?v=e6f70cb192", "boot.js?v=e6f70cb192", "app.js?v=e6f70cb192", "manifest.webmanifest", "data/questions.json?v=e6f70cb192", "data/signs.json?v=e6f70cb192", "data/glossary.json?v=e6f70cb192", "data/lessons.json?v=e6f70cb192", "data/gazette.json?v=e6f70cb192", "data/meta.json?v=e6f70cb192", "data/register.json?v=e6f70cb192", "data/sims.json?v=e6f70cb192", "data/practical-exam.json?v=e6f70cb192", "data/academy.json?v=e6f70cb192", "data/voice.json?v=e6f70cb192", "data/voice-words.json?v=e6f70cb192", "data/countries.json?v=e6f70cb192", "data/places.json?v=e6f70cb192", "data/terms.json?v=e6f70cb192", "data/radio.json?v=e6f70cb192", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
