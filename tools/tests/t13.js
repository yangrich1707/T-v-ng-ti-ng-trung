// Kiểm thử "Video trên máy + tự tạo phụ đề": tải file lên → cài bộ nhận dạng → tạo phụ đề → phát, tua, câu sáng theo video.
// Chạy: node tools/tests/t13.js <file-video.webm> [file.mp4]   (cần Internet lần đầu để cài bộ nhận dạng + tải mô hình)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "http://localhost:8790/app/";
const OUT = __dirname + "/shots/";
const VID = process.argv[2], MP4 = process.argv[3];
const DATA = process.env.KEEP_DATA || fs.mkdtempSync(path.join(os.tmpdir(), "hnn-media-"));
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) fails++; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn("python3", [path.join(ROOT, "tools/server/server.py"), "--no-browser"], { env: { ...process.env, HOCNGOAINGU_DATA: DATA } });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 40 && !log.includes("ĐANG CHẠY"); i++) await new Promise((r) => setTimeout(r, 150));
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));

  await page.goto(BASE + "#/youtube"); await page.waitForSelector("[data-drop]");
  check("library shows local-video drop zone", true);
  await page.setInputFiles("[data-upfile]", VID);
  await page.waitForURL(/#\/youtube\/f-/, { timeout: 15000 });
  check("upload → opens player", true, page.url().split("#")[1]);
  const ready = await page.waitForFunction(() => { const v = document.querySelector("#ytPlayer video"); return v && v.readyState >= 1; }, null, { timeout: 15000 }).then(() => true).catch(() => false);
  check("local video loads in <video>", ready);
  check("auto-subtitle tab is default", await page.isVisible('[data-imp="auto"]'));
  await page.screenshot({ path: OUT + "13-before.png" });

  await page.click('[data-act="asr"]');
  const dlg = await page.waitForSelector("dialog[open]", { timeout: 5000 }).then(() => true).catch(() => false);
  if (dlg) { console.log("  (install confirm shown)"); await page.click("dialog .btn-primary"); }
  await page.waitForSelector("[data-asr]:not([hidden])");
  const t0 = Date.now(); let lastMsg = "";
  const ok = await page.waitForFunction(() => document.querySelectorAll(".yl").length > 0, null, { timeout: 480000, polling: 1000 })
    .then(() => true).catch(async () => { lastMsg = await page.textContent("[data-asrmsg]").catch(() => "?"); return false; });
  check("subtitles generated", ok, ok ? `${Math.round((Date.now() - t0) / 1000)}s` : lastMsg);
  const texts = await page.$$eval(".yl .yl-text", (els) => els.map((e) => e.textContent));
  console.log("  lines:", texts.join(" | "));
  check("chinese text recognised", texts.join("").includes("学习中文") && texts.length >= 3);
  check("pinyin shown", ((await page.textContent(".yl .yl-py").catch(() => "")) || "").length > 0);

  // phát + câu sáng theo video + bấm câu để tua
  await page.click('.yl[data-i="2"] .yl-text', { position: { x: 2, y: 2 } }).catch(() => {});
  await page.evaluate(() => { const l = document.querySelector('.yl[data-i="2"]'); l.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  await page.waitForTimeout(1200);
  const st = await page.evaluate(() => { const v = document.querySelector("#ytPlayer video"); return { t: v.currentTime, paused: v.paused, on: document.querySelector(".yl.on")?.dataset.i }; });
  check("tap line → seeks & highlights", st.t >= 6.5 && st.on === "2", JSON.stringify(st));
  await page.screenshot({ path: OUT + "13-subtitled.png" });

  // tải lại → transcript vẫn còn
  await page.reload(); await page.waitForSelector(".yl");
  check("transcript persists after reload", (await page.$$(".yl")).length === texts.length);
  // danh sách hiện video trên máy
  await page.goto(BASE + "#/youtube"); await page.waitForSelector(".yt-thumb-file");
  check("library lists local video", true);

  if (MP4) {
    await page.setInputFiles("[data-upfile]", MP4); await page.waitForURL(/#\/youtube\/f-.*mp4/, { timeout: 15000 });
    const r = await page.waitForFunction(() => { const v = document.querySelector("#ytPlayer video"); return v && (v.readyState >= 1 || v.error) ? (v.error ? "error" : "ok") : false; }, null, { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => "timeout");
    console.log("  mp4 in this Chromium build:", r, "(Chromium thử nghiệm không có H.264; Chrome/Safari thật có)");
  }
  const real = errors.filter((e) => !/Failed to load resource|MEDIA_ERR|DEMUXER|404/.test(e));
  check("no console errors", real.length === 0, real.slice(0, 4).join(" | "));
  await browser.close();
  srv.kill("SIGINT"); await new Promise((r) => srv.on("exit", r));
  console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
