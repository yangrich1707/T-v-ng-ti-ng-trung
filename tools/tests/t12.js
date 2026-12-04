// Kiểm thử bàn giao: chạy máy chủ Python thật, mở http://localhost:8790/app/ và đi qua mọi màn chính.
// Chạy: node tools/tests/t12.js
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "http://localhost:8790/app/";
const OUT = __dirname + "/shots/";
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), "hnn-data-"));
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) fails++; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn("python3", [path.join(ROOT, "tools/server/server.py"), "--no-browser"], { env: { ...process.env, HOCNGOAINGU_DATA: DATA } });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 40 && !log.includes("ĐANG CHẠY"); i++) await new Promise((r) => setTimeout(r, 150));
  check("server running", log.includes("ĐANG CHẠY"));

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["microphone"] });
  await ctx.addInitScript(require("./ttsstub.js"));
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  const views = [
    ["#/", ".hero", "tong-quan"], ["#/vocab", ".word-row", "tu-vung"], ["#/review", ".review-setup", "on-tap"],
    ["#/sentences", ".sent-card, .card", "luyen-cau"], ["#/listening", ".card", "luyen-nghe"], ["#/shadowing", ".card", "shadowing"],
    ["#/youtube", ".card", "youtube"], ["#/stats", ".card", "thong-ke"], ["#/settings", "#disk", "cai-dat"],
  ];
  for (const lang of ["zh", "en"]) {
    await page.goto(BASE); await page.waitForSelector(".hero");
    await page.click(`#langSwitch [data-lang="${lang}"]`); await page.waitForTimeout(400);
    for (const [hash, sel, name] of views) {
      await page.goto(BASE + hash);
      const ok = await page.waitForSelector(sel, { timeout: 8000 }).then(() => true).catch(() => false);
      const blank = await page.evaluate(() => (document.querySelector("#view")?.innerText || "").trim().length < 20);
      const err = await page.$(".state-error");
      check(`[${lang}] ${name}`, ok && !blank && !err);
      if (lang === "zh") await page.screenshot({ path: OUT + `12-${name}.png` });
    }
  }
  // chức năng chính nhanh: tìm từ, ôn 2 thẻ, đọc câu, đọc thử TTS
  await page.click('#langSwitch [data-lang="zh"]'); await page.goto(BASE + "#/vocab"); await page.waitForSelector(".word-row");
  const search = await page.$('input[type="search"], .search input, input[placeholder*="Tìm"]');
  if (search) { await search.fill("xuexi"); await page.waitForTimeout(600); }
  check("vocab search", !!search && (await page.$$(".word-row")).length > 0);
  await page.goto(BASE + "#/review?src=new"); await page.waitForSelector(".review-setup"); await page.click('[data-act="start"]');
  for (let i = 0; i < 2; i++) { await page.waitForSelector('[data-act="flip"]'); await page.keyboard.press("Space"); await page.waitForSelector(".grade-row"); await page.keyboard.press("3"); await page.waitForTimeout(150); }
  await page.click('[data-act="exit"]');
  const prog = await page.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction("progress").objectStore("progress").count(); t.onsuccess = () => r(t.result); }; }));
  check("review saves progress", prog >= 2, `progress=${prog}`);

  // lưu lâu dài: đóng trình duyệt + dừng máy chủ, rồi chạy lại → còn tiến độ (dùng cùng thư mục hồ sơ trình duyệt)
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "hnn-prof-"));
  let pc = await chromium.launchPersistentContext(profile, {});
  let p2 = await pc.newPage(); await p2.goto(BASE + "#/review?src=new"); await p2.waitForSelector(".review-setup"); await p2.click('[data-act="start"]');
  await p2.waitForSelector('[data-act="flip"]'); await p2.keyboard.press("Space"); await p2.waitForSelector(".grade-row"); await p2.keyboard.press("3"); await p2.waitForTimeout(300);
  await pc.close();
  srv.kill("SIGINT"); await new Promise((r) => srv.on("exit", r));
  const srv2 = spawn("python3", [path.join(ROOT, "tools/server/server.py"), "--no-browser"], { env: { ...process.env, HOCNGOAINGU_DATA: DATA } });
  let log2 = ""; srv2.stdout.on("data", (d) => (log2 += d));
  for (let i = 0; i < 40 && !log2.includes("ĐANG CHẠY"); i++) await new Promise((r) => setTimeout(r, 150));
  pc = await chromium.launchPersistentContext(profile, {});
  p2 = await pc.newPage(); await p2.goto(BASE); await p2.waitForSelector(".hero");
  const kept = await p2.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction("progress").objectStore("progress").count(); t.onsuccess = () => r(t.result); }; }));
  check("data survives browser close + server restart", kept >= 1, `progress=${kept}`);
  await pc.close();

  // mở nhầm bằng file:// → có hướng dẫn, không trắng trang
  const p3 = await ctx.newPage(); await p3.goto("file://" + path.join(ROOT, "app/index.html")); await p3.waitForTimeout(800);
  check("file:// shows instructions, not blank", (await p3.textContent("#view")).includes("START-WINDOWS.bat"));

  check("no console errors", errors.length === 0, errors.slice(0, 5).join(" | "));
  await browser.close();
  srv2.kill("SIGINT"); await new Promise((r) => srv2.on("exit", r));
  fs.rmSync(DATA, { recursive: true, force: true }); fs.rmSync(profile, { recursive: true, force: true });
  console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
