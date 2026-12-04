// Đọc transcript do NGƯỜI DÙNG cung cấp: SRT, WebVTT, văn bản dán từ bảng “Hiện bản chép lời” của YouTube,
// hoặc văn bản thường (mỗi dòng một câu, chưa có thời gian). Ứng dụng KHÔNG tự lấy phụ đề từ máy chủ YouTube.
import { uid } from "./util.js";

const TS = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/;
export function parseTime(s) {
  const m = TS.exec(String(s).trim());
  if (!m) return null;
  return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (m[4] ? +("0." + m[4].padEnd(3, "0")) : 0);
}
export function fmtTime(t, ms = false) {
  if (t == null || isNaN(t)) return "--:--";
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60);
  const base = (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0");
  return ms ? base + "." + String(Math.round((t % 1) * 10) % 10) : base;
}
const srtTime = (t) => { const ms = Math.round(t * 1000); const p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };

const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\{\\[^}]*\}/g, "").replace(/\s+/g, " ").trim();
const line = (start, end, text) => ({ id: uid().slice(0, 8), start, end, text });

// SRT và VTT: khối “thời gian --> thời gian” + chữ
export function parseCues(text) {
  const out = [];
  const blocks = text.replace(/\r/g, "").replace(/^﻿/, "").split(/\n\s*\n/);
  for (const b of blocks) {
    const rows = b.split("\n");
    const i = rows.findIndex((r) => r.includes("-->"));
    if (i < 0) continue;
    const [a, z] = rows[i].split("-->");
    const start = parseTime(a), end = parseTime(z.trim().split(/\s+/)[0]);
    const t = clean(rows.slice(i + 1).join(" "));
    if (start == null || !t) continue;
    out.push(line(start, end ?? start + 3, t));
  }
  return mergeDupes(out);
}
// Phụ đề tự động của YouTube (VTT) lặp lại dòng trước → gộp các dòng trùng liên tiếp
function mergeDupes(lines) {
  const out = [];
  for (const l of lines) {
    const p = out[out.length - 1];
    if (p && (p.text === l.text)) { p.end = Math.max(p.end, l.end); continue; }
    if (p && l.text.startsWith(p.text) && l.start - p.start < 0.05) { p.text = l.text; p.end = l.end; continue; }
    out.push(l);
  }
  return out;
}

// Văn bản dán từ “Hiện bản chép lời” (mỗi mốc thời gian một dòng riêng hoặc đứng đầu dòng)
export function parsePasted(text) {
  const rows = text.replace(/\r/g, "").split("\n").map((r) => r.trim()).filter(Boolean);
  const out = [];
  let cur = null;
  for (const r of rows) {
    const m = /^((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s*(.*)$/.exec(r);
    if (m) {
      if (cur && cur.text) out.push(cur);
      cur = line(parseTime(m[1]), null, clean(m[2] || ""));
      continue;
    }
    // YouTube có thể chèn dòng “2 giây”, “1 phút, 5 giây” (đọc cho trình đọc màn hình) → bỏ
    if (/^\d+\s*(giây|phút|giờ|seconds?|minutes?|hours?|秒|分钟|分鐘|小时|小時)(,?\s*\d+\s*(giây|phút|seconds?|秒))?$/i.test(r)) continue;
    if (cur) cur.text = clean((cur.text ? cur.text + " " : "") + r);
  }
  if (cur && cur.text) out.push(cur);
  return fillEnds(out);
}
// Văn bản thường: mỗi dòng (hoặc mỗi câu) một mục, chưa có thời gian
export function parsePlain(text) {
  let rows = text.replace(/\r/g, "").split("\n").map(clean).filter(Boolean);
  if (rows.length === 1) rows = rows[0].split(/(?<=[。！？!?.])\s*/).map(clean).filter(Boolean);
  return rows.map((t) => line(null, null, t));
}
export function fillEnds(lines) {
  lines.sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9));
  lines.forEach((l, i) => {
    const n = lines[i + 1];
    if (l.start == null) return;
    if (l.end == null || l.end <= l.start || (n?.start != null && l.end > n.start + 0.05 && n.start > l.start)) {
      l.end = n?.start != null && n.start > l.start ? n.start : l.start + Math.max(2, Math.min(8, l.text.length * 0.25));
    }
  });
  return lines;
}

// Tự nhận dạng định dạng
export function parseAny(text, name = "") {
  if (/-->/.test(text)) return { lines: fillEnds(parseCues(text)), format: /\.vtt$/i.test(name) || /^WEBVTT/.test(text.trim()) ? "vtt" : "srt" };
  const p = parsePasted(text);
  if (p.length >= 2 || (p.length === 1 && /^\s*\d/.test(text))) return { lines: p, format: "paste" };
  return { lines: parsePlain(text), format: "plain" };
}

export function toSRT(lines, field = "text") {
  return lines.filter((l) => l.start != null && l[field]).map((l, i) => `${i + 1}\n${srtTime(l.start)} --> ${srtTime(l.end ?? l.start + 3)}\n${l[field]}\n`).join("\n");
}

// Gắn bản dịch (SRT/VTT thứ hai) vào các dòng theo thời gian chồng lấn nhiều nhất
export function attachTranslation(lines, trLines) {
  let n = 0;
  for (const l of lines) {
    if (l.start == null) continue;
    let best = null, bestOv = 0;
    for (const t of trLines) {
      const ov = Math.min(l.end, t.end) - Math.max(l.start, t.start);
      if (ov > bestOv) { bestOv = ov; best = t; }
    }
    if (best && bestOv > 0.2) { l.tr = best.text; n++; }
  }
  return n;
}

// Tìm dòng đang phát (tìm nhị phân theo start)
export function activeIndex(lines, t) {
  let lo = 0, hi = lines.length - 1, ans = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if ((lines[mid].start ?? 1e9) <= t + 0.05) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
  if (ans >= 0 && lines[ans].end != null && t > lines[ans].end + 1.5 && lines[ans + 1]?.start > t) return ans; // đang ở khoảng lặng giữa hai câu → vẫn giữ câu trước
  return ans;
}
