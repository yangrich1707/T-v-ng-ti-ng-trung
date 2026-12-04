const { chromium, devices } = require("playwright");
const serve = require("./serve.js"); const fs = require("fs");
const BASE = "http://localhost:8765/T-v-ng-ti-ng-trung/app/";
const OUT = __dirname + "/shots/";
const STUB = fs.readFileSync(__dirname + "/ytstub.txt", "utf8");
const idb = (page, store) => page.evaluate((s) => new Promise((r) => { const q = indexedDB.open("hocngoaingu-app"); q.onsuccess = () => { const t = q.result.transaction(s).objectStore(s).getAll(); t.onsuccess = () => r(t.result.map((x) => { const { blob, ...y } = x; return y; })); }; }), store);
const PASTE = `0:00\n大家好，欢迎来到我的频道。\n0:02\n2 giây\n今天我们学习怎么点菜。\n0:04\n服务员，我想要一杯咖啡。\n0:06\n好的，请稍等。\n0:08\n谢谢你！`;
const SRT_VI = `1\n00:00:00,000 --> 00:00:02,000\nChào mọi người, chào mừng đến kênh của tôi.\n\n2\n00:00:02,000 --> 00:00:04,000\nHôm nay chúng ta học cách gọi món.\n\n3\n00:00:04,000 --> 00:00:06,000\nPhục vụ ơi, tôi muốn một ly cà phê.\n`;
(async () => {
  const srv = await serve(require("path").resolve(__dirname, "../.."));
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  // 1) YouTube bị chặn → thông báo lỗi rõ ràng
  const c0 = await browser.newContext(); const p0 = await c0.newPage();
  await p0.route("https://www.youtube.com/**", (r) => r.abort()); await p0.route("https://i.ytimg.com/**", (r) => r.abort());
  await p0.goto(BASE + "#/youtube/dQw4w9WgXcQ"); await p0.waitForSelector(".yt-msg .state-error");
  console.log("blocked msg:", (await p0.textContent(".yt-msg")).trim());
  await c0.close();

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["microphone"] });
  await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ contentType: "text/javascript", body: STUB }));
  await ctx.route("https://i.ytimg.com/**", (r) => r.abort());
  const page = await ctx.newPage(); const errors = [];
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED|i\.ytimg/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));
  await page.goto(BASE + "#/youtube"); await page.waitForSelector("[data-add]");
  for (const bad of ["abc", "https://vimeo.com/123"]) { await page.fill("[data-add] [name=url]", bad); await page.click("[data-add] .btn"); console.log("bad url", bad, "→", (await page.textContent("[data-err]")).slice(0, 40)); }
  const { parse } = { parse: null };
  console.log("parse ids:", JSON.stringify(await page.evaluate(async () => { const m = await import("./js/core/youtube.js"); return ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30", "youtu.be/dQw4w9WgXcQ", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ?si=x"].map(m.parseVideoId); })));
  await page.fill("[data-add] [name=url]", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.click("[data-add] .btn"); await page.waitForSelector(".yt-import");
  await page.waitForFunction(() => document.querySelector("[data-msg]").hidden);
  console.log("title:", await page.textContent("[data-title]"));
  await page.screenshot({ path: OUT + "y1-import.png" });
  // dán không có thời gian ở tab paste → báo lỗi
  await page.fill("[data-paste]", "没有时间的句子"); await page.click('[data-act="do-paste"]'); console.log("paste err:", await page.textContent("[data-imperr]"));
  await page.fill("[data-paste]", PASTE); await page.click('[data-act="do-paste"]'); await page.waitForSelector(".yl");
  console.log("lines:", (await page.$$eval(".yl", (l) => l.map((x) => x.querySelector(".yl-time").textContent + " " + x.querySelector(".yl-text").textContent))).join(" | "));
  await page.waitForTimeout(500);
  console.log("pinyin line 2:", await page.textContent('.yl[data-i="1"] .yl-py'));
  // phát → highlight đồng bộ
  await page.evaluate(() => window.__yt.playVideo());
  await page.waitForTimeout(2600);
  console.log("active at ~2.6s:", await page.$eval(".yl.on", (e) => e.dataset.i));
  // chạm câu 4 → nhảy
  await page.click('.yl[data-i="3"] .yl-text', { position: { x: 2, y: 2 } }).catch(() => {});
  await page.click('.yl[data-i="3"] .yl-time'); await page.waitForTimeout(400);
  console.log("after tap line4 time:", (await page.evaluate(() => window.__yt.getCurrentTime())).toFixed(1), "active:", await page.$eval(".yl.on", (e) => e.dataset.i));
  // lặp câu
  await page.click('[data-act="loop"]'); await page.waitForTimeout(2600);
  const tl = await page.evaluate(() => window.__yt.getCurrentTime());
  console.log("loop line4: time stays in [6,8):", tl.toFixed(2), "info:", (await page.textContent("[data-loopinfo]")).trim());
  const vids = await idb(page, "videos"); console.log("practiced after loop:", JSON.stringify(vids[0].practiced));
  await page.click('[data-act="unloop"]');
  // A–B: câu 1–2
  await page.click('.yl[data-i="0"] .yl-time'); await page.waitForTimeout(250);
  await page.click('[data-act="ab"]'); await page.click('.yl[data-i="1"] .yl-py', { position: { x: 3, y: 3 } });
  await page.waitForTimeout(4600);
  console.log("A–B loop time in [0,4):", (await page.evaluate(() => window.__yt.getCurrentTime())).toFixed(2), (await page.textContent("[data-loopinfo]")).trim());
  await page.click('[data-act="unloop"]');
  // tra từ
  await page.click('.yl[data-i="2"] .yw[data-w="咖啡"]'); await page.waitForSelector("dialog[open]");
  console.log("lookup 咖啡:", (await page.textContent("dialog .modal-body")).replace(/\s+/g, " "));
  await page.screenshot({ path: OUT + "y2-lookup.png" });
  await page.click("dialog .btn-primary"); await page.waitForTimeout(300);
  // sửa thời gian
  await page.click('.yl[data-i="4"] [data-act="edit"]'); await page.waitForSelector("dialog[open]");
  await page.fill("dialog [name=start]", "0:08.5"); await page.fill("dialog [name=end]", "0:08"); await page.click("dialog .btn-primary");
  console.log("edit validation:", await page.textContent('dialog [data-err="t"]'));
  await page.fill("dialog [name=end]", "0:10.2"); await page.fill("dialog [name=tr]", "Cảm ơn bạn!"); await page.click("dialog .btn-primary"); await page.waitForTimeout(300);
  const tr = await idb(page, "transcripts"); console.log("edited line:", JSON.stringify(tr[0].lines[4]));
  // bản dịch SRT
  fs.writeFileSync(OUT + "vi.srt", SRT_VI);
  await page.click('[data-act="menu"]'); await page.waitForSelector("dialog[open]");
  const fc = page.waitForEvent("filechooser"); await page.click('dialog [data-v="addtr"]'); (await fc).setFiles(OUT + "vi.srt");
  await page.waitForTimeout(500);
  console.log("translations:", (await page.$$eval(".yl-tr", (x) => x.map((e) => e.textContent))).join(" | "));
  // ghi âm câu 2 + so sánh với đoạn video
  await page.click('.yl[data-i="1"] [data-act="rec"]'); await page.waitForSelector('.yl[data-i="1"] [data-r="start"]');
  await page.click('.yl[data-i="1"] [data-r="start"]'); await page.waitForTimeout(900); await page.click('.yl[data-i="1"] [data-r="stop"]');
  await page.waitForSelector('.yl[data-i="1"] .rec-list li');
  await page.click('.yl[data-i="1"] [data-r="ab"]'); await page.waitForTimeout(300);
  console.log("compare seeks video to line start:", (await page.evaluate(() => window.__yt.getCurrentTime())).toFixed(1));
  await page.screenshot({ path: OUT + "y3-player.png" });
  console.log("progress:", await page.textContent("[data-prog]"));
  // xuất SRT
  await page.click('[data-act="menu"]'); await page.waitForSelector("dialog[open]");
  const dl = page.waitForEvent("download"); await page.click('dialog [data-v="export"]'); const f = await dl; await f.saveAs(OUT + "out.srt");
  console.log("export srt head:", fs.readFileSync(OUT + "out.srt", "utf8").split("\n").slice(0, 3).join(" / "));
  // tải lại → tiến độ + vị trí giữ nguyên
  await page.evaluate(() => window.__yt.seekTo(7));
  await page.goto(BASE + "#/youtube"); await page.waitForSelector(".yt-item");
  console.log("library item:", (await page.textContent(".yt-item")).replace(/\s+/g, " "));
  await page.screenshot({ path: OUT + "y4-library.png" });
  await page.reload(); await page.click(".yt-item"); await page.waitForSelector(".yl"); await page.waitForFunction(() => window.__yt);
  console.log("resume start param:", await page.evaluate(() => window.__yt.o.playerVars.start));
  // văn bản không thời gian + gắn thời gian
  await page.goto(BASE + "#/youtube/aaaaaaaaaaa"); await page.waitForSelector(".yt-import"); await page.waitForFunction(() => window.__yt && document.querySelector("[data-msg]").hidden);
  await page.click('[data-seg="imp"] [data-v="plain"]'); await page.fill("[data-plain]", "第一句。\n第二句。\n第三句。");
  await page.click('[data-act="do-plain"]'); await page.waitForSelector(".yt-timing");
  await page.evaluate(() => window.__yt.playVideo());
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(700); await page.keyboard.press("Enter"); }
  await page.waitForSelector(".yl");
  console.log("timed lines:", (await idb(page, "transcripts")).find((t) => t.id.endsWith("aaaaaaaaaaa")).lines.map((l) => `${l.start}-${l.end?.toFixed?.(1)}`).join(", "));
  // iPhone
  const ip = await browser.newContext({ ...devices["iPhone 13"], permissions: ["microphone"] });
  await ip.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ contentType: "text/javascript", body: STUB })); await ip.route("https://i.ytimg.com/**", (r) => r.abort());
  const mp = await ip.newPage(); mp.on("pageerror", (e) => errors.push("[mobile] " + e.message));
  await mp.goto(BASE + "#/youtube/dQw4w9WgXcQ"); await mp.waitForSelector(".yt-import");
  await mp.fill("[data-paste]", PASTE); await mp.click('[data-act="do-paste"]'); await mp.waitForSelector(".yl"); await mp.waitForTimeout(500);
  await mp.screenshot({ path: OUT + "y5-iphone.png" });
  await mp.evaluate(() => window.__yt.playVideo()); await mp.waitForTimeout(4500); await mp.screenshot({ path: OUT + "y6-iphone-playing.png" });
  console.log("iPhone overflow:", await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log("CONSOLE ERRORS:", errors.length ? "\n  " + errors.join("\n  ") : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
