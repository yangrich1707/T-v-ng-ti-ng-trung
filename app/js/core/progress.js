// Tiến độ học + nhật ký ôn + thống kê theo ngày. Mọi con số thống kê đều tính từ các bản ghi này.
import * as db from "./db.js";
import { schedule, status, GRADES } from "./srs.js";
import { isoDate } from "./util.js";

export const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

// ---------- Tiến độ từng mục ----------
const pcache = { zh: null, en: null };
export async function progressMap(lang) {
  if (!pcache[lang]) {
    const all = await db.getAll("progress", "lang", lang);
    pcache[lang] = new Map(all.map((p) => [p.id, p]));
  }
  return pcache[lang];
}
export const invalidate = () => { pcache.zh = pcache.en = null; };

export async function getProgress(id, lang) { return (await progressMap(lang)).get(id); }

async function save(p) {
  p.updatedAt = Date.now();
  await db.put("progress", p);
  (await progressMap(p.lang)).set(p.id, p);
  emit("progress", p);
  return p;
}

// Đổi cờ: fav (yêu thích), hard (câu/từ khó), note (ghi chú cá nhân)
export async function patch(item, fields) {
  const cur = (await getProgress(item.id, item.lang)) || { id: item.id, lang: item.lang, kind: item.kind };
  return save(Object.assign({}, cur, fields));
}

// ---------- Trả lời một lượt ôn ----------
// mode: flashcard | choice | type | listen | sentence | shadow ...
export async function answer(item, grade, { mode = "flashcard", ms = 0 } = {}) {
  const cur = await getProgress(item.id, item.lang);
  const wasNew = status(cur) === "new";
  const next = schedule(Object.assign({ id: item.id, lang: item.lang, kind: item.kind }, cur), grade);
  if (grade === GRADES.again) next.wrong = (next.wrong || 0) + 1;
  await save(next);
  await db.put("reviewLog", { itemId: item.id, lang: item.lang, kind: item.kind, mode, grade, ok: grade >= GRADES.good, ms, at: Date.now(), ivl: next.ivl });
  await bumpDay(item.lang, {
    reviews: 1, correct: grade >= GRADES.good ? 1 : 0, learned: wasNew ? 1 : 0,
    sentences: item.kind === "sentence" ? 1 : 0,
  });
  return next;
}

// ---------- Tổng hợp theo ngày ----------
// days: { id:"zh|2026-12-04", lang, date, sec, sessions, reviews, correct, learned, sentences, shadowSec, shadowLines, videos }
const FIELDS = ["sec", "sessions", "reviews", "correct", "learned", "sentences", "shadowSec", "shadowLines", "videos"];
let dayQueue = Promise.resolve();
export function bumpDay(lang, inc, date = isoDate()) {
  // xếp hàng để các lần cộng không ghi đè lên nhau
  dayQueue = dayQueue.then(async () => {
    const id = `${lang}|${date}`;
    const cur = (await db.get("days", id)) || { id, lang, date };
    for (const k of FIELDS) cur[k] = (cur[k] || 0) + (inc[k] || 0);
    cur.updatedAt = Date.now();
    await db.put("days", cur);
    emit("day", cur);
  }).catch((e) => console.error("bumpDay", e));
  return dayQueue;
}
export async function days(lang) {
  const all = lang ? await db.getAll("days", "lang", lang) : await db.getAll("days");
  return all.sort((a, b) => a.date.localeCompare(b.date));
}
