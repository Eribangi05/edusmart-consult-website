/* Keeps Amategeko y'Umuhanda on the device so it opens without internet. VERSION, ASSETS and FILES are written by tools/amategeko/stamp.py.
   Only this app's own caches are touched. Calls to the cloud server are never stored. */
var VERSION = '149221570e', ASSETS = 'amg-assets-1ea6040e2c';
var FILES = ["./", "index.html", "all.css?v=149221570e", "all.js?v=149221570e", "app.js?v=149221570e", "manifest.webmanifest", "data/questions.json?v=149221570e", "data/signs.json?v=149221570e", "data/glossary.json?v=149221570e", "data/lessons.json?v=149221570e", "data/gazette.json?v=149221570e", "data/meta.json?v=149221570e", "data/register.json?v=149221570e", "data/sims.json?v=149221570e", "data/practical-exam.json?v=149221570e", "data/academy.json?v=149221570e", "data/voice.json?v=149221570e", "data/voice-words.json?v=149221570e", "data/countries.json?v=149221570e", "data/places.json?v=149221570e", "data/terms.json?v=149221570e", "data/radio.json?v=149221570e", "data/missions.json?v=149221570e", "data/enforce.json?v=149221570e", "data/curriculum.json?v=149221570e", "data/career.json?v=149221570e", "data/vehicles.json?v=149221570e", "assets/icons/app-192.png", "assets/photos/road.svg", "assets/fonts/inter.woff2"];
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
