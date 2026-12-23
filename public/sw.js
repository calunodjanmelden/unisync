// Service worker: lets the app open without internet.
// 1) On install it saves the app files in the browser's cache.
// 2) After that, files are answered from the cache first (fast, works offline) and refreshed in the background.
// 3) Server data (/api/...) is never cached here; the app keeps its own copy in IndexedDB.
// When you change any app file, change the version number below so phones download the new files.
const C = "unisync-v14";
const FILES = ["./", "index.html", "css/style.css", "js/qrcode.js", "js/storage.js", "js/app.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/") || u.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request)
        .then(res => { if (res.ok) { const copy = res.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return res; })
        .catch(() => hit || caches.match("index.html"));
      return hit || net;
    })
  );
});
