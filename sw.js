/*
 * App instalável e uso sem internet (mesma ideia do CMcomps).
 * - Código e dados: sempre pergunta ao servidor se há versão nova; a cópia
 *   guardada só entra sem internet.
 * - Imagens: mostra a cópia na hora e confere a nova em segundo plano. As folhas
 *   de ícones levam a versão no nome (mats-1a2b3c4d.webp) e nunca mudam: a
 *   guardada vale sempre, e a antiga sai quando chega outra.
 */
const CACHE = "genshin-farm";
const CORE = [
  "./",
  "index.html",
  "style.css",
  "data.js",
  "icons.js",
  "stats.js",
  "enka.js",
  "tips.js",
  "talents.js",
  "roles.js",
  "sim.js",
  "logic.js",
  "calc/calc.js",
  "calc/ready.js",
  "app.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  const sheet = url.pathname.match(/\/img\/([a-z]+)-[0-9a-f]{8}\.webp$/);
  if (sheet) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) {
          const copy = res.clone();
          const old = new RegExp(`/img/${sheet[1]}(-[0-9a-f]{8})?\\.webp$`);
          event.waitUntil(
            cache
              .keys()
              .then((keys) =>
                Promise.all(
                  keys
                    .filter((k) => old.test(new URL(k.url).pathname))
                    .map((k) => cache.delete(k)),
                ),
              )
              .then(() => cache.put(req, copy)),
          );
        }
        return res;
      }),
    );
    return;
  }
  if (/\/(img|icons)\//.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          const fresh = fetch(req)
            .then((res) => {
              if (res.ok) {
                const copy = res.clone();
                event.waitUntil(
                  cache
                    .delete(url.pathname, { ignoreSearch: true })
                    .then(() => cache.put(req, copy)),
                );
              }
              return res;
            })
            .catch(() => hit || Response.error());
          if (!hit) return fresh;
          event.waitUntil(fresh);
          return hit;
        }),
      ),
    );
    return;
  }

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match("index.html")),
      ),
  );
});
