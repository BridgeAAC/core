import { settings } from '../settings';

const GUARDED = 'button, [role="button"], a[href]';

function guardedControl(target: EventTarget | null): HTMLElement | null {
  const el = target instanceof Element ? target.closest<HTMLElement>(GUARDED) : null;
  if (!el) return null;
  if (el.classList.contains('aac-btn') || el.closest('.board-grid, [role="dialog"], [role="alertdialog"], .toast-stack')) return null;
  return el;
}

export function touchGuardBlocks(
  press: { el: Element | null; at: number } | null,
  last: { el: Element | null; at: number } | null,
  el: Element,
  now: number,
  holdMs: number,
  ignoreRepeatMs: number,
): boolean {
  if (holdMs > 0 && (!press || press.el !== el || now - press.at < holdMs)) return true;
  if (ignoreRepeatMs > 0 && last && last.el === el && now - last.at < ignoreRepeatMs) return true;
  return false;
}

export function installTouchGuard(): () => void {
  let press: { el: Element | null; at: number } | null = null;
  let last: { el: Element | null; at: number } | null = null;

  const onDown = (e: PointerEvent) => {
    const el = guardedControl(e.target);
    press = el ? { el, at: Date.now() } : null;
  };

  const onClick = (e: MouseEvent) => {
    const { holdMs, ignoreRepeatMs } = settings.value;
    if (holdMs <= 0 && ignoreRepeatMs <= 0) return;
    if (e.detail === 0) return;
    const el = guardedControl(e.target);
    if (!el) return;
    const now = Date.now();
    if (touchGuardBlocks(press, last, el, now, holdMs, ignoreRepeatMs)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    last = { el, at: now };
  };

  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('click', onClick, true);
  return () => {
    window.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('click', onClick, true);
  };
}
