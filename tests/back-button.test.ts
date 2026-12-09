import { describe, expect, it } from 'vitest';
import type { Page, Vocabulary } from '../src/model';
import { createStarterVocabulary, PAGE_SETS } from '../src/data/starter';
import { addBackButtons, backButtonSpot, hasBackButton, newButton, occupancy } from '../src/edit';
import { undo, vocab } from '../src/state';

function overlaps(page: Page): boolean {
  const seen = new Set<string>();
  for (const b of page.buttons) {
    for (let r = b.row; r < b.row + b.rowSpan; r++) {
      for (let c = b.col; c < b.col + b.colSpan; c++) {
        if (r >= page.rows || c >= page.cols) return true;
        const key = `${r},${c}`;
        if (seen.has(key)) return true;
        seen.add(key);
      }
    }
  }
  return false;
}

describe('starter boards', () => {
  for (const set of PAGE_SETS) {
    it(`put a Back button in the top-left corner of every sub-page of the ${set.size} board`, () => {
      const { vocab: v } = createStarterVocabulary('en', set.size);
      for (const page of v.pages) {
        expect(overlaps(page), page.id).toBe(false);
        const back = page.buttons.filter((b) => b.actions.some((a) => a.type === 'back'));
        if (page.id === v.homePageId) {
          expect(back, page.id).toHaveLength(0);
        } else {
          expect(back, page.id).toHaveLength(1);
          expect(back[0], page.id).toMatchObject({ row: 0, col: 0, label: 'Back', image: set.size === 50 ? 'mulberry:left' : 'svg:ctrl-back' });
        }
      }
    });
  }

  it('translates the Back label', () => {
    const { vocab: v } = createStarterVocabulary('es', 60);
    const social = v.pages.find((p) => p.id === 'social')!;
    expect(social.buttons.find((b) => b.actions.some((a) => a.type === 'back'))?.label).toBe('Atrás');
  });

  it('keeps every word that was on each sub-page', () => {
    const { vocab: v } = createStarterVocabulary('en', 60);
    const food = v.pages.find((p) => p.id === 'food')!;
    expect(food.buttons).toHaveLength(49);
    expect(food.cols).toBe(7);
    expect(food.buttons.some((b) => b.label === 'all done')).toBe(true);
  });
});

function load(pages: Page[]): void {
  vocab.value = { id: 'v1', name: 'Test', homePageId: pages[0].id, pages } as Vocabulary;
}

describe('addBackButtons', () => {
  it('adds to the top-left when free, otherwise the first empty cell, and skips home and pages that have one', () => {
    load([
      { id: 'home', name: 'Home', rows: 2, cols: 2, buttons: [] },
      { id: 'free', name: 'Free', rows: 2, cols: 2, buttons: [newButton(0, 1, { id: 'x', label: 'x' })] },
      { id: 'taken', name: 'Taken', rows: 2, cols: 2, buttons: [newButton(0, 0, { id: 'y', label: 'y' })] },
      { id: 'has', name: 'Has', rows: 1, cols: 2, buttons: [newButton(0, 1, { id: 'z', label: 'Back', actions: [{ type: 'back' }] })] },
      {
        id: 'full',
        name: 'Full',
        rows: 1,
        cols: 1,
        buttons: [newButton(0, 0, { id: 'f', label: 'f' })],
      },
    ]);
    const result = addBackButtons(['home', 'free', 'taken', 'has', 'full'], 'Back');
    expect(result.added).toEqual(['free', 'taken']);
    expect(result.full).toEqual(['full']);
    const pages = vocab.value!.pages;
    const backOf = (id: string) => pages.find((p) => p.id === id)!.buttons.find((b) => b.actions.some((a) => a.type === 'back'));
    expect(backOf('free')).toMatchObject({ row: 0, col: 0 });
    expect(backOf('taken')).toMatchObject({ row: 0, col: 1 });
    expect(hasBackButton(pages.find((p) => p.id === 'home')!)).toBe(false);
    expect(pages.find((p) => p.id === 'has')!.buttons).toHaveLength(1);
    for (const p of pages) expect(occupancy(p).flat().filter(Boolean).length).toBe(p.buttons.reduce((n, b) => n + b.rowSpan * b.colSpan, 0));
  });

  it('is one undo step', () => {
    load([
      { id: 'home', name: 'Home', rows: 1, cols: 1, buttons: [] },
      { id: 'a', name: 'A', rows: 1, cols: 2, buttons: [] },
      { id: 'b', name: 'B', rows: 1, cols: 2, buttons: [] },
    ]);
    addBackButtons(['a', 'b'], 'Back');
    expect(vocab.value!.pages.filter(hasBackButton)).toHaveLength(2);
    undo();
    expect(vocab.value!.pages.filter(hasBackButton)).toHaveLength(0);
  });

  it('finds no spot on a full page', () => {
    expect(backButtonSpot({ id: 'p', name: 'p', rows: 1, cols: 1, buttons: [newButton(0, 0)] })).toBeNull();
  });
});
