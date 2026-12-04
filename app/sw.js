// Service worker — phạm vi CHỈ thư mục /app/ (không ảnh hưởng trang cũ ở thư mục gốc).
// Chiến lược:
//  - Mã ứng dụng (/app/*): mạng trước, mất mạng thì dùng bản lưu → sau khi cập nhật không bị trộn mã cũ/mới.
//  - Dữ liệu học (/data, /vendor): dùng bản lưu ngay, tải bản mới ở nền.
const VERSION = "v7-2026-12-04";
const CACHE = "hocngoaingu-" + VERSION;
// Toàn bộ file của ứng dụng + dữ liệu học (để dùng offline). Thêm file mới → thêm vào đây và đổi VERSION.
const CORE = [
  "./",
  "./css/app.css",
  "./icons/icon-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./js/core/activity.js",
  "./js/core/audio.js",
  "./js/core/backup.js",
  "./js/core/localserver.js",
  "./js/core/localmedia.js",
  "./js/core/content.js",
  "./js/core/db.js",
  "./js/core/migrate.js",
  "./js/core/progress.js",
  "./js/core/settings.js",
  "./js/core/srs.js",
  "./js/core/stats.js",
  "./js/core/util.js",
  "./js/main.js",
  "./js/ui/icons.js",
  "./js/ui/ui.js",
  "./js/views/dashboard.js",
  "./js/views/more.js",
    "./js/views/review.js",
  "./js/views/settings.js",
  "./js/views/stats.js",
  "./js/views/vocab.js",
  "./js/core/recorder.js",
  "./js/core/sentence.js",
  "./js/ui/recbox.js",
  "./js/views/sentences.js",
  "./js/views/listening.js",
  "./js/views/sentkit.js",
  "./js/views/shadowing.js",
  "./js/views/youtube.js",
  "./js/core/youtube.js",
  "./js/core/transcript.js",
  "./manifest.webmanifest",
  "../data/zh-words.js",
  "../data/zh-words-79.js",
  "../data/en-words.js",
  "../data/ielts-core.js",
  "../data/ielts-core-2.js",
  "../data/hsk1.js",
  "../data/hsk2.js",
  "../data/hsk3.js",
  "../data/hsk4.js",
  "../data/hsk5.js",
  "../vendor/pinyin-pro.js",
];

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
  const isData = !url.pathname.startsWith(new URL(self.registration.scope).pathname);
  e.respondWith(isData ? staleWhileRevalidate(e, req) : networkFirst(req));
});

const offline = () => new Response("Không có mạng và chưa có bản lưu offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || offline();
  }
}
async function staleWhileRevalidate(e, req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || offline();
}
