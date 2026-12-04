// Phần dùng chung của Luyện câu / Luyện nghe / Shadowing: lọc danh sách câu, hiển thị câu kèm pinyin/IPA, nhớ vị trí.
import { getItems, levelLabel, LEVELS } from "../core/content.js";
import { progressMap } from "../core/progress.js";
import { isDue, status } from "../core/srs.js";
import { parseTokens, addPinyin } from "../core/sentence.js";
import * as db from "../core/db.js";
import { esc } from "../ui/ui.js";

export const FILTERS = [
  ["all", "Tất cả"], ["new", "Chưa học"], ["due", "Cần ôn"], ["hard", "Câu khó"], ["fav", "★ Yêu thích"],
];

export async function loadSentences(lang) {
  const [items, pm] = await Promise.all([getItems(lang, "sentence"), progressMap(lang)]);
  return { items, pm };
}
export function filterSentences(items, pm, { level = "all", filter = "all" } = {}) {
  return items.filter((it) => {
    if (level !== "all" && it.level !== level) return false;
    const p = pm.get(it.id);
    if (filter === "new") return status(p) === "new";
    if (filter === "due") return isDue(p);
    if (filter === "hard") return !!(p && (p.hard || p.wrong));
    if (filter === "fav") return !!p?.fav;
    return true;
  });
}
export function counts(items, pm) {
  const c = { all: items.length, new: 0, due: 0, hard: 0, fav: 0 };
  for (const it of items) {
    const p = pm.get(it.id);
    if (status(p) === "new") c.new++;
    if (isDue(p)) c.due++;
    if (p && (p.hard || p.wrong)) c.hard++;
    if (p?.fav) c.fav++;
  }
  return c;
}
export function levelsOf(lang, items) {
  const have = new Set(items.map((i) => i.level));
  return LEVELS[lang].filter((l) => have.has(l.id)).map((l) => [l.id, l.label]);
}
export const levelChip = (it) => `<span class="chip" title="${it.estimated ? "Cấp câu tiếng Anh là ước lượng theo độ khó, không phải CEFR chính thức" : "Cấp theo kho câu"}">${it.estimated ? "≈ " : ""}${esc(levelLabel(it.lang, it.level))}</span>`;

// Token + pinyin (zh) hoặc IPA theo từ điển (en)
let ipaMap = null;
async function getIpaMap() {
  if (ipaMap) return ipaMap;
  const words = await getItems("en", "word");
  ipaMap = new Map();
  for (const w of words) if (w.ipa) { const k = w.word.toLowerCase(); if (!ipaMap.has(k)) ipaMap.set(k, w.ipa.split(/\s*[,;/]\s*/)[0]); }
  return ipaMap;
}
export async function tokensOf(it) {
  if (it._tok) return it._tok;
  const toks = parseTokens(it.raw || it.text);
  if (it.lang === "zh") await addPinyin(toks);
  else { const m = await getIpaMap(); for (const t of toks) if (!t.punct) t.ipa = m.get(t.text.toLowerCase().replace(/[’']s$/, "")) || ""; }
  it._tok = toks;
  return toks;
}
// Hiển thị câu, chú âm (pinyin/IPA) trên từng từ — ẩn/hiện bằng lớp .no-ann ở khung chứa. hideTarget: che từ mới
export function sentenceHtml(it, toks, { hideTarget = false } = {}) {
  const zh = it.lang === "zh";
  return `<p class="sent-text ${zh ? "zh" : "en"}" lang="${zh ? "zh-CN" : "en"}">${toks.map((t) => {
    if (t.punct) return `<span class="tk punct">${esc(t.text)}</span>`;
    const ann = zh ? t.py : t.ipa;
    const w = hideTarget && t.target ? `<span class="gap">${"＿".repeat(zh ? [...t.text].length : Math.min(6, Math.ceil(t.text.length / 2)))}</span>` : esc(t.text);
    return `<span class="tk${t.target ? " target" : ""}"><small class="ann">${hideTarget && t.target ? "&nbsp;" : esc(ann || "")}</small><span class="w">${w}</span></span>`;
  }).join(zh ? "" : " ")}</p>`;
}

// Ghi nhớ lựa chọn và vị trí từng màn, tách riêng theo ngôn ngữ
export const loadPrefs = (key, lang, def) => db.kvGet(`${key}:${lang}`, def).then((v) => ({ ...def, ...(v || {}) }));
export const savePrefs = (key, lang, v) => db.kvSet(`${key}:${lang}`, v);
