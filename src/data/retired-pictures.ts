import type { Action, Vocabulary } from '../model';
import { resolveIconForButton } from './icons';
import { createStarterVocabulary } from './starter';

const RETIRED_URL = /^url:https?:\/\/([a-z0-9-]+\.)*arasaac\.org\//i;

export function isRetiredPicture(image: string | undefined): boolean {
  if (!image) return false;
  return image.startsWith('arasaac:') || RETIRED_URL.test(image);
}

function core50Pictures(vocab: Vocabulary): Map<string, string> | null {
  if (!vocab.id.startsWith('starter-50-')) return null;
  const map = new Map<string, string>();
  for (const page of createStarterVocabulary(vocab.locale ?? 'en', 50).vocab.pages) {
    for (const button of page.buttons) {
      if (button.image) map.set(`${page.id}/${button.id}/${button.label.trim().toLowerCase()}`, button.image);
    }
  }
  return map;
}

function replace<T extends { label?: string; message?: string; image?: string }>(item: T, actions: Action[], preferred?: string): boolean {
  if (!isRetiredPicture(item.image)) return false;
  const next = preferred ?? resolveIconForButton(item.label ?? '', item.message, actions);
  if (next) item.image = next;
  else delete item.image;
  return true;
}

export function replaceRetiredPictures(vocab: Vocabulary): boolean {
  let changed = false;
  let core50: Map<string, string> | null | undefined;
  for (const page of vocab.pages) {
    for (const button of page.buttons) {
      const actions = button.actions ?? [];
      if (isRetiredPicture(button.image) && core50 === undefined) core50 = core50Pictures(vocab);
      if (replace(button, actions, core50?.get(`${page.id}/${button.id}/${button.label.trim().toLowerCase()}`))) changed = true;
      for (const variant of Object.values(button.variants ?? {})) {
        if (variant && replace(variant, variant.actions ?? actions)) changed = true;
      }
    }
  }
  const renamed = /^ARASAAC (.+) 50$/.exec(vocab.name ?? '');
  if (renamed) {
    vocab.name = `${renamed[1]} 50`;
    changed = true;
  }
  if (vocab.description && /ARASAAC/.test(vocab.description)) {
    delete vocab.description;
    changed = true;
  }
  return changed;
}
