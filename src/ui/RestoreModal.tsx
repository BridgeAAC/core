import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { BackupError, isSecureBackup, normalizeRecoveryCode } from '../io/secureBackup';
import { flushSave, pendingRestore } from '../state';
import {
  getRecoveryCode,
  readFullBackup,
  restoreFullBackup,
  setRecoveryCode,
  type BackupContents,
  type RestoreMode,
  type RestoreResult,
} from '../store/fullBackup';

export function RestoreModal() {
  const file = pendingRestore.value;
  const [entered, setEntered] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [backup, setBackup] = useState<BackupContents | null>(null);
  const [usedCode, setUsedCode] = useState('');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [done, setDone] = useState<RestoreResult | null>(null);
  const [started, setStarted] = useState(false);

  async function open(code: string, quiet = false) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const contents = await readFullBackup(file.bytes, code);
      if (pendingRestore.value !== file) return;
      setBackup(contents);
      setUsedCode(normalizeRecoveryCode(code) ?? code);
    } catch (err) {
      if (pendingRestore.value !== file) return;
      if (!quiet || !(err instanceof BackupError) || err.reason !== 'code') setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setBackup(null);
    setUsedCode('');
    setEntered('');
    setError('');
    setConfirmReplace(false);
    if (!file) return;
    if (!isSecureBackup(file.bytes)) {
      setError(t("That file isn't an encrypted BridgeAAC backup."));
      return;
    }
    let live = true;
    void getRecoveryCode().then((saved) => {
      if (live && saved) void open(saved, true);
    });
    return () => {
      live = false;
    };
  }, [file]);

  if (!file) return null;

  const close = () => {
    if (busy) return;
    if (done || started) window.location.reload();
    else pendingRestore.value = null;
  };

  async function restore(mode: RestoreMode) {
    if (!backup) return;
    setBusy(true);
    setError('');
    try {
      await flushSave();
      setStarted(true);
      const result = await restoreFullBackup(backup, mode);
      await setRecoveryCode(usedCode);
      setDone(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div class="modal-backdrop" onClick={close} data-restoring={busy || done || started ? '' : undefined}>
      <div class="modal-card" role="dialog" aria-modal="true" aria-label={t('Restore a backup')} onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h2>{t('Restore a backup')}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t('Close')} disabled={busy}>
            ×
          </button>
        </div>
        <div class="modal-body">
          {error && (
            <p class="alert-box error" role="alert">
              {error}
            </p>
          )}
          {done ? (
            <>
              <p role="status">
                {t('Restored. Boards added: {0}, updated: {1}, kept as a second copy: {2}, already up to date: {3}.', done.added, done.updated, done.keptBoth, done.unchanged)}
              </p>
              <div class="modal-footer">
                <button type="button" class="btn primary" onClick={close}>
                  {t('Done')}
                </button>
              </div>
            </>
          ) : backup ? (
            <>
              <p>
                {t('Backup from {0}. Boards: {1}.', new Date(backup.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), backup.vocabs.length)}
              </p>
              {confirmReplace ? (
                <div role="group" aria-label={t('Replace everything')}>
                  <p>
                    <strong>{t('Everything on this device will be replaced by the backup. Boards that aren’t in the backup will be deleted. This can’t be undone.')}</strong>
                  </p>
                  <div class="modal-footer">
                    <button type="button" class="btn secondary" disabled={busy} onClick={() => setConfirmReplace(false)}>
                      {t('Cancel')}
                    </button>
                    <button type="button" class="btn danger" disabled={busy} onClick={() => void restore('replace')}>
                      {t('Replace everything')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p class="hint">
                    {t('Add brings in newer boards and keeps everything already here. If a board changed on both devices, you get both copies.')}
                  </p>
                  <div class="modal-footer">
                    <button type="button" class="btn secondary" disabled={busy} onClick={() => setConfirmReplace(true)}>
                      {t('Replace everything')}
                    </button>
                    <button type="button" class="btn primary" disabled={busy} onClick={() => void restore('merge')}>
                      {t('Add to this device')}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            isSecureBackup(file.bytes) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy) void open(entered);
                }}
              >
                <label class="field">
                  <span>{t('Recovery code')}</span>
                  <input
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellcheck={false}
                    value={entered}
                    onInput={(e) => {
                      setEntered((e.target as HTMLInputElement).value);
                      setError('');
                    }}
                  />
                </label>
                <div class="modal-footer">
                  <button type="submit" class="btn primary" disabled={busy || !entered.trim()}>
                    {busy ? t('Opening…') : t('Continue')}
                  </button>
                </div>
              </form>
            )
          )}
        </div>
      </div>
    </div>
  );
}
