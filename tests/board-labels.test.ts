import { afterEach, describe, expect, it } from 'vitest';
import { softHyphenate } from '../src/ui/Board';
import { mode, pinRequest, unlockedEdit } from '../src/state';
import { settings } from '../src/settings';

const shown = (label: string) => softHyphenate(label).replace(/\u00ad/g, '-');

describe('board labels', () => {
  it('breaks long words between syllables', () => {
    expect(shown('Questions')).toBe('Ques-tions');
    expect(shown('Keyboard')).toBe('Key-board');
    expect(shown('Feelings')).toBe('Fee-lings');
    expect(shown('strawberry')).toBe('straw-berry');
    expect(shown('good morning')).toBe('good mor-ning');
  });

  it('leaves short words, digraphs and other scripts whole', () => {
    expect(shown('help')).toBe('help');
    expect(shown('smoothie')).toBe('smoothie');
    expect(shown('こんにちは世界')).toBe('こんにちは世界');
    expect(shown('Mañanita')).toBe('Mañanita');
  });

  it('keeps the spoken text identical once soft hyphens are removed', () => {
    for (const w of ['Questions', 'congratulations', 'I love you']) {
      expect(softHyphenate(w).replace(/\u00ad/g, '')).toBe(w);
    }
  });
});

describe('caregiver PIN for board changes', () => {
  const before = settings.value;
  afterEach(() => {
    settings.value = before;
    mode.value = 'use';
    pinRequest.value = null;
  });

  it('asks for the PIN outside edit mode', () => {
    settings.value = { ...before, pin: 'hash' };
    let ran = false;
    unlockedEdit(() => (ran = true));
    expect(ran).toBe(false);
    expect(pinRequest.value).not.toBeNull();
  });

  it('runs straight away in edit mode or with no PIN', () => {
    let runs = 0;
    settings.value = { ...before, pin: 'hash' };
    mode.value = 'edit';
    unlockedEdit(() => runs++);
    settings.value = { ...before, pin: '' };
    mode.value = 'use';
    unlockedEdit(() => runs++);
    expect(runs).toBe(2);
    expect(pinRequest.value).toBeNull();
  });
});
