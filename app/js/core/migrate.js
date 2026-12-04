// Chuyển tiến độ từ trang cũ (localStorage) sang ứng dụng mới (IndexedDB).
// An toàn:
//  1. CHỈ ĐỌC localStorage — không sửa, không xóa khóa nào của trang cũ (trang cũ vẫn chạy bình thường).
//  2. Trước khi chuyển: lưu nguyên văn toàn bộ khóa cũ thành một bản sao lưu (kho "backups") + cho tải file về.
//  3. Gộp, không ghi đè: mục nào đã có tiến độ mới hơn trong ứng dụng mới thì giữ lịch ôn mới; cờ ★ được cộng dồn.
//  4. Chạy lại được bất cứ lúc nào (khi vẫn học song song ở trang cũ).
import * as db from "./db.js";
import { dayNum, parseLooseDate, isoDate, isoFromDayNum, dayNumFromIso } from "./util.js";
import { loadBase } from "./content.js";
import { invalidate } from "./progress.js";
import { getSettings, saveSettings } from "./settings.js";

const LEGACY_KEYS = /^(hoctu|tuvung)[-_]/;
const INTERVALS = [0, 1, 3, 7, 16, 35, 90]; // hộp Leitner của trang cũ (tu-vung.js)

export function readLegacy() {
  const raw = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (LEGACY_KEYS.test(k)) raw[k] = localStorage.getItem(k);
    }
  } catch { return null; }
  return Object.keys(raw).length ? raw : null;
}
const parse = (raw, k, d) => { try { return raw[k] != null ? JSON.parse(raw[k]) : d; } catch { return d; } };
export function hashRaw(raw) {
  const s = JSON.stringify(Object.keys(raw).sort().map((k) => [k, raw[k]]));
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16) + ":" + s.length;
}

// Tóm tắt để người dùng xem trước khi chuyển
export function summarize(raw) {
  const tv = parse(raw, "tuvung-v1", {});
  const st = parse(raw, "hoctu-v2", null) || parse(raw, "hoctu-v1", {});
  const n = (o) => o ? Object.keys(o).length : 0;
  const len = (a) => (a || []).length;
  return {
    zhWords: n(tv.srs?.zh) || len(tv.known?.zh) + len(tv.review?.zh),
    enWords: n(tv.srs?.en) + n(tv.srs?.core) || len(tv.known?.en) + len(tv.known?.core) + len(tv.review?.en) + len(tv.review?.core),
    stars: len(tv.stars?.zh) + len(tv.stars?.en) + len(tv.stars?.core) + len(st.stars),
    sentencesDone: len(st.done), sentencesReview: len(st.review),
    streak: parse(raw, "hoctu-stats", {}).streak || 0,
    keys: Object.keys(raw),
  };
}

export async function status() {
  const raw = readLegacy();
  const meta = await db.kvGet("migration", null);
  return { raw, meta, changed: !!raw && (!meta || meta.hash !== hashRaw(raw)) };
}

export async function snapshot(raw, reason = "Trước khi chuyển dữ liệu từ trang cũ") {
  const rec = { id: "legacy-" + Date.now(), at: Date.now(), type: "legacy-localStorage", reason, data: raw };
  await db.put("backups", rec);
  return rec;
}

function fromBox(e, today) {
  const b = Math.max(0, Math.min(6, e.b | 0));
  return { ivl: INTERVALS[b], ease: 2.5, reps: Math.max(b, e.t ? 1 : 0) || 1, lapses: 0,
    due: Number.isFinite(e.d) ? e.d : today, last: e.t || null, seen: e.t || null };
}

export async function migrate(raw) {
  const snap = await snapshot(raw);
  const today = dayNum();
  const tv = parse(raw, "tuvung-v1", {});
  const st = parse(raw, "hoctu-v2", null) || parse(raw, "hoctu-v1", {});
  const out = new Map();     // id → bản ghi tiến độ chuyển sang
  const add = (id, lang, kind, rec) => {
    const cur = out.get(id);
    if (!cur) { out.set(id, { id, lang, kind, ...rec }); return; }
    // cùng một từ có ở hai bộ cũ (en + IELTS core): giữ lịch tiến xa hơn, cộng cờ
    if ((rec.ivl ?? -1) > (cur.ivl ?? -1)) Object.assign(cur, rec, { fav: cur.fav || rec.fav, hard: cur.hard || rec.hard });
    else { cur.fav = cur.fav || rec.fav; cur.hard = cur.hard || rec.hard; }
  };

  // --- Từ vựng ---
  const [zhBase, enBase] = await Promise.all([loadBase("zh"), loadBase("en")]);
  const zhIds = new Set(zhBase.words.map((w) => w.id));
  const enIdx = new Map(enBase.words.map((w) => [w.word.toLowerCase(), w.id]));
  const resolve = (deck, legacyId) => deck === "zh" ? (zhIds.has("zh:w:" + legacyId) ? "zh:w:" + legacyId : null) : enIdx.get(String(legacyId).toLowerCase()) || null;
  const unmatched = [];
  for (const deck of ["zh", "en", "core"]) {
    const lang = deck === "zh" ? "zh" : "en";
    const srs = tv.srs?.[deck] || {};
    const known = new Set(tv.known?.[deck] || []), review = new Set(tv.review?.[deck] || []), stars = new Set(tv.stars?.[deck] || []);
    const ids = new Set([...Object.keys(srs), ...known, ...review, ...stars]);
    for (const lid of ids) {
      const id = resolve(deck, lid);
      if (!id) { unmatched.push(`${deck}:${lid}`); continue; }
      let rec = {};
      if (srs[lid]) rec = fromBox(srs[lid], today);
      else if (known.has(lid)) rec = fromBox({ b: 2, d: today + 3 }, today);
      else if (review.has(lid)) rec = fromBox({ b: 0, d: today }, today);
      if (review.has(lid)) { rec.hard = true; rec.wrong = 1; }
      if (stars.has(lid)) rec.fav = true;
      add(id, lang, "word", rec);
    }
  }

  // --- Câu (trang Luyện câu cũ không có lịch ôn; "đã làm" = đã luyện một lần) ---
  const mode = st.prefs?.mode || "both";
  const langs = mode === "zh" ? ["zh"] : mode === "en" ? ["en"] : ["zh", "en"];
  const sentIds = new Set(zhBase.sentences.map((s) => s.legacyId));
  const done = new Set(st.done || []), rev = new Set(st.review || []), sstars = new Set(st.stars || []);
  for (const key of new Set([...done, ...rev, ...sstars])) {
    if (!sentIds.has(key)) { unmatched.push("sent:" + key); continue; }
    for (const lang of (done.has(key) || rev.has(key)) ? langs : ["zh", "en"]) {
      const rec = {};
      if (done.has(key)) Object.assign(rec, { ivl: 1, ease: 2.5, reps: 1, lapses: 0, due: today + 1, last: null });
      if (rev.has(key)) Object.assign(rec, { ivl: 0, ease: 2.5, reps: Math.max(1, rec.reps || 0), lapses: 0, due: today, hard: true, wrong: 1 });
      if (sstars.has(key)) rec.fav = true;
      add(`${lang}:s:${key}`, lang, "sentence", rec);
    }
  }

  // --- Gộp với tiến độ đã có trong ứng dụng mới (không ghi đè lịch ôn mới hơn) ---
  const existing = new Map((await db.getAll("progress")).map((p) => [p.id, p]));
  const toWrite = [];
  let created = 0, merged = 0, keptNewer = 0;
  for (const rec of out.values()) {
    const cur = existing.get(rec.id);
    rec.migrated = true;
    if (!cur) { toWrite.push({ ...rec, updatedAt: Date.now() }); created++; continue; }
    const curNewer = (cur.last || 0) >= (rec.last || 0) && cur.reps > 0;
    const m = curNewer ? { ...cur } : { ...cur, ...rec };
    m.fav = !!(cur.fav || rec.fav); m.hard = !!(cur.hard || rec.hard);
    m.note = cur.note || rec.note;
    m.updatedAt = Date.now();
    toWrite.push(m);
    curNewer ? keptNewer++ : merged++;
  }
  await db.putMany("progress", toWrite);
  invalidate();

  // --- Chuỗi ngày học của trang cũ: lưu các ngày đã học (suy ra từ streak + ngày học cuối) ---
  const stats = parse(raw, "hoctu-stats", null);
  const lastIso = parseLooseDate(stats?.last);
  if (lastIso && stats.streak > 0) {
    const end = dayNumFromIso(lastIso);
    const dates = new Set(await db.kvGet("legacyActiveDates", []));
    for (let i = 0; i < Math.min(stats.streak, 3650); i++) dates.add(isoFromDayNum(end - i));
    await db.kvSet("legacyActiveDates", [...dates].sort());
  }

  // --- Cài đặt: chỉ lấy khi người dùng chưa tự đặt trong ứng dụng mới ---
  const s = await getSettings();
  if (!s._touched) {
    const goal = parse(raw, "hoctu-goal", null);
    const voice = parse(raw, "hoctu-voice", null);
    const sound = parse(raw, "hoctu-sound", null);
    if (Number.isFinite(goal)) s.dailyGoal = goal;
    if (voice) {
      if (voice.zh) s.voice.zh = voice.zh;
      if (voice.en) s.voice.en = voice.en;
      if (voice.rate?.zh) s.rate.zh = voice.rate.zh;
      if (voice.rate?.en) s.rate.en = voice.rate.en;
    }
    if (typeof sound === "boolean") s.sound = sound;
    await saveSettings(s, { touch: false });
  }

  const meta = { at: Date.now(), date: isoDate(), hash: hashRaw(raw), snapshotId: snap.id, created, merged, keptNewer, unmatched: unmatched.length, unmatchedSample: unmatched.slice(0, 20) };
  await db.kvSet("migration", meta);
  return meta;
}
