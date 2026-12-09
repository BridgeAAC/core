import { afterEach, describe, expect, it } from 'vitest';
import type { Page, Vocabulary } from '../src/model';
import {
  addDays,
  dayKey,
  emptyLog,
  normalizeUsageWord,
  pruneLog,
  recordSpoken,
  recordWord,
  sanitizeLog,
  summarizeUsage,
  usageCsv,
} from '../src/usage';
import { movedButtonCount } from '../src/positions';
import {
  addHotspot,
  addScenePage,
  clampHotspot,
  isWordButton,
  moveButton,
  newButton,
  resizePage,
  saveButton,
  setButtonsHidden,
  setHotspot,
  setSceneImage,
} from '../src/edit';
import {
  activateButton,
  clearMessage,
  currentPage,
  gotoPage,
  message,
  modeling,
  pageId,
  undo,
  usageLog,
  vocab,
} from '../src/state';
import { DEFAULT_SETTINGS, sanitizeImportedSettings, settings, updateSettings } from '../src/settings';
import { canonicalJson, elementsToPage, encodeId, pageToElements, SCENE_IMAGE_KEY } from '../src/sync/boards';
import { exportBridge, importBridge } from '../src/io/bridge';

function load(pages: Page[]): void {
  vocab.value = {
    id: 'v1',
    name: 'Test',
    homePageId: pages[0].id,
    pages,
    source: { kind: 'user' },
    createdAt: 0,
    updatedAt: 0,
    schema: 1,
  } as Vocabulary;
  pageId.value = pages[0].id;
}

function page(id: string, buttons = [newButton(0, 0, { id: `${id}-a`, label: 'a' })], extra: Partial<Page> = {}): Page {
  return { id, name: id, rows: 2, cols: 2, buttons, ...extra };
}

afterEach(() => {
  settings.value = { ...DEFAULT_SETTINGS, onboarded: true };
  modeling.value = false;
  usageLog.value = emptyLog();
  clearMessage();
});

describe('word use log', () => {
  it('counts used and modeled taps per day, case-insensitively', () => {
    const log = emptyLog();
    const day = new Date(2026, 11, 8, 10);
    recordWord(log, 'Want', false, day);
    recordWord(log, ' want ', false, day);
    recordWord(log, 'want', true, day);
    recordWord(log, '"Help!"', false, day);
    recordSpoken(log, day);
    expect(log.days['2026-12-08'].words).toEqual({ want: [2, 1], help: [1, 0] });
    expect(log.days['2026-12-08'].spoken).toBe(1);
    expect(recordWord(log, '   ', false, day)).toBe(false);
  });

  it('summarizes a range with a row per day, ranked words and totals', () => {
    const log = emptyLog();
    recordWord(log, 'go', false, new Date(2026, 11, 1));
    recordWord(log, 'go', false, new Date(2026, 11, 3));
    recordWord(log, 'more', false, new Date(2026, 11, 3));
    recordWord(log, 'more', true, new Date(2026, 11, 3));
    recordWord(log, 'stop', true, new Date(2026, 11, 4));
    const s = summarizeUsage(log, '2026-12-01', '2026-12-07');
    expect(s.days).toBe(7);
    expect(s.perDay).toHaveLength(7);
    expect(s.activeDays).toBe(2);
    expect(s.used).toBe(3);
    expect(s.modeled).toBe(2);
    expect(s.unique).toBe(2);
    expect(s.rows.map((r) => r.word)).toEqual(['go', 'more', 'stop']);
  });

  it('prunes old days and cleans untrusted data', () => {
    const log = emptyLog();
    recordWord(log, 'old', false, new Date(2024, 0, 1));
    recordWord(log, 'new', false, new Date(2026, 11, 1));
    pruneLog(log, '2026-12-08', 400);
    expect(Object.keys(log.days)).toEqual(['2026-12-01']);
    const clean = sanitizeLog({
      days: {
        '2026-12-01': { words: { ok: [1, 2], bad: [1], __proto__: [1, 1], neg: [-1, 0] }, spoken: 3 },
        nope: { words: {} },
      },
    });
    expect(clean.days).toEqual({ '2026-12-01': { words: { ok: [1, 2] }, spoken: 3 } });
  });

  it('exports CSV that spreadsheets cannot run as a formula', () => {
    const log = emptyLog();
    recordWord(log, '=cmd', false, new Date(2026, 11, 2));
    recordWord(log, 'hi, there', false, new Date(2026, 11, 2));
    const csv = usageCsv(log, '2026-12-01', '2026-12-03', ['Date', 'Word', 'Used', 'Modeled']);
    expect(csv).toContain("2026-12-02,'=cmd,1,0");
    expect(csv).toContain('2026-12-02,"hi, there",1,0');
  });

  it('only logs when turned on', () => {
    load([page('home', [newButton(0, 0, { id: 'w', label: 'want', actions: [{ type: 'insert' }] })])]);
    activateButton(vocab.value!.pages[0].buttons[0]);
    expect(Object.keys(usageLog.value.days)).toHaveLength(0);
    updateSettings({ usageLog: true });
    activateButton(vocab.value!.pages[0].buttons[0]);
    expect(usageLog.value.days[dayKey()].words.want).toEqual([1, 0]);
  });

  it('handles month and year edges', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(normalizeUsageWord('¿Qué?')).toBe('qué');
  });
});

describe('modeling', () => {
  it('speaks and navigates without touching the message, and logs as modeled', () => {
    load([
      page('home', [
        newButton(0, 0, { id: 'w', label: 'want', actions: [{ type: 'insert' }] }),
        newButton(0, 1, { id: 'f', label: 'Food', actions: [{ type: 'navigate', pageId: 'food' }] }),
      ]),
      page('food'),
    ]);
    updateSettings({ usageLog: true });
    modeling.value = true;
    const [want, food] = vocab.value!.pages[0].buttons;
    activateButton(want);
    expect(message.value).toBe('');
    activateButton(food);
    expect(currentPage.value?.id).toBe('food');
    expect(usageLog.value.days[dayKey()].words.want).toEqual([0, 1]);
    modeling.value = false;
    gotoPage('home');
    activateButton(want);
    expect(message.value.trim()).toBe('Want');
  });
});

describe('hide and show words', () => {
  it('hides and shows in one undo step and keeps positions', () => {
    load([
      page('home', [
        newButton(0, 0, { id: 'a', label: 'a' }),
        newButton(0, 1, { id: 'b', label: 'b' }),
        newButton(1, 0, { id: 'f', label: 'F', actions: [{ type: 'navigate', pageId: 'home' }] }),
      ]),
    ]);
    const buttons = vocab.value!.pages[0].buttons;
    const words = buttons.filter(isWordButton).map((b) => b.id);
    expect(words).toEqual(['a', 'b']);
    setButtonsHidden('home', words, true);
    const after = vocab.value!.pages[0].buttons;
    expect(after.map((b) => !!b.hidden)).toEqual([true, true, false]);
    expect(after.map((b) => [b.row, b.col])).toEqual(buttons.map((b) => [b.row, b.col]));
    undo();
    expect(vocab.value!.pages[0].buttons.some((b) => b.hidden)).toBe(false);
  });
});

describe('lock button positions', () => {
  const base = () => [page('home', [newButton(0, 0, { id: 'a', label: 'a' }), newButton(1, 1, { id: 'b', label: 'b' })])];

  it('counts moves, resizes, grid changes and moves to another page', () => {
    const prev = { pages: base() } as Vocabulary;
    const moved = structuredClone(prev);
    moved.pages[0].buttons[0].col = 1;
    expect(movedButtonCount(prev, moved)).toBe(1);
    const grid = structuredClone(prev);
    grid.pages[0].cols = 3;
    expect(movedButtonCount(prev, grid)).toBe(1);
    const relabel = structuredClone(prev);
    relabel.pages[0].buttons[0].label = 'z';
    relabel.pages[0].buttons[1].hidden = true;
    relabel.pages[0].buttons.push(newButton(0, 1, { id: 'c' }));
    expect(movedButtonCount(prev, relabel)).toBe(0);
  });

  it('blocks moves while it is on and allows other edits', () => {
    load(base());
    updateSettings({ lockPositions: true });
    expect(moveButton('home', 'a', 0, 1)).toBe(true);
    expect(vocab.value!.pages[0].buttons[0]).toMatchObject({ row: 0, col: 0 });
    resizePage('home', 3, 3);
    expect(vocab.value!.pages[0].cols).toBe(2);
    saveButton('home', { ...vocab.value!.pages[0].buttons[0], label: 'renamed' });
    expect(vocab.value!.pages[0].buttons[0].label).toBe('renamed');
    updateSettings({ lockPositions: false });
    moveButton('home', 'a', 0, 1);
    expect(vocab.value!.pages[0].buttons.find((b) => b.id === 'a')).toMatchObject({ col: 1 });
  });
});

describe('photo scenes', () => {
  it('adds spots on free grid cells, growing the grid when full, and clamps them to the photo', () => {
    load([page('home')]);
    const id = addScenePage('Kitchen', 'img:v1:img:photo');
    const ids: string[] = [];
    for (let i = 0; i < 13; i++) ids.push(addHotspot(id, { x: 0.9, y: 0.9, w: 0.3, h: 0.3 })!);
    const scene = vocab.value!.pages.find((p) => p.id === id)!;
    expect(scene.scene).toEqual({ image: 'img:v1:img:photo' });
    expect(scene.buttons).toHaveLength(13);
    expect(scene.rows).toBe(4);
    expect(new Set(scene.buttons.map((b) => `${b.row},${b.col}`)).size).toBe(13);
    expect(scene.buttons[0].hotspot).toEqual({ x: 0.7, y: 0.7, w: 0.3, h: 0.3 });
    setHotspot(id, ids[0], { x: -1, y: 0.1, w: 0.2, h: 0.2 });
    expect(vocab.value!.pages.find((p) => p.id === id)!.buttons[0].hotspot).toEqual({ x: 0, y: 0.1, w: 0.2, h: 0.2 });
    expect(clampHotspot({ x: 0, y: 0, w: 0, h: 5 })).toEqual({ x: 0, y: 0, w: 0.02, h: 1 });
  });

  it('locks spot positions on scenes but still lets new spots be added', () => {
    load([page('home')]);
    const id = addScenePage('Kitchen', 'img:x');
    const spot = addHotspot(id, { x: 0.1, y: 0.1, w: 0.2, h: 0.2 })!;
    updateSettings({ lockPositions: true });
    setHotspot(id, spot, { x: 0.5, y: 0.5, w: 0.2, h: 0.2 });
    expect(vocab.value!.pages.find((p) => p.id === id)!.buttons[0].hotspot?.x).toBe(0.1);
    for (let i = 0; i < 12; i++) expect(addHotspot(id, { x: 0.2, y: 0.2, w: 0.1, h: 0.1 })).not.toBeNull();
  });

  it('turns back into a plain grid page', () => {
    load([page('home')]);
    const id = addScenePage('Kitchen', 'img:x');
    addHotspot(id, { x: 0.1, y: 0.1, w: 0.2, h: 0.2 }, { label: 'fridge' });
    setSceneImage(id, null);
    const p = vocab.value!.pages.find((pp) => pp.id === id)!;
    expect(p.scene).toBeUndefined();
    expect(p.buttons[0].hotspot).toBeUndefined();
    expect(p.buttons[0].label).toBe('fridge');
  });

  it('round-trips through district sync, photo included', () => {
    const scene: Page = {
      id: 'kitchen',
      name: 'Kitchen',
      rows: 3,
      cols: 4,
      scene: { image: 'img:v1:img:photo' },
      buttons: [newButton(0, 0, { id: 'b1', label: 'fridge', hotspot: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 } })],
    };
    const sha = 'a'.repeat(64);
    const enc = { assetHash: (id: string) => (id === 'v1:img:photo' ? { sha256: sha, mime: 'image/jpeg' } : undefined) };
    const dec = { assetIdForHash: (h: string) => (h === sha ? 'v1:img:photo' : `sync-${h}`) };
    const elements = pageToElements(scene, enc);
    expect(elements.get(SCENE_IMAGE_KEY)).toEqual({ sha256: sha, content_type: 'image/jpeg' });
    const back = elementsToPage(encodeId(scene.id), elements, dec, scene);
    expect(canonicalJson(back)).toBe(canonicalJson(scene));
    const fresh = elementsToPage(encodeId(scene.id), elements, { assetIdForHash: (h) => `sync-${h}` });
    expect(fresh?.scene).toEqual({ image: `img:sync-${sha}` });
  });

  it('keeps the photo when it could not be uploaded for sync', () => {
    const scene: Page = { id: 'k', name: 'K', rows: 1, cols: 1, scene: { image: 'img:heic' }, buttons: [] };
    const elements = pageToElements(scene, { assetHash: () => undefined });
    const back = elementsToPage('k', elements, { assetIdForHash: (h) => h }, scene);
    expect(back?.scene).toEqual({ image: 'img:heic' });
  });

  it('keeps the photo in .bridge files', async () => {
    const v: Vocabulary = {
      id: 'v1',
      name: 'Scenes',
      homePageId: 'k',
      createdAt: 0,
      updatedAt: 0,
      schema: 1,
      source: { kind: 'user' },
      pages: [{ id: 'k', name: 'K', rows: 1, cols: 1, scene: { image: 'img:v1:img:photo' }, buttons: [] }],
    };
    const bytes = exportBridge(v, [{ id: 'v1:img:photo', vocabId: 'v1', kind: 'image', mime: 'image/jpeg', data: new Uint8Array([1, 2, 3]) }]);
    const res = await importBridge(bytes);
    const image = res.vocab.pages[0].scene?.image;
    expect(image).toBe(`img:${res.assets[0].id}`);
  });
});

describe('settings', () => {
  it('accepts partner scanning and quick phrases from a settings file', () => {
    expect(sanitizeImportedSettings({ access: 'partner', quickPhrases: ['Stop', 'Help'], quickBar: true, lockPositions: true, usageLog: true })).toEqual({
      access: 'partner',
      quickPhrases: ['Stop', 'Help'],
      quickBar: true,
      lockPositions: true,
      usageLog: true,
    });
    expect(sanitizeImportedSettings({ access: 'telepathy', quickPhrases: [1, 2] })).toEqual({});
  });
});
