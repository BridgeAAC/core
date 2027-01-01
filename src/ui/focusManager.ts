const DIALOG = '[role="dialog"], [role="alertdialog"]';
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function topDialog(shell: HTMLElement): HTMLElement | null {
  const all = Array.from(shell.querySelectorAll<HTMLElement>(DIALOG));
  return all.length ? all[all.length - 1] : null;
}

function layerOf(shell: HTMLElement, dialog: HTMLElement): Element | null {
  let el: Element | null = dialog;
  while (el && el.parentElement !== shell) el = el.parentElement;
  return el;
}

export function installFocusManager(shell: HTMLElement): () => void {
  let current: HTMLElement | null = null;
  const openers: Array<{ dialog: HTMLElement; opener: HTMLElement | null }> = [];
  let inerted: Element[] = [];

  const release = () => {
    for (const el of inerted) el.removeAttribute('inert');
    inerted = [];
  };

  const update = () => {
    const dialog = topDialog(shell);
    if (dialog === current) return;
    release();
    if (current && !current.isConnected) {
      const entry = openers.pop();
      const back = entry?.opener;
      if (back && back.isConnected && !dialog) back.focus();
    }
    current = dialog;
    if (!dialog) return;
    const layer = layerOf(shell, dialog);
    for (const child of Array.from(shell.children)) {
      if (child === layer || child.classList.contains('toast-stack')) continue;
      if (!child.hasAttribute('inert')) {
        child.setAttribute('inert', '');
        inerted.push(child);
      }
    }
    if (!openers.some((o) => o.dialog === dialog)) {
      const active = document.activeElement as HTMLElement | null;
      openers.push({ dialog, opener: active && !dialog.contains(active) ? active : null });
    }
    if (!dialog.contains(document.activeElement)) {
      const first = dialog.querySelector<HTMLElement>('[autofocus]') ?? dialog.querySelector<HTMLElement>(FOCUSABLE);
      if (first) first.focus({ preventScroll: true });
      else {
        if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
        dialog.focus({ preventScroll: true });
      }
    }
  };

  const observer = new MutationObserver(update);
  observer.observe(shell, { childList: true, subtree: true });
  update();
  return () => {
    observer.disconnect();
    release();
  };
}
