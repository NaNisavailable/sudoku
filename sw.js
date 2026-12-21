// 街机大厅 service worker — 大厅/数独/FC/魔塔统一预缓存，cache-first，离线可玩。
// FC 的 jsnes 与 ROM、魔塔的脚本与素材在首次联网时跨域预缓存进 Cache Storage，
// 之后由本 SW 对同源页面发出的请求 cache-first 响应，断网也能玩。
const CACHE = "game-hall-v3";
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
  "./mota/",
  "./mota/index.html"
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
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/styles.css",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/main.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/logo.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/thirdparty/lz-string.min.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/thirdparty/priority-queue.min.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/thirdparty/localforage.min.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/thirdparty/zip.min.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/loader.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/control.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/utils.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/items.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/icons.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/maps.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/enemys.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/events.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/actions.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/data.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/ui.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/extensions.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/libs/core.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/data.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/enemys.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/icons.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/maps.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/items.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/functions.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/events.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/plugins.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/floors/sample0.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/floors/sample1.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/floors/sample2.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/floors/MT0.js",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/animates.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/enemys.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/items.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/npcs.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/terrains.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/enemy48.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/npc48.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/icons.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/materials/ground.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/images/bear.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/images/bg.jpg",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/images/dragon.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/images/hero.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/images/winskin.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/tilesets/magictower.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/autotiles/autotile.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/autotiles/autotile1.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/autotiles/autotile2.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/autotiles/autotile3.png",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/animates/hand.animate",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/animates/sword.animate",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/animates/zone.animate",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/attack.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/bomb.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/cancel.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/centerFly.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/confirm.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/cursor.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/door.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/equip.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/error.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/floor.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/gem.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/icePickaxe.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/item.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/jump.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/load.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/open_ui.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/pickaxe.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/recovery.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/save.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/shop.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/sounds/zone.mp3",
  "https://cdn.jsdelivr.net/gh/ckcz123/mota-js@master/project/bgms/bgm.mp3"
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
