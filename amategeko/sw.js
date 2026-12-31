/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c5c1cf94cd', ASSETS = 'amg-assets-d35da20740';
var FILES = ["./", "index.html", "styles.css?v=c5c1cf94cd", "web.css?v=c5c1cf94cd", "theme.css?v=c5c1cf94cd", "academy.css?v=c5c1cf94cd", "people.css?v=c5c1cf94cd", "play3d.css?v=c5c1cf94cd", "controls.css?v=c5c1cf94cd", "icons.js?v=c5c1cf94cd", "web-shim.js?v=c5c1cf94cd", "cloud.js?v=c5c1cf94cd", "engine.js?v=c5c1cf94cd", "reader.js?v=c5c1cf94cd", "officer.js?v=c5c1cf94cd", "lights.js?v=c5c1cf94cd", "diagrams.js?v=c5c1cf94cd", "drive.js?v=c5c1cf94cd", "sim.js?v=c5c1cf94cd", "simview.js?v=c5c1cf94cd", "play.js?v=c5c1cf94cd", "plays.js?v=c5c1cf94cd", "plays2.js?v=c5c1cf94cd", "plays3d.js?v=c5c1cf94cd", "vehicle.js?v=c5c1cf94cd", "yard.js?v=c5c1cf94cd", "road.js?v=c5c1cf94cd", "traffic.js?v=c5c1cf94cd", "walkers.js?v=c5c1cf94cd", "landmarks.js?v=c5c1cf94cd", "world.js?v=c5c1cf94cd", "ground3d.js?v=c5c1cf94cd", "houses.js?v=c5c1cf94cd", "world3d.js?v=c5c1cf94cd", "hands3d.js?v=c5c1cf94cd", "cockpit.js?v=c5c1cf94cd", "scene3d.js?v=c5c1cf94cd", "scene3d-views.js?v=c5c1cf94cd", "scene3d-show.js?v=c5c1cf94cd", "examiner.js?v=c5c1cf94cd", "controls.js?v=c5c1cf94cd", "controls-view.js?v=c5c1cf94cd", "academy.js?v=c5c1cf94cd", "guide.js?v=c5c1cf94cd", "qrcode.js?v=c5c1cf94cd", "people.js?v=c5c1cf94cd", "boot.js?v=c5c1cf94cd", "app.js?v=c5c1cf94cd", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
