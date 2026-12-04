// YouTube: chỉ dùng trình phát nhúng chính thức (IFrame Player API). Không tải video/âm thanh, không lấy phụ đề từ máy chủ YouTube.
import * as db from "./db.js";

export function parseVideoId(input) {
  const s = String(input || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1] || null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
export const startOf = (input) => { try { const t = new URL(input).searchParams.get("t"); return t ? parseInt(t, 10) || 0 : 0; } catch { return 0; } };
export const thumbUrl = (vid) => `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
export const isFileVid = (vid) => /^f-[a-z0-9]+\.[a-z0-9]+$/.test(vid || "");
export const watchUrl = (vid) => `https://www.youtube.com/watch?v=${vid}`;

let apiPromise = null;
export function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT); };
    const s = Object.assign(document.createElement("script"), { src: "https://www.youtube.com/iframe_api", async: true });
    s.onerror = () => { apiPromise = null; s.remove(); rej(new Error("Không tải được trình phát YouTube — cần kết nối mạng.")); };
    document.head.append(s);
    setTimeout(() => { if (!window.YT?.Player) { apiPromise = null; rej(new Error("Trình phát YouTube không phản hồi — kiểm tra kết nối mạng.")); } }, 20000);
  });
  return apiPromise;
}
export const PLAYER_ERR = {
  2: "Mã video không hợp lệ.",
  5: "Trình duyệt không phát được video này (lỗi HTML5).",
  100: "Video không tồn tại hoặc đã bị gỡ / để riêng tư.",
  101: "Chủ video không cho phép phát nhúng trong trang khác. Hãy mở trên YouTube.",
  150: "Chủ video không cho phép phát nhúng trong trang khác. Hãy mở trên YouTube.",
};

// ---------- Lưu trữ ----------
// videos: { id:"zh:VIDEOID", lang, vid, title, addedAt, updatedAt, lastPos, practiced:{lineId:n}, lineCount }
// transcripts: { id:"zh:VIDEOID", videoId, lines:[{id,start,end,text,tr}], format, updatedAt }
export const vkey = (lang, vid) => `${lang}:${vid}`;
export async function listVideos(lang) { return (await db.getAll("videos", "lang", lang)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)); }
export const getVideo = (lang, vid) => db.get("videos", vkey(lang, vid));
export async function saveVideo(v) { v.updatedAt = Date.now(); await db.put("videos", v); return v; }
// extra: { source: "file", file: "f-….mp4" } cho video/âm thanh trên máy
export async function addVideo(lang, vid, title = "", extra = {}) {
  const cur = await getVideo(lang, vid);
  if (cur) return { video: cur, existed: true };
  const v = { id: vkey(lang, vid), lang, vid, title, addedAt: Date.now(), lastPos: 0, practiced: {}, lineCount: 0, ...extra };
  await saveVideo(v);
  return { video: v, existed: false };
}
export const getTranscript = (lang, vid) => db.get("transcripts", vkey(lang, vid));
export async function saveTranscript(lang, vid, lines, format) {
  const clean = lines.map(({ _py, ...l }) => l);   // không lưu phần tính tạm (pinyin)
  const t = { id: vkey(lang, vid), videoId: vkey(lang, vid), lines: clean, format, updatedAt: Date.now() };
  await db.put("transcripts", t);
  const v = await getVideo(lang, vid);
  if (v) { v.lineCount = lines.length; await saveVideo(v); }
  return t;
}
export async function deleteVideo(lang, vid) {
  const k = vkey(lang, vid);
  await db.del("videos", k); await db.del("transcripts", k);
  const recs = (await db.getAll("recordings")).filter((r) => r.refId?.startsWith(`yt:${k}:`));
  for (const r of recs) await db.del("recordings", r.id);
  return recs.length;
}
