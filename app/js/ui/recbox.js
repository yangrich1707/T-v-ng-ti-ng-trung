// Khối ghi âm dùng chung cho Luyện câu, Shadowing và YouTube:
// ghi / tạm dừng / tiếp / dừng-lưu / hủy, danh sách bản ghi của câu, nghe lại, so sánh “mẫu → của tôi”, xóa.
import { createRecorder, saveRecording, listRecordings, deleteRecording, playBlob, stopPlayback, micErrorText, micProblem } from "../core/recorder.js";
import { icon, toast, confirmDialog, esc } from "./ui.js";
import { fmtBytes } from "../core/util.js";

const fmtSec = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const when = (t) => new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

/**
 * @param el phần tử chứa
 * @param o { refId, lang, mode, playOriginal: async()=>void, onSaved(row), compact, maxList }
 */
export function mountRecBox(el, o) {
  let rec = null, timer = null, rows = [], busy = false, dead = false;
  const problem = micProblem();

  async function load() { rows = await listRecordings(o.refId); draw(); }
  function draw() {
    if (dead) return;
    const st = rec?.state;
    const recording = st === "recording" || st === "paused";
    el.innerHTML = `<div class="recbox${recording ? " is-rec" : ""}" ${recording ? 'data-busy="1"' : ""}>
      ${problem ? `<p class="rec-warn">${icon("alert")} ${esc(problem)}</p>` : `
      <div class="rec-ctrl">
        ${!recording ? `<button type="button" class="btn btn-rec" data-r="start">${icon("mic")} Ghi âm</button>` : `
          <span class="rec-dot ${st}" aria-hidden="true"></span><b class="rec-time" data-r-time>${fmtSec(rec.elapsed())}</b>
          ${st === "recording" ? `<button type="button" class="btn btn-ghost btn-sm" data-r="pause">${icon("pause")} Tạm dừng</button>` : `<button type="button" class="btn btn-ghost btn-sm" data-r="resume">${icon("play")} Ghi tiếp</button>`}
          <button type="button" class="btn btn-primary btn-sm" data-r="stop">${icon("check")} Dừng & lưu</button>
          <button type="button" class="icon-btn" data-r="cancel" aria-label="Hủy bản đang ghi" title="Hủy">${icon("x")}</button>`}
        ${!recording && rows.length && o.playOriginal ? `<button type="button" class="btn btn-soft btn-sm" data-r="ab" data-id="${rows[0].id}" title="Nghe câu mẫu rồi nghe bản ghi mới nhất">${icon("repeat")} Mẫu → của tôi</button>` : ""}
      </div>`}
      ${rows.length ? `<ul class="rec-list">${rows.slice(0, o.maxList || 4).map((r, i) => `<li>
          <button type="button" class="icon-btn" data-r="play" data-id="${r.id}" aria-label="Nghe bản ghi ${i + 1}">${icon("play")}</button>
          <span class="rec-meta"><b>${i === 0 ? "Mới nhất" : "Lần " + (rows.length - i)}</b> · ${fmtSec(r.dur || 0)} · ${when(r.at)}${o.compact ? "" : ` · ${fmtBytes(r.size || 0)}`}</span>
          ${o.playOriginal ? `<button type="button" class="btn btn-ghost btn-sm" data-r="ab" data-id="${r.id}">So sánh</button>` : ""}
          <button type="button" class="icon-btn" data-r="del" data-id="${r.id}" aria-label="Xóa bản ghi">${icon("trash")}</button>
        </li>`).join("")}</ul>${rows.length > (o.maxList || 4) ? `<p class="muted small">Còn ${rows.length - (o.maxList || 4)} bản ghi cũ hơn (xóa bớt ở Cài đặt → Dữ liệu nếu cần).</p>` : ""}` : ""}
    </div>`;
  }

  async function act(a, id) {
    if (busy) return;
    try {
      if (a === "start") {
        busy = true;
        stopPlayback(); window.speechSynthesis?.cancel();
        rec = await createRecorder();
        rec.start();
        timer = setInterval(() => { const t = el.querySelector("[data-r-time]"); if (t && rec) t.textContent = fmtSec(rec.elapsed()); }, 250);
      } else if (a === "pause") rec.pause();
      else if (a === "resume") rec.resume();
      else if (a === "cancel") { rec.cancel(); rec = null; clearInterval(timer); }
      else if (a === "stop") {
        busy = true;
        const r = await rec.stop(); rec = null; clearInterval(timer);
        if (!r || r.dur < 300) toast("Bản ghi quá ngắn hoặc không có âm thanh — chưa lưu", "error");
        else { const row = await saveRecording(o.refId, o.lang, r, o.mode || ""); rows.unshift(row); o.onSaved?.(row); }
      } else if (a === "play") { const r = rows.find((x) => x.id === id); if (r) await playBlob(r.blob); return; }
      else if (a === "ab") {
        const r = rows.find((x) => x.id === id); if (!r) return;
        await o.playOriginal();
        await new Promise((res) => setTimeout(res, 350));
        await playBlob(r.blob);
        return;
      } else if (a === "del") {
        if (!(await confirmDialog("Xóa bản ghi?", "Bản ghi âm này sẽ bị xóa khỏi thiết bị.", { ok: "Xóa", danger: true }))) return;
        await deleteRecording(id); rows = rows.filter((x) => x.id !== id);
      }
    } catch (e) {
      rec = null; clearInterval(timer);
      toast(e.name === "Unsupported" ? e.message : micErrorText(e), "error", 7000);
    } finally { busy = false; draw(); }
  }
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-r]"); if (b) act(b.dataset.r, b.dataset.id); });
  load();
  return {
    get recording() { return !!rec; },
    toggle() { return act(rec ? "stop" : "start"); },
    async destroy() { dead = true; clearInterval(timer); if (rec) { const r = await rec.stop().catch(() => null); rec = null; if (r && r.dur >= 300) await saveRecording(o.refId, o.lang, r, o.mode || ""); } stopPlayback(); },
    reload: load,
  };
}
