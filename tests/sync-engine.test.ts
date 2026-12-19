import { describe, expect, it } from 'vitest';
import type { AssetBlob, Button, Page, Vocabulary } from '../src/model';
import { createStarterVocabulary } from '../src/data/starter';
import { pageToElements } from '../src/sync/boards';
import { BoardSyncEngine, type BoardSyncState, type BoardSyncStore } from '../src/sync/engine';
import { SyncError, type ElementOp, type ElementState, type OpResult, type PullResponse } from '../src/sync/RemoteSyncAdapter';

const SET = '11111111-2222-4333-8444-555555555555';
const T0 = 1_795_000_000_000;

class Server {
  seq = 0;
  elements = new Map<string, ElementState & { seq: number }>();
  batches = new Map<string, OpResult[]>();
  blobs = new Map<string, Uint8Array>();
  setLocked = false;
  boardLocks = new Map<string, number>();
  policySeq = 0;
  reset: PullResponse['reset'];
  now = T0;
  pageSize = 500;
  pushes = 0;

  hlc(c = 0, at = this.now) {
    return `${at}-${c.toString(16).padStart(4, '0')}-srv`;
  }
  staff(board: string, key: string, value: unknown, at = this.now) {
    this.elements.set(`${board}|${key}`, { board, key, hlc: this.hlc(0, at), value, origin: { kind: 'staff' }, seq: ++this.seq } as never);
  }
  value(board: string, key: string) {
    return this.elements.get(`${board}|${key}`)?.value as Record<string, unknown> | null | undefined;
  }
  adapter(device: string, hooks: { beforePullReturns?: () => void; beforePushReturns?: () => void; failPush?: (ops: ElementOp[]) => SyncError | null } = {}) {
    return {
      pull: async (req: { cursor?: string }): Promise<PullResponse> => {
        const since = Number(req.cursor?.slice(3) ?? 0);
        const all = [...this.elements.values()].filter((e) => e.seq > since).sort((a, b) => a.seq - b.seq);
        const page = all.slice(0, this.pageSize);
        const more = all.length > page.length;
        const reset = this.reset;
        this.reset = undefined;
        hooks.beforePullReturns?.();
        return structuredClone({
          elements: page.map(({ seq: _s, ...e }) => e),
          boards: [...this.boardLocks].map(([board, l]) => ({ board, locked_by_org: l === 1 })),
          board_set: { board_set: SET, locked_by_org: this.setLocked, manifest: { name: 'Room 104', root_board: 'home' }, manifest_hlc: this.hlc() },
          cursor: `v1.${more ? page[page.length - 1]!.seq : this.seq}`,
          more,
          ...(reset ? { reset } : {}),
          server_hlc: this.hlc(),
        }) as PullResponse;
      },
      push: async (req: { batch_id: string; ops: ElementOp[] }) => {
        this.pushes++;
        const fail = hooks.failPush?.(req.ops);
        if (fail?.code === 'protocol') throw fail;
        let results = this.batches.get(req.batch_id);
        if (!results) {
          results = req.ops.map((op): OpResult => {
            const k = `${op.board}|${op.key}`;
            const cur = this.elements.get(k);
            const current = cur ? structuredClone({ board: cur.board, key: cur.key, hlc: cur.hlc, value: cur.value, origin: cur.origin }) : null;
            if (!op.hlc.endsWith(device)) return { status: 'rejected', reason: 'invalid', current };
            if (Number(op.hlc.slice(0, 13)) > this.now + 300_000) return { status: 'rejected', reason: 'clock_drift', current };
            if (this.setLocked || this.boardLocks.get(op.board) === 1) return { status: 'rejected', reason: 'locked_by_org', current };
            if (cur && cur.hlc >= op.hlc) return { status: 'superseded', current: current! };
            this.elements.set(k, { ...structuredClone(op), origin: { kind: 'device', id: device as `dev_${string}` }, seq: ++this.seq });
            return { status: 'applied' };
          });
          this.batches.set(req.batch_id, results);
        }
        if (fail) throw fail;
        hooks.beforePushReturns?.();
        return { results: structuredClone(results), server_hlc: this.hlc() };
      },
      putBlob: async (sha: string, bytes: Uint8Array) => void this.blobs.set(sha, bytes),
      getBlob: async (sha: string) => {
        const bytes = this.blobs.get(sha);
        if (!bytes) throw new SyncError('protocol');
        return { bytes, contentType: 'image/png' };
      },
    };
  }
}

class Tablet {
  vocabs = new Map<string, Vocabulary>();
  assets = new Map<string, AssetBlob>();
  saved: BoardSyncState | undefined;
  applied = 0;
  hooks: Parameters<Server['adapter']>[1] = {};
  engine!: BoardSyncEngine;
  clockOffset = 0;
  constructor(readonly server: Server, readonly id: `dev_${string}`) {}

  async start() {
    const store: BoardSyncStore = {
      load: async () => (this.saved ? structuredClone(this.saved) : undefined),
      save: async (s) => void (this.saved = structuredClone(s)),
      clear: async () => void (this.saved = undefined),
    };
    this.engine = new BoardSyncEngine({
      adapter: this.server.adapter(this.id, this.hooks),
      deviceId: this.id,
      boardSet: SET,
      store,
      now: () => this.server.now + this.clockOffset,
      host: {
        load: async (id) => this.vocabs.get(id),
        current: (id) => this.vocabs.get(id),
        apply: (v) => {
          this.applied++;
          this.vocabs.set(v.id, v);
        },
        getAsset: async (id) => this.assets.get(id),
        putAsset: async (a) => void this.assets.set(a.id, a),
        cleanImage: async (a) => (a.mime === 'image/svg+xml' ? null : { bytes: a.data, mime: 'image/png', sha256: a.data[0]!.toString(16).padStart(64, 'a') }),
      },
    });
    await this.engine.init();
    return this;
  }
  get vocab() {
    return this.vocabs.get(`district-${SET}`)!;
  }
  page(id = 'home') {
    return this.vocab.pages.find((p) => p.id === id)!;
  }
  button(id: string, page = 'home') {
    return this.page(page)?.buttons.find((b) => b.id === id);
  }
  editPage(id: string, fn: (p: Page) => Page) {
    this.vocabs.set(this.vocab.id, { ...this.vocab, pages: this.vocab.pages.map((p) => (p.id === id ? fn(p) : p)) });
  }
  edit(buttonId: string, patch: Partial<Button>, page = 'home') {
    this.editPage(page, (p) => ({ ...p, buttons: p.buttons.map((b) => (b.id === buttonId ? { ...b, ...patch } : b)) }));
  }
  add(button: Partial<Button> & { id: string }, page = 'home') {
    this.editPage(page, (p) => ({ ...p, buttons: [...p.buttons, { label: '', style: {}, actions: [], row: 0, col: 0, rowSpan: 1, colSpan: 1, ...button }] }));
  }
}

function seeded() {
  const s = new Server();
  s.staff('home', 'meta', { name: 'Home', locale: 'en' });
  s.staff('home', 'grid', { rows: 4, columns: 6 });
  s.staff('home', 'button:want', { label: 'want', row: 0, col: 0, image_id: 'pic1' });
  s.staff('home', 'image:pic1', { url: 'https://example.org/pictures/want.png', content_type: 'image/png', width: 300 });
  s.staff('home', 'button:more', { label: 'more', row: 0, col: 1, ext: { ext_other: { keep: true } } });
  s.staff('food', 'meta', { name: 'Food' });
  s.staff('food', 'grid', { rows: 2, columns: 2 });
  s.staff('food', 'button:apple', { label: 'apple', row: 0, col: 0 });
  return s;
}

const A = 'dev_00000000000000aa';
const B = 'dev_00000000000000bb';

describe('board sync engine', () => {
  it('builds the district boards on the first sync and pushes nothing back', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    expect(t.vocab).toMatchObject({ name: 'Room 104', homePageId: 'home' });
    expect(t.vocab.pages.map((p) => p.id).sort()).toEqual(['food', 'home']);
    expect(t.button('want')).toMatchObject({ label: 'want', image: 'url:https://example.org/pictures/want.png' });
    for (let i = 0; i < 3; i++) await t.engine.cycle();
    expect(s.pushes).toBe(0);
    expect(t.applied).toBe(1);
  });

  it('pushes nothing after a restart', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    t.vocabs.set(t.vocab.id, structuredClone(t.vocab));
    await t.start();
    await t.engine.cycle();
    expect(s.pushes).toBe(0);
  });

  it('round-trips every starter board without echoing edits from a second tablet', async () => {
    const s = new Server();
    s.pageSize = 70;
    const { vocab } = createStarterVocabulary('en', 60);
    for (const p of vocab.pages) for (const [key, value] of pageToElements(p, { assetHash: () => undefined })) s.staff(p.id, key, value);
    const a = await new Tablet(s, A).start();
    await a.engine.cycle();
    await a.engine.cycle();
    expect(a.vocab.pages).toHaveLength(vocab.pages.length);
    expect(s.pushes).toBe(0);
  });

  it('carries an edit from one tablet to another and keeps fields it does not understand', async () => {
    const s = seeded();
    const a = await new Tablet(s, A).start();
    const b = await new Tablet(s, B).start();
    await a.engine.cycle();
    await b.engine.cycle();
    s.now += 1000;
    a.edit('more', { label: 'more please' });
    a.edit('want', { label: 'I want' });
    a.editPage('home', (p) => ({ ...p, name: 'Start' }));
    await a.engine.cycle();
    expect(s.value('home', 'button:more')).toMatchObject({ label: 'more please', ext: { ext_other: { keep: true } } });
    expect(s.value('home', 'meta')).toMatchObject({ name: 'Start', locale: 'en' });
    const want = s.value('home', 'button:want')!;
    expect(s.value('home', `image:${want.image_id}`)).toMatchObject({ url: expect.stringContaining('example.org') });
    await b.engine.cycle();
    expect(b.button('more')!.label).toBe('more please');
    expect(b.button('want')!.image).toContain('example.org');
    const pushes = s.pushes;
    await b.engine.cycle();
    await a.engine.cycle();
    expect(s.pushes).toBe(pushes);
  });

  it('keeps both edits when two tablets change different buttons, and converges on one for the same button', async () => {
    const s = seeded();
    const a = await new Tablet(s, A).start();
    const b = await new Tablet(s, B).start();
    await a.engine.cycle();
    await b.engine.cycle();
    s.now += 1000;
    a.edit('want', { label: 'A want' });
    a.edit('more', { label: 'A more' });
    await a.engine.captureEdits();
    s.now += 1000;
    b.edit('more', { label: 'B more' });
    await b.engine.captureEdits();
    await b.engine.cycle();
    await a.engine.cycle();
    await b.engine.cycle();
    for (const t of [a, b]) {
      expect(t.button('want')!.label).toBe('A want');
      expect(t.button('more')!.label).toBe('B more');
      expect(t.engine.pendingCount).toBe(0);
    }
  });

  it('does not lose or revert an edit made while a pull is in flight', async () => {
    const s = seeded();
    const t = new Tablet(s, A);
    let once = false;
    t.hooks = {
      beforePullReturns: () => {
        if (!once) return;
        once = false;
        t.add({ id: 'mine', label: 'mine', row: 2, col: 2 });
      },
    };
    await t.start();
    await t.engine.cycle();
    s.now += 1000;
    s.staff('home', 'button:more', { label: 'from staff', row: 0, col: 1 });
    once = true;
    await t.engine.cycle();
    expect(t.button('more')!.label).toBe('from staff');
    expect(t.button('mine')!.label).toBe('mine');
    expect(s.value('home', 'button:more')).toMatchObject({ label: 'from staff' });
    expect(s.value('home', 'button:mine')).toMatchObject({ label: 'mine' });
  });

  it('does not lose an edit made while a push is in flight', async () => {
    const s = seeded();
    const t = new Tablet(s, A);
    let once = true;
    t.hooks = {
      beforePushReturns: () => {
        if (!once) return;
        once = false;
        t.edit('more', { label: 'second' });
      },
    };
    await t.start();
    await t.engine.cycle();
    s.now += 1000;
    t.edit('more', { label: 'first' });
    await t.engine.cycle();
    expect(s.value('home', 'button:more')).toMatchObject({ label: 'second' });
    expect(t.button('more')!.label).toBe('second');
  });

  it('retries an unanswered push with the same batch, so nothing is applied twice', async () => {
    const s = seeded();
    const t = new Tablet(s, A);
    let fail = true;
    t.hooks = { failPush: () => (fail ? new SyncError('offline') : null) };
    await t.start();
    await t.engine.cycle();
    s.now += 1000;
    t.edit('more', { label: 'kept' });
    await expect(t.engine.cycle()).rejects.toThrow();
    expect(t.engine.pendingCount).toBe(1);
    const seq = s.seq;
    fail = false;
    t.vocabs.set(t.vocab.id, structuredClone(t.vocab));
    await t.start();
    await t.engine.cycle();
    expect(s.seq).toBe(seq);
    expect(s.batches.size).toBe(1);
    expect(t.engine.pendingCount).toBe(0);
    expect(t.button('more')!.label).toBe('kept');
  });

  it('syncs deleted and added buttons and pages', async () => {
    const s = seeded();
    const a = await new Tablet(s, A).start();
    const b = await new Tablet(s, B).start();
    await a.engine.cycle();
    await b.engine.cycle();
    s.now += 1000;
    a.editPage('home', (p) => ({ ...p, buttons: p.buttons.filter((x) => x.id !== 'more') }));
    a.vocabs.set(a.vocab.id, {
      ...a.vocab,
      pages: [...a.vocab.pages.filter((p) => p.id !== 'food'), { id: 'page with spaces', name: 'New', rows: 2, cols: 2, buttons: [] }],
    });
    await a.engine.cycle();
    await b.engine.cycle();
    expect(b.button('more')).toBeUndefined();
    expect(b.vocab.pages.map((p) => p.id).sort()).toEqual(['home', 'page with spaces']);
  });

  it('rebuilds instead of deleting everything when the boards were removed from this tablet', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    t.vocabs.clear();
    s.now += 1000;
    await t.engine.cycle();
    expect(s.pushes).toBe(0);
    expect(t.vocab.pages).toHaveLength(2);
  });

  it('puts back edits to locked boards', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    s.now += 1000;
    t.edit('apple', { label: 'changed' }, 'food');
    await t.engine.captureEdits();
    s.boardLocks.set('food', 1);
    await t.engine.cycle();
    expect(s.pushes).toBe(0);
    expect(t.engine.isLocked('food')).toBe(true);
    expect(t.engine.isLocked('home')).toBe(false);
    expect(t.button('apple', 'food')!.label).toBe('apple');
    expect(s.value('food', 'button:apple')).toMatchObject({ label: 'apple' });
    s.boardLocks.set('food', 0);
    await t.engine.cycle();
    expect(t.engine.isLocked('food')).toBe(false);
    t.edit('apple', { label: 'now ok' }, 'food');
    await t.engine.cycle();
    expect(s.value('food', 'button:apple')).toMatchObject({ label: 'now ok' });
  });

  it('works when the tablet clock is an hour wrong either way', async () => {
    for (const offset of [3_600_000, -3_600_000]) {
      const s = seeded();
      const t = new Tablet(s, A);
      t.clockOffset = offset;
      await t.start();
      await t.engine.cycle();
      s.now += 1000;
      t.edit('more', { label: 'clock ok' });
      await t.engine.cycle();
      expect(s.value('home', 'button:more')).toMatchObject({ label: 'clock ok' });
      expect(t.engine.pendingCount).toBe(0);
    }
  });

  it('starts over when the server forgot old deletions', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    s.elements.delete('food|button:apple');
    s.elements.delete('food|meta');
    s.elements.delete('food|grid');
    for (const e of s.elements.values()) e.seq += 100;
    s.seq += 100;
    s.reset = 'cursor_expired';
    await t.engine.cycle();
    expect(t.vocab.pages.map((p) => p.id)).toEqual(['home']);
    expect(s.pushes).toBe(0);
  });

  it('keeps offline edits when the server starts the tablet over', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    s.now += 1000;
    t.edit('more', { label: 'made offline' });
    for (const e of s.elements.values()) e.seq += 100;
    s.seq += 100;
    s.reset = 'cursor_expired';
    await t.engine.cycle();
    expect(s.value('home', 'button:more')).toMatchObject({ label: 'made offline' });
    expect(t.engine.pendingCount).toBe(0);
  });

  it('reports a reassignment without touching the boards', async () => {
    const s = seeded();
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    const before = t.vocab;
    s.reset = 'reassigned';
    expect(await t.engine.cycle()).toBe('reassigned');
    expect(t.vocab).toBe(before);
  });

  it('shares custom pictures between tablets and keeps pictures it cannot share', async () => {
    const s = seeded();
    const a = await new Tablet(s, A).start();
    const b = await new Tablet(s, B).start();
    await a.engine.cycle();
    await b.engine.cycle();
    s.now += 1000;
    a.assets.set('photo', { id: 'photo', vocabId: a.vocab.id, kind: 'image', mime: 'image/jpeg', data: new Uint8Array([7]) });
    a.assets.set('vector', { id: 'vector', vocabId: a.vocab.id, kind: 'image', mime: 'image/svg+xml', data: new Uint8Array([9]) });
    a.edit('more', { image: 'img:photo' });
    a.edit('want', { image: 'img:vector' });
    await a.engine.cycle();
    expect(s.blobs.size).toBe(1);
    await b.engine.cycle();
    const ref = b.button('more')!.image!;
    expect(b.assets.get(ref.slice(4))!.data).toEqual(new Uint8Array([7]));
    s.staff('home', 'button:new', { label: 'new', row: 3, col: 3 }, s.now + 1000);
    await a.engine.cycle();
    expect(a.button('want')!.image).toBe('img:vector');
    expect(a.button('new')).toBeDefined();
    const pushes = s.pushes;
    await a.engine.cycle();
    await b.engine.cycle();
    expect(s.pushes).toBe(pushes);
  });

  it('shows one button when two claim a cell, without deleting the other', async () => {
    const s = seeded();
    s.staff('home', 'button:clash', { label: 'clash', row: 0, col: 1 }, T0 + 5);
    const t = await new Tablet(s, A).start();
    await t.engine.cycle();
    expect(t.button('clash')).toBeDefined();
    expect(t.button('more')).toBeUndefined();
    s.now += 1000;
    t.edit('want', { label: 'edited' });
    await t.engine.cycle();
    expect(s.value('home', 'button:more')).toMatchObject({ label: 'more' });
    s.staff('home', 'button:clash', { label: 'clash', row: 3, col: 3 }, s.now + 5);
    await t.engine.cycle();
    expect(t.button('more')).toBeDefined();
  });

  it('gets past a change the server keeps refusing', async () => {
    const s = seeded();
    const t = new Tablet(s, A);
    t.hooks = { failPush: (ops) => (ops.some((o) => o.key === 'button:more') ? new SyncError('protocol') : null) };
    await t.start();
    await t.engine.cycle();
    s.now += 1000;
    t.edit('more', { label: 'one' });
    t.edit('want', { label: 'two' });
    t.add({ id: 'third', label: 'three', row: 3, col: 0 });
    for (let i = 0; i < 6; i++) await t.engine.cycle().catch(() => undefined);
    expect(s.value('home', 'button:third')).toMatchObject({ label: 'three' });
    expect(t.button('more')!.label).toBe('one');
    expect(s.value('home', 'button:want')).toMatchObject({ label: 'two' });
    expect(t.engine.pendingCount).toBe(0);
  });
});
