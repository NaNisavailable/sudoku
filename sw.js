// 数独 service worker — 预缓存，cache-first，离线可玩。
const CACHE = "game-hall-v7";
const LOCAL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./sudoku/",
  "./sudoku/index.html",
  "./sudoku/assets/index.js",
  "./sudoku/assets/index.css",
];
const CROSS = [
];

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  clients.forEach((c) => c.postMessage(msg));
}

async function precache() {
  const cache = await caches.open(CACHE);
  const all = LOCAL.concat(CROSS);
  let done = 0;
  await broadcast({ type: "precache-progress", done: 0, total: all.length });
  await Promise.allSettled(all.map(async (url) => {
    try {
      const hit = await cache.match(url, { ignoreSearch: true });
      if (!hit) {
        const res = await fetch(url, { mode: "cors", credentials: "omit" });
        if (res.ok) await cache.put(url, res.clone());
      }
    } catch (e) { /* 单个失败不阻塞，运行时再补缓存 */ }
    done++;
    if (done % 4 === 0 || done === all.length)
      await broadcast({ type: "precache-progress", done: done, total: all.length });
  }));
  await broadcast({ type: "precache-done", total: all.length });
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "precache-status") {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const keys = await cache.keys();
      if (keys.length >= LOCAL.length + CROSS.length - 2) {
        await broadcast({ type: "precache-done", total: LOCAL.length + CROSS.length });
      } else {
        await precache();
      }
    })());
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response.ok || response.type === "opaque") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === "navigate") return caches.match("./index.html");
          throw new Error("offline");
        });
    })
  );
});
