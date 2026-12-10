import { t } from '../i18n/t';
import { useRef, useState } from 'preact/hooks';
import {
  flushSave,
  importBoardFile,
  installStarter,
  openVocab,
  panel,
  refreshVocabList,
  toast,
  vocab,
  vocabList,
} from '../state';
import {
  deleteVocab,
  getAssetsForVocab,
  loadVocab,
  saveVocab,
} from '../store/db';
import { forgetAssetsWithPrefix } from '../store/assets';
import { createBlankVocabulary } from '../data/starter';
import { boardFileAccept, pickBoardFile } from '../io/pick';
import { exportBridge } from '../io/bridge';
import { exportObz } from '../io/obf';
import { exportCe } from '../io/ce';
import { embedBuiltInPictures } from '../io/embed';
import { SUPPORTED_LANGUAGES, type LangCode } from '../i18n';
import type { ImportResult } from '../model';
import { saveFile } from '../io/save';
import { forgetBoardSetup } from '../boardSetup';
import { renameVocabulary } from '../edit';

function downloadBytes(filename: string, bytes: Uint8Array, mime = 'application/octet-stream') {
  return saveFile(filename, bytes, mime);
}

export function VocabModal() {
  const list = vocabList.value;
  const active = vocab.value;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [importing, setImporting] = useState(false);
  const [progressFrac, setProgressFrac] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [lastImport, setLastImport] = useState<ImportResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newVocabName, setNewVocabName] = useState('');
  const [newRows, setNewRows] = useState(6);
  const [newCols, setNewCols] = useState(8);
  const [newLocale, setNewLocale] = useState<LangCode>('en');
  const [starterLocale, setStarterLocale] = useState<LangCode>('en');
  const [dragOver, setDragOver] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

  async function saveName() {
    if (!renaming) return;
    const name = renaming.name.trim();
    setRenaming(null);
    if (!name) return;
    if (renaming.id === active?.id) {
      renameVocabulary(name);
      await flushSave();
    } else {
      const v = await loadVocab(renaming.id);
      if (!v || v.name === name) return;
      await saveVocab({ ...v, name, updatedAt: Date.now() });
      await refreshVocabList();
    }
  }

  function close() {
    panel.value = null;
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    setLastImport(null);
    setImporting(true);
    setProgressFrac(0.02);
    setProgressMsg(`Reading ${file.name}…`);
    try {
      const res = await importBoardFile(
        { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) },
        (frac, msg) => {
          setProgressFrac(frac);
          setProgressMsg(msg);
        },
      );
      setLastImport(res);
      toast(t("Opened \"{0}\" ({1} pages)", res.vocab.name, res.stats.pages), 'success');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setImporting(false);
    }
  }

  async function handleExport(id: string, format: 'ce' | 'obz' | 'bridge') {
    const v = id === active?.id ? active : await loadVocab(id);
    if (!v) return;
    const safeName = (v.name || 'vocabulary').replace(/[^a-zA-Z0-9_-]+/g, '_');
    try {
      const assets = await getAssetsForVocab(v.id);
      if (format === 'bridge') {
        const bytes = exportBridge(v, assets);
        await downloadBytes(`${safeName}.bridge`, bytes, 'application/zip');
        toast(t("Exported {0}.bridge", safeName), 'success');
      } else {
        const packed = await embedBuiltInPictures(v, new Map(assets.map((a) => [a.id, a])));
        const bytes = format === 'obz' ? exportObz(packed.vocab, packed.assetsById) : await exportCe(packed.vocab, packed.assetsById);
        await downloadBytes(`${safeName}.${format}`, bytes, 'application/zip');
        toast(t("Exported {0}.{1}", safeName, format), 'success');
      }
    } catch (e) {
      toast(t("Couldn't export {0}.{1}: {2}", safeName, format, e instanceof Error ? e.message : String(e)), 'error');
    }
  }

  async function handleCreateBlank(e: Event) {
    e.preventDefault();
    const blank = createBlankVocabulary(
      newVocabName.trim() || 'My Vocabulary',
      newRows,
      newCols,
      newLocale,
    );
    await saveVocab(blank);
    await refreshVocabList();
    await openVocab(blank.id);
    setNewVocabName('');
    toast(t("Created \"{0}\"", blank.name), 'success');
    close();
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t("Vocabularies")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Vocabularies")}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>

        <div class="modal-body">
          <div
            class={`import-dropzone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) void handleFile(f);
            }}
            onClick={() => pickBoardFile(fileInputRef.current)}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={boardFileAccept()}
              style={{ display: 'none' }}
              onChange={(e) => void handleFile((e.target as HTMLInputElement).files?.[0])}
            />
            <div class="drop-title">
              <strong>{t("Import a board")}</strong>
            </div>
            <div class="drop-sub">
              {t(".ce, .wf, .c4v, .obf, .obz or .bridge. Tap to choose a file, or drag one here.")}
            </div>
          </div>

          {importing && (
            <div class="progress-card" role="status">
              <div class="progress-bar-track">
                <div
                  class="progress-bar-fill"
                  style={{ width: `${Math.round(progressFrac * 100)}%` }}
                />
              </div>
              <div class="progress-text">
                {Math.round(progressFrac * 100)}% - {progressMsg}
              </div>
            </div>
          )}

          {errorMsg && (
            <div class="alert-box error" role="alert">
              <strong>{t("Import Error:")}</strong> {errorMsg}
            </div>
          )}

          {lastImport && (
            <div class="alert-box success" role="status">
              <div>
                <strong>{t("Loaded \"{0}\"", lastImport.vocab.name)}</strong> ({lastImport.stats.pages.toLocaleString()}{' '}
                {t("pages, {0} buttons,", lastImport.stats.buttons.toLocaleString())}{' '}
                {t("{0} embedded images,", lastImport.stats.images.toLocaleString())}{' '}
                {t("{0} sounds)", lastImport.stats.sounds.toLocaleString())}
              </div>
              {lastImport.warnings.map((w, i) => (
                <div key={i} class="import-warning">
                  {t("Note: {0}", w)}
                </div>
              ))}
              <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" class="btn primary" onClick={close}>
                  {t("Open Board")}
                </button>
              </div>
            </div>
          )}

          <div class="section-box">
            <div class="section-head" style={{ flexWrap: 'wrap', gap: '8px' }}>
              <strong>{t("On this device ({0})", list.length)}</strong>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  aria-label={t("Starter board language")}
                  value={starterLocale}
                  onChange={(e) =>
                    setStarterLocale((e.target as HTMLSelectElement).value as LangCode)
                  }
                  style={{ padding: '5px 8px', borderRadius: '6px', fontSize: '0.84rem' }}
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.englishName})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  class="sm-btn"
                  onClick={() => {
                    panel.value = 'pageset';
                  }}
                  title={t("Core 50 or BridgeWords 42, 60, 84 or 108")}
                >
                  {t("Choose starting board")}
                </button>
                <button
                  type="button"
                  class="sm-btn"
                  onClick={async () => {
                    const id = await installStarter(starterLocale);
                    await openVocab(id);
                    const info = SUPPORTED_LANGUAGES.find((l) => l.code === starterLocale);
                    toast(t("Added {0} Vocabulary", info?.nativeName ?? 'Starter'), 'success');
                  }}
                >
                  {t("+ Add Starter Board")}
                </button>
              </div>
            </div>

            <div class="vocab-list">
              {list.map((item) => {
                const isCurrent = item.id === active?.id;
                return (
                  <div key={item.id} class={`vocab-row ${isCurrent ? 'current' : ''}`}>
                    <div class="vocab-info">
                      <div class="vocab-title">
                        {renaming?.id === item.id ? (
                          <form
                            class="vocab-rename"
                            onSubmit={(e) => {
                              e.preventDefault();
                              void saveName();
                            }}
                          >
                            <input
                              type="text"
                              aria-label={t("Board name")}
                              value={renaming.name}
                              maxLength={80}
                              ref={(el) => el?.focus()}
                              onInput={(e) => setRenaming({ id: item.id, name: (e.target as HTMLInputElement).value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  e.stopPropagation();
                                  setRenaming(null);
                                }
                              }}
                            />
                            <button type="submit" class="btn primary sm">
                              {t("Save")}
                            </button>
                            <button type="button" class="sm-btn" onClick={() => setRenaming(null)}>
                              {t("Cancel")}
                            </button>
                          </form>
                        ) : (
                          <strong>{item.name}</strong>
                        )}
                        <span class={`source-tag tag-${item.kind}`}>{item.kind}</span>
                        {isCurrent && <span class="active-pill">{t("Active")}</span>}
                      </div>
                      <div class="vocab-meta">
                        {t("{0} pages, {1} buttons", item.pages.toLocaleString(), item.buttons.toLocaleString())}
                        {item.filename ? ` (${item.filename})` : ''}
                      </div>
                    </div>

                    <div class="vocab-actions">
                      {!isCurrent && (
                        <button
                          type="button"
                          class="btn primary sm"
                          onClick={async () => {
                            const changed = await openVocab(item.id);
                            toast(
                              changed ? t("Switched to \"{0}\" and its setup", item.name) : t("Switched to \"{0}\"", item.name),
                              'info',
                            );
                            close();
                          }}
                        >
                          {t("Open")}
                        </button>
                      )}
                      {isCurrent && (
                        <button type="button" class="sm-btn" onClick={() => (panel.value = 'print')}>
                          {t("Print")}
                        </button>
                      )}
                      <button
                        type="button"
                        class="sm-btn"
                        onClick={() => setRenaming({ id: item.id, name: item.name })}
                        title={t("Name it after the person who uses it")}
                      >
                        {t("Rename")}
                      </button>
                      <button
                        type="button"
                        class="sm-btn"
                        onClick={() => void handleExport(item.id, 'ce')}
                        title={t("Export as compatible .ce file")}
                      >
                        {t("Export .ce")}
                      </button>
                      <button
                        type="button"
                        class="sm-btn"
                        onClick={() => void handleExport(item.id, 'obz')}
                        title={t("Export as Open Board .obz file")}
                      >
                        {t("Export .obz")}
                      </button>
                      <button
                        type="button"
                        class="sm-btn"
                        onClick={() => void handleExport(item.id, 'bridge')}
                        title={t("Export as BridgeAAC .bridge backup")}
                      >
                        {t("Export .bridge")}
                      </button>
                      {list.length > 1 && (
                        <button
                          type="button"
                          class="sm-btn danger-text"
                          onClick={async () => {
                            await deleteVocab(item.id);
                            forgetAssetsWithPrefix(`${item.id}:`);
                            forgetBoardSetup(item.id);
                            await refreshVocabList();
                            if (isCurrent && vocabList.value[0]) {
                              await openVocab(vocabList.value[0].id);
                            }
                            toast(t("Deleted \"{0}\"", item.name), 'info');
                          }}
                          title={t("Delete vocabulary")}
                        >
                          {t("Delete")}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form class="section-box" onSubmit={(e) => void handleCreateBlank(e)}>
            <strong>{t("New blank vocabulary")}</strong>
            <div class="inline-row" style={{ marginTop: '8px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder={t("Vocabulary name")}
                value={newVocabName}
                onInput={(e) => setNewVocabName((e.target as HTMLInputElement).value)}
              />
              <select
                aria-label={t("Vocabulary language")}
                value={newLocale}
                onChange={(e) => setNewLocale((e.target as HTMLSelectElement).value as LangCode)}
                style={{ padding: '6px 8px', borderRadius: '6px' }}
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
              <label class="inline-num">
                {t("Cols:")}
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newCols}
                  onInput={(e) => setNewCols(Number((e.target as HTMLInputElement).value) || 8)}
                />
              </label>
              <label class="inline-num">
                {t("Rows:")}
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newRows}
                  onInput={(e) => setNewRows(Number((e.target as HTMLInputElement).value) || 6)}
                />
              </label>
              <button type="submit" class="btn secondary">
                {t("Create")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
