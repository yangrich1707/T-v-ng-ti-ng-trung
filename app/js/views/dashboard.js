// Tổng quan: mục tiêu hôm nay, chỉ số chính, tiến độ theo cấp, cần ôn, lịch sử gần đây. Tất cả từ dữ liệu thật.
import { getItems, LEVELS, LANG, levelLabel, UNVERIFIED } from "../core/content.js";
import { summary, streakInfo, recentLog } from "../core/stats.js";
import { getSettings } from "../core/settings.js";
import * as migrate from "../core/migrate.js";
import * as db from "../core/db.js";
import { progressMap } from "../core/progress.js";
import { fmtDuration, fmtNum, esc } from "../core/util.js";
import { icon } from "../ui/ui.js";
import { runMigrationFlow } from "./settings.js";

export async function render(root, ctx) {
  const lang = ctx.lang;
  const [words, sentences, settings, streak, mig] = await Promise.all([
    getItems(lang, "word"), getItems(lang, "sentence"), getSettings(), streakInfo(), migrate.status(),
  ]);
  const s = await summary(lang, words);
  const pm = await progressMap(lang);
  const log = await recentLog(lang, 8);
  const byId = new Map([...words, ...sentences].map((i) => [i.id, i]));
  const L = LANG[lang];
  const goal = settings.dailyGoal, doneToday = s.today.reviews || 0;
  const pct = Math.min(100, Math.round(doneToday / goal * 100));
  const minToday = Math.round((s.today.sec || 0) / 60);
  const due = s.words.due + s.sentences.due;
  const lastExport = await db.kvGet("lastExport", 0);
  const needBackup = pm.size > 0 && Date.now() - lastExport > settings.backupReminderDays * 864e5;

  const hour = new Date().getHours();
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";

  root.innerHTML = `
  ${mig.changed ? `<div class="notice info" style="margin-bottom:14px">${icon("info")}<div>
    <h3>${mig.meta ? "Trang cũ có tiến độ mới" : "Phát hiện tiến độ học ở trang cũ"}</h3>
    <p>${summaryText(migrate.summarize(mig.raw))}. Dữ liệu trang cũ sẽ được <b>sao lưu nguyên văn</b> trước, và <b>không bị sửa hay xóa</b>.</p>
    <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="migrate">${icon("download")} Sao lưu &amp; chuyển sang</button></div></div></div>` : ""}

  <section class="hero" data-glyph="${lang === "zh" ? "学" : "Aa"}">
    <div><h1>${hello}!</h1><p class="sub">Đang học <b>${L.name}</b> · hệ cấp ${L.levelSystem}${lang === "en" ? " (dữ liệu CEFR-J)" : ""}</p></div>
    <div class="goal-row">
      <div class="ring" style="--p:${pct}" role="img" aria-label="Mục tiêu hôm nay: ${doneToday} trên ${goal} lượt">
        <svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15.9" pathLength="100"/>${pct ? `<circle class="fg" cx="18" cy="18" r="15.9" pathLength="100" stroke-dasharray="${pct} 100"/>` : ""}</svg>
        <div class="ring-label"><div>${doneToday}<small>/ ${goal} lượt</small></div></div>
      </div>
      <div class="goal-text">
        <b>${doneToday >= goal ? "Đã đạt mục tiêu hôm nay 🎉" : `Còn ${goal - doneToday} lượt để đạt mục tiêu`}</b>
        <span class="muted">Hôm nay: ${minToday} / ${settings.dailyMinutes} phút · ${s.today.learned || 0} mục mới · ${s.today.correct || 0} lượt đúng</span>
        <div class="btn-row" style="margin-top:8px">
          ${due ? `<a class="btn btn-primary" href="#/review?src=due">${icon("repeat")} Ôn ${fmtNum(due)} mục đến hạn</a>` : `<a class="btn btn-primary" href="#/review?src=new">${icon("plus")} Học từ mới</a>`}
          <a class="btn btn-ghost" href="#/vocab">${icon("book")} Từ vựng</a>
        </div>
      </div>
    </div>
  </section>

  <div class="kpis" style="margin-top:14px">
    ${kpi("clock", "Tổng thời gian", fmtDuration(s.totalSec), `${fmtNum(s.sessions)} buổi học`)}
    ${kpi("flame", "Ngày liên tiếp", streak.current, `kỷ lục ${streak.best} ngày`)}
    ${kpi("book", "Từ đã học", fmtNum(s.words.seen), `${fmtNum(s.words.mastered)} đã thuộc`)}
    ${kpi("chat", "Câu đã luyện", fmtNum(s.sentences.seen), `${fmtNum(s.sentences.hard)} câu khó`)}
    ${kpi("video", "Video Shadowing", fmtNum(s.videos), s.shadowSec ? fmtDuration(s.shadowSec) : "chưa có")}
    ${kpi("repeat", "Cần ôn", fmtNum(due), `${fmtNum(s.words.due)} từ · ${fmtNum(s.sentences.due)} câu`)}
  </div>

  ${needBackup ? `<div class="notice" style="margin-top:14px">${icon("shield")}<div><h3>Nên sao lưu dữ liệu</h3>
    <p>${lastExport ? `Lần sao lưu gần nhất: ${new Date(lastExport).toLocaleDateString("vi-VN")}.` : "Bạn chưa sao lưu lần nào."} Dữ liệu chỉ nằm trong trình duyệt này; Safari có thể xóa nếu lâu không mở.</p>
    <div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/settings">${icon("download")} Đến phần sao lưu</a></div></div></div>` : ""}

  <div class="grid grid-main" style="margin-top:14px">
    <section class="card">
      <div class="card-title"><h2>Tiến độ ${L.levelSystem}</h2><a href="#/stats">Chi tiết</a></div>
      ${levelBars(lang, s.byLevel)}
      <div class="legend"><span><i style="background:var(--acc)"></i>Đã thuộc</span><span><i style="background:var(--acc-soft)"></i>Đã học</span></div>
    </section>
    <section class="card">
      <div class="card-title"><h2>Hoạt động gần đây</h2></div>
      ${log.length ? `<div class="list">${log.map((r) => {
        const it = byId.get(r.itemId);
        const name = it ? (it.word || it.text) : r.itemId.split(":").slice(2).join(":");
        return `<div class="list-row"><span class="chip ${r.ok ? "chip-ok" : "chip-bad"}">${r.ok ? icon("check") : icon("x")}</span>
          <div class="lr-main"><div class="lr-title ${lang === "zh" ? "zh" : ""}">${esc(name)}</div><div class="lr-sub">${modeName(r.mode)} · ${timeAgo(r.at)}</div></div></div>`;
      }).join("")}</div>` : `<p class="muted">Chưa có hoạt động nào với ${L.name}. Bắt đầu bằng một lượt ôn tập hoặc học từ mới.</p>`}
    </section>
  </div>

  <section style="margin-top:14px">
    <div class="action-tiles">
      ${tile("#/review?src=new", "plus", "Học từ mới", "Flashcard, trắc nghiệm, gõ từ")}
      ${tile("#/review?src=due", "repeat", "Ôn tập", `${fmtNum(due)} mục đến hạn`)}
      ${tile("#/review?src=hard", "alert", "Ôn mục khó", `${fmtNum(s.words.hard + s.sentences.hard)} mục`)}
      ${tile("#/vocab", "search", "Tra từ vựng", `${fmtNum(words.length)} từ`)}
      ${tile("#/sentences", "chat", "Luyện câu", "Đọc, ghi âm, nghe chép")}
      ${tile("#/listening", "headphones", "Luyện nghe", "Nghe hiểu, điền từ")}
      ${tile("#/shadowing", "mic", "Shadowing", "7 chế độ, ghi âm so sánh")}
      ${tile("#/youtube", "video", "YouTube", "Luyện theo video của bạn")}
    </div>
  </section>`;

  root.querySelector('[data-act="migrate"]')?.addEventListener("click", async () => {
    const ok = await runMigrationFlow(mig.raw);
    if (ok) ctx.navigate("#/dashboard");
  });
}

const kpi = (ic, label, val, sub) => `<div class="kpi"><div class="k-label">${icon(ic)}${label}</div><div class="k-val">${val}</div><div class="k-sub">${sub}</div></div>`;
const tile = (href, ic, title, sub) => `<a class="tile" href="${href}"><span class="t-ic">${icon(ic)}</span><b>${title}</b><span>${sub}</span></a>`;
export const modeName = (m) => ({ flashcard: "Flashcard", choice: "Trắc nghiệm", type: "Gõ từ", listen: "Nghe chọn", sentence: "Luyện câu", shadow: "Shadowing", read: "Đọc câu", dictation: "Nghe chép", "listen-comp": "Nghe hiểu", "listen-gap": "Nghe điền từ", cloze: "Điền từ" }[m] || m);
export function timeAgo(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return new Date(t).toLocaleDateString("vi-VN");
}
export function summaryText(x) {
  const parts = [];
  if (x.zhWords) parts.push(`${x.zhWords} từ tiếng Trung`);
  if (x.enWords) parts.push(`${x.enWords} từ tiếng Anh`);
  if (x.sentencesDone) parts.push(`${x.sentencesDone} câu đã làm`);
  if (x.sentencesReview) parts.push(`${x.sentencesReview} câu cần ôn`);
  if (x.stars) parts.push(`${x.stars} mục gắn ★`);
  if (x.streak) parts.push(`chuỗi ${x.streak} ngày`);
  return parts.length ? "Trang cũ có " + parts.join(", ") : "Trang cũ có cài đặt (giọng đọc, mục tiêu)";
}
export function levelBars(lang, byLevel = {}) {
  const levels = [...LEVELS[lang].map((l) => l.id), UNVERIFIED];
  return `<div class="level-bars">${levels.map((id) => {
    const L = byLevel[id];
    if (!L && id === UNVERIFIED) return "";
    if (!L) return `<div class="level-bar empty-level"><span class="lb-name">${levelLabel(lang, id)}</span><div class="bar"></div><span class="lb-num">chưa có dữ liệu</span></div>`;
    const seen = Math.round(L.seen / L.total * 100), mas = Math.round(L.mastered / L.total * 100);
    return `<div class="level-bar"><span class="lb-name">${id === UNVERIFIED ? "Khác" : levelLabel(lang, id)}</span>
      <div class="bar" title="${L.seen} đã học, ${L.mastered} đã thuộc / ${L.total}"><i class="seen" style="width:${seen}%"></i><i style="width:${mas}%"></i></div>
      <span class="lb-num">${fmtNum(L.seen)} / ${fmtNum(L.total)}</span></div>`;
  }).join("")}</div>`;
}
