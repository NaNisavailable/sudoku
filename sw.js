// 街机大厅 service worker — 大厅/数独/FC 统一预缓存，cache-first，离线可玩。
// FC 的 jsnes 与 ROM 在首次联网时跨域预缓存进 Cache Storage，
// 之后由本 SW 对同源页面发出的请求 cache-first 响应，断网也能玩。
const CACHE = "game-hall-v4";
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
  "./fc/",
  "./fc/index.html",
];
const CROSS = [
  "https://cdn.jsdelivr.net/npm/jsnes@1.2.1/dist/jsnes.min.js",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Contra1%28U%2930S.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28W%29%20Super%20Mario%20Bros.%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20Battle%20City.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Double%20Dragon2.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20Takahashi%20Meijin%20no%20Bouken%20Shima%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20Bomberman%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Kage.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Life%20Force%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20%28V1.2%29%20Yie%20Ar%20Kung-Fu%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20Circus%20Charlie%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/%28J%29%20Ice%20Climber.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/TaoJinZhe.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/1943.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Tetris%20%28U%29%20%5B%21%5D.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Bubble%20Bobble%20%28U%29.nes",
  "https://raw.githubusercontent.com/BartLambert15/fcgame/master/roms/Zhong%20Guo%20Xiang%20Qi.nes",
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
