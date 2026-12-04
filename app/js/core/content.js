// Nội dung học: đọc dữ liệu gốc ở /data (dùng chung với trang cũ, chỉ đọc) + gộp với dữ liệu người dùng tự thêm/sửa.
// Hai ngôn ngữ tách biệt hoàn toàn: mỗi mục có lang "zh" | "en", hệ cấp độ riêng.
import { loadScript, normPy, normEn } from "./util.js";
import * as db from "./db.js";

const DATA = "../data/";

// ---------- Hệ cấp độ ----------
// HSK 3.0 (GF0025-2021): cấp 1–6 có danh sách riêng; cấp 7–9 là MỘT bậc chung trong chuẩn chính thức.
export const LEVELS = {
  zh: [
    { id: "HSK1", label: "HSK 1" }, { id: "HSK2", label: "HSK 2" }, { id: "HSK3", label: "HSK 3" },
    { id: "HSK4", label: "HSK 4" }, { id: "HSK5", label: "HSK 5" }, { id: "HSK6", label: "HSK 6" },
    { id: "HSK7-9", label: "HSK 7–9", note: "Chuẩn HSK 3.0 gộp cấp 7, 8, 9 thành một bậc từ vựng chung" },
  ],
  // CEFR. Dữ liệu hiện có: CEFR-J A1–B2 (bản điều chỉnh CEFR của ĐH Ngoại ngữ Tokyo). C1/C2 chưa có nguồn.
  en: [
    { id: "A1", label: "A1" }, { id: "A2", label: "A2" }, { id: "B1", label: "B1" },
    { id: "B2", label: "B2" }, { id: "C1", label: "C1" }, { id: "C2", label: "C2" },
  ],
};
export const UNVERIFIED = "?";
export const levelLabel = (lang, id) => LEVELS[lang].find((l) => l.id === id)?.label || (id === UNVERIFIED || !id ? "Chưa xác định" : id);

export const LANG = {
  zh: { name: "Tiếng Trung", short: "中文", tts: "zh-CN", levelSystem: "HSK 3.0" },
  en: { name: "Tiếng Anh", short: "EN", tts: "en-US", levelSystem: "CEFR" },
};

export const SOURCES = {
  hsk: "Danh sách HSK 3.0 (2021) qua complete-hsk-vocabulary; nghĩa Việt CVDICT, soát tay",
  hsk79: "Danh sách HSK 3.0 bậc 7–9 qua complete-hsk-vocabulary; nghĩa Việt lấy TỰ ĐỘNG từ CVDICT, chưa soát tay",
  cefrj: "Cấp CEFR-J Wordlist 1.5; nghĩa Anh–Việt hiệu đính tay",
  ielts: "Bộ IELTS cốt lõi soạn tay — mức B1/B2/6.5+ là ước lượng, không phải CEFR chính thức",
  sent: "Câu soạn tay; cấp câu là ước lượng theo từ vựng",
  user: "Bạn tự thêm",
};

// ---------- Thanh điệu pinyin ----------
const TONE_MARKS = { 1: "āēīōūǖĀĒĪŌŪǕ", 2: "áéíóúǘÁÉÍÓÚǗ", 3: "ǎěǐǒǔǚǍĚǏǑǓǙ", 4: "àèìòùǜÀÈÌÒÙǛ" };
export function toneOf(syl) {
  for (const [t, marks] of Object.entries(TONE_MARKS)) for (const ch of syl) if (marks.includes(ch)) return +t;
  return 5; // thanh nhẹ
}
export const syllables = (py) => String(py || "").split(/[\s'’]+/).filter(Boolean);
export const tonesOf = (py) => syllables(py).map(toneOf);

// ---------- Ghép câu từ token của file câu ----------
const cleanTok = (t) => t.replace(/^\*/, "").replace(/\[[^\]]*\]$/, "");
const joinZh = (s) => s.trim().split(/\s+/).map(cleanTok).join("");
const joinEn = (s) => s.trim().split(/\s+/).map(cleanTok).join(" ").replace(/\s+([,.!?;:%)])/g, "$1").replace(/([(])\s+/g, "$1");
const targetOf = (s) => (s.match(/\*([^\s\[]+)/) || [])[1] || "";
const sentKey = (zh) => zh.replace(/[\s*]|\[[^\]]*\]/g, ""); // = id câu của trang cũ (app.js)

// ---------- Nạp dữ liệu gốc ----------
const cache = { zh: null, en: null };

async function loadZh() {
  await Promise.all([loadScript(DATA + "zh-words.js"), loadScript(DATA + "zh-words-79.js"), ...[1, 2, 3, 4, 5].map((n) => loadScript(`${DATA}hsk${n}.js`))]);
  const words = (window.ZH_WORDS || []).map((r) => ({
    id: "zh:w:" + r[1], lang: "zh", kind: "word", src: "hsk", legacyId: r[1],
    level: "HSK" + r[0], word: r[1], py: r[2], vi: r[3], gloss: r[4], pos: r[5],
  }));
  // Bậc 7–9: cấp lấy từ danh sách chính thức, nghĩa Việt tự động (autoVi) — giao diện ghi rõ
  const have = new Set(words.map((w) => w.word));
  for (const r of window.ZH_WORDS_79 || []) if (!have.has(r[1])) words.push({
    id: "zh:w:" + r[1], lang: "zh", kind: "word", src: "hsk79", legacyId: r[1], autoVi: true,
    level: "HSK7-9", word: r[1], py: r[2], vi: r[3], gloss: r[4], pos: r[5],
  });
  const sentences = [];
  const exByWord = new Map();
  const seen = new Set();
  for (const d of window.SENTENCES || []) {
    const key = sentKey(d[2]);
    if (seen.has(key)) continue;
    seen.add(key);
    const s = { id: "zh:s:" + key, lang: "zh", kind: "sentence", src: "sent", legacyId: key,
      level: "HSK" + d[0], text: joinZh(d[2]), raw: d[2], vi: d[1], target: targetOf(d[2]), alt: joinEn(d[3]) };
    sentences.push(s);
    if (s.target && !exByWord.has(s.target)) exByWord.set(s.target, s);
  }
  // Ví dụ cho từ: lấy câu thật trong kho câu có từ đó là "từ mới" (không tự bịa ví dụ)
  for (const w of words) { const s = exByWord.get(w.word); if (s) { w.exText = s.text; w.exVi = s.vi; w.exRaw = s.raw; } }
  return { words, sentences };
}

async function loadEn() {
  await Promise.all([loadScript(DATA + "en-words.js"), loadScript(DATA + "ielts-core.js"), loadScript(DATA + "ielts-core-2.js"),
    ...[1, 2, 3, 4, 5].map((n) => loadScript(`${DATA}hsk${n}.js`))]);
  const CEFR = ["", "A1", "A2", "B1", "B2"];
  const BAND = ["", "B1 (ước lượng)", "B2 · IELTS 5.5–6.0 (ước lượng)", "IELTS 6.5+ (ước lượng)"];
  const map = new Map();
  for (const r of window.EN_WORDS || []) {
    map.set(r[1], { id: "en:w:" + r[1], lang: "en", kind: "word", src: "cefrj", legacyId: r[1],
      level: CEFR[r[0]] || UNVERIFIED, word: r[1], ipa: r[2], pos: r[3], vi: r[4], exText: r[5] || "", exVi: r[6] || "" });
  }
  // Bộ IELTS cốt lõi: gộp vào từ cùng mặt chữ (tránh trùng), giữ cấp CEFR-J nếu có; từ chỉ có trong bộ IELTS → cấp "chưa xác định"
  for (const r of window.IELTS_CORE || []) {
    // khớp đúng mặt chữ (phân biệt hoa/thường: it ≠ IT, may ≠ May)
    const k = r[1];
    const w = map.get(k);
    const core = { ielts: true, ieltsBand: BAND[r[0]], topic: r[7], coreLegacyId: r[1] };
    if (w) {
      Object.assign(w, core);
      if (!w.exText) { w.exText = r[5]; w.exVi = r[6]; }
      if (!w.ipa) w.ipa = r[2];
    } else {
      map.set(k, { id: "en:w:" + r[1], lang: "en", kind: "word", src: "ielts", legacyId: r[1], level: UNVERIFIED,
        word: r[1], ipa: r[2], pos: r[3], vi: r[4], exText: r[5], exVi: r[6], ...core });
    }
  }
  const sentences = [];
  const seen = new Set();
  const EST = ["", "A1", "A2", "B1", "B2", "B2"]; // cấp câu tiếng Anh là ước lượng (README trang cũ: HSK4 ≈ IELTS 5.0–5.5, HSK5 ≈ 6.0)
  for (const d of window.SENTENCES || []) {
    const key = sentKey(d[2]);
    if (seen.has(key)) continue;
    seen.add(key);
    sentences.push({ id: "en:s:" + key, lang: "en", kind: "sentence", src: "sent", legacyId: key, estimated: true,
      level: EST[d[0]] || UNVERIFIED, text: joinEn(d[3]), raw: d[3], vi: d[1], target: targetOf(d[3]), alt: joinZh(d[2]) });
  }
  return { words: [...map.values()], sentences };
}

export async function loadBase(lang) {
  if (!cache[lang]) cache[lang] = (lang === "zh" ? loadZh() : loadEn()).catch((e) => { cache[lang] = null; throw e; });
  return cache[lang];
}

// ---------- Gộp với dữ liệu người dùng ----------
// userItems: { id, lang, kind, custom?:true, deleted?:true, fields:{...}, createdAt, updatedAt }
//  - mục tự thêm: custom=true, id "zh:u:<uuid>"
//  - sửa mục gốc: cùng id với mục gốc, fields ghi đè (dữ liệu gốc không bị đụng tới)
//  - xóa mục gốc: deleted=true (ẩn, khôi phục được)
export async function getItems(lang, kind, { includeDeleted = false } = {}) {
  const base = await loadBase(lang);
  const list = kind === "word" ? base.words : base.sentences;
  const user = (await db.getAll("userItems", "lang", lang)).filter((u) => u.kind === kind);
  const byId = new Map(user.map((u) => [u.id, u]));
  const out = [];
  for (const it of list) {
    const u = byId.get(it.id);
    if (!u) { out.push(it); continue; }
    if (u.deleted && !includeDeleted) continue;
    out.push({ ...it, ...u.fields, _sk: undefined, edited: !!u.fields && Object.keys(u.fields).length > 0, deleted: !!u.deleted });
  }
  for (const u of user) if (u.custom && (!u.deleted || includeDeleted)) {
    out.push({ id: u.id, lang, kind, src: "user", custom: true, level: UNVERIFIED, ...u.fields, deleted: !!u.deleted, createdAt: u.createdAt });
  }
  return out;
}

export function searchKey(it) {
  if (it._sk) return it._sk;
  const parts = [it.word, it.text, it.vi, it.gloss, it.py && normPy(it.py), it.py, it.ipa, it.note];
  return (it._sk = parts.filter(Boolean).join(" \u0001 ").toLowerCase());
}
export { normPy, normEn };
