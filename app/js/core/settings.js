// Cài đặt người dùng (kho kv, khóa "settings").
import * as db from "./db.js";

export const DEFAULTS = {
  lang: "zh",                 // ngôn ngữ đang học hiển thị
  theme: "auto",              // auto | light | dark
  dailyGoal: 20,              // số lượt ôn/học mỗi ngày
  dailyMinutes: 15,           // mục tiêu phút học mỗi ngày
  rate: { zh: 0.85, en: 0.9 }, // tốc độ đọc mặc định
  voice: { zh: "", en: "" },  // tên giọng đọc (voiceURI) — rỗng = tự chọn
  showPinyin: true,
  showIPA: true,
  sound: true,                // âm báo đúng/sai
  backupReminderDays: 7,
  _touched: false,            // người dùng đã tự đổi cài đặt trong ứng dụng mới
};

let cached = null;
export async function getSettings() {
  if (!cached) {
    const s = await db.kvGet("settings", {});
    cached = deepMerge(structuredClone(DEFAULTS), s || {});
  }
  return cached;
}
export async function saveSettings(s, { touch = true } = {}) {
  if (touch) s._touched = true;
  cached = s;
  await db.kvSet("settings", s);
  document.dispatchEvent(new CustomEvent("settings", { detail: s }));
  return s;
}
export async function setSetting(path, value) {
  const s = await getSettings();
  const keys = path.split(".");
  let o = s;
  for (const k of keys.slice(0, -1)) o = o[k] = o[k] || {};
  o[keys.at(-1)] = value;
  return saveSettings(s);
}
export const resetCache = () => { cached = null; };

function deepMerge(a, b) {
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object") deepMerge(a[k], v);
    else a[k] = v;
  }
  return a;
}
