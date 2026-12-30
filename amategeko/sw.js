/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'c9edf0a283', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=c9edf0a283", "web.css?v=c9edf0a283", "theme.css?v=c9edf0a283", "academy.css?v=c9edf0a283", "people.css?v=c9edf0a283", "play3d.css?v=c9edf0a283", "controls.css?v=c9edf0a283", "icons.js?v=c9edf0a283", "web-shim.js?v=c9edf0a283", "cloud.js?v=c9edf0a283", "engine.js?v=c9edf0a283", "reader.js?v=c9edf0a283", "officer.js?v=c9edf0a283", "lights.js?v=c9edf0a283", "diagrams.js?v=c9edf0a283", "drive.js?v=c9edf0a283", "sim.js?v=c9edf0a283", "simview.js?v=c9edf0a283", "play.js?v=c9edf0a283", "plays.js?v=c9edf0a283", "plays2.js?v=c9edf0a283", "plays3d.js?v=c9edf0a283", "vehicle.js?v=c9edf0a283", "yard.js?v=c9edf0a283", "road.js?v=c9edf0a283", "ground3d.js?v=c9edf0a283", "hands3d.js?v=c9edf0a283", "cockpit.js?v=c9edf0a283", "scene3d.js?v=c9edf0a283", "scene3d-views.js?v=c9edf0a283", "scene3d-show.js?v=c9edf0a283", "examiner.js?v=c9edf0a283", "controls.js?v=c9edf0a283", "controls-view.js?v=c9edf0a283", "academy.js?v=c9edf0a283", "guide.js?v=c9edf0a283", "qrcode.js?v=c9edf0a283", "people.js?v=c9edf0a283", "boot.js?v=c9edf0a283", "app.js?v=c9edf0a283", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
