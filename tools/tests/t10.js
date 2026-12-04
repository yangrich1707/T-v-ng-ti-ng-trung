// Trình phát YouTube THẬT (không giả lập): tải IFrame API, tạo player, onReady, lấy tiêu đề
const { chromium } = require("playwright"); const serve = require("./serve.js");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
(async () => {
  const srv = await serve(require("path").resolve(__dirname, "../..")); const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE + "#/youtube/dQw4w9WgXcQ");
  const r = await Promise.race([
    p.waitForFunction(() => document.querySelector("[data-msg]")?.hidden, null, { timeout: 40000 }).then(() => "READY"),
    p.waitForSelector(".yt-msg .state-error", { timeout: 40000 }).then(async () => "ERROR: " + (await p.textContent(".yt-msg")).trim()),
  ]).catch((e) => "TIMEOUT " + e.message.slice(0, 80));
  console.log("player:", r);
  console.log("title:", await p.textContent("[data-title]"));
  console.log("iframe src:", await p.$eval(".yt-frame iframe", (f) => f.src.slice(0, 120)).catch(() => "none"));
  await p.screenshot({ path: __dirname + "/shots/y7-real-player.png" });
  console.log("pageerrors:", errs.length ? errs : "none"); await b.close(); srv.close();
})();
