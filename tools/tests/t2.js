const { chromium, devices } = require("playwright");
const serve = require("./serve.js");
const ROOT = require("path").resolve(__dirname, "../..");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";

(async () => {
  const srv = await serve(ROOT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));
  const t0 = Date.now();
  await page.goto(BASE + "#/vocab");
  await page.waitForSelector(".word-row");
  console.log("vocab zh loaded in", Date.now() - t0, "ms; count:", await page.textContent("[data-count]"));
  await page.screenshot({ path: OUT + "v1-vocab-zh.png" });

  // search pinyin without tones
  await page.fill("[data-q]", "xuexi"); await page.waitForTimeout(400);
  console.log("search xuexi:", await page.textContent("[data-count]"), "| first:", await page.textContent(".word-row .w-word"));
  await page.fill("[data-q]", "cảm ơn"); await page.waitForTimeout(400);
  console.log("search cảm ơn:", await page.textContent("[data-count]"), "| first:", await page.textContent(".word-row .w-word"));
  await page.fill("[data-q]", "cam on"); await page.waitForTimeout(400);
  console.log("search cam on (no diacritics):", await page.textContent("[data-count]"));
  await page.fill("[data-q]", ""); await page.waitForTimeout(300);

  // level filter
  await page.click('[data-level="HSK3"]'); await page.waitForTimeout(200);
  console.log("HSK3:", await page.textContent("[data-count]"));
  await page.click('[data-level="HSK7-9"]'); await page.waitForTimeout(200);
  console.log("HSK7-9 empty:", (await page.textContent("[data-list]")).replace(/\s+/g, " ").slice(0, 120));
  await page.click('[data-level="all"]');

  // favorite toggle in list
  const firstId = await page.getAttribute(".word-row", "data-id");
  await page.click(".word-row [data-fav]");
  await page.click('[data-st="fav"]'); await page.waitForTimeout(200);
  console.log("fav filter:", await page.textContent("[data-count]"), firstId);
  await page.click('[data-st="all"]');

  // detail
  await page.fill("[data-q]", "学习"); await page.waitForTimeout(400);
  await page.click(".word-row");
  await page.waitForSelector(".word-detail");
  await page.screenshot({ path: OUT + "v2-detail-zh.png", fullPage: true });
  await page.fill("[data-note]", "Mẹo: 学 = học"); await page.click('[data-act="note"]'); await page.waitForTimeout(300);
  await page.reload(); await page.waitForSelector(".word-detail");
  console.log("note persisted:", await page.inputValue("[data-note]"));

  // edit base word
  await page.click('[data-act="edit"]'); await page.waitForSelector("dialog[open]");
  await page.fill('dialog [name="vi"]', "học, học tập (đã sửa)");
  await page.click("dialog .btn-primary"); await page.waitForSelector(".word-detail");
  await page.waitForTimeout(300);
  console.log("edited vi:", await page.textContent(".wd-section div"), "| note:", (await page.textContent(".src-note:last-of-type")).trim());

  // add custom word with validation
  await page.goto(BASE + "#/vocab"); await page.waitForSelector(".word-row");
  await page.click('[data-act="add"]'); await page.waitForSelector("dialog[open]");
  await page.click("dialog .btn-primary");
  console.log("validation:", await page.textContent('dialog [data-err="word"]'), "/", await page.textContent('dialog [data-err="vi"]'));
  await page.fill('dialog [name="word"]', "学习"); await page.fill('dialog [name="vi"]', "x"); await page.click("dialog .btn-primary");
  console.log("dup check:", await page.textContent('dialog [data-err="word"]'));
  await page.fill('dialog [name="word"]', "打卡"); await page.click("dialog [data-auto-py]"); await page.waitForTimeout(500);
  console.log("auto pinyin:", await page.inputValue('dialog [name="py"]'));
  await page.fill('dialog [name="vi"]', "điểm danh, check-in");
  await page.screenshot({ path: OUT + "v3-add-dialog.png" });
  await page.click("dialog .btn-primary"); await page.waitForTimeout(400);
  await page.click('[data-st="mine"]'); await page.waitForTimeout(200);
  console.log("mine:", await page.textContent("[data-count]"), await page.textContent(".word-row .w-word"));
  // delete custom
  await page.click(".word-row"); await page.waitForSelector(".word-detail");
  await page.click('[data-act="delete"]'); await page.click("dialog .btn-danger"); await page.waitForSelector("[data-list]");
  await page.click('[data-st="mine"]'); await page.waitForTimeout(200);
  console.log("after delete mine:", await page.textContent("[data-count]"));
  // hide base word + restore
  await page.click('[data-st="all"]'); await page.fill("[data-q]", "谢谢"); await page.waitForTimeout(400);
  await page.click(".word-row"); await page.waitForSelector(".word-detail");
  await page.click('[data-act="delete"]'); await page.click("dialog .btn-danger"); await page.waitForSelector("[data-list]");
  await page.fill("[data-q]", ""); await page.click('[data-st="hidden"]'); await page.waitForTimeout(300);
  console.log("hidden:", await page.textContent("[data-count]"));
  await page.click(".word-row"); await page.waitForSelector(".word-detail"); await page.click('[data-act="restore"]'); await page.waitForTimeout(300);
  console.log("restored button gone:", !(await page.$('[data-act="restore"]')));

  // English
  await page.goto(BASE + "#/vocab"); await page.waitForSelector(".word-row"); await page.click('[data-st="all"]'); await page.click('[data-lang="en"]'); await page.waitForSelector('.word-row[data-id^="en:"]');
  console.log("vocab en:", await page.textContent("[data-count]"), "| levels:", (await page.$$eval("[data-level]", (b) => b.map((x) => x.innerText.replace(/\s+/g, " ")))).join(" / "));
  await page.screenshot({ path: OUT + "v4-vocab-en.png" });
  await page.fill("[data-q]", "education"); await page.waitForTimeout(400);
  await page.click(".word-row"); await page.waitForSelector(".word-detail");
  await page.screenshot({ path: OUT + "v5-detail-en.png", fullPage: true });

  // iPhone
  const ip = await browser.newContext({ ...devices["iPhone 13"] });
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "#/vocab"); await mp.waitForSelector(".word-row");
  await mp.screenshot({ path: OUT + "v6-iphone-vocab.png" });
  await mp.click(".word-row"); await mp.waitForSelector(".word-detail");
  await mp.screenshot({ path: OUT + "v7-iphone-detail.png" });

  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
