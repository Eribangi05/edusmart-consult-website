/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'fc9adb0580', ASSETS = 'amg-assets-07e3899885';
var FILES = ["./", "index.html", "styles.css?v=fc9adb0580", "web.css?v=fc9adb0580", "theme.css?v=fc9adb0580", "academy.css?v=fc9adb0580", "people.css?v=fc9adb0580", "icons.js?v=fc9adb0580", "web-shim.js?v=fc9adb0580", "cloud.js?v=fc9adb0580", "engine.js?v=fc9adb0580", "reader.js?v=fc9adb0580", "officer.js?v=fc9adb0580", "lights.js?v=fc9adb0580", "diagrams.js?v=fc9adb0580", "drive.js?v=fc9adb0580", "sim.js?v=fc9adb0580", "simview.js?v=fc9adb0580", "play.js?v=fc9adb0580", "plays.js?v=fc9adb0580", "plays2.js?v=fc9adb0580", "vehicle.js?v=fc9adb0580", "ground3d.js?v=fc9adb0580", "cockpit.js?v=fc9adb0580", "examiner.js?v=fc9adb0580", "academy.js?v=fc9adb0580", "guide.js?v=fc9adb0580", "qrcode.js?v=fc9adb0580", "people.js?v=fc9adb0580", "boot.js?v=fc9adb0580", "app.js?v=fc9adb0580", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
