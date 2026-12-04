import { signal } from '@preact/signals';
import { t } from '../i18n/t';
import type { Vocabulary } from '../model';
import { applySyncedVocabulary, openVocab, setAfterSave, setEditGuard, toast, vocab } from '../state';
import { forgetAsset } from '../store/assets';
import { getAsset, kvGet, kvSet, loadVocab, putAssets } from '../store/db';
import { sha256Hex } from './crypto';
import { BoardSyncEngine, type BoardSyncHost, type BoardSyncState, type BoardSyncStore } from './engine';
import type { HttpSyncAdapter } from './HttpSyncAdapter';
import { SyncError, type EnrollmentInfo } from './RemoteSyncAdapter';
import { refreshStatus, setSyncHooks, syncStatus } from './runtime';

const KEY = 'sync.boards';
const POLL_MS = 60_000;
const AFTER_EDIT_MS = 2_000;
const RETRY_MAX_MS = 10 * 60_000;
const MAX_IMAGE_PX = 1024;

export const boardSyncState = signal<{ syncing: boolean; pending: number; lastAt: number | null; error: boolean }>({
  syncing: false,
  pending: 0,
  lastAt: null,
  error: false,
});

const store: BoardSyncStore = {
  load: async () => (await kvGet<BoardSyncState | null>(KEY)) ?? undefined,
  save: (s) => kvSet(KEY, s),
  clear: () => kvSet(KEY, null),
};

async function cleanImage(asset: { data: Uint8Array; mime: string }) {
  if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(asset.mime)) return null;
  const bitmap = await createImageBitmap(new Blob([asset.data as BlobPart], { type: asset.mime }));
  try {
    const scale = Math.min(1, MAX_IMAGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const type = asset.mime === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.9));
    if (!blob) return null;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { bytes, mime: blob.type, sha256: await sha256Hex(bytes) };
  } finally {
    bitmap.close();
  }
}

const host: BoardSyncHost = {
  load: (id) => loadVocab(id),
  current: (id) => (vocab.value?.id === id ? vocab.value : undefined),
  apply: async (next: Vocabulary, created: boolean) => {
    await applySyncedVocabulary(next);
    if (!created) return;
    if (followAssignment) {
      followAssignment = false;
      await openVocab(next.id);
      return;
    }
    toast(t('District boards are ready: {0}', next.name), 'success', { label: t('Open'), run: () => void openVocab(next.id) }, 12_000);
  },
  getAsset,
  putAsset: async (asset) => {
    await putAssets([asset]);
    forgetAsset(asset.id);
  },
  cleanImage,
};

let engine: BoardSyncEngine | null = null;
let engineSet: string | null = null;
let adapter: HttpSyncAdapter | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;
let followAssignment = false;
let starting: Promise<void> = Promise.resolve();

function publish(patch: Partial<(typeof boardSyncState)['value']> = {}): void {
  boardSyncState.value = {
    ...boardSyncState.value,
    pending: engine?.pendingCount ?? 0,
    lastAt: engine?.lastSyncAt ?? null,
    ...patch,
  };
}

function schedule(ms: number): void {
  if (timer) clearTimeout(timer);
  timer = engine ? setTimeout(() => void run(), ms) : null;
}

async function run(): Promise<void> {
  timer = null;
  const e = engine;
  const a = adapter;
  if (!e || !a) return;
  publish({ syncing: true });
  try {
    const outcome = await e.cycle();
    if (engine !== e) return;
    failures = 0;
    if (outcome === 'reassigned') {
      await a.refreshAssignment();
      const s = await refreshStatus();
      if (s.state === 'enrolled') {
        const before = engineSet;
        await attach(a, s.info);
        if (engineSet === before) schedule(POLL_MS);
      }
      return;
    }
    publish({ error: false });
    const jitter = 0.8 + Math.random() * 0.4;
    schedule(document.hidden ? POLL_MS * 5 : POLL_MS * jitter);
  } catch (err) {
    if (engine !== e) return;
    failures += 1;
    if (err instanceof SyncError && (err.code === 'revoked' || err.code === 'not_enrolled')) {
      await refreshStatus();
      return;
    }
    const hinted = err instanceof SyncError && err.retryAfterS ? err.retryAfterS * 1000 : 0;
    publish({ error: true });
    schedule(Math.max(hinted, Math.min(RETRY_MAX_MS, 15_000 * 2 ** Math.min(failures - 1, 6))));
  } finally {
    publish({ syncing: false });
  }
}

export function syncBoardsNow(): void {
  if (engine) schedule(0);
}

function attach(a: HttpSyncAdapter, info: EnrollmentInfo): Promise<void> {
  const next = starting.then(async () => {
    adapter = a;
    if (info.board_set === engineSet && engine) return;
    const previous = engine;
    previous?.stop();
    const wasOpen = previous !== null && vocab.value?.id === previous.vocabId;
    engine = null;
    engineSet = info.board_set;
    failures = 0;
    if (timer) clearTimeout(timer);
    timer = null;
    if (!info.board_set) {
      await store.clear();
      publish();
      return;
    }
    const created = new BoardSyncEngine({ adapter: a, deviceId: info.device_id, boardSet: info.board_set, store, host });
    await created.init();
    followAssignment = wasOpen;
    if (wasOpen && (await loadVocab(created.vocabId))) {
      followAssignment = false;
      await openVocab(created.vocabId);
    }
    engine = created;
    publish();
    schedule(0);
  });
  starting = next.catch(() => undefined);
  return next;
}

async function detach(): Promise<void> {
  engine?.stop();
  engine = null;
  engineSet = null;
  adapter = null;
  followAssignment = false;
  if (timer) clearTimeout(timer);
  timer = null;
  await store.clear();
  boardSyncState.value = { syncing: false, pending: 0, lastAt: null, error: false };
}

function guard(prev: Vocabulary, next: Vocabulary): string | null {
  if (!engine || prev.id !== engine.vocabId || syncStatus.value.state !== 'enrolled') return null;
  if (engine.isLocked()) return t('Your district locked these boards, so they can’t be changed on this tablet.');
  const before = new Map(prev.pages.map((p) => [p.id, p]));
  const after = new Map(next.pages.map((p) => [p.id, p]));
  for (const [id, page] of before) {
    if (after.get(id) !== page && engine.isLocked(id)) return t('Your district locked this page, so it can’t be changed on this tablet.');
  }
  return null;
}

export function startBoardSync(): void {
  setEditGuard(guard);
  setAfterSave((v) => {
    if (!engine || v.id !== engine.vocabId) return;
    void engine
      .captureEdits()
      .then(() => {
        publish();
        if (engine?.pendingCount) schedule(Math.max(AFTER_EDIT_MS, failures ? 15_000 : 0));
      })
      .catch(() => undefined);
  });
  setSyncHooks({ enrolled: attach, left: detach, pendingOps: () => engine?.pendingCount ?? 0 });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && failures === 0) syncBoardsNow();
  });
  window.addEventListener('online', () => syncBoardsNow());
}
