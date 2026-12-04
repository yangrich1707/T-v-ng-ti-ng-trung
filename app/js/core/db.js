// IndexedDB: kho dữ liệu cá nhân của ứng dụng mới.
// Nội dung gốc (từ vựng, câu) KHÔNG nằm ở đây — chúng ở file tĩnh trong /data. Ở đây chỉ có dữ liệu của người học.
// Lưu ý: trên GitHub Pages, mọi trang của cùng tài khoản dùng chung origin → tên DB có tiền tố riêng.

export const DB_NAME = "hocngoaingu-app";
export const DB_VERSION = 1;

// keyPath + index của từng kho. Thêm kho mới → tăng DB_VERSION và thêm vào đây (không xóa kho cũ).
export const STORES = {
  kv:            { keyPath: "key" },                                  // settings, meta
  progress:      { keyPath: "id", indexes: ["lang", "due"] },         // tiến độ từng mục (từ/câu) — id = "zh:w:你好"
  userItems:     { keyPath: "id", indexes: ["lang", "kind"] },        // từ/câu tự thêm hoặc bản sửa của mục gốc
  reviewLog:     { keyPath: "id", autoIncrement: true, indexes: ["lang", "at", "itemId"] },
  days:          { keyPath: "id", indexes: ["lang", "date"] },        // tổng hợp theo ngày: "zh|2026-12-04"
  backups:       { keyPath: "id", indexes: ["at"] },                  // bản sao lưu nội bộ (trước migration/nhập)
  videos:        { keyPath: "id", indexes: ["lang"] },                // dành cho YouTube Shadowing (bước sau)
  transcripts:   { keyPath: "id", indexes: ["videoId"] },
  shadowRecords: { keyPath: "id", indexes: ["lang", "refId", "at"] },
  recordings:    { keyPath: "id", indexes: ["refId"] },
};

let dbPromise = null;

// Báo cho nơi khác biết có ghi dữ liệu (dùng để tự sao lưu ra ổ đĩa khi có thay đổi)
const writeHooks = new Set();
export const onWrite = (fn) => (writeHooks.add(fn), () => writeHooks.delete(fn));
const notify = (store, key) => { for (const fn of writeHooks) { try { fn(store, key); } catch { /* bỏ qua */ } } };

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) { reject(new Error("Trình duyệt không hỗ trợ IndexedDB")); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, def] of Object.entries(STORES)) {
        const tx = req.transaction;
        const os = db.objectStoreNames.contains(name)
          ? tx.objectStore(name)
          : db.createObjectStore(name, { keyPath: def.keyPath, autoIncrement: !!def.autoIncrement });
        for (const ix of def.indexes || []) if (!os.indexNames.contains(ix)) os.createIndex(ix, ix);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); location.reload(); };
      resolve(db);
    };
    req.onerror = () => reject(req.error || new Error("Không mở được IndexedDB"));
    req.onblocked = () => reject(new Error("IndexedDB đang bị một tab khác giữ — hãy đóng các tab cũ của ứng dụng"));
  });
  return dbPromise;
}

const wrap = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error("Giao dịch bị hủy")); });

export async function get(store, key) {
  const db = await openDB();
  return wrap(db.transaction(store).objectStore(store).get(key));
}
export async function getAll(store, index, query) {
  const db = await openDB();
  const os = db.transaction(store).objectStore(store);
  return wrap(index ? os.index(index).getAll(query) : os.getAll());
}
export async function put(store, value) {
  const db = await openDB();
  const tx = db.transaction(store, "readwrite");
  const r = wrap(tx.objectStore(store).put(value));
  await done(tx);
  notify(store, value?.[STORES[store].keyPath]);
  return r;
}
export async function putMany(store, values) {
  if (!values.length) return;
  const db = await openDB();
  const tx = db.transaction(store, "readwrite");
  const os = tx.objectStore(store);
  for (const v of values) os.put(v);
  await done(tx);
  notify(store, null);
}
export async function del(store, key) {
  const db = await openDB();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).delete(key);
  await done(tx);
  notify(store, key);
}
export async function clear(store) {
  const db = await openDB();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).clear();
  await done(tx);
  notify(store, null);
}
export async function count(store) {
  const db = await openDB();
  return wrap(db.transaction(store).objectStore(store).count());
}

// kv tiện dụng
export const kvGet = async (key, def) => { const r = await get("kv", key); return r ? r.value : def; };
export const kvSet = (key, value) => put("kv", { key, value, updatedAt: Date.now() });

// Xin trình duyệt giữ dữ liệu lâu dài (quan trọng với Safari/iOS: tránh bị xóa sau 7 ngày không dùng)
export async function requestPersist() {
  try {
    if (!navigator.storage?.persist) return { supported: false };
    const already = await navigator.storage.persisted();
    const persisted = already || await navigator.storage.persist();
    const est = navigator.storage.estimate ? await navigator.storage.estimate() : null;
    return { supported: true, persisted, usage: est?.usage, quota: est?.quota };
  } catch { return { supported: false }; }
}
