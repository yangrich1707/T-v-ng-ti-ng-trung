// Tiện ích chung: ngày giờ theo giờ địa phương, ID, chuẩn hóa chuỗi, escape HTML.

// Số ngày (theo giờ địa phương) kể từ 1970-01-01 — cùng cách tính với trang cũ (tu-vung.js: DAY()).
export const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
export const dayToDate = (n) => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export const pad = (n) => String(n).padStart(2, "0");
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isoFromDayNum = (n) => isoDate(dayToDate(n));
export const dayNumFromIso = (s) => { const [y, m, d] = s.split("-").map(Number); return dayNum(new Date(y, m - 1, d)); };
// Trang cũ lưu ngày dạng "2026-12-4" (không đệm số 0)
export const parseLooseDate = (s) => {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || "");
  return m ? isoDate(new Date(+m[1], +m[2] - 1, +m[3])) : null;
};

export const uid = (prefix = "") => prefix + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Bỏ dấu thanh (pinyin) / dấu tiếng Việt để tìm kiếm không dấu
export const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/ü/g, "v");
export const normPy = (s) => fold(s).replace(/[^a-z]/g, "");
export const normEn = (s) => String(s || "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]/g, "");

export const fmtDuration = (sec) => {
  sec = Math.round(sec || 0);
  if (sec < 60) return `${sec} giây`;
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} giờ ${r} phút` : `${h} giờ`;
};
export const fmtNum = (n) => (n || 0).toLocaleString("vi-VN");
export const fmtBytes = (b) => b == null ? "?" : b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`;

export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

export function download(filename, text, type = "application/json") {
  const blob = text instanceof Blob ? text : new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Tải script cổ điển (dữ liệu /data/*.js gán vào window.*) — dùng lại file của trang cũ, không nhân bản.
const loaded = new Map();
export function loadScript(src) {
  if (loaded.has(src)) return loaded.get(src);
  const p = new Promise((res, rej) => {
    const s = Object.assign(document.createElement("script"), { src, async: true });
    s.onload = res;
    s.onerror = () => { loaded.delete(src); rej(new Error("Không tải được " + src)); };
    document.head.append(s);
  });
  loaded.set(src, p);
  return p;
}
