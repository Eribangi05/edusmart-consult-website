/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '59d10aec2c', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=59d10aec2c", "web.css?v=59d10aec2c", "theme.css?v=59d10aec2c", "academy.css?v=59d10aec2c", "people.css?v=59d10aec2c", "play3d.css?v=59d10aec2c", "controls.css?v=59d10aec2c", "icons.js?v=59d10aec2c", "web-shim.js?v=59d10aec2c", "cloud.js?v=59d10aec2c", "engine.js?v=59d10aec2c", "reader.js?v=59d10aec2c", "officer.js?v=59d10aec2c", "lights.js?v=59d10aec2c", "diagrams.js?v=59d10aec2c", "drive.js?v=59d10aec2c", "sim.js?v=59d10aec2c", "simview.js?v=59d10aec2c", "play.js?v=59d10aec2c", "plays.js?v=59d10aec2c", "plays2.js?v=59d10aec2c", "plays3d.js?v=59d10aec2c", "vehicle.js?v=59d10aec2c", "yard.js?v=59d10aec2c", "road.js?v=59d10aec2c", "ground3d.js?v=59d10aec2c", "hands3d.js?v=59d10aec2c", "cockpit.js?v=59d10aec2c", "scene3d.js?v=59d10aec2c", "scene3d-views.js?v=59d10aec2c", "scene3d-show.js?v=59d10aec2c", "examiner.js?v=59d10aec2c", "controls.js?v=59d10aec2c", "controls-view.js?v=59d10aec2c", "academy.js?v=59d10aec2c", "guide.js?v=59d10aec2c", "qrcode.js?v=59d10aec2c", "people.js?v=59d10aec2c", "boot.js?v=59d10aec2c", "app.js?v=59d10aec2c", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
