import type { ImageRef, Vocabulary } from './model';
import { resolveIconForButton } from './data/icons';

export function normalizeWord(raw: string): string {
  return raw
    .toLocaleLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
    .trim();
}

export function buildPictureIndex(v: Vocabulary | null | undefined): Map<string, ImageRef> {
  const index = new Map<string, ImageRef>();
  if (!v) return index;
  const home = v.pages.find((p) => p.id === v.homePageId);
  const ordered = home ? [home, ...v.pages.filter((p) => p !== home)] : v.pages;
  for (const page of ordered) {
    for (const b of page.buttons) {
      if (b.hidden || !b.image || b.image === 'none:' || b.image.startsWith('badge:')) continue;
      if (b.actions.some((a) => a.type !== 'insert' && a.type !== 'speak')) continue;
      const key = normalizeWord(b.message ?? b.label ?? '');
      if (!key || /\s/.test(key) || index.has(key)) continue;
      index.set(key, b.image);
    }
  }
  return index;
}

export function pictureForWord(word: string, index: Map<string, ImageRef>): ImageRef | undefined {
  const key = normalizeWord(word);
  if (!key) return undefined;
  const fromBoard = index.get(key);
  if (fromBoard) return fromBoard;
  const fallback = resolveIconForButton(key);
  if (!fallback || fallback.startsWith('badge:')) return undefined;
  return fallback;
}
