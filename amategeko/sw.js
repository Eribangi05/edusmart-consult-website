/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '71ca4c33de', ASSETS = 'amg-assets-db9f7465fc';
var FILES = ["./", "index.html", "styles.css?v=71ca4c33de", "web.css?v=71ca4c33de", "theme.css?v=71ca4c33de", "academy.css?v=71ca4c33de", "people.css?v=71ca4c33de", "icons.js?v=71ca4c33de", "web-shim.js?v=71ca4c33de", "cloud.js?v=71ca4c33de", "engine.js?v=71ca4c33de", "reader.js?v=71ca4c33de", "officer.js?v=71ca4c33de", "lights.js?v=71ca4c33de", "diagrams.js?v=71ca4c33de", "drive.js?v=71ca4c33de", "sim.js?v=71ca4c33de", "simview.js?v=71ca4c33de", "play.js?v=71ca4c33de", "plays.js?v=71ca4c33de", "plays2.js?v=71ca4c33de", "vehicle.js?v=71ca4c33de", "ground3d.js?v=71ca4c33de", "cockpit.js?v=71ca4c33de", "examiner.js?v=71ca4c33de", "academy.js?v=71ca4c33de", "guide.js?v=71ca4c33de", "qrcode.js?v=71ca4c33de", "people.js?v=71ca4c33de", "boot.js?v=71ca4c33de", "app.js?v=71ca4c33de", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
