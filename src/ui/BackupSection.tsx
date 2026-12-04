import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { boardFileAccept } from '../io/pick';
import { saveFile } from '../io/save';
import { SECURE_BACKUP_EXT, createRecoveryCode } from '../io/secureBackup';
import { flushSave, pendingRestore, toast } from '../state';
import { createFullBackup, getLastBackupAt, getRecoveryCode, markBackedUp, setRecoveryCode } from '../store/fullBackup';

const MIME = 'application/octet-stream';

export function BackupSection() {
  const [code, setCode] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [lastAt, setLastAt] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [wroteDown, setWroteDown] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([getRecoveryCode(), getLastBackupAt()]).then(([c, at]) => {
      if (!alive) return;
      setCode(c);
      setLastAt(at);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function backUp(useCode: string) {
    setBusy(true);
    try {
      await flushSave();
      const { bytes, lineage } = await createFullBackup(useCode);
      const now = new Date();
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
      await saveFile(`BridgeAAC-${day}${SECURE_BACKUP_EXT}`, bytes, MIME);
      await markBackedUp(lineage);
      setLastAt(Date.now());
      toast(t('Backup ready. Keep it in iCloud Drive, Google Drive or another safe place.'), 'success', undefined, 8000);
    } catch (err) {
      if ((err as { name?: string } | null)?.name !== 'AbortError') {
        toast(err instanceof Error ? err.message : t("The backup couldn't be made. Try again."), 'error', undefined, 9000);
      }
    } finally {
      setBusy(false);
    }
  }

  async function finishSetup() {
    if (!draft) return;
    const saved = await setRecoveryCode(draft);
    setCode(saved);
    setDraft(null);
    if (saved !== draft) setShow(true);
    await backUp(saved);
  }

  async function onFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      pendingRestore.value = { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
    } catch {
      toast(t("Couldn't read \"{0}\". Try picking it again.", file.name), 'error');
    }
  }

  const copy = (text: string) =>
    void navigator.clipboard
      ?.writeText(text)
      .then(() => toast(t('Copied'), 'success'))
      .catch(() => undefined);

  return (
    <div class="section-box" style={{ marginTop: '10px' }} data-testid="backup-section">
      <strong>{t('Encrypted backup')}</strong>
      <p class="hint" style={{ margin: '2px 0 8px', lineHeight: 1.5 }}>
        {t('Saves everything in one locked file: boards, photos, recordings, phrases, planner, moods, About me, notes and settings. Keep it in your own iCloud Drive, Google Drive or on a USB drive, and open it on any device to bring your boards there.')}
      </p>

      {draft ? (
        <div role="group" aria-label={t('Your recovery code')}>
          <p style={{ margin: '0 0 6px' }}>
            <strong>{t('Your recovery code')}</strong>
          </p>
          <code class="recovery-code" data-testid="recovery-code">
            {draft}
          </code>
          <p class="hint" style={{ margin: '6px 0' }}>
            {t('Write this down and keep it somewhere safe, away from the device. Without it nobody can open your backups, not even BridgeAAC.')}
          </p>
          <label class="check-label">
            <input type="checkbox" checked={wroteDown} onChange={(e) => setWroteDown((e.target as HTMLInputElement).checked)} />
            {t('I saved my recovery code')}
          </label>
          <div class="inline-row" style={{ gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
            <button type="button" class="btn secondary sm" onClick={() => setDraft(null)}>
              {t('Cancel')}
            </button>
            <button type="button" class="btn secondary sm" onClick={() => copy(draft)}>
              {t('Copy')}
            </button>
            <button type="button" class="btn sm" disabled={!wroteDown || busy} onClick={() => void finishSetup()}>
              {t('Back up now')}
            </button>
          </div>
        </div>
      ) : !loaded ? null : (
        <>
          {code && (
            <p class="hint" style={{ margin: '0 0 8px' }} role="status">
              {busy
                ? t('Making your backup…')
                : t('Last backup: {0}', lastAt ? new Date(lastAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : t('Not yet'))}
            </p>
          )}
          <div class="inline-row" style={{ gap: '8px', flexWrap: 'wrap' }}>
            {code ? (
              <button type="button" class="btn sm" disabled={busy} onClick={() => void backUp(code)}>
                {t('Back up now')}
              </button>
            ) : (
              <button
                type="button"
                class="btn sm"
                onClick={() => {
                  setWroteDown(false);
                  setDraft(createRecoveryCode());
                }}
              >
                {t('Set up encrypted backup')}
              </button>
            )}
            <button type="button" class="btn secondary sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              {t('Restore a backup')}
            </button>
            {code && (
              <button type="button" class="btn secondary sm" aria-expanded={show} onClick={() => setShow(!show)}>
                {show ? t('Hide recovery code') : t('Show recovery code')}
              </button>
            )}
          </div>
          {code && show && (
            <p style={{ margin: '8px 0 0' }}>
              <code class="recovery-code">{code}</code>
            </p>
          )}
        </>
      )}
      <input
        ref={fileRef}
        type="file"
        hidden
        data-testid="restore-file"
        accept={boardFileAccept() ? SECURE_BACKUP_EXT : undefined}
        onChange={(e) => void onFile(e)}
      />
    </div>
  );
}
