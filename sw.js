const CACHE_NAME = "ciavia-shell-v9";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./benvenuto.html",
  "./privacy.html",
  "./ia.html",
  "./eventi.html",
  "./ricambi.html",
  "./build.html",
  "./giochi.html",
  "./scrittura.html",
  "./viaggi.html",
  "./dieta.html",
  "./sport.html",
  "./concorsi.html",
  "./assistenza.html",
  "./impostazioni.html",
  "./login.html",
  "./quota.js",
  "./tutorial.js",
  "./catalogo.js",
  "./manifest.json"
];

// Pre-carica i file principali forzando il controllo dalla rete e attiva subito il nuovo SW
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((url) =>
            fetch(new Request(url, { cache: "reload" }))
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

// Elimina eventuali cache di versioni precedenti e prende controllo immediato delle schede
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Network-First con bypass della cache HTTP per HTML/JS/CSS (mai API Render o link esterni)
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isCodeOrPage =
    req.mode === "navigate" ||
    /\.(html|js|css|json)$/i.test(url.pathname) ||
    url.pathname.endsWith("/");

  const fetchReq = isCodeOrPage
    ? new Request(req, { cache: "no-cache" })
    : req;

  event.respondWith(
    fetch(fetchReq)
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