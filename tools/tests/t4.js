// Kiểm thử tổng: thời gian học, service worker/offline, nhập/xuất, xóa, tải trang, trang cũ.
const { chromium, devices } = require("playwright");
const serve = require("./serve.js");
const fs = require("fs");
const ROOT = require("path").resolve(__dirname, "../..");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result); }; }), store);

(async () => {
  const srv = await serve(ROOT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  // load performance
  let t0 = Date.now();
  await page.goto(BASE); await page.waitForSelector(".hero");
  console.log("cold load dashboard:", Date.now() - t0, "ms");
  const perf = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; const r = performance.getEntriesByType("resource"); return { dcl: Math.round(n.domContentLoadedEventEnd), kb: Math.round(r.reduce((a, x) => a + (x.transferSize || x.encodedBodySize || 0), 0) / 1024), n: r.length }; });
  console.log("perf:", JSON.stringify(perf));

  // service worker
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 10000 }).catch(() => {});
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.scope : null; });
  console.log("SW scope:", sw);

  // time tracking: 20s session with interactions every 4s
  await page.goto(BASE + "#/review?src=new"); await page.waitForSelector(".review-setup");
  await page.click('[data-act="start"]'); await page.waitForSelector('[data-act="flip"]');
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(4000); await page.keyboard.press("Shift"); }
  await page.click('[data-act="exit"]'); await page.waitForSelector(".review-setup"); await page.waitForTimeout(500);
  const days = await idb(page, "days");
  console.log("time tracked:", days.map((d) => `${d.id} sec=${d.sec} sessions=${d.sessions}`).join(" "));

  // add some progress, export, wipe, import (merge) → restored
  await page.click('[data-src="new"]'); await page.click('[data-act="start"]');
  for (let i = 0; i < 3; i++) { await page.waitForSelector('[data-act="flip"]'); await page.keyboard.press("Space"); await page.waitForSelector(".grade-row"); await page.keyboard.press("3"); await page.waitForTimeout(100); }
  await page.click('[data-act="exit"]');
  const before = (await idb(page, "progress")).length;
  await page.goto(BASE + "#/settings"); await page.waitForSelector(".feature-table");
  const dl = page.waitForEvent("download"); await page.click('[data-act="export"]'); const f = await dl;
  const file = OUT + "backup2.json"; await f.saveAs(file);
  // wipe
  await page.click('[data-act="wipe"]'); await page.waitForSelector("dialog[open]");
  await page.click("dialog .btn-danger"); // without typing → must stay open
  console.log("wipe needs confirm:", !!(await page.$("dialog[open]")));
  await page.fill('dialog [name="c"]', "XOA"); await page.click("dialog .btn-danger");
  await page.waitForSelector(".feature-table"); await page.waitForTimeout(300);
  const afterWipe = (await idb(page, "progress")).length;
  const autos = (await idb(page, "backups")).filter((b) => b.type === "auto").length;
  // import merge
  await page.setInputFiles('[data-act="import"]', file);
  await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary");
  await page.waitForSelector(".toast-success"); await page.waitForTimeout(300);
  const afterImport = (await idb(page, "progress")).length;
  console.log(`backup round-trip: before=${before} afterWipe=${afterWipe} autoSnapshots=${autos} afterImport=${afterImport}`);
  // import again (merge) → no duplicates in reviewLog
  const logs1 = (await idb(page, "reviewLog")).length;
  await page.setInputFiles('[data-act="import"]', file); await page.waitForSelector("dialog[open]"); await page.click("dialog .btn-primary"); await page.waitForTimeout(600);
  console.log("reviewLog after re-import (no dup):", logs1, "→", (await idb(page, "reviewLog")).length);
  // invalid file
  fs.writeFileSync(OUT + "bad.json", '{"hello":1}');
  await page.setInputFiles('[data-act="import"]', OUT + "bad.json"); await page.waitForSelector(".toast-error");
  console.log("invalid import:", await page.textContent(".toast-error"));

  // offline: reload with network off
  await page.goto(BASE + "#/vocab"); await page.waitForSelector(".word-row"); await page.waitForTimeout(800);
  await ctx.setOffline(true);
  await page.reload().catch(() => {});
  const offlineOk = await page.waitForSelector(".word-row", { timeout: 8000 }).then(() => true).catch(() => false);
  console.log("offline vocab works:", offlineOk);
  await ctx.setOffline(false);

  // old pages: not controlled by SW, load fine
  for (const p of ["../index.html", "../tu-vung.html"]) {
    const pg = await ctx.newPage(); const errs = [];
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.goto(BASE + p); await pg.waitForTimeout(800);
    console.log("old page", p, "errors:", errs.length, "SW-controlled:", await pg.evaluate(() => !!navigator.serviceWorker.controller));
    await pg.close();
  }

  // iPhone dark mode screenshots
  const ip = await browser.newContext({ ...devices["iPhone 13"], colorScheme: "dark" });
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE); await mp.waitForSelector(".hero"); await mp.waitForTimeout(400);
  await mp.screenshot({ path: OUT + "z1-iphone-dark-dashboard.png" });
  await mp.goto(BASE + "#/vocab/" + encodeURIComponent("zh:w:学习")); await mp.waitForSelector(".word-detail"); await mp.waitForTimeout(400);
  await mp.screenshot({ path: OUT + "z2-iphone-dark-detail.png" });
  await mp.goto(BASE + "#/settings"); await mp.waitForSelector(".feature-table"); await mp.waitForTimeout(400);
  await mp.screenshot({ path: OUT + "z3-iphone-settings.png" });

  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
// kiểm tra danh sách precache của SW khớp với file thật
{
  const path = require("path");
  const sw = fs.readFileSync(ROOT + "/app/sw.js", "utf8");
  const listed = new Set([...sw.matchAll(/"(\.\.?\/[^"]*)"/g)].map((m) => m[1]));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const files = walk(ROOT + "/app").map((f) => "./" + path.relative(ROOT + "/app", f)).filter((f) => !/sw\.js$|icon-1\d\d\.png$/.test(f));
  const missing = files.filter((f) => !listed.has(f));
  const extra = [...listed].filter((f) => f !== "./" && !fs.existsSync(path.join(ROOT + "/app", f)));
  console.log("SW precache missing:", missing.length ? missing : "none", "| listed but not found:", extra.length ? extra : "none");
}
