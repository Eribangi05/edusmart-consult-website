/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = 'a1cfde9cb3', ASSETS = 'amg-assets-9a749bb17a';
var FILES = ["./", "index.html", "all.css?v=a1cfde9cb3", "all.js?v=a1cfde9cb3", "app.js?v=a1cfde9cb3", "manifest.webmanifest", "data/questions.json?v=a1cfde9cb3", "data/signs.json?v=a1cfde9cb3", "data/glossary.json?v=a1cfde9cb3", "data/lessons.json?v=a1cfde9cb3", "data/gazette.json?v=a1cfde9cb3", "data/meta.json?v=a1cfde9cb3", "data/register.json?v=a1cfde9cb3", "data/sims.json?v=a1cfde9cb3", "data/practical-exam.json?v=a1cfde9cb3", "data/academy.json?v=a1cfde9cb3", "data/voice.json?v=a1cfde9cb3", "data/voice-words.json?v=a1cfde9cb3", "data/countries.json?v=a1cfde9cb3", "data/places.json?v=a1cfde9cb3", "data/terms.json?v=a1cfde9cb3", "data/radio.json?v=a1cfde9cb3", "data/missions.json?v=a1cfde9cb3", "data/enforce.json?v=a1cfde9cb3", "data/curriculum.json?v=a1cfde9cb3", "data/career.json?v=a1cfde9cb3", "data/vehicles.json?v=a1cfde9cb3", "data/transit.json?v=a1cfde9cb3", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
