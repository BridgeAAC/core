import type { AssetBlob, Vocabulary } from '../model';
import { replaceRetiredPictures } from '../data/retired-pictures';

const DB_NAME = 'bridgeaac';
const DB_VERSION = 2;

let dbPromise: Promise<IDBDatabase> | null = null;

const memVocabs = new Map<string, Vocabulary>();
const memAssets = new Map<string, AssetBlob>();
const memKv = new Map<string, unknown>();

const MIRROR_PREFIX = 'bridgeaac.vocab.';
let mirrorsChecked = false;

function readMirrors(): Vocabulary[] {
  const out: Vocabulary[] = [];
  try {
    if (typeof localStorage === 'undefined') return out;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(MIRROR_PREFIX)) continue;
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? 'null') as Vocabulary | null;
        if (v?.id && Array.isArray(v.pages)) out.push(v);
      } catch {}
    }
  } catch {}
  return out;
}

function writeMirror(v: Vocabulary): boolean {
  try {
    localStorage.setItem(MIRROR_PREFIX + v.id, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

function removeMirror(id: string): void {
  try {
    localStorage.removeItem(MIRROR_PREFIX + id);
  } catch {}
}

async function recoverMirrors(stored: Vocabulary[]): Promise<Vocabulary[]> {
  if (mirrorsChecked) return stored;
  mirrorsChecked = true;
  const byId = new Map(stored.map((v) => [v.id, v]));
  for (const m of readMirrors()) {
    const have = byId.get(m.id);
    if (have && have.updatedAt >= m.updatedAt) {
      removeMirror(m.id);
    } else {
      byId.set(m.id, m);
      await saveVocab(m);
    }
  }
  return [...byId.values()];
}

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this environment.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('vocabs')) db.createObjectStore('vocabs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('assets')) {
          const s = db.createObjectStore('assets', { keyPath: 'id' });
          s.createIndex('vocabId', 'vocabId', { unique: false });
        }
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('tts_cache')) {
          db.createObjectStore('tts_cache', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const forget = () => {
          dbPromise = null;
        };
        db.onversionchange = () => {
          db.close();
          forget();
        };
        db.onclose = forget;
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error('Could not open the local database'));
      };
      req.onblocked = () => {
        dbPromise = null;
        reject(
          new Error('The local database is blocked by another tab. Close other BridgeAAC tabs and reload.'),
        );
      };
    } catch (err) {
      dbPromise = null;
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

async function withDb<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  try {
    return await fn(await openDb());
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name !== 'InvalidStateError' && name !== 'UnknownError' && name !== 'TransactionInactiveError') throw err;
    const stale = dbPromise;
    dbPromise = null;
    void stale?.then((db) => db.close()).catch(() => undefined);
    return fn(await openDb());
  }
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

export interface VocabSummary {
  id: string;
  name: string;
  description?: string;
  kind: Vocabulary['source']['kind'];
  filename?: string;
  pages: number;
  buttons: number;
  updatedAt: number;
  createdAt: number;
}

export function summarize(v: Vocabulary): VocabSummary {
  let buttons = 0;
  for (const p of v.pages) buttons += p.buttons.length;
  return {
    id: v.id,
    name: v.name,
    description: v.description,
    kind: v.source.kind,
    filename: v.source.filename,
    pages: v.pages.length,
    buttons,
    updatedAt: v.updatedAt,
    createdAt: v.createdAt,
  };
}

export async function listVocabs(): Promise<VocabSummary[]> {
  let all: Vocabulary[];
  try {
    const stored = await withDb((db) => wrap(db.transaction('vocabs').objectStore('vocabs').getAll() as IDBRequest<Vocabulary[]>));
    all = await recoverMirrors(stored);
  } catch {
    for (const v of readMirrors()) if (!memVocabs.has(v.id)) memVocabs.set(v.id, v);
    all = [...memVocabs.values()];
  }
  return all.map(summarize).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadVocab(id: string): Promise<Vocabulary | undefined> {
  const held = memVocabs.get(id);
  if (held) {
    replaceRetiredPictures(held);
    return held;
  }
  try {
    const v = await withDb(
      (db) => wrap(db.transaction('vocabs').objectStore('vocabs').get(id) as IDBRequest<Vocabulary | undefined>),
    );
    if (v) {
      if (replaceRetiredPictures(v)) void saveVocab(v);
      return v;
    }
  } catch {}
  const mirrored = readMirrors().find((v) => v.id === id);
  if (mirrored && replaceRetiredPictures(mirrored)) void saveVocab(mirrored);
  return mirrored;
}

export async function saveVocab(v: Vocabulary): Promise<boolean> {
  try {
    await withDb(async (db) => {
      const tx = db.transaction('vocabs', 'readwrite');
      tx.objectStore('vocabs').put(v);
      await txDone(tx);
    });
    memVocabs.delete(v.id);
    removeMirror(v.id);
    return true;
  } catch {
    memVocabs.set(v.id, v);
    return writeMirror(v);
  }
}

export async function deleteVocab(id: string): Promise<void> {
  memVocabs.delete(id);
  removeMirror(id);
  for (const [aid, asset] of memAssets) {
    if (asset.vocabId === id) memAssets.delete(aid);
  }
  try {
    await withDb(async (db) => {
      const tx = db.transaction(['vocabs', 'assets'], 'readwrite');
      const done = txDone(tx);
      tx.objectStore('vocabs').delete(id);
      const idx = tx.objectStore('assets').index('vocabId');
      const keys = await wrap(idx.getAllKeys(id));
      for (const k of keys) tx.objectStore('assets').delete(k);
      await done;
    });
  } catch {}
}

export async function purgeRetiredPictureCache(): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('arasaac_word_')) localStorage.removeItem(k);
      }
    }
  } catch {}
  try {
    if (typeof caches !== 'undefined') await caches.delete('arasaac');
  } catch {}
  await deleteVocab('__arasaac__');
}

export async function putAssets(assets: AssetBlob[]): Promise<boolean> {
  if (!assets.length) return true;
  let stored = true;
  const CHUNK = 200;
  for (let i = 0; i < assets.length; i += CHUNK) {
    const chunk = assets.slice(i, i + CHUNK);
    try {
      await withDb(async (db) => {
        const tx = db.transaction('assets', 'readwrite');
        const store = tx.objectStore('assets');
        for (const a of chunk) store.put(a);
        await txDone(tx);
      });
      for (const a of chunk) memAssets.delete(a.id);
    } catch {
      stored = false;
      for (const a of chunk) memAssets.set(a.id, a);
    }
  }
  return stored;
}

export async function getAsset(id: string): Promise<AssetBlob | undefined> {
  const held = memAssets.get(id);
  if (held) return held;
  try {
    return await withDb(
      (db) => wrap(db.transaction('assets').objectStore('assets').get(id) as IDBRequest<AssetBlob | undefined>),
    );
  } catch {
    return undefined;
  }
}

export async function getAssetsForVocab(vocabId: string): Promise<AssetBlob[]> {
  const held = [...memAssets.values()].filter((a) => a.vocabId === vocabId);
  try {
    const stored = await withDb(
      (db) => wrap(db.transaction('assets').objectStore('assets').index('vocabId').getAll(vocabId) as IDBRequest<AssetBlob[]>),
    );
    const ids = new Set(held.map((a) => a.id));
    return [...held, ...stored.filter((a) => !ids.has(a.id))];
  } catch {
    return held;
  }
}

export async function deleteAsset(id: string): Promise<void> {
  memAssets.delete(id);
  try {
    await withDb(async (db) => {
      const tx = db.transaction('assets', 'readwrite');
      tx.objectStore('assets').delete(id);
      await txDone(tx);
    });
  } catch {}
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  if (memKv.has(key)) return memKv.get(key) as T;
  try {
    const val = await withDb((db) => wrap(db.transaction('kv').objectStore('kv').get(key) as IDBRequest<T | undefined>));
    if (val !== undefined) return val;
  } catch {}
  try {
    const raw = localStorage.getItem(`bridgeaac.kv.${key}`);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {}
  return undefined;
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    await withDb(async (db) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(value, key);
      await txDone(tx);
    });
    memKv.delete(key);
    try {
      localStorage.removeItem(`bridgeaac.kv.${key}`);
    } catch {}
  } catch {
    memKv.set(key, value);
    if (key.startsWith('sync.')) return;
    try {
      localStorage.setItem(`bridgeaac.kv.${key}`, JSON.stringify(value));
    } catch {}
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {}
  return false;
}

export interface TtsCacheRecord {
  key: string;
  data: ArrayBuffer;
  updatedAt: number;
}

export async function ttsCacheGet(key: string): Promise<ArrayBuffer | undefined> {
  try {
    if (typeof indexedDB === 'undefined') return undefined;
    const rec = await withDb(async (db) =>
      db.objectStoreNames.contains('tts_cache')
        ? ((await wrap(db.transaction('tts_cache').objectStore('tts_cache').get(key))) as TtsCacheRecord | undefined)
        : undefined,
    );
    return rec?.data;
  } catch {
    return undefined;
  }
}

const TTS_CACHE_MAX = 1200;
const TTS_CACHE_KEEP = 900;
let ttsPuts = 0;

export async function ttsCachePut(key: string, data: ArrayBuffer): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') return;
    await withDb(async (db) => {
      const tx = db.transaction('tts_cache', 'readwrite');
      tx.objectStore('tts_cache').put({ key, data, updatedAt: Date.now() } satisfies TtsCacheRecord);
      await txDone(tx);
    });
    if (ttsPuts++ % 50 === 0) await pruneTtsCache();
  } catch {}
}

export async function pruneTtsCache(max = TTS_CACHE_MAX, keep = TTS_CACHE_KEEP): Promise<number> {
  return withDb(async (db) => {
    const tx = db.transaction('tts_cache', 'readwrite');
    const store = tx.objectStore('tts_cache');
    const total = await wrap(store.count());
    if (total <= max) return 0;
    const ages: Array<{ key: IDBValidKey; at: number }> = [];
    await new Promise<void>((resolve, reject) => {
      const req = store.openCursor();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return resolve();
        ages.push({ key: cursor.primaryKey, at: (cursor.value as TtsCacheRecord).updatedAt ?? 0 });
        cursor.continue();
      };
    });
    ages.sort((a, b) => a.at - b.at);
    const drop = ages.slice(0, total - keep);
    for (const d of drop) store.delete(d.key);
    await txDone(tx);
    return drop.length;
  });
}

export async function ttsCacheCount(): Promise<number> {
  try {
    if (typeof indexedDB === 'undefined') return 0;
    return await withDb(async (db) =>
      db.objectStoreNames.contains('tts_cache')
        ? await wrap(db.transaction('tts_cache').objectStore('tts_cache').count())
        : 0,
    );
  } catch {
    return 0;
  }
}

export async function ttsCacheClear(): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') return;
    await withDb(async (db) => {
      if (!db.objectStoreNames.contains('tts_cache')) return;
      const tx = db.transaction('tts_cache', 'readwrite');
      tx.objectStore('tts_cache').clear();
      await txDone(tx);
    });
  } catch {}
}

export async function resetAllLocalData(): Promise<void> {
  memKv.clear();
  memVocabs.clear();
  memAssets.clear();
  mirrorsChecked = false;
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('bridgeaac.')) keysToRemove.push(k);
      }
      for (const k of keysToRemove) localStorage.removeItem(k);
    }
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('bridgeaac.draft');
  } catch {}
  try {
    if (typeof indexedDB !== 'undefined') {
      await withDb(async (db) => {
        const names = ['vocabs', 'assets', 'kv', 'tts_cache'].filter((n) => db.objectStoreNames.contains(n));
        const tx = db.transaction(names, 'readwrite');
        for (const n of names) tx.objectStore(n).clear();
        await txDone(tx);
      });
    }
  } catch {}
}

