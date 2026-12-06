import { strFromU8, unzipSync } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStarterVocabulary } from '../src/data/starter';
import { createRecoveryCode, isSecureBackup, normalizeRecoveryCode, openBackup, sealBackup } from '../src/io/secureBackup';
import type { Vocabulary } from '../src/model';
import { PBKDF2_ITERATIONS, bytesToB64, deriveEncryptionKey } from '../src/store/secure';

const CODE = createRecoveryCode();

describe('recovery code', () => {
  it('is long, readable and forgiving about how it is typed', () => {
    expect(CODE).toMatch(/^([0-9A-HJKMNP-TV-Z]{5}-){4}[0-9A-HJKMNP-TV-Z]{5}$/);
    expect(new Set(Array.from({ length: 200 }, createRecoveryCode)).size).toBe(200);
    expect(normalizeRecoveryCode(` ${CODE.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l')} `)).toBe(CODE);
    expect(normalizeRecoveryCode('')).toBeNull();
    expect(normalizeRecoveryCode(CODE + 'A')).toBeNull();
  });

  it('notices every single wrong character', () => {
    for (let i = 0; i < CODE.length; i++) {
      if (CODE[i] === '-') continue;
      for (const c of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') {
        if (c !== CODE[i]) expect(normalizeRecoveryCode(CODE.slice(0, i) + c + CODE.slice(i + 1))).toBeNull();
      }
    }
  });
});

describe('sealed file', () => {
  it('round-trips, hides its contents and never repeats itself', async () => {
    const plain = new TextEncoder().encode('my name is Sam '.repeat(50));
    const a = await sealBackup(plain, CODE);
    const b = await sealBackup(plain, CODE);
    expect(isSecureBackup(a)).toBe(true);
    expect(Array.from(await openBackup(a, CODE.toLowerCase()))).toEqual(Array.from(plain));
    expect(new TextDecoder('latin1').decode(a)).not.toContain('Sam');
    expect(Array.from(a.slice(150))).not.toEqual(Array.from(b.slice(150)));
  });

  it('refuses another code and any change to any part of the file', async () => {
    const sealed = await sealBackup(new Uint8Array(40), CODE);
    await expect(openBackup(sealed, createRecoveryCode())).rejects.toMatchObject({ reason: 'code' });
    await expect(openBackup(sealed, 'short')).rejects.toMatchObject({ reason: 'code' });
    for (const at of [0, 20, 60, 100, sealed.length - 30, sealed.length - 1]) {
      const bad = sealed.slice();
      bad[at]! ^= 1;
      await expect(openBackup(bad, CODE), `byte ${at}`).rejects.toBeInstanceOf(Error);
    }
    for (const len of [0, 10, 21, 60, sealed.length - 1]) await expect(openBackup(sealed.slice(0, len), CODE)).rejects.toBeInstanceOf(Error);
  });

  it('uses AES-256-GCM with a PBKDF2-HMAC-SHA-512 key', async () => {
    const sealed = await sealBackup(new Uint8Array(4), CODE);
    const text = new TextDecoder('latin1').decode(sealed);
    expect(text).toContain('"v":2');
    expect(text).toContain('"alg":"AES-256-GCM"');
    expect(text).toContain('"kdf":"PBKDF2-SHA512"');
  });

  it('still opens backups made before the SHA-512 change', async () => {
    const plain = new TextEncoder().encode('old backup');
    const dk = await deriveEncryptionKey(normalizeRecoveryCode(CODE)!, undefined, 600_000, 'PBKDF2-SHA256');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const header = { v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iter: dk.iter, salt: bytesToB64(dk.salt), iv: bytesToB64(iv) };
    const magic = new TextEncoder().encode('BRIDGEAAC-BACKUP\n');
    const json = new TextEncoder().encode(JSON.stringify(header));
    const prefix = new Uint8Array(magic.length + 4 + json.length);
    prefix.set(magic);
    new DataView(prefix.buffer).setUint32(magic.length, json.length);
    prefix.set(json, magic.length + 4);
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: prefix }, dk.key, plain));
    const file = new Uint8Array(prefix.length + body.length);
    file.set(prefix);
    file.set(body, prefix.length);
    expect(new TextDecoder().decode(await openBackup(file, CODE))).toBe('old backup');
    const mislabeled = new TextDecoder('latin1').decode(file).replace('"v":1', '"v":2');
    await expect(openBackup(Uint8Array.from(mislabeled, (c) => c.charCodeAt(0)), CODE)).rejects.toMatchObject({ reason: 'format' });
  });

  it('refuses a file that asks for absurd or weak key settings', async () => {
    const sealed = await sealBackup(new Uint8Array(4), CODE);
    const text = new TextDecoder('latin1').decode(sealed);
    for (const iter of ['999999', '000001']) {
      const bytes = Uint8Array.from(text.replace(`"iter":${PBKDF2_ITERATIONS}`, `"iter":${iter}`), (c) => c.charCodeAt(0));
      await expect(openBackup(bytes, CODE)).rejects.toBeInstanceOf(Error);
    }
    const weak = Uint8Array.from(text.replace(`"iter":${PBKDF2_ITERATIONS}`, '"iter":  1000'), (c) => c.charCodeAt(0));
    const t0 = performance.now();
    await expect(openBackup(weak, CODE)).rejects.toMatchObject({ reason: 'format' });
    expect(performance.now() - t0).toBeLessThan(50);
  });
});

class Device {
  private kv = new Map<string, unknown>();
  private vocabs = new Map<string, Vocabulary>();
  private assets = new Map<string, { id: string; vocabId: string }>();
  full = false;
  api!: typeof import('../src/store/fullBackup');
  settings!: typeof import('../src/settings');

  async boot() {
    vi.resetModules();
    localStorage.clear();
    const clone = <T>(x: T): T => (x === undefined ? x : structuredClone(x));
    vi.doMock('../src/store/db', () => ({
      kvGet: async (k: string) => clone(this.kv.get(k)),
      kvSet: async (k: string, v: unknown) => void (v === undefined ? this.kv.delete(k) : this.kv.set(k, clone(v))),
      listVocabs: async () => [...this.vocabs.values()].map((v) => ({ id: v.id })),
      loadVocab: async (id: string) => clone(this.vocabs.get(id)),
      saveVocab: async (v: Vocabulary) => (this.full ? false : (this.vocabs.set(v.id, clone(v)), true)),
      deleteVocab: async (id: string) => void this.vocabs.delete(id),
      getAssetsForVocab: async (id: string) => [...this.assets.values()].filter((a) => a.vocabId === id).map(clone),
      putAssets: async (list: { id: string; vocabId: string }[]) => (list.forEach((a) => this.assets.set(a.id, clone(a))), !this.full),
    }));
    this.api = await import('../src/store/fullBackup');
    this.settings = await import('../src/settings');
    return this;
  }
  set(k: string, v: unknown) {
    this.kv.set(k, v);
  }
  get(k: string) {
    return this.kv.get(k);
  }
  names() {
    return [...this.vocabs.values()].map((v) => v.name).sort();
  }
  board(id: string) {
    return this.vocabs.get(id);
  }
  asset(id: string) {
    return this.assets.get(id);
  }
  put(id: string, name: string, updatedAt: number, extra: Partial<Vocabulary> = {}) {
    this.vocabs.set(id, { ...createStarterVocabulary('en', 42).vocab, id, name, updatedAt, createdAt: 1, ...extra });
  }
  photo(id: string, vocabId: string, byte: number) {
    this.assets.set(id, { id, vocabId, kind: 'image', mime: 'image/png', data: new Uint8Array([byte]) } as never);
  }
  async backup() {
    const { bytes, lineage } = await this.api.createFullBackup(CODE);
    await this.api.markBackedUp(lineage);
    return bytes;
  }
  async restore(bytes: Uint8Array, mode: 'merge' | 'replace' = 'merge') {
    return this.api.restoreFullBackup(await this.api.readFullBackup(bytes, CODE), mode);
  }
}

const pair = async () => [await new Device().boot(), await new Device().boot()] as const;

describe('full backup and restore', () => {
  let a: Device;
  let b: Device;
  beforeEach(async () => {
    [a, b] = await pair();
  });

  it('brings everything to a new device', async () => {
    a.put('core', 'Core', 10);
    a.photo('core:img:1', 'core', 7);
    a.photo('legacy-id', 'core', 8);
    a.set('savedMessages', ['hello']);
    a.set('mood_logs', [{ id: 'm1', moodId: 'happy' }]);
    a.set('about_me_profile', { name: 'Sam' });
    a.set('caregiver_notes_enc', { v: 1, ct: 'x' });
    a.set('caregiver_passcode', 'hash');
    expect(await b.restore(await a.backup())).toEqual({ added: 1, updated: 0, keptBoth: 0, unchanged: 0 });
    expect(b.board('core')!.pages).toEqual(a.board('core')!.pages);
    for (const id of ['core:img:1', 'legacy-id']) {
      const { data, ...rest } = b.asset(id) as never as { data: Uint8Array };
      const { data: want, ...wantRest } = a.asset(id) as never as { data: Uint8Array };
      expect(rest).toEqual(wantRest);
      expect(Array.from(data)).toEqual(Array.from(want));
    }
    for (const k of ['savedMessages', 'mood_logs', 'about_me_profile', 'caregiver_notes_enc', 'caregiver_passcode']) expect(b.get(k)).toEqual(a.get(k));
  });

  it('leaves out the PIN, the recovery code, district boards and district credentials', async () => {
    a.put('core', 'Core', 10);
    a.put('district-123', 'School', 10);
    a.set('sync.enrollment', { secret: 1 });
    a.set('backup.code', CODE);
    a.settings.updateSettings({ pin: 'pbkdf2-sha256$1$a$b', theme: 'dark' });
    const bytes = await a.backup();
    const inside = Object.values(unzipSync(await openBackup(bytes, CODE))).map((f) => strFromU8(f)).join('\n');
    expect(inside).toContain('"theme":"dark"');
    for (const secret of ['pbkdf2-sha256$1$a$b', CODE, 'sync.enrollment', 'district-123']) expect(inside).not.toContain(secret);
    b.settings.updateSettings({ pin: 'pbkdf2-sha256$1$mine$mine' });
    await b.restore(bytes, 'replace');
    expect(b.names()).toEqual(['Core']);
    expect(b.get('sync.enrollment')).toBeUndefined();
    expect(b.get('backup.code')).toBeUndefined();
    expect(b.settings.settings.value).toMatchObject({ pin: 'pbkdf2-sha256$1$mine$mine', theme: 'dark' });
  });

  it('never turns online features on', async () => {
    a.put('core', 'Core', 10);
    a.settings.updateSettings({ onlineSpeech: true });
    await b.restore(await a.backup(), 'replace');
    expect(b.settings.settings.value).toMatchObject({ onlineSpeech: false });
  });

  it('moves edits back and forth between two devices', async () => {
    a.put('core', 'v1', 10);
    await b.restore(await a.backup());
    b.put('core', 'v2', 20);
    expect(await a.restore(await b.backup())).toMatchObject({ updated: 1, keptBoth: 0 });
    a.put('core', 'v3', 30);
    expect(await b.restore(await a.backup())).toMatchObject({ updated: 1, keptBoth: 0 });
    expect(b.names()).toEqual(['v3']);
  });

  it('keeps both when a board changed on both devices, and only once', async () => {
    a.put('core', 'Core', 10);
    await b.restore(await a.backup());
    a.put('core', 'Core A', 20);
    b.put('core', 'Core B', 25);
    await a.backup();
    const fromB = await b.backup();
    expect(await a.restore(fromB)).toMatchObject({ keptBoth: 1, updated: 0 });
    expect(a.names()).toEqual(['Core A', 'Core B (from backup)']);
    expect(await a.restore(fromB)).toMatchObject({ keptBoth: 0, unchanged: 1 });
  });

  it('never goes backwards when an old backup is added', async () => {
    a.put('core', 'old', 10);
    const old = await a.backup();
    a.put('core', 'new', 20);
    expect(await a.restore(old)).toMatchObject({ unchanged: 1, updated: 0 });
    await a.backup();
    expect(await a.restore(old)).toMatchObject({ unchanged: 1 });
    expect(a.names()).toEqual(['new']);
  });

  it('adding never deletes, replacing does', async () => {
    a.put('core', 'Core', 10);
    const bytes = await a.backup();
    b.put('mine', 'Mine', 5);
    b.put('district-9', 'School', 5);
    b.set('savedMessages', ['mine', 'both']);
    a.set('savedMessages', ['both', 'theirs']);
    await b.restore(await a.backup());
    expect(b.names()).toEqual(['Core', 'Mine', 'School']);
    expect(b.get('savedMessages')).toEqual(['mine', 'both', 'theirs']);
    await b.restore(bytes, 'replace');
    expect(b.names()).toEqual(['Core', 'School']);
    expect(b.get('savedMessages')).toBeUndefined();
  });

  it('never overwrites locked caregiver notes', async () => {
    a.put('core', 'Core', 10);
    a.set('caregiver_notes', [{ id: 'n1', text: 'open' }]);
    b.set('caregiver_notes_enc', { ct: 'secret' });
    b.set('caregiver_passcode', 'hash');
    await b.restore(await a.backup());
    expect(b.get('caregiver_notes_enc')).toEqual({ ct: 'secret' });
    expect(b.get('caregiver_notes')).toBeUndefined();
  });

  it('deletes nothing when there is no room for the backup', async () => {
    a.put('core', 'Core', 10);
    b.put('mine', 'Mine', 5);
    b.set('savedMessages', ['mine']);
    b.full = true;
    const bytes = await a.backup();
    await expect(b.restore(bytes, 'replace')).rejects.toThrow(/space/);
    expect(b.names()).toEqual(['Mine']);
    expect(b.get('savedMessages')).toEqual(['mine']);
  });

  it('never replaces a recovery code the person already wrote down', async () => {
    expect(await a.api.setRecoveryCode(CODE)).toBe(CODE);
    expect(await a.api.setRecoveryCode(createRecoveryCode())).toBe(CODE);
    expect(await a.api.getRecoveryCode()).toBe(CODE);
  });

  it('shows a clear message when a backup is opened as a board', async () => {
    a.put('core', 'Core', 10);
    const bytes = await a.backup();
    const { importAnyFile } = await import('../src/io/detect');
    await expect(importAnyFile({ name: 'x.bridgebackup', bytes })).rejects.toThrow(/Encrypted backup/);
  });
});
