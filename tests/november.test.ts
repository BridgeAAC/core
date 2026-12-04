import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Predictor } from '../src/engine/predict';
import { createStarterVocabulary } from '../src/data/starter';
import type { Vocabulary } from '../src/model';

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

function fakeIdb(opts: { failWrites?: () => boolean; failOnce?: () => boolean } = {}) {
  const stores = new Map<string, Map<unknown, unknown>>();
  const names = ['vocabs', 'assets', 'kv', 'tts_cache'];
  for (const n of names) stores.set(n, new Map());
  let opens = 0;
  const request = (result: unknown, error?: Error) => {
    const req: Record<string, unknown> = { result, error };
    queueMicrotask(() => (error ? req.onerror : (req.onsuccess as (() => void) | undefined)) && ((error ? req.onerror : req.onsuccess) as () => void)());
    return req;
  };
  const db = {
    objectStoreNames: { contains: (n: string) => names.includes(n) },
    close() {},
    transaction: () => {
      if (opts.failOnce?.()) throw Object.assign(new Error('connection lost'), { name: 'InvalidStateError' });
      const tx: Record<string, unknown> = {};
      const fail = opts.failWrites?.() ?? false;
      setTimeout(() => ((fail ? tx.onerror : tx.oncomplete) as (() => void) | undefined)?.(), 0);
      tx.error = new Error('QuotaExceededError');
      tx.objectStore = (n: string) => {
        const s = stores.get(n)!;
        return {
          put: (v: { id?: string; key?: string }, k?: unknown) => {
            if (!fail) s.set(k ?? v.id ?? v.key, structuredClone(v));
            return request(undefined);
          },
          get: (k: unknown) => request(structuredClone(s.get(k))),
          getAll: () => request([...s.values()].map((v) => structuredClone(v))),
          count: () => request(s.size),
          delete: (k: unknown) => request(s.delete(k)),
          openCursor: () => {
            const keys = [...s.keys()];
            let i = 0;
            const req: Record<string, unknown> = {};
            const step = () => {
              const key = keys[i];
              req.result = i < keys.length ? { primaryKey: key, value: s.get(key), continue: () => (i++, queueMicrotask(step)) } : null;
              (req.onsuccess as () => void)();
            };
            queueMicrotask(step);
            return req;
          },
        };
      };
      return tx;
    },
  };
  vi.stubGlobal('indexedDB', { open: () => (opens++, request(db)) });
  return { stores, opens: () => opens };
}
afterEach(() => vi.unstubAllGlobals());

const board = (id: string, updatedAt: number): Vocabulary => ({ ...createStarterVocabulary('en', 42).vocab, id, updatedAt });

describe('saving boards', () => {
  it('keeps one copy, in IndexedDB, and clears the old duplicate', async () => {
    const { stores } = fakeIdb();
    localStorage.setItem('bridgeaac.vocab.a', JSON.stringify(board('a', 5)));
    const db = await import('../src/store/db');
    expect(await db.saveVocab(board('a', 6))).toBe(true);
    expect(stores.get('vocabs')!.size).toBe(1);
    expect(localStorage.getItem('bridgeaac.vocab.a')).toBeNull();
  });

  it('falls back to a local copy when IndexedDB is full, and recovers it on the next start', async () => {
    let full = true;
    const { stores } = fakeIdb({ failWrites: () => full });
    let db = await import('../src/store/db');
    stores.get('vocabs')!.set('a', board('a', 1));
    expect(await db.saveVocab(board('a', 2))).toBe(true);
    expect((await db.loadVocab('a'))!.updatedAt).toBe(2);
    full = false;
    vi.resetModules();
    db = await import('../src/store/db');
    expect((await db.listVocabs())[0]).toMatchObject({ id: 'a', updatedAt: 2 });
    expect((stores.get('vocabs')!.get('a') as Vocabulary).updatedAt).toBe(2);
    expect(localStorage.getItem('bridgeaac.vocab.a')).toBeNull();
  });

  it('says so when nothing could be saved', async () => {
    fakeIdb({ failWrites: () => true });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const db = await import('../src/store/db');
    expect(await db.saveVocab(board('a', 2))).toBe(false);
  });

  it('reconnects when the browser drops the database connection', async () => {
    let drop = false;
    const { stores, opens } = fakeIdb({
      failOnce: () => {
        const d = drop;
        drop = false;
        return d;
      },
    });
    const db = await import('../src/store/db');
    await db.saveVocab(board('a', 1));
    drop = true;
    expect(await db.saveVocab(board('a', 2))).toBe(true);
    expect((stores.get('vocabs')!.get('a') as Vocabulary).updatedAt).toBe(2);
    expect(opens()).toBe(2);
  });

  it('keeps the speech cache from growing forever, dropping the oldest first', async () => {
    const { stores } = fakeIdb();
    const db = await import('../src/store/db');
    for (let i = 0; i < 30; i++) stores.get('tts_cache')!.set(`k${i}`, { key: `k${i}`, data: new ArrayBuffer(1), updatedAt: i });
    expect(await db.pruneTtsCache(20, 10)).toBe(20);
    expect([...stores.get('tts_cache')!.keys()]).toEqual(Array.from({ length: 10 }, (_, i) => `k${i + 20}`));
  });
});

describe('editing', () => {
  it('saves a fresh edit before switching boards, and clears undo', async () => {
    const { stores } = fakeIdb();
    const state = await import('../src/state');
    const db = await import('../src/store/db');
    await db.saveVocab(board('a', 1));
    await db.saveVocab(board('b', 1));
    await state.openVocab('a');
    state.commit((v) => ({ ...v, name: 'Edited' }));
    expect(state.undoDepth.value).toBe(1);
    await state.openVocab('b');
    expect((stores.get('vocabs')!.get('a') as Vocabulary).name).toBe('Edited');
    expect(state.undoDepth.value).toBe(0);
  });

  it('refuses edits the district locked and explains why', async () => {
    fakeIdb();
    const state = await import('../src/state');
    const db = await import('../src/store/db');
    await db.saveVocab(board('a', 1));
    await state.openVocab('a');
    state.setEditGuard(() => 'Locked');
    const before = state.vocab.value;
    state.commit((v) => ({ ...v, name: 'Nope' }));
    expect(state.vocab.value).toBe(before);
    expect(state.toasts.value.at(-1)).toMatchObject({ text: 'Locked', kind: 'error' });
  });
});

describe('word prediction', () => {
  it('survives words that are also JavaScript property names', () => {
    const p = new Predictor();
    for (const w of ['constructor', 'toString', 'valueOf', 'hasOwnProperty']) {
      expect(() => p.suggest('', w, 5)).not.toThrow();
      expect(() => p.suggest('a', w, 5)).not.toThrow();
    }
  });

  it('keeps languages apart', () => {
    const p = new Predictor();
    const before = p.suggest('a', undefined, 40, 'en');
    p.suggest('a', undefined, 40, 'es');
    expect(p.suggest('a', undefined, 40, 'en')).toEqual(before);
    expect(p.suggest('th', undefined, 5, 'es')).not.toContain('the');
    p.observeVocabulary(['Thandiwe']);
    expect(p.suggest('than', undefined, 5, 'es')).toContain('thandiwe');
  });

  it('bounds what it remembers but keeps frequent words', () => {
    const p = new Predictor();
    for (let i = 0; i < 20; i++) p.learn('favoritething');
    const letters = (n: number) => [...String(n)].map((d) => 'abcdefghij'[Number(d)]).join('');
    for (let i = 0; i < 9000; i++) p.learn(`zz${letters(i)} yy${letters(i)}`);
    const data = p.toJSON();
    expect(Object.keys(data.uni).length).toBeLessThanOrEqual(4000);
    expect(Object.keys(data.bi).length).toBeLessThanOrEqual(2000);
    expect(p.suggest('favoriteth', undefined, 1)).toEqual(['favoritething']);
  });
});
