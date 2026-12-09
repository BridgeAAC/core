import { t } from '../i18n/t';
import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import type { Page, Vocabulary } from '../model';
import { currentPage, panel, resolveButton, toast, vocab } from '../state';
import { settings } from '../settings';
import { readableText } from '../data/palette';
import { FORM_DEFAULT } from '../model';
import { ButtonPicture } from './ButtonPicture';
import { orderedHotspots, useImageSrc } from './SceneView';

type Scope = 'page' | 'all';
type Orientation = 'landscape' | 'portrait';

export function printablePages(v: Vocabulary, scope: Scope, current: Page | null): Page[] {
  if (scope === 'page') return current ? [current] : [];
  const home = v.pages.find((p) => p.id === v.homePageId);
  const rest = v.pages.filter((p) => p.id !== v.homePageId && !p.hidden);
  return home ? [home, ...rest] : rest;
}

function PrintScene({ page, names }: { page: Page; names: boolean }) {
  const src = useImageSrc(page.scene?.image);
  return (
    <section class="print-sheet">
      {names && <h2 class="print-title">{page.name}</h2>}
      <div class="print-scene">
        {src && <img src={src} alt="" class="print-scene-photo" />}
        {orderedHotspots(page).map((b) => {
          const r = resolveButton(b, FORM_DEFAULT);
          if (r.hidden) return null;
          const h = b.hotspot!;
          return (
            <div
              key={b.id}
              class="print-spot"
              style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, width: `${h.w * 100}%`, height: `${h.h * 100}%` }}
            >
              <span>{r.label || r.message}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PrintGrid({ page, pictures, names }: { page: Page; pictures: boolean; names: boolean }) {
  const cfg = settings.value;
  return (
    <section class="print-sheet">
      {names && <h2 class="print-title">{page.name}</h2>}
      <div
        class="print-grid"
        style={{
          gridTemplateColumns: `repeat(${page.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${page.rows}, minmax(0, 1fr))`,
        }}
      >
        {page.buttons.map((b) => {
          const r = resolveButton(b, FORM_DEFAULT);
          const area = { gridColumn: `${b.col + 1} / span ${b.colSpan}`, gridRow: `${b.row + 1} / span ${b.rowSpan}` };
          if (r.hidden) return <div key={b.id} class="print-cell is-blank" style={area} />;
          const st = b.style ?? {};
          const top = cfg.labelPosition === 'top' ? true : cfg.labelPosition === 'bottom' ? false : (st.labelOnTop ?? true);
          const folder = r.actions.some((a) => a.type === 'navigate');
          return (
            <div
              key={b.id}
              class={`print-cell ${top ? 'label-top' : 'label-bottom'} ${folder ? 'is-folder' : ''}`}
              style={{
                ...area,
                backgroundColor: st.transparent ? 'transparent' : st.bg || '#ffffff',
                color: st.fg || readableText(st.bg) || '#111111',
                borderColor: st.border || '#9aa6ad',
              }}
            >
              <span class="print-label">{r.label}</span>
              {pictures && r.image && (
                <span class="print-pic">
                  <ButtonPicture image={r.image} alt={r.label} eager />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function waitForImages(root: HTMLElement, timeoutMs = 8000): Promise<void> {
  const started = Date.now();
  return new Promise((resolve) => {
    let settledChecks = 0;
    const check = () => {
      const imgs = Array.from(root.querySelectorAll('img'));
      const ready = imgs.every((img) => img.complete);
      settledChecks = ready ? settledChecks + 1 : 0;
      if (settledChecks >= 3 || Date.now() - started > timeoutMs) resolve();
      else setTimeout(check, 150);
    };
    setTimeout(check, 250);
  });
}

function nativePrint(orientation: Orientation): boolean {
  const handler = (window as any).webkit?.messageHandlers?.bridgeSwift;
  if (!handler?.postMessage) return false;
  handler.postMessage({ action: 'print', orientation });
  return true;
}

function isAndroidApp(): boolean {
  const cap = (window as any).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

export function PrintModal() {
  const v = vocab.value;
  const cur = currentPage.value;
  const [scope, setScope] = useState<Scope>('page');
  const [pictures, setPictures] = useState(true);
  const [names, setNames] = useState(true);
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [printing, setPrinting] = useState(false);

  const pages = v ? printablePages(v, scope, cur) : [];

  useEffect(() => {
    if (!printing) return;
    const style = document.createElement('style');
    style.textContent = `@page { size: ${orientation}; margin: 10mm; }`;
    document.head.appendChild(style);
    document.body.classList.add('is-printing');
    document.body.dataset.printOrientation = orientation;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setPrinting(false);
    };
    const w = window as any;
    w.__bridgePrintDone = finish;
    window.addEventListener('afterprint', finish);
    const root = document.querySelector<HTMLElement>('.print-root');
    void (root ? waitForImages(root) : Promise.resolve()).then(() => {
      if (finished) return;
      if (nativePrint(orientation)) return;
      try {
        window.print();
      } catch {
        toast(t("Printing isn't available here."), 'error');
        finish();
      }
    });
    return () => {
      window.removeEventListener('afterprint', finish);
      if (w.__bridgePrintDone === finish) delete w.__bridgePrintDone;
      style.remove();
      document.body.classList.remove('is-printing');
      delete document.body.dataset.printOrientation;
    };
  }, [printing]);

  if (!v) return null;

  function close() {
    panel.value = null;
  }

  function start() {
    if (isAndroidApp()) {
      toast(t("Printing isn't available in the Android app yet. Open bridgeaac.org/app in Chrome to print, or export the board."), 'info', undefined, 9000);
      return;
    }
    if (pages.length === 0) return;
    setPrinting(true);
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={t("Print board")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Print board")}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>
        <div class="modal-body">
          <p class="hint">
            {t("Print pages as a paper communication book, for the pool, the beach, a dead battery or a power outage. Each page prints on its own sheet, with buttons in the same places as on screen.")}
          </p>
          <fieldset class="print-options">
            <legend>{t("What to print")}</legend>
            <label class="check-label">
              <input type="radio" name="print-scope" checked={scope === 'page'} onChange={() => setScope('page')} />
              {t("This page ({0})", cur?.name ?? '')}
            </label>
            <label class="check-label">
              <input type="radio" name="print-scope" checked={scope === 'all'} onChange={() => setScope('all')} />
              {t("Every page ({0} sheets)", printablePages(v, 'all', cur).length)}
            </label>
          </fieldset>
          <fieldset class="print-options">
            <legend>{t("Paper")}</legend>
            <label class="check-label">
              <input
                type="radio"
                name="print-orientation"
                checked={orientation === 'landscape'}
                onChange={() => setOrientation('landscape')}
              />
              {t("Landscape")}
            </label>
            <label class="check-label">
              <input
                type="radio"
                name="print-orientation"
                checked={orientation === 'portrait'}
                onChange={() => setOrientation('portrait')}
              />
              {t("Portrait")}
            </label>
          </fieldset>
          <label class="check-label">
            <input type="checkbox" checked={pictures} onChange={(e) => setPictures((e.target as HTMLInputElement).checked)} />
            {t("Show pictures")}
          </label>
          <label class="check-label">
            <input type="checkbox" checked={names} onChange={(e) => setNames((e.target as HTMLInputElement).checked)} />
            {t("Show the page name at the top")}
          </label>
          <p class="hint">{t("Tip: choose \"Save as PDF\" in the print window to keep a copy or send it to someone.")}</p>
          <div class="modal-footer">
            <button type="button" class="btn secondary" onClick={close}>
              {t("Cancel")}
            </button>
            <button type="button" class="btn primary" onClick={start} disabled={printing || pages.length === 0}>
              {printing ? t("Getting pages ready…") : t("Print")}
            </button>
          </div>
        </div>
      </div>
      {printing &&
        createPortal(
          <div class={`print-root print-${orientation}`} aria-hidden="true">
            {pages.map((p) =>
              p.scene ? (
                <PrintScene key={p.id} page={p} names={names} />
              ) : (
                <PrintGrid key={p.id} page={p} pictures={pictures} names={names} />
              ),
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
