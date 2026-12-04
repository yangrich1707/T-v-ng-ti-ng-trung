// Ghi âm giọng người học (MediaRecorder) + lưu bản ghi vào IndexedDB (kho "recordings").
// Không chấm điểm phát âm: ứng dụng chỉ ghi lại để bạn tự nghe và so sánh với câu mẫu.
import * as db from "./db.js";
import { uid } from "./util.js";

const TYPES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
export const recSupported = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

export function micProblem() {
  if (!window.isSecureContext) return "Micro chỉ dùng được trên trang https:// (hoặc localhost). Hãy mở ứng dụng qua địa chỉ GitHub Pages.";
  if (!recSupported()) return "Trình duyệt này không hỗ trợ ghi âm (MediaRecorder). Trên iPhone cần iOS 14.5 trở lên; hãy cập nhật iOS hoặc dùng Safari/Chrome mới.";
  return null;
}
export function micErrorText(e) {
  const n = e?.name || "";
  if (n === "NotAllowedError" || n === "SecurityError") return "Bạn chưa cho phép dùng micro. iPhone: Cài đặt → Safari → Micro → Cho phép (hoặc chạm “aA” trên thanh địa chỉ → Cài đặt trang web). Máy tính: bấm biểu tượng ổ khóa cạnh địa chỉ trang → cho phép Micro.";
  if (n === "NotFoundError" || n === "OverconstrainedError") return "Không tìm thấy micro trên thiết bị.";
  if (n === "NotReadableError" || n === "AbortError") return "Micro đang bị ứng dụng khác sử dụng (cuộc gọi, ghi âm…). Hãy đóng ứng dụng đó rồi thử lại.";
  return "Không bật được micro: " + (e?.message || n || "lỗi không rõ");
}

// Giữ một luồng micro trong lúc ở màn hình luyện (tránh hỏi quyền nhiều lần); trả lại khi rời màn hình.
let stream = null;
async function getStream() {
  if (stream && stream.getAudioTracks().some((t) => t.readyState === "live")) return stream;
  const p = micProblem();
  if (p) throw Object.assign(new Error(p), { name: "Unsupported" });
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  return stream;
}
export function releaseMic() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}

// Tạo một phiên ghi: start() → (pause/resume) → stop() trả về { blob, mime, dur }
export async function createRecorder() {
  const s = await getStream();
  const mime = TYPES.find((t) => MediaRecorder.isTypeSupported?.(t)) || "";
  const mr = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  let startedAt = 0, acc = 0;
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const api = {
    get state() { return mr.state; },
    start() { chunks.length = 0; acc = 0; startedAt = performance.now(); mr.start(250); },
    pause() { if (mr.state === "recording") { mr.pause(); acc += performance.now() - startedAt; } },
    resume() { if (mr.state === "paused") { mr.resume(); startedAt = performance.now(); } },
    elapsed() { return acc + (mr.state === "recording" ? performance.now() - startedAt : 0); },
    stop() {
      return new Promise((res) => {
        if (mr.state === "inactive") return res(null);
        const dur = api.elapsed();
        mr.onstop = () => {
          const type = mr.mimeType || mime || chunks[0]?.type || "audio/webm";
          const blob = new Blob(chunks, { type });
          res(blob.size ? { blob, mime: type, dur: Math.round(dur) } : null);
        };
        mr.stop();
      });
    },
    cancel() { if (mr.state !== "inactive") { mr.onstop = null; mr.stop(); } chunks.length = 0; },
  };
  return api;
}

// ---------- Lưu trữ ----------
// recordings: { id, refId, lang, mode, blob, mime, dur, size, at }
export async function saveRecording(refId, lang, rec, mode = "") {
  const row = { id: "rec-" + uid(), refId, lang, mode, blob: rec.blob, mime: rec.mime, dur: rec.dur, size: rec.blob.size, at: Date.now() };
  await db.put("recordings", row);
  return row;
}
export async function listRecordings(refId) {
  return (await db.getAll("recordings", "refId", refId)).sort((a, b) => b.at - a.at);
}
export const deleteRecording = (id) => db.del("recordings", id);

// Phát một bản ghi → Promise kết thúc khi phát xong (hoặc bị dừng)
let current = null;
export function playBlob(blob) {
  stopPlayback();
  return new Promise((res) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.setAttribute("playsinline", "");
    const end = (ok) => { URL.revokeObjectURL(url); if (current?.a === a) current = null; res(ok); };
    a.onended = () => end(true);
    a.onerror = () => end(false);
    current = { a, end };
    a.play().catch(() => end(false));
  });
}
export function stopPlayback() {
  if (!current) return;
  const c = current; current = null;
  c.a.pause(); c.end(false);
}
