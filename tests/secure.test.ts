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
    expect(s.secretNeedsRehash(current.replace(`$${s.PBKDF2_ITERATIONS}$`, '$310000$'))).toBe(true);
    expect(s.secretNeedsRehash(await sha256Hex('2468'))).toBe(true);
    expect(s.secretNeedsRehash('')).toBe(false);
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
