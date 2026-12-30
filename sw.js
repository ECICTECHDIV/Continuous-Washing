// 連續水洗能耗計算工具 — Service Worker
// 策略：網路優先（online 時一定抓最新版本），只有離線時才退回使用快取。
const CACHE_NAME = "contwash-energy-tool-v14";
// 同一個網域（ecictechdiv.github.io）底下的工具共用同一個快取空間，
// 清舊快取時只能清「自己的」（名稱開頭相同的），不能動到工具箱存好的 PDF 或其他工具的離線檔。
const CACHE_PREFIX = "contwash-energy-tool-v";
const CORE_ASSETS = [
  "./index.html",
  "./data.js",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let sameOrigin = false;
  try { sameOrigin = new URL(req.url).origin === self.location.origin; } catch (e) {}
  if (!sameOrigin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
