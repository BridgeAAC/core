import { t } from '../i18n/t';
export const PBKDF2_ITERATIONS = 210_000;
const MAX_ITERATIONS = 2_000_000;

function iterationsInRange(n: unknown): n is number {
  return Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_ITERATIONS;
}
export const KDF = 'PBKDF2-SHA512';
const HASH_PREFIX = 'pbkdf2-sha512';
const LEGACY_HASH_PREFIX = 'pbkdf2-sha256';

type KdfHash = 'SHA-512' | 'SHA-256';
export type KdfName = 'PBKDF2-SHA512' | 'PBKDF2-SHA256';

function hashOf(kdf: KdfName): KdfHash {
  return kdf === 'PBKDF2-SHA256' ? 'SHA-256' : 'SHA-512';
}

function subtle(): SubtleCrypto | undefined {
  try {
    return typeof crypto !== 'undefined' && crypto.subtle ? crypto.subtle : undefined;
  } catch {
    return undefined;
  }
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  crypto.getRandomValues(out);
  return out;
}

export function randomUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function randomToken(length = 12): string {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  let out = '';
  while (out.length < length) {
    for (const x of randomBytes(length * 2)) {
      if (x < 252 && out.length < length) out += alphabet[x % 36];
    }
  }
  return out;
}

export function bytesToB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function pbkdf2Bits(
  secret: string,
  salt: Uint8Array,
  iterations: number,
  hash: KdfHash = 'SHA-512',
): Promise<Uint8Array> {
  const sc = subtle();
  if (!sc) throw new Error(t("Web Crypto is unavailable in this browser."));
  const base = await sc.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await sc.deriveBits(
    { name: 'PBKDF2', hash, salt: salt as BufferSource, iterations },
    base,
    hash === 'SHA-512' ? 512 : 256,
  );
  return new Uint8Array(bits);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function isHashedSecret(stored: string | undefined | null): boolean {
  return (
    typeof stored === 'string' &&
    (stored.startsWith(HASH_PREFIX + '$') || stored.startsWith(LEGACY_HASH_PREFIX + '$'))
  );
}

export function secretNeedsRehash(stored: string | undefined | null): boolean {
  if (!stored) return false;
  if (!stored.startsWith(HASH_PREFIX + '$')) return true;
  return Number(stored.split('$')[1]) < PBKDF2_ITERATIONS;
}

export async function hashSecret(secret: string): Promise<string> {
  if (!secret) return '';
  const salt = randomBytes(16);
  const hash = await pbkdf2Bits(secret, salt, PBKDF2_ITERATIONS);
  return `${HASH_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToB64(salt)}$${bytesToB64(hash)}`;
}

async function legacySha256Hex(secret: string): Promise<string> {
  const sc = subtle();
  if (!sc) return '';
  const buf = await sc.digest('SHA-256', new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifySecret(entered: string, stored: string | undefined | null): Promise<boolean> {
  if (!stored) return false;
  if (isHashedSecret(stored)) {
    const parts = stored.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    if (!iterationsInRange(iterations)) return false;
    try {
      const salt = b64ToBytes(parts[2]);
      const expected = b64ToBytes(parts[3]);
      const hash: KdfHash = parts[0] === LEGACY_HASH_PREFIX ? 'SHA-256' : 'SHA-512';
      const actual = await pbkdf2Bits(entered, salt, iterations, hash);
      return constantTimeEqual(actual, expected);
    } catch {
      return false;
    }
  }
  if (/^[0-9a-f]{64}$/.test(stored)) {
    try {
      const actual = await legacySha256Hex(entered);
      return constantTimeEqual(new TextEncoder().encode(actual), new TextEncoder().encode(stored));
    } catch {
      return false;
    }
  }
  return constantTimeEqual(new TextEncoder().encode(entered), new TextEncoder().encode(stored));
}

export interface EncryptedEnvelope {
  v: 1 | 2;
  alg: 'AES-GCM';
  kdf: KdfName;
  iter: number;
  salt: string;
  iv: string;
  ct: string;
}

export function isEncryptedEnvelope(x: unknown): x is EncryptedEnvelope {
  return (
    !!x &&
    typeof x === 'object' &&
    ((x as EncryptedEnvelope).v === 1 || (x as EncryptedEnvelope).v === 2) &&
    (x as EncryptedEnvelope).alg === 'AES-GCM' &&
    typeof (x as EncryptedEnvelope).ct === 'string'
  );
}

export interface DerivedKey {
  key: CryptoKey;
  salt: Uint8Array;
  iter: number;
  kdf: KdfName;
}

export function keyNeedsUpgrade(dk: DerivedKey): boolean {
  return dk.kdf !== KDF || dk.iter < PBKDF2_ITERATIONS;
}

export async function deriveEncryptionKey(
  passcode: string,
  salt: Uint8Array = randomBytes(16),
  iter = PBKDF2_ITERATIONS,
  kdf: KdfName = KDF,
): Promise<DerivedKey> {
  const sc = subtle();
  if (!sc) throw new Error(t("Web Crypto is unavailable in this browser."));
  const base = await sc.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const key = await sc.deriveKey(
    { name: 'PBKDF2', hash: hashOf(kdf), salt: salt as BufferSource, iterations: iter },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  return { key, salt, iter, kdf };
}

export async function encryptJson(value: unknown, dk: DerivedKey): Promise<EncryptedEnvelope> {
  const sc = subtle();
  if (!sc) throw new Error(t("Web Crypto is unavailable in this browser."));
  const iv = randomBytes(12);
  const pt = new TextEncoder().encode(JSON.stringify(value));
  const ct = await sc.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, dk.key, pt);
  return {
    v: dk.kdf === KDF ? 2 : 1,
    alg: 'AES-GCM',
    kdf: dk.kdf,
    iter: dk.iter,
    salt: bytesToB64(dk.salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(ct)),
  };
}

export async function decryptJsonWithPasscode<T>(
  env: EncryptedEnvelope,
  passcode: string,
): Promise<{ value: T; dk: DerivedKey } | null> {
  const sc = subtle();
  if (!sc) return null;
  try {
    const kdf: KdfName = env.v === 1 || env.kdf === 'PBKDF2-SHA256' ? 'PBKDF2-SHA256' : KDF;
    if (!iterationsInRange(env.iter)) return null;
    const salt = b64ToBytes(env.salt);
    const iv = b64ToBytes(env.iv);
    if (salt.length !== 16 || iv.length !== 12) return null;
    const dk = await deriveEncryptionKey(passcode, salt, env.iter, kdf);
    const pt = await sc.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      dk.key,
      b64ToBytes(env.ct) as BufferSource,
    );
    return { value: JSON.parse(new TextDecoder().decode(pt)) as T, dk };
  } catch {
    return null;
  }
}

interface Attempts {
  count: number;
  until: number;
}

const failedAttempts = new Map<string, Attempts>();
const ATTEMPTS_PREFIX = 'bridgeaac.attempts.';

function readAttempts(key: string): Attempts | undefined {
  let stored: string | null;
  try {
    stored = localStorage.getItem(ATTEMPTS_PREFIX + key);
  } catch {
    return failedAttempts.get(key);
  }
  try {
    const raw = JSON.parse(stored ?? 'null') as Partial<Attempts> | null;
    if (raw && Number.isFinite(raw.count) && Number.isFinite(raw.until)) {
      const f = { count: Number(raw.count), until: Number(raw.until) };
      failedAttempts.set(key, f);
      return f;
    }
  } catch {}
  failedAttempts.delete(key);
  return undefined;
}

function writeAttempts(key: string, f: Attempts | undefined): void {
  if (f) failedAttempts.set(key, f);
  else failedAttempts.delete(key);
  try {
    if (f) localStorage.setItem(ATTEMPTS_PREFIX + key, JSON.stringify(f));
    else localStorage.removeItem(ATTEMPTS_PREFIX + key);
  } catch {}
}

export function lockoutSeconds(key: string): number {
  const f = readAttempts(key);
  if (!f) return 0;
  const left = Math.min(f.until, Date.now() + 3_600_000) - Date.now();
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

export function recordFailedAttempt(key: string): number {
  const f = { ...(readAttempts(key) ?? { count: 0, until: 0 }) };
  f.count++;
  if (f.count >= 5) {
    f.until = Date.now() + Math.min(900, 30 * 2 ** (f.count - 5)) * 1000;
  }
  writeAttempts(key, f);
  return lockoutSeconds(key);
}

export function clearFailedAttempts(key: string): void {
  writeAttempts(key, undefined);
}
