import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Scanner, switchAction, type ScanTarget } from '../src/engine/scan';

const targets: ScanTarget[] = [
  { id: 'A', row: 0, col: 0, rowSpan: 1, colSpan: 1 },
  { id: 'B', row: 0, col: 1, rowSpan: 1, colSpan: 1 },
];

const config = { pattern: 'row-column' as const, mode: 'auto' as const, intervalMs: 1200, firstDelayMs: 1500, maxLoops: 3 };

function press(scanner: Scanner, repeat: boolean) {
  const action = switchAction('Space', repeat, ['Space'], ['Enter']);
  if (action === 'select') scanner.select();
  else if (action === 'next') scanner.next();
}

describe('switch key repeat', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('maps keys to actions', () => {
    expect(switchAction('Space', false, ['Space'], ['Enter'])).toBe('select');
    expect(switchAction('Space', true, ['Space'], ['Enter'])).toBe('repeat');
    expect(switchAction('Enter', true, ['Space'], ['Enter'])).toBe('next');
    expect(switchAction('KeyA', false, ['Space'], ['Enter'])).toBeNull();
  });

  it('does not select while Select is held after scanning restarts', () => {
    const onSelect = vi.fn();
    const scanner = new Scanner({ onHighlight: () => {}, onSelect });
    scanner.setTargets(targets, config);
    press(scanner, false);
    for (let t = 520; t <= 1600; t += 50) {
      vi.advanceTimersByTime(t === 520 ? 520 : 50);
      press(scanner, true);
    }
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('still selects with fresh presses', () => {
    const onSelect = vi.fn();
    const scanner = new Scanner({ onHighlight: () => {}, onSelect });
    scanner.setTargets(targets, config);
    press(scanner, false);
    vi.advanceTimersByTime(1500);
    press(scanner, false);
    press(scanner, false);
    expect(onSelect).toHaveBeenCalledWith('A');
  });
});
