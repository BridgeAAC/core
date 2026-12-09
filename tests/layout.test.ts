import { describe, expect, it } from 'vitest';
import { buildPictureIndex, normalizeWord, pictureForWord } from '../src/layout';
import { sanitizeImportedSettings, DEFAULT_SETTINGS } from '../src/settings';
import type { Button, Page, Vocabulary } from '../src/model';

function btn(id: string, label: string, image: string | undefined, extra: Partial<Button> = {}): Button {
  return { id, label, image, style: {}, actions: [], row: 0, col: 0, rowSpan: 1, colSpan: 1, ...extra };
}

function vocab(pages: Page[], homePageId = pages[0].id): Vocabulary {
  return { id: 'v', name: 'Test', source: { kind: 'user' }, homePageId, pages, createdAt: 0, updatedAt: 0, schema: 1 };
}

describe('normalizeWord', () => {
  it('lowercases and trims punctuation but keeps apostrophes', () => {
    expect(normalizeWord('Want!')).toBe('want');
    expect(normalizeWord('“Don’t”')).toBe("don't");
    expect(normalizeWord('...')).toBe('');
  });
});

describe('buildPictureIndex', () => {
  it('maps single words to the picture on their board button, home page first', () => {
    const other: Page = { id: 'p2', name: 'Other', rows: 1, cols: 1, buttons: [btn('b3', 'want', 'img:other')] };
    const home: Page = { id: 'p1', name: 'Home', rows: 1, cols: 2, buttons: [btn('b1', 'want', 'img:home'), btn('b2', 'I', 'svg:bs-i')] };
    const index = buildPictureIndex(vocab([other, home], 'p1'));
    expect(index.get('want')).toBe('img:home');
    expect(index.get('i')).toBe('svg:bs-i');
  });

  it('uses the spoken message over the label, and skips folders, phrases, badges and hidden buttons', () => {
    const page: Page = {
      id: 'p1',
      name: 'Home',
      rows: 1,
      cols: 5,
      buttons: [
        btn('a', 'Food', 'img:folder', { actions: [{ type: 'navigate', pageId: 'p2' }] }),
        btn('b', 'Greeting', 'img:hi', { message: 'hello' }),
        btn('c', 'I want', 'img:phrase'),
        btn('d', 'x', 'badge:word:x'),
        btn('e', 'secret', 'img:s', { hidden: true }),
      ],
    };
    const index = buildPictureIndex(vocab([page]));
    expect(index.has('food')).toBe(false);
    expect(index.get('hello')).toBe('img:hi');
    expect(index.has('i want')).toBe(false);
    expect(index.has('x')).toBe(false);
    expect(index.has('secret')).toBe(false);
  });

  it('returns an empty index without a vocabulary', () => {
    expect(buildPictureIndex(null).size).toBe(0);
  });
});

describe('pictureForWord', () => {
  it('prefers the board picture and ignores trailing punctuation', () => {
    const index = new Map([['more', 'img:more']]);
    expect(pictureForWord('more.', index)).toBe('img:more');
  });

  it('returns nothing for empty words', () => {
    expect(pictureForWord('!!', new Map())).toBeUndefined();
  });
});

describe('layout settings', () => {
  it('defaults to the standard layout with text-only messages', () => {
    expect(DEFAULT_SETTINGS.layout).toBe('classic');
    expect(DEFAULT_SETTINGS.messageSymbols).toBe(false);
  });

  it('accepts known layouts from imported settings and rejects others', () => {
    expect(sanitizeImportedSettings({ layout: 'rail', messageSymbols: true })).toEqual({ layout: 'rail', messageSymbols: true });
    expect(sanitizeImportedSettings({ layout: 'sideways' })).toEqual({});
  });
});
