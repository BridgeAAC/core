import { beforeEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return import('../src/store/secure');
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('PIN and passcode protection', () => {
  beforeEach(() => localStorage.clear());

  it('keeps a lockout after the app reloads', async () => {
    let s = await load();
    for (let i = 0; i < 5; i++) s.recordFailedAttempt('pin');
    expect(s.lockoutSeconds('pin')).toBeGreaterThan(0);

    s = await load();
    expect(s.lockoutSeconds('pin')).toBeGreaterThan(0);

    s.clearFailedAttempts('pin');
    s = await load();
    expect(s.lockoutSeconds('pin')).toBe(0);
  });

  it('does not unlock with the stored hash of an old PIN', async () => {
    const s = await load();
    const stored = await sha256Hex('2468');
    expect(await s.verifySecret('2468', stored)).toBe(true);
    expect(await s.verifySecret(stored, stored)).toBe(false);
    expect(await s.verifySecret('1357', stored)).toBe(false);
  });

  it('upgrades old and weaker PIN hashes', async () => {
    const s = await load();
    const current = await s.hashSecret('2468');
    expect(await s.verifySecret('2468', current)).toBe(true);
    expect(s.secretNeedsRehash(current)).toBe(false);
    expect(s.secretNeedsRehash(current.replace(`$${s.PBKDF2_ITERATIONS}$`, '$100000$'))).toBe(true);
    expect(s.secretNeedsRehash(await sha256Hex('2468'))).toBe(true);
    expect(s.secretNeedsRehash('')).toBe(false);
  });

  it('hashes new PINs with PBKDF2-HMAC-SHA-512 and upgrades SHA-256 ones', async () => {
    const s = await load();
    const current = await s.hashSecret('2468');
    expect(current.startsWith(`pbkdf2-sha512$${s.PBKDF2_ITERATIONS}$`)).toBe(true);
    expect(atob(current.split('$')[3]).length).toBe(64);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('2468'), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 1000 }, base, 256);
    const legacy = `pbkdf2-sha256$1000$${s.bytesToB64(salt)}$${s.bytesToB64(new Uint8Array(bits))}`;
    expect(await s.verifySecret('2468', legacy)).toBe(true);
    expect(await s.verifySecret('1357', legacy)).toBe(false);
    expect(s.secretNeedsRehash(legacy)).toBe(true);
  });

  it('encrypts notes with a SHA-512 key and still opens older ones', async () => {
    const s = await load();
    const fresh = await s.deriveEncryptionKey('correct horse');
    const env = await s.encryptJson(['note'], fresh);
    expect(env).toMatchObject({ v: 2, alg: 'AES-GCM', kdf: 'PBKDF2-SHA512', iter: s.PBKDF2_ITERATIONS });
    expect(s.isEncryptedEnvelope(env)).toBe(true);
    expect((await s.decryptJsonWithPasscode<string[]>(env, 'correct horse'))?.value).toEqual(['note']);
    expect(await s.decryptJsonWithPasscode(env, 'wrong')).toBeNull();

    const old = await s.deriveEncryptionKey('correct horse', undefined, 1000, 'PBKDF2-SHA256');
    const oldEnv = await s.encryptJson(['old note'], old);
    expect(oldEnv).toMatchObject({ v: 1, kdf: 'PBKDF2-SHA256' });
    const opened = await s.decryptJsonWithPasscode<string[]>(oldEnv, 'correct horse');
    expect(opened?.value).toEqual(['old note']);
    expect(s.keyNeedsUpgrade(opened!.dk)).toBe(true);
    expect(s.keyNeedsUpgrade(fresh)).toBe(false);
  });

  it('makes IDs from the secure random source', async () => {
    const s = await load();
    const spy = vi.spyOn(Math, 'random');
    expect(s.randomUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const tokens = new Set(Array.from({ length: 200 }, () => s.randomToken(12)));
    expect(tokens.size).toBe(200);
    for (const tok of tokens) expect(tok).toMatch(/^[0-9a-z]{12}$/);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
