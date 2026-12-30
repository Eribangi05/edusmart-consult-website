/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'b02f4e200f', ASSETS = 'amg-assets-547925eb9c';
var FILES = ["./", "index.html", "styles.css?v=b02f4e200f", "web.css?v=b02f4e200f", "theme.css?v=b02f4e200f", "academy.css?v=b02f4e200f", "people.css?v=b02f4e200f", "icons.js?v=b02f4e200f", "web-shim.js?v=b02f4e200f", "cloud.js?v=b02f4e200f", "engine.js?v=b02f4e200f", "reader.js?v=b02f4e200f", "officer.js?v=b02f4e200f", "lights.js?v=b02f4e200f", "diagrams.js?v=b02f4e200f", "drive.js?v=b02f4e200f", "sim.js?v=b02f4e200f", "simview.js?v=b02f4e200f", "play.js?v=b02f4e200f", "plays.js?v=b02f4e200f", "plays2.js?v=b02f4e200f", "vehicle.js?v=b02f4e200f", "yard.js?v=b02f4e200f", "road.js?v=b02f4e200f", "ground3d.js?v=b02f4e200f", "cockpit.js?v=b02f4e200f", "examiner.js?v=b02f4e200f", "academy.js?v=b02f4e200f", "guide.js?v=b02f4e200f", "qrcode.js?v=b02f4e200f", "people.js?v=b02f4e200f", "boot.js?v=b02f4e200f", "app.js?v=b02f4e200f", "manifest.webmanifest", "data/questions.json", "data/signs.json", "data/glossary.json", "data/lessons.json", "data/gazette.json", "data/meta.json", "data/register.json", "data/sims.json", "data/practical-exam.json", "data/academy.json", "data/voice.json", "data/countries.json", "data/places.json", "data/terms.json", "assets/icons/appicon.png", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
