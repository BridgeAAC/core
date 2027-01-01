import { useEffect } from 'preact/hooks';
import { Scanner, switchAction, type ScanTarget } from '../engine/scan';
import { overlayOpen, speakText } from '../state';
import { settings } from '../settings';

const ITEM = 'scan-overlay-item';
const GROUP = 'scan-overlay-group';
const ROW_TOLERANCE = 8;

function topDialog(): HTMLElement | null {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]'));
  return dialogs.length ? dialogs[dialogs.length - 1] : null;
}

function controlsIn(root: HTMLElement): HTMLElement[] {
  const all = Array.from(
    root.querySelectorAll<HTMLElement>('button, a[href], [role="button"], [role="tab"], [role="switch"], input[type="checkbox"], input[type="radio"]'),
  );
  return all.filter((el) => {
    if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-hidden') === 'true') return false;
    if (el.closest('[hidden], [inert]')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

export function planOverlayTargets(rects: { top: number; left: number }[], rtl = false): ScanTarget[] {
  const order = rects.map((r, i) => ({ top: r.top, left: r.left, i })).sort((a, b) => a.top - b.top);
  const rows: Array<typeof order> = [];
  let rowTop = -Infinity;
  for (const r of order) {
    if (r.top - rowTop > ROW_TOLERANCE) {
      rows.push([]);
      rowTop = r.top;
    }
    rows[rows.length - 1].push(r);
  }
  const out: ScanTarget[] = [];
  rows.forEach((items, row) => {
    items.sort((a, b) => (rtl ? b.left - a.left : a.left - b.left));
    items.forEach((r, col) => out.push({ id: String(r.i), row, col, rowSpan: 1, colSpan: 1 }));
  });
  return out;
}

function nameOf(el: HTMLElement): string {
  return (el.getAttribute('aria-label') || el.textContent || '').trim();
}

export function OverlayScanner() {
  const cfg = settings.value;
  const active = overlayOpen.value && cfg.access === 'scan';

  useEffect(() => {
    if (!active) return;
    let elements: HTMLElement[] = [];
    let root: HTMLElement | null = null;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const clear = () => {
      document.querySelectorAll(`.${ITEM}, .${GROUP}`).forEach((el) => el.classList.remove(ITEM, GROUP));
    };

    const scanner = new Scanner({
      onHighlight: (ids, level) => {
        clear();
        for (const id of ids) elements[Number(id)]?.classList.add(level === 'group' ? GROUP : ITEM);
        const first = ids.length ? elements[Number(ids[0])] : undefined;
        first?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (settings.value.auditoryScanning && ids.length === 1 && first) {
          const cue = nameOf(first);
          if (cue) speakText(cue);
        }
      },
      onSelect: (id) => {
        const el = elements[Number(id)];
        clear();
        el?.click();
        scheduleRefresh(true);
      },
      onIdle: clear,
    });

    const load = (restart: boolean) => {
      root = topDialog();
      if (!root) return;
      elements = controlsIn(root);
      const live = settings.value;
      scanner.setTargets(
        planOverlayTargets(
          elements.map((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, left: r.left };
          }),
          document.documentElement.dir === 'rtl',
        ),
        {
          pattern: live.scanPattern === 'linear' ? 'linear' : 'row-column',
          mode: live.scanMode,
          intervalMs: live.scanIntervalMs,
          firstDelayMs: live.scanFirstDelayMs,
          maxLoops: live.scanLoops,
        },
      );
      if (restart && live.scanMode === 'auto') scanner.start();
    };

    function scheduleRefresh(restart: boolean) {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        if (overlayOpen.value) load(restart);
      }, 120);
    }

    const observer = new MutationObserver(() => {
      if (root && !root.isConnected) scheduleRefresh(true);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    function onKeyDown(e: KeyboardEvent) {
      const live = settings.value;
      const action = switchAction(e.code, e.repeat, live.switchSelectKeys, live.switchNextKeys);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      if (!root || !root.isConnected) load(false);
      if (action === 'select') scanner.select();
      else if (action === 'next') scanner.next();
    }

    function onKeyUp(e: KeyboardEvent) {
      const live = settings.value;
      if (!switchAction(e.code, false, live.switchSelectKeys, live.switchNextKeys)) return;
      e.preventDefault();
      e.stopPropagation();
    }

    const startTimer = setTimeout(() => load(true), 150);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(refreshTimer);
      observer.disconnect();
      scanner.stop();
      clear();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [active, cfg.scanMode, cfg.scanPattern, cfg.scanIntervalMs, cfg.scanFirstDelayMs, cfg.scanLoops]);

  return null;
}
