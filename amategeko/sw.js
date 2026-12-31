/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'e148b4d7e3', ASSETS = 'amg-assets-0d5ed01360';
var FILES = ["./", "index.html", "styles.css?v=e148b4d7e3", "web.css?v=e148b4d7e3", "theme.css?v=e148b4d7e3", "academy.css?v=e148b4d7e3", "people.css?v=e148b4d7e3", "play3d.css?v=e148b4d7e3", "voice.css?v=e148b4d7e3", "controls.css?v=e148b4d7e3", "icons.js?v=e148b4d7e3", "web-shim.js?v=e148b4d7e3", "cloud.js?v=e148b4d7e3", "engine.js?v=e148b4d7e3", "reader.js?v=e148b4d7e3", "officer.js?v=e148b4d7e3", "lights.js?v=e148b4d7e3", "diagrams.js?v=e148b4d7e3", "drive.js?v=e148b4d7e3", "sim.js?v=e148b4d7e3", "simview.js?v=e148b4d7e3", "play.js?v=e148b4d7e3", "plays.js?v=e148b4d7e3", "plays2.js?v=e148b4d7e3", "plays3d.js?v=e148b4d7e3", "vehicle.js?v=e148b4d7e3", "yard.js?v=e148b4d7e3", "road.js?v=e148b4d7e3", "ground3d.js?v=e148b4d7e3", "hands3d.js?v=e148b4d7e3", "cockpit.js?v=e148b4d7e3", "scene3d.js?v=e148b4d7e3", "scene3d-views.js?v=e148b4d7e3", "scene3d-show.js?v=e148b4d7e3", "voice.js?v=e148b4d7e3", "voice-view.js?v=e148b4d7e3", "examiner.js?v=e148b4d7e3", "controls.js?v=e148b4d7e3", "controls-view.js?v=e148b4d7e3", "academy.js?v=e148b4d7e3", "guide.js?v=e148b4d7e3", "qrcode.js?v=e148b4d7e3", "people.js?v=e148b4d7e3", "boot.js?v=e148b4d7e3", "app.js?v=e148b4d7e3", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/voice-words.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
