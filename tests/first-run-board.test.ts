import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => ({ vocabs: new Map<string, { id: string; name: string }>(), kv: new Map<string, unknown>() }));

vi.mock('../src/store/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/store/db')>();
  return {
    ...real,
    listVocabs: async () => [...store.vocabs.values()].map((v) => ({ id: v.id, name: v.name })),
    deleteVocab: async (id: string) => void store.vocabs.delete(id),
    kvGet: async (key: string) => store.kv.get(key),
    kvSet: async (key: string, value: unknown) => void store.kv.set(key, value),
  };
});

const state = await import('../src/state');

function seed(...ids: string[]) {
  store.vocabs.clear();
  for (const id of ids) store.vocabs.set(id, { id, name: id });
}

describe('first-run board', () => {
  beforeEach(() => {
    store.kv.clear();
    state.vocab.value = null;
  });

  it('is found only while it still exists', async () => {
    seed('auto');
    store.kv.set('firstRunBoard', { id: 'auto', size: 60, locale: 'en' });
    await state.refreshVocabList();
    expect(await state.firstRunBoard()).toEqual({ id: 'auto', size: 60, locale: 'en' });
    seed('other');
    await state.refreshVocabList();
    expect(await state.firstRunBoard()).toBeNull();
  });

  it('removes the leftover board once the chosen one is open', async () => {
    seed('auto', 'chosen');
    store.kv.set('firstRunBoard', { id: 'auto', size: 60, locale: 'en' });
    await state.refreshVocabList();
    state.vocab.value = { id: 'chosen' } as never;
    await state.discardSetupBoard('auto');
    expect(state.vocabList.value.map((v) => v.id)).toEqual(['chosen']);
    expect(store.kv.get('firstRunBoard')).toBeNull();
  });

  it('never removes the open board or the only board', async () => {
    seed('auto', 'chosen');
    await state.refreshVocabList();
    state.vocab.value = { id: 'auto' } as never;
    await state.discardSetupBoard('auto');
    expect(store.vocabs.has('auto')).toBe(true);
    seed('auto');
    await state.refreshVocabList();
    state.vocab.value = null;
    await state.discardSetupBoard('auto');
    expect(store.vocabs.has('auto')).toBe(true);
  });
});
