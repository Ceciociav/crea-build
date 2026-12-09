const CACHE_NAME = "ciavia-shell-v4";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ia.html",
  "./eventi.html",
  "./ricambi.html",
  "./build.html",
  "./giochi.html",
  "./scrittura.html",
  "./viaggi.html",
  "./dieta.html",
  "./assistenza.html",
  "./login.html",
  "./quota.js",
  "./tutorial.js",
  "./catalogo.js",
  "./manifest.json"
];

// Pre-carica i file principali senza bloccare l'installazione se uno fallisce
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((url) => cache.add(url).catch(() => {}))
      )
    )
  );
  self.skipWaiting();
});

// Elimina eventuali cache di versioni precedenti
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Network-First solo per GET dello stesso dominio (mai API Render o link esterni)
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === "basic") {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        })
      )
  );
});