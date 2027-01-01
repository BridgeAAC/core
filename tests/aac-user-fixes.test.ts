import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Scanner, type ScanTarget } from '../src/engine/scan';
import { planOverlayTargets } from '../src/ui/OverlayScanner';
import { touchGuardBlocks } from '../src/ui/touchGuard';

const row: ScanTarget[] = [
  { id: 'a', row: 0, col: 0, rowSpan: 1, colSpan: 1 },
  { id: 'b', row: 0, col: 1, rowSpan: 1, colSpan: 1 },
  { id: 'c', row: 1, col: 0, rowSpan: 1, colSpan: 1 },
  { id: 'd', row: 1, col: 1, rowSpan: 1, colSpan: 1 },
];
const step = { pattern: 'row-column' as const, mode: 'step' as const, intervalMs: 1000, firstDelayMs: 1000, maxLoops: 3 };

describe('screen scanning', () => {
  it('groups controls into rows by their position on screen', () => {
    const targets = planOverlayTargets([
      { top: 100, left: 200 },
      { top: 10, left: 50 },
      { top: 12, left: 10 },
      { top: 103, left: 20 },
    ]);
    const byId = new Map(targets.map((t) => [t.id, t]));
    expect(byId.get('2')).toMatchObject({ row: 0, col: 0 });
    expect(byId.get('1')).toMatchObject({ row: 0, col: 1 });
    expect(byId.get('3')).toMatchObject({ row: 1, col: 0 });
    expect(byId.get('0')).toMatchObject({ row: 1, col: 1 });
  });
});

describe('scan position', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('picks up at the same item after a screen closes', () => {
    const highlights: string[][] = [];
    const scanner = new Scanner({ onHighlight: (ids) => highlights.push(ids), onSelect: () => {} });
    scanner.setTargets(row, step);
    scanner.next();
    scanner.next();
    scanner.select();
    scanner.next();
    const pos = scanner.snapshot();
    expect(pos).toEqual({ gi: 1, ii: 1, inner: true });
    scanner.stop();
    scanner.setTargets(row, step);
    expect(scanner.resume(pos!)).toBe(true);
    expect(highlights[highlights.length - 1]).toEqual(['d']);
  });

  it('starts over when the saved place no longer exists', () => {
    const scanner = new Scanner({ onHighlight: () => {}, onSelect: () => {} });
    scanner.setTargets(row.slice(0, 2), step);
    expect(scanner.resume({ gi: 1, ii: 1, inner: true })).toBe(false);
  });
});

describe('touch settings on toolbar buttons', () => {
  const clear = {} as Element;
  const home = {} as Element;

  it('needs the button held for the hold time', () => {
    expect(touchGuardBlocks({ el: clear, at: 1000 }, null, clear, 1050, 500, 0)).toBe(true);
    expect(touchGuardBlocks({ el: clear, at: 1000 }, null, clear, 1600, 500, 0)).toBe(false);
  });

  it('ignores a second press soon after the first', () => {
    expect(touchGuardBlocks({ el: clear, at: 2000 }, { el: clear, at: 1900 }, clear, 2050, 0, 800)).toBe(true);
    expect(touchGuardBlocks({ el: home, at: 2000 }, { el: clear, at: 1900 }, home, 2050, 0, 800)).toBe(false);
  });

  it('does nothing when the settings are off', () => {
    expect(touchGuardBlocks(null, null, clear, 0, 0, 0)).toBe(false);
  });
});

describe('screen scanning in right-to-left languages', () => {
  it('starts each row on the right', () => {
    const targets = planOverlayTargets([{ top: 0, left: 10 }, { top: 0, left: 300 }], true);
    expect(targets.find((t) => t.id === '1')).toMatchObject({ col: 0 });
  });
});

describe('switch timing', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const auto = { pattern: 'linear' as const, mode: 'auto' as const, intervalMs: 1000, firstDelayMs: 500, maxLoops: 3 };
  const two: ScanTarget[] = [
    { id: 'yes', row: 0, col: 0, rowSpan: 1, colSpan: 1 },
    { id: 'no', row: 0, col: 1, rowSpan: 1, colSpan: 1 },
  ];

  it('picks the button just left when a press comes late', () => {
    const chosen: string[] = [];
    const scanner = new Scanner({ onHighlight: () => {}, onSelect: (id) => chosen.push(id) });
    scanner.setTargets(two, { ...auto, graceMs: 300 });
    scanner.start();
    vi.advanceTimersByTime(500);
    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(200);
    scanner.select();
    expect(chosen).toEqual(['yes']);
  });

  it('picks the new button when the press is not late', () => {
    const chosen: string[] = [];
    const scanner = new Scanner({ onHighlight: () => {}, onSelect: (id) => chosen.push(id) });
    scanner.setTargets(two, { ...auto, graceMs: 300 });
    scanner.start();
    vi.advanceTimersByTime(1500);
    vi.advanceTimersByTime(400);
    scanner.select();
    expect(chosen).toEqual(['no']);
  });

  it('keeps scanning after a choice when asked', () => {
    const highlights: string[][] = [];
    const scanner = new Scanner({ onHighlight: (ids) => highlights.push(ids), onSelect: () => {} });
    scanner.setTargets(two, { ...auto, keepGoing: true });
    scanner.start();
    vi.advanceTimersByTime(500);
    scanner.select();
    expect(scanner.running).toBe(true);
    vi.advanceTimersByTime(500);
    expect(highlights[highlights.length - 1]).toEqual(['yes']);
  });

  it('stops after a choice by default', () => {
    const scanner = new Scanner({ onHighlight: () => {}, onSelect: () => {} });
    scanner.setTargets(two, auto);
    scanner.start();
    vi.advanceTimersByTime(500);
    scanner.select();
    expect(scanner.running).toBe(false);
  });
});
