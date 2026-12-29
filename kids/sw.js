/* Smart School Kids service worker: the whole game is saved on the device after the first visit, so it works with no internet. */
var V = 'kids-v4-2026-11-03';
var FILES = ['./', 'index.html', 'kids.css', 'lessons.css', 'manifest.webmanifest', 'fonts/manrope-latin.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo-256.webp', 'icons/logo-96.webp',
  'js/i18n.js', 'js/art.js', 'js/audio.js', 'js/core.js', 'js/games1.js', 'js/games2.js', 'js/games3.js', 'js/engines1.js', 'js/engines2.js', 'js/imgs.js', 'js/content.js', 'js/app.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(FILES.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('kids-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(r).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});
