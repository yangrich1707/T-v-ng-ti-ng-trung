// Kết nối với máy chủ cục bộ (tools/server/server.py) — chỉ có khi mở bằng START-WINDOWS.bat / START-MAC.command.
// Máy chủ ghi file sao lưu ra ổ đĩa (ngoài trình duyệt), để dữ liệu còn nguyên dù trình duyệt bị xóa dữ liệu
// và để chép sang máy khác. Không có máy chủ → ứng dụng vẫn chạy, dùng "Xuất file" tải về như cũ.
import * as db from "./db.js";
import * as backup from "./backup.js";

const API = new URL("../../../api/", import.meta.url).href; // /app/js/core/ → /api/
const AUTO_EVERY = 10 * 60 * 1000;   // tự sao lưu tối đa 10 phút/lần, chỉ khi có thay đổi
const FIRST_DELAY = 8000;

let statusP = null;
export function status() {
  // chỉ hỏi khi đúng địa chỉ của máy chủ cục bộ (tránh lỗi 404 vô ích khi mở ở nơi khác)
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && location.port === "8790";
  if (!local) return Promise.resolve(null);
  if (!statusP) statusP = fetch(API + "status", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.app === "hocngoaingu-local" ? j : null)).catch(() => null);
  return statusP;
}

async function req(path, opts) {
  const r = await fetch(API + path, { cache: "no-store", ...opts });
  let j = null;
  try { j = await r.json(); } catch { /* không phải JSON */ }
  if (!r.ok) throw new Error(j?.error || `Máy chủ trả lỗi ${r.status}`);
  return j;
}
export const listFiles = () => req("backups");
export const loadFile = (kind, name) => req(`backups/${encodeURIComponent(kind)}/${encodeURIComponent(name)}`);
export const openFolder = () => req("open-folder", { method: "POST" });

// Ghi một bản sao lưu ra ổ đĩa. kind: "tu-dong" (mỗi ngày 1 file) | "day-du" (không bao giờ ghi đè)
export async function saveToDisk(kind, { withRecordings = false } = {}) {
  const data = await backup.collect({ withRecordings });
  data.counts = Object.fromEntries(Object.entries(data.stores).map(([k, v]) => [k, v.length]));
  const res = await req(`backups/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  await db.kvSet(kind === "tu-dong" ? "meta:diskAuto" : "meta:diskFull", { at: Date.now(), name: res.name, withRecordings });
  return res;
}

// Dữ liệu học có gì chưa? (tránh tự sao lưu một kho trống đè lên bản tốt)
export async function hasLearningData() {
  const [p, l, u] = await Promise.all([db.count("progress"), db.count("reviewLog"), db.count("userItems")]);
  return p + l + u > 0;
}

// ---- Tự động sao lưu ----
let dirty = false, timer = null, warned = false;
const listeners = new Set();
export const onAuto = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export async function autoBackupNow(reason = "") {
  if (!(await status())) return null;
  if (!(await hasLearningData())) return null;
  try {
    const r = await saveToDisk("tu-dong");
    dirty = false;
    if (r.note && !warned) { warned = true; listeners.forEach((fn) => fn({ warn: r.note })); }
    listeners.forEach((fn) => fn({ ok: r, reason }));
    return r;
  } catch (e) {
    listeners.forEach((fn) => fn({ error: e.message }));
    return null;
  }
}

export async function startAuto() {
  const st = await status();
  if (!st || timer) return st;
  db.onWrite((store, key) => {
    if (store === "backups") return;
    if (store === "kv" && typeof key === "string" && key.startsWith("meta:")) return;
    dirty = true;
  });
  const last = await db.kvGet("meta:diskAuto", null);
  const today = new Date().toDateString();
  // bản tự động đầu tiên trong ngày → ghi ngay (sau khi ứng dụng mở xong)
  setTimeout(() => { if (!last || new Date(last.at).toDateString() !== today) autoBackupNow("mở ứng dụng"); }, FIRST_DELAY);
  timer = setInterval(() => { if (dirty) autoBackupNow("định kỳ"); }, AUTO_EVERY);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && dirty) autoBackupNow("rời trang"); });
  return st;
}

// Trình duyệt trống nhưng ổ đĩa có bản sao lưu → gợi ý khôi phục (vd. sau khi xóa dữ liệu duyệt web)
export async function restoreHint() {
  if (!(await status()) || (await hasLearningData())) return null;
  try {
    const { files } = await listFiles();
    return files.length ? files[0] : null;
  } catch { return null; }
}
