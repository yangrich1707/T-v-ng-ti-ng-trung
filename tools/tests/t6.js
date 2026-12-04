const { chromium, devices } = require("playwright");
const serve = require("./serve.js"); const stub = require("./ttsstub.js");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result.map((x) => { const { blob, ...y } = x; return y; })); }; }), store);
(async () => {
  const srv = await serve(require("path").resolve(__dirname, "../.."));
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["microphone"] });
  await ctx.addInitScript(stub);
  const page = await ctx.newPage(); const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));
  await page.goto(BASE + "#/shadowing"); await page.waitForSelector(".shadow-modes");
  await page.screenshot({ path: OUT + "h1-setup.png", fullPage: true });
  console.log("modes:", (await page.$$eval(".shadow-modes .mode-card b", (b) => b.map((x) => x.textContent))).join(" | "));
  console.log("pick:", await page.textContent("[data-pick]"));
  // REPEAT, 3 câu, 1 lần, tự ghi âm
  await page.click('[data-seg="size"] [data-v="5"]'); await page.click('[data-seg="repeats"] [data-v="1"]');
  await page.check('[data-opt="autoRec"]');
  await page.click('[data-act="start"]'); await page.waitForSelector('[data-act="run"]');
  await page.click('[data-act="run"]');
  await page.waitForSelector(".shadow-status.play"); await page.screenshot({ path: OUT + "h2-repeat-play.png" });
  await page.waitForSelector(".shadow-status.turn"); console.log("turn:", await page.textContent(".shadow-status")); await page.screenshot({ path: OUT + "h3-repeat-turn.png" });
  await page.waitForFunction(() => document.querySelector("[data-count] b")?.textContent === "2", null, { timeout: 15000 });
  console.log("auto advanced to 2; recordings:", (await idb(page, "recordings")).map((r) => r.mode + ":" + r.dur).join(","));
  // dừng, sang shadow? thoát và tiếp tục
  await page.click('[data-act="run"]'); await page.waitForTimeout(200);
  console.log("stopped status:", await page.textContent(".shadow-status"));
  await page.click('[data-act="exit"]'); await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary");
  await page.waitForSelector(".shadow-modes");
  console.log("resume notice:", (await page.textContent(".notice.info")).replace(/\s+/g, " "));
  console.log("history:", (await page.textContent(".hist-list")).replace(/\s+/g, " "));
  await page.click('[data-act="resume"]'); await page.waitForSelector("[data-count]"); console.log("resumed at:", await page.textContent("[data-count]"));
  await page.click('[data-act="exit"]'); await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary"); await page.waitForSelector(".shadow-modes");
  await page.click('[data-act="drop"]');
  // SHADOW mode
  await page.click('[data-mode="shadow"]'); await page.click('[data-act="start"]'); await page.click('[data-act="run"]');
  await page.waitForSelector(".shadow-status.rec"); await page.screenshot({ path: OUT + "h4-shadow.png" });
  await page.waitForFunction(() => document.querySelector("[data-count] b")?.textContent === "2", null, { timeout: 15000 });
  console.log("shadow recordings:", (await idb(page, "recordings")).filter((r) => r.mode === "shadow").length);
  await page.click('[data-act="run"]'); await page.click('[data-act="exit"]'); await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary"); await page.waitForSelector(".shadow-modes"); await page.click('[data-act="drop"]');
  // BLIND + SLOW + LOOP + LISTEN + RECORD quick checks
  for (const m of ["blind", "slow", "loop", "listen"]) {
    await page.click(`[data-mode="${m}"]`); await page.click('[data-act="start"]'); await page.click('[data-act="run"]');
    await page.waitForFunction(() => window.__spoken?.length, null); 
    await page.waitForTimeout(800);
    const info = await page.evaluate(() => ({ last: window.__spoken[window.__spoken.length - 1], status: document.querySelector(".shadow-status").textContent, blurred: !!document.querySelector(".shadow-text.blind") && getComputedStyle(document.querySelector(".shadow-text")).filter }));
    console.log(m, JSON.stringify(info));
    if (m === "blind") { await page.screenshot({ path: OUT + "h5-blind.png" }); await page.click('[data-act="peek"]'); console.log("peek filter:", await page.$eval(".shadow-text", (e) => getComputedStyle(e).filter)); }
    await page.click('[data-act="run"]'); await page.click('[data-act="exit"]'); await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary"); await page.waitForSelector(".shadow-modes"); await page.click('[data-act="drop"]');
    await page.evaluate(() => { window.__spoken = []; });
  }
  await page.click('[data-mode="record"]'); await page.click('[data-seg="size"] [data-v="5"]'); await page.click('[data-act="start"]');
  await page.waitForSelector('[data-act="say"]'); await page.click('[data-act="say"]');
  await page.click('[data-r="start"]'); await page.waitForTimeout(900); await page.click('[data-r="stop"]'); await page.waitForSelector(".rec-list li");
  await page.click('.rec-list [data-r="ab"]'); await page.waitForTimeout(300);
  console.log("A/B played original:", await page.evaluate(() => window.__spoken.length));
  await page.screenshot({ path: OUT + "h6-record.png" });
  for (let i = 0; i < 5; i++) { await page.click('[data-act="next"]'); await page.waitForTimeout(250); if (await page.$(".done-card")) break; }
  await page.waitForSelector(".done-card"); console.log("done:", (await page.textContent(".done-card")).replace(/\s+/g, " "));
  const days = await idb(page, "days"); console.log("days:", JSON.stringify(days.map((d) => ({ id: d.id, shadowLines: d.shadowLines, shadowSec: d.shadowSec, sec: d.sec }))));
  // iPhone
  const ip = await browser.newContext({ ...devices["iPhone 13"], permissions: ["microphone"] }); await ip.addInitScript(stub);
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "#/shadowing"); await mp.waitForSelector(".shadow-modes"); await mp.waitForTimeout(300);
  await mp.screenshot({ path: OUT + "h7-iphone-setup.png" });
  await mp.click('[data-act="start"]'); await mp.click('[data-act="run"]'); await mp.waitForSelector(".shadow-status.turn, .shadow-status.play"); await mp.waitForTimeout(300);
  await mp.screenshot({ path: OUT + "h8-iphone-session.png" });
  console.log("iPhone overflow:", await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
