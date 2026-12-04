// Từ vựng: tra cứu, lọc theo cấp/trạng thái, yêu thích, thêm/sửa/ẩn, nghe phát âm, chi tiết từ.
import { getItems, LEVELS, levelLabel, UNVERIFIED, SOURCES, searchKey, tonesOf } from "../core/content.js";
import { progressMap, patch } from "../core/progress.js";
import { status, isDue, STATUS_LABEL, ivlLabel } from "../core/srs.js";
import { getSettings } from "../core/settings.js";
import { speak } from "../core/audio.js";
import * as db from "../core/db.js";
import { esc, fold, normPy, debounce, dayNum, isoFromDayNum, fmtNum, uid, loadScript } from "../core/util.js";
import { icon, toast, modal, confirmDialog, empty, pinyinHtml, hanziHtml } from "../ui/ui.js";

const PAGE = 60;
const state = { zh: { q: "", level: "all", st: "all", shown: PAGE }, en: { q: "", level: "all", st: "all", shown: PAGE } };

const ST_FILTERS = [
  ["all", "Tất cả"], ["new", "Mới"], ["learning", "Đang học"], ["reviewing", "Đang ôn"], ["mastered", "Đã thuộc"],
  ["due", "Cần ôn"], ["fav", "★ Yêu thích"], ["hard", "Hay sai"], ["mine", "Từ của tôi"], ["hidden", "Đã ẩn"],
];

export async function render(root, ctx) {
  if (ctx.params[0]) return renderDetail(root, ctx, ctx.params[0]);
  const lang = ctx.lang, F = state[lang];
  const settings = await getSettings();
  let items = await getItems(lang, "word", { includeDeleted: true });
  let pm = await progressMap(lang);
  const today = dayNum();

  root.innerHTML = `
  <div class="page-head"><div><h1>Từ vựng</h1><p class="sub">${lang === "zh" ? "HSK 3.0 · chữ Hán, pinyin, nghĩa tiếng Việt" : "CEFR-J A1–B2 + bộ IELTS cốt lõi · IPA, nghĩa tiếng Việt"}</p></div>
    <div class="btn-row"><button class="btn btn-ghost" data-act="practice">${icon("cards")} Luyện danh sách này</button><button class="btn btn-primary" data-act="add">${icon("plus")} Thêm từ</button></div></div>
  <div class="toolbar">
    <label class="search"><span class="sr-only">Tìm từ</span>${icon("search")}<input class="input" type="search" placeholder="${lang === "zh" ? "Tìm chữ Hán, pinyin (không dấu cũng được), nghĩa…" : "Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…"}" value="${esc(F.q)}" data-q autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  </div>
  <div class="filters" data-levels style="margin-bottom:8px"></div>
  <div class="filters" data-status style="margin-bottom:14px"></div>
  <p class="count-line" data-count></p>
  <div class="word-list" data-list></div>
  <div class="load-more" data-more></div>`;

  const $q = root.querySelector("[data-q]"), $list = root.querySelector("[data-list]");

  function stOf(it) { const p = pm.get(it.id); return { p, s: status(p) }; }
  function matchSt(it) {
    const { p, s } = stOf(it);
    if (F.st === "hidden") return it.deleted;
    if (it.deleted) return false;
    switch (F.st) {
      case "all": return true;
      case "due": return isDue(p, today);
      case "fav": return !!p?.fav;
      case "hard": return !!(p?.hard || p?.wrong);
      case "mine": return !!it.custom;
      default: return s === F.st;
    }
  }
  function matchQ(it) {
    if (!F.q) return true;
    const q = F.q.trim().toLowerCase();
    const key = searchKey(it);
    if (key.includes(q)) return true;
    const fq = fold(q);
    if (fold(key).includes(fq)) return true;
    if (lang === "zh" && it.py) { const nq = normPy(q); if (nq && normPy(it.py).startsWith(nq)) return true; }
    return false;
  }
  function filtered() {
    const pool = items.filter((it) => matchQ(it) && matchSt(it));
    // tìm kiếm: ưu tiên khớp chính xác mặt chữ
    if (F.q) {
      const q = F.q.trim().toLowerCase(), nq = normPy(q), fq = fold(q);
      const rank = (it) => {
        const w = it.word.toLowerCase();
        if (w === q) return 0;
        if (lang === "zh" && nq && it.py && it.py.split(" / ").some((r) => normPy(r) === nq)) return 1;
        if (fold(it.vi).split(/[,;]\s*/).some((m) => m.trim() === fq)) return 2;
        if (w.startsWith(q)) return 3;
        return 4;
      };
      pool.sort((a, b) => rank(a) - rank(b));
    }
    return pool;
  }

  function draw() {
    const base = filtered();
    const counts = {};
    for (const it of base) counts[it.level] = (counts[it.level] || 0) + 1;
    const levels = [...LEVELS[lang], { id: UNVERIFIED, label: "Chưa xác định" }].filter((l) => l.id !== UNVERIFIED || counts[UNVERIFIED]);
    root.querySelector("[data-levels]").innerHTML = [["all", "Tất cả cấp", base.length], ...levels.map((l) => [l.id, l.label, counts[l.id] || 0])]
      .map(([id, l, n]) => `<button class="filter-chip ${F.level === id ? "on" : ""}" data-level="${esc(id)}">${esc(l)}<span class="n">${fmtNum(n)}</span></button>`).join("");
    root.querySelector("[data-status]").innerHTML = ST_FILTERS.map(([id, l]) => `<button class="filter-chip ${F.st === id ? "on" : ""}" data-st="${id}">${l}</button>`).join("");
    const list = F.level === "all" ? base : base.filter((it) => it.level === F.level);
    root.querySelector("[data-count]").textContent = `${fmtNum(list.length)} từ${F.q ? ` khớp “${F.q}”` : ""}`;
    if (!list.length) {
      $list.innerHTML = empty(F.q ? "Không tìm thấy từ" : "Chưa có từ nào ở mục này",
        F.q ? "Thử bỏ dấu, gõ pinyin không dấu, hoặc chọn “Tất cả cấp”." : F.st === "due" ? "Không có từ nào đến hạn ôn. Tuyệt!" : "",
        F.q ? `<button class="btn btn-primary btn-sm" data-act="add-q">${icon("plus")} Thêm “${esc(F.q)}”</button>` : "", "search");
      root.querySelector('[data-act="add-q"]')?.addEventListener("click", () => openEditor(lang, null, { word: F.q }).then(reload));
      root.querySelector("[data-more]").innerHTML = "";
      ctx.currentList = [];
      return;
    }
    ctx.currentList = list;
    $list.innerHTML = list.slice(0, F.shown).map((it) => row(it, stOf(it), settings, today)).join("");
    root.querySelector("[data-more]").innerHTML = list.length > F.shown ? `<button class="btn btn-ghost" data-act="more">Xem thêm (${fmtNum(list.length - F.shown)} từ)</button>` : "";
  }

  async function reload() { items = await getItems(lang, "word", { includeDeleted: true }); pm = await progressMap(lang); draw(); }

  $q.addEventListener("input", debounce(() => { F.q = $q.value; F.shown = PAGE; draw(); }, 160));
  root.addEventListener("click", async (e) => {
    const t = e.target.closest("button, [data-open]");
    if (!t) return;
    if (t.dataset.level) { F.level = t.dataset.level; F.shown = PAGE; draw(); return; }
    if (t.dataset.st) { F.st = t.dataset.st; F.shown = PAGE; draw(); return; }
    if (t.dataset.act === "more") { F.shown += PAGE * 2; draw(); return; }
    if (t.dataset.act === "add") { if (await openEditor(lang)) reload(); return; }
    if (t.dataset.act === "practice") {
      const ids = (ctx.currentList || []).filter((i) => !i.deleted).map((i) => i.id);
      if (!ids.length) { toast("Danh sách đang trống"); return; }
      sessionStorage.setItem("reviewIds", JSON.stringify(ids.slice(0, 500)));
      ctx.navigate("#/review?src=list"); return;
    }
    const id = t.closest("[data-id]")?.dataset.id;
    const it = id && items.find((x) => x.id === id);
    if (!it) return;
    if (t.dataset.say != null) { e.stopPropagation(); say(it); return; }
    if (t.dataset.fav != null) {
      e.stopPropagation();
      const p = await patch(it, { fav: !pm.get(it.id)?.fav });
      t.classList.toggle("on", !!p.fav); t.setAttribute("aria-pressed", !!p.fav);
      return;
    }
    ctx.navigate("#/vocab/" + encodeURIComponent(it.id));
  });
  root.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-open]")) { e.preventDefault(); e.target.click(); } });
  draw();
}

function row(it, { p, s }, settings, today) {
  const zh = it.lang === "zh";
  const due = isDue(p, today);
  const dot = due ? "due" : s;
  const sub = zh ? (settings.showPinyin ? `<span class="w-py">${pinyinHtml(it.py)}</span>` : "") : (settings.showIPA && it.ipa ? `<span class="w-py muted">/${esc(it.ipa)}/</span>` : "");
  return `<div class="word-row" role="button" tabindex="0" data-open data-id="${esc(it.id)}" ${it.deleted ? 'style="opacity:.55"' : ""}>
    <span class="status-dot ${dot}" title="${due ? "Đến hạn ôn" : STATUS_LABEL[s]}"></span>
    <div class="w-main"><div class="w-head"><span class="w-word ${zh ? "zh" : ""}">${zh ? hanziHtml(it.word, it.py) : esc(it.word)}</span>${sub}</div>
      <div class="w-vi">${esc(it.vi)}</div></div>
    <div class="w-meta"><span class="chip">${esc(levelLabel(it.lang, it.level))}${it.ielts ? " · IELTS" : ""}</span>${it.autoVi && !it.edited ? `<span class="chip chip-warn" title="Nghĩa tiếng Việt lấy tự động từ từ điển CVDICT, chưa soát tay">nghĩa tự động</span>` : ""}
      <span style="display:flex"><button class="icon-btn" data-say aria-label="Nghe">${icon("volume")}</button>
      <button class="icon-btn ${p?.fav ? "on" : ""}" data-fav aria-pressed="${!!p?.fav}" aria-label="Yêu thích">${icon("star")}</button></span></div>
  </div>`;
}

const say = (it) => speak(it.word, it.lang).catch((e) => toast(e.message, "error"));

// ---------- Chi tiết ----------
async function renderDetail(root, ctx, id) {
  const lang = id.startsWith("en:") ? "en" : "zh";
  const items = await getItems(lang, "word", { includeDeleted: true });
  const it = items.find((x) => x.id === id);
  if (!it) {
    root.innerHTML = empty("Không tìm thấy từ", "Từ này có thể đã bị xóa.", `<a class="btn btn-ghost" href="#/vocab">${icon("left")} Về danh sách</a>`, "search");
    return;
  }
  const pm = await progressMap(lang);
  const p = pm.get(id), s = status(p), today = dayNum();
  const zh = lang === "zh";
  let exPy = it.exPy || "";
  if (zh && it.exText && !exPy) {
    try { await loadScript("../vendor/pinyin-pro.js"); exPy = window.pinyinPro.pinyin(it.exText.replace(/[，。？！、：；“”]/g, " ")); } catch {}
  }
  const tones = zh ? tonesOf(it.py.split(" / ")[0]) : [];

  root.innerHTML = `
  <div class="page-head"><a class="btn btn-ghost btn-sm" href="#/vocab">${icon("left")} Danh sách</a>
    <div class="btn-row"><button class="btn btn-ghost btn-sm" data-act="edit">${icon("edit")} Sửa</button>
    ${it.deleted ? `<button class="btn btn-ghost btn-sm" data-act="restore">${icon("refresh")} Khôi phục</button>` : `<button class="btn btn-ghost btn-sm" data-act="delete" style="color:var(--bad)">${icon("trash")} ${it.custom ? "Xóa" : "Ẩn"}</button>`}</div></div>
  <section class="card word-detail">
    <div class="wd-head">
      <div style="flex:1;min-width:0"><div class="wd-word ${zh ? "zh" : ""}">${zh ? hanziHtml(it.word, it.py) : esc(it.word)}</div>
        <div class="wd-py">${zh ? pinyinHtml(it.py) : it.ipa ? `<span class="muted">/${esc(it.ipa)}/</span>` : `<span class="muted" style="font-size:14px">Chưa có IPA</span>`}</div></div>
      <button class="btn btn-soft" data-act="say">${icon("volume")} Nghe</button>
      <button class="icon-btn ${p?.fav ? "on" : ""}" data-act="fav" aria-pressed="${!!p?.fav}" aria-label="Yêu thích" style="width:46px;height:46px">${icon("star")}</button>
    </div>
    <div class="wd-section"><h4>Nghĩa tiếng Việt</h4><div style="font-size:18px;font-weight:600">${esc(it.vi)}</div>${it.gloss ? `<div class="muted" style="font-size:14px;margin-top:2px">EN: ${esc(it.gloss)}</div>` : ""}</div>
    <div class="wd-section"><dl class="kv">
      <dt>Loại từ</dt><dd>${esc(it.pos || "—")}</dd>
      ${zh ? `<dt>Thanh điệu</dt><dd>${tones.map((t) => `<span class="t${t}">${t === 5 ? "nhẹ" : t}</span>`).join(" · ")}</dd>` : ""}
      <dt>Cấp độ</dt><dd>${esc(levelLabel(lang, it.level))}${it.ieltsBand ? ` · IELTS cốt lõi: ${esc(it.ieltsBand)}` : ""}</dd>
      ${it.autoVi && !it.edited ? `<dt>Nghĩa</dt><dd><span class="chip chip-warn">tự động, chưa soát tay</span> — nếu thấy chưa đúng, bấm Sửa để chỉnh (dữ liệu gốc vẫn giữ nguyên)</dd>` : ""}
      <dt>Trạng thái</dt><dd>${STATUS_LABEL[s]}${isDue(p, today) ? ' · <span class="chip chip-bad">đến hạn ôn</span>' : ""}</dd>
      ${p && s !== "new" ? `<dt>Lịch ôn</dt><dd>Khoảng cách ${ivlLabel(p.ivl)} · lần tới ${isoFromDayNum(p.due).split("-").reverse().join("/")} · ${p.reps} lượt, sai ${p.wrong || 0}</dd>` : ""}
    </dl></div>
    ${it.exText ? `<div class="wd-section"><h4>Ví dụ</h4><div class="wd-ex">
      <div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1"><div class="ex-main ${zh ? "zh" : ""}">${esc(it.exText)}</div>${exPy ? `<div class="ex-py muted">${esc(exPy)}</div>` : ""}<div class="ex-vi">${esc(it.exVi || "")}</div></div>
      <button class="icon-btn" data-act="say-ex" aria-label="Nghe ví dụ">${icon("volume")}</button></div></div>
      ${zh && !it.custom ? `<p class="src-note">Ví dụ lấy từ kho câu luyện tập (câu có từ này là từ mới).</p>` : ""}</div>` : `<div class="wd-section"><h4>Ví dụ</h4><p class="muted" style="font-size:14px">Chưa có ví dụ đáng tin cậy cho từ này. Bạn có thể thêm bằng nút Sửa.</p></div>`}
    <div class="wd-section"><h4>Ghi chú cá nhân</h4>
      <textarea class="input" data-note placeholder="Mẹo nhớ, cách dùng, từ liên quan…">${esc(p?.note || "")}</textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn btn-ghost btn-sm" data-act="note">${icon("check")} Lưu ghi chú</button></div></div>
    <p class="src-note">Nguồn: ${esc(SOURCES[it.src] || it.src)}${it.edited ? " · đã được bạn chỉnh sửa (dữ liệu gốc vẫn giữ nguyên)" : ""}</p>
  </section>`;

  root.addEventListener("click", async (e) => {
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (!a) return;
    if (a === "say") say(it);
    if (a === "say-ex") speak(it.exText, lang).catch((err) => toast(err.message, "error"));
    if (a === "fav") { const np = await patch(it, { fav: !(await progressMap(lang)).get(id)?.fav }); e.target.closest("[data-act]").classList.toggle("on", !!np.fav); }
    if (a === "note") { await patch(it, { note: root.querySelector("[data-note]").value.trim() }); toast("Đã lưu ghi chú", "success", 1500); }
    if (a === "edit") { if (await openEditor(lang, it)) ctx.navigate(location.hash); }
    if (a === "delete") {
      const ok = await confirmDialog(it.custom ? "Xóa từ?" : "Ẩn từ?", it.custom ? `Xóa “${it.word}” khỏi kho từ của bạn? Tiến độ học của từ vẫn được giữ trong bản sao lưu.` : `Ẩn “${it.word}” khỏi danh sách và ôn tập. Dữ liệu gốc không bị xóa; khôi phục ở bộ lọc “Đã ẩn”.`, { ok: it.custom ? "Xóa" : "Ẩn", danger: true });
      if (!ok) return;
      await setDeleted(it, true);
      toast(it.custom ? "Đã xóa" : "Đã ẩn — xem lại ở bộ lọc “Đã ẩn”", "success");
      ctx.navigate("#/vocab");
    }
    if (a === "restore") { await setDeleted(it, false); toast("Đã khôi phục", "success"); ctx.navigate(location.hash); }
  });
}

async function setDeleted(it, deleted) {
  const cur = (await db.get("userItems", it.id)) || { id: it.id, lang: it.lang, kind: "word", fields: {}, createdAt: Date.now() };
  cur.deleted = deleted; cur.updatedAt = Date.now();
  await db.put("userItems", cur);
}

// ---------- Thêm / sửa ----------
export async function openEditor(lang, it = null, preset = {}) {
  const zh = lang === "zh";
  const v = { ...preset, ...(it || {}) };
  const lv = [...LEVELS[lang], { id: UNVERIFIED, label: "Chưa xác định" }];
  const f = (name, label, opts = {}) => `<label class="field ${opts.span ? "span-2" : ""}"><span>${label}${opts.req ? " *" : ""}</span>
    ${opts.area ? `<textarea class="input" name="${name}" rows="2">${esc(v[name] || "")}</textarea>` : `<input class="input" name="${name}" value="${esc(v[name] || "")}" ${opts.attrs || ""}>`}
    ${opts.hint ? `<small>${opts.hint}</small>` : ""}<span class="field-err" data-err="${name}"></span></label>`;
  const body = `<div class="form-grid two">
    ${f("word", zh ? "Chữ Hán" : "Từ tiếng Anh", { req: true, attrs: 'autocomplete="off" autocapitalize="off"' })}
    ${zh ? `<label class="field"><span>Pinyin (có dấu)</span><div style="display:flex;gap:6px"><input class="input" name="py" value="${esc(v.py || "")}" autocomplete="off"><button type="button" class="btn btn-ghost btn-sm" data-auto-py>Tự tạo</button></div><small>Tự tạo bằng thư viện pinyin-pro — hãy kiểm tra chữ đa âm</small></label>`
      : f("ipa", "IPA", { hint: "Chỉ điền khi có nguồn tin cậy (từ điển)" })}
    ${f("vi", "Nghĩa tiếng Việt", { req: true, span: true })}
    ${f("pos", "Loại từ", { hint: "vd: danh từ, động từ" })}
    <label class="field"><span>Cấp độ</span><select class="input" name="level">${lv.map((l) => `<option value="${esc(l.id)}" ${(v.level || UNVERIFIED) === l.id ? "selected" : ""}>${esc(l.label)}</option>`).join("")}</select><small>Chỉ chọn khi có căn cứ</small></label>
    ${f("exText", zh ? "Câu ví dụ (chữ Hán)" : "Câu ví dụ", { span: true, area: true })}
    ${zh ? f("exPy", "Pinyin của ví dụ", { span: true, hint: "Để trống sẽ tự tạo khi xem" }) : ""}
    ${f("exVi", "Dịch nghĩa ví dụ", { span: true, area: true })}
  </div>
  ${it && !it.custom ? `<p class="src-note">Bạn đang sửa một từ có sẵn. Bản sửa được lưu riêng; dữ liệu gốc không thay đổi.</p>` : ""}`;

  const FIELDS = zh ? ["word", "py", "vi", "pos", "level", "exText", "exPy", "exVi"] : ["word", "ipa", "vi", "pos", "level", "exText", "exVi"];
  const all = await getItems(lang, "word", { includeDeleted: true });
  const result = await modal({
    title: it ? "Sửa từ" : "Thêm từ mới", body, wide: true,
    actions: [{ label: "Hủy", value: null }, {
      label: it ? "Lưu" : "Thêm", kind: "primary",
      validate: (d) => {
        const g = (n) => d.querySelector(`[name="${n}"]`)?.value.trim() || "";
        const errs = {};
        const w = g("word");
        if (!w) errs.word = "Bắt buộc";
        else if (zh && !/\p{Script=Han}/u.test(w)) errs.word = "Cần có chữ Hán";
        else if (!zh && !/[a-z]/i.test(w)) errs.word = "Cần là chữ cái Latin";
        if (!g("vi")) errs.vi = "Bắt buộc";
        if (zh && g("py") && /\p{Script=Han}/u.test(g("py"))) errs.py = "Pinyin không chứa chữ Hán";
        const dup = all.find((x) => x.word.toLowerCase() === w.toLowerCase() && x.id !== it?.id && !x.deleted);
        if (dup && !it) errs.word = `Đã có trong kho (${levelLabel(lang, dup.level)}) — hãy sửa từ đó thay vì thêm trùng`;
        d.querySelectorAll("[data-err]").forEach((el) => { el.textContent = errs[el.dataset.err] || ""; d.querySelector(`[name="${el.dataset.err}"]`)?.setAttribute("aria-invalid", !!errs[el.dataset.err]); });
        return !Object.keys(errs).length;
      },
      value: (d) => Object.fromEntries(FIELDS.map((n) => [n, d.querySelector(`[name="${n}"]`)?.value.trim() || ""])),
    }],
    onOpen: (d) => {
      d.querySelector("[name=word]").focus();
      d.querySelector("[data-auto-py]")?.addEventListener("click", async () => {
        const w = d.querySelector("[name=word]").value.trim();
        if (!w) return;
        try { await loadScript("../vendor/pinyin-pro.js"); d.querySelector("[name=py]").value = window.pinyinPro.pinyin(w); }
        catch { toast("Không tải được thư viện pinyin", "error"); }
      });
    },
  });
  if (!result) return false;
  const now = Date.now();
  if (it && !it.custom) {
    // chỉ lưu các trường khác bản gốc
    const base = (await getItems(lang, "word", { includeDeleted: true })).find((x) => x.id === it.id);
    const cur = (await db.get("userItems", it.id)) || { id: it.id, lang, kind: "word", createdAt: now };
    const fields = {};
    for (const [k, val] of Object.entries(result)) if ((base[k] || "") !== val || cur.fields?.[k] != null) fields[k] = val;
    await db.put("userItems", { ...cur, fields: { ...cur.fields, ...fields }, updatedAt: now });
  } else if (it) {
    const cur = await db.get("userItems", it.id);
    await db.put("userItems", { ...cur, fields: { ...cur.fields, ...result }, updatedAt: now });
  } else {
    await db.put("userItems", { id: uid(lang + ":u:"), lang, kind: "word", custom: true, fields: result, createdAt: now, updatedAt: now });
  }
  toast(it ? "Đã lưu thay đổi" : "Đã thêm từ", "success");
  return true;
}
