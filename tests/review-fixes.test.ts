import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import type { Page } from '../src/model';
import { exportObz, importObf, importObz } from '../src/io/obf';
import { buttonKey, elementsToPage, encodeId, pageToElements } from '../src/sync/boards';
import { winningButtons } from '../src/sync/engine';
import { heartbeatDelayMs } from '../src/sync/runtime';
import { insertIntoMessage, message, overlayOpen, panel, speakMessage, spokenHistory, toasts } from '../src/state';
import { settings } from '../src/settings';

async function roundTrip(actions: string[]) {
  const { vocab } = await importObf(
    JSON.stringify({
      format: 'open-board-0.1',
      id: 'day',
      name: 'Day',
      grid: { rows: 1, columns: 1, order: [['a']] },
      buttons: [{ id: 'a', label: 'Water', actions }],
    }),
  );
  const restored = await importObz(exportObz(vocab, new Map()));
  return [vocab, restored.vocab].map((v) => v.pages[0].buttons[0].actions);
}

describe('board export', () => {
  it('keeps an insert that matches the label when other actions follow', async () => {
    const [before, after] = await roundTrip(['+Water', ':speak']);
    expect(before).toEqual([{ type: 'insert', text: 'Water' }, { type: 'speakWindow' }]);
    expect(after).toEqual(before);
  });

  it('still works for a plain word button', async () => {
    const [before, after] = await roundTrip([]);
    expect(after).toEqual(before);
  });
});

describe('.obz unpacking', () => {
  it('skips files the boards never use', async () => {
    const board = {
      format: 'open-board-0.1',
      id: 'b',
      name: 'Home',
      grid: { rows: 1, columns: 1, order: [['a']] },
      buttons: [{ id: 'a', label: 'Hi' }],
    };
    const zip = zipSync({
      'manifest.json': strToU8(JSON.stringify({ format: 'open-board-0.1', root: 'boards/b.obf', paths: { boards: { b: 'boards/b.obf' } } })),
      'boards/b.obf': strToU8(JSON.stringify(board)),
      'junk.bin': new Uint8Array(64 * 1024 * 1024),
    });
    const { vocab } = await importObz(zip);
    expect(vocab.pages[0].buttons[0].label).toBe('Hi');
  });
});

describe('district sync', () => {
  const base: Page = {
    id: 'day',
    name: 'Day',
    rows: 1,
    cols: 3,
    buttons: [{ id: 'rest', label: 'Rest', row: 0, col: 0, rowSpan: 1, colSpan: 1, style: {}, actions: [] }],
  };
  const encode = { assetHash: () => undefined };
  const decode = { assetIdForHash: (id: string) => id };

  it('never leaves two buttons on the same cell', () => {
    const rest = base.buttons[0];
    const wide = pageToElements({ ...base, buttons: [{ ...rest, colSpan: 2 }] }, encode);
    const other = pageToElements({ ...base, buttons: [rest, { ...rest, id: 'help', label: 'Help', col: 1 }] }, encode);
    const merged = new Map([...wide].map(([k, value]) => [k, { value, hlc: '1' as string }] as const));
    merged.set(buttonKey('help'), { value: other.get(buttonKey('help'))!, hlc: '2' });
    const buttons = elementsToPage(encodeId(base.id), winningButtons(merged), decode, base)!.buttons;
    const cells = buttons.flatMap((b) => Array.from({ length: b.colSpan }, (_, i) => b.col + i));
    expect(cells).toEqual([...new Set(cells)]);
    expect(buttons.map((b) => b.label).sort()).toEqual(['Help', 'Rest']);
  });

  it('keeps each word form its own recording after a rename', () => {
    const actions = [{ type: 'playSound' as const, assetId: 'rest' }];
    const variantActions = [{ type: 'playSound' as const, assetId: 'pause' }];
    const previous = { ...base, buttons: [{ ...base.buttons[0], actions, variants: { 1: { label: 'Pause', actions: variantActions } } }] };
    const button = elementsToPage(encodeId(base.id), pageToElements({ ...previous, name: 'Morning' }, encode), decode, previous)!.buttons[0];
    expect(button.actions).toEqual(actions);
    expect(button.variants?.[1].actions).toEqual(variantActions);
  });

  it('waits a safe time when the server leaves out the next heartbeat', () => {
    expect(heartbeatDelayMs(undefined)).toBe(300_000);
    expect(heartbeatDelayMs(Number.NaN)).toBe(300_000);
    expect(heartbeatDelayMs(5)).toBe(60_000);
    expect(heartbeatDelayMs(600)).toBe(600_000);
  });
});

describe('message bar', () => {
  it('adds a saved phrase to what is already there', () => {
    message.value = '';
    insertIntoMessage('I want');
    insertIntoMessage('go outside');
    expect(message.value.trim()).toBe('I want go outside');
    message.value = '';
  });

  it('tells the person when sound is off instead of failing silently', () => {
    const saved = settings.value;
    settings.value = { ...saved, muted: true };
    spokenHistory.value = [];
    toasts.value = [];
    message.value = 'hello ';
    speakMessage();
    expect(spokenHistory.value).toEqual([]);
    expect(toasts.value.some((t) => t.action)).toBe(true);
    settings.value = saved;
    message.value = '';
  });

  it('knows when a screen covers the board', () => {
    panel.value = null;
    expect(overlayOpen.value).toBe(false);
    panel.value = 'settings';
    expect(overlayOpen.value).toBe(true);
    panel.value = null;
  });
});
