// YouTube Shadowing: dán link → trình phát nhúng chính thức; transcript do bạn cung cấp (dán từ YouTube, file SRT/VTT, văn bản thường);
// đồng bộ & highlight câu, chạm để nhảy, lặp câu / lặp đoạn A–B, sửa mốc thời gian, tách từ + pinyin + tra nghĩa, bản dịch, ghi âm từng câu, tiến độ theo video.
// KHÔNG tự lấy phụ đề từ YouTube và KHÔNG tải video: YouTube không cung cấp cách hợp lệ cho việc này khi không có quyền của chủ video.
import * as yt from "../core/youtube.js";
import * as lm from "../core/localmedia.js";
import * as disk from "../core/localserver.js";
import { parseAny, parseCues, parsePlain, attachTranslation, activeIndex, fmtTime, parseTime, toSRT, fillEnds } from "../core/transcript.js";
import { pinyinLine } from "../core/sentence.js";
import { getItems } from "../core/content.js";
import { patch, progressMap, bumpDay } from "../core/progress.js";
import * as activity from "../core/activity.js";
import * as db from "../core/db.js";
import { releaseMic } from "../core/recorder.js";
import { download, isoDate, fmtNum, fmtBytes } from "../core/util.js";
import { mountRecBox } from "../ui/recbox.js";
import { $, $$, icon, esc, toast, modal, confirmDialog, empty, loading, pinyinHtml, seg, onSeg } from "../ui/ui.js";

export async function render(root, ctx) {
  const vid = ctx.params[0];
  return vid ? player(root, ctx, vid) : library(root, ctx);
}

// ======================= Danh sách video =======================
async function library(root, ctx) {
  const lang = ctx.lang;
  const vids = await yt.listVideos(lang);
  const srv = await disk.status();
  const L = lang === "zh" ? "tiếng Trung" : "tiếng Anh";
  root.innerHTML = `<div class="page-head"><div><h1>YouTube Shadowing</h1><p class="sub">Video ${L} của bạn · lưu riêng theo ngôn ngữ</p></div></div>
    <section class="card"><h2 class="card-title">Video trên máy · tự tạo phụ đề</h2>
      ${srv ? `<label class="yt-drop" data-drop><input type="file" accept="video/*,audio/*,.mkv,.m4a,.flac" hidden data-upfile>${icon("upload")}
        <b>Chọn hoặc kéo thả file video / âm thanh vào đây</b>
        <span class="muted small">MP4, MOV, WEBM, MP3, M4A, WAV… File được chép vào thư mục dữ liệu trên máy; máy tự nghe và tạo phụ đề ${L} có thời gian từng câu.</span></label>
        <div class="asr-prog" data-up hidden><div class="bar"><i style="width:0%"></i></div><p class="small" data-upmsg></p></div>`
      : `<p class="muted small">Tính năng này cần mở ứng dụng bằng <b>START-MAC.command</b> hoặc <b>START-WINDOWS.bat</b>.</p>`}
    </section>
    <section class="card"><h2 class="card-title">Thêm video YouTube</h2>
      <form class="yt-add" data-add><input class="input" name="url" inputmode="url" autocomplete="off" placeholder="Dán link YouTube (youtube.com/watch?v=…, youtu.be/…, shorts/…)" aria-label="Link YouTube">
        <button class="btn btn-primary">${icon("plus")} Thêm</button></form>
      <p class="field-err" data-err></p>
      <details class="yt-help"><summary>Phụ đề / transcript lấy từ đâu?</summary>
        <p>Ứng dụng <b>không tự tải phụ đề từ YouTube</b>: YouTube chỉ cho chủ video tải phụ đề qua API chính thức, các cách lấy khác vi phạm điều khoản. Sau khi thêm video, bạn có thể:</p>
        <ol><li><b>Dán transcript</b>: trên YouTube (máy tính) bấm <i>…Thêm → Hiện bản chép lời</i>, bôi đen toàn bộ rồi dán vào ứng dụng — giữ được mốc thời gian.</li>
          <li><b>Tải file .srt / .vtt</b> bạn có (tự làm, từ nguồn được phép).</li>
          <li><b>Dán văn bản không có thời gian</b> rồi bấm “Đánh dấu” khi nghe từng câu để gắn thời gian.</li>
          <li>Bật <b>phụ đề của YouTube</b> ngay trong khung video (nếu video có) — chỉ để xem, ứng dụng không đọc được chữ đó.</li></ol></details>
    </section>
    <section class="card"><h2 class="card-title">Video đã lưu</h2>
      ${vids.length ? `<div class="yt-list">${vids.map((v) => {
        const done = Object.keys(v.practiced || {}).length, n = v.lineCount || 0;
        return `<a class="yt-item" href="#/youtube/${v.vid}">${v.source === "file" ? `<span class="yt-thumb-file">${icon("video")}</span>` : `<img loading="lazy" src="${yt.thumbUrl(v.vid)}" alt="" width="160" height="90" onerror="this.style.visibility='hidden'">`}
          <div><b>${esc(v.title || "Video " + v.vid)}</b>
            <span class="muted small">${n ? `${done}/${n} câu đã luyện` : "Chưa có transcript"} · mở lần cuối ${new Date(v.updatedAt).toLocaleDateString("vi-VN")}</span>
            ${n ? `<div class="bar"><i style="width:${Math.round((done / n) * 100)}%"></i></div>` : ""}</div></a>`;
      }).join("")}</div>` : empty("Chưa có video nào", "Dán link YouTube ở trên để bắt đầu.", "", "video")}
    </section>`;
  // ---- tải file từ máy ----
  const drop = $("[data-drop]", root);
  async function take(f) {
    if (!f) return;
    const box = $("[data-up]", root); box.hidden = false;
    const show = (pct, msg) => { $(".bar i", box).style.width = pct + "%"; $("[data-upmsg]", box).textContent = msg; };
    try {
      show(0, `Đang chép “${f.name}” (${fmtBytes(f.size)})…`);
      const meta = await lm.upload(f, (r) => show(Math.round(r * 100), `Đang chép “${f.name}” — ${Math.round(r * 100)}%`));
      await yt.addVideo(lang, meta.id, meta.name.replace(/\.[^.]+$/, ""), { source: "file", file: meta.id });
      ctx.navigate(`#/youtube/${meta.id}`);
    } catch (e) { show(0, e.message); toast(e.message, "error", 6000); }
  }
  if (drop) {
    $("[data-upfile]", drop).addEventListener("change", (e) => take(e.target.files[0]));
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files[0]); });
  }
  $("[data-add]", root).addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = e.target.url.value;
    const id = yt.parseVideoId(url);
    if (!id) { $("[data-err]", root).textContent = "Không nhận ra link YouTube. Ví dụ hợp lệ: https://www.youtube.com/watch?v=XXXXXXXXXXX hoặc https://youtu.be/XXXXXXXXXXX"; return; }
    const { existed } = await yt.addVideo(lang, id);
    if (existed) toast("Video này đã có trong danh sách", "info");
    const t = yt.startOf(url);
    ctx.navigate(`#/youtube/${id}${t ? "?t=" + t : ""}`);
  });
}

// ======================= Trình phát + transcript =======================
async function player(root, ctx, vid) {
  const lang = ctx.lang;
  let video = await yt.getVideo(lang, vid);
  if (!video) video = (await yt.addVideo(lang, vid, "", yt.isFileVid(vid) ? { source: "file", file: vid } : {})).video;
  const isFile = video.source === "file";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let tr = await yt.getTranscript(lang, vid);
  let lines = tr?.lines || [];
  const prefs = { auto: true, py: true, tr: true, rate: "1", cc: false, ...(await db.kvGet("ytPrefs:" + lang, {})) };
  const savePrefs = () => db.kvSet("ytPrefs:" + lang, prefs);
  let P = null, ready = false, timer = null, cur = -1, loop = null /* {a,b} chỉ số dòng */, userScrollAt = 0, timing = null, openRec = null, dead = false, segPlay = null;
  activity.start(lang, "shadow");

  // tính 1 lượt "video" mỗi ngày cho thống kê
  const dayKey = `ytDay:${isoDate()}:${video.id}`;
  if (!(await db.kvGet(dayKey, false))) { await db.kvSet(dayKey, true); bumpDay(lang, { videos: 1 }); }

  root.innerHTML = `<div class="yt-page">
    <div class="yt-left">
      <div class="yt-head"><a class="icon-btn" href="#/youtube" aria-label="Danh sách video">${icon("left")}</a><h1 data-title>${esc(video.title || "Đang tải…")}</h1>
        ${isFile ? "" : `<a class="icon-btn" href="${yt.watchUrl(vid)}" target="_blank" rel="noopener" title="Mở trên YouTube" aria-label="Mở trên YouTube">${icon("link")}</a>`}</div>
      <div class="yt-frame"><div id="ytPlayer"></div><div class="yt-msg" data-msg>${loading(isFile ? "Đang mở video…" : "Đang tải trình phát YouTube…")}</div></div>
      <div class="yt-bar">
        <button type="button" class="btn btn-ghost btn-sm" data-act="back5" title="Lùi 3 giây">−3s</button>
        <button type="button" class="btn btn-soft btn-sm" data-act="replay" title="Phát lại câu hiện tại">${icon("repeat")}<span class="lbl"> Câu này</span></button>
        <button type="button" class="btn btn-ghost btn-sm${loop ? " on" : ""}" data-act="loop" aria-pressed="false" title="Lặp câu hiện tại">${icon("loop")}<span class="lbl"> Lặp câu</span></button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="ab" title="Lặp đoạn: chọn câu đầu rồi câu cuối">A–B</button>
        <span class="grow"></span>
        ${seg("rate", [["0.5", "0,5×"], ["0.75", "0,75×"], ["1", "1×"]], prefs.rate)}
      </div>
      <p class="yt-loopinfo" data-loopinfo hidden></p>
    </div>
    <div class="yt-right card">
      <div class="yt-tools">
        <button type="button" class="icon-btn tg" data-tg="auto" aria-pressed="${prefs.auto}">${icon(prefs.auto ? "eye" : "eyeOff")}<span>Tự cuộn</span></button>
        ${lang === "zh" ? `<button type="button" class="icon-btn tg" data-tg="py" aria-pressed="${prefs.py}">${icon(prefs.py ? "eye" : "eyeOff")}<span>Pinyin</span></button>` : ""}
        <button type="button" class="icon-btn tg" data-tg="tr" aria-pressed="${prefs.tr}">${icon(prefs.tr ? "eye" : "eyeOff")}<span>Dịch</span></button>
        ${isFile ? "" : `<button type="button" class="icon-btn tg" data-tg="cc" aria-pressed="${prefs.cc}" title="Phụ đề của YouTube trong khung video (nếu video có)">${icon(prefs.cc ? "eye" : "eyeOff")}<span>CC</span></button>`}
        <span class="grow"></span>
        <button type="button" class="icon-btn" data-act="menu" aria-label="Thao tác transcript" title="Thao tác transcript">${icon("more")}</button>
      </div>
      <div class="yt-prog" data-prog></div>
      <div class="yt-lines" data-lines></div>
    </div></div>`;
  const linesEl = $("[data-lines]", root);
  linesEl.classList.toggle("no-py", !prefs.py); linesEl.classList.toggle("no-tr", !prefs.tr);

  // ---------- Từ điển để tra từ ----------
  let dict = null;
  const getDict = async () => {
    if (dict) return dict;
    const ws = await getItems(lang, "word");
    dict = new Map();
    for (const w of ws) { const k = lang === "zh" ? w.word : w.word.toLowerCase(); if (!dict.has(k)) dict.set(k, w); }
    return dict;
  };
  const segmenter = lang === "zh" && "Segmenter" in Intl ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
  function wordsHtml(text) {
    if (lang === "zh") {
      const parts = segmenter ? [...segmenter.segment(text)].map((s) => ({ t: s.segment, w: s.isWordLike })) : [...text].map((c) => ({ t: c, w: /\p{Script=Han}/u.test(c) }));
      return parts.map((p) => p.w ? `<span class="yw" data-w="${esc(p.t)}">${esc(p.t)}</span>` : esc(p.t)).join("");
    }
    return text.split(/(\s+)/).map((p) => /\w/.test(p) ? `<span class="yw" data-w="${esc(p.replace(/^[^\w']+|[^\w']+$/g, ""))}">${esc(p)}</span>` : esc(p)).join("");
  }

  // ---------- Vẽ transcript ----------
  const recRef = (l) => `yt:${video.id}:${l.id}`;
  function progressLine() {
    const n = lines.length, done = lines.filter((l) => video.practiced?.[l.id]).length;
    $("[data-prog]", root).innerHTML = n ? `<span>${done}/${n} câu đã luyện</span><div class="bar"><i style="width:${n ? Math.round(done / n * 100) : 0}%"></i></div>` : "";
  }
  async function drawLines() {
    progressLine();
    if (timing) return drawTiming();
    if (!lines.length) { linesEl.innerHTML = importPanel(); bindImport(); return; }
    const untimed = lines.filter((l) => l.start == null).length;
    linesEl.innerHTML = (untimed ? `<div class="notice">${icon("info")}<div>${untimed} câu chưa có thời gian. <button class="btn btn-soft btn-sm" data-act="timing">Gắn thời gian khi nghe</button></div></div>` : "")
      + lines.map((l, i) => `<div class="yl${i === cur ? " on" : ""}${video.practiced?.[l.id] ? " done" : ""}${loop && i >= loop.a && i <= loop.b ? " inloop" : ""}" data-i="${i}">
        <button type="button" class="yl-time" data-act="seek" ${l.start == null ? "disabled" : ""}>${fmtTime(l.start)}</button>
        <div class="yl-body"><p class="yl-py" data-py></p><p class="yl-text ${lang}" lang="${lang === "zh" ? "zh-CN" : "en"}">${wordsHtml(l.text)}</p>${l.tr ? `<p class="yl-tr">${esc(l.tr)}</p>` : ""}</div>
        <div class="yl-act"><button type="button" class="icon-btn" data-act="rec" aria-label="Ghi âm câu này" title="Ghi âm câu này">${icon("mic")}</button>
          <button type="button" class="icon-btn" data-act="edit" aria-label="Sửa câu và thời gian" title="Sửa câu / thời gian">${icon("edit")}</button></div>
        <div class="yl-rec" data-rec hidden></div></div>`).join("");
    if (lang === "zh" && prefs.py) fillPinyin();
  }
  async function fillPinyin() {
    for (const el of $$(".yl", linesEl)) {
      const l = lines[+el.dataset.i]; if (!l) continue;
      if (l._py == null) l._py = await pinyinLine(l.text);
      if (dead) return;
      const p = $("[data-py]", el); if (p) p.innerHTML = pinyinHtml(l._py);
    }
  }
  function importPanel() {
    const tabs = [["paste", "Dán transcript"], ["file", "File SRT/VTT"], ["plain", "Văn bản không có thời gian"]];
    if (isFile) tabs.unshift(["auto", "Tự tạo phụ đề"]);
    return `<div class="yt-import"><h3>${isFile ? "Phụ đề cho video này" : "Thêm transcript cho video này"}</h3>
      ${isFile ? "" : `<p class="muted small">Ứng dụng không tự lấy phụ đề từ YouTube. Chọn một cách:</p>`}
      <div class="seg-tabs">${seg("imp", tabs, isFile ? "auto" : "paste")}</div>
      ${isFile ? `<div data-imp="auto"><p class="small muted">Máy tự nghe file và chép lời ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"} kèm thời gian từng câu. Âm thanh được xử lý ngay trên máy, không gửi đi đâu. Kết quả có thể sai vài chữ — bấm ✎ ở mỗi câu để sửa.</p>
        <label class="field"><span>Mức nhận dạng</span><select class="input" data-model>${lm.MODELS.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select></label>
        <button class="btn btn-primary" data-act="asr">${icon("refresh")} Tạo phụ đề</button>
        <div class="asr-prog" data-asr hidden><div class="bar"><i style="width:0%"></i></div><p class="small" data-asrmsg></p></div></div>` : ""}
      <div data-imp="paste" ${isFile ? "hidden" : ""}><p class="small muted">Trên YouTube (máy tính): bấm <b>…Thêm</b> dưới video → <b>Hiện bản chép lời</b> → bôi đen toàn bộ danh sách → sao chép → dán vào đây. Mỗi câu có mốc thời gian dạng <code>0:05</code>.</p>
        <textarea class="input" rows="8" data-paste placeholder="0:00&#10;大家好&#10;0:03&#10;今天我们学习…"></textarea>
        <button class="btn btn-primary" data-act="do-paste">Nhập transcript</button></div>
      <div data-imp="file" hidden><p class="small muted">Chọn file phụ đề <code>.srt</code> hoặc <code>.vtt</code> ngôn ngữ ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"}.</p>
        <input type="file" accept=".srt,.vtt,text/vtt,application/x-subrip,text/plain" data-file></div>
      <div data-imp="plain" hidden><p class="small muted">Mỗi dòng một câu. Sau đó bấm “Đánh dấu” lúc mỗi câu bắt đầu để gắn thời gian.</p>
        <textarea class="input" rows="8" data-plain></textarea>
        <button class="btn btn-primary" data-act="do-plain">Nhập và gắn thời gian</button></div>
      <p class="field-err" data-imperr></p></div>`;
  }
  function bindImport() {
    onSeg(linesEl, "imp", (v) => $$("[data-imp]", linesEl).forEach((x) => { x.hidden = x.dataset.imp !== v; }));
    $("[data-file]", linesEl)?.addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const text = await f.text();
      const { lines: ls } = parseAny(text, f.name);
      if (!ls.length || ls.every((l) => l.start == null)) { $("[data-imperr]", linesEl).textContent = "Không đọc được mốc thời gian trong file. Hãy kiểm tra đúng định dạng SRT/VTT."; return; }
      await setLines(ls, /\.vtt$/i.test(f.name) ? "vtt" : "srt");
    });
  }
  async function setLines(ls, format) {
    lines = ls; tr = await yt.saveTranscript(lang, vid, lines, format);
    video = await yt.getVideo(lang, vid);
    toast(`Đã nhập ${ls.length} câu`, "success");
    cur = -1; drawLines();
  }
  const persistLines = async () => { tr = await yt.saveTranscript(lang, vid, lines, tr?.format || "manual"); };

  // ---------- Gắn thời gian thủ công ----------
  function drawTiming() {
    const k = timing.k, l = lines[k];
    linesEl.innerHTML = `<div class="yt-timing"><h3>Gắn thời gian — câu ${k + 1}/${lines.length}</h3>
      <p class="muted small">Phát video, bấm <b>Đánh dấu</b> (hoặc phím Enter) đúng lúc câu dưới đây bắt đầu.</p>
      <p class="yl-text big ${lang}">${esc(l?.text || "")}</p>
      ${lines[k + 1] ? `<p class="muted small">Câu sau: ${esc(lines[k + 1].text)}</p>` : ""}
      <div class="btn-row"><button class="btn btn-primary" data-act="mark">${icon("flag")} Đánh dấu</button>
        <button class="btn btn-ghost" data-act="unmark" ${k ? "" : "disabled"}>Hoàn tác</button>
        <button class="btn btn-ghost" data-act="endtiming">Xong</button></div></div>`;
  }
  async function mark() {
    if (!ready) return toast("Trình phát chưa sẵn sàng", "error");
    const t = P.getCurrentTime();
    const l = lines[timing.k];
    l.start = Math.round(t * 10) / 10;
    if (timing.k > 0) lines[timing.k - 1].end = l.start;
    timing.k++;
    if (timing.k >= lines.length) { l.end = null; fillEnds(lines); await persistLines(); timing = null; toast("Đã gắn thời gian cho mọi câu", "success"); return drawLines(); }
    await persistLines();
    drawTiming();
  }

  // ---------- Trình phát ----------
  function makeFilePlayer() {
    const v = Object.assign(document.createElement("video"), { src: lm.mediaUrl(video.file), controls: true, playsInline: true, preload: "metadata" });
    v.style.cssText = "width:100%;height:100%;background:#000";
    $("#ytPlayer", root).append(v);
    P = {
      getCurrentTime: () => v.currentTime, seekTo: (t) => { v.currentTime = t; }, playVideo: () => v.play().catch(() => {}), pauseVideo: () => v.pause(),
      getPlayerState: () => (v.paused || v.ended ? 2 : 1), setPlaybackRate: (r) => { v.playbackRate = r; },
      destroy: () => { v.pause(); v.removeAttribute("src"); v.load(); },
    };
    v.addEventListener("loadedmetadata", () => {
      ready = true; $("[data-msg]", root).hidden = true; v.playbackRate = +prefs.rate;
      const start = +(ctx.query.get("t") || 0) || Math.max(0, Math.floor(video.lastPos || 0) - 2);
      if (start) v.currentTime = start;
    }, { once: true });
    v.addEventListener("error", () => {
      $("[data-msg]", root).hidden = false;
      $("[data-msg]", root).innerHTML = `<div class="state state-error">${icon("alert", "state-ic")}<p>Không mở được file video trên máy này. Nếu bạn vừa chuyển sang máy khác, hãy chép file vào thư mục <b>HocNgoaiNgu-DuLieu/video</b> (tên ${esc(video.file || "")}), hoặc thêm lại video. Cũng cần mở ứng dụng bằng file START.</p></div>`;
    });
    v.addEventListener("play", () => { root.dataset.busy = "1"; });
    ["pause", "ended"].forEach((ev) => v.addEventListener(ev, () => { delete root.dataset.busy; }));
    timer = setInterval(tick, 200);
  }
  // ---------- Tự tạo phụ đề (máy chủ cục bộ) ----------
  function asrShow(pct, msg) {
    const box = $("[data-asr]", linesEl); if (!box) return;
    box.hidden = false; $(".bar i", box).style.width = pct + "%"; $("[data-asrmsg]", box).textContent = msg;
  }
  async function pollJob() {
    while (!dead) {
      const st = await lm.jobStatus(video.file, lang);
      if (st.stage === "done") {
        const ls = fillEnds(parseCues(st.srt || ""));
        if (!ls.length) throw new Error("Không nhận ra lời nói nào trong file.");
        return setLines(ls, "asr");
      }
      if (st.stage === "error") throw new Error(st.msg);
      if (st.stage === "none") return;
      asrShow(st.stage === "run" ? Math.max(3, st.pct || 0) : 2, st.msg || "Đang xử lý…");
      await wait(1500);
    }
  }
  async function runAsr() {
    const model = $("[data-model]", linesEl)?.value || "small";
    const btn = $('[data-act="asr"]', linesEl); if (btn) btn.disabled = true;
    try {
      let st = await lm.asrStatus();
      if (!st.ready) {
        if (!(await confirmDialog("Cài bộ nhận dạng giọng nói?", "Chỉ cần làm một lần: tải khoảng 100–300 MB phần mềm, rồi lần tạo phụ đề đầu tiên tải thêm mô hình (≈0,5 GB với mức “Nhanh”). Cần Internet và vài phút. Sau đó chạy ngay trên máy, không mất phí.", { ok: "Cài đặt" }))) { if (btn) btn.disabled = false; return; }
        await lm.installAsr();
        for (;;) { if (dead) return; st = await lm.asrStatus(); asrShow(5, st.install.msg || "Đang cài…"); if (st.install.state !== "running") break; await wait(2000); }
        if (!st.ready) throw new Error(st.install.msg || "Cài bộ nhận dạng không thành công");
      }
      await lm.startJob(video.file, lang, model);
      asrShow(2, "Đang khởi động…");
      await pollJob();
    } catch (e) { asrShow(0, e.message); toast(e.message, "error", 7000); }
    if (btn && btn.isConnected) btn.disabled = false;
  }
  async function resumeAsr() {
    try {
      const st = await lm.jobStatus(video.file, lang);
      if (["start", "model", "run"].includes(st.stage)) { const btn = $('[data-act="asr"]', linesEl); if (btn) btn.disabled = true; await pollJob(); }
    } catch (e) { asrShow(0, e.message); }
  }

  async function makePlayer() {
    if (isFile) return makeFilePlayer();
    try {
      const YT = await yt.loadApi();
      if (dead) return;
      const start = +(ctx.query.get("t") || 0) || Math.max(0, Math.floor(video.lastPos || 0) - 2);
      P = new YT.Player("ytPlayer", {
        videoId: vid, width: "100%", height: "100%",
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, start, cc_load_policy: prefs.cc ? 1 : 0, cc_lang_pref: lang === "zh" ? "zh-Hans" : "en", hl: "vi", origin: location.origin },
        events: {
          onReady: () => {
            ready = true; $("[data-msg]", root).hidden = true;
            P.setPlaybackRate(+prefs.rate);
            const d = P.getVideoData?.();
            if (d?.title && d.title !== video.title) { video.title = d.title; $("[data-title]", root).textContent = d.title; yt.saveVideo(video); }
          },
          onError: (e) => { $("[data-msg]", root).hidden = false; $("[data-msg]", root).innerHTML = `<div class="state state-error">${icon("alert", "state-ic")}<p>${esc(yt.PLAYER_ERR[e.data] || "Lỗi trình phát (" + e.data + ")")}</p><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${yt.watchUrl(vid)}">Mở trên YouTube ↗</a></div>`; },
          onStateChange: (e) => { if (e.data === 1) root.dataset.busy = "1"; else delete root.dataset.busy; },
        },
      });
      timer = setInterval(tick, 200);
    } catch (e) {
      $("[data-msg]", root).innerHTML = `<div class="state state-error">${icon("alert", "state-ic")}<p>${esc(e.message)}</p><button class="btn btn-ghost btn-sm" data-act="retry">${icon("refresh")} Thử lại</button></div>`;
    }
  }
  let lastSave = 0;
  function tick() {
    if (!ready || !P?.getCurrentTime) return;
    const t = P.getCurrentTime();
    // phát một câu để so sánh (từ ô ghi âm): dừng ở cuối câu
    if (segPlay && t >= segPlay.end - 0.05) { P.pauseVideo(); const r = segPlay.res; segPlay = null; r(); }
    // lặp
    if (loop && lines[loop.b]?.end != null && t >= lines[loop.b].end - 0.05 && P.getPlayerState() === 1) {
      P.seekTo(lines[loop.a].start, true);
      const k = lines[loop.a].id; loop.count = (loop.count || 0) + 1;
      if (loop.a === loop.b && loop.count === 1) markPracticed(lines[loop.a]);
      return;
    }
    if (lines.length) {
      const i = activeIndex(lines, t);
      if (i !== cur) {
        $(".yl.on", linesEl)?.classList.remove("on");
        cur = i;
        const el = $(`.yl[data-i="${i}"]`, linesEl);
        if (el) {
          el.classList.add("on");
          if (prefs.auto && Date.now() - userScrollAt > 2500 && !openRec) {
            const box = linesEl.getBoundingClientRect(), r = el.getBoundingClientRect();
            if (linesEl.scrollHeight > linesEl.clientHeight + 4) linesEl.scrollTo({ top: linesEl.scrollTop + r.top - box.top - linesEl.clientHeight / 3, behavior: "smooth" });
            else {
              // điện thoại: cả trang cuộn, khung video dính ở trên → đưa câu xuống ngay dưới khung video
              const top = $(".yt-left", root).getBoundingClientRect().bottom + 8;
              if (r.top < top || r.bottom > innerHeight - 90) scrollBy({ top: r.top - top - 4, behavior: "smooth" });
            }
          }
        }
      }
    }
    if (Date.now() - lastSave > 5000 && P.getPlayerState() === 1) { lastSave = Date.now(); video.lastPos = t; yt.saveVideo(video); }
  }
  async function markPracticed(l) {
    video.practiced = video.practiced || {};
    const first = !video.practiced[l.id];
    video.practiced[l.id] = (video.practiced[l.id] || 0) + 1;
    await yt.saveVideo(video);
    if (first) { bumpDay(lang, { shadowLines: 1 }); $(`.yl[data-i="${lines.indexOf(l)}"]`, linesEl)?.classList.add("done"); progressLine(); }
  }
  function playSegment(l) {
    if (!ready || l.start == null) return Promise.resolve();
    return new Promise((res) => {
      segPlay?.res(); segPlay = { end: l.end ?? l.start + 4, res };
      P.seekTo(l.start, true); P.playVideo();
    });
  }
  function setLoop(a, b) {
    loop = a == null ? null : { a: Math.min(a, b), b: Math.max(a, b), count: 0 };
    const lb = $('[data-act="loop"]', root); lb.classList.toggle("on", !!loop && loop.a === loop.b); lb.setAttribute("aria-pressed", !!loop && loop.a === loop.b);
    $('[data-act="ab"]', root).classList.toggle("on", !!loop && loop.a !== loop.b);
    const info = $("[data-loopinfo]", root);
    info.hidden = !loop && !abPick;
    info.innerHTML = abPick != null ? `Đã chọn câu đầu (${abPick + 1}). Chạm câu cuối của đoạn cần lặp… <button class="btn btn-ghost btn-sm" data-act="abcancel">Hủy</button>`
      : loop ? `${icon("loop")} Đang lặp ${loop.a === loop.b ? "câu " + (loop.a + 1) : `câu ${loop.a + 1}–${loop.b + 1}`} <button class="btn btn-ghost btn-sm" data-act="unloop">Tắt lặp</button>` : "";
    $$(".yl", linesEl).forEach((el) => el.classList.toggle("inloop", !!loop && +el.dataset.i >= loop.a && +el.dataset.i <= loop.b));
  }
  let abPick = null;

  // ---------- Sửa một câu ----------
  async function editLine(i) {
    const l = lines[i];
    const now = () => ready ? Math.round(P.getCurrentTime() * 10) / 10 : null;
    const body = `<div class="form-grid two">
      <label class="field"><span>Bắt đầu</span><div class="time-field"><input class="input" name="start" value="${fmtTime(l.start, true)}"><button type="button" class="btn btn-ghost btn-sm" data-now="start">Lấy lúc này</button></div>
        <div class="nudge"><button type="button" class="btn btn-ghost btn-sm" data-nudge="start:-0.2">−0,2s</button><button type="button" class="btn btn-ghost btn-sm" data-nudge="start:0.2">+0,2s</button></div></label>
      <label class="field"><span>Kết thúc</span><div class="time-field"><input class="input" name="end" value="${fmtTime(l.end, true)}"><button type="button" class="btn btn-ghost btn-sm" data-now="end">Lấy lúc này</button></div>
        <div class="nudge"><button type="button" class="btn btn-ghost btn-sm" data-nudge="end:-0.2">−0,2s</button><button type="button" class="btn btn-ghost btn-sm" data-nudge="end:0.2">+0,2s</button></div></label>
      <label class="field span-2"><span>Câu</span><textarea class="input" name="text" rows="2">${esc(l.text)}</textarea></label>
      <label class="field span-2"><span>Bản dịch (tự nhập)</span><textarea class="input" name="tr" rows="2">${esc(l.tr || "")}</textarea></label>
      <p class="field-err span-2" data-err="t"></p></div>
      <div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-try>${icon("play")} Nghe thử đoạn này</button>
        <button type="button" class="btn btn-ghost btn-sm" data-ins>${icon("plus")} Thêm câu sau</button>
        <button type="button" class="btn btn-ghost btn-sm" data-delline>${icon("trash")} Xóa câu</button></div>`;
    const read = (d) => ({ start: d.querySelector("[name=start]").value.trim(), end: d.querySelector("[name=end]").value.trim(), text: d.querySelector("[name=text]").value.trim(), tr: d.querySelector("[name=tr]").value.trim() });
    const valid = (d) => {
      const v = read(d), s = v.start ? parseTime(v.start) : null, e = v.end ? parseTime(v.end) : null, err = d.querySelector('[data-err="t"]');
      if (!v.text) { err.textContent = "Câu không được để trống"; return false; }
      if (v.start && s == null) { err.textContent = "Thời gian bắt đầu không hợp lệ (vd 1:05.3)"; return false; }
      if (v.end && e == null) { err.textContent = "Thời gian kết thúc không hợp lệ"; return false; }
      if (s != null && e != null && e <= s) { err.textContent = "Kết thúc phải sau bắt đầu"; return false; }
      return true;
    };
    let extra = null;
    const res = await modal({ title: `Sửa câu ${i + 1}`, wide: true, body,
      actions: [{ label: "Hủy", value: null }, { label: "Lưu", kind: "primary", validate: valid, value: (d) => read(d) }],
      onOpen: (d) => {
        d.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-now],[data-nudge],[data-try],[data-ins],[data-delline]"); if (!b) return;
          if (b.dataset.now) { const t = now(); if (t != null) d.querySelector(`[name=${b.dataset.now}]`).value = fmtTime(t, true); }
          else if (b.dataset.nudge) { const [k, dv] = b.dataset.nudge.split(":"); const inp = d.querySelector(`[name=${k}]`); const t = parseTime(inp.value); if (t != null) inp.value = fmtTime(Math.max(0, t + +dv), true); }
          else if (b.dataset.try) { const v = read(d); const s = parseTime(v.start), en = parseTime(v.end); if (s != null) playSegment({ start: s, end: en ?? s + 4 }); }
          else if (b.dataset.ins) { extra = "insert"; d.close(); }
          else if (b.dataset.delline) { extra = "delete"; d.close(); }
        });
      } });
    if (extra === "delete") {
      if (!(await confirmDialog("Xóa câu này?", `“${l.text}”`, { ok: "Xóa", danger: true }))) return;
      lines.splice(i, 1); await persistLines(); setLoop(null); return drawLines();
    }
    if (extra === "insert") {
      const s = l.end ?? (l.start != null ? l.start + 2 : null);
      lines.splice(i + 1, 0, { id: Math.random().toString(36).slice(2, 10), start: s, end: lines[i + 1]?.start ?? (s != null ? s + 3 : null), text: "(câu mới)" });
      await persistLines(); drawLines(); return editLine(i + 1);
    }
    if (!res) return;
    Object.assign(l, { start: res.start ? parseTime(res.start) : null, end: res.end ? parseTime(res.end) : null, text: res.text, tr: res.tr || undefined });
    l._py = null;
    lines.sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9));
    await persistLines(); drawLines(); toast("Đã lưu", "success", 1200);
  }

  // ---------- Tra từ ----------
  async function lookup(w, anchor) {
    const d = await getDict();
    const it = d.get(lang === "zh" ? w : w.toLowerCase());
    const p = it ? (await progressMap(lang)).get(it.id) : null;
    const py = lang === "zh" && !it ? await pinyinLine(w) : "";
    const res = await modal({ title: w, body: it ? `<div class="lookup"><p class="wd-py">${lang === "zh" ? pinyinHtml(it.py) : esc(it.ipa || "")}</p><p><b>${esc(it.vi)}</b></p>${it.pos ? `<p class="muted small">${esc(it.pos)}</p>` : ""}<p class="muted small">${esc(it.level === "?" ? "Chưa xác định cấp" : it.level)} · trong kho từ vựng</p></div>`
      : `<p>${py ? `<span class="wd-py">${pinyinHtml(py)}</span> · ` : ""}Từ này chưa có trong kho từ vựng${lang === "zh" ? " (pinyin tự tạo, chưa có nghĩa)" : ""}.</p>`,
      actions: it ? [{ label: "Đóng", value: null }, { label: "Chi tiết", value: "detail" }, { label: p?.fav ? "★ Đã lưu" : "Lưu ★ để ôn", kind: "primary", value: "fav" }]
        : [{ label: "Đóng", value: null }, { label: "Thêm vào từ vựng", kind: "primary", value: "add" }] });
    if (res === "fav" && !p?.fav) { await patch(it, { fav: true }); toast("Đã lưu vào Yêu thích — ôn ở mục Ôn tập", "success"); }
    else if (res === "detail") ctx.navigate("#/vocab/" + encodeURIComponent(it.id));
    else if (res === "add") { const { openEditor } = await import("./vocab.js"); const r = await openEditor(lang, null, { word: w, py: lang === "zh" ? py : "" }); if (r) { dict = null; toast("Đã thêm từ", "success"); } }
  }

  // ---------- Menu thao tác ----------
  async function menu() {
    let pick = null;
    await modal({ title: "Transcript", body: `<div class="more-list menu-list">
      ${isFile ? `<button type="button" data-v="asr">${icon("refresh")}<span>Tạo lại phụ đề tự động</span></button>` : ""}
      <button type="button" data-v="replace">${icon("upload")}<span>Thay transcript (dán / file)</span></button>
      <button type="button" data-v="addtr" ${lines.length ? "" : "disabled"}>${icon("file")}<span>Nhập bản dịch tiếng Việt (SRT/VTT, khớp theo thời gian)</span></button>
      <button type="button" data-v="timing" ${lines.length ? "" : "disabled"}>${icon("flag")}<span>Gắn lại thời gian từ đầu khi nghe</span></button>
      <button type="button" data-v="export" ${lines.length ? "" : "disabled"}>${icon("download")}<span>Xuất SRT</span></button>
      <button type="button" data-v="reset">${icon("refresh")}<span>Xóa tiến độ luyện của video</span></button>
      <button type="button" data-v="delete" class="danger">${icon("trash")}<span>Xóa video khỏi danh sách</span></button></div>`,
      onOpen: (d) => d.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b && !b.disabled) { pick = b.dataset.v; d.close(); } }),
      actions: [{ label: "Đóng", value: null }] });
    return pick;
  }

  // ---------- Sự kiện ----------
  linesEl.addEventListener("scroll", () => { userScrollAt = Date.now(); }, { passive: true });
  linesEl.addEventListener("touchmove", () => { userScrollAt = Date.now(); }, { passive: true });
  root.addEventListener("click", async (e) => {
    const w = e.target.closest(".yw");
    if (w && !e.target.closest("[data-act]")) { e.stopPropagation(); return lookup(w.dataset.w, w); }
    const b = e.target.closest("[data-act],[data-tg]");
    const row = e.target.closest(".yl");
    if (!b && row && !e.target.closest(".yl-rec")) {
      const i = +row.dataset.i;
      if (abPick != null) { const a = abPick; abPick = null; setLoop(a, i); if (ready) { P.seekTo(lines[Math.min(a, i)].start, true); P.playVideo(); } return; }
      if (lines[i].start != null && ready) { P.seekTo(lines[i].start, true); P.playVideo(); }
      return;
    }
    if (!b) return;
    if (b.dataset.tg) {
      const k = b.dataset.tg; prefs[k] = !prefs[k]; savePrefs();
      b.setAttribute("aria-pressed", prefs[k]); b.querySelector("svg").outerHTML = icon(prefs[k] ? "eye" : "eyeOff");
      linesEl.classList.toggle("no-py", !prefs.py); linesEl.classList.toggle("no-tr", !prefs.tr);
      if (k === "py" && prefs.py) fillPinyin();
      if (k === "cc" && ready) { if (prefs.cc) { P.loadModule?.("captions"); P.setOption?.("captions", "track", { languageCode: lang === "zh" ? "zh-Hans" : "en" }); } else P.unloadModule?.("captions"); toast(prefs.cc ? "Bật phụ đề YouTube (nếu video có phụ đề)" : "Tắt phụ đề YouTube", "info", 1800); }
      return;
    }
    const i = row ? +row.dataset.i : cur;
    switch (b.dataset.act) {
      case "retry": return makePlayer();
      case "asr": return runAsr();
      case "seek": if (ready && lines[i]?.start != null) { P.seekTo(lines[i].start, true); P.playVideo(); } return;
      case "back5": if (ready) P.seekTo(Math.max(0, P.getCurrentTime() - 3), true); return;
      case "replay": if (ready && lines[cur]?.start != null) { P.seekTo(lines[cur].start, true); P.playVideo(); } else toast("Chưa có câu đang phát", "info"); return;
      case "loop": if (loop && loop.a === loop.b) setLoop(null); else if (cur >= 0 && lines[cur].start != null) { setLoop(cur, cur); P.seekTo(lines[cur].start, true); P.playVideo(); } else toast("Phát video tới câu cần lặp trước đã", "info"); return;
      case "ab": if (loop && loop.a !== loop.b) { setLoop(null); return; } abPick = cur >= 0 ? cur : 0; toast("Chạm câu CUỐI của đoạn cần lặp (câu đầu = câu đang phát)", "info", 3500); return setLoop(null);
      case "abcancel": abPick = null; return setLoop(null);
      case "unloop": return setLoop(null);
      case "edit": return editLine(i);
      case "rec": {
        const box = $("[data-rec]", row);
        if (openRec && openRec.el !== box) { await openRec.box.destroy(); openRec.el.hidden = true; openRec.el.innerHTML = ""; openRec = null; }
        if (!box.hidden) { await openRec?.box.destroy(); box.hidden = true; box.innerHTML = ""; openRec = null; return; }
        box.hidden = false;
        const l = lines[i];
        openRec = { el: box, box: mountRecBox(box, { refId: recRef(l), lang, mode: "youtube", compact: true, maxList: 3, playOriginal: () => playSegment(l), onSaved: () => markPracticed(l) }) };
        return;
      }
      case "do-paste": {
        const { lines: ls } = parseAny($("[data-paste]", linesEl).value);
        if (!ls.length) { $("[data-imperr]", linesEl).textContent = "Chưa có nội dung."; return; }
        if (ls.every((l) => l.start == null)) { $("[data-imperr]", linesEl).textContent = "Không thấy mốc thời gian (dạng 0:05). Nếu văn bản không có thời gian, chọn mục “Văn bản không có thời gian”."; return; }
        return setLines(ls, "paste");
      }
      case "do-plain": {
        const ls = parsePlain($("[data-plain]", linesEl).value);
        if (!ls.length) { $("[data-imperr]", linesEl).textContent = "Chưa có nội dung."; return; }
        await setLines(ls, "plain"); timing = { k: 0 }; return drawLines();
      }
      case "timing": timing = { k: lines.findIndex((l) => l.start == null) }; if (timing.k < 0) timing.k = 0; return drawLines();
      case "mark": return mark();
      case "unmark": timing.k = Math.max(0, timing.k - 1); lines[timing.k].start = null; await persistLines(); if (ready && timing.k > 0 && lines[timing.k - 1].start != null) P.seekTo(lines[timing.k - 1].start, true); return drawTiming();
      case "endtiming": timing = null; fillEnds(lines); await persistLines(); return drawLines();
      case "menu": {
        const v = await menu();
        if (v === "asr") { if (lines.length && !(await confirmDialog("Tạo lại phụ đề?", "Transcript hiện tại (kể cả chỗ bạn đã sửa) sẽ được thay khi phụ đề mới tạo xong. Bản ghi âm vẫn giữ.", { ok: "Tiếp tục" }))) return; lines = []; return drawLines(); }
        if (v === "replace") { if (lines.length && !(await confirmDialog("Thay transcript?", "Transcript hiện tại (kể cả thời gian bạn đã sửa và bản dịch) sẽ bị thay. Bản ghi âm vẫn giữ.", { ok: "Thay", danger: true }))) return; lines = []; return drawLines(); }
        if (v === "addtr") return importTranslation();
        if (v === "timing") { if (!(await confirmDialog("Gắn lại thời gian?", "Mốc thời gian hiện có sẽ được ghi đè lần lượt khi bạn bấm Đánh dấu.", { ok: "Bắt đầu" }))) return; timing = { k: 0 }; if (ready) P.seekTo(0, true); return drawLines(); }
        if (v === "export") return download(`${(video.title || vid).replace(/[\\/:*?"<>|]+/g, "_").slice(0, 60)}.${lang}.srt`, toSRT(lines), "application/x-subrip");
        if (v === "reset") { if (!(await confirmDialog("Xóa tiến độ?", "Đánh dấu “đã luyện” của mọi câu trong video này sẽ bị xóa. Bản ghi âm vẫn giữ.", { ok: "Xóa", danger: true }))) return; video.practiced = {}; await yt.saveVideo(video); return drawLines(); }
        if (v === "delete") {
          if (!(await confirmDialog("Xóa video?", isFile ? "Xóa video khỏi danh sách, cùng transcript, tiến độ và các bản ghi âm của nó. File video gốc vẫn nằm trong thư mục HocNgoaiNgu-DuLieu/video — tự xóa ở đó nếu muốn." : "Xóa video, transcript, tiến độ và các bản ghi âm của video này khỏi thiết bị.", { ok: "Xóa", danger: true }))) return;
          const n = await yt.deleteVideo(lang, vid); toast(`Đã xóa video${n ? ` và ${n} bản ghi` : ""}`, "success"); return ctx.navigate("#/youtube");
        }
        return;
      }
    }
  });
  async function importTranslation() {
    const inp = Object.assign(document.createElement("input"), { type: "file", accept: ".srt,.vtt,text/vtt,text/plain" });
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      const tl = fillEnds(parseCues(await f.text()));
      if (!tl.length) return toast("File bản dịch không có mốc thời gian hợp lệ", "error");
      const n = attachTranslation(lines, tl);
      await persistLines(); drawLines();
      toast(`Đã gắn bản dịch cho ${n}/${lines.length} câu`, n ? "success" : "error");
    };
    inp.click();
  }
  onSeg(root, "rate", (v) => { prefs.rate = v; savePrefs(); if (ready) P.setPlaybackRate(+v); });
  const onKey = (e) => {
    if (e.target.closest("input,textarea,select,dialog") || e.ctrlKey || e.metaKey) return;
    if (timing && e.key === "Enter") { e.preventDefault(); return mark(); }
    if (!ready) return;
    if (e.key === " ") { e.preventDefault(); P.getPlayerState() === 1 ? P.pauseVideo() : P.playVideo(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); const p = lines[Math.max(0, cur - 1)]; if (p?.start != null) P.seekTo(p.start, true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); const n = lines[cur + 1]; if (n?.start != null) P.seekTo(n.start, true); }
    else if (e.key.toLowerCase() === "l") $('[data-act="loop"]', root).click();
    else if (e.key.toLowerCase() === "r" && cur >= 0) $(`.yl[data-i="${cur}"] [data-act="rec"]`, linesEl)?.click();
  };
  document.addEventListener("keydown", onKey);

  drawLines();
  makePlayer();
  if (isFile && !lines.length) resumeAsr();
  return () => {
    dead = true; clearInterval(timer); document.removeEventListener("keydown", onKey);
    if (ready) { try { video.lastPos = P.getCurrentTime(); yt.saveVideo(video); } catch {} }
    openRec?.box.destroy(); releaseMic();
    try { P?.destroy(); } catch {}
  };
}
