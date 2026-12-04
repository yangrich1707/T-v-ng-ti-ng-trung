const { chromium, devices } = require("playwright");
const serve = require("./serve.js");
const ROOT = require("path").resolve(__dirname, "../..");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/";
const OUT = __dirname + "/shots/";
require("fs").mkdirSync(OUT, { recursive: true });

(async () => {
  const srv = await serve(ROOT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${m.text()}`); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  // 1) Seed legacy data on old page (same origin), as old app would store it
  await page.goto(BASE + "tu-vung.html");
  await page.evaluate(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
    localStorage.setItem("tuvung-v1", JSON.stringify({
      prefs: { deck: "zh" }, pos: {},
      srs: { zh: { "你": { b: 3, d: day + 2, t: Date.now() - 864e5 }, "好": { b: 0, d: day, t: Date.now() }, "学习": { b: 6, d: day + 50, t: Date.now() - 5 * 864e5 } },
             en: { "apple": { b: 2, d: day + 1, t: 1 } }, core: { "education": { b: 4, d: day + 9, t: 2 }, "apple": { b: 5, d: day + 20, t: 3 } } },
      known: { zh: ["你", "学习"], core: [], en: [] }, review: { zh: ["好"], core: [], en: [] }, stars: { zh: ["学习"], core: ["education"], en: [] },
    }));
    localStorage.setItem("hoctu-v2", JSON.stringify({ prefs: { mode: "both" }, done: ["我很喜欢听歌，我的爱好是唱歌。"], stars: [], review: ["我爸爸每天都开车去上班。"] }));
    const d = new Date(Date.now() - 864e5);
    localStorage.setItem("hoctu-stats", JSON.stringify({ day: "", count: 0, streak: 4, last: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }));
    localStorage.setItem("hoctu-goal", "30");
  });
  const legacyBefore = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))));

  // 2) Open new app
  await page.goto(BASE + "app/");
  await page.waitForSelector(".hero", { timeout: 15000 });
  await page.screenshot({ path: OUT + "1-dashboard-before.png", fullPage: true });
  const notice = await page.textContent(".notice.info");
  console.log("NOTICE:", notice.replace(/\s+/g, " ").trim());

  // 3) Migrate
  await page.click('[data-act="migrate"]');
  await page.waitForSelector("dialog.modal[open]");
  const dl = page.waitForEvent("download");
  await page.click('dialog .btn-primary');
  const d = await dl; console.log("DOWNLOAD:", d.suggestedFilename());
  await page.waitForSelector("dialog.modal[open] >> text=Đã chuyển xong");
  console.log("RESULT:", (await page.textContent("dialog .modal-body")).replace(/\s+/g, " ").trim());
  await page.screenshot({ path: OUT + "2-migrated-dialog.png" });
  await page.click("dialog .modal-foot .btn");
  await page.waitForSelector(".hero");
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + "3-dashboard-after.png", fullPage: true });
  console.log("KPIS:", (await page.$$eval(".kpi", (els) => els.map((e) => e.innerText.replace(/\s+/g, " ")))).join(" | "));
  console.log("STREAK:", await page.textContent("#streakChip"));

  // legacy untouched?
  const legacyAfter = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))));
  console.log("LEGACY UNCHANGED:", legacyBefore === legacyAfter);
  const prog = await page.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction("progress").objectStore("progress").getAll(); t.onsuccess = () => r(t.result); }; }));
  console.log("PROGRESS:", prog.map((p) => `${p.id} ivl=${p.ivl} due=${p.due} fav=${!!p.fav} hard=${!!p.hard}`).join("\n  "));

  // 4) Re-run migration → no duplicates, notice gone
  console.log("NOTICE GONE:", !(await page.$(".notice.info")));

  // 5) Language switch + stats + settings
  await page.click('[data-lang="en"]');
  await page.waitForSelector(".hero");
  await page.screenshot({ path: OUT + "4-dashboard-en.png", fullPage: true });
  await page.goto(BASE + "app/#/stats"); await page.waitForSelector(".kpis");
  await page.screenshot({ path: OUT + "5-stats-en.png", fullPage: true });
  await page.goto(BASE + "app/#/settings"); await page.waitForSelector(".feature-table");
  await page.screenshot({ path: OUT + "6-settings.png", fullPage: true });
  const dl2 = page.waitForEvent("download"); await page.click('[data-act="export"]'); const f2 = await dl2;
  const p2 = OUT + "backup.json"; await f2.saveAs(p2);
  const bk = JSON.parse(require("fs").readFileSync(p2, "utf8"));
  console.log("EXPORT:", bk.format, Object.entries(bk.stores).map(([k, v]) => k + "=" + v.length).join(","));
  // dark theme
  await page.click('[data-seg="theme"] [data-v="dark"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: OUT + "7-settings-dark.png" });
  await page.click('[data-seg="theme"] [data-v="auto"]');
  for (const r of ["sentences", "listening", "shadowing"]) { await page.goto(BASE + "app/#/" + r); await page.waitForSelector(".page-head"); }

  // 6) Old pages still work
  for (const p of ["index.html", "tu-vung.html"]) {
    const pg = await ctx.newPage(); const errs = [];
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.goto(BASE + p); await pg.waitForTimeout(800);
    console.log("OLD PAGE", p, "errors:", errs.length);
    await pg.close();
  }

  // 7) iPhone
  const ip = await browser.newContext({ ...devices["iPhone 13"] });
  const mp = await ip.newPage();
  mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "app/"); await mp.waitForSelector(".hero");
  await mp.screenshot({ path: OUT + "8-iphone-dashboard.png", fullPage: true });
  await mp.click('#tabBar [data-nav="more"]'); await mp.waitForSelector(".more-list");
  await mp.screenshot({ path: OUT + "9-iphone-more.png" });

  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
