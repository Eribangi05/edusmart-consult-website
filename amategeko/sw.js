/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '97f4f137e3', ASSETS = 'amg-assets-9197fbcc78';
var FILES = ["./", "index.html", "styles.css?v=97f4f137e3", "web.css?v=97f4f137e3", "theme.css?v=97f4f137e3", "academy.css?v=97f4f137e3", "people.css?v=97f4f137e3", "play3d.css?v=97f4f137e3", "voice.css?v=97f4f137e3", "controls.css?v=97f4f137e3", "icons.js?v=97f4f137e3", "web-shim.js?v=97f4f137e3", "cloud.js?v=97f4f137e3", "engine.js?v=97f4f137e3", "reader.js?v=97f4f137e3", "officer.js?v=97f4f137e3", "lights.js?v=97f4f137e3", "diagrams.js?v=97f4f137e3", "drive.js?v=97f4f137e3", "sim.js?v=97f4f137e3", "simview.js?v=97f4f137e3", "play.js?v=97f4f137e3", "plays.js?v=97f4f137e3", "plays2.js?v=97f4f137e3", "plays3d.js?v=97f4f137e3", "vehicle.js?v=97f4f137e3", "yard.js?v=97f4f137e3", "road.js?v=97f4f137e3", "ground3d.js?v=97f4f137e3", "hands3d.js?v=97f4f137e3", "cockpit.js?v=97f4f137e3", "scene3d.js?v=97f4f137e3", "scene3d-views.js?v=97f4f137e3", "scene3d-show.js?v=97f4f137e3", "voice.js?v=97f4f137e3", "voice-view.js?v=97f4f137e3", "examiner.js?v=97f4f137e3", "controls.js?v=97f4f137e3", "controls-view.js?v=97f4f137e3", "academy.js?v=97f4f137e3", "guide.js?v=97f4f137e3", "qrcode.js?v=97f4f137e3", "people.js?v=97f4f137e3", "boot.js?v=97f4f137e3", "app.js?v=97f4f137e3", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
