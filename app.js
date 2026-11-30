(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const PUNCT = /^[^\p{L}\p{N}]+$/u;
  const HAN = /\p{Script=Han}/u;
  const HAS_PY = typeof window.pinyinPro !== "undefined";
  const IS_MAC = window.HocTu.IS_MAC;
  const toast = (m, k) => window.HocTu.toast(m, k);

  // ---------- Lưu trữ cục bộ (an toàn khi bị chặn) ----------
  const KEY = "hoctu-v2";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const saved = store.get(KEY, null) || store.get("hoctu-v1", {});
  const prefs = Object.assign({ level: "all", mode: "both", typing: "full", py: true, auto: true }, saved.prefs || {});
  const doneSet = new Set(saved.done || []);
  const starSet = new Set(saved.stars || []);
  const reviewSet = new Set(saved.review || []);
  const persist = () => store.set(KEY, { prefs, done: [...doneSet], stars: [...starSet], review: [...reviewSet] });

  // ---------- Chuẩn hóa để so khớp ----------
  const normEn = (s) => s.toLowerCase().replace(/[’'`]/g, "").replace(/[^\p{L}\p{N}-]/gu, "");
  const normPy = (s) => s.toLowerCase().normalize("NFD").replace(/ü/g, "v").replace(/ü/g, "v")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

  // ---------- Dữ liệu ----------
  // Token: [*]chữ[pinyin ghi đè]  — vd: *学生, 长[zhǎng], 名字[míng_zi]
  const parse = (str) => str.trim().split(/\s+/).map((raw) => {
    const m = raw.match(/^(\*?)(.+?)(?:\[(.+)\])?$/);
    const text = m[2];
    return { text, target: m[1] === "*", punct: PUNCT.test(text), fix: m[3] ? m[3].replace(/_/g, " ") : null };
  });

  const seen = new Set();
  const CARDS = (window.SENTENCES || []).map((d) => {
    const card = { id: d[2].replace(/[\s*]|\[[^\]]*\]/g, ""), lv: d[0], vi: d[1], zh: parse(d[2]), en: parse(d[3]) };
    if (seen.has(card.id)) return null;
    seen.add(card.id);
    return card; // pinyin được tính khi mở tới câu (loadCard) để trang mở nhanh hơn
  }).filter(Boolean).sort((a, b) => a.lv - b.lv); // sort ổn định: giữ thứ tự dễ → khó trong cùng cấp

  // Tính pinyin trên cả câu để thư viện hiểu ngữ cảnh (vd: 长得 → zhǎng de)
  function addPinyin(tokens) {
    const words = tokens.filter((t) => !t.punct);
    if (!HAS_PY) { words.forEach((t) => { t.py = t.fix || ""; t.key = t.fix ? normPy(t.fix) : ""; }); return; }
    const all = words.map((t) => t.text).join("");
    const marked = pinyinPro.pinyin(all, { type: "array" });
    const plain = pinyinPro.pinyin(all, { type: "array", toneType: "none", v: true });
    let i = 0;
    for (const t of words) {
      const n = [...t.text].length;
      t.py = t.fix || marked.slice(i, i + n).join(" ");
      if (!t.fix && n > 1 && t.text.endsWith("儿")) t.py = t.py.replace(/ (ér|er)$/, "r"); // 一会儿 → yí huìr
      t.key = t.fix ? normPy(t.fix) : plain.slice(i, i + n).join("").toLowerCase();
      i += n;
    }
  }

  // ---------- So khớp câu trả lời ----------
  function isCorrect(tok, lang, input) {
    const s = input.trim();
    if (!s) return false;
    if (lang === "en") return normEn(s) === normEn(tok.text);
    if (HAN.test(s)) return s.replace(/\s/g, "") === tok.text;
    if (!tok.key) return false;
    const p = normPy(s);
    const keys = [tok.key];
    if (tok.text.endsWith("儿")) keys.push(tok.key.replace(/r$/, "er"), tok.key.replace(/er$/, "r"));
    return keys.some((k) => p === k || p === k.replace(/v/g, "u"));
  }

  // ---------- Trạng thái ----------
  let order = [], idx = 0, slots = [], pos = 0, hinted = new Set(), wrongs = 0, lastResult = "";

  const langs = () => (prefs.mode === "both" ? ["zh", "en"] : [prefs.mode]);

  function buildOrder() {
    const lv = prefs.level;
    order = lv === "star" ? CARDS.filter((c) => starSet.has(c.id))
      : lv === "review" ? CARDS.filter((c) => reviewSet.has(c.id))
      : lv === "all" ? CARDS : CARDS.filter((c) => c.lv === +lv);
    const firstNew = lv === "review" || lv === "star" ? 0 : order.findIndex((c) => !doneSet.has(c.id));
    idx = firstNew >= 0 ? firstNew : 0;
  }

  function loadCard() {
    const card = order[idx];
    if (card && !card.pyDone) { addPinyin(card.zh); card.pyDone = true; }
    slots = [];
    if (card) for (const lang of langs()) card[lang].forEach((t, i) => {
      if (!t.punct && (prefs.typing === "full" || t.target)) slots.push({ lang, i });
    });
    pos = 0; hinted = new Set(); wrongs = 0; lastResult = "";
    render();
  }

  // ---------- Hiển thị ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function slotWidth(tok, lang) {
    if (lang === "en") return Math.max(tok.text.length * 0.62, 2.2);
    return Math.max([...tok.text].length * 1.25, (tok.key || "").length * 0.62, 2.2);
  }

  function emptyText() {
    if (prefs.level === "review") return "Chưa có câu nào cần ôn lại. Câu nào bạn gõ sai hoặc phải xem gợi ý sẽ tự vào đây; làm lại đúng hết thì câu sẽ rời khỏi danh sách.";
    if (prefs.level === "star") return "Chưa có câu nào được đánh dấu ★. Bấm ngôi sao ở câu bất kỳ để lưu lại ôn sau.";
    return "Không có câu nào ở mục này.";
  }

  function render() {
    const card = order[idx];
    const rows = $("#rows"), vi = $("#vi"), sum = $("#summary"), empty = $("#empty");
    rows.innerHTML = ""; sum.hidden = true;
    empty.hidden = !!card; empty.textContent = emptyText();
    vi.hidden = !card; $("#promptLabel").hidden = !card;
    $("#lvBadge").hidden = !card;
    updateTop();
    if (!card) return;

    vi.textContent = card.vi;
    $("#lvBadge").textContent = "HSK " + card.lv;

    const finished = pos >= slots.length;
    const active = langs();
    const show = finished ? ["zh", "en"] : active;
    let input = null;

    const cur = slots[pos];
    show.forEach((lang, li) => {
      const ref = !active.includes(lang);
      const mine = slots.filter((x) => x.lang === lang);
      const doneAll = !ref && mine.every((x) => slots.indexOf(x) < pos);
      const isNow = !ref && cur && cur.lang === lang;
      const row = el("div", "row " + lang + (ref ? " ref" : "") + (isNow ? " active-row" : ""));
      const label = el("div", "row-label" + (isNow ? " now" : doneAll ? " ok" : ""));
      label.append(el("span", "step", ref ? "i" : doneAll ? "✓" : String(active.indexOf(lang) + 1)),
        el("span", null, lang === "zh" ? "Tiếng Trung" : "Tiếng Anh"),
        el("span", "state", ref ? "· tham khảo" : isNow ? "· đang gõ" : doneAll ? "· xong" : "· tiếp theo"));
      row.append(label);
      card[lang].forEach((tok, i) => {
        if (tok.punct) { row.append(el("span", "punct", tok.text)); return; }
        const s = ref ? -1 : slots.findIndex((x) => x.lang === lang && x.i === i);
        const slot = el("span", "slot");
        slot.style.minWidth = slotWidth(tok, lang) + "em";
        if (tok.target) slot.classList.add("target");
        if (ref || s === -1 || s < pos) {
          slot.classList.add("done");
          if (s === pos - 1 && s >= 0) slot.classList.add("just");
          if (s === -1 && !ref) slot.classList.add("given");
          if (hinted.has(s)) slot.classList.add("hinted");
          if (lang === "zh" && prefs.py) slot.append(el("span", "py", tok.py));
          slot.append(el("span", "w", tok.text));
        } else if (s === pos) {
          slot.classList.add("cur");
          slot.style.width = slot.style.minWidth = Math.max(slotWidth(tok, lang), lang === "zh" ? 3.4 : 2.2) + "em";
          input = el("input");
          Object.assign(input, { type: "text", autocomplete: "off", spellcheck: false, size: 1, id: "answer" });
          input.setAttribute("autocapitalize", "off");
          input.setAttribute("autocorrect", "off");
          input.setAttribute("aria-label", lang === "zh" ? "Gõ từ tiếng Trung (pinyin hoặc chữ Hán)" : "Gõ từ tiếng Anh");
          if (lang === "zh") input.placeholder = "pinyin";
          slot.append(input);
        } else {
          slot.classList.add("empty");
          if (lang === "zh" && prefs.py) slot.append(el("span", "py", ""));
          slot.append(el("span", "w", tok.text));
        }
        row.append(slot);
      });
      rows.append(row);
    });

    if (finished) renderSummary(card);
    if (input) { bindInput(input); input.focus({ preventScroll: true }); }
  }

  function renderSummary(card) {
    const sum = $("#summary");
    const tz = card.zh.find((t) => t.target), te = card.en.find((t) => t.target);
    sum.innerHTML = "";
    const word = el("div", "word");
    if (tz) word.append(el("span", "han", tz.text), el("span", "wpy", tz.py));
    if (te) word.append(el("span", "wen", te.text));
    const stats = el("div", "stats", `Sai ${wrongs} lần · Gợi ý ${hinted.size} lần`);
    const go = el("button", "btn primary", idx < order.length - 1 ? "Câu tiếp  →" : "Học lại từ đầu");
    go.id = "go-next";
    go.addEventListener("click", next);
    sum.append(el("div", "label", "TỪ MỚI CỦA CÂU"), word, stats);
    if (lastResult) sum.append(el("div", "result " + (lastResult === "added" ? "bad" : "good"),
      lastResult === "added" ? "Đã thêm vào mục Cần ôn lại" : "Đã làm đúng hết, câu này rời khỏi mục Cần ôn lại"));
    sum.append(go);
    sum.hidden = false;
    setTimeout(() => go.focus({ preventScroll: true }), 0);
  }

  function updateTop() {
    $("#counter").textContent = order.length ? `${idx + 1}/${order.length}` : "0/0";
    const doneInOrder = order.filter((c) => doneSet.has(c.id)).length;
    $("#progress").style.width = order.length ? (doneInOrder / order.length * 100) + "%" : "0";
    const card = order[idx];
    $("#star").classList.toggle("active", !!card && starSet.has(card.id));
    const opt = $('#level option[value="review"]');
    opt.textContent = `Cần ôn lại (${reviewSet.size})`;
  }

  // ---------- Nhập liệu ----------
  function bindInput(input) {
    let composing = false, composedAt = 0;
    const tryAuto = () => {
      const s = slots[pos];
      if (s && isCorrect(order[idx][s.lang][s.i], s.lang, input.value)) advance();
    };
    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; composedAt = Date.now(); tryAuto(); });
    input.addEventListener("input", () => {
      input.parentElement.classList.remove("wrong");
      if (!composing) tryAuto();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      // Bỏ qua Enter dùng để chốt chữ trong bộ gõ (macOS / Windows IME, Safari gửi keyCode 229)
      if (e.isComposing || composing || e.keyCode === 229 || Date.now() - composedAt < 80) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { speakCard(); return; }
      if (e.shiftKey) { hint(); return; }
      const s = slots[pos];
      if (!input.value.trim()) return; // Enter khi ô trống: không tính là sai
      if (isCorrect(order[idx][s.lang][s.i], s.lang, input.value)) { advance(); return; }
      wrongs++;
      const p = input.parentElement;
      p.classList.remove("wrong"); void p.offsetWidth; p.classList.add("wrong");
      if (s.lang === "zh" && !HAS_PY && !HAN.test(input.value)) toast("Không tải được bộ pinyin, hãy gõ chữ Hán.");
    });
  }

  function advance() {
    pos++;
    if (pos >= slots.length) finishCard();
    render();
  }

  function finishCard() {
    const card = order[idx];
    doneSet.add(card.id);
    window.HocTu.bump();
    if (wrongs === 0 && hinted.size === 0) {
      const st = $("#study"); st.classList.add("flash-ok"); setTimeout(() => st.classList.remove("flash-ok"), 900);
    }
    if (wrongs > 0 || hinted.size > 0) {
      reviewSet.add(card.id); lastResult = "added";
    } else if (reviewSet.has(card.id)) {
      reviewSet.delete(card.id); lastResult = "removed";
    }
    persist();
    if (prefs.auto) speakCard();
  }

  function hint() {
    const card = order[idx];
    if (!card || pos >= slots.length) return;
    const s = slots[pos];
    const t = card[s.lang][s.i];
    hinted.add(pos);
    if (s.lang === "zh") speak(t.text, "zh");
    toast(s.lang === "zh" ? `Gợi ý: ${t.text}  ${t.py}` : `Gợi ý: ${t.text}`, "hint-toast");
    advance();
  }

  function go(delta) {
    if (!order.length) return;
    // Ở mục ôn lại / đánh dấu: dựng lại danh sách để bỏ những câu đã rời mục
    if (prefs.level === "review" || prefs.level === "star") {
      const cur = order[idx];
      const set = prefs.level === "review" ? reviewSet : starSet;
      const fresh = CARDS.filter((c) => set.has(c.id));
      let at = fresh.indexOf(cur);
      if (at === -1) { at = Math.min(idx, fresh.length) - (delta > 0 ? 1 : 0); }
      order = fresh;
      if (!order.length) { idx = 0; loadCard(); return; }
      idx = ((at + delta) % order.length + order.length) % order.length;
    } else {
      idx = (idx + delta + order.length) % order.length;
    }
    loadCard();
  }
  const next = () => go(1);
  const prev = () => go(-1);

  // ---------- Phát âm (Web Speech API) ----------
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); }

  function pickVoice(lang) {
    const want = lang === "zh" ? /^zh[-_](CN|Hans)/i : /^en[-_](US|GB)/i;
    const pre = lang === "zh" ? /^(zh|cmn)/i : /^en/i;
    const list = voices.filter((v) => want.test(v.lang));
    const pool = list.length ? list : voices.filter((v) => pre.test(v.lang));
    // Ưu tiên giọng tự nhiên (Edge "Natural", macOS "Premium/Enhanced")
    return pool.find((v) => /natural|premium|enhanced/i.test(v.name)) || pool[0];
  }

  function utter(text, lang) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "zh" ? "zh-CN" : "en-US";
    const v = pickVoice(lang); if (v) u.voice = v;
    u.rate = lang === "zh" ? 0.85 : 0.9;
    return u;
  }

  function speak(text, lang) {
    if (!synth) return;
    synth.cancel();
    synth.speak(utter(text, lang));
  }

  let warnedVoice = false;
  function speakCard() {
    const card = order[idx];
    if (!card) return;
    if (!synth) { toast("Trình duyệt không hỗ trợ đọc thành tiếng."); return; }
    synth.cancel();
    const text = (lang) => card[lang].map((t) => t.text).join(lang === "zh" ? "" : " ").replace(/ ([,.!?;:])/g, "$1");
    const list = pos >= slots.length ? ["zh", "en"] : langs();
    if (!warnedVoice && voices.length && list.includes("zh") && !pickVoice("zh")) {
      warnedVoice = true;
      toast(IS_MAC ? "Máy chưa có giọng đọc tiếng Trung: vào Cài đặt hệ thống → Trợ năng → Nội dung được đọc để thêm."
        : "Máy chưa có giọng đọc tiếng Trung: vào Settings → Time & language → Speech để thêm.");
    }
    for (const lang of list) synth.speak(utter(text(lang), lang));
  }

  // ---------- Sự kiện ----------
  window.HocTu.setupOnboard("cau");
  const levelSel = $("#level"), modeSel = $("#mode"), typingSel = $("#typing");
  levelSel.value = prefs.level; modeSel.value = prefs.mode; typingSel.value = prefs.typing;
  if (levelSel.value !== prefs.level) { prefs.level = "all"; levelSel.value = "all"; }
  levelSel.addEventListener("change", () => { prefs.level = levelSel.value; persist(); buildOrder(); loadCard(); });
  modeSel.addEventListener("change", () => { prefs.mode = modeSel.value; persist(); loadCard(); });
  typingSel.addEventListener("change", () => { prefs.typing = typingSel.value; persist(); loadCard(); });

  function setToggle(btn, on) { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on); }
  const pyBtn = $("#pyToggle"), autoBtn = $("#autoToggle");
  setToggle(pyBtn, prefs.py); setToggle(autoBtn, prefs.auto);
  pyBtn.addEventListener("click", () => { prefs.py = !prefs.py; setToggle(pyBtn, prefs.py); persist(); render(); });
  autoBtn.addEventListener("click", () => {
    prefs.auto = !prefs.auto; setToggle(autoBtn, prefs.auto); persist();
    toast(prefs.auto ? "Tự đọc khi xong câu: BẬT" : "Tự đọc khi xong câu: TẮT");
  });

  $("#prev").addEventListener("click", prev);
  $("#next").addEventListener("click", next);
  $("#play").addEventListener("click", speakCard);
  $("#hint").addEventListener("click", hint);
  $("#star").addEventListener("click", () => {
    const card = order[idx]; if (!card) return;
    if (starSet.has(card.id)) { starSet.delete(card.id); toast("Đã bỏ đánh dấu"); }
    else { starSet.add(card.id); toast("Đã đánh dấu ★, xem lại trong mục “Đã đánh dấu”"); }
    persist(); updateTop();
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); speakCard(); }
  });
  // Bấm vào vùng trống thì đưa con trỏ về ô đang gõ
  $("#study").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    $(".slot.cur input")?.focus();
  });

  buildOrder();
  loadCard();
})();
