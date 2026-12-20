/* HYROX Sim service worker: caches the app so it opens with no connection.
   Bump CACHE whenever you upload changed files, so phones pick up the new version. */
const CACHE = "hyrox-sim-v3";
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-sled-180.png",
  "./icon-sled-192.png",
  "./icon-sled-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache first, so the app always opens offline; refresh the cached copy in the
   background when there is a connection, so updates arrive on the next launch. */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const fresh = fetch(req)
          .then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; })
          .catch(() => cached);
        return cached || fresh;
      })
    )
  );
});
