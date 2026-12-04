// Luyện nghe theo từng câu: chỉnh tốc độ, nghe lại, ẩn/hiện transcript và bản dịch,
// (1) Nghe hiểu — nghe trước, xem câu sau, tự đánh giá; (2) Nghe điền từ — gõ từ bị che trong câu.
// Âm thanh là giọng máy của thiết bị (Web Speech) — không phải bản ghi người bản ngữ.
import { answer, patch } from "../core/progress.js";
import { GRADES, status, STATUS_LABEL } from "../core/srs.js";
import { speak, stopSpeak, sfx, ttsSupported, hasVoice, installTip, onVoices } from "../core/audio.js";
import { getSettings } from "../core/settings.js";
import { tokenCorrect } from "../core/sentence.js";
import * as activity from "../core/activity.js";
import * as db from "../core/db.js";
import { $, icon, esc, toast, seg, onSeg, empty, loading } from "../ui/ui.js";
import { FILTERS, loadSentences, filterSentences, counts, levelsOf, levelChip, tokensOf, sentenceHtml, loadPrefs, savePrefs } from "./sentkit.js";

const RATES = [["0.6", "0,6×"], ["0.8", "0,8×"], ["1", "1×"], ["1.2", "1,2×"]];
const DEF = { mode: "comp", level: "all", filter: "all", rate: null, showText: false, showVi: false, pos: {} };

export async function render(root, ctx) {
  const lang = ctx.lang;
  root.innerHTML = loading("Đang tải kho câu…");
  const [{ items, pm }, settings] = await Promise.all([loadSentences(lang), getSettings()]);
  const prefs = await loadPrefs("listening", lang, DEF);
  if (!prefs.rate) prefs.rate = String(settings.rate[lang] <= 0.7 ? 0.6 : settings.rate[lang] <= 0.9 ? 0.8 : 1);
  let list = [], idx = 0, st = null, dead = false, autoNext = false;
  activity.start(lang, "study");

  root.innerHTML = `<div class="page-head"><div><h1>Luyện nghe</h1><p class="sub" data-prog>&nbsp;</p></div>
      ${seg("mode", [["comp", `${icon("headphones")} Nghe hiểu`], ["gap", `${icon("edit")} Nghe điền từ`]], prefs.mode)}</div>
    <div data-voice></div>
    <div class="toolbar sent-toolbar">
      <div class="filters" data-levels></div>
      <div class="filters" data-filters></div>
      <div class="toggles listen-opts"><span class="muted small">Tốc độ</span>${seg("rate", RATES, prefs.rate)}
        <button type="button" class="icon-btn tg" data-tg="text" aria-pressed="${prefs.showText}" title="Luôn hiện transcript">${icon(prefs.showText ? "eye" : "eyeOff")}<span>Transcript</span></button>
        <button type="button" class="icon-btn tg" data-tg="vi" aria-pressed="${prefs.showVi}" title="Luôn hiện bản dịch">${icon(prefs.showVi ? "eye" : "eyeOff")}<span>Dịch</span></button></div>
    </div>
    <section class="card sent-card listen-card" data-card></section>`;
  const card = $("[data-card]", root);

  // Cảnh báo khi máy không có giọng đọc cho ngôn ngữ này (không giả lập âm thanh)
  const voiceNote = () => {
    const el = $("[data-voice]", root); if (!el) return;
    el.innerHTML = !ttsSupported() ? `<div class="notice">${icon("alert")}<div>Trình duyệt này không hỗ trợ đọc thành tiếng nên không luyện nghe được.</div></div>`
      : !hasVoice(lang) ? `<div class="notice">${icon("alert")}<div><b>Thiết bị chưa có giọng ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"}.</b> ${esc(installTip())}</div></div>` : "";
  };
  voiceNote();
  const offVoices = onVoices(voiceNote);

  async function progressLine() {
    const logs = (await db.getAll("reviewLog", "lang", lang)).filter((l) => l.kind === "sentence" && String(l.mode).startsWith("listen"));
    const ids = new Set(logs.map((l) => l.itemId));
    const today = new Date().setHours(0, 0, 0, 0);
    const t = logs.filter((l) => l.at >= today);
    const el = $("[data-prog]", root);
    if (el) el.textContent = `Đã luyện nghe ${ids.size.toLocaleString("vi-VN")}/${items.length.toLocaleString("vi-VN")} câu · hôm nay ${t.length} lượt, đúng ${t.filter((l) => l.ok).length}`;
  }

  function drawFilters() {
    const c = counts(items, pm);
    $("[data-levels]", root).innerHTML = [["all", "Mọi cấp"], ...levelsOf(lang, items)].map(([v, l]) =>
      `<button type="button" class="filter-chip${prefs.level === v ? " on" : ""}" data-level="${v}">${l}</button>`).join("");
    $("[data-filters]", root).innerHTML = FILTERS.map(([v, l]) =>
      `<button type="button" class="filter-chip${prefs.filter === v ? " on" : ""}" data-filter="${v}">${l} <small>${c[v]}</small></button>`).join("");
  }
  const posKey = () => `${prefs.mode}|${prefs.level}|${prefs.filter}`;
  const persist = () => { if (list[idx]) prefs.pos[posKey()] = list[idx].id; savePrefs("listening", lang, prefs); };
  function rebuild() {
    list = filterSentences(items, pm, prefs);
    const want = prefs.pos[posKey()];
    idx = Math.max(0, list.findIndex((x) => x.id === want));
    drawFilters(); show();
  }
  const applyToggles = () => { card.classList.toggle("show-text", prefs.showText); card.classList.toggle("show-vi", prefs.showVi); };
  applyToggles();

  async function show() {
    stopSpeak();
    const it = list[idx];
    if (!it) { card.innerHTML = empty("Trống", "Không có câu nào ở mục này.", "", "headphones"); return; }
    persist();
    card.dataset.id = it.id;
    const toks = await tokensOf(it);
    if (dead || list[idx] !== it) return;
    // từ bị che: từ mới (*) của câu; câu không có từ mới → che từ dài nhất
    let gapIdx = toks.findIndex((t) => t.target);
    if (gapIdx < 0) gapIdx = toks.reduce((b, t, i) => (!t.punct && (b < 0 || [...t.text].length > [...toks[b].text].length) ? i : b), -1);
    st = { it, toks, gapIdx, plays: 0, revealed: false, answered: false, hinted: false, tries: 0 };
    card.classList.remove("revealed");
    const p = pm.get(it.id), sx = status(p);
    const gapToks = toks.map((t, i) => (i === gapIdx ? { ...t, target: true } : { ...t, target: false }));
    card.innerHTML = `<div class="sent-head"><span class="count-line"><b>${idx + 1}</b>/${list.length}</span>${levelChip(it)}
        <span class="chip ${sx === "new" ? "" : "chip-acc"}">${STATUS_LABEL[sx]}</span><span class="grow"></span>
        <button type="button" class="icon-btn${p?.hard ? " on" : ""}" data-act="hard" aria-pressed="${!!p?.hard}" title="Lưu vào câu khó">${icon("flag")}</button>
        <button type="button" class="icon-btn${p?.fav ? " on" : ""}" data-act="fav" aria-pressed="${!!p?.fav}" title="Yêu thích">${icon("star")}</button></div>
      <div class="listen-play">
        <button type="button" class="play-big" data-act="play" ${ttsSupported() ? "" : "disabled"} aria-label="Nghe câu">${icon("play")}</button>
        <div><b data-plays>Chưa nghe</b><p class="muted small">Space: nghe lại · tốc độ ${prefs.rate.replace(".", ",")}×</p></div>
        <button type="button" class="btn btn-ghost btn-sm" data-act="slow">${icon("clock")} Chậm 0,6×</button>
      </div>
      ${prefs.mode === "gap" ? `
        <div class="listen-text gap-mode">${sentenceHtml(it, gapToks, { hideTarget: true })}<p class="sent-vi">${esc(it.vi)}</p></div>
        <div class="type-box"><input class="input" data-in autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${lang === "zh" ? "Gõ từ còn thiếu (pinyin không dấu hoặc chữ Hán)" : "Gõ từ còn thiếu"}" aria-label="Từ còn thiếu">
          <button type="button" class="btn btn-primary" data-act="check">Kiểm tra</button></div>
        <p class="type-feedback" data-fb></p>
        <div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-act="hint">${icon("bulb")} Gợi ý chữ đầu</button><button type="button" class="btn btn-ghost btn-sm" data-act="idk">Không biết</button></div>
        <div class="listen-answer"><span class="muted small">Câu đầy đủ</span>${sentenceHtml(it, toks)}</div>`
      : `
        <div class="listen-text">${sentenceHtml(it, toks)}<p class="sent-vi">${esc(it.vi)}</p></div>
        <div class="btn-row center"><button type="button" class="btn btn-soft" data-act="reveal">${icon("eye")} Hiện câu & bản dịch</button></div>
        <div class="listen-grade"><p class="muted small">Bạn nghe được bao nhiêu?</p><div class="self-grade">
          <button type="button" class="btn btn-ghost" data-grade="1">Không nghe ra</button>
          <button type="button" class="btn btn-ghost" data-grade="2">Một phần</button>
          <button type="button" class="btn btn-primary" data-grade="3">Nghe hiểu hết</button></div></div>`}
      <div class="sent-nav"><button type="button" class="btn btn-ghost" data-act="prev">${icon("left")} Câu trước</button><button type="button" class="btn btn-ghost" data-act="next">Câu sau ${icon("right")}</button></div>`;
    const inp = $("[data-in]", card);
    if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); check(); } });
    // tự phát khi chuyển câu bằng thao tác (lần mở trang đầu thì chờ bấm — trình duyệt chặn âm thanh tự phát)
    if (autoNext) play();
  }

  async function play(rate) {
    if (!st) return;
    st.plays++;
    const el = $("[data-plays]", card); if (el) el.textContent = `Đã nghe ${st.plays} lần`;
    card.dataset.busy = "1";
    try { await speak(st.it.text, lang, { rate: rate || +prefs.rate }); }
    catch (e) { toast(e.message, "error"); }
    finally { delete card.dataset.busy; }
  }
  function reveal() { st.revealed = true; card.classList.add("revealed"); }
  async function grade(g, mode) {
    if (!st || st.answered) return;
    st.answered = true;
    await answer(st.it, g, { mode });
    if (g === GRADES.again) await patch(st.it, { hard: true });
    drawFilters(); progressLine();
  }
  async function check() {
    const inp = $("[data-in]", card), fb = $("[data-fb]", card);
    if (!inp || st.answered || !inp.value.trim()) return;
    const tok = st.toks[st.gapIdx];
    if (tokenCorrect(tok, lang, inp.value)) {
      sfx("ok"); fb.className = "type-feedback ok"; fb.textContent = "Chính xác!";
      inp.disabled = true; reveal();
      await grade(st.hinted || st.tries || st.plays > 3 ? GRADES.hard : GRADES.good, "listen-gap");
    } else {
      st.tries++; sfx("bad"); fb.className = "type-feedback"; fb.textContent = st.tries >= 3 ? "Chưa đúng — thử nghe chậm hoặc bấm “Không biết”." : "Chưa đúng, nghe lại và thử lần nữa.";
    }
  }

  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act],[data-level],[data-filter],[data-grade],[data-tg]");
    if (!b) return;
    if (b.dataset.level) { prefs.level = b.dataset.level; persist(); return rebuild(); }
    if (b.dataset.filter) { prefs.filter = b.dataset.filter; persist(); return rebuild(); }
    if (b.dataset.tg) {
      const k = b.dataset.tg === "text" ? "showText" : "showVi";
      prefs[k] = !prefs[k]; persist();
      b.setAttribute("aria-pressed", prefs[k]); b.querySelector("svg").outerHTML = icon(prefs[k] ? "eye" : "eyeOff");
      return applyToggles();
    }
    if (b.dataset.grade) { await grade(+b.dataset.grade, "listen-comp"); return go(1); }
    const it = st?.it;
    switch (b.dataset.act) {
      case "play": return play();
      case "slow": return play(0.6);
      case "reveal": return reveal();
      case "check": return check();
      case "hint": {
        const t = st.toks[st.gapIdx]; st.hinted = true;
        const fb = $("[data-fb]", card); fb.className = "type-feedback";
        fb.textContent = lang === "zh" ? `Chữ đầu: ${[...t.text][0]}${t.py ? " (" + t.py.split(" ")[0] + ")" : ""}` : `Bắt đầu bằng: ${t.text.slice(0, Math.max(1, Math.ceil(t.text.length / 3)))}…`;
        return;
      }
      case "idk": {
        const inp = $("[data-in]", card); if (inp) inp.disabled = true;
        reveal(); await grade(GRADES.again, "listen-gap");
        const fb = $("[data-fb]", card); fb.className = "type-feedback"; fb.textContent = `Đáp án: ${st.toks[st.gapIdx].text} — đã lưu vào Câu khó`;
        return;
      }
      case "prev": return go(-1);
      case "next": return go(1);
      case "fav": case "hard": {
        const k = b.dataset.act, p = pm.get(it.id);
        await patch(it, { [k]: !p?.[k] });
        const on = !!pm.get(it.id)?.[k]; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
        return drawFilters();
      }
    }
  });
  function go(delta) {
    if (!list.length) return;
    autoNext = true;
    const cur = list[idx];
    if (prefs.filter !== "all") {
      const fresh = filterSentences(items, pm, prefs);
      let at = fresh.indexOf(cur);
      if (at === -1) at = Math.min(idx, fresh.length) - (delta > 0 ? 1 : 0);
      list = fresh;
      if (!list.length) { idx = 0; drawFilters(); return show(); }
      idx = ((at + delta) % list.length + list.length) % list.length;
    } else idx = (idx + delta + list.length) % list.length;
    drawFilters(); show();
  }
  onSeg(root, "mode", (v) => { prefs.mode = v; persist(); rebuild(); });
  onSeg(root, "rate", (v) => { prefs.rate = v; persist(); const s = card.querySelector(".listen-play .small"); if (s) s.textContent = `Space: nghe lại · tốc độ ${v.replace(".", ",")}×`; });
  const onKey = (e) => {
    if (e.target.closest("input,textarea,select") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); play(); }
    else if (e.key === "PageDown" || e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "PageUp" || e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };
  document.addEventListener("keydown", onKey);
  rebuild(); progressLine();
  return () => { dead = true; offVoices(); document.removeEventListener("keydown", onKey); stopSpeak(); };
}
