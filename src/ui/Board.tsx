import { t } from '../i18n/t';
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Button } from '../model';
import {
  activateButton,
  clipboardButton,
  currentPage,
  editTarget,
  form,
  mode,
  modeledTap,
  movingButton,
  overlayOpen,
  resolveButton,
  revealMode,
  speakText,
  toast,
} from '../state';
import { settings } from '../settings';
import {
  addHotspot,
  moveButton,
  occupancy,
  pasteButton,
  planMove,
  setButtonsHidden,
  setHotspot,
  transferButton,
} from '../edit';
import { orderedHotspots, SceneView } from './SceneView';
import { readableText } from '../data/palette';
import { Scanner, switchAction, type ScanLevel, type ScanPosition } from '../engine/scan';
import { playScanCue } from './scanCue';
import { quickPhraseList } from './QuickPhrases';
import { getAudioContext, unlockAudio } from '../engine/speech';
import { ButtonPicture } from './ButtonPicture';

export interface GuidedStep {
  pageId: string;
  buttonId: string;
  label: string;
}
export const guidedPath = signal<GuidedStep[]>([]);

const DRAG_THRESHOLD_PX = 10;

interface DragState {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  grabRow: number;
  grabCol: number;
  active: boolean;
  el: HTMLElement;
}

interface DropTarget {
  id: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
  ok: boolean;
}

function textEms(text: string): number {
  let ems = 0;
  for (const ch of text) {
    if ('iljtfr.,\'!|:;'.includes(ch)) ems += 0.33;
    else if ('mwMW'.includes(ch)) ems += 0.86;
    else if (ch >= 'A' && ch <= 'Z') ems += 0.68;
    else if (ch.charCodeAt(0) > 0x2e7f) ems += 1;
    else ems += 0.57;
  }
  return ems;
}

const VOWELS = /[aeiouy]/i;
const NO_SPLIT = new Set(['ch', 'ck', 'gh', 'ng', 'ph', 'qu', 'sh', 'th', 'wh', 'wr']);

function syllableBreak(word: string): number {
  if (word.length < 7 || !/^[a-z]+$/i.test(word)) return -1;
  const mid = word.length / 2;
  let best = -1;
  for (let i = 3; i <= word.length - 3; i++) {
    const prev = word[i - 1];
    const cur = word[i];
    const next = word[i + 1];
    if (VOWELS.test(cur) || !VOWELS.test(next)) continue;
    if (NO_SPLIT.has((prev + cur).toLowerCase())) continue;
    if (best === -1 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  }
  return best;
}

export function softHyphenate(label: string): string {
  return label.replace(/[^\s]+/g, (word) => {
    const at = syllableBreak(word);
    return at === -1 ? word : `${word.slice(0, at)}­${word.slice(at)}`;
  });
}

function labelFitChars(label: string): string {
  const text = (label || '').trim();
  const longest = text.split(/\s+/).reduce((m, w) => Math.max(m, textEms(w)), 0);
  return Math.max(3, longest * 1.04 + 0.3).toFixed(2);
}

const MESSAGE_SCAN_KEYS = ['speak', 'word', 'clear'] as const;

function messageControl(key: string): HTMLButtonElement | null {
  const all = Array.from(document.querySelectorAll<HTMLButtonElement>(`[data-scan-key="${key}"]`));
  return all.find((el) => el.getBoundingClientRect().width > 0) ?? null;
}

function markMessageControls(ids: string[], level: ScanLevel): void {
  document.querySelectorAll('[data-scan-key].scan-overlay-item, [data-scan-key].scan-overlay-group').forEach((el) => {
    el.classList.remove('scan-overlay-item', 'scan-overlay-group');
  });
  for (const id of ids) {
    if (id.startsWith('msg:')) messageControl(id.slice(4))?.classList.add(level === 'group' ? 'scan-overlay-group' : 'scan-overlay-item');
  }
}

function cueText(id: string): string {
  if (id.startsWith('msg:')) {
    const el = messageControl(id.slice(4));
    return (el?.getAttribute('aria-label') || el?.textContent || '').trim();
  }
  const btn = currentPage.value?.buttons.find((b) => b.id === id);
  if (!btn) return '';
  const r = resolveButton(btn, form.value);
  return (r.label || r.message || '').trim();
}

function scanCue(ids: string[], level: ScanLevel): void {
  if (ids.length === 0) return;
  playScanCue(cueText(ids[0]), level === 'item');
}

export function Board() {
  const page = currentPage.value;
  const isEdit = mode.value === 'edit';
  const cfg = settings.value;
  const covered = overlayOpen.value;
  const activeForm = form.value;

  const [scanHighlightIds, setScanHighlightIds] = useState<Set<string>>(new Set());
  const [scanLevel, setScanLevel] = useState<ScanLevel>('item');
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dwellBtnId, setDwellBtnId] = useState<string | null>(null);

  const lastActivationRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const lastReleaseRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const pressStateRef = useRef<{ id: string; downAt: number } | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scannerRef = useRef<Scanner | null>(null);
  const scanResumeRef = useRef<{ pageId: string; pos: ScanPosition } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const dropTargetRef = useRef<DropTarget | null>(null);
  const triggerRef = useRef<(b: Button) => void>(handleTriggerButton);
  triggerRef.current = handleTriggerButton;

  useEffect(
    () => () => {
      clearTimeout(holdTimerRef.current);
      clearTimeout(dwellTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!isEdit) {
      endDrag();
      movingButton.value = null;
    }
  }, [isEdit]);

  useEffect(() => {
    if (!page || isEdit || covered || (cfg.access !== 'scan' && cfg.access !== 'partner')) {
      if (!covered) scanResumeRef.current = null;
      scannerRef.current?.stop();
      markMessageControls([], 'item');
      setScanHighlightIds(new Set());
      return;
    }

    const isScene = !!page.scene;
    const partner = cfg.access === 'partner';
    const visibleTargets = (isScene ? orderedHotspots(page) : page.buttons)
      .filter((b) => !resolveButton(b, activeForm).hidden)
      .map((b, i) =>
        isScene
          ? { id: b.id, row: i, col: 0, rowSpan: 1, colSpan: 1 }
          : { id: b.id, row: b.row, col: b.col, rowSpan: b.rowSpan, colSpan: b.colSpan },
      );
    if (!partner && cfg.scanMessageRow !== 'off' && visibleTargets.length) {
      const rows = visibleTargets.map((t) => t.row);
      const row = cfg.scanMessageRow === 'first' ? Math.min(...rows) - 1 : Math.max(...rows.map((r, i) => r + visibleTargets[i].rowSpan - 1)) + 1;
      MESSAGE_SCAN_KEYS.forEach((key, col) => visibleTargets.push({ id: `msg:${key}`, row, col, rowSpan: 1, colSpan: 1 }));
    }
    if (!partner && cfg.scanQuickBar && cfg.quickBar && visibleTargets.length) {
      const row = Math.min(...visibleTargets.map((t) => t.row)) - 1;
      quickPhraseList(cfg).forEach((_, col) => visibleTargets.push({ id: `msg:quick${col}`, row, col, rowSpan: 1, colSpan: 1 }));
    }

    if (!scannerRef.current) {
      scannerRef.current = new Scanner({
        onHighlight: (ids, level) => {
          setScanHighlightIds(new Set(ids));
          setScanLevel(level);
          markMessageControls(ids, level);
          scanCue(ids, level);
        },
        onSelect: (id) => {
          if (id.startsWith('msg:')) {
            messageControl(id.slice(4))?.click();
            return;
          }
          const cur = currentPage.value;
          const btn = cur?.buttons.find((b) => b.id === id);
          if (btn) triggerRef.current(btn);
        },
        onIdle: () => {
          setScanHighlightIds(new Set());
          markMessageControls([], 'item');
        },
      });
    }

    scannerRef.current.setTargets(visibleTargets, {
      pattern: isScene ? 'linear' : cfg.scanPattern,
      mode: partner ? 'step' : cfg.scanMode,
      intervalMs: cfg.scanIntervalMs,
      firstDelayMs: cfg.scanFirstDelayMs,
      maxLoops: partner ? 0 : cfg.scanLoops,
      graceMs: partner ? 0 : cfg.scanGraceMs,
      keepGoing: !partner && cfg.scanKeepGoing,
    });

    const saved = scanResumeRef.current;
    scanResumeRef.current = null;
    const resumed = saved?.pageId === page.id && scannerRef.current.resume(saved.pos);
    if (!resumed && !partner && cfg.scanMode === 'auto') {
      scannerRef.current.start();
    }

    function onKeyDown(e: KeyboardEvent) {
      if (overlayOpen.value) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const live = settings.value;
      const action = switchAction(e.code, e.repeat, live.switchSelectKeys, live.switchNextKeys);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      if (action === 'select') scannerRef.current?.select();
      else if (action === 'next') scannerRef.current?.next();
    }

    function onKeyUp(e: KeyboardEvent) {
      if (overlayOpen.value) return;
      const live = settings.value;
      if (!switchAction(e.code, false, live.switchSelectKeys, live.switchNextKeys)) return;
      e.preventDefault();
      e.stopPropagation();
    }

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      const pos = scannerRef.current?.snapshot();
      scanResumeRef.current = pos ? { pageId: page.id, pos } : null;
      scannerRef.current?.stop();
    };
  }, [
    page?.id,
    page?.buttons,
    page?.scene,
    isEdit,
    covered,
    cfg.access,
    cfg.scanPattern,
    cfg.scanMode,
    cfg.scanIntervalMs,
    cfg.scanFirstDelayMs,
    cfg.scanLoops,
    cfg.scanGraceMs,
    cfg.scanKeepGoing,
    cfg.scanMessageRow,
    cfg.scanQuickBar,
    cfg.quickBar,
    cfg.quickPhrases,
    activeForm,
  ]);

  if (!page) {
    return <main class="board-empty">{t("No page loaded.")}</main>;
  }

  function playClickBeep() {
    if (!cfg.soundFeedback) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 660;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    } catch {}
  }

  function handleTriggerButton(b: Button) {
    const now = Date.now();
    if (
      cfg.ignoreRepeatMs > 0 &&
      lastActivationRef.current.id === b.id &&
      now - lastActivationRef.current.time < cfg.ignoreRepeatMs
    ) {
      return;
    }
    lastActivationRef.current = { id: b.id, time: now };
    unlockAudio();
    playClickBeep();
    try {
      (window as any).webkit?.messageHandlers?.bridgeSwift?.postMessage?.({
        action: 'haptic',
        style: 'light',
      });
    } catch {}

    const gp = guidedPath.value;
    if (gp.length > 0 && gp[0].pageId === page!.id && gp[0].buttonId === b.id) {
      guidedPath.value = gp.slice(1);
    }

    activateButton(b);
  }

  function handlePointerDown(b: Button) {
    unlockAudio();
    const now = Date.now();
    if (
      !isEdit &&
      cfg.ignoreRepeatMs > 0 &&
      lastReleaseRef.current.id === b.id &&
      now - lastReleaseRef.current.time < cfg.ignoreRepeatMs
    ) {
      pressStateRef.current = null;
      clearTimeout(holdTimerRef.current);
      return;
    }
    pressStateRef.current = { id: b.id, downAt: now };
    if (isEdit) return;
    clearTimeout(holdTimerRef.current);
    if (!cfg.activateOnRelease) {
      if (cfg.holdMs > 0) {
        holdTimerRef.current = setTimeout(() => {
          if (pressStateRef.current?.id === b.id) {
            handleTriggerButton(b);
          }
        }, cfg.holdMs);
      } else {
        handleTriggerButton(b);
      }
    }
  }

  function handlePointerUp(b: Button) {
    const press = pressStateRef.current;
    pressStateRef.current = null;
    if (press?.id === b.id) lastReleaseRef.current = { id: b.id, time: Date.now() };
    clearTimeout(holdTimerRef.current);
    if (isEdit) {
      if (!press || press.id === b.id) {
        editTarget.value = { pageId: page!.id, buttonId: b.id, row: b.row, col: b.col };
      }
      return;
    }
    if (cfg.activateOnRelease) {
      if (!press || press.id !== b.id) return;
      if (cfg.holdMs > 0 && Date.now() - press.downAt < cfg.holdMs) {
        return;
      }
      handleTriggerButton(b);
    }
  }

  function handlePointerEnter(b: Button) {
    if (isEdit || cfg.dwellMs <= 0) return;
    clearTimeout(dwellTimerRef.current);
    setDwellBtnId(b.id);
    dwellTimerRef.current = setTimeout(() => {
      setDwellBtnId(null);
      handleTriggerButton(b);
    }, cfg.dwellMs);
  }

  function handlePointerLeave() {
    pressStateRef.current = null;
    clearTimeout(holdTimerRef.current);
    clearTimeout(dwellTimerRef.current);
    if (dwellBtnId) setDwellBtnId(null);
  }

  function cellAt(clientX: number, clientY: number): { row: number; col: number } | null {
    const grid = gridRef.current;
    if (!grid || !page) return null;
    const rect = grid.getBoundingClientRect();
    const gap = cfg.buttonGap;
    const pad = Math.max(4, gap);
    const cw = (rect.width - pad * 2 - gap * (page.cols - 1)) / page.cols;
    const ch = (rect.height - pad * 2 - gap * (page.rows - 1)) / page.rows;
    if (cw <= 0 || ch <= 0) return null;
    let col = Math.floor((clientX - rect.left - pad + gap / 2) / (cw + gap));
    const row = Math.floor((clientY - rect.top - pad + gap / 2) / (ch + gap));
    if (getComputedStyle(grid).direction === 'rtl') col = page.cols - 1 - col;
    return {
      row: Math.max(0, Math.min(page.rows - 1, row)),
      col: Math.max(0, Math.min(page.cols - 1, col)),
    };
  }

  function setDrop(next: DropTarget | null) {
    const cur = dropTargetRef.current;
    if (
      cur === next ||
      (cur && next && cur.row === next.row && cur.col === next.col && cur.id === next.id)
    ) {
      return;
    }
    dropTargetRef.current = next;
    setDropTarget(next);
  }

  function endDrag() {
    const d = dragRef.current;
    dragRef.current = null;
    if (d) {
      d.el.style.transform = '';
      try {
        d.el.releasePointerCapture(d.pointerId);
      } catch {}
    }
    setDrop(null);
    setDraggingId(null);
  }

  function openEditor(b: Button) {
    editTarget.value = { pageId: page!.id, buttonId: b.id, row: b.row, col: b.col };
  }

  function placeMoving(row: number, col: number): boolean {
    const mv = movingButton.value;
    if (!mv) return false;
    const ok = transferButton(mv.pageId, mv.buttonId, page!.id, row, col);
    if (ok) {
      movingButton.value = null;
      toast(t("Moved \"{0}\"", mv.label), 'success');
    } else {
      toast(
        mv.pageId === page!.id
          ? t("That spot doesn't fit this button. Try an empty space.")
          : t("Pick an empty space on this page."),
        'error',
      );
    }
    return true;
  }

  function handleEditTap(b: Button) {
    if (revealMode.value) {
      setButtonsHidden(page!.id, [b.id], !b.hidden);
      return;
    }
    const mv = movingButton.value;
    if (mv) {
      if (mv.buttonId === b.id) {
        movingButton.value = null;
        return;
      }
      placeMoving(b.row, b.col);
      return;
    }
    openEditor(b);
  }

  function handleEditPointerDown(e: PointerEvent, b: Button) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragRef.current) endDrag();
    const el = e.currentTarget as HTMLElement;
    const cell = cellAt(e.clientX, e.clientY);
    dragRef.current = {
      id: b.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      grabRow: Math.max(0, Math.min(b.rowSpan - 1, (cell?.row ?? b.row) - b.row)),
      grabCol: Math.max(0, Math.min(b.colSpan - 1, (cell?.col ?? b.col) - b.col)),
      active: false,
      el,
    };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  }

  function handleEditPointerMove(e: PointerEvent, b: Button) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId || d.id !== b.id) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (revealMode.value || cfg.lockPositions) return;
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      d.active = true;
      setDraggingId(b.id);
    }
    d.el.style.transform = `translate(${dx}px, ${dy}px) scale(1.04)`;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const row = Math.max(0, Math.min(page!.rows - b.rowSpan, cell.row - d.grabRow));
    const col = Math.max(0, Math.min(page!.cols - b.colSpan, cell.col - d.grabCol));
    if (row === b.row && col === b.col) {
      setDrop(null);
      return;
    }
    setDrop({
      id: b.id,
      row,
      col,
      rowSpan: b.rowSpan,
      colSpan: b.colSpan,
      ok: !!planMove(page!, b.id, row, col),
    });
  }

  function handleEditPointerUp(e: PointerEvent, b: Button) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const wasDrag = d.active;
    const target = dropTargetRef.current;
    endDrag();
    if (!wasDrag) {
      handleEditTap(b);
      return;
    }
    if (!target) return;
    if (!moveButton(page!.id, b.id, target.row, target.col)) {
      toast(t("That spot doesn't fit this button. Try an empty space."), 'error');
    }
  }

  const modeledId = modeledTap.value?.id ?? null;
  const partnerMode = cfg.access === 'partner' && !isEdit;

  const switchBar = cfg.access === 'scan' && !isEdit && (
    <div class="switch-bar" role="region" aria-label={t("Switch scanning controls")}>
      <button
        type="button"
        class="switch-pad select-pad"
        onClick={() => scannerRef.current?.select()}
      >
        {t("Switch 1: Select ({0})", cfg.switchSelectKeys.join(', '))}
      </button>
      {cfg.scanMode === 'step' && (
        <button
          type="button"
          class="switch-pad next-pad"
          onClick={() => scannerRef.current?.next()}
        >
          {t("Switch 2: Step Next ({0})", cfg.switchNextKeys.join(', '))}
        </button>
      )}
    </div>
  );

  const partnerBar = partnerMode && (
    <div class="partner-bar" role="region" aria-label={t("Partner-assisted scanning")}>
      <button
        type="button"
        class="partner-pad partner-back"
        onClick={() => scannerRef.current?.previous()}
        disabled={scanHighlightIds.size === 0}
      >
        {t("Back one")}
      </button>
      <button type="button" class="partner-pad partner-next" onClick={() => scannerRef.current?.next()}>
        {scanHighlightIds.size === 0 ? t("Start") : t("Next one")}
      </button>
      <button
        type="button"
        class="partner-pad partner-yes"
        onClick={() => scannerRef.current?.select()}
        disabled={scanHighlightIds.size === 0}
      >
        {t("Yes, this one")}
      </button>
      <button
        type="button"
        class="partner-pad partner-reset"
        onClick={() => scannerRef.current?.stop()}
        disabled={scanHighlightIds.size === 0}
      >
        {t("Start over")}
      </button>
    </div>
  );

  if (page.scene) {
    return (
      <main class="board-wrap scene-wrap" style={{ backgroundColor: page.bg || undefined }}>
        <SceneView
          page={page}
          isEdit={isEdit}
          locked={cfg.lockPositions || revealMode.value}
          scanIds={scanHighlightIds}
          scanLevel={scanLevel}
          modeledId={modeledId}
          handlers={{
            onDown: handlePointerDown,
            onUp: handlePointerUp,
            onEnter: handlePointerEnter,
            onLeave: handlePointerLeave,
            onActivate: handleTriggerButton,
            onEditTap: handleEditTap,
            onDraw: (spot) => {
              if (revealMode.value) return;
              const id = addHotspot(page.id, spot);
              if (id) editTarget.value = { pageId: page.id, buttonId: id };
            },
            onSpotChange: (b, spot) => setHotspot(page.id, b.id, spot),
          }}
        />
        {switchBar}
        {partnerBar}
      </main>
    );
  }

  const occ = isEdit ? occupancy(page) : null;
  const emptyCells: { row: number; col: number }[] = [];
  if (isEdit && occ) {
    for (let r = 0; r < page.rows; r++) {
      for (let c = 0; c < page.cols; c++) {
        if (!occ[r][c]) emptyCells.push({ row: r, col: c });
      }
    }
  }

  const nextGuided =
    guidedPath.value.length > 0 && guidedPath.value[0].pageId === page.id
      ? guidedPath.value[0]
      : null;

  return (
    <main class="board-wrap" style={{ backgroundColor: page.bg || undefined }}>
      {guidedPath.value.length > 0 && (
        <div class="guided-banner" role="status">
          <span>
            <strong>{t("Find Word guide:")}</strong>{' '}{t("Tap")}{' '}
            {guidedPath.value.map((step, i) => (
              <span key={i} class={`guided-step ${i === 0 ? 'current' : ''}`}>
                {i > 0 ? ' > ' : ''}"{step.label}"
              </span>
            ))}
          </span>
          <button type="button" class="sm-btn" onClick={() => (guidedPath.value = [])}>
            {t("Exit Guide")}
          </button>
        </div>
      )}

      <div
        ref={gridRef}
        class={`board-grid ${isEdit ? 'is-edit' : ''}`}
        style={{
          gridTemplateColumns: `repeat(${page.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${page.rows}, minmax(0, 1fr))`,
          gap: `${cfg.buttonGap}px`,
          padding: `${Math.max(4, cfg.buttonGap)}px`,
        }}
      >
        {page.buttons.map((b) => {
          const resolved = resolveButton(b, activeForm);
          if (resolved.hidden && !isEdit) {
            return (
              <div
                key={b.id}
                class="aac-cell-hidden"
                style={{
                  gridColumn: `${b.col + 1} / span ${b.colSpan}`,
                  gridRow: `${b.row + 1} / span ${b.rowSpan}`,
                }}
                aria-hidden="true"
              />
            );
          }

          const st = b.style ?? {};
          const hasNav = resolved.actions.some((a) => a.type === 'navigate');
          const isSpecialAction = resolved.actions.some(
            (a) =>
              a.type === 'clear' ||
              a.type === 'deleteWord' ||
              a.type === 'backspace' ||
              a.type === 'back' ||
              a.type === 'home' ||
              a.type === 'speakWindow',
          );
          const bg = st.transparent ? 'transparent' : st.bg || 'var(--btn-default-bg)';
          const fg = st.fg || readableText(st.bg) || 'var(--btn-default-fg)';
          const borderWidth = cfg.showButtonBorders ? (st.borderWidth ?? 1.5) : 0;
          const borderColor = st.border || 'var(--btn-default-border)';
          const fontScale = (st.fontScale ?? 1) * cfg.labelScale;
          const labelOnTop =
            cfg.labelPosition === 'top'
              ? true
              : cfg.labelPosition === 'bottom'
                ? false
                : (st.labelOnTop ?? true);
          const isScanned = scanHighlightIds.has(b.id);
          const isGuided = nextGuided?.buttonId === b.id;
          const showImg = cfg.showImages && !!resolved.image;

          return (
            <button
              key={b.id}
              type="button"
              data-btn-id={b.id}
              data-row={b.row}
              data-col={b.col}
              onPointerDown={(e) => (isEdit ? handleEditPointerDown(e, b) : handlePointerDown(b))}
              onPointerMove={isEdit ? (e) => handleEditPointerMove(e, b) : undefined}
              onPointerUp={(e) => (isEdit ? handleEditPointerUp(e, b) : handlePointerUp(b))}
              onPointerCancel={() => (isEdit ? endDrag() : handlePointerLeave())}
              onPointerEnter={() => handlePointerEnter(b)}
              onPointerLeave={() => {
                if (!isEdit) handlePointerLeave();
              }}
              onContextMenu={isEdit ? (e) => e.preventDefault() : undefined}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (e.repeat) return;
                  if (isEdit) {
                    handleEditTap(b);
                  } else {
                    handleTriggerButton(b);
                  }
                  return;
                }
                if (
                  e.key === 'ArrowRight' ||
                  e.key === 'ArrowLeft' ||
                  e.key === 'ArrowDown' ||
                  e.key === 'ArrowUp'
                ) {
                  e.preventDefault();
                  const grid = (e.currentTarget as HTMLElement).closest('.board-grid');
                  if (!grid) return;
                  const all = Array.from(grid.querySelectorAll<HTMLButtonElement>('button.aac-btn'));
                  if (all.length === 0) return;
                  const dr = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
                  const dc = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                  let best: HTMLButtonElement | null = null;
                  let bestScore = Infinity;
                  for (const cand of all) {
                    if (cand === e.currentTarget) continue;
                    const cr = Number(cand.dataset.row ?? 0);
                    const cc = Number(cand.dataset.col ?? 0);
                    const dRow = cr - b.row;
                    const dCol = cc - b.col;
                    if (dr !== 0 && Math.sign(dRow) !== dr) continue;
                    if (dc !== 0 && Math.sign(dCol) !== dc) continue;
                    const primary = dr !== 0 ? Math.abs(dRow) : Math.abs(dCol);
                    const secondary = dr !== 0 ? Math.abs(dCol) : Math.abs(dRow);
                    const score = primary * 10 + secondary * 25;
                    if (score < bestScore) {
                      bestScore = score;
                      best = cand;
                    }
                  }
                  if (best) best.focus();
                }
              }}
              class={[
                'aac-btn',
                labelOnTop ? 'label-top' : 'label-bottom',
                hasNav ? 'is-folder' : '',
                isSpecialAction ? 'is-action' : '',
                st.transparent ? 'is-transparent' : '',
                resolved.hidden ? 'is-hidden-edit' : '',
                isScanned ? `scan-highlight scan-${scanLevel}` : '',
                isGuided ? 'guided-pulse' : '',
                movingButton.value?.buttonId === b.id ? 'is-moving' : '',
                draggingId === b.id ? 'is-dragging' : '',
                dwellBtnId === b.id ? 'dwell-active' : '',
                modeledId === b.id ? 'is-modeled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                gridColumn: `${b.col + 1} / span ${b.colSpan}`,
                gridRow: `${b.row + 1} / span ${b.rowSpan}`,
                backgroundColor: bg,
                color: fg,
                borderWidth: `${borderWidth}px`,
                borderColor,
                fontFamily: st.fontFamily || undefined,
              }}
              aria-label={resolved.label || resolved.message || t("Button")}
            >
              {hasNav && <span class="folder-corner" aria-hidden="true" />}
              <span
                class="btn-label"
                style={{
                  '--label-ems': labelFitChars(resolved.label),
                  fontSize: `max(8.5px, min(max(clamp(0.68rem, ${(((16.5 / Math.max(4, page.cols)) * fontScale)).toFixed(2)}vw, ${((page.cols <= 5 ? 1.15 : page.cols <= 7 ? 1.05 : 0.96) * fontScale).toFixed(2)}rem), min(${(1.45 * fontScale).toFixed(2)}rem, ${(16 * fontScale).toFixed(2)}cqi)), calc(100cqi / var(--label-ems))))`,
                  fontWeight: st.bold === false ? 600 : 700,
                  fontStyle: st.italic ? 'italic' : undefined,
                  textDecoration: st.underline ? 'underline' : undefined,
                }}
              >
                {softHyphenate(resolved.label)}
              </span>
              {showImg && (
                <span class="btn-media">
                  <ButtonPicture image={resolved.image} alt={resolved.label} />
                </span>
              )}
              {isEdit && resolved.hidden && <span class="hidden-tag">{t("Hidden")}</span>}
            </button>
          );
        })}

        {isEdit &&
          !revealMode.value &&
          emptyCells.map(({ row, col }) => {
            const moving = movingButton.value;
            const clip = clipboardButton.value;
            const verb = moving ? 'Here' : clip ? 'Paste' : '+';
            return (
              <button
                key={`empty-${row}-${col}`}
                type="button"
                class={`aac-empty-cell ${moving ? 'is-target' : ''}`}
                style={{
                  gridColumn: `${col + 1} / span 1`,
                  gridRow: `${row + 1} / span 1`,
                }}
                onClick={() => {
                  if (moving) {
                    placeMoving(row, col);
                  } else if (clip) {
                    pasteButton(page.id, clip, row, col);
                    toast(t("Pasted \"{0}\"", clip.label), 'success', {
                      label: t('Done pasting'),
                      run: () => (clipboardButton.value = null),
                    });
                  } else {
                    editTarget.value = { pageId: page.id, row, col };
                  }
                }}
                title={
                  moving
                    ? t("Put \"{0}\" at row {1}, column {2}", moving.label, row + 1, col + 1)
                    : clip
                      ? t("Paste \"{0}\" at row {1}, column {2}", clip.label, row + 1, col + 1)
                      : t("Add a button at row {0}, column {1}", row + 1, col + 1)
                }
                aria-label={
                  moving
                    ? t("Put \"{0}\" here", moving.label)
                    : clip
                      ? t("Paste \"{0}\" here", clip.label)
                      : t("Add a button at row {0}, column {1}", row + 1, col + 1)
                }
              >
                <span>{verb}</span>
              </button>
            );
          })}

        {isEdit && dropTarget && (
          <div
            class={`drop-indicator ${dropTarget.ok ? 'is-ok' : 'is-bad'}`}
            style={{
              gridColumn: `${dropTarget.col + 1} / span ${dropTarget.colSpan}`,
              gridRow: `${dropTarget.row + 1} / span ${dropTarget.rowSpan}`,
            }}
            aria-hidden="true"
          />
        )}
      </div>

      {switchBar}
      {partnerBar}
    </main>
  );
}
