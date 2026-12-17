// Tandem service worker. It only ever touches GET requests under /app/: the API is never cached.
const CACHE = "tandem-shell-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith("/app/")) return;
  if (url.pathname.endsWith("/sw.js")) return;

  // The page itself: network first, so a new version shows up straight away; the cached copy is the offline fallback.
  if (req.mode === "navigate" || url.pathname === "/app/" || url.pathname.endsWith("/index.html")) {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put("/app/", c)); return r; })
      .catch(() => caches.match("/app/").then((r) => r ?? Response.error())));
    return;
  }
  // Hashed bundles, art and icons never change under the same name: cache first.
  e.respondWith(caches.match(req).then((hit) => hit ?? fetch(req).then((r) => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); }
    return r;
  })));
});
