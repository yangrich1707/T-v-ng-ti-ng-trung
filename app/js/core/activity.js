// Đo thời gian học THẬT: chỉ tính khi đang ở màn hình học, tab đang hiển thị và có thao tác trong 90 giây gần nhất.
// Một "buổi học" = chuỗi hoạt động không ngắt quá 30 phút.
import { bumpDay } from "./progress.js";
import * as db from "./db.js";

const IDLE_MS = 90_000, TICK_MS = 15_000, SESSION_GAP = 30 * 60_000;
let current = null;           // { lang, kind }
let lastInput = 0, timer = null, pending = { sec: 0, shadowSec: 0 }, lastTick = 0;

const onInput = () => { lastInput = Date.now(); };
["pointerdown", "keydown", "touchstart", "scroll"].forEach((e) => addEventListener(e, onInput, { passive: true, capture: true }));

// cộng phần thời gian từ lần đếm trước (tối đa một nhịp) nếu người học còn hoạt động
function accrue() {
  const now = Date.now(), dt = Math.min(TICK_MS, now - lastTick) / 1000;
  lastTick = now;
  if (!current || document.hidden || dt <= 0) return;
  const busy = document.querySelector("[data-busy='1']");
  if (!busy && now - lastInput > IDLE_MS) return;
  pending.sec += dt;
  if (current.kind === "shadow") pending.shadowSec += dt;
}
async function tick() {
  accrue();
  if (pending.sec >= 60) await flush();
}
export async function flush() {
  accrue();
  if (!current || pending.sec < 1) return;
  const { lang } = current;
  const inc = { sec: Math.round(pending.sec), shadowSec: Math.round(pending.shadowSec) };
  pending = { sec: 0, shadowSec: 0 };
  const last = await db.kvGet("lastActive:" + lang, 0);
  const now = Date.now();
  if (now - last > SESSION_GAP) inc.sessions = 1;
  await db.kvSet("lastActive:" + lang, now);
  await bumpDay(lang, inc);
}

export function start(lang, kind = "study") {
  if (current && (current.lang !== lang || current.kind !== kind)) flush();
  current = { lang, kind };
  lastInput = lastTick = Date.now();
  if (!timer) timer = setInterval(tick, TICK_MS);
}
export function stop() {
  flush();
  current = null;
  clearInterval(timer); timer = null;
}
addEventListener("visibilitychange", () => { if (document.hidden) flush(); else lastTick = Date.now(); });
addEventListener("pagehide", () => flush());
