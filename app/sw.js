// Service worker — phạm vi CHỈ thư mục /app/ (không ảnh hưởng trang cũ ở thư mục gốc).
// Chiến lược: dùng bản đã lưu để mở nhanh/offline, đồng thời tải bản mới ở nền (stale-while-revalidate).
const VERSION = "v1-2026-12-04";
const CACHE = "hocngoaingu-" + VERSION;
const CORE = ["./", "./index.html", "./css/app.css", "./js/main.js", "./manifest.webmanifest", "./icons/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("hocngoaingu-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // YouTube, API ngoài: không can thiệp
  const base = new URL("../", self.registration.scope).pathname; // thư mục gốc repo
  const ok = url.pathname.startsWith(new URL(self.registration.scope).pathname) || url.pathname.startsWith(base + "data/") || url.pathname.startsWith(base + "vendor/");
  if (!ok) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return res || new Response("Không có mạng và chưa có bản lưu offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  })());
});
