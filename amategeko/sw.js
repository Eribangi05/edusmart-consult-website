/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '20bcaa5dad', ASSETS = 'amg-assets-923f2e0df2';
var FILES = ["./", "index.html", "styles.css?v=20bcaa5dad", "web.css?v=20bcaa5dad", "theme.css?v=20bcaa5dad", "academy.css?v=20bcaa5dad", "icons.js?v=20bcaa5dad", "web-shim.js?v=20bcaa5dad", "cloud.js?v=20bcaa5dad", "engine.js?v=20bcaa5dad", "reader.js?v=20bcaa5dad", "officer.js?v=20bcaa5dad", "lights.js?v=20bcaa5dad", "diagrams.js?v=20bcaa5dad", "drive.js?v=20bcaa5dad", "sim.js?v=20bcaa5dad", "simview.js?v=20bcaa5dad", "play.js?v=20bcaa5dad", "plays.js?v=20bcaa5dad", "plays2.js?v=20bcaa5dad", "vehicle.js?v=20bcaa5dad", "ground3d.js?v=20bcaa5dad", "examiner.js?v=20bcaa5dad", "academy.js?v=20bcaa5dad", "guide.js?v=20bcaa5dad", "boot.js?v=20bcaa5dad", "app.js?v=20bcaa5dad", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
