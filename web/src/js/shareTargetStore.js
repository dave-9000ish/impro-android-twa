const SHARE_DB_NAME = "impro-share-target";
const SHARE_STORE_NAME = "pending";
const SHARE_MAX_AGE_MS = 60 * 60 * 1000;

function openShareDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function consumePendingShare(shareId) {
  if (!shareId) return null;
  let db;
  try {
    db = await openShareDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
      const store = tx.objectStore(SHARE_STORE_NAME);
      const getReq = store.get(shareId);
      let result = null;
      getReq.onsuccess = () => {
        result = getReq.result ?? null;
        if (result) {
          store.delete(shareId);
        }
      };
      // Prune stale shares
      const cutoff = Date.now() - SHARE_MAX_AGE_MS;
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        if (cursor.value?.createdAt && cursor.value.createdAt < cutoff) {
          cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
    });
    if (!record) return null;
    const files = (record.files || []).map(
      (item, index) =>
        new File(
          [item.blob],
          item.name || `shared-image-${index + 1}.jpg`,
          { type: item.type || item.blob?.type || "image/jpeg" },
        ),
    );
    return {
      text: typeof record.text === "string" ? record.text : "",
      files,
    };
  } catch (error) {
    console.warn("Failed to consume pending share", error);
    return null;
  } finally {
    db?.close();
  }
}
