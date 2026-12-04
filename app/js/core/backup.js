// Sao lưu / phục hồi toàn bộ dữ liệu cá nhân dưới dạng một file JSON.
import * as db from "./db.js";
import { isoDate, download } from "./util.js";
import { invalidate } from "./progress.js";
import { resetCache } from "./settings.js";

export const FORMAT = "hocngoaingu-backup";
const DATA_STORES = ["kv", "progress", "userItems", "reviewLog", "days", "videos", "transcripts", "shadowRecords", "recordings"];
const KEEP_AUTO = 5;

const blobToB64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const b64ToBlob = async (u) => (await fetch(u)).blob();

export async function collect({ withRecordings = false, withLegacy = true } = {}) {
  const stores = {};
  for (const s of DATA_STORES) {
    if (s === "recordings" && !withRecordings) continue;
    let rows = await db.getAll(s);
    if (s === "recordings") rows = await Promise.all(rows.map(async (r) => ({ ...r, blob: r.blob ? await blobToB64(r.blob) : null })));
    stores[s] = rows;
  }
  // bản sao nguyên văn dữ liệu trang cũ (nhỏ) — để phục hồi được cả trang cũ nếu cần
  if (withLegacy) stores.backups = (await db.getAll("backups")).filter((b) => b.type === "legacy-localStorage");
  return { format: FORMAT, version: 1, schema: db.DB_VERSION, exportedAt: new Date().toISOString(), withRecordings, stores };
}

export async function exportFile(opts) {
  const data = await collect(opts);
  const text = JSON.stringify(data);
  download(`hoc-ngoai-ngu-${isoDate()}${opts?.withRecordings ? "-co-ghi-am" : ""}.json`, text);
  await db.kvSet("lastExport", Date.now());
  return { bytes: text.length, counts: Object.fromEntries(Object.entries(data.stores).map(([k, v]) => [k, v.length])) };
}

export function validate(obj) {
  const errs = [];
  if (!obj || typeof obj !== "object") errs.push("File không phải JSON hợp lệ.");
  else {
    if (obj.format !== FORMAT) errs.push("File không phải bản sao lưu của ứng dụng này.");
    if (!obj.stores || typeof obj.stores !== "object") errs.push("Thiếu phần dữ liệu (stores).");
    else for (const [k, v] of Object.entries(obj.stores)) {
      if (![...DATA_STORES, "backups"].includes(k)) errs.push(`Kho lạ: ${k}`);
      else if (!Array.isArray(v)) errs.push(`Kho ${k} không phải danh sách.`);
    }
    if (obj.schema > db.DB_VERSION) errs.push("Bản sao lưu được tạo bởi phiên bản mới hơn — hãy cập nhật ứng dụng trước.");
  }
  return errs;
}

// Bản sao lưu nội bộ tự động (trước khi nhập/xóa) — giữ 5 bản gần nhất
export async function autoSnapshot(reason) {
  const data = await collect({ withRecordings: false, withLegacy: false });
  await db.put("backups", { id: "auto-" + Date.now(), at: Date.now(), type: "auto", reason, data });
  const autos = (await db.getAll("backups")).filter((b) => b.type === "auto").sort((a, b) => b.at - a.at);
  for (const old of autos.slice(KEEP_AUTO)) await db.del("backups", old.id);
}

// mode: "merge" (giữ bản ghi có updatedAt mới hơn) | "replace" (thay toàn bộ, đã có bản tự sao lưu)
export async function importData(obj, mode = "merge") {
  const errs = validate(obj);
  if (errs.length) throw new Error(errs.join(" "));
  await autoSnapshot(mode === "replace" ? "Trước khi nhập (thay thế)" : "Trước khi nhập (gộp)");
  const result = {};
  for (const s of DATA_STORES) {
    let rows = obj.stores[s];
    if (!rows) continue;
    if (s === "recordings") rows = await Promise.all(rows.map(async (r) => ({ ...r, blob: r.blob ? await b64ToBlob(r.blob) : null })));
    if (mode === "replace") { await db.clear(s); await db.putMany(s, rows); result[s] = rows.length; continue; }
    const keyPath = db.STORES[s].keyPath;
    const cur = new Map((await db.getAll(s)).map((r) => [r[keyPath], r]));
    const write = [];
    const logKeys = s === "reviewLog" ? new Set([...cur.values()].map((c) => c.itemId + "|" + c.at)) : null;
    for (const r of rows) {
      if (s === "reviewLog") { // nhật ký: bỏ trùng theo (itemId, at)
        if (!logKeys.has(r.itemId + "|" + r.at)) { const { id, ...rest } = r; write.push(rest); }
        continue;
      }
      if (s === "days") { // giữ giá trị lớn hơn từng trường (nhập lại cùng file không bị nhân đôi)
        const c = cur.get(r.id);
        if (!c) write.push(r);
        else { const m = { ...c }; for (const [k, v] of Object.entries(r)) if (typeof v === "number") m[k] = Math.max(c[k] || 0, v); write.push(m); }
        continue;
      }
      const c = cur.get(r[keyPath]);
      if (!c || (r.updatedAt || 0) > (c.updatedAt || 0)) write.push(r);
    }
    await db.putMany(s, write);
    result[s] = write.length;
  }
  if (obj.stores.backups) await db.putMany("backups", obj.stores.backups.filter((b) => b.type === "legacy-localStorage"));
  invalidate(); resetCache();
  return result;
}

export async function wipeAll() {
  await autoSnapshot("Trước khi xóa toàn bộ dữ liệu");
  // bản ghi âm không nằm trong bản sao lưu tự động → giữ lại, xóa riêng ở Cài đặt nếu muốn
  for (const s of DATA_STORES) if (s !== "recordings") await db.clear(s);
  invalidate(); resetCache();
}
