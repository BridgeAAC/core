import type { Action, Vocabulary } from '../model';
import { resolveIconForButton } from './icons';

const RETIRED_URL = /^url:https?:\/\/([a-z0-9-]+\.)*arasaac\.org\//i;

export function isRetiredPicture(image: string | undefined): boolean {
  if (!image) return false;
  return image.startsWith('arasaac:') || RETIRED_URL.test(image);
}

function replace<T extends { label?: string; message?: string; image?: string }>(item: T, actions: Action[]): boolean {
  if (!isRetiredPicture(item.image)) return false;
  const next = resolveIconForButton(item.label ?? '', item.message, actions);
  if (next) item.image = next;
  else delete item.image;
  return true;
}

export function replaceRetiredPictures(vocab: Vocabulary): boolean {
  let changed = false;
  for (const page of vocab.pages) {
    for (const button of page.buttons) {
      const actions = button.actions ?? [];
      if (replace(button, actions)) changed = true;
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
