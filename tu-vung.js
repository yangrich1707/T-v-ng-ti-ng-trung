(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const HAN = /\p{Script=Han}/u;
  const { IS_MAC, loadScript } = window.HocTu;
  const toast = (m, k) => window.HocTu.toast(m, k);

  // ---------- Lưu trữ cục bộ ----------
  const KEY = "tuvung-v1";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const saved = store.get(KEY, {});
  const prefs = Object.assign({ deck: "zh", level: {}, order: "seq", auto: true, answer: "type" }, saved.prefs || {});
  prefs.level = Object.assign({ zh: "1", core: "1", en: "1" }, prefs.level);
  const sets = {};
  for (const name of ["known", "review", "stars"]) {
    sets[name] = { zh: new Set(saved[name]?.zh || []), core: new Set(saved[name]?.core || []), en: new Set(saved[name]?.en || []) };
  }
  const posMap = saved.pos || {};
  // ---------- Lặp lại ngắt quãng (kiểu Anki/Leitner) ----------
  // srs[bộ][id] = { b: hộp 0–6, d: ngày đến hạn (số ngày), t: lúc trả lời gần nhất }
  const DAY = () => { const n = new Date(); return Math.floor((n - n.getTimezoneOffset() * 6e4) / 864e5); };
  const INTERVALS = [0, 1, 3, 7, 16, 35, 90];
  const srs = saved.srs || { zh: {}, core: {}, en: {} };
  for (const k of ["zh", "core", "en"]) srs[k] = srs[k] || {};
  if (!saved.srs) {   // chuyển dữ liệu cũ: từ đã thuộc → ôn sau 3 ngày, từ cần ôn → ôn ngay
    for (const k of ["zh", "core", "en"]) {
      for (const id of sets.known[k]) srs[k][id] = { b: 2, d: DAY() + 3, t: 0 };
      for (const id of sets.review[k]) srs[k][id] = { b: 0, d: DAY(), t: 0 };
    }
  }
  const persist = () => store.set(KEY, {
    prefs, pos: posMap, srs,
    known: { zh: [...sets.known.zh], core: [...sets.known.core], en: [...sets.known.en] },
    review: { zh: [...sets.review.zh], core: [...sets.review.core], en: [...sets.review.en] },
    stars: { zh: [...sets.stars.zh], core: [...sets.stars.core], en: [...sets.stars.en] },
  });

  // ---------- Chuẩn hóa ----------
  const normPy = (s) => s.toLowerCase().normalize("NFD").replace(/ü/g, "v").replace(/ü/g, "v")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
  const normEn = (s) => s.toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]/g, "");

  // ---------- Dữ liệu ----------
  const DECKS = {
    zh: {
      name: "Tiếng Trung",
      levels: [["1", "HSK 1"], ["2", "HSK 2"], ["3", "HSK 3"], ["4", "HSK 4"], ["5", "HSK 5"], ["6", "HSK 6"]],
      tag: (lv) => "HSK " + lv,
      file: "data/zh-words.js",
      build: () => (window.ZH_WORDS || []).map((r) => {
        const readings = r[2].split(" / ");
        return { id: r[1], lv: r[0], word: r[1], py: r[2], vi: r[3], en: r[4], pos: r[5],
          keys: readings.map(normPy), units: [...r[1]] };
      }),
      cards: null,
    },
    core: {
      name: "Tiếng Anh · IELTS cốt lõi",
      levels: [["1", "Nền tảng · B1"], ["2", "IELTS 5.5–6.0 · B2"], ["3", "IELTS 6.5+ · học thuật"]],
      topics: [["edu", "Giáo dục"], ["work", "Công việc"], ["env", "Môi trường"], ["tech", "Công nghệ"], ["health", "Sức khỏe"],
        ["soc", "Xã hội"], ["media", "Truyền thông"], ["travel", "Du lịch"], ["city", "Đô thị & nhà ở"], ["law", "Tội phạm & pháp luật"],
        ["task1", "Mô tả biểu đồ (Task 1)"], ["acad", "Từ nối & học thuật"]],
      tag: (lv) => ["", "B1", "B2", "6.5+"][lv],
      file: ["data/ielts-core.js", "data/ielts-core-2.js"],
      build: () => (window.IELTS_CORE || []).map((r) => ({ id: r[1], lv: r[0], word: r[1], ipa: r[2], pos: r[3], vi: r[4],
        exEn: r[5], exVi: r[6], topic: r[7], units: [...r[1]] })).sort((a, b) => a.lv - b.lv),
      cards: null,
    },
    en: {
      name: "Tiếng Anh",
      levels: [["1", "A1 · IELTS 3–4"], ["2", "A2 · IELTS 4"], ["3", "B1 · IELTS 4.5–5.5"], ["4", "B2 · IELTS 5.5–6.5"]],
      tag: (lv) => ["", "A1", "A2", "B1", "B2"][lv],
      file: "data/en-words.js",
      build: () => (window.EN_WORDS || []).map((r) => ({ id: r[1], lv: r[0], word: r[1], ipa: r[2], pos: r[3], vi: r[4],
        exEn: r[5] || "", exVi: r[6] || "", units: [...r[1]] })),
      cards: null,
    },
  };

  // ---------- Trạng thái ----------
  let order = [], idx = 0, phase = "ask", wrongs = 0, hints = 0, result = "";
  const deck = () => DECKS[prefs.deck];
  const set = (name) => sets[name][prefs.deck];
  const sched = () => srs[prefs.deck];
  const dueCards = () => {
    const sc = sched(), now = DAY();
    return deck().cards.filter((c) => sc[c.id] && sc[c.id].d <= now)
      .sort((a, b) => (sc[a.id].d - sc[b.id].d) || (sc[a.id].t - sc[b.id].t));
  };
  function schedule(card, res) {
    const sc = sched(), cur = sc[card.id] || { b: 0 };
    const b = res === "ok" ? Math.min(cur.b + 1, INTERVALS.length - 1) : 0;
    sc[card.id] = { b, d: DAY() + INTERVALS[b], t: Date.now() };
    return INTERVALS[b];
  }
  const levelVal = () => prefs.level[prefs.deck];
  const posKey = () => `${prefs.deck}:${levelVal()}:${prefs.order}`;

  function shuffle(arr, seed) {
    const a = arr.slice();
    let s = seed;
    for (let i = a.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildOrder() {
    const lv = levelVal(), all = deck().cards;
    order = lv.startsWith("t:") ? all.filter((c) => c.topic === lv.slice(2))
      : lv === "due" ? dueCards()
      : lv === "review" ? all.filter((c) => set("review").has(c.id))
      : lv === "star" ? all.filter((c) => set("stars").has(c.id))
      : lv === "all" ? all : all.filter((c) => c.lv === +lv);
    if (prefs.order === "shuffle" && lv !== "due") order = shuffle(order, (Date.now() % 100000) + 7);
    const savedIdx = posMap[posKey()];
    if (lv === "review" || lv === "star" || lv === "due") idx = 0;
    else if (prefs.order === "seq" && Number.isInteger(savedIdx) && savedIdx < order.length) idx = savedIdx;
    else { const f = order.findIndex((c) => !set("known").has(c.id)); idx = f >= 0 ? f : 0; }
  }

  function loadCard() {
    phase = "ask"; wrongs = 0; hints = 0; result = ""; options = []; pickedId = null;
    if (prefs.order === "seq" && !["review", "star", "due"].includes(levelVal())) { posMap[posKey()] = idx; persist(); }
    render();
  }

  // ---------- Hiển thị ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function fillLevels() {
    const sel = $("#level");
    sel.innerHTML = "";
    const add = (v, t) => { const o = el("option", null, t); o.value = v; sel.append(o); };
    add("due", `Đến hạn ôn hôm nay (${dueCards().length})`);
    add("all", "Tất cả (dễ → khó)");
    for (const [v, t] of deck().levels) add(v, t);
    for (const [v, t] of deck().topics || []) add("t:" + v, "Chủ đề: " + t);
    add("review", `Cần ôn lại (${set("review").size})`);
    add("star", `★ Đã đánh dấu (${set("stars").size})`);
    sel.value = levelVal();
    if (sel.value !== levelVal()) { prefs.level[prefs.deck] = "1"; sel.value = "1"; }
  }

  function updateTop() {
    const known = order.filter((c) => set("known").has(c.id)).length;
    $("#known").textContent = known;
    $("#counter").textContent = order.length ? `${idx + 1}/${order.length}` : "0/0";
    $("#progress").style.width = order.length ? (known / order.length * 100) + "%" : "0";
    const card = order[idx];
    $("#star").classList.toggle("active", !!card && set("stars").has(card.id));
    const due = dueCards().length;
    const du = $('#level option[value="due"]');
    if (du) du.textContent = `Đến hạn ôn hôm nay (${due})`;
    const db = $("#dueBtn");
    db.hidden = !due || levelVal() === "due";
    db.textContent = `Ôn ${due} từ đến hạn`;
    const rv = $('#level option[value="review"]'), st = $('#level option[value="star"]');
    if (rv) rv.textContent = `Cần ôn lại (${set("review").size})`;
    if (st) st.textContent = `★ Đã đánh dấu (${set("stars").size})`;
  }

  function emptyText() {
    if (levelVal() === "due") {
      const sc = sched(), next = Object.values(sc).map((x) => x.d).filter((d) => d > DAY()).sort((a, b) => a - b)[0];
      return Object.keys(sc).length
        ? `Hôm nay không còn từ nào đến hạn ôn. 🎉${next ? ` Lần ôn tiếp theo: ${next - DAY() === 1 ? "ngày mai" : `sau ${next - DAY()} ngày`}.` : ""} Chọn một cấp độ để học từ mới.`
        : "Chưa có lịch ôn. Học vài từ ở các cấp độ trước, ứng dụng sẽ tự hẹn ngày ôn lại cho từng từ.";
    }
    if (levelVal() === "review") return "Chưa có từ nào cần ôn lại. Từ nào bạn gõ sai, phải xem gợi ý hoặc bấm “Không biết” sẽ tự vào đây; trả lời đúng ngay lần đầu thì từ sẽ rời khỏi danh sách.";
    if (levelVal() === "star") return "Chưa có từ nào được đánh dấu ★.";
    return "Không có từ nào ở mục này.";
  }

  function render() {
    const card = order[idx];
    $("#body").hidden = !card;
    $("#lvTag").hidden = !card;
    const empty = $("#empty");
    empty.hidden = !!card; empty.textContent = emptyText();
    updateTop();
    if (!card) return;
    const isZh = prefs.deck === "zh";

    $("#lvTag").textContent = deck().tag(card.lv);
    const topicName = (deck().topics || []).find((t) => t[0] === card.topic)?.[1];
    $("#posTag").textContent = [card.pos, topicName].filter(Boolean).join(" · ");
    $("#posTag").hidden = !card.pos;
    $("#star").hidden = false;
    $("#meaning").textContent = card.vi;
    // Tiếng Trung: hiện nghĩa tiếng Anh cho rõ nghĩa; tiếng Anh: không hiện gì thêm để khỏi lộ đáp án
    $("#sub").textContent = isZh ? card.en : "";
    $("#sub").hidden = !isZh;

    const choice = prefs.answer === "choice";
    $("#hintRow").hidden = choice;
    renderHint(card);
    renderChoices(card);
    const input = $("#answer");
    input.hidden = choice;
    input.value = "";
    input.disabled = phase === "done";
    input.placeholder = isZh ? "Gõ pinyin hoặc chữ Hán" : "Gõ từ tiếng Anh";
    input.classList.remove("wrong", "ok");
    $("#check").hidden = $("#hintBtn").hidden = phase === "done" || choice;
    $("#giveUp").hidden = phase === "done";
    const rv = $("#reveal");
    rv.hidden = phase !== "done";
    if (phase === "done") { renderReveal(card); input.classList.add(result === "ok" ? "ok" : "shown"); input.value = card.word; }
    else if (!choice) setTimeout(() => input.focus({ preventScroll: true }), 0);
  }

  // ---------- Chọn đáp án: 4 lựa chọn, đáp án nhiễu cùng cấp, độ dài gần giống ----------
  let options = [];
  function pickOptions(card) {
    const pool = deck().cards.filter((c) => c.id !== card.id && c.word !== card.word && c.vi !== card.vi);
    const same = pool.filter((c) => Math.abs(c.lv - card.lv) <= 1);
    const src = same.length >= 30 ? same : pool;
    const len = card.word.length, picks = [];
    for (let tries = 0; picks.length < 3 && tries < 400; tries++) {
      const c = src[Math.floor(Math.random() * src.length)];
      if (picks.includes(c)) continue;
      if (tries < 250 && Math.abs(c.word.length - len) > (prefs.deck === "zh" ? 0 : 3)) continue;
      picks.push(c);
    }
    const all = [card, ...picks];
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all;
  }
  function renderChoices(card) {
    const box = $("#choices");
    const on = prefs.answer === "choice";
    box.hidden = !on;
    if (!on) return;
    if (phase === "ask" && (!options.length || !options.includes(card))) options = pickOptions(card);
    box.innerHTML = "";
    const isZh = prefs.deck === "zh";
    options.forEach((c, i) => {
      const b = el("button", "wv-choice");
      b.type = "button";
      b.append(el("span", "wv-key", String(i + 1)));
      const t = el("span", "wv-choice-w " + (isZh ? "han" : "lat"), c.word);
      b.append(t);
      if (isZh) b.append(el("span", "wv-choice-py", c.py.split(" / ")[0]));
      if (phase === "done") {
        b.disabled = true;
        if (c === card) b.classList.add("right");
        else if (c.id === pickedId) b.classList.add("picked-wrong");
      }
      b.addEventListener("click", () => choose(i));
      box.append(b);
    });
  }
  let pickedId = null;
  function choose(i) {
    if (phase !== "ask" || prefs.answer !== "choice") return;
    const card = order[idx], c = options[i];
    if (!c) return;
    pickedId = c.id;
    if (c === card) { finish("ok"); return; }
    wrongs++;
    window.HocTu.sfx("bad");
    finish("fail");
  }

  function renderHint(card) {
    const row = $("#hintRow");
    row.innerHTML = "";
    const isZh = prefs.deck === "zh";
    const shown = phase === "done" ? card.units.length : hints;
    let letterIdx = 0;
    card.units.forEach((u) => {
      if (!isZh && (u === " " || u === "-" || u === "'")) { row.append(el("span", "wv-gap", u === " " ? "" : u)); return; }
      const open = letterIdx < shown;
      row.append(el("span", "wv-box" + (isZh ? " han" : "") + (open ? " open" : ""), open ? u : ""));
      letterIdx++;
    });
    row.append(el("span", "wv-count", isZh ? `${card.units.length} chữ` : `${letterIdx} chữ cái`));
  }

  function findExample(card) {
    const S = window.SENTENCES || [];
    const clean = (t) => t.replace(/^\*/, "").replace(/\[.*\]$/, "");
    const toks = (s) => s.split(" ");
    let best = null;
    for (const d of S) {
      const list = prefs.deck === "zh" ? toks(d[2]) : toks(d[3]);
      const hit = list.findIndex((t) => (prefs.deck === "zh" ? clean(t) === card.word : normEn(clean(t)) === normEn(card.word)));
      if (hit === -1) continue;
      const isTarget = list[hit].startsWith("*");
      if (!best || (isTarget && !best.isTarget) || (isTarget === best.isTarget && d[0] < best.lv)) best = { d, hit, isTarget, lv: d[0] };
      if (isTarget) break;
    }
    return best;
  }

  function sentenceNode(text, lang, hit) {
    const p = el("p", "wv-ex-" + lang);
    text.split(" ").forEach((raw, i) => {
      const t = raw.replace(/^\*/, "").replace(/\[.*\]$/, "");
      const isPunct = /^[^\p{L}\p{N}]+$/u.test(t);
      if (lang === "en" && i > 0 && !isPunct) p.append(" ");
      if (i === hit) p.append(el("mark", null, t)); else p.append(t);
    });
    return p;
  }

  function renderReveal(card) {
    const rv = $("#reveal");
    rv.innerHTML = "";
    const isZh = prefs.deck === "zh";
    const head = el("div", "wv-word");
    head.append(el("span", "wv-w " + (isZh ? "han" : "lat"), card.word));
    head.append(el("span", "wv-py", isZh ? card.py : (card.ipa ? `/${card.ipa}/` : "")));
    const say = el("button", "wv-say");
    say.title = "Nghe";
    say.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>';
    say.addEventListener("click", () => speak(card.word, prefs.deck));
    head.append(say);
    if (!isZh) {
      // Link tra từ điển Cambridge Anh–Việt (mở tab mới) để xem đầy đủ nghĩa, phát âm, ví dụ
      const cam = el("a", "btn ghost cam", "Tra Cambridge ↗");
      cam.href = "https://dictionary.cambridge.org/vi/dictionary/english-vietnamese/" + encodeURIComponent(card.word.toLowerCase().replace(/ /g, "-"));
      cam.target = "_blank"; cam.rel = "noopener";
      head.append(cam);
    }
    rv.append(head);

    const gap = lastGap;
    const when = gap === 0 ? "ôn lại trong hôm nay" : gap === 1 ? "ôn lại ngày mai" : `ôn lại sau ${gap} ngày`;
    const msg = result === "ok"
      ? `Đúng ngay lần đầu ✓ · ${when}`
      : `${prefs.answer === "choice" && wrongs ? "Chọn sai" : "Đã thêm vào mục Cần ôn lại"}${wrongs && prefs.answer !== "choice" ? ` · sai ${wrongs} lần` : ""}${hints ? ` · gợi ý ${hints} lần` : ""} · ${when}`;
    rv.append(el("p", "wv-result " + (result === "ok" ? "good" : "bad"), msg));

    if (!isZh) {
      // Từ tiếng Anh: ví dụ tiếng Anh đúng nghĩa (lấy từ từ điển) + nghĩa tiếng Việt, không kèm tiếng Trung
      if (card.exEn) {
        const box = el("div", "wv-ex");
        box.append(el("div", "wv-ex-label", "VÍ DỤ"));
        const p = el("p", "wv-ex-en-main");
        const stem = card.word.toLowerCase().slice(0, Math.max(3, card.word.length - 2));
        card.exEn.split(" ").forEach((w, i) => {
          if (i) p.append(" ");
          if (w.toLowerCase().replace(/[^a-z'-]/g, "").startsWith(stem)) p.append(el("mark", null, w)); else p.append(w);
        });
        box.append(p, el("p", "wv-ex-vi-sub", card.exVi));
        rv.append(box);
      }
    }
    const ex = isZh && window.SENTENCES ? findExample(card) : null;
    if (isZh && !window.SENTENCES) loadSentences().then(() => { if (phase === "done" && order[idx] === card) renderReveal(card); });
    if (ex) {
      const box = el("div", "wv-ex");
      box.append(el("div", "wv-ex-label", "VÍ DỤ"));
      box.append(el("p", "wv-ex-vi", ex.d[1]));
      const zhHit = isZh ? ex.hit : ex.d[2].split(" ").findIndex((t) => t.startsWith("*"));
      const enHit = isZh ? ex.d[3].split(" ").findIndex((t) => t.startsWith("*")) : ex.hit;
      box.append(sentenceNode(ex.d[2], "zh", zhHit), sentenceNode(ex.d[3], "en", enHit));
      rv.append(box);
    }
    const go = el("button", "btn primary", idx < order.length - 1 ? "Từ tiếp  →" : "Về từ đầu tiên");
    go.id = "go-next";
    go.addEventListener("click", next);
    rv.append(go);
    setTimeout(() => go.focus({ preventScroll: true }), 0);
  }

  // ---------- Trả lời ----------
  function isCorrect(card, raw) {
    const s = raw.trim();
    if (!s) return false;
    if (prefs.deck !== "zh") return normEn(s) === normEn(card.word);
    if (HAN.test(s)) return s.replace(/\s/g, "") === card.word;
    const p = normPy(s);
    return card.keys.some((k) => p === k || p === k.replace(/v/g, "u"));
  }

  let lastGap = 0;
  function finish(res) {
    const card = order[idx];
    phase = "done"; result = res;
    lastGap = schedule(card, res);
    window.HocTu.bump();
    window.HocTu.sfx(res === "ok" ? "ok" : "tap");
    if (res === "ok") {
      const c = $("#card"); c.classList.add("flash-ok"); setTimeout(() => c.classList.remove("flash-ok"), 900);
      set("known").add(card.id);
      set("review").delete(card.id);
    } else {
      set("review").add(card.id);
    }
    persist();
    if (prefs.auto) speak(card.word, prefs.deck);
    render();
  }

  function check() {
    if (phase !== "ask") { next(); return; }
    const card = order[idx], input = $("#answer");
    if (!input.value.trim()) return;
    if (isCorrect(card, input.value)) { finish(wrongs || hints ? "helped" : "ok"); return; }
    wrongs++;
    input.classList.remove("wrong"); void input.offsetWidth; input.classList.add("wrong");
    toast(wrongs >= 2 ? "Chưa đúng. Bấm Gợi ý để mở từng chữ." : "Chưa đúng, thử lại nhé.");
    input.select();
  }

  function hint() {
    if (phase !== "ask") return;
    const card = order[idx];
    const total = card.units.filter((u) => prefs.deck === "zh" || /[^ '-]/.test(u)).length;
    hints++;
    if (hints >= total) { finish("helped"); return; }
    renderHint(card);
    if (prefs.deck === "zh") {
      const syl = card.py.split(" / ")[0].split(" ");
      toast(`Gợi ý: ${card.units.slice(0, hints).join("")} (${syl.slice(0, hints).join(" ")})`, "hint-toast");
    }
    $("#answer").focus();
  }

  function go(delta) {
    if (!order.length) return;
    const lv = levelVal();
    if (lv === "review" || lv === "star" || lv === "due") {
      const cur = order[idx];
      const fresh = lv === "due" ? dueCards() : deck().cards.filter((c) => set(lv === "review" ? "review" : "stars").has(c.id));
      let at = fresh.indexOf(cur);
      if (at === -1) at = Math.min(idx, fresh.length) - (delta > 0 ? 1 : 0);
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

  // ---------- Phát âm: dùng bộ giọng đọc chung (common.js) ----------
  const speak = (text, lang) => window.HocTu.speak(text, lang === "zh" ? "zh" : "en");

  // ---------- Sự kiện ----------
  window.HocTu.setupOnboard("tuvung");
  const deckSel = $("#deck"), levelSel = $("#level"), orderSel = $("#order"), ansSel = $("#answerMode");
  deckSel.value = prefs.deck; orderSel.value = prefs.order; ansSel.value = prefs.answer;
  ansSel.addEventListener("change", () => { prefs.answer = ansSel.value; persist(); if (phase === "ask") { options = []; render(); } });
  $("#dueBtn").addEventListener("click", () => { prefs.level[prefs.deck] = "due"; levelSel.value = "due"; persist(); buildOrder(); loadCard(); });
  deckSel.addEventListener("change", () => { prefs.deck = deckSel.value; persist(); start(); });
  levelSel.addEventListener("change", () => { prefs.level[prefs.deck] = levelSel.value; persist(); buildOrder(); loadCard(); });
  orderSel.addEventListener("change", () => { prefs.order = orderSel.value; persist(); buildOrder(); loadCard(); });

  const autoBtn = $("#autoToggle");
  const setToggle = (on) => { autoBtn.classList.toggle("on", on); autoBtn.setAttribute("aria-pressed", on); };
  setToggle(prefs.auto);
  autoBtn.addEventListener("click", () => { prefs.auto = !prefs.auto; setToggle(prefs.auto); persist(); toast(prefs.auto ? "Tự đọc: BẬT" : "Tự đọc: TẮT"); });

  const input = $("#answer");
  let composing = false, composedAt = 0;
  input.addEventListener("compositionstart", () => { composing = true; });
  input.addEventListener("compositionend", () => { composing = false; composedAt = Date.now(); });
  input.addEventListener("input", () => input.classList.remove("wrong"));
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    if (e.isComposing || composing || e.keyCode === 229 || Date.now() - composedAt < 80) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { const c = order[idx]; if (c) speak(c.word, prefs.deck); return; }
    if (e.shiftKey) { hint(); return; }
    check();
  });
  $("#check").addEventListener("click", check);
  $("#hintBtn").addEventListener("click", hint);
  $("#giveUp").addEventListener("click", () => { if (phase === "ask") finish("fail"); });
  $("#prev").addEventListener("click", prev);
  $("#next").addEventListener("click", next);
  $("#play").addEventListener("click", () => { const c = order[idx]; if (c) speak(c.word, prefs.deck); });
  $("#star").addEventListener("click", () => {
    const card = order[idx]; if (!card) return;
    const s = set("stars");
    if (s.has(card.id)) { s.delete(card.id); toast("Đã bỏ đánh dấu"); } else { s.add(card.id); toast("Đã đánh dấu ★"); }
    persist(); updateTop();
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (prefs.answer === "choice" && phase === "ask" && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); choose(+e.key - 1); return; }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && phase === "done" && e.target.tagName !== "BUTTON") { e.preventDefault(); next(); return; }
    if (e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const c = order[idx]; if (c) speak(c.word, prefs.deck); }
  });

  // ---------- Tải dữ liệu theo nhu cầu ----------
  let sentencesP = null;
  function loadSentences() {
    if (!sentencesP) sentencesP = [1, 2, 3, 4, 5].reduce((p, i) => p.then(() => loadScript(`data/hsk${i}.js`)), Promise.resolve()).catch(() => {});
    return sentencesP;
  }
  async function start() {
    const d = deck();
    $("#loading").hidden = false; $("#body").hidden = true; $("#empty").hidden = true;
    try {
      if (!d.cards) {
        for (const f of [].concat(d.file)) await loadScript(f); // tải lần lượt: đợt 1 rồi đợt 2
        d.cards = d.build();
      }
    } catch (e) {
      $("#loading").textContent = "Không tải được dữ liệu từ vựng. Kiểm tra mạng rồi tải lại trang.";
      return;
    }
    $("#loading").hidden = true;
    fillLevels();
    buildOrder();
    loadCard();
    if (prefs.deck === "zh") setTimeout(loadSentences, 1500); // câu ví dụ tiếng Trung: tải sau, không làm chậm lúc mở trang
  }
  start();
})();
