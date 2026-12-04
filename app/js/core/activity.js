// Đo thời gian học THẬT: chỉ tính khi đang ở màn hình học, tab đang hiển thị và có thao tác trong 90 giây gần nhất.
// Một "buổi học" = chuỗi hoạt động không ngắt quá 30 phút.
import { bumpDay } from "./progress.js";
import * as db from "./db.js";

const IDLE_MS = 90_000, TICK_MS = 15_000, SESSION_GAP = 30 * 60_000;
let current = null;           // { lang, kind }
let lastInput = 0, timer = null, pending = { sec: 0, shadowSec: 0 };

const onInput = () => { lastInput = Date.now(); };
["pointerdown", "keydown", "touchstart", "scroll"].forEach((e) => addEventListener(e, onInput, { passive: true, capture: true }));

async function tick() {
  if (!current || document.hidden) return;
  // Đang phát video/ghi âm cũng tính là hoạt động
  const busy = document.querySelector("[data-busy='1']");
  if (!busy && Date.now() - lastInput > IDLE_MS) return;
  pending.sec += TICK_MS / 1000;
  if (current.kind === "shadow") pending.shadowSec += TICK_MS / 1000;
  if (pending.sec >= 60) await flush();
}

export async function flush() {
  if (!current || !pending.sec) return;
  const { lang } = current;
  const inc = { ...pending };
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
  lastInput = Date.now();
  if (!timer) timer = setInterval(tick, TICK_MS);
}
export function stop() {
  flush();
  current = null;
  clearInterval(timer); timer = null;
}
addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
addEventListener("pagehide", () => flush());
