// Service worker for the phone app.
// Network first: online you always get the newest version of the app.
// Offline, the last version that was opened is shown from the cache.
// (The financial data is NOT cached here — it lives in the phone's local storage and in Google Drive.)
const CACHE = "finance-mobile-shell-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const key = req.mode === "navigate" ? "./" : req;
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: "no-store" });
      if (fresh.ok) (await caches.open(CACHE)).put(key, fresh.clone());
      return fresh;
    } catch (e) {
      const cache = await caches.open(CACHE);
      return (await cache.match(key)) || (await cache.match("./index.html")) || Response.error();
    }
  })());
});
