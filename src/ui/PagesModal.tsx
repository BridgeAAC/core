import { t } from '../i18n/t';
import { useMemo, useState } from 'preact/hooks';
import type { Button, ID, Page, Vocabulary } from '../model';
import {
  currentPage,
  enterEditMode,
  goHome,
  gotoPage,
  mode,
  panel,
  toast,
  unlockedEdit,
  vocab,
} from '../state';
import { putAssets } from '../store/db';
import { Icon } from './Icon';
import {
  addBackButtons,
  addPage,
  addScenePage,
  firstFreeCell,
  newButton,
  saveButton,
  setSceneImage,
  uid,
  backButtonSpot,
  deletePage,
  hasBackButton,
  duplicatePage,
  resizePage,
  searchButtons,
  setHomePage,
  setPageProps,
} from '../edit';
import { guidedPath, type GuidedStep } from './Board';
import { resolveActiveLang, ui } from '../i18n';

function computeShortestPaths(v: Vocabulary): Map<ID, GuidedStep[]> {
  const paths = new Map<ID, GuidedStep[]>();
  const homeId = v.homePageId;
  paths.set(homeId, []);
  const pageById = new Map<ID, Page>(v.pages.map((p) => [p.id, p]));
  const queue: ID[] = [homeId];

  while (queue.length > 0) {
    const curId = queue.shift()!;
    const curPage = pageById.get(curId);
    if (!curPage) continue;
    const baseSteps = paths.get(curId)!;

    for (const b of curPage.buttons) {
      if (b.hidden) continue;
      for (const act of b.actions) {
        if (act.type === 'navigate' && !paths.has(act.pageId) && pageById.has(act.pageId)) {
          paths.set(act.pageId, [
            ...baseSteps,
            { pageId: curId, buttonId: b.id, label: b.label || b.message || 'Folder' },
          ]);
          queue.push(act.pageId);
        }
      }
    }
  }
  return paths;
}

export function PagesModal() {
  const v = vocab.value;
  const cur = currentPage.value;
  if (!v) return null;

  const [tab, setTab] = useState<'find' | 'pages'>('find');
  const [wordQuery, setWordQuery] = useState('');
  const [pageQuery, setPageQuery] = useState('');
  const [showHiddenPages, setShowHiddenPages] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');

  const shortestPaths = useMemo(() => computeShortestPaths(v), [v]);
  const wordHits = useMemo(() => searchButtons(wordQuery, 50), [v, wordQuery]);

  const filteredPages = useMemo(() => {
    const q = pageQuery.trim().toLowerCase();
    return v.pages.filter((p) => {
      if (!showHiddenPages && p.hidden && p.id !== v.homePageId) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q);
    });
  }, [v, pageQuery, showHiddenPages]);

  function close() {
    panel.value = null;
  }

  async function addScene(file: File | undefined) {
    if (!file || !v) return;
    const image = await storePhoto(v.id, file);
    if (!image) return;
    const name = newPageTitle.trim() || t("Photo scene");
    const id = addScenePage(name, image);
    if (mode.value === 'edit' && cur && !cur.scene) {
      const spot = firstFreeCell(cur);
      if (spot) {
        saveButton(
          cur.id,
          newButton(spot.row, spot.col, {
            label: name,
            image,
            style: { bg: '#80cbc4', border: '#3d968e', bold: true },
            actions: [{ type: 'navigate', pageId: id }],
          }),
        );
      }
    }
    setNewPageTitle('');
    gotoPage(id);
    close();
    if (mode.value !== 'edit') enterEditMode();
    toast(t("Drag across the photo to draw a spot that speaks."), 'info', undefined, 7000);
  }

  function startGuide(page: Page, button: Button) {
    const prefix = shortestPaths.get(page.id);
    if (!prefix) {
      gotoPage(page.id);
      guidedPath.value = [
        { pageId: page.id, buttonId: button.id, label: button.label || button.message || '' },
      ];
    } else {
      goHome();
      guidedPath.value = [
        ...prefix,
        { pageId: page.id, buttonId: button.id, label: button.label || button.message || '' },
      ];
    }
    close();
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t("Find a Word and Page Browser")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <div class="tab-strip">
            <button
              type="button"
              class={`tab-btn ${tab === 'find' ? 'active' : ''}`}
              onClick={() => setTab('find')}
            >
              {t("Find a Word")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'pages' ? 'active' : ''}`}
              onClick={() => setTab('pages')}
            >
              {t("All Pages ({0})", v.pages.length)}
            </button>
          </div>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>

        <div class="modal-body">
          {tab === 'find' ? (
            <div>
              <label class="field">
                <span>{t("Search for a word to see the button sequence from Home:")}</span>
                <input
                  type="search"
                  value={wordQuery}
                  onInput={(e) => setWordQuery((e.target as HTMLInputElement).value)}
                  placeholder={t("Search word or phrase...")}
                  autoFocus
                />
              </label>

              {wordQuery.trim() === '' ? (
                <p class="hint" style={{ marginTop: '12px' }}>
                  {t("Type a word to search all {0} pages of {1}.", v.pages.length.toLocaleString(), v.name)}
                </p>
              ) : wordHits.length === 0 ? (
                <p class="hint" style={{ marginTop: '12px' }}>
                  {t("No buttons matching \"{0}\" were found.", wordQuery)}
                </p>
              ) : (
                <div class="find-results">
                  {wordHits.map(({ page, button }) => {
                    const navSteps = shortestPaths.get(page.id);
                    const fullSteps = navSteps
                      ? [...navSteps.map((s) => s.label), button.label || button.message || '']
                      : null;
                    return (
                      <div key={`${page.id}:${button.id}`} class="find-row">
                        <div class="find-info">
                          <div class="find-word">
                            <strong>{button.label}</strong>
                            {button.message && button.message !== button.label && (
                              <span class="find-msg"> ("{button.message}")</span>
                            )}
                            <span class="find-page-badge">on {page.name}</span>
                          </div>
                          <div class="find-path">
                            {fullSteps ? (
                              <span>
                                {t("Home >")}{' '}
                                {fullSteps.map((lbl, idx) => (
                                  <span key={idx} class="path-pill">
                                    {idx > 0 ? ' > ' : ''}
                                    {lbl}
                                  </span>
                                ))}
                              </span>
                            ) : (
                              <span class="hint">{t("Page \"{0}\"", page.name)}</span>
                            )}
                          </div>
                        </div>
                        <div class="find-actions">
                          <button
                            type="button"
                            class="btn primary sm"
                            onClick={() => startGuide(page, button)}
                            title={t("Go to Home and highlight each button step by step")}
                          >
                            {t("Guide Me")}
                          </button>
                          <button
                            type="button"
                            class="sm-btn"
                            onClick={() => {
                              gotoPage(page.id);
                              close();
                            }}
                          >
                            {t("Open Page")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div class="inline-row" style={{ marginBottom: '10px' }}>
                <input
                  type="search"
                  placeholder={t("Filter pages by name...")}
                  value={pageQuery}
                  onInput={(e) => setPageQuery((e.target as HTMLInputElement).value)}
                />
                <label class="check-label">
                  <input
                    type="checkbox"
                    checked={showHiddenPages}
                    onChange={(e) => setShowHiddenPages((e.target as HTMLInputElement).checked)}
                  />
                  {t("Show template/hidden pages")}
                </label>
              </div>

              <div class="inline-row" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  placeholder={t("New page name...")}
                  value={newPageTitle}
                  onInput={(e) => setNewPageTitle((e.target as HTMLInputElement).value)}
                />
                <button
                  type="button"
                  class="btn secondary sm"
                  onClick={() => {
                    const name = newPageTitle.trim() || 'New Page';
                    unlockedEdit(() => {
                      const linked = mode.value === 'edit' && !!cur && !!firstFreeCell(cur);
                      const id = addPage(name, cur?.rows ?? 6, cur?.cols ?? 8, {
                        linkFromCurrent: mode.value === 'edit',
                      });
                      setNewPageTitle('');
                      gotoPage(id);
                      if (linked) toast(t("Created page \"{0}\"", name), 'success');
                      else toast(t("Created page \"{0}\". No button opens it yet. In Edit, add a folder button that links to it.", name), 'info', undefined, 10_000);
                      close();
                    });
                  }}
                >
                  {t("+ Add Page")}
                </button>
                <label class="btn secondary sm" style={{ cursor: 'pointer' }}>
                  <Icon name="photo" size={16} /> {t("+ Add Photo Scene")}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const input = e.target as HTMLInputElement;
                      const file = input.files?.[0];
                      input.value = '';
                      unlockedEdit(() => void addScene(file));
                    }}
                  />
                </label>
                <button type="button" class="btn secondary sm" onClick={() => (panel.value = 'print')}>
                  <Icon name="print" size={16} /> {t("Print")}
                </button>
              </div>

              <div class="page-list">
                {filteredPages.map((p) => {
                  const isHome = p.id === v.homePageId;
                  const isCurrent = p.id === cur?.id;
                  return (
                    <div key={p.id} class={`vocab-row ${isCurrent ? 'current' : ''}`}>
                      <div class="vocab-info">
                        <div class="vocab-title">
                          <strong>{p.name}</strong>
                          {isHome && <span class="active-pill">{t("Home")}</span>}
                          {p.hidden && <span class="source-tag">{t("Hidden")}</span>}
                        </div>
                        <div class="vocab-meta">
                          {p.scene
                            ? t("Photo scene, {0} spots", p.buttons.filter((b) => b.hotspot).length)
                            : t("{0}×{1} grid, {2} buttons", p.cols, p.rows, p.buttons.length)}
                        </div>
                      </div>
                      <div class="vocab-actions">
                        <button
                          type="button"
                          class="btn primary sm"
                          onClick={() => {
                            gotoPage(p.id);
                            close();
                          }}
                        >
                          {t("Open")}
                        </button>
                        {!isHome && mode.value === 'edit' && (
                          <button
                            type="button"
                            class="sm-btn"
                            onClick={() => {
                              setHomePage(p.id);
                              toast(t("Set \"{0}\" as Home page", p.name), 'success');
                            }}
                          >
                            {t("Set Home")}
                          </button>
                        )}
                        {mode.value === 'edit' && (
                          <>
                            <button
                              type="button"
                              class="sm-btn"
                              onClick={() => {
                                const copyId = duplicatePage(p.id);
                                if (copyId) toast(t("Duplicated \"{0}\"", p.name), 'success');
                              }}
                            >
                              {t("Duplicate")}
                            </button>
                            {v.pages.length > 1 && (
                              <button
                                type="button"
                                class="sm-btn danger-text"
                                onClick={() => {
                                  deletePage(p.id);
                                  toast(t("Deleted page \"{0}\"", p.name), 'info');
                                }}
                              >
                                {t("Delete")}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PageSettingsModal() {
  const pg = currentPage.value;
  if (!pg) return null;

  const [name, setName] = useState(pg.name);
  const [cols, setCols] = useState(pg.cols);
  const [rows, setRows] = useState(pg.rows);
  const [bg, setBg] = useState(pg.bg || '#e8edf5');

  function close() {
    panel.value = null;
  }

  function handleSave(e: Event) {
    e.preventDefault();
    setPageProps(pg!.id, { name: name.trim() || pg!.name, bg });
    if (cols !== pg!.cols || rows !== pg!.rows) {
      resizePage(pg!.id, rows, cols);
    }
    toast(t("Page settings updated"), 'success');
    close();
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={t("Page Grid Settings")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Page settings")}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>

        <form class="modal-body" onSubmit={handleSave}>
          <label class="field">
            <span>{t("Page Name")}</span>
            <input
              type="text"
              value={name}
              onInput={(e) => setName((e.target as HTMLInputElement).value)}
            />
          </label>

          {pg.scene ? (
            <SceneSection pageId={pg.id} />
          ) : (
          <div class="inline-row" style={{ marginTop: '12px' }}>
            <label class="field" style={{ flex: 1 }}>
              <span>{t("Columns (1-30)")}</span>
              <input
                type="number"
                min={1}
                max={30}
                value={cols}
                onInput={(e) => setCols(Number((e.target as HTMLInputElement).value) || pg.cols)}
              />
            </label>
            <label class="field" style={{ flex: 1 }}>
              <span>{t("Rows (1-30)")}</span>
              <input
                type="number"
                min={1}
                max={30}
                value={rows}
                onInput={(e) => setRows(Number((e.target as HTMLInputElement).value) || pg.rows)}
              />
            </label>
          </div>
          )}

          <label class="field" style={{ marginTop: '12px' }}>
            <span>{t("Page Background Color")}</span>
            <div class="inline-row">
              <input
                type="color"
                value={bg}
                onInput={(e) => setBg((e.target as HTMLInputElement).value)}
              />
              <button
                type="button"
                class="sm-btn"
                onClick={() => {
                  setPageProps(pg.id, { bg: undefined });
                  close();
                }}
              >
                {t("Reset to Default")}
              </button>
            </div>
          </label>

          {!pg.scene && <BackButtonSection pageId={pg.id} />}

          <div class="modal-footer" style={{ marginTop: '16px' }}>
            <button type="button" class="btn secondary" onClick={close}>
              {t("Cancel")}
            </button>
            <button type="submit" class="btn primary">
              {t("Save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BackButtonSection({ pageId }: { pageId: ID }) {
  const v = vocab.value;
  const page = v?.pages.find((p) => p.id === pageId);
  if (!v || !page) return null;
  const label = ui(resolveActiveLang(v.locale)).back;
  const isHome = v.homePageId === page.id;
  const missing = v.pages.filter((p) => p.id !== v.homePageId && !p.scene && !hasBackButton(p));
  const canAddHere = !isHome && !hasBackButton(page) && !!backButtonSpot(page);

  function report(added: ID[], full: ID[]) {
    const names = full.map((id) => v!.pages.find((p) => p.id === id)?.name ?? id).join(', ');
    if (added.length === 1) toast(t("Added a Back button."), 'success');
    else if (added.length > 1) toast(t("Added a Back button to {0} pages.", added.length), 'success');
    if (full.length) toast(t("No empty space for a Back button on: {0}. Make room on those pages, then try again.", names), 'error', undefined, 9000);
  }

  let status: string;
  if (isHome) status = t("This is the home page, so it doesn't need a Back button.");
  else if (hasBackButton(page)) status = t("This page has a Back button.");
  else if (backButtonSpot(page)) status = t("This page has no Back button. One will go in the top-left corner, or the first empty space.");
  else status = t("This page has no Back button, and no empty space for one.");

  return (
    <div class="section-box" style={{ marginTop: '16px' }}>
      <strong>{t("Back button")}</strong>
      <p class="hint">{t("A Back button on the board can be reached with switch scanning. Keeping it in the same place on every page makes it easier to find.")}</p>
      <p class="hint">{status}</p>
      {(canAddHere || missing.length > 0) && (
      <div class="inline-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
        {canAddHere && (
          <button type="button" class="sm-btn" onClick={() => {
            const r = addBackButtons([page.id], label);
            report(r.added, r.full);
          }}>
            {t("Add to this page")}
          </button>
        )}
        {missing.length > 0 && (
          <button type="button" class="sm-btn" onClick={() => {
            const r = addBackButtons(missing.map((p) => p.id), label);
            report(r.added, r.full);
          }}>
            {t("Add to every page without one ({0})", missing.length)}
          </button>
        )}
      </div>
      )}
    </div>
  );
}

export async function storePhoto(vocabId: ID, file: File): Promise<string | null> {
  const assetId = `${vocabId}:img:${uid('u')}`;
  const ok = await putAssets([
    { id: assetId, vocabId, kind: 'image', mime: file.type || 'image/jpeg', data: new Uint8Array(await file.arrayBuffer()) },
  ]);
  if (!ok) {
    toast(t("Couldn't save the photo on this device."), 'error');
    return null;
  }
  return `img:${assetId}`;
}

function SceneSection({ pageId }: { pageId: ID }) {
  const v = vocab.value;
  const page = v?.pages.find((p) => p.id === pageId);
  if (!v || !page?.scene) return null;
  const spots = page.buttons.filter((b) => b.hotspot).length;
  return (
    <div class="section-box" style={{ marginTop: '16px' }}>
      <strong>{t("Photo scene")}</strong>
      <p class="hint">
        {t("This page is a photo with {0} spots. In Edit mode, drag across the photo to add a spot, and tap a spot to change what it says.", spots)}
      </p>
      <div class="inline-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <label class="sm-btn" style={{ cursor: 'pointer' }}>
          {t("Change photo")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const input = e.target as HTMLInputElement;
              const file = input.files?.[0];
              input.value = '';
              if (!file) return;
              const image = await storePhoto(v.id, file);
              if (image) {
                setSceneImage(page.id, image);
                toast(t("Photo changed. The spots stayed where they were."), 'success');
              }
            }}
          />
        </label>
        <button
          type="button"
          class="sm-btn"
          onClick={() => {
            setSceneImage(page.id, null);
            toast(t("This page is a grid now. Its spots became buttons."), 'success');
          }}
        >
          {t("Turn into a grid page")}
        </button>
      </div>
    </div>
  );
}
