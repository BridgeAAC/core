import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { message, panel, saveBeforeRefresh, speaking, toast } from '../state';
import { checkWebUpdate } from '../webUpdate';
import { Icon } from './Icon';

export function WebRefreshButton({ busy }: { busy: boolean }) {
  const [checking, setChecking] = useState(false);
  const request = useRef<AbortController | null>(null);

  useLayoutEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, [busy]);

  async function refresh() {
    if (request.current || busy || speaking.value) return;
    if (message.value && !window.confirm(t("Refreshing clears the current message. Refresh anyway?"))) return;
    const controller = new AbortController();
    request.current = controller;
    setChecking(true);
    try {
      await checkWebUpdate(controller);
      if (!(await saveBeforeRefresh())) {
        toast(t("Couldn't save changes on this device. Export a backup so you don't lose them."), 'error');
        return;
      }
      if (request.current === controller && panel.value === 'settings' && !speaking.value) {
        window.location.reload();
      }
    } catch {
      if (request.current === controller) {
        toast(t("Couldn't refresh BridgeAAC. Check your connection and try again."), 'error');
      }
    } finally {
      if (request.current === controller) request.current = null;
      setChecking(false);
    }
  }

  return (
    <button
      type="button"
      class="btn secondary sm"
      disabled={busy || checking || speaking.value}
      aria-busy={checking}
      onClick={refresh}
    >
      <Icon name="refresh" size={16} />
      {checking ? t("Checking…") : t("Refresh app")}
    </button>
  );
}
