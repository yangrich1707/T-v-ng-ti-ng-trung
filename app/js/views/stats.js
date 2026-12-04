// Thống kê theo từng ngôn ngữ — chỉ từ hoạt động thật.
import { getItems, LANG } from "../core/content.js";
import { summary, series, streakInfo, activeDates } from "../core/stats.js";
import { days } from "../core/progress.js";
import { fmtDuration, fmtNum, dayNum, isoFromDayNum, dayToDate, dayNumFromIso } from "../core/util.js";
import { icon, seg, onSeg } from "../ui/ui.js";
import { levelBars } from "./dashboard.js";

export async function render(root, ctx) {
  const lang = ctx.lang;
  const items = await getItems(lang, "word");
  const [s, streak, ser30, all, actives] = await Promise.all([summary(lang, items), streakInfo(), series(lang, 30), days(lang), activeDates(lang)]);
  const acc = s.reviews ? Math.round(s.correct / s.reviews * 100) : null;

  root.innerHTML = `
  <div class="page-head"><div><h1>Thống kê · ${LANG[lang].name}</h1><p class="sub">Tính từ hoạt động thật trong ứng dụng mới${actives.size > all.length ? " (chuỗi ngày gồm cả ngày học ở trang cũ)" : ""}</p></div></div>
  <div class="kpis">
    ${kpi("Tổng thời gian", fmtDuration(s.totalSec), `${fmtNum(s.sessions)} buổi học`)}
    ${kpi("Ngày liên tiếp", streak.current, `kỷ lục ${streak.best} · ${streak.totalDays} ngày đã học`)}
    ${kpi("Từ đã học", fmtNum(s.words.seen), `${fmtNum(s.words.mastered)} đã thuộc`)}
    ${kpi("Từ cần ôn", fmtNum(s.words.due), `${fmtNum(s.words.learning)} đang học · ${fmtNum(s.words.reviewing)} đang ôn`)}
    ${kpi("Câu đã luyện", fmtNum(s.sentences.seen), `${fmtNum(s.sentences.due)} câu đến hạn`)}
    ${kpi("Độ chính xác", acc == null ? "—" : acc + "%", `${fmtNum(s.reviews)} lượt trả lời`)}
  </div>
  <div class="kpis" style="margin-top:10px;grid-template-columns:repeat(2,1fr)">
    ${kpi("Video Shadowing", fmtNum(s.videos), "chức năng ở bước 6")}
    ${kpi("Thời lượng Shadowing", s.shadowSec ? fmtDuration(s.shadowSec) : "—", `${fmtNum(s.shadowLines)} câu đã nói theo`)}
  </div>

  <div class="grid grid-2" style="margin-top:14px">
    <section class="card">
      <div class="card-title"><h2>30 ngày gần nhất</h2>${seg("metric", [["sec", "Phút"], ["reviews", "Lượt"], ["learned", "Mục mới"]], "sec")}</div>
      <div data-chart></div>
    </section>
    <section class="card">
      <div class="card-title"><h2>Tiến độ theo cấp</h2></div>
      ${levelBars(lang, s.byLevel)}
      <div class="legend"><span><i style="background:var(--acc)"></i>Đã thuộc (ôn cách ≥ 21 ngày)</span><span><i style="background:var(--acc-soft)"></i>Đã học</span></div>
    </section>
  </div>

  <div class="grid grid-2" style="margin-top:14px">
    <section class="card"><div class="card-title"><h2>Lịch học 26 tuần</h2></div>${heatmap(all, actives)}
      <div class="legend"><span>Ít</span>${[0, 1, 2, 3, 4].map((l) => `<i style="background:${l ? `color-mix(in srgb, var(--acc) ${l * 25}%, var(--surface-2))` : "var(--surface-2)"}"></i>`).join("")}<span>Nhiều</span></div></section>
    <section class="card"><div class="card-title"><h2>Theo tuần</h2></div>${weekly(all)}</section>
  </div>`;

  const chartEl = root.querySelector("[data-chart]");
  const draw = (m) => { chartEl.innerHTML = barChart(ser30, m); };
  draw("sec");
  onSeg(root, "metric", draw);
}

const kpi = (label, val, sub) => `<div class="kpi"><div class="k-label">${label}</div><div class="k-val">${val}</div><div class="k-sub">${sub}</div></div>`;

function barChart(data, metric) {
  const vals = data.map((d) => metric === "sec" ? Math.round(d.sec / 60) : d[metric]);
  const max = Math.max(1, ...vals);
  if (!vals.some(Boolean)) return `<p class="muted" style="padding:40px 0;text-align:center">${metric === "sec" ? "Chưa ghi nhận phút học nào trong 30 ngày qua (thời gian được tính theo từng 15 giây học liên tục)." : "Chưa có số liệu trong 30 ngày qua."}</p>`;
  const W = 600, H = 180, pad = 22, bw = (W - pad) / data.length;
  const bars = vals.map((v, i) => {
    const h = v ? Math.max(3, (v / max) * (H - 40)) : 2;
    const x = pad + i * bw + 2, y = H - 18 - h;
    return `<rect class="barv ${v ? "" : "zero"}" x="${x}" y="${y}" width="${bw - 4}" height="${h}" rx="2"><title>${data[i].date}: ${v}</title></rect>`
      + (i % 5 === 4 || i === data.length - 1 ? `<text class="axis" x="${x + (bw - 4) / 2}" y="${H - 4}" text-anchor="middle">${data[i].date.slice(8)}/${data[i].date.slice(5, 7)}</text>` : "");
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Biểu đồ 30 ngày">
    <line class="gridline" x1="${pad}" x2="${W}" y1="${H - 18}" y2="${H - 18}"/>
    <text class="axis" x="0" y="20">${max}</text><text class="axis" x="0" y="${H - 20}">0</text>${bars}</svg>
    <p class="muted" style="font-size:12px">${metric === "sec" ? "Phút học mỗi ngày" : metric === "reviews" ? "Số lượt trả lời mỗi ngày" : "Số mục học lần đầu mỗi ngày"}</p>`;
}

function heatmap(all, actives) {
  const map = new Map(all.map((d) => [d.date, d]));
  const today = dayNum();
  const dow = (dayToDate(today).getDay() + 6) % 7; // thứ 2 = 0
  const start = today - 25 * 7 - dow;
  const cells = [];
  for (let n = start; n <= today; n++) {
    const iso = isoFromDayNum(n), d = map.get(iso);
    const m = d ? (d.sec || 0) / 60 + (d.reviews || 0) / 5 : actives.has(iso) ? 1 : 0;
    const l = m === 0 ? 0 : m < 5 ? 1 : m < 15 ? 2 : m < 30 ? 3 : 4;
    cells.push(`<i class="l${l}" title="${iso}${d ? ` · ${Math.round((d.sec || 0) / 60)} phút · ${d.reviews || 0} lượt` : actives.has(iso) ? " · học ở trang cũ" : ""}"></i>`);
  }
  return `<div class="heat">${cells.join("")}</div>`;
}

function weekly(all) {
  if (!all.length) return `<p class="muted">Chưa có dữ liệu.</p>`;
  const today = dayNum(), weeks = [];
  const dow = (dayToDate(today).getDay() + 6) % 7;
  for (let w = 0; w < 8; w++) {
    const end = today - dow - 7 * w + 6, start = end - 6;
    const ds = all.filter((d) => { const n = dayNumFromIso(d.date); return n >= start && n <= end; });
    weeks.push({ label: `${isoFromDayNum(start).slice(5).split("-").reverse().join("/")} – ${isoFromDayNum(end).slice(5).split("-").reverse().join("/")}`,
      sec: ds.reduce((a, d) => a + (d.sec || 0), 0), reviews: ds.reduce((a, d) => a + (d.reviews || 0), 0), learned: ds.reduce((a, d) => a + (d.learned || 0), 0), days: ds.filter((d) => d.sec || d.reviews).length });
  }
  return `<table class="feature-table"><thead><tr><th>Tuần</th><th>Thời gian</th><th>Lượt</th><th>Mới</th><th>Ngày</th></tr></thead><tbody>
    ${weeks.map((w) => `<tr><td>${w.label}</td><td>${w.sec ? fmtDuration(w.sec) : "—"}</td><td>${w.reviews || "—"}</td><td>${w.learned || "—"}</td><td>${w.days || "—"}</td></tr>`).join("")}</tbody></table>`;
}
