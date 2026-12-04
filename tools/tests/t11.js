// Kiểm thử máy chủ Python cục bộ + sao lưu ra ổ đĩa + chuyển dữ liệu sang "máy khác" (trình duyệt trống).
// Chạy: node tools/tests/t11.js   (tự khởi động tools/server/server.py với thư mục dữ liệu tạm)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "http://localhost:8790/app/";
const OUT = __dirname + "/shots/";
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), "hnn-data-"));
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result); }; }), store);
const files = (k) => (fs.existsSync(path.join(DATA, k)) ? fs.readdirSync(path.join(DATA, k)) : []);
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) fails++; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn("python3", [path.join(ROOT, "tools/server/server.py"), "--no-browser"], { env: { ...process.env, HOCNGOAINGU_DATA: DATA } });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 40 && !log.includes("ĐANG CHẠY"); i++) await new Promise((r) => setTimeout(r, 150));
  check("server starts", log.includes("ĐANG CHẠY"));

  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (ctx) => { const p = await ctx.newPage(); p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); p.on("pageerror", (e) => errors.push("[pageerror] " + e.message)); return p; };

  // ---------- Máy A ----------
  const A = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["microphone"] });
  const a = await newPage(A);
  await a.goto(BASE); await a.waitForSelector(".hero");
  check("app loads via python server", true);
  const secure = await a.evaluate(() => ({ sc: isSecureContext, md: !!navigator.mediaDevices?.getUserMedia, mr: typeof MediaRecorder !== "undefined", tts: "speechSynthesis" in window }));
  check("localhost is a secure context (mic allowed)", secure.sc && secure.md && secure.mr, JSON.stringify(secure));
  // học vài thẻ
  await a.goto(BASE + "#/review?src=new"); await a.waitForSelector(".review-setup");
  await a.click('[data-act="start"]');
  for (let i = 0; i < 4; i++) { await a.waitForSelector('[data-act="flip"]'); await a.keyboard.press("Space"); await a.waitForSelector(".grade-row"); await a.keyboard.press("3"); await a.waitForTimeout(120); }
  await a.click('[data-act="exit"]'); await a.waitForTimeout(300);
  // một bản ghi âm (blob thật, 3 KB)
  await a.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const tx = q.result.transaction("recordings", "readwrite"); tx.objectStore("recordings").put({ id: "rec-test-1", refId: "zh:s:test", lang: "zh", mode: "test", at: Date.now(), dur: 1.2, size: 3000, mime: "audio/webm", blob: new Blob([new Uint8Array(3000).fill(7)], { type: "audio/webm" }), updatedAt: Date.now() }); tx.oncomplete = r; }; }));
  const progA = (await idb(a, "progress")).length, logA = (await idb(a, "reviewLog")).length;

  // tự sao lưu lúc mở ứng dụng (sau ~8 giây)
  await a.waitForTimeout(9500);
  check("auto backup written on open", files("tu-dong").some((f) => /^tu-dong-\d{4}-\d\d-\d\d\.json$/.test(f)), files("tu-dong").join(","));

  // Cài đặt: mục ổ đĩa, bản đầy đủ kèm ghi âm
  await a.goto(BASE + "#/settings"); await a.waitForSelector("#disk");
  check("settings shows disk backup enabled", (await a.textContent("#disk")).includes("Đang bật"));
  await a.click('[data-act="disk-full-rec"]'); await a.waitForSelector(".toast-success");
  await a.waitForSelector("#disk [data-restore]");
  const full = files("day-du").find((f) => f.includes("co-ghi-am"));
  check("full backup with recordings on disk", !!full, full);
  const fullObj = JSON.parse(fs.readFileSync(path.join(DATA, "day-du", full), "utf8"));
  check("full backup content", fullObj.stores.progress.length === progA && fullObj.stores.reviewLog.length === logA && fullObj.stores.recordings.length === 1, `progress=${fullObj.stores.progress.length}/${progA} log=${fullObj.stores.reviewLog.length}/${logA} rec=${fullObj.stores.recordings.length}`);
  await a.screenshot({ path: OUT + "11-settings-disk.png", fullPage: true });
  await A.close();

  // ---------- Máy B (trình duyệt trống, cùng thư mục — như đã chép file sang) ----------
  const autoBefore = files("tu-dong").length;
  const B = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const b = await newPage(B);
  await b.goto(BASE); await b.waitForSelector(".hero");
  const hint = await b.waitForSelector("dialog[open]", { timeout: 6000 }).then(() => true).catch(() => false);
  check("empty browser → restore hint", hint);
  await b.screenshot({ path: OUT + "11-restore-hint.png" });
  if (hint) { await b.click("dialog .btn-primary"); }
  await b.waitForTimeout(9500); // để chắc: không tự sao lưu một kho trống
  check("no auto backup from empty browser", files("tu-dong").length === autoBefore, files("tu-dong").join(","));
  if (!b.url().includes("settings")) await b.goto(BASE + "#/settings");
  await b.waitForSelector(`#disk [data-restore="day-du/${full}"]`);
  await b.click(`#disk [data-restore="day-du/${full}"]`);
  await b.waitForSelector("dialog[open]"); await b.click("dialog .btn-primary"); // Gộp
  await b.waitForSelector(".toast-success"); await b.waitForTimeout(500);
  const progB = (await idb(b, "progress")).length, logB = (await idb(b, "reviewLog")).length;
  const recB = await b.evaluate(() => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction("recordings").objectStore("recordings").get("rec-test-1"); t.onsuccess = () => r(t.result ? { size: t.result.blob?.size, type: t.result.blob?.type, isBlob: t.result.blob instanceof Blob } : null); }; }));
  check("restore on machine B", progB === progA && logB === logA, `progress ${progB}/${progA}, log ${logB}/${logA}`);
  check("recording restored as Blob", recB && recB.isBlob && recB.size === 3000, JSON.stringify(recB));
  // gộp lần 2 không nhân đôi
  await b.click(`#disk [data-restore="day-du/${full}"]`); await b.waitForSelector("dialog[open]"); await b.click("dialog .btn-primary"); await b.waitForTimeout(800);
  check("re-restore no duplicates", (await idb(b, "reviewLog")).length === logA);

  // xóa dữ liệu trên B → tự sao lưu sau đó không được đè bản tốt của hôm nay
  await b.click('[data-act="wipe"]'); await b.waitForSelector("dialog[open]");
  await b.fill('dialog [name="c"]', "XOA"); await b.click("dialog .btn-danger"); await b.waitForTimeout(500);
  await b.evaluate(() => import("./js/core/localserver.js").then((m) => m.autoBackupNow("test"))); // kho trống → bỏ qua
  const todays = files("tu-dong").filter((f) => /^tu-dong-\d{4}-\d\d-\d\d\.json$/.test(f))[0];
  const kept = JSON.parse(fs.readFileSync(path.join(DATA, "tu-dong", todays), "utf8"));
  check("good daily backup not overwritten after wipe", kept.stores.reviewLog.length >= logA, `reviewLog in file=${kept.stores.reviewLog.length}`);
  await B.close();

  // trang cũ vẫn chạy ở gốc
  const C = await browser.newContext(); const c = await newPage(C);
  const r1 = await c.goto("http://localhost:8790/"); const r2 = await c.goto("http://localhost:8790/tu-vung.html");
  check("old pages served", r1.status() === 200 && r2.status() === 200);
  await C.close();

  check("no console errors", errors.length === 0, errors.slice(0, 5).join(" | "));
  await browser.close();
  srv.kill("SIGINT");
  await new Promise((r) => srv.on("exit", r));
  check("server stops cleanly on Ctrl+C", log.includes("Đã dừng máy chủ an toàn"));
  fs.rmSync(DATA, { recursive: true, force: true });
  console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
