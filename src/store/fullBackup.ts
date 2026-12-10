import { strToU8, zipSync, type Zippable } from 'fflate';
import { t } from '../i18n/t';
import { exportBridge, importBridge } from '../io/bridge';
import { BackupError, openBackup, sealBackup } from '../io/secureBackup';
import { safeUnzip } from '../io/util';
import type { AssetBlob, Vocabulary } from '../model';
import { DEFAULT_SETTINGS, sanitizeImportedSettings, settings, type Settings } from '../settings';
import { cleanBoardSetups, loadBoardSetups, mergeBoardSetups, type BoardSetups } from '../boardSetup';
import { deleteVocab, getAssetsForVocab, kvGet, kvSet, listVocabs, loadVocab, putAssets, saveVocab } from './db';

const FORMAT = 'bridgeaac-full-1';
const CODE_KEY = 'backup.code';
const LAST_KEY = 'backup.lastAt';
const LINEAGE_KEY = 'backup.lineage';
const LINEAGE_MAX = 200;

const VALUE_KEYS = ['about_me_profile', 'planner_reward_goal', 'predictor', 'usageLog'] as const;
const ID_LIST_KEYS = ['planner_tasks', 'mood_logs', 'soundboard_custom'] as const;
const TEXT_LIST_KEYS = ['savedMessages', 'history'] as const;
const NOTE_KEYS = ['caregiver_notes', 'caregiver_notes_enc', 'caregiver_passcode', 'caregiver_notes_open'] as const;
const ALL_KEYS: readonly string[] = [...VALUE_KEYS, ...ID_LIST_KEYS, ...TEXT_LIST_KEYS, ...NOTE_KEYS, 'gamified_stars', 'lastVocab'];

type Lineage = Record<string, number[]>;

interface AssetEntry {
  id: string;
  vocabId: string;
  kind: 'image' | 'sound';
  mime: string;
  file: string;
}

interface Manifest {
  format: typeof FORMAT;
  created_at: number;
  app_version: string;
  vocabs: string[];
  assets: AssetEntry[];
  lineage: Lineage;
}

export interface BackupContents {
  createdAt: number;
  vocabs: Vocabulary[];
  assets: AssetBlob[];
  data: Record<string, unknown>;
  settings: Partial<Settings>;
  boardSetups: BoardSetups;
  lineage: Lineage;
}

export type RestoreMode = 'merge' | 'replace';

export interface RestoreResult {
  added: number;
  updated: number;
  keptBoth: number;
  unchanged: number;
}

const isDistrict = (id: string) => id.startsWith('district-');
const isUntouched = (v: Vocabulary) => v.source.kind === 'builtin' && v.createdAt === v.updatedAt;

export async function getRecoveryCode(): Promise<string | null> {
  return (await kvGet<string>(CODE_KEY)) ?? null;
}

export async function setRecoveryCode(code: string): Promise<string> {
  const existing = await getRecoveryCode();
  if (existing) return existing;
  await kvSet(CODE_KEY, code);
  return code;
}

export async function getLastBackupAt(): Promise<number | null> {
  return (await kvGet<number>(LAST_KEY)) ?? null;
}

async function localVocabs(): Promise<Vocabulary[]> {
  const out: Vocabulary[] = [];
  for (const s of await listVocabs()) {
    const v = isDistrict(s.id) ? undefined : await loadVocab(s.id);
    if (v) out.push(v);
  }
  return out;
}

async function getLineage(): Promise<Lineage> {
  return (await kvGet<Lineage>(LINEAGE_KEY)) ?? {};
}

function extend(known: number[] | undefined, ...versions: number[]): number[] {
  return [...new Set([...(known ?? []), ...versions])].slice(-LINEAGE_MAX);
}

export async function createFullBackup(code: string): Promise<{ bytes: Uint8Array; boards: number; lineage: Lineage }> {
  const vocabs = await localVocabs();
  const lineage = await getLineage();
  const files: Zippable = {};
  const manifest: Manifest = {
    format: FORMAT,
    created_at: Date.now(),
    app_version: import.meta.env.VITE_APP_VERSION || '0.0.0',
    vocabs: [],
    assets: [],
    lineage: {},
  };
  for (const [i, v] of vocabs.entries()) {
    const name = `vocabs/${i}.json`;
    files[name] = [strToU8(JSON.stringify(v)), { level: 6 }];
    manifest.vocabs.push(name);
    manifest.lineage[v.id] = extend(lineage[v.id], v.updatedAt);
    for (const a of await getAssetsForVocab(v.id)) {
      const file = `assets/${manifest.assets.length}`;
      files[file] = [a.data, { level: 0 }];
      manifest.assets.push({ id: a.id, vocabId: v.id, kind: a.kind, mime: a.mime, file });
    }
  }
  const data: Record<string, unknown> = {};
  for (const key of ALL_KEYS) {
    const value = await kvGet<unknown>(key);
    if (value !== undefined && value !== null) data[key] = value;
  }
  const { pin: _pin, onboarded: _onboarded, ...safe } = settings.value;
  files['data.json'] = [strToU8(JSON.stringify(data)), { level: 6 }];
  files['settings.json'] = [strToU8(JSON.stringify(safe)), { level: 6 }];
  files['board-setups.json'] = [strToU8(JSON.stringify(loadBoardSetups())), { level: 6 }];
  files['manifest.json'] = [strToU8(JSON.stringify(manifest)), { level: 6 }];
  const bytes = await sealBackup(zipSync(files), code);
  const check = await readFullBackup(bytes, code);
  if (check.vocabs.length !== vocabs.length || check.assets.length !== manifest.assets.length) {
    throw new Error(t("The backup couldn't be checked, so it wasn't saved. Try again."));
  }
  return { bytes, boards: vocabs.length, lineage: manifest.lineage };
}

export async function markBackedUp(saved: Lineage): Promise<void> {
  const lineage = await getLineage();
  for (const [id, versions] of Object.entries(saved)) lineage[id] = extend(lineage[id], ...versions);
  await kvSet(LINEAGE_KEY, lineage);
  await kvSet(LAST_KEY, Date.now());
}

function usableVocab(v: unknown): v is Vocabulary {
  const x = v as Vocabulary | null;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && x.id.length > 0 && !isDistrict(x.id) && Array.isArray(x.pages);
}

export async function readFullBackup(bytes: Uint8Array, code: string): Promise<BackupContents> {
  const plain = await openBackup(bytes, code);
  const bad = () => new BackupError('format', t("This backup file is damaged or incomplete. Try copying it to the device again."));
  try {
    const files = safeUnzip(plain);
    const json = <T>(name: string): T => JSON.parse(new TextDecoder().decode(files[name]!)) as T;
    const manifest = json<Manifest>('manifest.json');
    if (manifest.format !== FORMAT) throw bad();
    const vocabs = manifest.vocabs.map((name) => json<unknown>(name));
    if (!vocabs.every(usableVocab)) throw bad();
    const ids = new Set(vocabs.map((v) => v.id));
    const assets = manifest.assets.map((a): AssetBlob => {
      const data = files[a.file];
      if (!data || !ids.has(a.vocabId) || typeof a.id !== 'string' || (a.kind !== 'image' && a.kind !== 'sound')) throw bad();
      return { id: a.id, vocabId: a.vocabId, kind: a.kind, mime: String(a.mime ?? ''), data };
    });
    const lineage: Lineage = {};
    for (const v of vocabs) {
      const known = Object.prototype.hasOwnProperty.call(manifest.lineage ?? {}, v.id) ? manifest.lineage[v.id] : [];
      lineage[v.id] = extend(Array.isArray(known) ? known.filter((n) => Number.isFinite(n)) : [], v.updatedAt);
    }
    const raw = json<Record<string, unknown>>('data.json');
    const data: Record<string, unknown> = {};
    for (const key of ALL_KEYS) if (Object.prototype.hasOwnProperty.call(raw, key)) data[key] = raw[key];
    for (const key of [...ID_LIST_KEYS, ...TEXT_LIST_KEYS, 'caregiver_notes']) {
      if (data[key] !== undefined && !Array.isArray(data[key])) throw bad();
    }
    return {
      createdAt: Number(manifest.created_at) || 0,
      vocabs,
      assets,
      data,
      settings: sanitizeImportedSettings(json<unknown>('settings.json')),
      boardSetups: files['board-setups.json'] ? cleanBoardSetups(json<unknown>('board-setups.json')) : {},
      lineage,
    };
  } catch (err) {
    throw err instanceof BackupError ? err : bad();
  }
}

async function writeVocab(v: Vocabulary, assets: AssetBlob[]): Promise<void> {
  const stored = await putAssets(assets);
  if (!stored || !(await saveVocab(v))) throw new Error(t("There isn't enough space on this device to restore the backup."));
}

function unionById(local: unknown, incoming: unknown): unknown[] {
  const out = Array.isArray(local) ? [...(local as Array<{ id?: unknown }>)] : [];
  const seen = new Set(out.map((x) => x?.id));
  for (const item of Array.isArray(incoming) ? (incoming as Array<{ id?: unknown }>) : []) {
    if (item && typeof item === 'object' && typeof item.id === 'string' && !seen.has(item.id)) out.push(item);
  }
  return out;
}

function unionText(local: unknown, incoming: unknown, max: number): string[] {
  const all = [...(Array.isArray(local) ? local : []), ...(Array.isArray(incoming) ? incoming : [])];
  return [...new Set(all.filter((x): x is string => typeof x === 'string'))].slice(0, max);
}

async function mergeData(data: Record<string, unknown>): Promise<void> {
  for (const key of TEXT_LIST_KEYS) {
    if (data[key]) await kvSet(key, unionText(await kvGet(key), data[key], key === 'history' ? 60 : 1000));
  }
  for (const key of ID_LIST_KEYS) if (data[key]) await kvSet(key, unionById(await kvGet(key), data[key]));
  for (const key of VALUE_KEYS) {
    if (data[key] !== undefined && (await kvGet(key)) === undefined) await kvSet(key, data[key]);
  }
  const stars = Number(data.gamified_stars);
  if (Number.isFinite(stars)) await kvSet('gamified_stars', Math.max(stars, (await kvGet<number>('gamified_stars')) ?? 0));

  const notes = (await kvGet<unknown[]>('caregiver_notes')) ?? [];
  const locked = Boolean(await kvGet('caregiver_notes_enc')) || Boolean(await kvGet('caregiver_passcode'));
  if (!locked) {
    if (data.caregiver_notes_enc && notes.length === 0) {
      for (const key of NOTE_KEYS) if (data[key] !== undefined) await kvSet(key, data[key]);
    } else if (!data.caregiver_notes_enc && data.caregiver_notes) {
      await kvSet('caregiver_notes', unionById(notes, data.caregiver_notes));
    }
  }
}

async function replaceData(data: Record<string, unknown>): Promise<void> {
  for (const key of ALL_KEYS) await kvSet(key, data[key]);
}

export async function restoreFullBackup(backup: BackupContents, mode: RestoreMode): Promise<RestoreResult> {
  const result: RestoreResult = { added: 0, updated: 0, keptBoth: 0, unchanged: 0 };
  const local = new Map((await localVocabs()).map((v) => [v.id, v]));
  const lineage = await getLineage();
  const assetsOf = (id: string) => backup.assets.filter((a) => a.vocabId === id);
  const take = async (v: Vocabulary) => {
    await writeVocab(v, assetsOf(v.id));
    lineage[v.id] = extend(lineage[v.id], ...backup.lineage[v.id]!);
  };

  for (const v of backup.vocabs) {
    const mine = local.get(v.id);
    if (!mine) {
      await take(v);
      result.added++;
    } else if (mode === 'replace') {
      await take(v);
      result.updated++;
    } else if (mine.updatedAt === v.updatedAt || (lineage[v.id] ?? []).includes(v.updatedAt)) {
      result.unchanged++;
    } else if (backup.lineage[v.id]!.includes(mine.updatedAt)) {
      await take(v);
      result.updated++;
    } else {
      const copy = await importBridge(exportBridge(v, assetsOf(v.id)));
      await writeVocab({ ...copy.vocab, name: t("{0} (from backup)", v.name), source: v.source }, copy.assets);
      lineage[v.id] = extend(lineage[v.id], v.updatedAt);
      result.keptBoth++;
    }
  }
  await kvSet(LINEAGE_KEY, lineage);

  if (mode === 'replace') {
    if (backup.vocabs.length) {
      const keep = new Set(backup.vocabs.map((v) => v.id));
      for (const id of local.keys()) if (!keep.has(id)) await deleteVocab(id);
    }
    await replaceData(backup.data);
    const { pin, onboarded } = settings.value;
    mergeBoardSetups(backup.boardSetups, true);
    settings.value = { ...DEFAULT_SETTINGS, ...backup.settings, pin, onboarded };
  } else {
    mergeBoardSetups(backup.boardSetups, false);
    await mergeData(backup.data);
    const current = local.get((await kvGet<string>('lastVocab')) ?? '');
    const wanted = backup.data.lastVocab;
    if (current && isUntouched(current) && typeof wanted === 'string' && backup.vocabs.some((v) => v.id === wanted)) {
      await kvSet('lastVocab', wanted);
    }
  }
  return result;
}
