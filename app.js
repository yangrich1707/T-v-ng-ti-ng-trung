(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const PUNCT = /^[^\p{L}\p{N}]+$/u;
  const HAN = /\p{Script=Han}/u;
  const HAS_PY = typeof window.pinyinPro !== "undefined";

  // ---------- Lưu trữ cục bộ (an toàn khi bị chặn) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const saved = store.get("hoctu-v1", {});
  const prefs = Object.assign({ level: "all", mode: "both", py: true, auto: true }, saved.prefs || {});
  const doneSet = new Set(saved.done || []);
  const starSet = new Set(saved.stars || []);
  const persist = () => store.set("hoctu-v1", { prefs, done: [...doneSet], stars: [...starSet] });

  // ---------- Chuẩn hóa để so khớp ----------
  const normEn = (s) => s.toLowerCase().replace(/[’'`]/g, "").replace(/[^\p{L}\p{N}-]/gu, "");
  const normPy = (s) => s.toLowerCase().normalize("NFD").replace(/ü/g, "v").replace(/ü/g, "v")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

  // ---------- Dữ liệu ----------
  // Token: [*]chữ[pinyin ghi đè]  — vd: *学生, 长[zhǎng]
  const parse = (str) => str.trim().split(/\s+/).map((raw) => {
    const m = raw.match(/^(\*?)(.+?)(?:\[(.+)\])?$/);
    const text = m[2];
    return { text, target: m[1] === "*", punct: PUNCT.test(text), fix: m[3] ? m[3].replace(/_/g, " ") : null };
  });

  const CARDS = window.SENTENCES.map((d) => {
    const card = { id: d[2].replace(/[\s*]/g, ""), lv: d[0], vi: d[1], zh: parse(d[2]), en: parse(d[3]) };
    addPinyin(card.zh);
    return card;
  }).sort((a, b) => a.lv - b.lv); // sort ổn định: giữ thứ tự trong cùng cấp

  // Tính pinyin trên cả câu để thư viện hiểu ngữ cảnh (vd: 长得 → zhǎng de)
  function addPinyin(tokens) {
    const words = tokens.filter((t) => !t.punct);
    if (!HAS_PY) { words.forEach((t) => { t.py = ""; t.key = ""; }); return; }
    const all = words.map((t) => t.text).join("");
    const marked = pinyinPro.pinyin(all, { type: "array" });
    const plain = pinyinPro.pinyin(all, { type: "array", toneType: "none", v: true });
    let i = 0;
    for (const t of words) {
      const n = [...t.text].length;
      t.py = t.fix || marked.slice(i, i + n).join(" ");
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
  let order = [], idx = 0, slots = [], pos = 0, hinted = new Set(), wrongs = 0;

  function langs() { return prefs.mode === "both" ? ["zh", "en"] : [prefs.mode]; }

  function buildOrder() {
    order = prefs.level === "star" ? CARDS.filter((c) => starSet.has(c.id))
      : prefs.level === "all" ? CARDS : CARDS.filter((c) => c.lv === +prefs.level);
    const firstNew = order.findIndex((c) => !doneSet.has(c.id));
    idx = firstNew >= 0 ? firstNew : 0;
  }

  function loadCard() {
    const card = order[idx];
    slots = [];
    if (card) for (const lang of langs()) card[lang].forEach((t, i) => { if (!t.punct) slots.push({ lang, i }); });
    pos = 0; hinted = new Set(); wrongs = 0;
    render();
  }

  // ---------- Hiển thị ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function slotWidth(tok, lang) {
    if (lang === "en") return Math.max(tok.text.length * 0.62, 2.2);
    return Math.max([...tok.text].length * 1.25, (tok.key || "").length * 0.62, 2.2);
  }

  function render() {
    const card = order[idx];
    const rows = $("#rows"), vi = $("#vi"), sum = $("#summary");
    rows.innerHTML = ""; sum.hidden = true;
    $("#empty").hidden = !!card;
    vi.hidden = !card;
    updateTop();
    if (!card) return;

    vi.innerHTML = "";
    vi.append(el("span", "lv", "HSK" + card.lv), card.vi);

    const finished = pos >= slots.length;
    const active = langs();
    const show = finished ? ["zh", "en"] : active;
    let input = null;

    for (const lang of show) {
      const ref = !active.includes(lang);
      const row = el("div", "row " + lang + (ref ? " ref" : ""));
      row.append(el("div", "row-label", lang === "zh" ? "TIẾNG TRUNG" : "TIẾNG ANH"));
      card[lang].forEach((tok, i) => {
        if (tok.punct) { row.append(el("span", "punct", tok.text)); return; }
        const s = ref ? -1 : slots.findIndex((x) => x.lang === lang && x.i === i);
        const slot = el("span", "slot");
        slot.style.minWidth = slotWidth(tok, lang) + "em";
        if (tok.target) slot.classList.add("target");
        if (ref || s < pos) {
          slot.classList.add("done");
          if (hinted.has(s)) slot.classList.add("hinted");
          if (lang === "zh" && prefs.py) slot.append(el("span", "py", tok.py));
          slot.append(el("span", "w", tok.text));
        } else if (s === pos) {
          slot.classList.add("cur");
          slot.style.width = slot.style.minWidth = Math.max(slotWidth(tok, lang), lang === "zh" ? 3.4 : 2.2) + "em";
          input = el("input");
          Object.assign(input, { type: "text", autocomplete: "off", spellcheck: false, size: 1 });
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
    }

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
    const go = el("button", "go", idx < order.length - 1 ? "Câu tiếp →  (Enter)" : "Học lại từ đầu  (Enter)");
    go.addEventListener("click", next);
    sum.append(el("div", "stats", "TỪ MỚI"), word, stats, go);
    sum.hidden = false;
    setTimeout(() => go.focus({ preventScroll: true }), 0);
  }

  function updateTop() {
    $("#counter").textContent = order.length ? `${idx + 1}/${order.length}` : "0/0";
    const doneInOrder = order.filter((c) => doneSet.has(c.id)).length;
    $("#progress").style.width = order.length ? (doneInOrder / order.length * 100) + "%" : "0";
    const card = order[idx];
    $("#star").classList.toggle("active", !!card && starSet.has(card.id));
  }

  // ---------- Nhập liệu ----------
  function bindInput(input) {
    let composing = false;
    const tryAuto = () => {
      const s = slots[pos];
      if (isCorrect(order[idx][s.lang][s.i], s.lang, input.value)) advance();
    };
    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; tryAuto(); });
    input.addEventListener("input", () => {
      input.parentElement.classList.remove("wrong");
      if (!composing) tryAuto();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || composing) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { speakCard(); return; }
      if (e.shiftKey) { hint(); return; }
      const s = slots[pos];
      if (isCorrect(order[idx][s.lang][s.i], s.lang, input.value)) { advance(); return; }
      wrongs++;
      const p = input.parentElement;
      p.classList.remove("wrong"); void p.offsetWidth; p.classList.add("wrong");
      if (s.lang === "zh" && !HAS_PY && !HAN.test(input.value)) toast("Không tải được bộ pinyin — hãy gõ chữ Hán.");
    });
  }

  function advance() {
    pos++;
    if (pos >= slots.length) {
      doneSet.add(order[idx].id); persist();
      if (prefs.auto) speakCard();
    }
    render();
  }

  function hint() {
    const card = order[idx];
    if (!card || pos >= slots.length) return;
    const s = slots[pos];
    const t = card[s.lang][s.i];
    hinted.add(pos);
    if (s.lang === "zh") speak(t.text, "zh");
    toast(s.lang === "zh" ? `${t.text}  ${t.py}` : t.text);
    advance();
  }

  function go(delta) {
    if (!order.length) return;
    idx = (idx + delta + order.length) % order.length;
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
    return voices.find((v) => want.test(v.lang)) || voices.find((v) => pre.test(v.lang));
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
      toast("Máy chưa có giọng đọc tiếng Trung — hãy cài thêm trong cài đặt ngôn ngữ.");
    }
    for (const lang of list) synth.speak(utter(text(lang), lang));
  }

  // ---------- Thông báo ----------
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // ---------- Đồng hồ ----------
  const start = Date.now();
  setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    $("#timer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }, 1000);

  // ---------- Sự kiện ----------
  const levelSel = $("#level"), modeSel = $("#mode");
  levelSel.value = prefs.level; modeSel.value = prefs.mode;
  levelSel.addEventListener("change", () => { prefs.level = levelSel.value; persist(); buildOrder(); loadCard(); });
  modeSel.addEventListener("change", () => { prefs.mode = modeSel.value; persist(); loadCard(); });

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
    else { starSet.add(card.id); toast("Đã đánh dấu ★ — xem lại trong mục “Đã đánh dấu”"); }
    persist(); updateTop();
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); speakCard(); }
  });
  // Bấm vào vùng trống thì đưa con trỏ về ô đang gõ
  $(".stage").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    $(".slot.cur input")?.focus();
  });

  buildOrder();
  loadCard();
})();
