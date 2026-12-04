// Shadowing Studio — 7 chế độ luyện nói theo câu mẫu (giọng máy của thiết bị):
//  Listen · Repeat · Shadowing · Recording · Blind · Slow · Loop
// Ghi âm từng câu, nghe lại, so sánh “mẫu → của tôi”; lưu lịch sử luyện và vị trí phiên dở.
// KHÔNG chấm điểm phát âm (không có công nghệ chấm điểm đáng tin cậy chạy offline/miễn phí) — bạn tự so sánh.
import { speak, stopSpeak, ttsSupported, hasVoice, installTip } from "../core/audio.js";
import { createRecorder, saveRecording, releaseMic, micProblem, micErrorText, stopPlayback } from "../core/recorder.js";
import { bumpDay, patch } from "../core/progress.js";
import { getSettings } from "../core/settings.js";
import * as activity from "../core/activity.js";
import * as db from "../core/db.js";
import { uid, shuffle, fmtDuration } from "../core/util.js";
import { mountRecBox } from "../ui/recbox.js";
import { $, $$, icon, esc, toast, seg, onSeg, empty, loading, confirmDialog } from "../ui/ui.js";
import { loadSentences, filterSentences, counts, levelsOf, levelChip, tokensOf, sentenceHtml, loadPrefs, savePrefs } from "./sentkit.js";

export const MODES = [
  { id: "listen", name: "Listen", vi: "Nghe", desc: "Nghe câu mẫu nhiều lần, nhìn chữ. Làm quen âm và nhịp.", ic: "headphones" },
  { id: "repeat", name: "Repeat", vi: "Nhắc lại", desc: "Nghe hết câu → đến lượt bạn nói lại trong khoảng lặng (có thể tự ghi âm).", ic: "repeat" },
  { id: "shadow", name: "Shadowing", vi: "Nói đè", desc: "Nói cùng lúc với câu mẫu, ứng dụng ghi âm trong lúc phát. Nên đeo tai nghe.", ic: "mic" },
  { id: "record", name: "Recording", vi: "Tự ghi âm", desc: "Tự đọc và ghi âm từng câu theo nhịp của bạn, rồi so sánh với mẫu.", ic: "mic" },
  { id: "blind", name: "Blind", vi: "Không nhìn chữ", desc: "Ẩn câu — chỉ nghe và nhắc lại. Bấm “Hiện chữ” khi cần kiểm tra.", ic: "eyeOff" },
  { id: "slow", name: "Slow", vi: "Chậm", desc: "Mẫu đọc chậm 0,6× rồi đến lượt bạn nhắc lại.", ic: "clock" },
  { id: "loop", name: "Loop", vi: "Lặp câu", desc: "Lặp một câu liên tục (3, 5, 10 lần hoặc không giới hạn) có khoảng nghỉ.", ic: "loop" },
];
const DEF = { mode: "repeat", level: "all", filter: "all", size: 10, repeats: 2, gap: 1.2, loopN: 5, autoRec: false, autoNext: true, showPy: true, showVi: true, order: "seq" };

export async function render(root, ctx) {
  const lang = ctx.lang;
  root.innerHTML = loading();
  const [{ items, pm }, settings] = await Promise.all([loadSentences(lang), getSettings()]);
  const prefs = await loadPrefs("shadow", lang, DEF);
  let cleanupSession = null;

  async function setup() {
    cleanupSession?.(); cleanupSession = null;
    activity.stop();
    const c = counts(items, pm);
    const resume = await db.kvGet("shadowRun:" + lang, null);
    const hist = await history();
    const mic = micProblem();
    root.innerHTML = `<div class="page-head"><div><h1>Shadowing Studio</h1><p class="sub">Luyện nói theo câu mẫu · ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"}</p></div>
        <a class="btn btn-ghost" href="#/youtube">${icon("video")} Luyện với video YouTube</a></div>
      ${!ttsSupported() || !hasVoice(lang) ? `<div class="notice">${icon("alert")}<div><b>Thiết bị chưa có giọng ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"} — câu mẫu sẽ không phát được.</b> ${esc(installTip())}</div></div>` : ""}
      ${mic ? `<div class="notice">${icon("alert")}<div>${esc(mic)}</div></div>` : ""}
      ${resume && resume.ids?.length ? `<div class="notice info">${icon("info")}<div><h3>Phiên đang dở</h3><p>${esc(MODES.find((m) => m.id === resume.mode)?.name || "")} · câu ${resume.at + 1}/${resume.ids.length}</p>
        <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="resume">Tiếp tục</button><button class="btn btn-ghost btn-sm" data-act="drop">Bỏ phiên này</button></div></div></div>` : ""}
      <section class="card"><h2 class="card-title">1. Chọn chế độ</h2>
        <div class="mode-grid shadow-modes">${MODES.map((m) => `<button type="button" class="mode-card${prefs.mode === m.id ? " on" : ""}" data-mode="${m.id}" aria-pressed="${prefs.mode === m.id}">
          ${icon(m.ic)}<b>${m.name} <span class="muted">· ${m.vi}</span></b><small>${m.desc}</small></button>`).join("")}</div>
        <p class="muted small" style="margin-top:10px">${icon("headphones")} Shadowing và tự ghi âm trong lúc phát mẫu: nên đeo tai nghe để micro không thu lại tiếng loa. Trên iPhone, khi micro đang bật, âm lượng giọng đọc có thể nhỏ hơn.</p>
      </section>
      <section class="card"><h2 class="card-title">2. Chọn câu</h2>
        <div class="filters" data-levels>${[["all", "Mọi cấp"], ...levelsOf(lang, items)].map(([v, l]) => `<button type="button" class="filter-chip${prefs.level === v ? " on" : ""}" data-level="${v}">${l}</button>`).join("")}</div>
        <div class="filters" style="margin-top:8px">${[["all", "Tất cả"], ["new", "Chưa học"], ["hard", "Câu khó"], ["fav", "★ Yêu thích"]].map(([v, l]) => `<button type="button" class="filter-chip${prefs.filter === v ? " on" : ""}" data-filter="${v}">${l} <small>${c[v]}</small></button>`).join("")}</div>
        <div class="opt-group"><span>Số câu</span>${seg("size", [["5", "5"], ["10", "10"], ["20", "20"], ["0", "Tất cả"]], String(prefs.size))}</div>
        <div class="opt-group"><span>Thứ tự</span>${seg("order", [["seq", "Lần lượt"], ["rand", "Ngẫu nhiên"]], prefs.order)}</div>
        <p class="muted small" data-pick></p>
      </section>
      <section class="card"><h2 class="card-title">3. Tùy chọn</h2>
        <div class="opt-group" data-only="listen repeat shadow blind slow"><span>Số lần mỗi câu</span>${seg("repeats", [["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]], String(prefs.repeats))}</div>
        <div class="opt-group" data-only="repeat blind slow loop"><span>Khoảng lặng để nói</span>${seg("gap", [["1", "Bằng câu"], ["1.2", "Dài hơn chút"], ["1.6", "Dài"]], String(prefs.gap))}</div>
        <div class="opt-group" data-only="loop"><span>Lặp mỗi câu</span>${seg("loopN", [["3", "3 lần"], ["5", "5 lần"], ["10", "10 lần"], ["0", "Không giới hạn"]], String(prefs.loopN))}</div>
        <label class="switch-row" data-only="repeat blind slow"><input type="checkbox" data-opt="autoRec" ${prefs.autoRec ? "checked" : ""}> Tự ghi âm trong khoảng lặng</label>
        <label class="switch-row"><input type="checkbox" data-opt="autoNext" ${prefs.autoNext ? "checked" : ""}> Tự chuyển câu</label>
        <label class="switch-row"><input type="checkbox" data-opt="showPy" ${prefs.showPy ? "checked" : ""}> Hiện ${lang === "zh" ? "pinyin" : "IPA"}</label>
        <label class="switch-row"><input type="checkbox" data-opt="showVi" ${prefs.showVi ? "checked" : ""}> Hiện bản dịch</label>
        <div class="btn-row" style="margin-top:14px"><button class="btn btn-primary btn-block" data-act="start">${icon("play")} Bắt đầu</button></div>
      </section>
      <section class="card"><h2 class="card-title">Lịch sử luyện</h2>${hist}</section>`;
    const pickLine = () => {
      const n = filterSentences(items, pm, prefs).length;
      $("[data-pick]", root).textContent = n ? `Có ${n} câu phù hợp → phiên này gồm ${prefs.size ? Math.min(prefs.size, n) : n} câu.` : "Không có câu nào phù hợp.";
      $$("[data-only]", root).forEach((el) => { el.hidden = !el.dataset.only.split(" ").includes(prefs.mode); });
    };
    pickLine();
    const save = () => savePrefs("shadow", lang, prefs);
    for (const k of ["size", "repeats", "loopN"]) onSeg(root, k, (v) => { prefs[k] = +v; save(); pickLine(); });
    onSeg(root, "gap", (v) => { prefs.gap = +v; save(); });
    onSeg(root, "order", (v) => { prefs.order = v; save(); });
    root.onchange = (e) => { const o = e.target.dataset.opt; if (o) { prefs[o] = e.target.checked; save(); } };
    root.onclick = async (e) => {
      const b = e.target.closest("[data-mode],[data-level],[data-filter],[data-act]"); if (!b) return;
      if (b.dataset.mode) { prefs.mode = b.dataset.mode; $$("[data-mode]", root).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); save(); return pickLine(); }
      if (b.dataset.level || b.dataset.filter) {
        const k = b.dataset.level ? "level" : "filter"; prefs[k] = b.dataset[k];
        b.parentElement.querySelectorAll(".filter-chip").forEach((x) => x.classList.toggle("on", x === b)); save(); return pickLine();
      }
      if (b.dataset.act === "start") {
        let pool = filterSentences(items, pm, prefs);
        if (!pool.length) return toast("Không có câu nào phù hợp", "error");
        if (prefs.order === "rand") pool = shuffle(pool);
        if (prefs.size) pool = pool.slice(0, prefs.size);
        const run = { sid: uid(), mode: prefs.mode, ids: pool.map((x) => x.id), at: 0, opts: { ...prefs }, startedAt: Date.now() };
        await db.kvSet("shadowRun:" + lang, run);
        return session(run);
      }
      if (b.dataset.act === "resume") return session(await db.kvGet("shadowRun:" + lang, null));
      if (b.dataset.act === "drop") { await db.kvSet("shadowRun:" + lang, null); return setup(); }
    };
  }

  async function history() {
    const recs = (await db.getAll("shadowRecords", "lang", lang)).filter((r) => r.sid);
    if (!recs.length) return `<p class="muted">Chưa có buổi luyện nào. Lịch sử sẽ hiện ở đây sau khi bạn luyện.</p>`;
    const by = new Map();
    for (const r of recs) { const s = by.get(r.sid) || { sid: r.sid, mode: r.mode, at: r.at, lines: 0, recs: 0, plays: 0 }; s.lines++; s.recs += r.recs || 0; s.plays += r.plays || 0; s.at = Math.max(s.at, r.at); by.set(r.sid, s); }
    const rows = [...by.values()].sort((a, b) => b.at - a.at).slice(0, 12);
    return `<ul class="list hist-list">${rows.map((s) => `<li class="list-row"><span>${new Date(s.at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
      <b>${esc(MODES.find((m) => m.id === s.mode)?.name || s.mode)}</b><span class="muted">${s.lines} câu · nghe mẫu ${s.plays} lần · ${s.recs} bản ghi</span></li>`).join("")}</ul>`;
  }

  // ---------------- Phiên luyện ----------------
  async function session(run) {
    if (!run) return setup();
    const o = run.opts, mode = run.mode, M = MODES.find((m) => m.id === mode);
    const byId = new Map(items.map((x) => [x.id, x]));
    const lines = run.ids.map((id) => byId.get(id)).filter(Boolean);
    if (!lines.length) { await db.kvSet("shadowRun:" + lang, null); return setup(); }
    let at = Math.min(run.at, lines.length - 1), token = 0, running = false, rec = null, stat = null, recorder = null, dead = false;
    activity.start(lang, "shadow");
    const t0 = Date.now();

    root.onclick = null; root.onchange = null;
    root.innerHTML = `<div class="session shadow-session">
      <div class="session-top"><button class="icon-btn" data-act="exit" aria-label="Kết thúc">${icon("x")}</button>
        <div class="bar"><i data-bar></i></div><span class="count-line" data-count></span></div>
      <div class="shadow-mode-line"><b>${M.name}</b> <span class="muted">· ${M.vi}</span><span class="grow"></span>
        <button type="button" class="icon-btn tg" data-tg="py" aria-pressed="${o.showPy}">${icon(o.showPy ? "eye" : "eyeOff")}<span>${lang === "zh" ? "Pinyin" : "IPA"}</span></button>
        <button type="button" class="icon-btn tg" data-tg="vi" aria-pressed="${o.showVi}">${icon(o.showVi ? "eye" : "eyeOff")}<span>Dịch</span></button></div>
      <section class="card sent-card shadow-card" data-card></section>
    </div>`;
    const card = $("[data-card]", root);
    const applyT = () => { card.classList.toggle("no-ann", !o.showPy); card.classList.toggle("no-vi", !o.showVi); };
    applyT();
    const status = (txt, cls = "") => { const el = $("[data-status]", card); if (el) { el.className = "shadow-status " + cls; el.innerHTML = txt; } };
    const sleep = (ms, tk) => new Promise((res) => { const t = setInterval(() => { if (tk !== token) { clearInterval(t); clearTimeout(h); res(false); } }, 100); const h = setTimeout(() => { clearInterval(t); res(tk === token); }, ms); });

    async function draw() {
      const it = lines[at];
      await rec?.destroy(); rec = null;
      stat = { plays: 0, recs: 0, started: Date.now() };
      run.at = at; db.kvSet("shadowRun:" + lang, run);
      $("[data-count]", root).innerHTML = `<b>${at + 1}</b>/${lines.length}`;
      $("[data-bar]", root).style.width = `${(at / lines.length) * 100}%`;
      const toks = await tokensOf(it);
      if (dead) return;
      card.classList.remove("peek-text");
      card.innerHTML = `<div class="sent-head">${levelChip(it)}<span class="grow"></span>
          <button type="button" class="icon-btn${pm.get(it.id)?.hard ? " on" : ""}" data-act="hard" title="Lưu vào câu khó">${icon("flag")}</button>
          <button type="button" class="icon-btn${pm.get(it.id)?.fav ? " on" : ""}" data-act="fav" title="Yêu thích">${icon("star")}</button></div>
        <div class="shadow-text${mode === "blind" ? " blind" : ""}">${sentenceHtml(it, toks)}<p class="sent-vi">${esc(it.vi)}</p></div>
        ${mode === "blind" ? `<button type="button" class="btn btn-ghost btn-sm peek-btn" data-act="peek">${icon("eye")} Hiện chữ</button>` : ""}
        <p class="shadow-status" data-status aria-live="polite">${mode === "record" ? "Bấm Nghe mẫu, rồi Ghi âm và đọc lại câu." : "Bấm ▶ để bắt đầu."}</p>
        <div class="shadow-ctrl">
          <button type="button" class="btn btn-ghost" data-act="prev" aria-label="Câu trước">${icon("left")}</button>
          ${mode === "record" ? `<button type="button" class="btn btn-soft" data-act="say">${icon("volume")} Nghe mẫu</button>` :
            `<button type="button" class="play-big sm" data-act="run" aria-label="Chạy / dừng">${icon(running ? "pause" : "play")}</button>`}
          <button type="button" class="btn btn-ghost" data-act="next" aria-label="Câu sau">${icon("right")}</button>
        </div>
        <div class="sent-sec"><h3>Bản ghi của câu này</h3><div data-rec></div></div>`;
      rec = mountRecBox($("[data-rec]", card), { refId: it.id, lang, mode, playOriginal: () => speak(it.text, lang).catch(() => {}), onSaved: () => { stat.recs++; } });
      if (running) engine();
    }
    const setRunning = (v) => {
      running = v;
      const b = $('[data-act="run"]', card); if (b) b.innerHTML = icon(v ? "pause" : "play");
      if (v) card.dataset.busy = "1"; else delete card.dataset.busy;
    };
    async function play(it, rate) {
      stat.plays++;
      const t = performance.now();
      const ok = await speak(it.text, lang, rate ? { rate } : {}).catch(() => false);
      const ms = performance.now() - t;
      if (!ok || ms < 150) throw new Error("Không phát được câu mẫu — thiết bị chưa có giọng đọc phù hợp.");
      return ms;
    }
    async function recordFor(ms, tk, it) {
      try {
        recorder = await createRecorder(); recorder.start();
        const ok = await sleep(ms, tk);
        const r = await recorder.stop(); recorder = null;
        if (ok && r && r.dur >= 300) { await saveRecording(it.id, lang, r, mode); stat.recs++; rec?.reload(); }
        return ok;
      } catch (e) { recorder = null; setRunning(false); toast(e.name === "Unsupported" ? e.message : micErrorText(e), "error", 7000); return false; }
    }

    // Chạy tự động một câu theo chế độ đã chọn
    async function engine() {
      const tk = ++token, it = lines[at];
      stopPlayback();
      try {
        const reps = mode === "loop" ? (o.loopN || Infinity) : o.repeats;
        for (let r = 0; r < reps; r++) {
          const lbl = reps > 1 && reps !== Infinity ? ` (${r + 1}/${reps})` : mode === "loop" ? ` (lần ${r + 1})` : "";
          if (mode === "shadow") {
            status(`${icon("mic")} Nói cùng lúc với mẫu${lbl}…`, "rec");
            recorder = await createRecorder(); recorder.start();
            const t = performance.now();
            await play(it).catch((e) => { recorder.cancel(); recorder = null; throw e; });
            if (tk !== token) { recorder?.cancel(); recorder = null; return; }
            await sleep(500, tk);
            const res = await recorder.stop(); recorder = null;
            if (res && res.dur >= 300) { await saveRecording(it.id, lang, res, mode); stat.recs++; rec?.reload(); }
            if (tk !== token) return;
            status(`Đã ghi ${((performance.now() - t) / 1000).toFixed(1)} giây — nghe lại ở “Bản ghi”.`);
            if (!(await sleep(900, tk))) return;
            continue;
          }
          status(`${icon("volume")} Đang phát mẫu${mode === "slow" ? " (0,6×)" : ""}${lbl}…`, "play");
          const ms = await play(it, mode === "slow" ? 0.6 : undefined);
          if (tk !== token) return;
          if (mode === "listen") { if (!(await sleep(900, tk))) return; continue; }
          // đến lượt người học nói (repeat, blind, slow, loop)
          const gap = Math.max(1500, ms * (o.gap || 1.2) + 400);
          status(`${icon("mic")} Đến lượt bạn — nhắc lại câu (${(gap / 1000).toFixed(1)} giây)${o.autoRec && mode !== "loop" ? " · đang ghi âm" : ""}`, "turn");
          const ok = o.autoRec && mode !== "loop" ? await recordFor(gap, tk, it) : await sleep(gap, tk);
          if (!ok) return;
        }
        if (tk !== token) return;
        status(`${icon("check")} Xong câu này.`, "done");
        if (o.autoNext) { if (await sleep(700, tk)) next(1); }
        else setRunning(false);
      } catch (e) {
        if (tk !== token) return;
        setRunning(false); status(esc(e.message), "err");
      }
    }
    function halt() { token++; stopSpeak(); stopPlayback(); recorder?.cancel(); recorder = null; }

    async function logLine() {
      if (!stat || (!stat.plays && !stat.recs)) return;
      const it = lines[at];
      await db.put("shadowRecords", { id: uid(), sid: run.sid, lang, refId: it.id, mode, at: Date.now(), plays: stat.plays, recs: stat.recs, ms: Date.now() - stat.started });
      await bumpDay(lang, { shadowLines: 1 });
      stat = { plays: 0, recs: 0, started: Date.now() };
    }
    async function next(d) {
      halt();
      await logLine();
      if (at + d >= lines.length) return finish();
      at = Math.max(0, at + d);
      draw();
    }
    async function finish() {
      setRunning(false); halt();
      await rec?.destroy(); rec = null;
      await db.kvSet("shadowRun:" + lang, null);
      activity.stop();
      const done = (await db.getAll("shadowRecords", "lang", lang)).filter((r) => r.sid === run.sid);
      root.innerHTML = `<section class="card done-card">${icon("check", "state-ic")}<h2>Hoàn thành phiên ${esc(M.name)}</h2>
        <p>${done.length} câu · nghe mẫu ${done.reduce((a, r) => a + r.plays, 0)} lần · ${done.reduce((a, r) => a + r.recs, 0)} bản ghi · ${fmtDuration((Date.now() - t0) / 1000)}</p>
        <div class="btn-row center"><button class="btn btn-primary" data-act="again">Phiên mới</button><a class="btn btn-ghost" href="#/dashboard">Về tổng quan</a></div></section>`;
      $('[data-act="again"]', root).onclick = setup;
    }

    root.onclick = async (e) => {
      const b = e.target.closest("[data-act],[data-tg]"); if (!b) return;
      if (b.dataset.tg) {
        const k = b.dataset.tg === "py" ? "showPy" : "showVi"; o[k] = !o[k];
        b.setAttribute("aria-pressed", o[k]); b.querySelector("svg").outerHTML = icon(o[k] ? "eye" : "eyeOff"); applyT(); return;
      }
      const it = lines[at];
      switch (b.dataset.act) {
        case "run": if (running) { setRunning(false); halt(); status("Đã dừng. Bấm ▶ để chạy lại câu này."); } else { setRunning(true); engine(); } return;
        case "say": stat.plays++; return speak(it.text, lang).catch((er) => toast(er.message, "error"));
        case "prev": return next(-1);
        case "next": return next(1);
        case "peek": card.classList.add("peek-text"); b.remove(); return;
        case "exit": {
          halt(); await logLine(); setRunning(false);
          if (at < lines.length - 1 && !(await confirmDialog("Dừng phiên?", "Vị trí hiện tại được lưu — bạn có thể tiếp tục sau ở màn Shadowing.", { ok: "Dừng" }))) return;
          await rec?.destroy(); rec = null;
          return setup();
        }
        case "fav": case "hard": {
          const k = b.dataset.act; await patch(it, { [k]: !pm.get(it.id)?.[k] }); b.classList.toggle("on", !!pm.get(it.id)?.[k]); return;
        }
      }
    };
    const onKey = (e) => {
      if (e.target.closest("input,textarea") || e.ctrlKey || e.metaKey) return;
      if (e.key === " ") { e.preventDefault(); $('[data-act="run"], [data-act="say"]', card)?.click(); }
      else if (e.key === "ArrowRight") next(1); else if (e.key === "ArrowLeft") next(-1);
      else if (e.key.toLowerCase() === "r") rec?.toggle();
    };
    document.addEventListener("keydown", onKey);
    cleanupSession = () => { dead = true; halt(); logLine(); document.removeEventListener("keydown", onKey); rec?.destroy(); releaseMic(); };
    draw();
  }

  await setup();
  return () => { cleanupSession?.(); stopSpeak(); releaseMic(); };
}
