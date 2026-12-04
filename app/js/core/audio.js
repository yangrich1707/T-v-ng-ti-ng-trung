// Đọc thành tiếng bằng giọng có sẵn trên máy (Web Speech API) + âm báo đúng/sai (Web Audio).
// Đây là GIỌNG MÁY, không phải audio người bản ngữ. Chất lượng phụ thuộc giọng đã cài trên thiết bị.
import { getSettings } from "./settings.js";

const synth = window.speechSynthesis || null;
let voices = [];
const listeners = new Set();
const loadVoices = () => { voices = synth ? synth.getVoices() : []; listeners.forEach((f) => f(voices)); };
if (synth) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); setTimeout(loadVoices, 700); }
export const onVoices = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const ttsSupported = () => !!synth;

const isLang = (v, lang) => lang === "zh"
  ? /^(zh|cmn)/i.test(v.lang) && !/(HK|MO|yue)/i.test(v.lang) && !/cantonese|粤|粵|sin-ji|sinji/i.test(v.name)
  : /^en/i.test(v.lang);
function score(v, lang) {
  let s = 0;
  if (lang === "zh") {
    if (/zh[-_]CN|cmn|Hans/i.test(v.lang)) s += 200; else if (/TW/i.test(v.lang)) s += 40;
    if (/xiaoxiao|xiaoyi|yunxi|yunjian|yunyang|xiaochen|tingting|lili|yaoyao|huihui|普通话|普通話|mandarin/i.test(v.name)) s += 10;
  } else {
    if (/en[-_]US/i.test(v.lang)) s += 100; else if (/en[-_]GB/i.test(v.lang)) s += 95; else s += 50;
  }
  if (/natural|neural/i.test(v.name)) s += 60;
  if (/premium/i.test(v.name)) s += 55;
  if (/enhanced/i.test(v.name)) s += 45;
  if (/google/i.test(v.name)) s += 40;
  if (/online/i.test(v.name)) s += 20;
  if (/compact|espeak/i.test(v.name)) s -= 50;
  return s;
}
export const voiceList = (lang) => voices.filter((v) => isLang(v, lang)).sort((a, b) => score(b, lang) - score(a, lang));
export const accentOf = (v) => /GB/i.test(v.lang) ? "Anh (UK)" : /US/i.test(v.lang) ? "Mỹ (US)" : /AU/i.test(v.lang) ? "Úc" : /TW/i.test(v.lang) ? "Đài Loan" : /CN/i.test(v.lang) ? "Phổ thông (đại lục)" : v.lang;

async function voiceFor(lang) {
  const s = await getSettings();
  const list = voiceList(lang);
  return list.find((v) => v.voiceURI === s.voice[lang]) || list[0] || null;
}

// speak(text, lang, {rate}) → Promise kết thúc khi đọc xong (hoặc bị ngắt)
export async function speak(text, lang, opts = {}) {
  if (!synth) throw new Error("Trình duyệt không hỗ trợ đọc thành tiếng");
  if (!text) return;
  const s = await getSettings();
  const u = new SpeechSynthesisUtterance(text);
  const v = opts.voice || await voiceFor(lang);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang === "zh" ? "zh-CN" : "en-US";
  u.rate = opts.rate || s.rate[lang] || 1;
  synth.cancel();
  if (synth.paused) synth.resume();
  return new Promise((res) => {
    u.onend = () => res(true);
    u.onerror = () => res(false);
    synth.speak(u);
  });
}
export const stopSpeak = () => synth?.cancel();
export const hasVoice = (lang) => voiceList(lang).length > 0;

export function installTip() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPhone/iPad: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → chọn ngôn ngữ → tải giọng “Nâng cao” hoặc “Cao cấp”. Sau đó mở lại ứng dụng.";
  if (/Mac/.test(ua)) return "Mac: Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → Quản lý giọng nói → tải giọng “Nâng cao/Cao cấp”. Hoặc dùng Chrome để có giọng Google.";
  if (/Android/.test(ua)) return "Android: dùng Chrome. Cài đặt → Hệ thống → Ngôn ngữ → Chuyển văn bản thành giọng nói → Công cụ của Google → tải dữ liệu giọng cần dùng.";
  return "Windows: dùng Microsoft Edge để có giọng tự nhiên (“Online (Natural)”), hoặc Chrome có giọng Google. Thêm giọng: Settings → Time & language → Speech → Add voices.";
}

// ---------- Âm báo ----------
let actx = null;
function tone(freq, start, dur, type = "sine", vol = 0.1) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, actx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, actx.currentTime + start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + start + dur);
  o.connect(g).connect(actx.destination);
  o.start(actx.currentTime + start); o.stop(actx.currentTime + start + dur + 0.02);
}
export async function sfx(kind) {
  if (kind === "bad" && navigator.vibrate) { try { navigator.vibrate(50); } catch {} }
  if (!(await getSettings()).sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") await actx.resume();
    if (kind === "ok") { tone(660, 0, 0.12); tone(990, 0.09, 0.18); }
    else if (kind === "bad") tone(220, 0, 0.18, "triangle", 0.08);
    else if (kind === "goal") { tone(523, 0, 0.14); tone(659, 0.12, 0.14); tone(784, 0.24, 0.14); tone(1047, 0.36, 0.3); }
  } catch {}
}
