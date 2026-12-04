// Thành phần giao diện dùng chung: thông báo, hộp thoại, trạng thái loading/empty/error, hiển thị pinyin theo thanh điệu.
import { icon } from "./icons.js";
import { esc } from "../core/util.js";
import { syllables, toneOf } from "../core/content.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- Toast ----------
export function toast(msg, kind = "info", ms = 3200) {
  let wrap = $("#toasts");
  if (!wrap) { wrap = Object.assign(document.createElement("div"), { id: "toasts" }); wrap.setAttribute("role", "status"); wrap.setAttribute("aria-live", "polite"); document.body.append(wrap); }
  const t = document.createElement("div");
  t.className = `toast toast-${kind}`;
  t.innerHTML = `${icon(kind === "error" ? "alert" : kind === "success" ? "check" : "info")}<span>${esc(msg)}</span>`;
  wrap.append(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, ms);
}

// ---------- Hộp thoại ----------
// modal({ title, body(html|Node), actions:[{label, kind, value}] , onOpen(el) }) → Promise<value>
export function modal({ title, body, actions = [{ label: "Đóng", value: null }], onOpen, wide = false, dismissable = true }) {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "modal" + (wide ? " modal-wide" : "");
    d.innerHTML = `<form method="dialog" class="modal-card">
      <header class="modal-head"><h2>${esc(title)}</h2>${dismissable ? `<button class="icon-btn" value="__close" aria-label="Đóng">${icon("x")}</button>` : ""}</header>
      <div class="modal-body"></div>
      <footer class="modal-foot">${actions.map((a, i) => `<button class="btn ${a.kind ? "btn-" + a.kind : "btn-ghost"}" value="${i}" ${a.submit === false ? 'type="button"' : ""}>${esc(a.label)}</button>`).join("")}</footer>
    </form>`;
    const b = d.querySelector(".modal-body");
    if (typeof body === "string") b.innerHTML = body; else if (body) b.append(body);
    document.body.append(d);
    let result = null;
    d.addEventListener("close", () => { d.remove(); resolve(result); });
    d.addEventListener("cancel", (e) => { if (!dismissable) e.preventDefault(); });
    d.querySelector("form").addEventListener("submit", (e) => {
      const v = e.submitter?.value;
      if (v === "__close" || v == null) { result = null; return; }
      const a = actions[+v];
      if (a.validate) { const ok = a.validate(d); if (!ok) { e.preventDefault(); return; } }
      result = typeof a.value === "function" ? a.value(d) : a.value;
    });
    d.showModal();
    onOpen?.(d);
  });
}
export const confirmDialog = (title, text, { ok = "Đồng ý", danger = false } = {}) =>
  modal({ title, body: `<p>${esc(text)}</p>`, actions: [{ label: "Hủy", value: false }, { label: ok, kind: danger ? "danger" : "primary", value: true }] });

// ---------- Trạng thái ----------
export const loading = (text = "Đang tải…") => `<div class="state state-loading"><span class="spinner" aria-hidden="true"></span><p>${esc(text)}</p></div>`;
export const empty = (title, text = "", actionHtml = "", ic = "layers") => `<div class="state state-empty">${icon(ic, "state-ic")}<h3>${esc(title)}</h3>${text ? `<p>${text}</p>` : ""}${actionHtml}</div>`;
export const errorState = (err, retry = true) => `<div class="state state-error">${icon("alert", "state-ic")}<h3>Có lỗi xảy ra</h3><p>${esc(err?.message || err)}</p>${retry ? `<button class="btn btn-ghost" data-retry>${icon("refresh")} Thử lại</button>` : ""}</div>`;

// ---------- Pinyin tô màu theo thanh ----------
export function pinyinHtml(py) {
  if (!py) return "";
  return py.split(" / ").map((alt) => syllables(alt).map((s) => `<span class="t${toneOf(s)}">${esc(s)}</span>`).join(" ")).join(' <span class="muted">/</span> ');
}
// Chữ Hán tô màu theo thanh (mỗi chữ ứng với một âm tiết) — chỉ khi số chữ khớp số âm tiết
export function hanziHtml(word, py) {
  const chars = [...word], syl = syllables(String(py || "").split(" / ")[0]);
  if (chars.length !== syl.length) return esc(word);
  return chars.map((c, i) => `<span class="t${toneOf(syl[i])}">${esc(c)}</span>`).join("");
}

export function seg(name, options, value) {
  return `<div class="seg" role="radiogroup" data-seg="${name}">${options.map(([v, l]) =>
    `<button type="button" role="radio" aria-checked="${v === value}" class="${v === value ? "on" : ""}" data-v="${esc(v)}">${l}</button>`).join("")}</div>`;
}
export function onSeg(root, name, fn) {
  root.querySelector(`[data-seg="${name}"]`)?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    b.parentElement.querySelectorAll("button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
    fn(b.dataset.v);
  });
}
export { icon, esc };
