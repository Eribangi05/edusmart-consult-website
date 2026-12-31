/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'ed1a2845fe', ASSETS = 'amg-assets-0fc3626e40';
var FILES = ["./", "index.html", "styles.css?v=ed1a2845fe", "web.css?v=ed1a2845fe", "theme.css?v=ed1a2845fe", "academy.css?v=ed1a2845fe", "people.css?v=ed1a2845fe", "play3d.css?v=ed1a2845fe", "voice.css?v=ed1a2845fe", "controls.css?v=ed1a2845fe", "icons.js?v=ed1a2845fe", "web-shim.js?v=ed1a2845fe", "cloud.js?v=ed1a2845fe", "engine.js?v=ed1a2845fe", "reader.js?v=ed1a2845fe", "officer.js?v=ed1a2845fe", "lights.js?v=ed1a2845fe", "diagrams.js?v=ed1a2845fe", "drive.js?v=ed1a2845fe", "sim.js?v=ed1a2845fe", "simview.js?v=ed1a2845fe", "play.js?v=ed1a2845fe", "plays.js?v=ed1a2845fe", "plays2.js?v=ed1a2845fe", "plays3d.js?v=ed1a2845fe", "vehicle.js?v=ed1a2845fe", "yard.js?v=ed1a2845fe", "cabin.js?v=ed1a2845fe", "busanza.js?v=ed1a2845fe", "busanza-view.js?v=ed1a2845fe", "road.js?v=ed1a2845fe", "fleet.js?v=ed1a2845fe", "impact.js?v=ed1a2845fe", "traffic.js?v=ed1a2845fe", "walkers.js?v=ed1a2845fe", "cameras.js?v=ed1a2845fe", "landmarks.js?v=ed1a2845fe", "yards.js?v=ed1a2845fe", "order.js?v=ed1a2845fe", "world.js?v=ed1a2845fe", "route.js?v=ed1a2845fe", "figures3d.js?v=ed1a2845fe", "signals3d.js?v=ed1a2845fe", "ground3d.js?v=ed1a2845fe", "busanza3d.js?v=ed1a2845fe", "houses.js?v=ed1a2845fe", "flora.js?v=ed1a2845fe", "world3d.js?v=ed1a2845fe", "hands3d.js?v=ed1a2845fe", "cockpit.js?v=ed1a2845fe", "scene3d.js?v=ed1a2845fe", "scene3d-views.js?v=ed1a2845fe", "scene3d-show.js?v=ed1a2845fe", "voice.js?v=ed1a2845fe", "voice-view.js?v=ed1a2845fe", "examiner.js?v=ed1a2845fe", "controls.js?v=ed1a2845fe", "controls-view.js?v=ed1a2845fe", "air.js?v=ed1a2845fe", "radio.js?v=ed1a2845fe", "academy.js?v=ed1a2845fe", "guide.js?v=ed1a2845fe", "qrcode.js?v=ed1a2845fe", "people.js?v=ed1a2845fe", "menu.js?v=ed1a2845fe", "boot.js?v=ed1a2845fe", "app.js?v=ed1a2845fe", "manifest.webmanifest", "data/questions.json?v=ed1a2845fe", "data/signs.json?v=ed1a2845fe", "data/glossary.json?v=ed1a2845fe", "data/lessons.json?v=ed1a2845fe", "data/gazette.json?v=ed1a2845fe", "data/meta.json?v=ed1a2845fe", "data/register.json?v=ed1a2845fe", "data/sims.json?v=ed1a2845fe", "data/practical-exam.json?v=ed1a2845fe", "data/academy.json?v=ed1a2845fe", "data/voice.json?v=ed1a2845fe", "data/voice-words.json?v=ed1a2845fe", "data/countries.json?v=ed1a2845fe", "data/places.json?v=ed1a2845fe", "data/terms.json?v=ed1a2845fe", "data/radio.json?v=ed1a2845fe", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
  if (/\/(assets|vendor)\//.test(u.pathname)) {       // pictures, documents and the document reader: kept once opened
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) {
      return m || fetch(r).then(function (res) { if (res.status === 200) { var cp = res.clone(); caches.open(ASSETS).then(function (c) { c.put(r, cp); }).catch(function () {}); } return res; });
    }));
    return;
  }
  e.respondWith(core(r).then(function (m) { return m || fetch(r).catch(function () { return core(r, true).then(function (x) { return x || Response.error(); }); }); }));
});
