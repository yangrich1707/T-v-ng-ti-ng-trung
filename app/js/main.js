// Khởi động ứng dụng: khung giao diện, điều hướng (hash router), chuyển ngôn ngữ, giao diện sáng/tối.
import * as db from "./core/db.js";
import { getSettings, setSetting } from "./core/settings.js";
import { bus } from "./core/progress.js";
import * as activity from "./core/activity.js";
import { streakInfo } from "./core/stats.js";
import { $, $$, icon, toast, modal, errorState, loading } from "./ui/ui.js";

const NAV = [
  { id: "dashboard", label: "Tổng quan", icon: "home", tab: true },
  { id: "vocab", label: "Từ vựng", icon: "book", tab: true },
  { id: "review", label: "Ôn tập", icon: "repeat", tab: true },
  { id: "sentences", label: "Luyện câu", icon: "chat" },
  { id: "listening", label: "Luyện nghe", icon: "headphones" },
  { id: "shadowing", label: "Shadowing", icon: "mic", tab: true },
  { id: "youtube", label: "YouTube", icon: "video" },
  { id: "stats", label: "Thống kê", icon: "chart" },
  { id: "settings", label: "Cài đặt", icon: "settings" },
];
const VIEWS = {
  dashboard: () => import("./views/dashboard.js"),
  vocab: () => import("./views/vocab.js"),
  review: () => import("./views/review.js"),
  sentences: () => import("./views/sentences.js"),
  listening: () => import("./views/listening.js"),
  shadowing: () => import("./views/shadowing.js"),
  youtube: () => import("./views/youtube.js"),
  stats: () => import("./views/stats.js"),
  settings: () => import("./views/settings.js"),
  more: () => import("./views/more.js"),
};

const ctx = { lang: "zh", route: "dashboard", params: [], query: new URLSearchParams() };
let cleanup = null, renderToken = 0;

function parseHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  return { route: parts[0] || "dashboard", params: parts.slice(1), query: new URLSearchParams(qs || "") };
}
export const navigate = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
ctx.navigate = navigate;

function buildNav() {
  $("#sideNav").innerHTML = NAV.map((n) => `<a href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${n.label}</span></a>`).join("");
  $("#tabBar").innerHTML = NAV.filter((n) => n.tab).map((n) => `<a href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${n.label}</span></a>`).join("")
    + `<a href="#/more" data-nav="more">${icon("menu")}<span>Thêm</span></a>`;
  $(".top-settings").innerHTML = icon("settings");
}
function markNav() {
  const r = ctx.route;
  const inMore = !NAV.find((n) => n.id === r)?.tab && r !== "dashboard";
  $$("[data-nav]").forEach((a) => {
    const on = a.dataset.nav === r || (a.dataset.nav === "more" && inMore && a.closest("#tabBar"));
    a.classList.toggle("active", !!on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $$("#langSwitch button").forEach((b) => { const on = b.dataset.lang === ctx.lang; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
  document.documentElement.dataset.lang = ctx.lang;
}

async function render() {
  const { route, params, query } = parseHash();
  const token = ++renderToken;
  Object.assign(ctx, { route: VIEWS[route] ? route : "dashboard", params, query });
  markNav();
  updateStreak();
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  activity.stop();
  // phần tử mới cho mỗi lần hiển thị → listener của màn trước không bị cộng dồn
  const prev = $("#view");
  const view = prev.cloneNode(false);
  prev.replaceWith(view);
  view.innerHTML = loading();
  try {
    const mod = await VIEWS[ctx.route]();
    if (token !== renderToken) return;
    view.innerHTML = "";
    view.className = "view view-" + ctx.route;
    cleanup = (await mod.render(view, ctx)) || null;
    if (token === renderToken) { view.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  } catch (e) {
    console.error(e);
    if (token !== renderToken) return;
    view.innerHTML = errorState(e);
    view.querySelector("[data-retry]")?.addEventListener("click", render);
  }
}

async function updateStreak() {
  try {
    const s = await streakInfo();
    $("#streakChip").innerHTML = `${icon("flame")}<b>${s.current}</b><span class="sr-only"> ngày liên tiếp</span>`;
    $("#streakChip").classList.toggle("hot", s.activeToday);
    $("#streakChip").title = s.activeToday ? `Học liên tiếp ${s.current} ngày` : s.current ? `Chuỗi ${s.current} ngày — học hôm nay để giữ chuỗi` : "Chưa có chuỗi ngày học";
  } catch {}
}

function applyTheme(theme) {
  const dark = theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

async function init() {
  window.__appStarted = true;
  buildNav();
  try { await db.openDB(); }
  catch (e) {
    $("#view").innerHTML = errorState(new Error(`Không mở được bộ nhớ của trình duyệt (${e.message}). Nếu bạn đang dùng chế độ duyệt riêng tư, hãy mở ở tab thường.`), false);
    return;
  }
  const s = await getSettings();
  ctx.lang = s.lang === "en" ? "en" : "zh";
  applyTheme(s.theme);
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", async () => applyTheme((await getSettings()).theme));
  document.addEventListener("settings", (e) => applyTheme(e.detail.theme));

  $("#langSwitch").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-lang]"); if (!b || b.dataset.lang === ctx.lang) return;
    ctx.lang = b.dataset.lang;
    await setSetting("lang", ctx.lang);
    render();
  });
  addEventListener("hashchange", render);
  bus.addEventListener("day", updateStreak);
  updateStreak();
  render();
  db.requestPersist();
  localDisk();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js", { scope: "./" }).catch((e) => console.warn("SW", e));
  }
}
// Máy chủ cục bộ (START-WINDOWS.bat / START-MAC.command): tự sao lưu ra ổ đĩa + gợi ý khôi phục khi trình duyệt trống
async function localDisk() {
  const ls = await import("./core/localserver.js");
  if (!(await ls.startAuto())) return;
  ls.onAuto((e) => {
    if (e.warn) toast("Sao lưu tự động: " + e.warn, "info", 8000);
    if (e.error) toast("Không tự sao lưu ra ổ đĩa được: " + e.error, "error", 6000);
  });
  const f = await ls.restoreHint();
  if (!f) return;
  const go = await modal({ title: "Có bản sao lưu trên ổ đĩa",
    body: `<p>Trình duyệt này <b>chưa có dữ liệu học</b>, nhưng thư mục sao lưu trên máy có bản <b>${new Date(f.mtime).toLocaleString("vi-VN")}</b>.</p>
      <p class="muted" style="font-size:13.5px">Thường gặp khi mở bằng trình duyệt khác, sau khi xóa dữ liệu duyệt web, hoặc ở máy mới. Bạn có thể khôi phục trong Cài đặt → Sao lưu trên ổ đĩa.</p>`,
    actions: [{ label: "Để sau", value: false }, { label: "Mở Cài đặt", kind: "primary", value: true }] });
  if (go) location.hash = "#/settings";
}

addEventListener("error", (e) => console.error(e.error || e.message));
addEventListener("unhandledrejection", (e) => { console.error(e.reason); toast(e.reason?.message || "Có lỗi không mong muốn", "error"); });
init();
export { ctx };
