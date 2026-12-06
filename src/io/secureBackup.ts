import { t } from '../i18n/t';
import { b64ToBytes, bytesToB64, deriveEncryptionKey, KDF, type KdfName } from '../store/secure';

const MAGIC = new TextEncoder().encode('BRIDGEAAC-BACKUP\n');
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_DATA = 24;
const CODE_LENGTH = CODE_DATA + 1;
const MAX_HEADER = 4096;
const MIN_ITER = 100_000;
const MAX_ITER = 2_000_000;

export const SECURE_BACKUP_EXT = '.bridgebackup';

const VERSION = 2;

interface Header {
  v: 1 | 2;
  alg: 'AES-256-GCM';
  kdf: KdfName;
  iter: number;
  salt: string;
  iv: string;
}

export class BackupError extends Error {
  constructor(
    readonly reason: 'format' | 'code' | 'newer',
    message: string,
  ) {
    super(message);
    this.name = 'BackupError';
  }
}

function checksum(values: number[]): number {
  return values.reduce((sum, v, i) => sum + v * (2 * i + 1), 0) % 32;
}

export function createRecoveryCode(): string {
  const raw = crypto.getRandomValues(new Uint8Array(CODE_DATA));
  const values = Array.from(raw, (b) => b & 31);
  return formatCode([...values, checksum(values)].map((v) => ALPHABET[v]).join(''));
}

function formatCode(plain: string): string {
  return plain.match(/.{1,5}/g)!.join('-');
}

export function normalizeRecoveryCode(input: string): string | null {
  const plain = input.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (plain.length !== CODE_LENGTH) return null;
  const values = [...plain].map((c) => ALPHABET.indexOf(c));
  if (values.some((v) => v < 0) || checksum(values.slice(0, CODE_DATA)) !== values[CODE_DATA]) return null;
  return formatCode(plain);
}

export function isSecureBackup(bytes: Uint8Array): boolean {
  return bytes.length > MAGIC.length && MAGIC.every((b, i) => bytes[i] === b);
}

export async function sealBackup(plain: Uint8Array, code: string): Promise<Uint8Array> {
  const normalized = normalizeRecoveryCode(code);
  if (!normalized) throw new BackupError('code', t("That recovery code isn't right. Check each letter and number."));
  const dk = await deriveEncryptionKey(normalized);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const header: Header = { v: VERSION, alg: 'AES-256-GCM', kdf: KDF, iter: dk.iter, salt: bytesToB64(dk.salt), iv: bytesToB64(iv) };
  const json = new TextEncoder().encode(JSON.stringify(header));
  const prefix = new Uint8Array(MAGIC.length + 4 + json.length);
  prefix.set(MAGIC);
  new DataView(prefix.buffer).setUint32(MAGIC.length, json.length);
  prefix.set(json, MAGIC.length + 4);
  const body = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: prefix as BufferSource }, dk.key, plain as BufferSource),
  );
  const out = new Uint8Array(prefix.length + body.length);
  out.set(prefix);
  out.set(body, prefix.length);
  return out;
}

export async function openBackup(bytes: Uint8Array, code: string): Promise<Uint8Array> {
  const damaged = () => new BackupError('format', t("This backup file is damaged or incomplete. Try copying it to the device again."));
  if (!isSecureBackup(bytes) || bytes.length < MAGIC.length + 4) throw damaged();
  const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(MAGIC.length);
  const end = MAGIC.length + 4 + len;
  if (len > MAX_HEADER || bytes.length < end + 16) throw damaged();
  let h: Header;
  let salt: Uint8Array;
  let iv: Uint8Array;
  try {
    h = JSON.parse(new TextDecoder().decode(bytes.subarray(MAGIC.length + 4, end))) as Header;
    if (typeof h.v === 'number' && h.v > VERSION) {
      throw new BackupError('newer', t("This backup was made by a newer version of BridgeAAC. Update the app, then try again."));
    }
    salt = b64ToBytes(h.salt);
    iv = b64ToBytes(h.iv);
  } catch (err) {
    throw err instanceof BackupError ? err : damaged();
  }
  const kdfOk = (h.v === 1 && h.kdf === 'PBKDF2-SHA256') || (h.v === 2 && h.kdf === KDF);
  if (!kdfOk || h.alg !== 'AES-256-GCM' || salt.length !== 16 || iv.length !== 12) throw damaged();
  if (!Number.isInteger(h.iter) || h.iter < MIN_ITER || h.iter > MAX_ITER) throw damaged();

  const wrong = () => new BackupError('code', t("That recovery code isn't right. Check each letter and number."));
  const normalized = normalizeRecoveryCode(code);
  if (!normalized) throw wrong();
  const dk = await deriveEncryptionKey(normalized, salt, h.iter, h.kdf);
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as BufferSource, additionalData: bytes.subarray(0, end) as BufferSource },
        dk.key,
        bytes.subarray(end) as BufferSource,
      ),
    );
  } catch {
    throw new BackupError('code', t("The backup couldn't be opened. The recovery code is for a different backup, or the file is damaged."));
  }
}
