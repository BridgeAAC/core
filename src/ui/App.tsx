import { bcp47, t, textDirection, uiLang } from '../i18n/t';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  boot,
  booted,
  editTarget,
  fatalError,
  importBoardFileWithToasts,
  keyboardOpen,
  mode,
  movingButton,
  panel,
  pendingRestore,
  pinRequest,
  redo,
  requireUnlock,
  unlockedEdit,
  toast,
  toasts,
  undo,
  vocab,
  whenIdle,
  showText,
} from '../state';
import { setSettingsPin, settings } from '../settings';
import {
  clearFailedAttempts,
  lockoutSeconds,
  recordFailedAttempt,
  secretNeedsRehash,
  verifySecret,
} from '../store/secure';
import { getLanguageInfo, isBuiltInLanguage, resolveActiveLang } from '../i18n';
import { OverlayScanner } from './OverlayScanner';
import { installTouchGuard } from './touchGuard';
import { installFocusManager } from './focusManager';
import { EditToolbar, FocusBar, MessageControls, MessageDisplay, LowVolumeBanner, ModelingBanner, NavRow, PredictionStrip, TopBar } from './TopBar';
import { QuickBar } from './QuickPhrases';
import { Board } from './Board';
import { KeyboardModal } from './KeyboardModal';
import { lazyView, preloadViews } from './lazy';

import { initNativeBridge } from '../native';
const ButtonEditorModal = lazyView(() => import('./ButtonEditorModal').then((m) => m.ButtonEditorModal));
const VocabModal = lazyView(() => import('./VocabModal').then((m) => m.VocabModal));
const PagesModal = lazyView(() => import('./PagesModal').then((m) => m.PagesModal));
const PageSettingsModal = lazyView(() => import('./PagesModal').then((m) => m.PageSettingsModal));
const SettingsModal = lazyView(() => import('./SettingsModal').then((m) => m.SettingsModal));
const MessagesModal = lazyView(() => import('./MessagesModal').then((m) => m.MessagesModal));
const RestoreModal = lazyView(() => import('./RestoreModal').then((m) => m.RestoreModal));
const ToolsModal = lazyView(() => import('./ToolsModal').then((m) => m.ToolsModal));
const ShowTextView = lazyView(() => import('./ShowText').then((m) => m.ShowText));
const InstallModal = lazyView(() => import('./InstallModal').then((m) => m.InstallModal));
const UsageModal = lazyView(() => import('./UsageModal').then((m) => m.UsageModal));
const PrintModal = lazyView(() => import('./PrintModal').then((m) => m.PrintModal));
const PageSetModal = lazyView<{ isOnboarding?: boolean }>(() => import('./PageSetModal').then((m) => m.PageSetModal));

function PinModal() {
  const req = pinRequest.value;
  const [entered, setEntered] = useState('');
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState(false);
  if (!req) return null;

  async function submit(e: Event) {
    e.preventDefault();
    if (checking) return;
    const wait = lockoutSeconds('pin');
    if (wait) {
      setErr(t('Too many tries. Wait {0} seconds.', wait));
      return;
    }
    setChecking(true);
    const ok = await verifySecret(entered.trim(), settings.value.pin);
    setChecking(false);
    if (ok) {
      clearFailedAttempts('pin');
      if (secretNeedsRehash(settings.value.pin)) void setSettingsPin(entered.trim()).catch(() => undefined);
      pinRequest.value = null;
      setEntered('');
      setErr('');
      req!.run();
    } else {
      const locked = recordFailedAttempt('pin');
      setEntered('');
      setErr(locked ? t('Too many tries. Wait {0} seconds.', locked) : t("That's not the PIN."));
    }
  }

  return (
    <div class="modal-backdrop" onClick={() => (pinRequest.value = null)}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={t("Enter PIN")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Enter PIN")}</h2>
          <button
            type="button"
            class="icon-close"
            onClick={() => (pinRequest.value = null)}
            aria-label={t("Close")}
          >
            ×
          </button>
        </div>
        <form class="modal-body" onSubmit={(e) => void submit(e)}>
          <label class="field">
            <span>{t("Enter your PIN to unlock:")}</span>
            <input
              type="password"
              value={entered}
              onInput={(e) => {
                setEntered((e.target as HTMLInputElement).value);
                setErr('');
              }}
              autoFocus
            />
          </label>
          {err && <p class="alert-box error">{err}</p>}
          <div class="modal-footer" style={{ marginTop: '12px' }}>
            <button type="button" class="btn secondary" onClick={() => (pinRequest.value = null)}>
              {t("Cancel")}
            </button>
            <button type="submit" class="btn primary" disabled={checking}>
              {checking ? t("Checking…") : t("Unlock")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function closeTopOverlay(): boolean {
  if (pinRequest.value) {
    pinRequest.value = null;
  } else if (showText.value) {
    showText.value = null;
  } else if (pendingRestore.value) {
    if (document.querySelector('[data-restoring]')) return true;
    pendingRestore.value = null;
  } else if (editTarget.value) {
    editTarget.value = null;
  } else if (movingButton.value) {
    movingButton.value = null;
  } else if (keyboardOpen.value) {
    keyboardOpen.value = false;
  } else if (panel.value) {
    panel.value = null;
  } else {
    return false;
  }
  return true;
}

function overlayKey(): string {
  return [
    pinRequest.value ? 'pin' : '',
    showText.value !== null ? 'show' : '',
    pendingRestore.value ? 'restore' : '',
    editTarget.value ? 'edit' : '',
    movingButton.value ? 'move' : '',
    keyboardOpen.value ? 'kb' : '',
    panel.value ?? '',
  ]
    .filter(Boolean)
    .join('|');
}

const FONT_STACKS: Record<string, string> = {
  system:
    "system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, sans-serif, 'Apple Color Emoji', 'Noto Color Emoji'",
  rounded:
    "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Quicksand', 'Varela Round', system-ui, sans-serif, 'Apple Color Emoji'",
  dyslexic:
    "'OpenDyslexic', 'Atkinson Hyperlegible', 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif, 'Apple Color Emoji'",
  serif: "Georgia, 'Iowan Old Style', 'Palatino Linotype', Cambria, serif, 'Apple Color Emoji'",
  mono: "ui-monospace, 'SFMono-Regular', 'JetBrains Mono', Menlo, Consolas, monospace, 'Apple Color Emoji'",
};

function AppLayout() {
  const s = settings.value;
  const layout = s.layout || 'classic';
  const pictures = layout === 'strip' || !!s.messageSymbols;
  const openVocabs = () => requireUnlock(() => (panel.value = 'vocabs'));

  if (layout === 'tabs') {
    return (
      <>
        <header class="topbar">
          <EditToolbar />
          <div class="message-bar">
            <MessageDisplay pictures={pictures} />
            <MessageControls />
          </div>
          <PredictionStrip />
        </header>
        <ModelingBanner />
        <LowVolumeBanner />
        <QuickBar />
        <Board />
        <footer class="bottombar">
          <NavRow onQuickImport={openVocabs} placement="bottom" />
        </footer>
      </>
    );
  }

  if (layout === 'rail') {
    return (
      <>
        <header class="topbar">
          <NavRow onQuickImport={openVocabs} />
          <EditToolbar />
          <div class="message-bar">
            <MessageDisplay pictures={pictures} />
          </div>
          <PredictionStrip />
        </header>
        <ModelingBanner />
        <LowVolumeBanner />
        <QuickBar />
        <div class="layout-body">
          <Board />
          <aside class="control-rail">
            <MessageControls orientation="column" />
          </aside>
        </div>
      </>
    );
  }

  if (layout === 'focus') {
    return (
      <>
        <header class="topbar">
          <FocusBar onQuickImport={openVocabs} pictures={pictures} />
          <EditToolbar />
          <PredictionStrip />
        </header>
        <ModelingBanner />
        <LowVolumeBanner />
        <QuickBar />
        <Board />
      </>
    );
  }

  return (
    <>
      <TopBar onQuickImport={openVocabs} pictures={pictures} />
      <ModelingBanner />
      <LowVolumeBanner />
      <QuickBar />
      <Board />
    </>
  );
}

export function App() {
  const s = settings.value;
  const theme = s.theme;
  const iface = uiLang();
  const community = iface !== 'en' && !isBuiltInLanguage(iface);
  const lang = community ? bcp47(iface) : resolveActiveLang(vocab.value?.locale);
  const dir = community ? textDirection(iface) : getLanguageInfo(lang).dir;

  useEffect(() => {
    void boot().then(() => whenIdle(() => void preloadViews()));
  }, []);

  useEffect(() => installTouchGuard(), []);

  useEffect(() => {
    if (!booted.value) return;
    const shell = document.querySelector<HTMLElement>('.app-shell');
    return shell ? installFocusManager(shell) : undefined;
  }, [booted.value]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-color-coding', s.colorCoding || 'default');
    root.setAttribute('data-reduced-motion', s.reducedMotion ? 'true' : 'false');
    root.setAttribute('data-high-focus', s.highContrastFocus ? 'true' : 'false');
    root.setAttribute('data-font', s.fontFamily || 'system');
    root.style.setProperty('--app-font', FONT_STACKS[s.fontFamily] || FONT_STACKS.system);
    if (s.accentColor && theme !== 'contrast') {
      root.style.setProperty('--accent', s.accentColor);
    } else {
      root.style.removeProperty('--accent');
    }
    if (s.scanColor && theme !== 'contrast') {
      root.style.setProperty('--scan-outline', s.scanColor);
    } else {
      root.style.removeProperty('--scan-outline');
    }
    root.style.setProperty('--btn-radius', `${s.buttonRadius ?? 12}px`);
    root.style.setProperty('--icon-scale', String(s.iconScale ?? 1));
  }, [
    theme,
    s.colorCoding,
    s.reducedMotion,
    s.highContrastFocus,
    s.fontFamily,
    s.accentColor,
    s.scanColor,
    s.buttonRadius,
    s.iconScale,
  ]);

  const openOverlays = overlayKey();
  const backGuard = useRef(false);

  useEffect(() => {
    if (!openOverlays || backGuard.current) return;
    try {
      history.pushState({ bridgeOverlay: true }, '');
      backGuard.current = true;
    } catch {}
  }, [openOverlays]);

  useEffect(() => {
    function onPopState() {
      backGuard.current = false;
      closeTopOverlay();
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
  }, [lang, dir]);

  useEffect(() => {
    function onDragOver(e: DragEvent) {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    }
    async function onDrop(e: DragEvent) {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (panel.value === 'vocabs') return;
      e.preventDefault();
      const bytes = new Uint8Array(await file.arrayBuffer());
      unlockedEdit(() => void importBoardFileWithToasts({ name: file.name, bytes }));
    }
    const anyWin = window as any;
    if (anyWin.launchQueue?.setConsumer) {
      anyWin.launchQueue.setConsumer(async (launchParams: any) => {
        const handle = launchParams?.files?.[0];
        if (!handle?.getFile) return;
        const file: File = await handle.getFile();
        await importBoardFileWithToasts({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
      });
    }
    if (anyWin.bridgeDesktop?.onOpenFile) {
      anyWin.bridgeDesktop.onOpenFile((payload: { name: string; bytes: Uint8Array }) =>
        importBoardFileWithToasts(payload),
      );
    }
    anyWin.__bridgeImportFromNative = async (name: string, path: string) => {
      if (!path) {
        toast(t("Couldn't read \"{0}\". If it's in iCloud, open it once in Files so it downloads, then try again.", name), 'error', undefined, 9000);
        return;
      }
      try {
        const res = await fetch(path, { cache: 'no-store' });
        if (!res.ok) throw new Error(t("HTTP {0}", res.status));
        await importBoardFileWithToasts({ name, bytes: new Uint8Array(await res.arrayBuffer()) });
      } catch {
        toast(t("Couldn't read \"{0}\". Try picking it again.", name), 'error');
      }
    };
    initNativeBridge();
    try {
      anyWin.webkit?.messageHandlers?.bridgeSwift?.postMessage?.({ action: 'ready' });
    } catch {}

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (closeTopOverlay()) e.preventDefault();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (mode.value === 'edit' && (e.ctrlKey || e.metaKey) && !panel.value && !editTarget.value) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        }
      }
    }

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (fatalError.value) {
    return (
      <div class="boot-screen error">
        <h1>{t("BridgeAAC Error")}</h1>
        <p>{fatalError.value}</p>
      </div>
    );
  }

  if (!booted.value) {
    return (
      <div class="boot-screen">
        <div class="spinner" />
        <p>{t("Loading...")}</p>
      </div>
    );
  }

  return (
    <div class="app-shell" data-layout={s.layout || 'classic'}>
      <AppLayout />

      {panel.value === 'vocabs' && <VocabModal />}
      {panel.value === 'pages' && <PagesModal />}
      {panel.value === 'pageSettings' && <PageSettingsModal />}
      {panel.value === 'settings' && <SettingsModal />}
      {panel.value === 'messages' && <MessagesModal />}
      {panel.value === 'tools' && <ToolsModal />}
      {panel.value === 'help' && <InstallModal />}
      {panel.value === 'usage' && <UsageModal />}
      {panel.value === 'print' && <PrintModal />}
      {showText.value && <ShowTextView />}
      {(!s.onboarded || panel.value === 'pageset') && (
        <PageSetModal isOnboarding={!s.onboarded} />
      )}
      <KeyboardModal />
      {editTarget.value && <ButtonEditorModal />}
      {pendingRestore.value && <RestoreModal />}
      <PinModal />
      <OverlayScanner />

      <div class="toast-stack" aria-live="polite">
        {toasts.value.map((t) => (
          <div key={t.id} class={`toast toast-${t.kind}`}>
            <span>{t.text}</span>
            {t.action && (
              <button
                type="button"
                class="toast-action"
                onClick={() => {
                  t.action?.run();
                  toasts.value = toasts.value.filter((x) => x.id !== t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
