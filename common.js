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
  function renderStats() {
    const s = readStats();
    const alive = s.last === today() || s.last === yesterday();
    const el = document.getElementById("today");
    if (!el) return;
    el.querySelector("[data-count]").textContent = s.count;
    el.querySelector("[data-streak]").textContent = alive ? s.streak : 0;
    el.title = `Hôm nay đã học ${s.count} câu/từ · học liên tiếp ${alive ? s.streak : 0} ngày`;
  }
  function bump() {
    const s = readStats();
    if (s.last !== today()) { s.streak = s.last === yesterday() ? s.streak + 1 : 1; s.last = today(); }
    s.count++;
    store.set(STATS, s);
    renderStats();
    const el = document.getElementById("today");
    if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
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
  document.addEventListener("DOMContentLoaded", () => {
    if (IS_MAC) document.querySelectorAll("kbd.mod").forEach((k) => { k.textContent = "⌘"; });
    renderStats();
  });

  window.HocTu = { store, bump, renderStats, setupOnboard, toast, loadScript, IS_MAC };
})();
