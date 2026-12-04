// Thống kê — tính hoàn toàn từ dữ liệu thật (tiến độ, nhật ký ôn, tổng hợp theo ngày).
import * as db from "./db.js";
import { progressMap, days } from "./progress.js";
import { status, isDue } from "./srs.js";
import { dayNum, isoDate, isoFromDayNum, dayNumFromIso } from "./util.js";

const active = (d) => (d.sec || 0) > 0 || (d.reviews || 0) > 0 || (d.shadowLines || 0) > 0;

export async function activeDates(lang) {
  const set = new Set((await days(lang)).filter(active).map((d) => d.date));
  for (const d of await db.kvGet("legacyActiveDates", [])) set.add(d);  // ngày học ở trang cũ (cả hai ngôn ngữ)
  return set;
}

export async function streakInfo(lang) {
  const set = await activeDates(lang);
  const today = dayNum();
  const activeToday = set.has(isoDate());
  let start = activeToday ? today : today - 1, current = 0;
  while (set.has(isoFromDayNum(start - current))) current++;
  // chuỗi dài nhất
  const sorted = [...set].map(dayNumFromIso).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const n of sorted) { run = prev != null && n === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = n; }
  return { current, best, activeToday, totalDays: set.size };
}

// Tổng quan một ngôn ngữ. items (tùy chọn): danh sách mục để tính theo cấp
export async function summary(lang, items) {
  const pm = await progressMap(lang);
  const ds = await days(lang);
  const today = dayNum(), todayIso = isoDate();
  const s = {
    words: { seen: 0, learning: 0, reviewing: 0, mastered: 0, due: 0, fav: 0, hard: 0 },
    sentences: { seen: 0, mastered: 0, due: 0, fav: 0, hard: 0 },
    totalSec: 0, sessions: 0, reviews: 0, correct: 0, shadowSec: 0, shadowLines: 0, videos: 0,
    today: ds.find((d) => d.date === todayIso) || { reviews: 0, sec: 0, learned: 0, correct: 0 },
  };
  for (const p of pm.values()) {
    const st = status(p);
    const bucket = p.kind === "sentence" ? s.sentences : s.words;
    if (p.hidden) continue;
    if (p.fav) bucket.fav++;
    if (p.hard) bucket.hard++;
    if (st === "new") continue;
    bucket.seen++;
    if (p.kind === "sentence") { if (st === "mastered") bucket.mastered++; }
    else bucket[st]++;
    if (isDue(p, today)) bucket.due++;
  }
  for (const d of ds) {
    s.totalSec += d.sec || 0; s.sessions += d.sessions || 0; s.reviews += d.reviews || 0; s.correct += d.correct || 0;
    s.shadowSec += d.shadowSec || 0; s.shadowLines += d.shadowLines || 0;
  }
  s.videos = (await db.getAll("videos", "lang", lang)).length;
  if (items) {
    const byLevel = {};
    for (const it of items) {
      const L = (byLevel[it.level] ||= { total: 0, seen: 0, mastered: 0 });
      L.total++;
      const st = status(pm.get(it.id));
      if (st !== "new") L.seen++;
      if (st === "mastered") L.mastered++;
    }
    s.byLevel = byLevel;
  }
  return s;
}

// Chuỗi ngày gần nhất (cho biểu đồ): n ngày, mỗi ngày {date, sec, reviews, correct, learned}
export async function series(lang, n = 14) {
  const map = new Map((await days(lang)).map((d) => [d.date, d]));
  const today = dayNum(), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = isoFromDayNum(today - i);
    const d = map.get(date) || {};
    out.push({ date, sec: d.sec || 0, reviews: d.reviews || 0, correct: d.correct || 0, learned: d.learned || 0, sessions: d.sessions || 0 });
  }
  return out;
}

export async function recentLog(lang, limit = 12) {
  const all = await db.getAll("reviewLog", "lang", lang);
  return all.sort((a, b) => b.at - a.at).slice(0, limit);
}
