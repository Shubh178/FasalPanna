const CACHE_NAME = "fasal-panna-rj-v7";

const CORE_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

const PHOTO_BASES = [
  "gram-pod-borer",
  "gram-wilt",
  "wheat-yellow-rust",
  "mustard-aphid",
  "mustard-white-rust",
  "maize-faw",
  "maize-blight",
  "groundnut-tikka",
  "groundnut-white-grub",
  "soybean-pod-bug",
  "bajra-downy-mildew",
  "bajra-ergot",
  "guar-bacterial-blight",
  "guar-powdery-mildew"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(CORE_SHELL);
      const tryUrls = [];
      PHOTO_BASES.forEach(b => {
        tryUrls.push(`./assets/${b}.webp`);
        tryUrls.push(`./assets/${b}.webp.jpeg`);
        tryUrls.push(`./assets/${b}.webp.webp`);
      });
      await Promise.allSettled(
        tryUrls.map(u =>
          fetch(u, { cache: "no-cache" }).then(res => {
            if (res && res.ok) return cache.put(u, res);
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isImage = /\.(webp|jpe?g|png|svg)$/i.test(url.pathname);

  if (isImage) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        try {
          const net = await fetch(req);
          if (net && net.ok) cache.put(req, net.clone());
          return net;
        } catch (err) {
          return Response.error();
        }
      })
    );
  } else {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const cached = await cache.match(req, { ignoreSearch: true });
        const networkFetch = fetch(req).then(res => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached || cache.match("./index.html"));
        return cached || networkFetch;
      })
    );
  }
});
