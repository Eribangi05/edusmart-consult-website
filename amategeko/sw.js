/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'fdbf7381e1', ASSETS = 'amg-assets-3ef688cd09';
var FILES = ["./", "index.html", "styles.css?v=fdbf7381e1", "web.css?v=fdbf7381e1", "theme.css?v=fdbf7381e1", "academy.css?v=fdbf7381e1", "people.css?v=fdbf7381e1", "play3d.css?v=fdbf7381e1", "voice.css?v=fdbf7381e1", "controls.css?v=fdbf7381e1", "icons.js?v=fdbf7381e1", "web-shim.js?v=fdbf7381e1", "cloud.js?v=fdbf7381e1", "engine.js?v=fdbf7381e1", "reader.js?v=fdbf7381e1", "officer.js?v=fdbf7381e1", "lights.js?v=fdbf7381e1", "diagrams.js?v=fdbf7381e1", "drive.js?v=fdbf7381e1", "sim.js?v=fdbf7381e1", "simview.js?v=fdbf7381e1", "play.js?v=fdbf7381e1", "plays.js?v=fdbf7381e1", "plays2.js?v=fdbf7381e1", "plays3d.js?v=fdbf7381e1", "vehicle.js?v=fdbf7381e1", "yard.js?v=fdbf7381e1", "cabin.js?v=fdbf7381e1", "busanza.js?v=fdbf7381e1", "busanza-view.js?v=fdbf7381e1", "road.js?v=fdbf7381e1", "fleet.js?v=fdbf7381e1", "traffic.js?v=fdbf7381e1", "walkers.js?v=fdbf7381e1", "cameras.js?v=fdbf7381e1", "landmarks.js?v=fdbf7381e1", "yards.js?v=fdbf7381e1", "order.js?v=fdbf7381e1", "world.js?v=fdbf7381e1", "route.js?v=fdbf7381e1", "figures3d.js?v=fdbf7381e1", "signals3d.js?v=fdbf7381e1", "ground3d.js?v=fdbf7381e1", "busanza3d.js?v=fdbf7381e1", "houses.js?v=fdbf7381e1", "flora.js?v=fdbf7381e1", "world3d.js?v=fdbf7381e1", "hands3d.js?v=fdbf7381e1", "cockpit.js?v=fdbf7381e1", "scene3d.js?v=fdbf7381e1", "scene3d-views.js?v=fdbf7381e1", "scene3d-show.js?v=fdbf7381e1", "voice.js?v=fdbf7381e1", "voice-view.js?v=fdbf7381e1", "examiner.js?v=fdbf7381e1", "controls.js?v=fdbf7381e1", "controls-view.js?v=fdbf7381e1", "air.js?v=fdbf7381e1", "academy.js?v=fdbf7381e1", "guide.js?v=fdbf7381e1", "qrcode.js?v=fdbf7381e1", "people.js?v=fdbf7381e1", "menu.js?v=fdbf7381e1", "boot.js?v=fdbf7381e1", "app.js?v=fdbf7381e1", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
