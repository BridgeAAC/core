import type { AssetBlob, Page, Vocabulary } from '../model';
import { randomUuid } from './crypto';
import { decodeId, diffElements, elementsToPage, encodeId, pageToElements, type AssetRef, type ElementMap } from './boards';
import {
  HLC_MAX_DRIFT_MS,
  HybridLogicalClock,
  SyncError,
  decodeHlc,
  type BoardMetaValue,
  type BoardSetManifest,
  type ButtonValue,
  type DeviceId,
  type ElementKey,
  type ElementOp,
  type ElementValue,
  type ImageValue,
  type PullResponse,
  type PushResponse,
  type RemoteSyncAdapter,
} from './RemoteSyncAdapter';

interface StoredElement {
  hlc: string;
  value: ElementValue;
}

export interface BoardSyncState {
  board_set: string;
  vocab_id: string;
  ready: boolean;
  cursor: string | null;
  hlc: string | null;
  skew_ms: number;
  elements: Record<string, Record<string, StoredElement>>;
  pending: Record<string, ElementOp>;
  inflight: { batch_id: string; ops: ElementOp[] } | null;
  set_locked: boolean;
  board_locks: Record<string, boolean>;
  manifest: BoardSetManifest | null;
  hashes: Record<string, AssetRef | null>;
  uploads: string[];
  last_sync_at: number | null;
}

export interface BoardSyncStore {
  load(): Promise<BoardSyncState | undefined>;
  save(state: BoardSyncState): Promise<void>;
  clear(): Promise<void>;
}

export interface BoardSyncHost {
  load(vocabId: string): Promise<Vocabulary | undefined>;
  current(vocabId: string): Vocabulary | undefined;
  apply(vocab: Vocabulary, created: boolean): Promise<void> | void;
  getAsset(id: string): Promise<AssetBlob | undefined>;
  putAsset(asset: AssetBlob): Promise<void>;
  cleanImage(asset: AssetBlob): Promise<{ bytes: Uint8Array; mime: string; sha256: string } | null>;
}

export interface BoardSyncOptions {
  adapter: Pick<RemoteSyncAdapter, 'push' | 'pull' | 'putBlob' | 'getBlob'>;
  deviceId: DeviceId;
  boardSet: string;
  store: BoardSyncStore;
  host: BoardSyncHost;
  now?: () => number;
}

export type CycleOutcome = 'ok' | 'reassigned';

const PUSH_OPS = 400;
const PUSH_BYTES = 3_000_000;
const MAX_PULL_PAGES = 2_000;
const MIN_SKEW_MS = 30_000;
const SYNC_ASSET_RE = /:sync:([0-9a-f]{64})$/;

export function districtVocabId(boardSet: string): string {
  return `district-${boardSet}`;
}

export function freshState(boardSet: string): BoardSyncState {
  return {
    board_set: boardSet,
    vocab_id: districtVocabId(boardSet),
    ready: false,
    cursor: null,
    hlc: null,
    skew_ms: 0,
    elements: {},
    pending: {},
    inflight: null,
    set_locked: false,
    board_locks: {},
    manifest: null,
    hashes: {},
    uploads: [],
    last_sync_at: null,
  };
}

const opKey = (board: string, key: string) => `${board}|${key}`;

function imageRefs(page: Page): string[] {
  const out: string[] = [];
  if (page.scene?.image.startsWith('img:')) out.push(page.scene.image.slice(4));
  for (const b of page.buttons) {
    if (b.image?.startsWith('img:')) out.push(b.image.slice(4));
    for (const v of Object.values(b.variants ?? {})) if (v?.image?.startsWith('img:')) out.push(v.image.slice(4));
  }
  return out;
}

function keepUnknownFields(prev: ElementValue | undefined, key: ElementKey, value: ElementValue): ElementValue {
  if (!prev) return value;
  if (key === 'meta') {
    const p = prev as BoardMetaValue;
    const v = value as BoardMetaValue;
    const ext = { ...p.ext, ...v.ext };
    return {
      ...(p.locale ? { locale: p.locale } : {}),
      ...(p.description_html ? { description_html: p.description_html } : {}),
      ...v,
      ...(Object.keys(ext).length ? { ext } : {}),
    };
  }
  if (key.startsWith('button:')) {
    const v = value as ButtonValue;
    return { ...v, ext: { ...(prev as ButtonValue).ext, ...v.ext } };
  }
  if (key.startsWith('image:')) {
    const p = prev as ImageValue;
    const v = value as ImageValue;
    if (p.sha256 === v.sha256 && p.url === v.url) return { ...p, ...v } as ImageValue;
  }
  return value;
}

export function winningButtons(elements: Map<ElementKey, StoredElement>): ElementMap {
  const out: ElementMap = new Map();
  const buttons: Array<[ElementKey, StoredElement]> = [];
  for (const [key, el] of elements) {
    if (key.startsWith('button:')) buttons.push([key, el]);
    else out.set(key, el.value);
  }
  buttons.sort((a, b) => (a[1].hlc < b[1].hlc ? 1 : a[1].hlc > b[1].hlc ? -1 : a[0] < b[0] ? -1 : 1));
  const taken = new Set<string>();
  const kept = new Map<ElementKey, ButtonValue>();
  const cellsOf = (v: ButtonValue): string[] => {
    const cells: string[] = [];
    for (let r = v.row; r < v.row + (v.row_span ?? 1); r++) {
      for (let c = v.col; c < v.col + (v.col_span ?? 1); c++) cells.push(`${r},${c}`);
    }
    return cells;
  };
  for (const [key, el] of buttons) {
    const v = el.value as ButtonValue;
    if (taken.has(`${v.row},${v.col}`)) continue;
    const cells = cellsOf(v);
    const fits = cells.every((c) => !taken.has(c));
    const placed = fits ? v : { ...v, row_span: 1, col_span: 1 };
    for (const c of fits ? cells : [`${v.row},${v.col}`]) taken.add(c);
    kept.set(key, placed);
  }
  for (const key of elements.keys()) {
    const v = kept.get(key);
    if (v) out.set(key, v);
  }
  return out;
}

export class BoardSyncEngine {
  private clock!: HybridLogicalClock;
  private state!: BoardSyncState;
  private captured = new Map<string, Page>();
  private have = new Set<string>();
  private running: Promise<CycleOutcome> | null = null;
  private stopped = false;
  private batchLimit = PUSH_OPS;
  private readonly now: () => number;

  constructor(private readonly opts: BoardSyncOptions) {
    this.now = opts.now ?? Date.now;
  }

  async init(): Promise<void> {
    const saved = await this.opts.store.load();
    this.state = saved && saved.board_set === this.opts.boardSet ? saved : freshState(this.opts.boardSet);
    this.resetClock(this.state.hlc);
  }

  get vocabId(): string {
    return this.state.vocab_id;
  }

  get pendingCount(): number {
    return Object.keys(this.state.pending).length + (this.state.inflight?.ops.length ?? 0);
  }

  get lastSyncAt(): number | null {
    return this.state.last_sync_at;
  }

  isLocked(pageId?: string): boolean {
    if (this.state.set_locked) return true;
    if (pageId === undefined) return false;
    try {
      return this.state.board_locks[encodeId(pageId)] === true;
    } catch {
      return false;
    }
  }

  stop(): void {
    this.stopped = true;
  }

  cycle(): Promise<CycleOutcome> {
    if (!this.running) {
      this.running = this.runCycle().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  async captureEdits(): Promise<void> {
    if (!this.state.ready || this.stopped) return;
    const v = await this.currentVocab();
    if (!v) return;
    await this.hashImages(v);
    if (this.captureNow(this.opts.host.current(v.id) ?? v)) await this.persist();
  }

  private async runCycle(): Promise<CycleOutcome> {
    await this.captureEdits();
    const pulled = await this.fetchAll();
    if (this.stopped) return 'ok';
    if (pulled === 'reassigned') return 'reassigned';
    await this.applyPulled(pulled);
    await this.uploadImages();
    await this.pushAll();
    this.state.last_sync_at = this.now();
    await this.persist();
    await this.downloadImages();
    return 'ok';
  }

  private resetClock(last: string | null): void {
    this.clock = new HybridLogicalClock(this.opts.deviceId, last, () => this.now() + this.state.skew_ms);
  }

  private observe(serverHlc: string): void {
    const skew = decodeHlc(serverHlc).wall - this.now();
    this.state.skew_ms = Math.abs(skew) >= MIN_SKEW_MS ? skew : 0;
    try {
      this.clock.receive(serverHlc);
    } catch {
      this.resetClock(null);
    }
    if (decodeHlc(this.clock.current()).wall - (this.now() + this.state.skew_ms) > HLC_MAX_DRIFT_MS) this.resetClock(null);
  }

  private async persist(): Promise<void> {
    if (this.stopped) return;
    this.state.hlc = this.clock.current();
    await this.opts.store.save(this.state);
  }

  private async currentVocab(): Promise<Vocabulary | undefined> {
    return this.opts.host.current(this.state.vocab_id) ?? (await this.opts.host.load(this.state.vocab_id));
  }

  private assetHash = (id: string): AssetRef | undefined => {
    const known = this.state.hashes[id];
    if (known) return known;
    const m = SYNC_ASSET_RE.exec(id);
    return m ? { sha256: m[1]!, mime: 'image/png' } : undefined;
  };

  private assetIdForHash = (sha256: string): string => `${this.state.vocab_id}:sync:${sha256}`;

  private effective(board: string): Map<ElementKey, StoredElement> {
    const out = new Map<ElementKey, StoredElement>();
    for (const [key, el] of Object.entries(this.state.elements[board] ?? {})) out.set(key as ElementKey, el);
    const overlay = (op: ElementOp) => {
      if (op.board !== board) return;
      if (op.value === null) out.delete(op.key);
      else out.set(op.key, { hlc: op.hlc, value: op.value });
    };
    for (const op of this.state.inflight?.ops ?? []) overlay(op);
    for (const op of Object.values(this.state.pending)) overlay(op);
    return out;
  }

  private buildPage(board: string, previous: Page | undefined): Page | null {
    const page = elementsToPage(board, winningButtons(this.effective(board)), { assetIdForHash: this.assetIdForHash }, previous);
    if (!page || !previous) return page;
    const before = new Map(previous.buttons.map((b) => [b.id, b]));
    for (const b of page.buttons) {
      const old = before.get(b.id)?.image;
      if (!b.image && old?.startsWith('img:') && !this.assetHash(old.slice(4))) b.image = old;
    }
    return page;
  }

  private liveBoards(): string[] {
    const names = new Set(Object.keys(this.state.elements));
    for (const op of this.state.inflight?.ops ?? []) names.add(op.board);
    for (const op of Object.values(this.state.pending)) names.add(op.board);
    return [...names].filter((b) => this.effective(b).has('meta')).sort();
  }

  private async hashImages(v: Vocabulary): Promise<void> {
    for (const page of v.pages) {
      if (this.captured.get(page.id) === page) continue;
      for (const id of imageRefs(page)) {
        if (id in this.state.hashes || SYNC_ASSET_RE.test(id)) continue;
        const asset = await this.opts.host.getAsset(id);
        if (!asset) continue;
        const clean = await this.opts.host.cleanImage(asset).catch(() => null);
        if (!clean) {
          this.state.hashes[id] = null;
          continue;
        }
        const syncId = this.assetIdForHash(clean.sha256);
        await this.opts.host.putAsset({ id: syncId, vocabId: this.state.vocab_id, kind: 'image', mime: clean.mime, data: clean.bytes });
        const ref = { sha256: clean.sha256, mime: clean.mime };
        this.state.hashes[id] = ref;
        this.state.hashes[syncId] = ref;
        this.have.add(syncId);
        if (!this.state.uploads.includes(syncId)) this.state.uploads.push(syncId);
      }
    }
  }

  private captureNow(v: Vocabulary): boolean {
    if (!this.state.ready || this.state.set_locked) return false;
    let changed = false;
    const enc = { assetHash: this.assetHash };
    const present = new Set<string>();

    for (const page of v.pages) {
      let board: string;
      try {
        board = encodeId(page.id);
      } catch {
        continue;
      }
      present.add(board);
      if (this.captured.get(page.id) === page) continue;
      if (this.state.board_locks[board]) continue;
      let next: ElementMap;
      let base: ElementMap;
      const eff = this.effective(board);
      try {
        next = pageToElements(page, enc);
        const basePage = this.buildPage(board, page);
        base = basePage ? pageToElements(basePage, enc) : new Map();
      } catch {
        continue;
      }
      const stamp = (key: ElementKey, value: ElementValue | null) => {
        const merged = value === null ? null : keepUnknownFields(eff.get(key)?.value, key, value);
        this.state.pending[opKey(board, key)] = { board, key, hlc: this.clock.tick(), value: merged };
        changed = true;
      };
      const emitted = new Set<ElementKey>();
      for (const { key, value } of diffElements(base, next)) {
        if (value === null && !eff.has(key)) continue;
        emitted.add(key);
        stamp(key, value);
        const imageId = value && key.startsWith('button:') ? (value as ButtonValue).image_id : undefined;
        const imageKey: ElementKey | null = imageId ? `image:${imageId}` : null;
        if (imageKey && !eff.has(imageKey) && !emitted.has(imageKey)) {
          const image = next.get(imageKey);
          if (image) {
            emitted.add(imageKey);
            stamp(imageKey, image);
          }
        }
      }
      this.captured.set(page.id, page);
    }

    for (const board of this.liveBoards()) {
      if (present.has(board) || this.state.board_locks[board]) continue;
      for (const key of this.effective(board).keys()) {
        this.state.pending[opKey(board, key)] = { board, key, hlc: this.clock.tick(), value: null };
        changed = true;
      }
      this.captured.delete(decodeId(board));
    }
    return changed;
  }

  private async fetchAll(): Promise<PullResponse[] | 'reassigned'> {
    const pages: PullResponse[] = [];
    let cursor = this.state.cursor ?? undefined;
    for (let i = 0; i < MAX_PULL_PAGES; i++) {
      const res = await this.opts.adapter.pull({ board_set: this.state.board_set, cursor, limit: 500 });
      if (res.reset === 'reassigned') return 'reassigned';
      pages.push(res);
      cursor = res.cursor;
      if (!res.more) return pages;
    }
    throw new SyncError('protocol', 'The district server sent too many pages.');
  }

  private async applyPulled(pages: PullResponse[]): Promise<void> {
    const before = await this.currentVocab();
    if (before && this.state.ready) await this.hashImages(before);
    const v = this.opts.host.current(this.state.vocab_id) ?? before;
    if (v) this.captureNow(v);

    const dirty = new Set<string>();
    for (const page of pages) {
      if (page.reset === 'cursor_expired') {
        for (const b of Object.keys(this.state.elements)) dirty.add(b);
        for (const op of Object.values(this.state.pending)) dirty.add(op.board);
        this.state.elements = {};
        for (const op of this.state.inflight?.ops ?? []) this.state.pending[opKey(op.board, op.key)] ??= op;
        this.state.inflight = null;
      }
      for (const el of page.elements) {
        const k = opKey(el.board, el.key);
        const mine = this.state.pending[k];
        if (mine && mine.hlc <= el.hlc) delete this.state.pending[k];
        this.setElement(el.board, el.key, el.hlc, el.value);
        dirty.add(el.board);
      }
      for (const b of page.boards) {
        if (b.locked_by_org) this.state.board_locks[b.board] = true;
        else delete this.state.board_locks[b.board];
      }
      if (page.board_set) {
        this.state.set_locked = page.board_set.locked_by_org;
        this.state.manifest = page.board_set.manifest;
      }
      this.state.cursor = page.cursor;
    }
    const last = pages[pages.length - 1];
    if (last) this.observe(last.server_hlc);
    this.dropLockedEdits(dirty);
    this.state.ready = true;
    await this.rebuild(v, dirty);
    await this.persist();
  }

  private dropLockedEdits(dirty: Set<string>): void {
    for (const [k, op] of Object.entries(this.state.pending)) {
      if (this.state.set_locked || this.state.board_locks[op.board]) {
        delete this.state.pending[k];
        dirty.add(op.board);
      }
    }
  }

  private setElement(board: string, key: string, hlc: string, value: ElementValue | null): void {
    if (value === null) {
      const b = this.state.elements[board];
      if (!b) return;
      delete b[key];
      if (Object.keys(b).length === 0) delete this.state.elements[board];
      return;
    }
    (this.state.elements[board] ??= {})[key] = { hlc, value };
  }

  private rebuild(v: Vocabulary | undefined, dirty: Set<string>): Promise<void> | void {
    const manifest = this.state.manifest;
    const prevPages = new Map((v?.pages ?? []).map((p) => [p.id, p]));
    const live = this.liveBoards();
    const liveIds = new Set(live.map(decodeId));
    const built = new Map<string, Page>();
    for (const board of live) {
      const id = decodeId(board);
      const prev = prevPages.get(id);
      if (prev && !dirty.has(board)) {
        built.set(id, prev);
        continue;
      }
      const page = this.buildPage(board, prev);
      if (!page) continue;
      built.set(id, page);
      this.captured.set(id, page);
    }
    if (built.size === 0) return;

    const unsyncable = (v?.pages ?? []).filter((p) => {
      try {
        encodeId(p.id);
        return false;
      } catch {
        return true;
      }
    });
    const pages: Page[] = [];
    for (const p of v?.pages ?? []) {
      const next = built.get(p.id);
      if (next) pages.push(next);
      else if (unsyncable.includes(p)) pages.push(p);
      else this.captured.delete(p.id);
    }
    for (const [id, page] of built) if (!prevPages.has(id) && liveIds.has(id)) pages.push(page);

    const root = manifest ? decodeId(manifest.root_board) : undefined;
    const homePageId = root && pages.some((p) => p.id === root) ? root : pages.some((p) => p.id === v?.homePageId) ? v!.homePageId : pages[0]!.id;
    const name = manifest?.name || v?.name || 'District boards';
    const locale = manifest?.locale ?? v?.locale;
    const same =
      v && v.homePageId === homePageId && v.name === name && v.locale === locale && v.pages.length === pages.length && v.pages.every((p, i) => p === pages[i]);
    if (same) return;

    const t = this.now();
    const next: Vocabulary = {
      ...(v ?? { id: this.state.vocab_id, source: { kind: 'user' as const }, createdAt: t, schema: 1 as const }),
      name,
      ...(locale ? { locale } : {}),
      homePageId,
      pages,
      updatedAt: t,
    };
    return this.opts.host.apply(next, !v);
  }

  private async uploadImages(): Promise<void> {
    for (const id of [...this.state.uploads]) {
      const ref = this.assetHash(id);
      const asset = ref ? await this.opts.host.getAsset(id) : undefined;
      if (ref && asset) {
        try {
          await this.opts.adapter.putBlob(ref.sha256, asset.data, ref.mime);
        } catch (err) {
          if (!(err instanceof SyncError) || err.code !== 'protocol') throw err;
        }
      }
      this.state.uploads = this.state.uploads.filter((x) => x !== id);
    }
  }

  private nextBatch(): ElementOp[] {
    const ops: ElementOp[] = [];
    let bytes = 0;
    for (const [k, op] of Object.entries(this.state.pending)) {
      const size = JSON.stringify(op).length * 2;
      if (ops.length && (ops.length >= this.batchLimit || bytes + size > PUSH_BYTES)) break;
      ops.push(op);
      bytes += size;
      delete this.state.pending[k];
    }
    return ops;
  }

  private async sendBatch(batch: { batch_id: string; ops: ElementOp[] }): Promise<PushResponse> {
    try {
      return await this.opts.adapter.push({ batch_id: batch.batch_id, board_set: this.state.board_set, ops: batch.ops });
    } catch (err) {
      if (err instanceof SyncError && err.code === 'protocol') {
        this.state.inflight = null;
        if (batch.ops.length === 1) {
          const op = batch.ops[0]!;
          this.setElement(op.board, op.key, op.hlc, op.value);
        } else {
          for (const op of batch.ops) this.state.pending[opKey(op.board, op.key)] ??= op;
          this.batchLimit = Math.max(1, Math.floor(batch.ops.length / 2));
        }
        await this.persist();
      }
      throw err;
    }
  }

  private async pushAll(): Promise<void> {
    let retries = 0;
    while (!this.stopped) {
      if (!this.state.inflight) {
        const ops = this.nextBatch();
        if (!ops.length) return;
        this.state.inflight = { batch_id: randomUuid(), ops };
        await this.persist();
      }
      const batch = this.state.inflight;
      const res = await this.sendBatch(batch);
      this.batchLimit = Math.min(PUSH_OPS, this.batchLimit * 2);
      if (this.stopped) return;

      const v = await this.currentVocab();
      if (v) await this.hashImages(v);
      const latest = this.opts.host.current(this.state.vocab_id) ?? v;
      if (latest) this.captureNow(latest);

      this.state.inflight = null;
      this.observe(res.server_hlc);
      const dirty = new Set<string>();
      batch.ops.forEach((op, i) => {
        const r = res.results[i];
        const k = opKey(op.board, op.key);
        if (!r || r.status === 'applied' || (r.status === 'rejected' && r.reason === 'invalid')) {
          this.setElement(op.board, op.key, op.hlc, op.value);
          return;
        }
        if (r.status === 'rejected' && r.reason === 'clock_drift' && retries < 2) {
          if (!this.state.pending[k]) this.state.pending[k] = { ...op, hlc: this.clock.tick() };
          return;
        }
        const current = r.current;
        this.setElement(op.board, op.key, current?.hlc ?? op.hlc, current?.value ?? null);
        if (current && this.state.pending[k] && this.state.pending[k].hlc <= current.hlc) delete this.state.pending[k];
        dirty.add(op.board);
      });
      if (res.results.some((r) => r.status === 'rejected' && r.reason === 'clock_drift')) retries++;
      if (dirty.size) await this.rebuild(latest, dirty);
      await this.persist();
    }
  }

  private async downloadImages(): Promise<void> {
    const v = await this.currentVocab();
    if (!v) return;
    const mimes = new Map<string, string>();
    for (const board of Object.values(this.state.elements)) {
      for (const [key, el] of Object.entries(board)) {
        const image = el.value as ImageValue;
        if (key.startsWith('image:') && image.sha256) mimes.set(image.sha256, image.content_type);
      }
    }
    let learned = false;
    for (const id of new Set(v.pages.flatMap(imageRefs))) {
      const sha = SYNC_ASSET_RE.exec(id)?.[1];
      if (!sha || this.stopped) continue;
      if (!this.have.has(id)) {
        if (!(await this.opts.host.getAsset(id))) {
          try {
            const blob = await this.opts.adapter.getBlob(sha);
            const mime = mimes.get(sha) ?? blob.contentType;
            await this.opts.host.putAsset({ id, vocabId: v.id, kind: 'image', mime, data: blob.bytes });
          } catch (err) {
            if (err instanceof SyncError && (err.retryable || err.code === 'revoked')) return;
            continue;
          }
        }
        this.have.add(id);
      }
      if (!this.state.hashes[id]) {
        this.state.hashes[id] = { sha256: sha, mime: mimes.get(sha) ?? 'image/png' };
        learned = true;
      }
    }
    if (learned) await this.persist();
  }
}
