// Luyện câu: (1) Đọc & ghi âm — nghe câu mẫu, ẩn/hiện bản dịch và pinyin/IPA, đọc to và ghi âm, tự đánh giá;
// (2) Nghe chép — giữ nguyên cách chơi của trang Luyện câu cũ: nhìn nghĩa tiếng Việt, gõ lại từng từ (pinyin không dấu hoặc chữ Hán).
import { answer, patch, progressMap } from "../core/progress.js";
import { GRADES, status, STATUS_LABEL } from "../core/srs.js";
import { speak, stopSpeak, sfx, ttsSupported } from "../core/audio.js";
import { getSettings, setSetting } from "../core/settings.js";
import { tokenCorrect, HAN } from "../core/sentence.js";
import * as activity from "../core/activity.js";
import { releaseMic } from "../core/recorder.js";
import { mountRecBox } from "../ui/recbox.js";
import { $, $$, icon, esc, toast, seg, onSeg, empty, loading } from "../ui/ui.js";
import { FILTERS, loadSentences, filterSentences, counts, levelsOf, levelChip, tokensOf, sentenceHtml, loadPrefs, savePrefs } from "./sentkit.js";

const DEF = { mode: "read", level: "all", filter: "all", showVi: true, typing: "full", auto: true, pos: {} };

export async function render(root, ctx) {
  const lang = ctx.lang;
  root.innerHTML = loading("Đang tải kho câu…");
  const [{ items, pm }, settings] = await Promise.all([loadSentences(lang), getSettings()]);
  const prefs = await loadPrefs("sentences", lang, DEF);
  if (ctx.query.get("mode")) prefs.mode = ctx.query.get("mode") === "dict" ? "dict" : "read";
  let showPy = lang === "zh" ? settings.showPinyin : settings.showIPA;
  let list = [], idx = 0, rec = null, dict = null, dead = false;
  activity.start(lang, "study");

  root.innerHTML = `<div class="page-head"><div><h1>Luyện câu</h1>
      <p class="sub">${items.length.toLocaleString("vi-VN")} câu ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"} · tiến độ riêng cho ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"}</p></div>
      ${seg("mode", [["read", `${icon("mic")} Đọc & ghi âm`], ["dict", `${icon("edit")} Nghe chép`]], prefs.mode)}</div>
    <div class="toolbar sent-toolbar">
      <div class="filters" data-levels></div>
      <div class="filters" data-filters></div>
      <div class="toggles">
        <button type="button" class="icon-btn tg" data-tg="vi" aria-pressed="${prefs.showVi}" title="Ẩn/hiện bản dịch">${icon(prefs.showVi ? "eye" : "eyeOff")}<span>Dịch</span></button>
        <button type="button" class="icon-btn tg" data-tg="py" aria-pressed="${showPy}" title="Ẩn/hiện ${lang === "zh" ? "pinyin" : "IPA"}">${icon(showPy ? "eye" : "eyeOff")}<span>${lang === "zh" ? "Pinyin" : "IPA"}</span></button>
      </div>
    </div>
    <section class="card sent-card" data-card></section>`;
  const card = $("[data-card]", root);
  // ẩn/hiện bằng lớp CSS → không phải vẽ lại thẻ (không mất bản ghi đang dở)
  const applyToggles = () => { card.classList.toggle("no-ann", !showPy); card.classList.toggle("no-vi", !prefs.showVi); };
  applyToggles();

  function drawFilters() {
    const c = counts(items, pm);
    $("[data-levels]", root).innerHTML = [["all", "Mọi cấp"], ...levelsOf(lang, items)].map(([v, l]) =>
      `<button type="button" class="filter-chip${prefs.level === v ? " on" : ""}" data-level="${v}">${l}</button>`).join("");
    $("[data-filters]", root).innerHTML = FILTERS.map(([v, l]) =>
      `<button type="button" class="filter-chip${prefs.filter === v ? " on" : ""}" data-filter="${v}">${l} <small>${c[v]}</small></button>`).join("");
  }
  const posKey = () => `${prefs.mode}|${prefs.level}|${prefs.filter}`;
  function rebuild(keepId) {
    list = filterSentences(items, pm, prefs);
    const want = keepId || prefs.pos[posKey()];
    idx = Math.max(0, list.findIndex((x) => x.id === want));
    if (!want && prefs.filter === "all") { const f = list.findIndex((x) => status(pm.get(x.id)) === "new"); if (f > 0) idx = f; }
    drawFilters();
    show();
  }
  const persist = () => { if (list[idx]) prefs.pos[posKey()] = list[idx].id; savePrefs("sentences", lang, prefs); };

  async function show() {
    stopSpeak();
    if (rec) { await rec.destroy(); rec = null; }
    dict = null;
    card.classList.remove("peek-vi");
    const it = list[idx];
    if (!it) {
      const msg = { new: "Bạn đã học hết các câu ở mục này.", due: "Không có câu nào đến hạn ôn hôm nay.", hard: "Chưa có câu khó. Câu bạn gõ sai, xem gợi ý hoặc tự đánh dấu “Khó” sẽ vào đây.", fav: "Chưa có câu nào gắn ★." }[prefs.filter] || "Không có câu nào ở mục này.";
      card.innerHTML = empty("Trống", msg, "", "chat");
      return;
    }
    persist();
    card.dataset.id = it.id;
    const toks = await tokensOf(it);
    if (dead || list[idx] !== it) return;
    if (prefs.mode === "read") drawRead(it, toks); else drawDict(it, toks);
  }

  // ---------- Đầu thẻ: vị trí, cấp, trạng thái, ★, khó ----------
  const head = (it) => {
    const p = pm.get(it.id), st = status(p);
    return `<div class="sent-head"><span class="count-line"><b>${idx + 1}</b>/${list.length}</span>${levelChip(it)}
      <span class="chip ${st === "new" ? "" : "chip-acc"}">${STATUS_LABEL[st]}</span>
      <span class="grow"></span>
      <button type="button" class="icon-btn${p?.hard ? " on" : ""}" data-act="hard" aria-pressed="${!!p?.hard}" title="Đánh dấu câu khó">${icon("flag")}</button>
      <button type="button" class="icon-btn${p?.fav ? " on" : ""}" data-act="fav" aria-pressed="${!!p?.fav}" title="Yêu thích">${icon("star")}</button></div>`;
  };
  const nav = (extra = "") => `<div class="sent-nav">
      <button type="button" class="btn btn-ghost" data-act="prev" aria-label="Câu trước">${icon("left")}</button>
      <button type="button" class="btn btn-soft" data-act="say" ${ttsSupported() ? "" : "disabled"}>${icon("volume")} Nghe</button>
      <button type="button" class="btn btn-ghost" data-act="slow" ${ttsSupported() ? "" : "disabled"} title="Đọc chậm (0,6×)">${icon("clock")} Chậm</button>
      ${extra}
      <button type="button" class="btn btn-ghost" data-act="next" aria-label="Câu sau">${icon("right")}</button></div>`;

  function drawRead(it, toks) {
    card.innerHTML = `${head(it)}
      ${sentenceHtml(it, toks)}
      <p class="sent-vi">${esc(it.vi)}</p>
      <button type="button" class="btn btn-ghost btn-sm reveal-vi" data-act="peek">${icon("eye")} Xem bản dịch</button>
      ${nav()}
      <div class="sent-sec"><h3>Đọc to và ghi âm</h3><p class="muted small">Nghe mẫu → bấm Ghi âm và đọc lại → nghe so sánh. Ứng dụng <b>không chấm điểm phát âm</b>; bạn tự so sánh và tự đánh giá.</p><div data-rec></div></div>
      <div class="sent-sec"><h3>Tự đánh giá lần luyện này</h3>
        <div class="self-grade">
          <button type="button" class="btn btn-ghost" data-grade="1">Chưa ổn</button>
          <button type="button" class="btn btn-ghost" data-grade="2">Tạm được</button>
          <button type="button" class="btn btn-primary" data-grade="3">Đọc tốt</button>
        </div><p class="muted small">Kết quả này xếp lịch ôn câu (“Chưa ổn” → câu vào mục Câu khó).</p></div>`;
    rec = mountRecBox($("[data-rec]", card), { refId: it.id, lang, mode: "read", playOriginal: () => say(it) });
  }

  // ---------- Nghe chép ----------
  function drawDict(it, toks) {
    const slots = toks.map((t, i) => (!t.punct && (prefs.typing === "full" || t.target) ? i : -1)).filter((i) => i >= 0);
    if (!slots.length) toks.forEach((t, i) => { if (!t.punct) slots.push(i); });
    dict = { it, toks, slots, pos: 0, hinted: new Set(), wrongs: 0, done: false };
    card.innerHTML = `${head(it)}
      <div class="dict-prompt"><span class="muted small">Nghe (và xem nghĩa tiếng Việt nếu bật “Dịch”) — gõ lại câu ${lang === "zh" ? "tiếng Trung bằng pinyin không dấu hoặc chữ Hán" : "tiếng Anh"}</span>
        <p class="sent-vi big">${esc(it.vi)}</p>
        <button type="button" class="btn btn-ghost btn-sm reveal-vi" data-act="peek">${icon("eye")} Xem nghĩa</button></div>
      <div class="dict-rows" data-rows></div>
      <div class="dict-opts">${seg("typing", [["full", "Gõ cả câu"], ["target", "Chỉ từ mới"]], prefs.typing)}
        <label class="switch-row"><input type="checkbox" data-auto ${prefs.auto ? "checked" : ""}> Tự đọc câu khi xong</label></div>
      ${nav(`<button type="button" class="btn btn-ghost" data-act="hint" title="Gợi ý (Shift+Enter)">${icon("bulb")} Gợi ý</button>`)}
      <p class="kbd-hint">Enter: kiểm tra · Shift+Enter: gợi ý · Ctrl+Enter: nghe · PageUp/PageDown: chuyển câu</p>
      <div data-sum></div>`;
    onSeg(card, "typing", (v) => { prefs.typing = v; persist(); show(); });
    $("[data-auto]", card).addEventListener("change", (e) => { prefs.auto = e.target.checked; persist(); });
    drawSlots();
  }
  const slotW = (t) => lang === "en" ? Math.max(t.text.length * 0.62, 2.2) : Math.max([...t.text].length * 1.25, (t.key || "").length * 0.62, 2.4);
  function drawSlots() {
    const d = dict, rows = $("[data-rows]", card);
    const cur = d.slots[d.pos];
    rows.innerHTML = `<p class="dict-line ${lang}">${d.toks.map((t, i) => {
      if (t.punct) return `<span class="punct">${esc(t.text)}</span>`;
      const s = d.slots.indexOf(i);
      const ann = `<small class="ann">${esc((lang === "zh" ? t.py : t.ipa) || "")}</small>`;
      if (s === -1 || s < d.pos) return `<span class="slot done${s === -1 ? " given" : ""}${d.hinted.has(s) ? " hinted" : ""}${t.target ? " target" : ""}">${ann}<span class="w">${esc(t.text)}</span></span>`;
      if (i === cur) return `<span class="slot cur${t.target ? " target" : ""}" style="width:${Math.max(slotW(t), lang === "zh" ? 3.4 : 2.4)}em"><input data-in type="text" size="1" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${lang === "zh" ? 'placeholder="pinyin"' : ""} aria-label="${lang === "zh" ? "Gõ từ tiếng Trung (pinyin hoặc chữ Hán)" : "Gõ từ tiếng Anh"}"></span>`;
      return `<span class="slot empty${t.target ? " target" : ""}" style="min-width:${slotW(t)}em"></span>`;
    }).join(lang === "zh" ? "" : " ")}</p>`;
    const inp = $("[data-in]", rows);
    if (inp) { bindInput(inp); inp.focus({ preventScroll: true }); }
  }
  function bindInput(inp) {
    let composing = false, composedAt = 0;
    const cur = () => dict.toks[dict.slots[dict.pos]];
    const tryAuto = () => { if (tokenCorrect(cur(), lang, inp.value)) advance(); };
    inp.addEventListener("compositionstart", () => { composing = true; });
    inp.addEventListener("compositionend", () => { composing = false; composedAt = Date.now(); tryAuto(); });
    inp.addEventListener("input", () => { inp.parentElement.classList.remove("wrong"); if (!composing) tryAuto(); });
    inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      // Enter dùng để chốt chữ trong bộ gõ tiếng Trung không được tính là trả lời
      if (e.isComposing || composing || e.keyCode === 229 || Date.now() - composedAt < 80) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { say(dict.it); return; }
      if (e.shiftKey) { hint(); return; }
      if (!inp.value.trim()) return;
      if (tokenCorrect(cur(), lang, inp.value)) { advance(); return; }
      dict.wrongs++; sfx("bad");
      const p = inp.parentElement; p.classList.remove("wrong"); void p.offsetWidth; p.classList.add("wrong");
      if (lang === "zh" && !HAN.test(inp.value) && !cur().key) toast("Chưa tải được bộ pinyin — hãy gõ chữ Hán", "error");
    });
  }
  function advance() {
    dict.pos++;
    if (dict.pos >= dict.slots.length) finishDict(); else drawSlots();
  }
  function hint() {
    if (!dict || dict.done) return;
    const t = dict.toks[dict.slots[dict.pos]];
    dict.hinted.add(dict.pos);
    toast(lang === "zh" ? `Gợi ý: ${t.text}  ${t.py || ""}` : `Gợi ý: ${t.text}`, "info", 2500);
    if (lang === "zh") speak(t.text, lang).catch(() => {});
    advance();
  }
  async function finishDict() {
    const d = dict; d.done = true;
    drawSlots();
    const miss = d.wrongs + d.hinted.size;
    const grade = miss === 0 ? GRADES.good : miss <= 2 ? GRADES.hard : GRADES.again;
    sfx(miss === 0 ? "ok" : "bad");
    const p = await answer(d.it, grade, { mode: "dictation" });
    if (miss > 0) await patch(d.it, { hard: true }); else if (p.hard) await patch(d.it, { hard: false });
    const t = d.toks.find((x) => x.target);
    $("[data-sum]", card).innerHTML = `<div class="dict-sum ${miss ? "bad" : "good"}">
      ${t ? `<div class="sum-word"><span class="muted small">Từ mới của câu</span><b>${esc(t.text)}</b>${t.py ? `<span>${esc(t.py)}</span>` : ""}${t.ipa ? `<span>${esc(t.ipa)}</span>` : ""}</div>` : ""}
      <p>Sai ${d.wrongs} lần · Gợi ý ${d.hinted.size} lần → ${miss ? "đã thêm vào <b>Câu khó</b>" : "đúng hết"}. Ôn lại sau ${p.ivl === 0 ? "hôm nay" : p.ivl + " ngày"}.</p>
      <button type="button" class="btn btn-primary" data-act="next" data-go>Câu tiếp ${icon("right")}</button></div>`;
    drawFilters();
    setTimeout(() => $("[data-go]", card)?.focus({ preventScroll: true }), 0);
    if (prefs.auto) say(d.it);
  }

  // ---------- Hành động ----------
  async function say(it, rate) {
    try { await speak(it.text, lang, rate ? { rate } : {}); } catch (e) { toast(e.message, "error"); }
  }
  async function go(delta) {
    if (!list.length) return;
    // ở các mục lọc theo trạng thái: dựng lại danh sách để bỏ câu đã rời mục
    const cur = list[idx];
    if (prefs.filter !== "all") {
      const fresh = filterSentences(items, pm, prefs);
      let at = fresh.indexOf(cur);
      if (at === -1) at = Math.min(idx, fresh.length) - (delta > 0 ? 1 : 0);
      list = fresh;
      if (!list.length) { idx = 0; drawFilters(); return show(); }
      idx = ((at + delta) % list.length + list.length) % list.length;
    } else idx = (idx + delta + list.length) % list.length;
    drawFilters();
    show();
  }
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act],[data-level],[data-filter],[data-grade],[data-tg]");
    if (!b) return;
    const it = list[idx];
    if (b.dataset.level) { prefs.level = b.dataset.level; persist(); return rebuild(); }
    if (b.dataset.filter) { prefs.filter = b.dataset.filter; persist(); return rebuild(); }
    if (b.dataset.tg) {
      let on;
      if (b.dataset.tg === "vi") { on = prefs.showVi = !prefs.showVi; persist(); }
      else { on = showPy = !showPy; setSetting(lang === "zh" ? "showPinyin" : "showIPA", showPy); }
      b.setAttribute("aria-pressed", on); b.querySelector("svg").outerHTML = icon(on ? "eye" : "eyeOff");
      applyToggles();
      return;
    }
    if (b.dataset.grade) {
      const g = +b.dataset.grade;
      await answer(it, g, { mode: "read" });
      if (g === GRADES.again) await patch(it, { hard: true });
      toast(g === 1 ? "Đã lưu vào Câu khó" : "Đã lưu kết quả", "success", 1500);
      return go(1);
    }
    switch (b.dataset.act) {
      case "prev": return go(-1);
      case "next": return go(1);
      case "say": return say(it);
      case "slow": return say(it, 0.6);
      case "hint": return hint();
      case "peek": { card.classList.add("peek-vi"); return; }
      case "fav": case "hard": {
        const p = pm.get(it.id), k = b.dataset.act;
        await patch(it, { [k]: !p?.[k] });
        const on = !!pm.get(it.id)?.[k];
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
        drawFilters(); return;
      }
    }
  });
  onSeg(root, "mode", (v) => { prefs.mode = v; persist(); rebuild(list[idx]?.id); });
  const onKey = (e) => {
    if (e.key === "PageDown") { e.preventDefault(); go(1); }
    else if (e.key === "PageUp") { e.preventDefault(); go(-1); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && list[idx]) { e.preventDefault(); say(list[idx]); }
  };
  document.addEventListener("keydown", onKey);

  rebuild();
  return () => { dead = true; document.removeEventListener("keydown", onKey); stopSpeak(); rec?.destroy(); releaseMic(); };
}
