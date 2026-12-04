// Tách câu của kho câu thành token (từ cách nhau bằng dấu cách, * = từ mới, [..] = pinyin ghi đè) + tính pinyin theo ngữ cảnh.
// Cùng quy tắc với trang Luyện câu cũ (app.js) để chế độ nghe chép hoạt động y như trước.
import { loadScript, normPy, normEn } from "./util.js";

const PUNCT = /^[^\p{L}\p{N}]+$/u;
const HAN = /\p{Script=Han}/u;

export function parseTokens(raw) {
  return raw.trim().split(/\s+/).map((t) => {
    const m = t.match(/^(\*?)(.+?)(?:\[(.+)\])?$/);
    const text = m[2];
    return { text, target: m[1] === "*", punct: PUNCT.test(text), fix: m[3] ? m[3].replace(/_/g, " ") : null };
  });
}

let pyReady = null;
export function ensurePinyin() {
  if (!pyReady) pyReady = loadScript("../vendor/pinyin-pro.js").then(() => !!window.pinyinPro).catch(() => { pyReady = null; return false; });
  return pyReady;
}

// Thêm py (có dấu) + key (không dấu) cho từng token tiếng Trung — tính trên cả câu để đúng chữ đa âm
export async function addPinyin(tokens) {
  const ok = await ensurePinyin();
  const words = tokens.filter((t) => !t.punct);
  if (!ok) { words.forEach((t) => { t.py = t.fix || ""; t.key = t.fix ? normPy(t.fix) : ""; }); return tokens; }
  const all = words.map((t) => t.text).join("");
  const marked = window.pinyinPro.pinyin(all, { type: "array" });
  const plain = window.pinyinPro.pinyin(all, { type: "array", toneType: "none", v: true });
  let i = 0;
  for (const t of words) {
    const n = [...t.text].length;
    t.py = t.fix || marked.slice(i, i + n).join(" ");
    if (!t.fix && n > 1 && t.text.endsWith("儿")) t.py = t.py.replace(/ (ér|er)$/, "r");
    t.key = t.fix ? normPy(t.fix) : plain.slice(i, i + n).join("").toLowerCase();
    i += n;
  }
  return tokens;
}

// Pinyin cho một đoạn chữ Hán bất kỳ (transcript video) — trả về mảng [{ch, py}] theo từng ký tự
export async function pinyinOf(text) {
  if (!(await ensurePinyin())) return null;
  return window.pinyinPro.pinyin(text, { type: "all" }).map((x) => ({ ch: x.origin, py: HAN.test(x.origin) ? x.pinyin : "" }));
}
export async function pinyinLine(text) {
  if (!(await ensurePinyin())) return "";
  return window.pinyinPro.pinyin(text.replace(/[，。？！、：；“”‘’（）《》…—\s]+/g, " ").trim());
}

// So khớp câu trả lời một token (nghe chép)
export function tokenCorrect(tok, lang, input) {
  const s = input.trim();
  if (!s) return false;
  if (lang === "en") return normEn(s) === normEn(tok.text);
  if (HAN.test(s)) return s.replace(/\s/g, "") === tok.text;
  if (!tok.key) return false;
  const p = normPy(s);
  const keys = [tok.key];
  if (tok.text.endsWith("儿")) keys.push(tok.key.replace(/r$/, "er"), tok.key.replace(/er$/, "r"));
  return keys.some((k) => p === k || p === k.replace(/v/g, "u"));
}
export { HAN, PUNCT };
