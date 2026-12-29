/* EduSmart Consult service worker: keeps the main pages available offline. Version 2026-11-06. */
var V = "edusmart-2026-11-06-2310", CORE = ["index.html", "products.html", "smart-school-app.html", "smart-school-cloud.html", "tour.html", "downloads.html", "pricing.html", "request.html", "contact.html", "about.html", "news.html", "offline.html", "demos.html", "quote.html", "download-centre.html", "resources.html", "cases.html", "assets/features.css?v=59f03e22", "assets/features.js?v=77b3b65e", "assets/faq.json", "assets/fonts.css?v=415bda24", "assets/styles.css?v=31fd096a", "assets/extra.css?v=a90f4e5d", "assets/site.js?v=a7d5ba30", "assets/extra.js?v=042247f2", "assets/config.js?v=b142d840", "assets/logo-horizontal.webp", "assets/emblem-192.png", "content/announcements.json", "search-index.json"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf("edusmart-") === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  var pn = new URL(r.url).pathname; if (pn.indexOf("/amategeko/") === 0 || pn.indexOf("/kids/") === 0) return;   // these web apps manage their own files
  var isPage = r.mode === "navigate" || (r.headers.get("accept") || "").indexOf("text/html") > -1;
  var isCode = /\.(js|css)$/.test(new URL(r.url).pathname);
  var versioned = isCode && /(^|&)v=[0-9a-f]{8}/.test(new URL(r.url).search.slice(1));
  if (versioned) {   // fingerprinted files never change under the same address: serve from cache, fetch once
    e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }); }));
    return;
  }
  if (isPage || isCode) {
    // network-first: JS/CSS and pages must never go stale just because a visitor already has this service
    // worker installed - a version bump alone isn't enough, since cache-first would keep serving old code
    // (built for an older data shape) until the cache happened to expire. Offline (or a flaky network)
    // still falls back to whatever was last cached, so the site keeps working without internet.
    e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); return res; }).catch(function () { return caches.match(r).then(function (m) { return m || (isPage ? caches.match("offline.html") : undefined); }); }));
  } else {
    e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }); }));
  }
});
