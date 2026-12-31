/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '35cce897cc', ASSETS = 'amg-assets-0d5ed01360';
var FILES = ["./", "index.html", "styles.css?v=35cce897cc", "web.css?v=35cce897cc", "theme.css?v=35cce897cc", "academy.css?v=35cce897cc", "people.css?v=35cce897cc", "play3d.css?v=35cce897cc", "voice.css?v=35cce897cc", "controls.css?v=35cce897cc", "icons.js?v=35cce897cc", "web-shim.js?v=35cce897cc", "cloud.js?v=35cce897cc", "engine.js?v=35cce897cc", "reader.js?v=35cce897cc", "officer.js?v=35cce897cc", "lights.js?v=35cce897cc", "diagrams.js?v=35cce897cc", "drive.js?v=35cce897cc", "sim.js?v=35cce897cc", "simview.js?v=35cce897cc", "play.js?v=35cce897cc", "plays.js?v=35cce897cc", "plays2.js?v=35cce897cc", "plays3d.js?v=35cce897cc", "vehicle.js?v=35cce897cc", "yard.js?v=35cce897cc", "road.js?v=35cce897cc", "ground3d.js?v=35cce897cc", "hands3d.js?v=35cce897cc", "cockpit.js?v=35cce897cc", "scene3d.js?v=35cce897cc", "scene3d-views.js?v=35cce897cc", "scene3d-show.js?v=35cce897cc", "voice.js?v=35cce897cc", "voice-view.js?v=35cce897cc", "examiner.js?v=35cce897cc", "controls.js?v=35cce897cc", "controls-view.js?v=35cce897cc", "academy.js?v=35cce897cc", "guide.js?v=35cce897cc", "qrcode.js?v=35cce897cc", "people.js?v=35cce897cc", "boot.js?v=35cce897cc", "app.js?v=35cce897cc", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
