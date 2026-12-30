/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b05744fe51', ASSETS = 'amg-assets-db9f7465fc';
var FILES = ["./", "index.html", "styles.css?v=b05744fe51", "web.css?v=b05744fe51", "theme.css?v=b05744fe51", "academy.css?v=b05744fe51", "icons.js?v=b05744fe51", "web-shim.js?v=b05744fe51", "cloud.js?v=b05744fe51", "engine.js?v=b05744fe51", "reader.js?v=b05744fe51", "officer.js?v=b05744fe51", "lights.js?v=b05744fe51", "diagrams.js?v=b05744fe51", "drive.js?v=b05744fe51", "sim.js?v=b05744fe51", "simview.js?v=b05744fe51", "play.js?v=b05744fe51", "plays.js?v=b05744fe51", "plays2.js?v=b05744fe51", "vehicle.js?v=b05744fe51", "ground3d.js?v=b05744fe51", "cockpit.js?v=b05744fe51", "examiner.js?v=b05744fe51", "academy.js?v=b05744fe51", "guide.js?v=b05744fe51", "boot.js?v=b05744fe51", "app.js?v=b05744fe51", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
