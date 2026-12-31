/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'fb4d030d11', ASSETS = 'amg-assets-817739db33';
var FILES = ["./", "index.html", "styles.css?v=fb4d030d11", "web.css?v=fb4d030d11", "theme.css?v=fb4d030d11", "academy.css?v=fb4d030d11", "people.css?v=fb4d030d11", "play3d.css?v=fb4d030d11", "voice.css?v=fb4d030d11", "controls.css?v=fb4d030d11", "icons.js?v=fb4d030d11", "web-shim.js?v=fb4d030d11", "cloud.js?v=fb4d030d11", "engine.js?v=fb4d030d11", "reader.js?v=fb4d030d11", "officer.js?v=fb4d030d11", "lights.js?v=fb4d030d11", "diagrams.js?v=fb4d030d11", "drive.js?v=fb4d030d11", "sim.js?v=fb4d030d11", "simview.js?v=fb4d030d11", "play.js?v=fb4d030d11", "plays.js?v=fb4d030d11", "plays2.js?v=fb4d030d11", "plays3d.js?v=fb4d030d11", "vehicle.js?v=fb4d030d11", "yard.js?v=fb4d030d11", "cabin.js?v=fb4d030d11", "busanza.js?v=fb4d030d11", "busanza-view.js?v=fb4d030d11", "road.js?v=fb4d030d11", "fleet.js?v=fb4d030d11", "impact.js?v=fb4d030d11", "traffic.js?v=fb4d030d11", "walkers.js?v=fb4d030d11", "cameras.js?v=fb4d030d11", "landmarks.js?v=fb4d030d11", "yards.js?v=fb4d030d11", "order.js?v=fb4d030d11", "world.js?v=fb4d030d11", "route.js?v=fb4d030d11", "figures3d.js?v=fb4d030d11", "signals3d.js?v=fb4d030d11", "ground3d.js?v=fb4d030d11", "busanza3d.js?v=fb4d030d11", "houses.js?v=fb4d030d11", "flora.js?v=fb4d030d11", "world3d.js?v=fb4d030d11", "hands3d.js?v=fb4d030d11", "cockpit.js?v=fb4d030d11", "scene3d.js?v=fb4d030d11", "scene3d-views.js?v=fb4d030d11", "scene3d-show.js?v=fb4d030d11", "voice.js?v=fb4d030d11", "voice-view.js?v=fb4d030d11", "examiner.js?v=fb4d030d11", "controls.js?v=fb4d030d11", "controls-view.js?v=fb4d030d11", "air.js?v=fb4d030d11", "radio.js?v=fb4d030d11", "academy.js?v=fb4d030d11", "guide.js?v=fb4d030d11", "qrcode.js?v=fb4d030d11", "people.js?v=fb4d030d11", "menu.js?v=fb4d030d11", "boot.js?v=fb4d030d11", "app.js?v=fb4d030d11", "manifest.webmanifest", "data/questions.json?v=fb4d030d11", "data/signs.json?v=fb4d030d11", "data/glossary.json?v=fb4d030d11", "data/lessons.json?v=fb4d030d11", "data/gazette.json?v=fb4d030d11", "data/meta.json?v=fb4d030d11", "data/register.json?v=fb4d030d11", "data/sims.json?v=fb4d030d11", "data/practical-exam.json?v=fb4d030d11", "data/academy.json?v=fb4d030d11", "data/voice.json?v=fb4d030d11", "data/voice-words.json?v=fb4d030d11", "data/countries.json?v=fb4d030d11", "data/places.json?v=fb4d030d11", "data/terms.json?v=fb4d030d11", "data/radio.json?v=fb4d030d11", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
