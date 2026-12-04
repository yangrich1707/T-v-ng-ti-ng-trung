// Lặp lại ngắt quãng (SRS) — biến thể SM-2 với 4 mức đánh giá.
// Lịch ôn CHỈ thay đổi khi người học trả lời thật; không tạo lịch giả.
//
// Bản ghi tiến độ (kho "progress"):
// { id, lang, kind: "word"|"sentence", ivl (ngày), ease, reps, lapses, due (dayNum), last (ms),
//   seen (ms lần đầu), fav, hard, note, hidden, updatedAt }
import { dayNum } from "./util.js";

export const GRADES = { again: 1, hard: 2, good: 3, easy: 4 };
export const MASTERED_IVL = 21;   // khoảng cách ôn ≥ 21 ngày → coi là đã thuộc (Mastered)
export const LEARNING_IVL = 3;    // < 3 ngày → còn đang học (Learning)

// Trạng thái suy ra từ dữ liệu thật
export function status(p) {
  if (!p || !p.reps && !p.lapses && p.ivl == null) return "new";
  if (p.ivl >= MASTERED_IVL) return "mastered";
  if (p.ivl >= LEARNING_IVL) return "reviewing";
  return "learning";
}
export const isDue = (p, today = dayNum()) => !!p && p.due != null && p.due <= today && status(p) !== "new";

export const STATUS_LABEL = { new: "Mới", learning: "Đang học", reviewing: "Đang ôn", mastered: "Đã thuộc" };

export function schedule(p, grade, now = Date.now()) {
  const today = dayNum(new Date(now));
  const n = Object.assign({ ivl: 0, ease: 2.5, reps: 0, lapses: 0 }, p);
  if (!n.seen) n.seen = now;
  const ivl = n.ivl || 0;
  switch (grade) {
    case GRADES.again:
      n.lapses += (ivl > 0 ? 1 : 0);
      n.ivl = 0;
      n.ease = Math.max(1.3, n.ease - 0.2);
      break;
    case GRADES.hard:
      n.ivl = ivl === 0 ? 1 : Math.max(ivl + 1, Math.round(ivl * 1.2));
      n.ease = Math.max(1.3, n.ease - 0.15);
      break;
    case GRADES.good:
      n.ivl = ivl === 0 ? 2 : Math.max(ivl + 1, Math.round(ivl * n.ease));
      break;
    case GRADES.easy:
      n.ivl = ivl === 0 ? 4 : Math.round(ivl * n.ease * 1.3);
      n.ease = Math.min(3.0, n.ease + 0.15);
      break;
    default: throw new Error("grade không hợp lệ");
  }
  n.ivl = Math.min(n.ivl, 3650);
  n.reps += 1;
  n.due = today + n.ivl;          // ivl 0 → đến hạn ngay hôm nay
  n.last = now;
  n.updatedAt = now;
  return n;
}

// Xem trước khoảng cách cho nút đánh giá (hiển thị "1 ngày", "3 ngày"...)
export function preview(p) {
  const out = {};
  for (const [k, g] of Object.entries(GRADES)) out[k] = schedule(p || {}, g).ivl;
  return out;
}
export const ivlLabel = (d) => d === 0 ? "hôm nay" : d < 30 ? `${d} ngày` : d < 365 ? `${Math.round(d / 30)} tháng` : `${(d / 365).toFixed(1)} năm`;
