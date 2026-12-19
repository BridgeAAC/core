import { describe, expect, it } from 'vitest';
import { zlibSync } from 'fflate';
import { decodeImagePayload, MAX_IMAGE_BYTES } from '../src/io/util';
import { safeAssetMime } from '../src/store/assets';
import { decryptJsonWithPasscode, verifySecret, bytesToB64 } from '../src/store/secure';

const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe('imported pictures', () => {
  it('still unpacks a normal compressed picture', () => {
    const png = new Uint8Array(4096);
    png.set(PNG_HEAD);
    const decoded = decodeImagePayload(zlibSync(png), true);
    expect(decoded?.data.length).toBe(png.length);
  });

  it('gives up on a picture that would unpack past the limit', () => {
    const bomb = new Uint8Array(MAX_IMAGE_BYTES + 1024);
    bomb.set(PNG_HEAD);
    const packed = zlibSync(bomb, { level: 9 });
    expect(packed.length).toBeLessThan(200_000);
    expect(decodeImagePayload(packed, true)).toBeNull();
  });
});

describe('stored pictures and sounds', () => {
  it('keeps image and audio types and neutralises anything else', () => {
    expect(safeAssetMime('image/png')).toBe('image/png');
    expect(safeAssetMime('audio/mpeg')).toBe('audio/mpeg');
    expect(safeAssetMime('text/html')).toBe('application/octet-stream');
    expect(safeAssetMime('image/png; x=<script>')).toBe('application/octet-stream');
    expect(safeAssetMime(undefined)).toBe('application/octet-stream');
  });
});

describe('crafted secrets', () => {
  const salt = bytesToB64(new Uint8Array(16));
  it('refuses a PIN hash that asks for an enormous number of rounds', async () => {
    const started = Date.now();
    expect(await verifySecret('1234', `pbkdf2-sha512$900000000$${salt}$${salt}`)).toBe(false);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('refuses encrypted notes with out-of-range rounds or odd sizes', async () => {
    const base = { v: 2 as const, alg: 'AES-GCM' as const, kdf: 'PBKDF2-SHA512' as const, salt, iv: bytesToB64(new Uint8Array(12)), ct: salt };
    expect(await decryptJsonWithPasscode({ ...base, iter: 900_000_000 }, 'x')).toBeNull();
    expect(await decryptJsonWithPasscode({ ...base, iter: 210_000, iv: bytesToB64(new Uint8Array(4)) }, 'x')).toBeNull();
  });
});
