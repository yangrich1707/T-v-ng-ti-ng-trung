// Luyện câu + Luyện nghe + ghi âm (micro giả của Chromium)
const { chromium, devices } = require("playwright");
const serve = require("./serve.js");
const ROOT = require("path").resolve(__dirname, "../..");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result); }; }), store);
const ARGS = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"];

(async () => {
  const srv = await serve(ROOT);
  const browser = await chromium.launch({ args: ARGS });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["microphone"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  // ---- Đọc & ghi âm
  await page.goto(BASE + "#/sentences"); await page.waitForSelector(".sent-text .tk");
  console.log("zh card:", (await page.textContent(".sent-text")).replace(/\s+/g, " ").slice(0, 80));
  console.log("sub:", await page.textContent(".page-head .sub"));
  await page.screenshot({ path: OUT + "s1-read.png" });
  await page.click('[data-tg="py"]'); await page.waitForTimeout(100); console.log("no-ann after toggle:", await page.$eval("[data-card]", (e) => e.classList.contains("no-ann")));
  await page.click('[data-tg="py"]');
  await page.click('[data-tg="vi"]'); console.log("vi hidden:", await page.$eval(".sent-vi", (e) => getComputedStyle(e).display === "none"));
  await page.click('[data-act="peek"]'); console.log("peek shows vi:", await page.$eval(".sent-vi", (e) => getComputedStyle(e).display !== "none"));
  await page.click('[data-tg="vi"]');
  await page.click('[data-act="fav"]'); await page.click('[data-act="hard"]');
  console.log("chips:", (await page.$$eval("[data-filters] .filter-chip", (b) => b.map((x) => x.innerText.replace(/\s+/g, " ")))).join(" | "));
  // ghi âm 1.5s
  await page.click('[data-r="start"]'); await page.waitForSelector('[data-r="pause"]');
  await page.waitForTimeout(700); await page.click('[data-r="pause"]'); await page.waitForTimeout(300); await page.click('[data-r="resume"]'); await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + "s2-recording.png" });
  await page.click('[data-r="stop"]'); await page.waitForSelector(".rec-list li");
  const recs = await page.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction("recordings").objectStore("recordings").getAll(); t.onsuccess = () => r(t.result.map((x) => ({ refId: x.refId, mime: x.mime, dur: x.dur, size: x.size }))); }; }));
  console.log("recordings:", JSON.stringify(recs));
  await page.click('.rec-list [data-r="play"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + "s3-recorded.png" });
  const firstId = await page.evaluate(() => location.hash);
  await page.click('[data-grade="3"]'); await page.waitForTimeout(300);
  let prog = await idb(page, "progress"); console.log("progress after grade:", prog.map((p) => `${p.id} ivl=${p.ivl} fav=${!!p.fav} hard=${!!p.hard}`).join(" ; "));

  // ---- Nghe chép
  await page.click('[data-seg="mode"] [data-v="dict"]'); await page.waitForSelector("[data-in]");
  await page.screenshot({ path: OUT + "s4-dict.png" });
  // trả lời đúng hết bằng pinyin không dấu
  for (let i = 0; i < 30; i++) {
    if (await page.$(".dict-sum")) break;
    const key = await page.evaluate(async () => {
      const k = await import("./js/views/sentkit.js");
      const txt = document.querySelector(".sent-vi.big").textContent;
      const it = (await (await import("./js/core/content.js")).getItems("zh", "sentence")).find((s) => s.vi === txt);
      const toks = await k.tokensOf(it);
      const done = document.querySelectorAll(".dict-line .slot.done:not(.given)").length;
      const words = toks.filter((t) => !t.punct);
      return words[done].key;
    });
    await page.fill("[data-in]", key); await page.waitForTimeout(60);
  }
  await page.waitForSelector(".dict-sum");
  console.log("dict summary:", (await page.textContent(".dict-sum")).replace(/\s+/g, " "));
  await page.screenshot({ path: OUT + "s5-dict-done.png" });
  await page.keyboard.press("Enter"); await page.waitForSelector("[data-in]");
  // sai + gợi ý
  await page.fill("[data-in]", "zzz"); await page.keyboard.press("Enter");
  console.log("wrong slot class:", await page.$eval(".slot.cur", (e) => e.className));
  await page.keyboard.press("Shift+Enter"); await page.waitForTimeout(100);
  console.log("hinted slots:", await page.$$eval(".slot.hinted", (x) => x.length));
  await page.click('[data-seg="typing"] [data-v="target"]'); await page.waitForTimeout(200);
  console.log("target-only slots:", await page.$$eval(".dict-line .slot:not(.done)", (x) => x.length));

  // ---- tiếng Anh độc lập
  await page.click('#langSwitch [data-lang="en"]'); await page.waitForFunction(() => document.querySelector(".page-head .sub")?.textContent.includes("Anh") && document.querySelector(".sent-card [data-in], .sent-card .sent-text"));
  console.log("en sub:", await page.textContent(".page-head .sub"));
  console.log("en filters:", (await page.$$eval("[data-filters] .filter-chip", (b) => b.map((x) => x.innerText.replace(/\s+/g, " ")))).join(" | "));
  await page.click('[data-seg="mode"] [data-v="read"]'); await page.waitForSelector(".sent-text.en");
  console.log("en card:", (await page.textContent(".sent-text")).replace(/\s+/g, " ").slice(0, 120));
  await page.screenshot({ path: OUT + "s6-en-read.png" });
  await page.click('#langSwitch [data-lang="zh"]');

  // ---- Luyện nghe
  await page.goto(BASE + "#/listening"); await page.waitForSelector(".play-big");
  console.log("listen sub:", await page.textContent("[data-prog]"));
  console.log("text hidden before reveal:", await page.$eval(".listen-text", (e) => getComputedStyle(e).display === "none"));
  await page.click('[data-act="play"]'); await page.waitForTimeout(200);
  console.log("plays:", await page.textContent("[data-plays]"));
  await page.screenshot({ path: OUT + "s7-listen.png" });
  await page.click('[data-act="reveal"]'); console.log("revealed:", await page.$eval(".listen-text", (e) => getComputedStyle(e).display !== "none"));
  await page.screenshot({ path: OUT + "s8-listen-revealed.png" });
  await page.click('[data-grade="2"]'); await page.waitForTimeout(300);
  console.log("listen sub after:", await page.textContent("[data-prog]"));
  await page.click('[data-seg="mode"] [data-v="gap"]'); await page.waitForSelector("[data-in]");
  const ans = await page.evaluate(async () => {
    const id = document.querySelector("[data-card]").dataset.id;
    const it = (await (await import("./js/core/content.js")).getItems("zh", "sentence")).find((s) => s.id === id);
    const toks = await (await import("./js/views/sentkit.js")).tokensOf(it);
    let g = toks.findIndex((t) => t.target); return toks[g].text;
  });
  await page.fill("[data-in]", "sai"); await page.click('[data-act="check"]');
  console.log("gap wrong:", await page.textContent("[data-fb]"));
  await page.fill("[data-in]", ans || ""); await page.click('[data-act="check"]'); await page.waitForTimeout(200);
  console.log("gap right (" + ans + "):", await page.textContent("[data-fb]"));
  await page.screenshot({ path: OUT + "s9-gap.png" });
  const log = await idb(page, "reviewLog"); console.log("reviewLog modes:", log.map((l) => l.mode + ":" + l.grade).join(","));

  // reload giữ vị trí
  const before = await page.textContent(".count-line");
  await page.reload(); await page.waitForSelector(".count-line"); console.log("position kept after reload:", before, "→", await page.textContent(".count-line"));

  // iPhone
  const ip = await browser.newContext({ ...devices["iPhone 13"], permissions: ["microphone"] });
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "#/sentences"); await mp.waitForSelector(".sent-text .tk"); await mp.waitForTimeout(400);
  await mp.screenshot({ path: OUT + "s10-iphone-read.png", fullPage: true });
  await mp.click('[data-seg="mode"] [data-v="dict"]'); await mp.waitForSelector("[data-in]"); await mp.waitForTimeout(300);
  await mp.screenshot({ path: OUT + "s11-iphone-dict.png" });
  await mp.goto(BASE + "#/listening"); await mp.waitForSelector(".play-big"); await mp.waitForTimeout(300);
  await mp.screenshot({ path: OUT + "s12-iphone-listen.png", fullPage: true });
  const ow = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log("iPhone horizontal overflow:", ow);

  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
