const { chromium, devices } = require("playwright");
const serve = require("./serve.js");
const ROOT = require("path").resolve(__dirname, "../..");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result); }; }), store);

(async () => {
  const srv = await serve(ROOT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  // empty due → toast
  await page.goto(BASE + "#/review"); await page.waitForSelector(".review-setup");
  await page.click('[data-act="start"]'); await page.waitForSelector(".toast");
  console.log("empty due toast:", await page.textContent(".toast"));
  await page.screenshot({ path: OUT + "r1-setup.png" });

  // new words, flashcard, 10
  await page.click('[data-src="new"]'); await page.click('[data-seg="size"] [data-v="10"]');
  console.log("newcount:", await page.textContent("[data-newcount]"));
  await page.click('[data-act="start"]'); await page.waitForSelector(".qcard");
  await page.screenshot({ path: OUT + "r2-flash-front.png" });
  await page.keyboard.press("Space"); await page.waitForSelector(".grade-row");
  await page.screenshot({ path: OUT + "r3-flash-back.png" });
  console.log("grade labels:", (await page.$$eval(".grade-btn", (b) => b.map((x) => x.innerText.replace(/\s+/g, " ")))).join(" | "));
  // answer: first Again (requeue), rest Good via keyboard
  await page.keyboard.press("1");
  for (let i = 0; i < 12; i++) {
    if (await page.$(".done-card")) break;
    await page.waitForSelector('[data-act="flip"]');
    await page.keyboard.press("Space"); await page.waitForSelector(".grade-row");
    await page.keyboard.press("3");
    await page.waitForTimeout(80);
  }
  await page.waitForSelector(".done-card");
  console.log("done:", (await page.textContent(".done-card")).replace(/\s+/g, " ").slice(0, 120));
  await page.screenshot({ path: OUT + "r4-done.png" });
  let prog = await idb(page, "progress");
  console.log("progress records:", prog.length, "statuses ivl:", prog.map((p) => p.ivl).join(","));
  const log = await idb(page, "reviewLog");
  console.log("reviewLog:", log.length, "days:", JSON.stringify(await idb(page, "days")));

  // choice mode
  await page.click('[data-act="again"]'); await page.waitForSelector(".review-setup");
  await page.click('[data-src="new"]'); await page.click('[data-mode="choice"]'); await page.click('[data-act="start"]');
  await page.waitForSelector(".choice");
  await page.screenshot({ path: OUT + "r5-choice.png" });
  await page.keyboard.press("2"); await page.waitForSelector('[data-act="next"]');
  console.log("choice marked:", await page.$$eval(".choice", (b) => b.map((x) => x.className.replace("choice", "").trim() || "-").join(",")));
  await page.screenshot({ path: OUT + "r6-choice-answered.png" });
  await page.click('[data-act="next"]');
  await page.click('[data-act="exit"]'); await page.waitForSelector(".review-setup");

  // type mode
  await page.click('[data-src="new"]'); await page.click('[data-mode="type"]'); await page.click('[data-act="start"]');
  await page.waitForSelector("[data-in]");
  const vi = await page.textContent(".q-vi");
  await page.click('[data-act="hint"]'); console.log("hint:", await page.textContent("[data-fb]"));
  await page.fill("[data-in]", "zzz"); await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  console.log("wrong fb:", await page.textContent("[data-fb]"));
  await page.screenshot({ path: OUT + "r7-type.png" });
  await page.click('[data-act="idk"]'); await page.waitForSelector('[data-act="next"]'); await page.click('[data-act="next"]');
  await page.waitForFunction((v) => document.querySelector(".q-vi")?.textContent !== v && !document.querySelector("[data-in]")?.disabled, vi);
  const q = await page.textContent(".q-vi");
  const word = await page.evaluate(async (vi) => { const m = await import("./js/core/content.js"); const ws = await m.getItems("zh", "word"); return ws.find((w) => w.vi === vi)?.py; }, q);
  await page.fill("[data-in]", word.replace(/[āáǎà]/g, "a").replace(/[ēéěè]/g, "e").replace(/[īíǐì]/g, "i").replace(/[ōóǒò]/g, "o").replace(/[ūúǔù]/g, "u").replace(/[ǖǘǚǜ]/g, "v"));
  await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  console.log("typed pinyin", word, "→", await page.textContent("[data-fb]"));
  await page.click('[data-act="exit"]'); await page.waitForSelector(".review-setup");

  // cloze + listen
  await page.click('[data-src="new"]'); await page.click('[data-mode="cloze"]'); await page.click('[data-act="start"]');
  await page.waitForSelector(".choice"); await page.screenshot({ path: OUT + "r8-cloze.png" });
  console.log("cloze prompt:", await page.textContent(".q-prompt"));
  await page.click('[data-act="exit"]'); await page.waitForSelector(".review-setup");
  await page.click('[data-mode="listen"]'); await page.click('[data-act="start"]'); await page.waitForSelector(".choice");
  console.log("listen prompt:", await page.textContent(".q-prompt"));
  await page.click('[data-act="exit"]');

  // dashboard + stats after activity
  await page.goto(BASE + "#/dashboard"); await page.waitForSelector(".hero"); await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + "r9-dashboard-after.png", fullPage: true });
  console.log("KPIS:", (await page.$$eval(".kpi", (els) => els.map((e) => e.innerText.replace(/\s+/g, " ")))).join(" | "));
  await page.goto(BASE + "#/stats"); await page.waitForSelector(".chart, .kpis");
  await page.screenshot({ path: OUT + "r10-stats.png", fullPage: true });

  // persistence across reload
  await page.reload(); await page.waitForSelector(".kpis");
  prog = await idb(page, "progress"); console.log("after reload progress:", prog.length);

  // iPhone flashcard + choice
  const ip = await browser.newContext({ ...devices["iPhone 13"] });
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "#/review?src=new"); await mp.waitForSelector(".review-setup");
  await mp.screenshot({ path: OUT + "r11-iphone-setup.png", fullPage: true });
  await mp.click('[data-mode="choice"]'); await mp.click('[data-act="start"]'); await mp.waitForSelector(".choice");
  await mp.screenshot({ path: OUT + "r12-iphone-choice.png" });

  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
