// Phần dùng chung cho cả hai trang: thống kê hôm nay + chuỗi ngày học, bảng hướng dẫn, thông báo, tải script theo nhu cầu.
(() => {
  "use strict";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const yesterday = () => { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  // ---------- Thống kê: số lượt đúng hôm nay, chuỗi ngày học liên tiếp ----------
  const STATS = "hoctu-stats";
  function readStats() {
    const s = store.get(STATS, { day: "", count: 0, streak: 0, last: "" });
    if (s.day !== today()) { s.day = today(); s.count = 0; }
    return s;
  }
  // Mục tiêu hằng ngày (giống các app học ngôn ngữ): số câu/từ cần học mỗi ngày, bấm vào ô thống kê để đổi
  const GOALS = [10, 20, 30, 50, 100];
  const getGoal = () => { const g = store.get("hoctu-goal", 20); return GOALS.includes(g) ? g : 20; };
  function renderStats() {
    const s = readStats();
    const alive = s.last === today() || s.last === yesterday();
    const el = document.getElementById("today");
    if (!el) return;
    const goal = getGoal();
    if (!el.querySelector(".goal-ring")) {
      const ring = document.createElement("span");
      ring.className = "goal-ring"; ring.setAttribute("aria-hidden", "true");
      ring.innerHTML = '<svg viewBox="0 0 36 36"><circle class="gr-bg" cx="18" cy="18" r="15"/><circle class="gr-fg" cx="18" cy="18" r="15" pathLength="100"/></svg>';
      el.prepend(ring);
      const cnt = el.querySelector("[data-count]");
      const g = document.createElement("span"); g.className = "goal-of"; g.dataset.goal = "";
      cnt.after(g);
      el.setAttribute("role", "button"); el.tabIndex = 0;
      const cycle = () => {
        const next = GOALS[(GOALS.indexOf(getGoal()) + 1) % GOALS.length];
        store.set("hoctu-goal", next); renderStats(); toast(`Mục tiêu mỗi ngày: ${next} câu/từ`);
      };
      el.addEventListener("click", cycle);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycle(); } });
    }
    el.querySelector("[data-count]").textContent = s.count;
    el.querySelector("[data-goal]").textContent = "/" + goal;
    el.querySelector("[data-streak]").textContent = alive ? s.streak : 0;
    const pct = Math.min(100, Math.round(s.count / goal * 100));
    el.querySelector(".gr-fg").style.strokeDasharray = `${pct} 100`;
    el.classList.toggle("goal-done", s.count >= goal);
    el.title = `Hôm nay đã học ${s.count}/${goal} câu/từ · học liên tiếp ${alive ? s.streak : 0} ngày · bấm để đổi mục tiêu`;
  }
  function bump() {
    const s = readStats();
    if (s.last !== today()) { s.streak = s.last === yesterday() ? s.streak + 1 : 1; s.last = today(); }
    s.count++;
    store.set(STATS, s);
    renderStats();
    const el = document.getElementById("today");
    if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
    if (s.count === getGoal()) { setTimeout(() => toast(`Đạt mục tiêu hôm nay: ${s.count} câu/từ! Chuỗi ${s.streak} ngày 🔥`, "goal-toast"), 700); sfx("goal"); }
  }

  // ---------- Âm thanh phản hồi (tự tạo bằng Web Audio, không cần tải file) + rung trên điện thoại ----------
  let actx = null;
  const soundOn = () => store.get("hoctu-sound", true);
  function tone(freq, start, dur, type = "sine", vol = 0.12) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, actx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol, actx.currentTime + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + start + dur);
    o.connect(g).connect(actx.destination);
    o.start(actx.currentTime + start); o.stop(actx.currentTime + start + dur + 0.02);
  }
  function sfx(kind) {
    if (kind === "bad" && navigator.vibrate) { try { navigator.vibrate(60); } catch {} }
    if (!soundOn()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      if (kind === "ok") { tone(660, 0, 0.12); tone(990, 0.09, 0.18); }
      else if (kind === "bad") { tone(220, 0, 0.18, "triangle", 0.1); }
      else if (kind === "goal") { tone(523, 0, 0.14); tone(659, 0.12, 0.14); tone(784, 0.24, 0.14); tone(1047, 0.36, 0.3); }
      else if (kind === "tap") { tone(880, 0, 0.05, "sine", 0.05); }
    } catch {}
  }

  // ---------- Bảng hướng dẫn (hiện lần đầu, mở lại bằng nút ?) ----------
  function setupOnboard(pageKey) {
    const box = document.getElementById("onboard"), btn = document.getElementById("helpBtn");
    if (!box) return;
    const KEY = "hoctu-onboard-" + pageKey;
    const show = (on) => { box.hidden = !on; btn?.setAttribute("aria-expanded", on); };
    show(!store.get(KEY, false));
    box.querySelector("[data-close]")?.addEventListener("click", () => { store.set(KEY, true); show(false); document.querySelector(".slot.cur input, #answer")?.focus({ preventScroll: true }); window.scrollTo(0, 0); });
    btn?.addEventListener("click", () => show(box.hidden));
  }

  // ---------- Thông báo ----------
  let timer;
  function toast(msg, kind = "") {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.className = "toast show " + kind;
    clearTimeout(timer);
    timer = setTimeout(() => { t.className = "toast " + kind; }, 2400);
  }

  // ---------- Tải script khi cần ----------
  const loading = {};
  function loadScript(src) {
    if (!loading[src]) loading[src] = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => { delete loading[src]; rej(new Error("Không tải được " + src)); };
      document.head.append(s);
    });
    return loading[src];
  }

  const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const IS_ANDROID = /Android/i.test(navigator.userAgent);

  // ---------- Giọng đọc (Web Speech API) ----------
  // Chọn giọng tốt nhất trên máy: loại giọng Quảng Đông (zh-HK), ưu tiên giọng Phổ thông chuẩn (zh-CN)
  // và giọng chất lượng cao (Natural / Neural / Premium / Enhanced / Google). Người học có thể tự chọn giọng.
  const synth = window.speechSynthesis;
  const VKEY = "hoctu-voice";
  const vprefs = Object.assign({ zh: "", en: "", rate: { zh: 0.85, en: 0.9 } }, store.get(VKEY, {}));
  let voices = [];
  const listeners = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; listeners.forEach((f) => f()); };
  if (synth) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); setTimeout(loadVoices, 600); }

  const isLang = (v, lang) => lang === "zh"
    ? /^(zh|cmn)/i.test(v.lang) && !/(HK|MO|yue)/i.test(v.lang) && !/cantonese|粤|粵|sin-ji|sinji/i.test(v.name)
    : /^en/i.test(v.lang);
  function score(v, lang) {
    let s = 0;
    if (lang === "zh") {
      if (/zh[-_]CN|cmn|Hans/i.test(v.lang)) s += 200; else if (/TW/i.test(v.lang)) s += 40; // chuẩn đại lục luôn đứng trước
      if (/xiaoxiao|xiaoyi|yunxi|yunjian|yunyang|xiaochen|tingting|lili|yaoyao|huihui|普通话|普通話|mandarin/i.test(v.name)) s += 10;
    } else {
      if (/en[-_]GB/i.test(v.lang)) s += 100; else if (/en[-_]US/i.test(v.lang)) s += 95; else s += 50;
    }
    if (/natural|neural/i.test(v.name)) s += 60;
    if (/premium/i.test(v.name)) s += 55;
    if (/enhanced/i.test(v.name)) s += 45;
    if (/google/i.test(v.name)) s += 40;
    if (/online/i.test(v.name)) s += 20;
    if (/compact|espeak/i.test(v.name)) s -= 50;
    return s;
  }
  const voiceList = (lang) => voices.filter((v) => isLang(v, lang)).sort((a, b) => score(b, lang) - score(a, lang));
  function voiceFor(lang) {
    const l = lang === "zh" ? "zh" : "en";
    const list = voiceList(l);
    return list.find((v) => v.voiceURI === vprefs[l]) || list[0] || null;
  }
  function makeUtter(text, lang) {
    const l = lang === "zh" ? "zh" : "en";
    const u = new SpeechSynthesisUtterance(text);
    const v = voiceFor(l);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = l === "zh" ? "zh-CN" : "en-GB";
    u.rate = vprefs.rate[l] || 1;
    return u;
  }
  let warnedMissing = false;
  // speak("…", "zh") đọc ngay; speak([["…","zh"],["…","en"]]) đọc lần lượt
  function speak(text, lang) {
    if (!synth) { toast("Trình duyệt không hỗ trợ đọc thành tiếng."); return; }
    const items = Array.isArray(text) ? text : [[text, lang]];
    if (!warnedMissing && voices.length && items.some(([, l]) => l === "zh") && !voiceFor("zh")) {
      warnedMissing = true;
      toast("Máy chưa có giọng đọc tiếng Trung chuẩn. Bấm “Giọng đọc” để xem cách cài.");
    }
    synth.cancel();
    if (synth.paused) synth.resume();
    for (const [t, l] of items) if (t) synth.speak(makeUtter(t, l));
  }

  function installTip() {
    if (IS_IOS) return "iPhone/iPad: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Trung (Trung Quốc đại lục) → tải giọng có chữ “Nâng cao” hoặc “Cao cấp” (vd: Tingting, Lili). Sau đó mở lại trang.";
    if (IS_MAC) return "Mac: Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → Quản lý giọng nói → Tiếng Trung (Trung Quốc đại lục) → tải giọng “Nâng cao/Cao cấp”. Hoặc mở trang bằng Chrome để dùng giọng Google 普通话.";
    if (IS_ANDROID) return "Android: mở trang bằng Chrome. Cài đặt → Hệ thống → Ngôn ngữ → Chuyển văn bản thành giọng nói → Công cụ của Google → tải dữ liệu giọng “Tiếng Trung (Giản thể)”.";
    return "Windows: mở trang bằng Microsoft Edge để có giọng tự nhiên nhất (Xiaoxiao/Yunxi “Online (Natural)”). Hoặc Chrome có giọng Google 普通话. Có thể thêm giọng: Settings → Time & language → Speech → Add voices → 中文(简体).";
  }

  // ---------- Bảng chọn giọng ----------
  function setupVoicePanel() {
    const toggles = document.querySelector(".toggles");
    if (!toggles || !synth) return;
    const btn = document.createElement("button");
    btn.className = "chip-toggle voice-btn"; btn.id = "voiceBtn"; btn.type = "button";
    btn.textContent = "Giọng đọc"; btn.setAttribute("aria-expanded", "false");
    toggles.append(btn);
    const sb = document.createElement("button");
    sb.className = "chip-toggle" + (soundOn() ? " on" : ""); sb.type = "button"; sb.id = "soundBtn";
    sb.textContent = "Âm thanh"; sb.title = "Tiếng báo đúng / sai"; sb.setAttribute("aria-pressed", soundOn());
    sb.addEventListener("click", () => {
      const on = !soundOn(); store.set("hoctu-sound", on);
      sb.classList.toggle("on", on); sb.setAttribute("aria-pressed", on);
      if (on) sfx("ok"); toast(on ? "Âm thanh: BẬT" : "Âm thanh: TẮT");
    });
    btn.before(sb);
    const panel = document.createElement("section");
    panel.className = "voice-panel"; panel.id = "voicePanel"; panel.hidden = true; panel.setAttribute("aria-label", "Giọng đọc");
    panel.innerHTML = `
      <div class="vp-head"><h2>Giọng đọc</h2><button class="icon" data-vclose title="Đóng">✕</button></div>
      <div class="vp-row">
        <label class="field"><span>Tiếng Trung (Phổ thông)</span><select id="vzh"></select></label>
        <label class="field vp-rate"><span>Tốc độ <b id="vzhRate"></b></span><input id="vzhR" type="range" min="0.6" max="1.2" step="0.05"></label>
        <button class="btn" data-vtest="zh">Nghe thử</button>
      </div>
      <div class="vp-row">
        <label class="field"><span>Tiếng Anh</span><select id="ven"></select></label>
        <label class="field vp-rate"><span>Tốc độ <b id="venRate"></b></span><input id="venR" type="range" min="0.6" max="1.2" step="0.05"></label>
        <button class="btn" data-vtest="en">Nghe thử</button>
      </div>
      <p class="vp-warn" id="vpWarn" hidden></p>
      <p class="vp-tip"><b>Muốn giọng chuẩn hơn?</b> ${installTip()}</p>`;
    document.querySelector(".toolbar")?.after(panel);
    const fill = () => {
      for (const l of ["zh", "en"]) {
        const sel = panel.querySelector("#v" + l), list = voiceList(l), cur = voiceFor(l);
        sel.innerHTML = "";
        if (!list.length) { const o = document.createElement("option"); o.textContent = "(máy chưa có giọng)"; sel.append(o); continue; }
        list.forEach((v, i) => {
          const o = document.createElement("option");
          o.value = v.voiceURI;
          o.textContent = `${v.name} · ${v.lang}${i === 0 ? " · đề xuất" : ""}`;
          sel.append(o);
        });
        if (cur) sel.value = cur.voiceURI;
        panel.querySelector(`#v${l}R`).value = vprefs.rate[l];
        panel.querySelector(`#v${l}Rate`).textContent = "×" + Number(vprefs.rate[l]).toFixed(2);
      }
      const warn = panel.querySelector("#vpWarn");
      const zh = voiceList("zh");
      warn.hidden = zh.length > 0 && score(zh[0], "zh") >= 200;
      warn.textContent = zh.length ? "Máy chỉ có giọng tiếng Trung chất lượng thấp hoặc không phải giọng Trung Quốc đại lục. Xem hướng dẫn cài giọng chuẩn bên dưới."
        : "Máy chưa có giọng đọc tiếng Trung. Xem hướng dẫn cài bên dưới.";
    };
    listeners.push(() => { if (!panel.hidden) fill(); });
    const show = (on) => { panel.hidden = !on; btn.setAttribute("aria-expanded", on); btn.classList.toggle("on", on); if (on) fill(); };
    btn.addEventListener("click", () => show(panel.hidden));
    panel.querySelector("[data-vclose]").addEventListener("click", () => show(false));
    for (const l of ["zh", "en"]) {
      panel.querySelector("#v" + l).addEventListener("change", (e) => { vprefs[l] = e.target.value; store.set(VKEY, vprefs); });
      panel.querySelector(`#v${l}R`).addEventListener("input", (e) => {
        vprefs.rate[l] = +e.target.value; store.set(VKEY, vprefs);
        panel.querySelector(`#v${l}Rate`).textContent = "×" + Number(vprefs.rate[l]).toFixed(2);
      });
    }
    panel.querySelectorAll("[data-vtest]").forEach((b) => b.addEventListener("click", () => {
      const l = b.dataset.vtest;
      speak(l === "zh" ? "你好！我叫小明。我们一起学习汉语吧。" : "Practice makes perfect. Learning a new language opens many doors.", l);
    }));
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (IS_MAC) document.querySelectorAll("kbd.mod").forEach((k) => { k.textContent = "⌘"; });
    renderStats();
    setupVoicePanel();
  });

  window.HocTu = { store, bump, renderStats, setupOnboard, toast, loadScript, IS_MAC, speak, sfx };
})();
