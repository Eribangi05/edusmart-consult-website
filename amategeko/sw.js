/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '49ed8c79b7', ASSETS = 'amg-assets-5379140978';
var FILES = ["./", "index.html", "all.css?v=49ed8c79b7", "all.js?v=49ed8c79b7", "app.js?v=49ed8c79b7", "manifest.webmanifest", "data/questions.json?v=49ed8c79b7", "data/signs.json?v=49ed8c79b7", "data/glossary.json?v=49ed8c79b7", "data/lessons.json?v=49ed8c79b7", "data/gazette.json?v=49ed8c79b7", "data/meta.json?v=49ed8c79b7", "data/register.json?v=49ed8c79b7", "data/sims.json?v=49ed8c79b7", "data/practical-exam.json?v=49ed8c79b7", "data/academy.json?v=49ed8c79b7", "data/voice.json?v=49ed8c79b7", "data/voice-words.json?v=49ed8c79b7", "data/countries.json?v=49ed8c79b7", "data/places.json?v=49ed8c79b7", "data/terms.json?v=49ed8c79b7", "data/radio.json?v=49ed8c79b7", "data/missions.json?v=49ed8c79b7", "data/enforce.json?v=49ed8c79b7", "data/curriculum.json?v=49ed8c79b7", "data/career.json?v=49ed8c79b7", "data/vehicles.json?v=49ed8c79b7", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
var CORE = 'amg-core-' + VERSION;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CORE).then(function (c) { return c.addAll(FILES.map(function (u) { return new Request(u, { cache: 'no-cache' }); })); }).then(function () { return self.skipWaiting(); }));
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
  if (/\/(assets|vendor)\//.test(u.pathname)) {       // pictures, documents and the document reader: kept once opened. 'no-cache': the browser asks whether its own older copy is still right, or an update could mix old pictures with a new program
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) {
      return m || fetch(r.mode === 'same-origin' || r.mode === 'cors' || r.mode === 'no-cors' ? new Request(r.url, { cache: 'no-cache', headers: r.headers, credentials: 'same-origin' }) : r).then(function (res) { if (res.status === 200) { var cp = res.clone(); caches.open(ASSETS).then(function (c) { c.put(r, cp); }).catch(function () {}); } return res; });
    }));
    return;
  }
  e.respondWith(core(r).then(function (m) { return m || fetch(r).catch(function () { return core(r, true).then(function (x) { return x || Response.error(); }); }); }));
});
