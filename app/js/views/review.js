// Ôn tập: flashcard, trắc nghiệm nghĩa, nghe & chọn, gõ từ, điền từ vào câu. Lịch ôn (SRS) chỉ đổi theo câu trả lời thật.
import { getItems, LEVELS, levelLabel, UNVERIFIED } from "../core/content.js";
import { progressMap, answer } from "../core/progress.js";
import { status, isDue, GRADES, preview, ivlLabel } from "../core/srs.js";
import { getSettings } from "../core/settings.js";
import { speak, stopSpeak, sfx, hasVoice } from "../core/audio.js";
import * as activity from "../core/activity.js";
import { esc, fold, normPy, normEn, shuffle, dayNum, fmtNum, loadScript } from "../core/util.js";
import { icon, toast, empty, pinyinHtml, hanziHtml, seg, onSeg } from "../ui/ui.js";

const MODES = [
  { id: "flashcard", ic: "cards", name: "Flashcard", desc: "Lật thẻ, tự đánh giá 4 mức" },
  { id: "choice", ic: "layers", name: "Nhận diện nghĩa", desc: "Chọn nghĩa đúng trong 4" },
  { id: "listen", ic: "headphones", name: "Nghe & chọn", desc: "Nghe phát âm, chọn nghĩa" },
  { id: "type", ic: "edit", name: "Gõ từ", desc: "Xem nghĩa, gõ lại từ" },
  { id: "cloze", ic: "chat", name: "Điền từ", desc: "Chọn từ còn thiếu trong câu" },
];
const SOURCES = [
  { id: "due", name: "Đến hạn ôn", desc: "Từ và câu đã đến lịch ôn" },
  { id: "new", name: "Học từ mới", desc: "Từ chưa học, theo thứ tự thông dụng" },
  { id: "hard", name: "Hay sai / khó", desc: "Mục từng trả lời sai hoặc đánh dấu khó" },
  { id: "fav", name: "Yêu thích", desc: "Mục gắn ★" },
];
const setup = { zh: { src: "due", mode: "flashcard", size: 20, level: "HSK1" }, en: { src: "due", mode: "flashcard", size: 20, level: "A1" } };

export async function render(root, ctx) {
  const lang = ctx.lang, S = setup[lang];
  const q = ctx.query;
  if (q.get("src")) S.src = q.get("src");
  const [words, sentences, pm, settings] = await Promise.all([getItems(lang, "word"), getItems(lang, "sentence"), progressMap(lang), getSettings()]);
  const today = dayNum();
  const listIds = S.src === "list" ? JSON.parse(sessionStorage.getItem("reviewIds") || "[]") : [];

  const pools = {
    due: () => [...words, ...sentences].filter((i) => isDue(pm.get(i.id), today)).sort((a, b) => pm.get(a.id).due - pm.get(b.id).due),
    new: () => words.filter((w) => w.level === S.level && status(pm.get(w.id)) === "new"),
    hard: () => [...words, ...sentences].filter((i) => { const p = pm.get(i.id); return p && (p.hard || p.wrong); }),
    fav: () => [...words, ...sentences].filter((i) => pm.get(i.id)?.fav),
    list: () => { const m = new Map(words.map((w) => [w.id, w])); return listIds.map((id) => m.get(id)).filter(Boolean); },
  };
  const counts = Object.fromEntries(Object.keys(pools).map((k) => [k, pools[k]().length]));
  if (!pools[S.src]) S.src = "due";

  function drawSetup() {
    const levels = LEVELS[lang].filter((l) => words.some((w) => w.level === l.id));
    root.innerHTML = `
    <div class="page-head"><div><h1>Ôn tập</h1><p class="sub">${lang === "zh" ? "Tiếng Trung" : "Tiếng Anh"} · lặp lại ngắt quãng (SRS) theo kết quả thật</p></div></div>
    <section class="card review-setup">
      <div class="opt-group"><b>Nguồn</b><div class="source-list">
        ${[...SOURCES, ...(S.src === "list" ? [{ id: "list", name: "Danh sách từ Từ vựng", desc: "Danh sách bạn vừa lọc" }] : [])].map((s) =>
          `<button class="source-opt ${S.src === s.id ? "on" : ""}" data-src="${s.id}"><div class="so-main"><b>${s.name}</b><div class="muted" style="font-size:13px">${s.desc}</div></div>
           <span class="so-n">${s.id === "new" ? "" : fmtNum(counts[s.id])}</span></button>`).join("")}
      </div>
      ${S.src === "new" ? `<div style="margin-top:10px"><span class="muted" style="font-size:13px;margin-right:8px">Cấp:</span>${seg("level", levels.map((l) => [l.id, l.label]), S.level)}
        <p class="muted" style="font-size:13px;margin-top:6px" data-newcount></p></div>` : ""}
      </div>
      <div class="opt-group"><b>Cách luyện</b><div class="mode-grid">
        ${MODES.map((m) => `<button class="mode-card ${S.mode === m.id ? "on" : ""}" data-mode="${m.id}">${icon(m.ic)}<b>${m.name}</b><span>${m.desc}</span></button>`).join("")}
      </div>
      ${S.mode === "listen" && !hasVoice(lang) ? `<p class="muted" style="font-size:13px;margin-top:8px">${icon("alert")} Máy chưa có giọng đọc ${lang === "zh" ? "tiếng Trung" : "tiếng Anh"} — chế độ nghe có thể không phát được.</p>` : ""}
      ${S.mode !== "flashcard" ? `<p class="muted" style="font-size:13px;margin-top:8px">Câu (không phải từ) luôn được ôn bằng Flashcard.</p>` : ""}</div>
      <div class="opt-group"><b>Số lượng</b>${seg("size", [["10", "10"], ["20", "20"], ["30", "30"], ["50", "50"]], String(S.size))}</div>
      <div style="margin-top:20px"><button class="btn btn-primary btn-block" data-act="start" style="min-height:50px">${icon("play")} Bắt đầu</button></div>
    </section>`;
    const nc = root.querySelector("[data-newcount]");
    if (nc) nc.textContent = `${fmtNum(pools.new().length)} từ chưa học ở ${levelLabel(lang, S.level)}`;
    onSeg(root, "level", (v) => { S.level = v; drawSetup(); });
    onSeg(root, "size", (v) => { S.size = +v; });
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.src) { S.src = b.dataset.src; drawSetup(); }
    else if (b.dataset.mode) { S.mode = b.dataset.mode; drawSetup(); }
    else if (b.dataset.act === "start") {
      let pool = pools[S.src]();
      // Điền từ: chỉ lấy từ có câu ví dụ thật chứa từ đó
      if (S.mode === "cloze") pool = pool.filter((i) => i.kind === "sentence" || (i.exText && i.exText.includes(i.word)));
      if (!pool.length) {
        if (S.mode === "cloze") { toast("Không có từ nào trong nguồn này có câu ví dụ để điền từ.", "info"); return; }
        toast(S.src === "due" ? "Không có mục nào đến hạn ôn — hãy học từ mới." : "Nguồn này đang trống.", "info");
        return;
      }
      const items = (S.src === "due" || S.src === "new" || S.src === "list" ? pool : shuffle(pool)).slice(0, S.size);
      runSession(root, ctx, { items, mode: S.mode, words, settings, pm, onExit: () => { activity.stop(); render(cloneRoot(document.getElementById("view")), ctx); } });
    }
  });
  drawSetup();
  return () => { stopSpeak(); activity.stop(); };
}

// thay root bằng phần tử mới (bỏ listener cũ) khi quay lại màn chọn
function cloneRoot(root) { const n = root.cloneNode(false); root.replaceWith(n); return n; }

// ---------- Phiên ôn ----------
function runSession(rootIn, ctx, { items, mode, words, settings, pm, onExit }) {
  const root = cloneRoot(rootIn);
  const lang = ctx.lang, zh = lang === "zh";
  activity.start(lang, "review");
  const queue = items.map((it) => ({ it, again: 0 }));
  const total = items.length;
  let doneCount = 0, correct = 0, idx = 0, cur = null, answered = false, t0 = 0, hinted = false;
  const results = [];
  let keyHandler = null;

  const modeFor = (it) => {
    if (it.kind === "sentence") return "flashcard";
    if (mode === "cloze" && !clozeable(it)) return "choice";
    return mode;
  };
  const clozeable = (it) => it.exText && it.exText.includes(it.word);

  async function next() {
    if (!queue.length) return finish();
    cur = queue.shift(); answered = false; hinted = false; t0 = Date.now();
    const it = cur.it, m = modeFor(it);
    const pct = Math.round(doneCount / total * 100);
    root.innerHTML = `<div class="session">
      <div class="session-top"><button class="icon-btn" data-act="exit" aria-label="Thoát">${icon("x")}</button>
        <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
        <span class="muted" style="font-size:13px;font-variant-numeric:tabular-nums">${doneCount}/${total}</span></div>
      <div data-card></div>
      <div data-below></div>
    </div>`;
    root.querySelector('[data-act="exit"]').onclick = () => exit();
    window.scrollTo(0, 0);
    const card = root.querySelector("[data-card]");
    if (m === "flashcard") await flashcard(card, it);
    else if (m === "choice" || m === "listen") choice(card, it, m);
    else if (m === "type") typeMode(card, it);
    else if (m === "cloze") cloze(card, it);
  }

  // --- hiển thị từ ---
  const wordHtml = (it) => zh ? `<div class="q-word zh">${hanziHtml(it.word, it.py)}</div>${settings.showPinyin ? `<div class="q-sub">${pinyinHtml(it.py)}</div>` : ""}`
    : `<div class="q-word">${esc(it.word)}</div>${settings.showIPA && it.ipa ? `<div class="q-sub muted">/${esc(it.ipa)}/</div>` : ""}`;
  const sayBtn = (text) => `<div><button class="btn btn-soft btn-sm" data-say="${esc(text)}">${icon("volume")} Nghe</button></div>`;
  const exHtml = (it) => it.exText ? `<div class="q-ex"><span class="${zh ? "zh" : ""}">${esc(it.exText)}</span><br><span class="muted">${esc(it.exVi || "")}</span></div>` : "";
  const say = (t) => speak(t, lang).catch(() => {});

  async function sentPinyin(text) {
    if (!zh) return "";
    try { await loadScript("../vendor/pinyin-pro.js"); return window.pinyinPro.pinyin(text.replace(/[，。？！、：；“”]/g, " ")); } catch { return ""; }
  }

  async function flashcard(card, it) {
    const sent = it.kind === "sentence";
    const front = sent
      ? `<div class="q-prompt">Nói/viết câu này bằng ${zh ? "tiếng Trung" : "tiếng Anh"}</div><div class="q-vi">${esc(it.vi)}</div>`
      : `<div class="q-prompt">Bạn có nhớ nghĩa của từ này?</div>${wordHtml(it)}`;
    card.innerHTML = `<div class="qcard">${front}<div data-reveal></div></div>`;
    const below = root.querySelector("[data-below]");
    below.innerHTML = `<div class="session-actions"><button class="btn btn-primary btn-block" data-act="flip" style="min-height:50px">Hiện đáp án <span class="muted" style="color:inherit;opacity:.7">(Space)</span></button></div>`;
    const flip = async () => {
      if (answered) return;
      answered = true;
      const py = sent ? await sentPinyin(it.text) : "";
      card.querySelector("[data-reveal]").innerHTML = `<div class="q-reveal">${sent
        ? `<div class="q-word ${zh ? "zh" : ""}" style="font-size:${zh ? 30 : 24}px">${esc(it.text)}</div>${py && settings.showPinyin ? `<div class="muted">${esc(py)}</div>` : ""}${sayBtn(it.text)}`
        : `<div class="q-vi">${esc(it.vi)}</div>${sayBtn(it.word)}${exHtml(it)}`}</div>`;
      bindSay(card);
      say(sent ? it.text : it.word);
      const pv = preview(pm.get(it.id));
      below.innerHTML = `<div class="grade-row">
        ${[["again", "Quên", 1], ["hard", "Khó", 2], ["good", "Nhớ", 3], ["easy", "Dễ", 4]].map(([k, l, g]) => `<button class="grade-btn g${g}" data-grade="${g}">${l}<small>${ivlLabel(pv[k])}</small></button>`).join("")}
      </div><p class="kbd-hint">Phím 1–4 để đánh giá</p>`;
      below.querySelectorAll("[data-grade]").forEach((b) => b.onclick = () => grade(+b.dataset.grade, "flashcard"));
    };
    below.querySelector('[data-act="flip"]').onclick = flip;
    keyHandler = (e) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!answered) flip(); }
      else if (answered && /^[1-4]$/.test(e.key)) grade(+e.key, "flashcard");
    };
  }

  function distractors(it, n = 3) {
    const pool = words.filter((w) => w.id !== it.id && w.vi && fold(w.vi) !== fold(it.vi) && w.word !== it.word);
    const samePos = pool.filter((w) => w.level === it.level && w.pos && it.pos && w.pos.split(/[,;]/)[0] === it.pos.split(/[,;]/)[0]);
    const src = samePos.length >= 12 ? samePos : pool.filter((w) => w.level === it.level).length >= 12 ? pool.filter((w) => w.level === it.level) : pool;
    return shuffle(src).slice(0, n);
  }

  function choice(card, it, m) {
    const opts = shuffle([it, ...distractors(it)]);
    const listen = m === "listen";
    card.innerHTML = `<div class="qcard">
      ${listen ? `<div class="q-prompt">Nghe và chọn nghĩa đúng</div><div><button class="btn btn-soft" data-act="replay" style="min-height:64px;padding:0 28px">${icon("volume")} Phát lại</button></div><div data-reveal></div>`
        : `<div class="q-prompt">Chọn nghĩa đúng</div>${wordHtml(it)}`}
    </div><div class="choices">${opts.map((o, i) => `<button class="choice" data-i="${i}"><span class="key">${i + 1}</span><span>${esc(o.vi)}</span></button>`).join("")}</div>`;
    if (listen) { say(it.word); card.querySelector('[data-act="replay"]').onclick = () => say(it.word); }
    const pick = (i) => {
      if (answered) return;
      answered = true;
      const ok = opts[i].id === it.id;
      card.querySelectorAll(".choice").forEach((b, j) => { b.disabled = true; if (opts[j].id === it.id) b.classList.add("correct"); else if (j === i) b.classList.add("wrong"); });
      sfx(ok ? "ok" : "bad");
      if (listen) { card.querySelector("[data-reveal]").innerHTML = `<div class="q-reveal">${wordHtml(it)}</div>`; }
      else say(it.word);
      showNext(ok ? GRADES.good : GRADES.again, m);
    };
    card.querySelectorAll(".choice").forEach((b) => b.onclick = () => pick(+b.dataset.i));
    keyHandler = (e) => { if (/^[1-4]$/.test(e.key) && !answered) pick(+e.key - 1); else if (e.key === "Enter" && answered) root.querySelector('[data-act="next"]')?.click(); };
  }

  function check(it, val) {
    if (!val.trim()) return false;
    if (zh) {
      if (val.replace(/\s/g, "") === it.word) return true;
      const n = normPy(val);
      return !!n && it.py.split(" / ").some((r) => normPy(r) === n);
    }
    return normEn(val) === normEn(it.word);
  }

  function typeMode(card, it) {
    card.innerHTML = `<div class="qcard">
      <div class="q-prompt">Gõ ${zh ? "chữ Hán hoặc pinyin (không cần dấu)" : "từ tiếng Anh"} có nghĩa</div><div class="q-vi">${esc(it.vi)}</div>
      ${it.pos ? `<div class="muted" style="font-size:13px">${esc(it.pos)} · ${zh ? [...it.word].length + " chữ" : it.word.length + " chữ cái"}</div>` : ""}
      <form class="type-box" data-form><input class="input" data-in autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời"><button class="btn btn-primary">${icon("check")}</button></form>
      <div class="type-feedback" data-fb></div><div data-reveal></div></div>
    <div class="session-actions"><button class="btn btn-ghost btn-sm" data-act="hint">${icon("bulb")} Gợi ý</button><button class="btn btn-ghost btn-sm" data-act="idk">Không biết</button></div>`;
    const input = card.querySelector("[data-in]");
    setTimeout(() => input.focus(), 50);
    let tries = 0;
    const reveal = (g, msg) => {
      answered = true; input.disabled = true;
      card.querySelector("[data-reveal]").innerHTML = `<div class="q-reveal">${wordHtml(it)}${exHtml(it)}</div>`;
      say(it.word);
      showNext(g, "type", msg);
    };
    card.querySelector("[data-form]").onsubmit = (e) => {
      e.preventDefault();
      if (answered) return;
      const ok = check(it, input.value);
      const fb = card.querySelector("[data-fb]");
      if (ok) { sfx("ok"); fb.className = "type-feedback ok"; fb.textContent = "Chính xác!"; reveal(hinted || tries ? GRADES.hard : GRADES.good, ""); }
      else { sfx("bad"); tries++; fb.className = "type-feedback bad"; fb.textContent = tries >= 2 ? "Chưa đúng." : "Chưa đúng, thử lại."; input.select(); if (tries >= 2) reveal(GRADES.again, ""); }
    };
    card.querySelector('[data-act="hint"]').onclick = () => {
      if (answered) return;
      hinted = true;
      const chars = [...it.word], shown = Math.min(chars.length, (input.dataset.h = (+input.dataset.h || 0) + 1));
      card.querySelector("[data-fb]").className = "type-feedback";
      card.querySelector("[data-fb]").innerHTML = `Gợi ý: <b class="${zh ? "zh" : ""}">${esc(chars.slice(0, shown).join(""))}${"＿".repeat(chars.length - shown)}</b>${zh && shown === 1 ? ` · ${esc(it.py.split(" ")[0])}` : ""}`;
    };
    card.querySelector('[data-act="idk"]').onclick = () => { if (!answered) { sfx("bad"); reveal(GRADES.again, ""); } };
    keyHandler = (e) => { if (e.key === "Enter" && answered) { e.preventDefault(); root.querySelector('[data-act="next"]')?.click(); } };
  }

  function cloze(card, it) {
    const parts = it.exText.split(it.word);
    const blank = parts.join(`<span class="chip chip-acc" style="font-size:1em;padding:0 14px">＿＿</span>`);
    const opts = shuffle([it, ...distractors(it).filter((d) => !it.exText.includes(d.word))]).slice(0, 4);
    card.innerHTML = `<div class="qcard"><div class="q-prompt">Chọn từ điền vào chỗ trống</div>
      <div style="font-size:${zh ? 24 : 19}px;line-height:1.6" class="${zh ? "zh" : ""}">${blank.split(/(<span[^>]*>＿＿<\/span>)/).map((p) => p.startsWith("<span") ? p : esc(p)).join("")}</div>
      <div class="muted">${esc(it.exVi || "")}</div><div data-reveal></div></div>
      <div class="choices">${opts.map((o, i) => `<button class="choice" data-i="${i}"><span class="key">${i + 1}</span><span class="${zh ? "zh" : ""}" style="font-size:${zh ? 20 : 16}px">${esc(o.word)}</span></button>`).join("")}</div>`;
    const pick = (i) => {
      if (answered) return;
      answered = true;
      const ok = opts[i].id === it.id;
      card.querySelectorAll(".choice").forEach((b, j) => { b.disabled = true; if (opts[j].id === it.id) b.classList.add("correct"); else if (j === i) b.classList.add("wrong"); });
      sfx(ok ? "ok" : "bad");
      card.querySelector("[data-reveal]").innerHTML = `<div class="q-reveal">${wordHtml(it)}<div class="q-vi" style="font-size:17px">${esc(it.vi)}</div></div>`;
      say(it.exText);
      showNext(ok ? GRADES.good : GRADES.again, "cloze");
    };
    card.querySelectorAll(".choice").forEach((b) => b.onclick = () => pick(+b.dataset.i));
    keyHandler = (e) => { if (/^[1-4]$/.test(e.key) && !answered) pick(+e.key - 1); else if (e.key === "Enter" && answered) root.querySelector('[data-act="next"]')?.click(); };
  }

  function bindSay(el) { el.querySelectorAll("[data-say]").forEach((b) => b.onclick = () => say(b.dataset.say)); }

  // các chế độ tự chấm: hiện nút Tiếp, ghi kết quả khi bấm
  function showNext(g, m, msg = "") {
    const below = root.querySelector("[data-below]");
    below.innerHTML = `${msg ? `<p class="type-feedback bad" style="text-align:center">${esc(msg)}</p>` : ""}
      <div class="session-actions"><button class="btn btn-primary btn-block" data-act="next" style="min-height:50px">Tiếp tục ${icon("right")}</button></div>`;
    bindSay(root);
    below.querySelector('[data-act="next"]').onclick = () => grade(g, m);
    below.querySelector('[data-act="next"]').focus({ preventScroll: true });
  }

  let busy = false;
  async function grade(g, m) {
    if (busy) return; busy = true;
    try {
      const it = cur.it;
      await answer(it, g, { mode: m, ms: Date.now() - t0 });
      results.push({ it, g });
      if (g === GRADES.again && cur.again < 2) { cur.again++; queue.splice(Math.min(queue.length, 3), 0, cur); } // gặp lại sau vài thẻ
      else doneCount++;
      if (g >= GRADES.good) correct++;
      stopSpeak();
      await next();
    } catch (e) { toast("Không lưu được kết quả: " + e.message, "error"); }
    finally { busy = false; }
  }

  function finish() {
    keyHandler = null;
    activity.flush();
    const firstTry = new Map();
    for (const r of results) if (!firstTry.has(r.it.id)) firstTry.set(r.it.id, r.g >= GRADES.good);
    const ok = [...firstTry.values()].filter(Boolean).length;
    const wrong = [...firstTry.entries()].filter(([, v]) => !v).map(([id]) => items.find((i) => i.id === id));
    sfx("goal");
    root.innerHTML = `<div class="session"><section class="card done-card">
      <div class="big">${ok}/${firstTry.size}</div><h2 style="margin:6px 0">Hoàn thành phiên ôn</h2>
      <p class="muted">Đúng ngay lần đầu ${ok} mục · ${results.length} lượt trả lời</p>
      ${wrong.length ? `<div style="text-align:left;margin-top:16px"><b style="font-size:14px">Cần chú ý</b><div class="list">${wrong.map((w) => `<div class="list-row"><div class="lr-main"><div class="lr-title ${zh ? "zh" : ""}">${esc(w.word || w.text)}</div><div class="lr-sub">${esc(w.vi)}</div></div></div>`).join("")}</div></div>` : ""}
      <div class="btn-row" style="justify-content:center;margin-top:18px"><button class="btn btn-primary" data-act="again">${icon("repeat")} Phiên mới</button><a class="btn btn-ghost" href="#/dashboard">Về tổng quan</a></div>
    </section></div>`;
    root.querySelector('[data-act="again"]').onclick = () => exit();
  }

  function exit() {
    removeEventListener("keydown", onKey);
    stopSpeak();
    onExit();
  }
  const onKey = (e) => { if (e.target.matches("input,textarea") && e.key !== "Enter") return; if (!root.isConnected) { removeEventListener("keydown", onKey); return; } keyHandler?.(e); };
  addEventListener("keydown", onKey);
  next();
}
