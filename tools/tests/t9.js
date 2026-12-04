// Offline cho các màn mới + ảnh chế độ tối trên iPhone
const { chromium, devices } = require("playwright"); const serve = require("./serve.js");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/"; const OUT = __dirname + "/shots/";
(async () => {
  const srv = await serve(require("path").resolve(__dirname, "../..")); const b = await chromium.launch(); const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(BASE); await p.waitForSelector(".hero");
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
  await p.reload(); await p.waitForSelector(".hero"); await p.waitForTimeout(1500);
  await ctx.setOffline(true);
  for (const [r, sel] of [["sentences", ".sent-text"], ["listening", ".play-big"], ["shadowing", ".shadow-modes"], ["vocab", ".word-row"], ["youtube", "[data-add]"]]) {
    await p.goto(BASE + "#/" + r).catch(() => {}); await p.reload().catch(() => {});
    const ok = await p.waitForSelector(sel, { timeout: 8000 }).then(() => true).catch(() => false);
    console.log("offline", r, ok);
  }
  await p.goto(BASE + "#/youtube/dQw4w9WgXcQ"); await p.waitForSelector(".yt-msg .state-error", { timeout: 25000 }).catch(() => {});
  console.log("offline youtube player msg:", (await p.textContent(".yt-msg").catch(() => "")).trim().slice(0, 80));
  await ctx.setOffline(false);
  const ip = await b.newContext({ ...devices["iPhone 13"], colorScheme: "dark" }); const m = await ip.newPage();
  m.on("pageerror", (e) => errors.push("[m] " + e.message));
  await m.goto(BASE + "#/sentences"); await m.waitForSelector(".sent-text"); await m.waitForTimeout(500); await m.screenshot({ path: OUT + "d1-iphone-dark-sentences.png" });
  await m.goto(BASE + "#/shadowing"); await m.waitForSelector(".shadow-modes"); await m.waitForTimeout(500); await m.screenshot({ path: OUT + "d2-iphone-dark-shadowing.png" });
  await m.goto(BASE + "#/dashboard"); await m.waitForSelector(".hero"); await m.waitForTimeout(500); await m.screenshot({ path: OUT + "d3-iphone-dark-dashboard.png", fullPage: true });
  console.log("ERRORS:", errors.length ? errors : "none"); await b.close(); srv.close();
})();
