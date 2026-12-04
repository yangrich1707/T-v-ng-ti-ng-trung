// Video/âm thanh trên máy + tạo phụ đề tự động — cần máy chủ cục bộ (START-WINDOWS.bat / START-MAC.command).
const API = new URL("../../../api/", import.meta.url).href;
export const mediaUrl = (id) => new URL("../../../media/" + encodeURIComponent(id), import.meta.url).href;

async function req(path, opts) {
  const r = await fetch(API + path, { cache: "no-store", ...opts });
  let j = null;
  try { j = await r.json(); } catch { /* không phải JSON */ }
  if (!r.ok) throw new Error(j?.error || `Máy chủ trả lỗi ${r.status}`);
  return j;
}
export const asrStatus = () => req("asr");
export const installAsr = () => req("asr/install", { method: "POST" });
export const jobStatus = (id, lang) => req(`transcribe/${encodeURIComponent(id)}/${lang}`);
export const startJob = (id, lang, model) => req("transcribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, lang, model }) });

// Tải file lên máy chủ (chép vào thư mục dữ liệu) — có tiến độ
export function upload(file, onProgress) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open("POST", API + "media");
    x.setRequestHeader("X-Filename", encodeURIComponent(file.name));
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => { let j = null; try { j = JSON.parse(x.responseText); } catch { /* */ } x.status === 200 && j ? res(j) : rej(new Error(j?.error || `Tải lên thất bại (${x.status})`)); };
    x.onerror = () => rej(new Error("Mất kết nối với máy chủ cục bộ — cửa sổ máy chủ còn mở không?"));
    x.send(file);
  });
}
export const MODELS = [["small", "Nhanh (≈0,5 GB)"], ["medium", "Chính xác hơn (≈1,5 GB, chậm hơn 2–3 lần)"]];
