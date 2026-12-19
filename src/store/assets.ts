import { signal } from '@preact/signals';
import { getAsset } from './db';
import type { ImageRef, Vocabulary } from '../model';
import { ensureButtonImage } from '../data/icons';
import { mulberryUrl } from '../data/mulberry';

export type ResolvedImage = { kind: 'emoji'; text: string } | { kind: 'src'; url: string } | null;

const urlCache = new Map<string, string>();
const pending = new Map<string, Promise<string | undefined>>();
export const assetsVersion = signal(0);

const warmedMulberry = new Set<string>();

export async function preloadMulberryForVocabulary(v: Vocabulary): Promise<void> {
  if (typeof fetch === 'undefined' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return;
  const names = new Set<string>();
  for (const p of v.pages) {
    for (const b of p.buttons) {
      const refs = [ensureButtonImage(b), ...Object.values(b.variants ?? {}).map((x) => x?.image)];
      for (const ref of refs) {
        if (ref?.startsWith('mulberry:') && !warmedMulberry.has(ref)) names.add(ref.slice(9));
      }
    }
  }
  const list = [...names];
  for (let i = 0; i < list.length; i += 8) {
    await Promise.allSettled(
      list.slice(i, i + 8).map(async (name) => {
        const res = await fetch(mulberryUrl(name));
        if (res.ok) warmedMulberry.add(`mulberry:${name}`);
      }),
    );
  }
}

export function resolveImageSync(ref: ImageRef | undefined): ResolvedImage | 'loading' {
  if (!ref) return null;
  const i = ref.indexOf(':');
  if (i < 0) return null;
  const scheme = ref.slice(0, i);
  const value = ref.slice(i + 1);
  switch (scheme) {
    case 'emoji':
      return { kind: 'emoji', text: value };
    case 'url':
      return { kind: 'src', url: value };
    case 'mulberry':
      return { kind: 'src', url: mulberryUrl(value) };
    case 'img': {
      const cached = urlCache.get(value);
      return cached ? { kind: 'src', url: cached } : 'loading';
    }
    default:
      return null;
  }
}

export function safeAssetMime(mime: string | undefined): string {
  const m = (mime ?? '').toLowerCase().trim();
  return /^(image|audio)\/[a-z0-9.+-]+$/.test(m) ? m : 'application/octet-stream';
}

export function loadAssetUrl(assetId: string): Promise<string | undefined> {
  const cached = urlCache.get(assetId);
  if (cached) return Promise.resolve(cached);
  let p = pending.get(assetId);
  if (!p) {
    p = getAsset(assetId)
      .then((a) => {
        if (!a) return undefined;
        const blob = new Blob([a.data as BlobPart], { type: safeAssetMime(a.mime) });
        const url = URL.createObjectURL(blob);
        urlCache.set(assetId, url);
        return url;
      })
      .catch(() => undefined)
      .finally(() => pending.delete(assetId));
    pending.set(assetId, p);
  }
  return p;
}

export function forgetAsset(assetId: string): void {
  const u = urlCache.get(assetId);
  if (u) URL.revokeObjectURL(u);
  urlCache.delete(assetId);
  assetsVersion.value++;
}

export function forgetAssetsWithPrefix(prefix: string): void {
  for (const [k, u] of urlCache) {
    if (k.startsWith(prefix)) {
      URL.revokeObjectURL(u);
      urlCache.delete(k);
    }
  }
  assetsVersion.value++;
}

let currentAudio: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;

function cleanupCurrentAudio(): void {
  if (currentAudio) {
    try {
      currentAudio.pause();
    } catch {}
    currentAudio = null;
  }
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = null;
  }
}

export async function playAsset(assetId: string, volume = 1): Promise<void> {
  const a = await getAsset(assetId);
  if (!a) return;
  cleanupCurrentAudio();
  const url = URL.createObjectURL(new Blob([a.data as BlobPart], { type: a.mime }));
  const el = new Audio(url);
  el.volume = Math.max(0, Math.min(1, volume));
  currentAudio = el;
  currentAudioUrl = url;
  el.onended = () => {
    if (currentAudioUrl === url) {
      URL.revokeObjectURL(url);
      currentAudioUrl = null;
      currentAudio = null;
    } else {
      URL.revokeObjectURL(url);
    }
  };
  try {
    await el.play();
  } catch {
    if (currentAudioUrl === url) {
      cleanupCurrentAudio();
    } else {
      URL.revokeObjectURL(url);
    }
  }
}

export function stopAudio(): void {
  cleanupCurrentAudio();
}
