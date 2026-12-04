// Cài đặt + quản lý dữ liệu (sao lưu, nhập, chuyển từ trang cũ, xóa).
import { getSettings, setSetting } from "../core/settings.js";
import * as backup from "../core/backup.js";
import * as migrate from "../core/migrate.js";
import * as db from "../core/db.js";
import * as disk from "../core/localserver.js";
import { voiceList, onVoices, speak, accentOf, installTip, ttsSupported } from "../core/audio.js";
import { fmtBytes, download, isoDate, esc } from "../core/util.js";
import { icon, toast, modal, confirmDialog, seg, onSeg } from "../ui/ui.js";
import { summaryText } from "./dashboard.js";

export async function render(root, ctx) {
  const s = await getSettings();
  const persist = await db.requestPersist();
  const mig = await migrate.status();
  const backups = (await db.getAll("backups")).sort((a, b) => b.at - a.at);
  const lastExport = await db.kvGet("lastExport", 0);
  const recs = await db.getAll("recordings");
  const recBytes = recs.reduce((a, r) => a + (r.size || 0), 0);
  const srv = await disk.status();
  let diskFiles = [], diskErr = "";
  if (srv) { try { diskFiles = (await disk.listFiles()).files; } catch (e) { diskErr = e.message; } }
  const diskAuto = await db.kvGet("meta:diskAuto", null), diskFull = await db.kvGet("meta:diskFull", null);
  const when = (m) => (m ? new Date(m.at).toLocaleString("vi-VN") : "chưa có");

  root.innerHTML = `
  <div class="page-head"><div><h1>Cài đặt</h1><p class="sub">Giao diện, giọng đọc, mục tiêu và dữ liệu của bạn</p></div></div>
  <div class="grid grid-2">
    <section class="card">
      <div class="card-title"><h2>Giao diện &amp; học tập</h2></div>
      <div class="set-row"><div class="sr-text"><b>Giao diện</b><span>Theo hệ thống, sáng hoặc tối</span></div>
        ${seg("theme", [["auto", "Tự động"], ["light", "Sáng"], ["dark", "Tối"]], s.theme)}</div>
      <div class="set-row"><div class="sr-text"><b>Ngôn ngữ giao diện</b><span>Hiện chỉ có tiếng Việt</span></div><span class="chip">Tiếng Việt</span></div>
      <div class="set-row"><div class="sr-text"><b>Mục tiêu mỗi ngày</b><span>Số lượt ôn/học</span></div>
        <select class="input" style="width:auto" data-set="dailyGoal">${[10, 20, 30, 50, 100].map((n) => `<option ${n === s.dailyGoal ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="set-row"><div class="sr-text"><b>Thời gian học mỗi ngày</b><span>Phút</span></div>
        <select class="input" style="width:auto" data-set="dailyMinutes">${[5, 10, 15, 20, 30, 45, 60].map((n) => `<option ${n === s.dailyMinutes ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="set-row"><div class="sr-text"><b>Hiện pinyin</b><span>Tiếng Trung</span></div>${sw("showPinyin", s.showPinyin)}</div>
      <div class="set-row"><div class="sr-text"><b>Hiện IPA</b><span>Tiếng Anh</span></div>${sw("showIPA", s.showIPA)}</div>
      <div class="set-row"><div class="sr-text"><b>Âm báo đúng/sai</b><span>Điện thoại rung khi sai (nếu hỗ trợ)</span></div>${sw("sound", s.sound)}</div>
    </section>

    <section class="card">
      <div class="card-title"><h2>Giọng đọc</h2></div>
      ${ttsSupported() ? `<p class="muted" style="font-size:13.5px">Dùng giọng có sẵn trên thiết bị (giọng máy, không phải người bản ngữ).</p>
      ${["zh", "en"].map((l) => `<div class="set-row"><div class="sr-text"><b>${l === "zh" ? "Tiếng Trung" : "Tiếng Anh"}</b><span data-voice-note="${l}"></span></div>
        <div class="btn-row"><select class="input" style="width:auto;max-width:230px" data-voice="${l}"></select>
        <button class="icon-btn" data-test="${l}" aria-label="Nghe thử">${icon("volume")}</button></div></div>
        <div class="set-row"><div class="sr-text"><b>Tốc độ mặc định</b><span data-rate-val="${l}">${s.rate[l]}×</span></div>
        <input type="range" min="0.5" max="1.3" step="0.05" value="${s.rate[l]}" data-rate="${l}" aria-label="Tốc độ đọc"></div>`).join("")}
      <details style="margin-top:10px"><summary class="muted" style="cursor:pointer;font-size:13.5px">Cách cài giọng tốt hơn</summary><p style="font-size:13.5px;margin-top:8px">${esc(installTip())}</p></details>`
      : `<p>Trình duyệt này không hỗ trợ đọc thành tiếng.</p>`}
    </section>
  </div>

  <section class="card" style="margin-top:14px">
    <div class="card-title"><h2>Dữ liệu &amp; sao lưu</h2></div>
    <div class="set-row"><div class="sr-text"><b>Lưu trữ bền vững</b><span>${persist.supported ? (persist.persisted ? "Trình duyệt đã cho phép giữ dữ liệu lâu dài." : "Chưa được cấp — dữ liệu vẫn được giữ khi tắt trình duyệt/máy, nhưng trình duyệt có thể dọn khi ổ đĩa gần đầy. Mục “Sao lưu trên ổ đĩa” bên dưới bảo vệ trường hợp này.") : "Trình duyệt không cho biết."}${persist.usage != null ? ` Đang dùng ${fmtBytes(persist.usage)}.` : ""}</span></div>
      <span class="chip ${persist.persisted ? "chip-ok" : "chip-warn"}">${persist.persisted ? "Bền vững" : "Có thể bị xóa"}</span></div>
    <div class="set-row"><div class="sr-text"><b>Xuất bản sao lưu</b><span>File JSON chứa toàn bộ tiến độ, từ/câu tự thêm, cài đặt. ${lastExport ? "Lần gần nhất: " + new Date(lastExport).toLocaleString("vi-VN") : "Chưa xuất lần nào."}</span></div>
      <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="export">${icon("download")} Xuất file</button>
      <button class="btn btn-ghost btn-sm" data-act="export-rec">Kèm ghi âm</button></div></div>
    <div class="set-row"><div class="sr-text"><b>Nhập bản sao lưu</b><span>Gộp (giữ bản ghi mới hơn) hoặc thay thế toàn bộ. Luôn tự sao lưu trước khi nhập.</span></div>
      <label class="btn btn-ghost btn-sm">${icon("upload")} Chọn file<input type="file" accept="application/json,.json" hidden data-act="import"></label></div>
    <div class="set-row"><div class="sr-text"><b>Dữ liệu trang cũ</b><span>${mig.raw ? summaryText(migrate.summarize(mig.raw)) + "." : "Không tìm thấy dữ liệu trang cũ trên trình duyệt này."}
      ${mig.meta ? ` Đã chuyển lúc ${new Date(mig.meta.at).toLocaleString("vi-VN")}${mig.changed ? " — trang cũ đã có thay đổi sau đó." : "."}` : ""}
      Trang cũ và ứng dụng mới cùng địa chỉ nên đọc được của nhau; ứng dụng mới <b>chỉ đọc</b>, không sửa dữ liệu trang cũ.</span></div>
      <button class="btn btn-ghost btn-sm" data-act="migrate" ${mig.raw ? "" : "disabled"}>${icon("refresh")} ${mig.meta ? "Chuyển lại" : "Sao lưu & chuyển"}</button></div>
    <div class="set-row"><div class="sr-text"><b>Bản sao lưu nội bộ</b><span>Tự tạo trước khi chuyển/nhập/xóa. Có thể tải về.</span>
      ${backups.length ? `<div class="list" style="margin-top:6px">${backups.map((b) => `<div class="list-row"><div class="lr-main"><div class="lr-title" style="font-size:14px">${esc(b.reason || b.type)}</div><div class="lr-sub">${new Date(b.at).toLocaleString("vi-VN")}</div></div>
        <button class="btn btn-ghost btn-sm" data-dl="${esc(b.id)}">${icon("download")}</button></div>`).join("")}</div>` : `<div class="muted" style="font-size:13px;margin-top:4px">Chưa có.</div>`}</div></div>
    <div class="set-row"><div class="sr-text"><b>Bản ghi âm</b><span>${recs.length ? `${recs.length} bản ghi · ${fmtBytes(recBytes)} (Trung: ${recs.filter((r) => r.lang === "zh").length}, Anh: ${recs.filter((r) => r.lang === "en").length}). Bản ghi chỉ nằm trên máy này — muốn giữ, hãy “Xuất file → Kèm ghi âm”.` : "Chưa có bản ghi âm nào."}</span></div>
      <button class="btn btn-ghost btn-sm" data-act="del-recs" ${recs.length ? "" : "disabled"}>${icon("trash")} Xóa tất cả</button></div>
    <div class="set-row"><div class="sr-text"><b>Xóa dữ liệu ứng dụng mới</b><span>Xóa tiến độ trong ứng dụng mới (có xác nhận, tự sao lưu trước). Không ảnh hưởng trang cũ.</span></div>
      <button class="btn btn-ghost btn-sm" style="color:var(--bad)" data-act="wipe">${icon("trash")} Xóa…</button></div>
  </section>
  <section class="card" style="margin-top:14px" id="disk">
    <div class="card-title"><h2>Sao lưu trên ổ đĩa</h2>${srv ? `<span class="chip chip-ok">Đang bật</span>` : `<span class="chip chip-warn">Chưa bật</span>`}</div>
    ${srv ? `
    <p class="muted" style="font-size:13.5px">Bản sao lưu được ghi ra thư mục trên máy, <b>độc lập với trình duyệt</b> — còn nguyên dù xóa dữ liệu duyệt web. Chép một file sang máy kia rồi bấm “Khôi phục” để chuyển dữ liệu.</p>
    <div class="set-row"><div class="sr-text"><b>Thư mục</b><span class="mono" style="word-break:break-all">${esc(srv.dataDir)}</span></div>
      <button class="btn btn-ghost btn-sm" data-act="open-folder">${icon("file")} Mở thư mục</button></div>
    <div class="set-row"><div class="sr-text"><b>Tự động</b><span>Khi mở ứng dụng và mỗi 10 phút nếu có thay đổi, mỗi ngày một file (không gồm ghi âm). Lần gần nhất: ${esc(when(diskAuto))}.</span></div>
      <button class="btn btn-ghost btn-sm" data-act="disk-auto">${icon("refresh")} Lưu ngay</button></div>
    <div class="set-row"><div class="sr-text"><b>Bản đầy đủ</b><span>Gồm cả bản ghi âm — dùng để chuyển máy hoặc cất giữ. Không bao giờ bị ghi đè. Lần gần nhất: ${esc(when(diskFull))}.</span></div>
      <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="disk-full-rec">${icon("download")} Sao lưu kèm ghi âm</button>
      <button class="btn btn-ghost btn-sm" data-act="disk-full">Không kèm ghi âm</button></div></div>
    <div class="set-row" style="display:block"><div class="sr-text"><b>Các bản trên ổ đĩa</b><span>Khôi phục luôn hỏi Gộp hay Thay thế, và tự tạo bản sao lưu nội bộ trước.</span></div>
      ${diskErr ? `<p class="muted">Không đọc được thư mục: ${esc(diskErr)}</p>` : diskFiles.length ? `<div class="list" style="margin-top:6px">${diskFiles.slice(0, 15).map((f) => `<div class="list-row"><div class="lr-main"><div class="lr-title" style="font-size:14px">${esc(f.name)}</div><div class="lr-sub">${f.kind === "tu-dong" ? "Tự động" : "Đầy đủ"} · ${new Date(f.mtime).toLocaleString("vi-VN")} · ${fmtBytes(f.size)}</div></div>
        <button class="btn btn-ghost btn-sm" data-restore="${esc(f.kind)}/${esc(f.name)}">${icon("upload")} Khôi phục</button></div>`).join("")}</div>${diskFiles.length > 15 ? `<p class="muted" style="font-size:13px;margin-top:6px">Còn ${diskFiles.length - 15} bản cũ hơn trong thư mục.</p>` : ""}` : `<div class="muted" style="font-size:13px;margin-top:4px">Chưa có bản nào.</div>`}</div>`
    : `<p style="font-size:14px">Ứng dụng đang mở <b>không qua máy chủ cục bộ</b> nên chưa ghi được bản sao lưu ra ổ đĩa. Hãy mở bằng <b>START-WINDOWS.bat</b> (Windows) hoặc <b>START-MAC.command</b> (macOS) — địa chỉ <span class="mono">http://localhost:8790/app/</span>. Trong lúc này vẫn có thể dùng “Xuất file” ở trên.</p>`}
  </section>

  <section class="card" style="margin-top:14px">
    <div class="card-title"><h2>Tình trạng tính năng</h2></div>
    <table class="feature-table"><thead><tr><th>Tính năng</th><th>Tình trạng</th></tr></thead><tbody>
      <tr><td>Từ vựng, ôn tập SRS, thống kê, sao lưu</td><td><span class="chip chip-ok">Hoạt động</span> chạy hoàn toàn trên máy</td></tr>
      <tr><td>Phát âm</td><td><span class="chip chip-ok">Hoạt động</span> giọng máy của thiết bị, không phải audio người thật</td></tr>
      <tr><td>Luyện câu, Luyện nghe, Shadowing Studio</td><td><span class="chip chip-ok">Hoạt động</span> câu mẫu là giọng máy; ghi âm lưu trên máy</td></tr>
      <tr><td>YouTube Shadowing</td><td><span class="chip chip-ok">Hoạt động</span> cần mạng; transcript do bạn dán/tải lên — ứng dụng không tự lấy phụ đề YouTube</td></tr>
      <tr><td>Dịch transcript tự động</td><td><span class="chip">Cần API</span> dịch vụ dịch/LLM có trả phí, chưa cấu hình — hiện nhập bản dịch bằng file SRT/VTT hoặc gõ tay</td></tr>
      <tr><td>Viết chữ Hán theo nét</td><td><span class="chip">Hoãn</span> theo kế hoạch</td></tr>
      <tr><td>Chấm điểm phát âm/thanh điệu</td><td><span class="chip">Cần API</span> chưa tích hợp — ứng dụng không tự tạo điểm</td></tr>
      <tr><td>Chuyển dữ liệu giữa các máy</td><td><span class="chip">Thủ công</span> không tự đồng bộ — chép file từ “Sao lưu trên ổ đĩa” sang máy kia rồi Khôi phục (Gộp)</td></tr>
    </tbody></table>
  </section>`;

  // --- Giao diện & học tập ---
  onSeg(root, "theme", (v) => setSetting("theme", v));
  root.querySelectorAll("[data-set]").forEach((el) => el.addEventListener("change", () => { setSetting(el.dataset.set, +el.value); toast("Đã lưu", "success", 1500); }));
  root.querySelectorAll("[data-sw]").forEach((el) => el.addEventListener("change", () => setSetting(el.dataset.sw, el.checked)));

  // --- Giọng đọc ---
  const fillVoices = () => {
    for (const l of ["zh", "en"]) {
      const sel = root.querySelector(`[data-voice="${l}"]`); if (!sel) continue;
      const list = voiceList(l);
      sel.innerHTML = `<option value="">Tự chọn giọng tốt nhất</option>` + list.map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === s.voice[l] ? "selected" : ""}>${esc(v.name)} · ${esc(accentOf(v))}</option>`).join("");
      root.querySelector(`[data-voice-note="${l}"]`).textContent = list.length ? `${list.length} giọng trên máy này` : "Máy chưa có giọng cho ngôn ngữ này";
    }
  };
  fillVoices();
  const off = onVoices(fillVoices);
  root.querySelectorAll("[data-voice]").forEach((el) => el.addEventListener("change", () => setSetting("voice." + el.dataset.voice, el.value)));
  root.querySelectorAll("[data-rate]").forEach((el) => el.addEventListener("input", () => {
    root.querySelector(`[data-rate-val="${el.dataset.rate}"]`).textContent = el.value + "×";
    setSetting("rate." + el.dataset.rate, +el.value);
  }));
  root.querySelectorAll("[data-test]").forEach((el) => el.addEventListener("click", () =>
    speak(el.dataset.test === "zh" ? "你好，我们一起学习中文吧。" : "Hello, let's practice English together.", el.dataset.test).catch((e) => toast(e.message, "error"))));

  // --- Dữ liệu ---
  const act = (name, fn) => root.querySelector(`[data-act="${name}"]`)?.addEventListener(name === "import" ? "change" : "click", fn);
  act("export", () => doExport(false));
  act("del-recs", async () => {
    if (!(await confirmDialog("Xóa tất cả bản ghi âm?", `${recs.length} bản ghi (${fmtBytes(recBytes)}) sẽ bị xóa vĩnh viễn khỏi thiết bị. Nên xuất file kèm ghi âm trước nếu muốn giữ.`, { ok: "Xóa", danger: true }))) return;
    await db.clear("recordings"); toast("Đã xóa bản ghi âm", "success"); ctx.navigate("#/settings");
  });
  act("export-rec", () => doExport(true));
  async function doExport(withRecordings) {
    try { const r = await backup.exportFile({ withRecordings }); toast(`Đã xuất ${fmtBytes(r.bytes)}`, "success"); }
    catch (e) { toast("Xuất thất bại: " + e.message, "error"); }
  }
  act("import", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    let obj;
    try { obj = JSON.parse(await f.text()); } catch { toast("File không phải JSON hợp lệ", "error"); return; }
    await importFlow(obj);
  });
  async function importFlow(obj, source = "") {
    const errs = backup.validate(obj);
    if (errs.length) { toast(errs.join(" "), "error", 6000); return; }
    const counts = Object.entries(obj.stores).map(([k, v]) => `${k}: ${v.length}`).join(" · ");
    const mode = await modal({ title: "Nhập bản sao lưu", body: `${source ? `<p class="mono" style="font-size:13px;word-break:break-all">${esc(source)}</p>` : ""}<p>File tạo lúc <b>${esc(new Date(obj.exportedAt).toLocaleString("vi-VN"))}</b>.</p><p class="muted" style="font-size:13px">${esc(counts)}</p>
      <p><b>Gộp</b> (nên dùng): giữ bản ghi mới hơn ở mỗi mục, không mất gì đang có. <b>Thay thế</b>: xóa dữ liệu hiện tại rồi nạp file. Cả hai đều tự sao lưu dữ liệu hiện tại trước.</p>`,
      actions: [{ label: "Hủy", value: null }, { label: "Thay thế", kind: "danger", value: "replace" }, { label: "Gộp", kind: "primary", value: "merge" }] });
    if (!mode) return;
    if (mode === "replace" && !(await confirmDialog("Thay thế toàn bộ?", "Dữ liệu hiện tại sẽ được thay bằng file. Một bản sao lưu nội bộ được tạo trước.", { ok: "Thay thế", danger: true }))) return;
    try { const r = await backup.importData(obj, mode); toast(`Đã nhập: ${Object.values(r).reduce((a, b) => a + b, 0)} bản ghi`, "success"); ctx.navigate("#/settings"); }
    catch (err) { toast("Nhập thất bại: " + err.message, "error", 6000); }
  }
  // --- Sao lưu trên ổ đĩa (máy chủ cục bộ) ---
  act("open-folder", () => disk.openFolder().catch((e) => toast(e.message, "error")));
  const diskSave = (kind, withRecordings) => async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const r = await disk.saveToDisk(kind, { withRecordings });
      toast(`Đã lưu ${r.name} (${fmtBytes(r.size)})`, "success", 5000);
      if (r.note) toast(r.note, "info", 8000);
      ctx.navigate("#/settings");
    } catch (err) { toast("Không lưu được: " + err.message, "error", 6000); b.disabled = false; }
  };
  act("disk-auto", diskSave("tu-dong", false));
  act("disk-full", diskSave("day-du", false));
  act("disk-full-rec", diskSave("day-du", true));
  root.querySelectorAll("[data-restore]").forEach((el) => el.addEventListener("click", async () => {
    const [kind, name] = el.dataset.restore.split("/");
    let obj;
    try { obj = await disk.loadFile(kind, name); } catch (e) { toast("Không đọc được file: " + e.message, "error"); return; }
    await importFlow(obj, name);
  }));
  act("migrate", async () => { if (await runMigrationFlow(mig.raw)) ctx.navigate("#/settings"); });
  root.querySelectorAll("[data-dl]").forEach((el) => el.addEventListener("click", async () => {
    const b = await db.get("backups", el.dataset.dl);
    if (b) download(`sao-luu-${b.type}-${isoDate(new Date(b.at))}.json`, JSON.stringify(b));
  }));
  act("wipe", async () => {
    const typed = await modal({ title: "Xóa dữ liệu ứng dụng mới", body: `<p>Toàn bộ tiến độ, từ/câu tự thêm, nhật ký và cài đặt <b>trong ứng dụng mới</b> sẽ bị xóa. Dữ liệu trang cũ không bị ảnh hưởng. Bản ghi âm được giữ lại (xóa riêng ở mục “Bản ghi âm”). Một bản sao lưu nội bộ sẽ được tạo trước.</p>
      <label class="field" style="margin-top:12px"><span>Gõ <b>XOA</b> để xác nhận</span><input class="input" name="c" autocomplete="off"></label>`,
      actions: [{ label: "Hủy", value: null }, { label: "Xóa", kind: "danger", value: (d) => d.querySelector("[name=c]").value.trim(), validate: (d) => d.querySelector("[name=c]").value.trim().toUpperCase() === "XOA" }] });
    if (!typed) return;
    await backup.wipeAll();
    toast("Đã xóa. Có thể khôi phục từ bản sao lưu nội bộ.", "success");
    ctx.navigate("#/settings");
  });
  return () => off();
}

const sw = (k, on) => `<label class="switch"><input type="checkbox" data-sw="${k}" ${on ? "checked" : ""} aria-label="${k}"><i></i></label>`;

// Luồng chuyển dữ liệu trang cũ: xem trước → sao lưu nguyên văn (tải file) → chuyển → báo kết quả
export async function runMigrationFlow(raw) {
  if (!raw) return false;
  const sum = migrate.summarize(raw);
  const go = await modal({
    title: "Chuyển dữ liệu từ trang cũ",
    body: `<p>${esc(summaryText(sum))}.</p>
      <ol style="padding-left:20px;margin:12px 0 0;display:grid;gap:6px;font-size:14px">
        <li>Lưu <b>nguyên văn</b> ${sum.keys.length} khóa dữ liệu cũ thành bản sao lưu (trong ứng dụng + tải file về máy).</li>
        <li>Chuyển tiến độ sang ứng dụng mới. Mục nào đã có tiến độ mới hơn ở đây thì giữ nguyên.</li>
        <li>Trang cũ <b>không bị sửa hay xóa</b> — vẫn dùng được như trước.</li>
      </ol>
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" name="dl" checked> Tải file sao lưu dữ liệu cũ về máy</label>`,
    actions: [{ label: "Để sau", value: null }, { label: "Sao lưu & chuyển", kind: "primary", value: (d) => ({ dl: d.querySelector("[name=dl]").checked }) }],
  });
  if (!go) return false;
  try {
    if (go.dl) download(`du-lieu-trang-cu-${isoDate()}.json`, JSON.stringify({ format: "hoctu-legacy-localStorage", exportedAt: new Date().toISOString(), data: raw }, null, 1));
    const r = await migrate.migrate(raw);
    await modal({ title: "Đã chuyển xong", body: `<p>Tạo mới <b>${r.created}</b> bản ghi tiến độ, cập nhật <b>${r.merged}</b>, giữ nguyên <b>${r.keptNewer}</b> (đã có tiến độ mới hơn).</p>
      ${r.unmatched ? `<p class="muted" style="font-size:13px">${r.unmatched} mục không khớp với dữ liệu hiện tại (có thể đã bị bỏ khỏi bộ từ): ${esc(r.unmatchedSample.join(", "))}${r.unmatched > 20 ? "…" : ""}</p>` : ""}
      <p class="muted" style="font-size:13px">Bản sao lưu nguyên văn: “${esc(r.snapshotId)}” trong Cài đặt → Bản sao lưu nội bộ.</p>` });
    return true;
  } catch (e) {
    console.error(e);
    toast("Chuyển dữ liệu thất bại: " + e.message + " — dữ liệu cũ không bị thay đổi.", "error", 7000);
    return false;
  }
}
