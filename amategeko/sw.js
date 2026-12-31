/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '1b7509ec95', ASSETS = 'amg-assets-0d5ed01360';
var FILES = ["./", "index.html", "styles.css?v=1b7509ec95", "web.css?v=1b7509ec95", "theme.css?v=1b7509ec95", "academy.css?v=1b7509ec95", "people.css?v=1b7509ec95", "play3d.css?v=1b7509ec95", "voice.css?v=1b7509ec95", "controls.css?v=1b7509ec95", "icons.js?v=1b7509ec95", "web-shim.js?v=1b7509ec95", "cloud.js?v=1b7509ec95", "engine.js?v=1b7509ec95", "reader.js?v=1b7509ec95", "officer.js?v=1b7509ec95", "lights.js?v=1b7509ec95", "diagrams.js?v=1b7509ec95", "drive.js?v=1b7509ec95", "sim.js?v=1b7509ec95", "simview.js?v=1b7509ec95", "play.js?v=1b7509ec95", "plays.js?v=1b7509ec95", "plays2.js?v=1b7509ec95", "plays3d.js?v=1b7509ec95", "vehicle.js?v=1b7509ec95", "yard.js?v=1b7509ec95", "road.js?v=1b7509ec95", "ground3d.js?v=1b7509ec95", "hands3d.js?v=1b7509ec95", "cockpit.js?v=1b7509ec95", "scene3d.js?v=1b7509ec95", "scene3d-views.js?v=1b7509ec95", "scene3d-show.js?v=1b7509ec95", "voice.js?v=1b7509ec95", "voice-view.js?v=1b7509ec95", "examiner.js?v=1b7509ec95", "controls.js?v=1b7509ec95", "controls-view.js?v=1b7509ec95", "academy.js?v=1b7509ec95", "guide.js?v=1b7509ec95", "qrcode.js?v=1b7509ec95", "people.js?v=1b7509ec95", "boot.js?v=1b7509ec95", "app.js?v=1b7509ec95", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
