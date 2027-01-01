import { t } from '../i18n/t';
import { computed } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  canGoBack,
  clearMessage,
  clipboardButton,
  currentPage,
  deleteWordFromMessage,
  enterEditMode,
  exitEditMode,
  form,
  goBack,
  goHome,
  keyboardOpen,
  message,
  mode,
  modeling,
  movingButton,
  panel,
  predictor,
  redo,
  redoDepth,
  requireUnlock,
  soundOff,
  turnSoundOn,
  revealMode,
  saveCurrentMessage,
  showText,
  speakMessage,
  speakText,
  speaking,
  spokenRange,
  undo,
  undoDepth,
  vocab,
} from '../state';
import { settings } from '../settings';
import {
  backspace,
  currentWordPrefix,
  previousWord,
  replaceCurrentWord,
  splitWords,
} from '../engine/message';
import { FORM_DEFAULT } from '../model';
import { resolveActiveLang, ui } from '../i18n';
import { buildPictureIndex, pictureForWord } from '../layout';
import { Icon, type IconName } from './Icon';
import { ButtonPicture } from './ButtonPicture';
import { isRunningStandalone } from '../platform';
import { isWordButton, setButtonsHidden } from '../edit';
import { toolShown, type ToolId } from '../toolbar';
import { deviceVolume, LOW_DEVICE_VOLUME, lowVolumeDismissed } from '../native';

const suggestions = computed<string[]>(() => {
  const msg = message.value;
  const prefix = currentWordPrefix(msg);
  const prev = previousWord(msg);
  return predictor.suggest(prefix, prev, 6, vocab.value?.locale ?? 'en');
});

const pictureIndex = computed(() => buildPictureIndex(vocab.value));

function useStrings() {
  return ui(resolveActiveLang(vocab.value?.locale));
}

function useStandalone(): boolean {
  const [standalone, setStandalone] = useState<boolean>(isRunningStandalone);
  useEffect(() => {
    const update = () => setStandalone(isRunningStandalone());
    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', update);
    window.addEventListener('appinstalled', update);
    return () => {
      mq?.removeEventListener?.('change', update);
      window.removeEventListener('appinstalled', update);
    };
  }, []);
  return standalone;
}

const FIT_LEVELS = ['full', 'compact', 'icons'] as const;

function useFitToOneRow(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    if (!enabled) {
      delete row.dataset.fit;
      return;
    }
    const fit = () => {
      for (const level of FIT_LEVELS) {
        row.dataset.fit = level;
        if (row.scrollWidth <= row.clientWidth + 1) return;
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    return () => observer.disconnect();
  });
  return ref;
}

function shown(id: ToolId): boolean {
  return toolShown(settings.value, id, { editing: mode.value === 'edit' });
}

function toggleEdit() {
  if (mode.value === 'edit') exitEditMode();
  else enterEditMode();
}

function toggleModeling() {
  modeling.value = !modeling.value;
}

export function ModelingBanner() {
  if (!modeling.value) return null;
  return (
    <div class="modeling-banner" role="status">
      <Icon name="model" size={20} />
      <span>
        <strong>{t("Modeling")}</strong>{' '}
        {t("Taps light up and speak, but don't go into the message.")}
      </span>
      <button type="button" class="sm-btn" onClick={() => (modeling.value = false)}>
        {t("Stop modeling")}
      </button>
    </div>
  );
}

export function LowVolumeBanner() {
  const level = deviceVolume.value;
  if (soundOff.value) {
    return (
      <div class="volume-banner" role="status">
        <Icon name="speak" size={20} />
        <span>
          <strong>{t("Sound is off.")}</strong> {t("BridgeAAC won't speak until it's turned back on.")}
        </span>
        <button type="button" class="sm-btn" onClick={turnSoundOn}>
          {t("Turn sound on")}
        </button>
      </div>
    );
  }
  if (level === null || level >= LOW_DEVICE_VOLUME || lowVolumeDismissed.value) return null;
  return (
    <div class="volume-banner" role="status">
      <Icon name="speak" size={20} />
      <span>
        <strong>{t("Volume is low ({0}%)", Math.round(level * 100))}</strong>{' '}
        {t("Turn it up with the volume buttons so people can hear.")}
      </span>
      <button type="button" class="sm-btn" onClick={() => (lowVolumeDismissed.value = true)}>
        {t("Dismiss")}
      </button>
    </div>
  );
}

export function NavRow({ onQuickImport, placement = 'top' }: { onQuickImport: () => void; placement?: 'top' | 'bottom' }) {
  const pg = currentPage.value;
  const v = vocab.value;
  const isEdit = mode.value === 'edit';
  const u = useStrings();
  const standalone = useStandalone();
  const iconSize = placement === 'bottom' ? 24 : 20;
  const rowRef = useFitToOneRow(placement === 'top');

  return (
    <div ref={rowRef} class={`nav-row ${placement === 'bottom' ? 'nav-tabs' : ''}`} role="toolbar" aria-label={t("Navigation")}>
      <div class="nav-group">
        {shown('home') && (
          <button type="button" class="nav-btn home-btn" onClick={() => goHome()} title={u.home} aria-label={u.home}>
            <Icon name="home" size={iconSize} />
            <span class="nav-label">{u.home}</span>
          </button>
        )}
        {shown('back') && (
          <button
            type="button"
            class={`nav-btn back-btn ${canGoBack.value ? 'can-go-back' : ''}`}
            onClick={() => goBack()}
            disabled={!canGoBack.value}
            title={u.back}
            aria-label={u.back}
          >
            <Icon name="back" size={iconSize} />
            <span class="nav-label">{u.back}</span>
          </button>
        )}
        {shown('find') && (
          <button
            type="button"
            class="nav-btn page-pill"
            onClick={() => (panel.value = 'pages')}
            title={t("Jump to a page or find where a word lives")}
            aria-label={t("Page: {0}. Open pages and word finder", pg?.name ?? 'none')}
          >
            <Icon name="search" size={iconSize} />
            <span class="page-pill-name">{pg?.name ?? u.pages}</span>
            <span class="page-pill-find nav-label">{u.findWord}</span>
          </button>
        )}
        {form.value !== FORM_DEFAULT && (
          <button
            type="button"
            class="nav-btn badge-btn"
            onClick={() => (form.value = FORM_DEFAULT)}
            title={t("A word-ending modifier is active. Tap to turn it off.")}
          >
            {t("Word form {0}", form.value)}
            <Icon name="clear" size={18} />
          </button>
        )}
      </div>

      <div class="nav-group">
        {shown('vocab') && (
          <button
            type="button"
            class="nav-btn vocab-btn"
            onClick={onQuickImport}
            title={t("Switch, import, or export vocabularies")}
            aria-label={v?.name ?? u.vocabularies}
          >
            <Icon name="books" size={iconSize} />
            <span class="nav-label vocab-name">{v?.name ?? u.vocabularies}</span>
          </button>
        )}
        {shown('keyboard') && (
          <button
            type="button"
            class="nav-btn"
            onClick={() => (keyboardOpen.value = true)}
            title={t("Type with the keyboard")}
            aria-label={u.keyboard}
          >
            <Icon name="keyboard" size={iconSize} />
            <span class="nav-label">{u.keyboard}</span>
          </button>
        )}
        {shown('phrases') && (
          <button
            type="button"
            class="nav-btn"
            onClick={() => (panel.value = 'messages')}
            title={t("Soundboard, saved phrases, and recent messages")}
            aria-label={u.phrases}
          >
            <Icon name="chat" size={iconSize} />
            <span class="nav-label">{u.phrases}</span>
          </button>
        )}
        {shown('tools') && (
          <button
            type="button"
            class="nav-btn"
            onClick={() => (panel.value = 'tools')}
            title={t("Planner, moods, games, about me and notes")}
            aria-label={t("Planner, moods, games, about me and notes")}
          >
            <Icon name="star" size={iconSize} />
            <span class="nav-label">{u.tools || t("Tools")}</span>
          </button>
        )}
        {(shown('model') || modeling.value) && (
          <button
            type="button"
            class={`nav-btn model-btn ${modeling.value ? 'active-model' : ''}`}
            onClick={toggleModeling}
            aria-pressed={modeling.value}
            title={t("Modeling: show words on the board without adding them to the message")}
            aria-label={t("Model")}
          >
            <Icon name="model" size={iconSize} />
            <span class="nav-label">{t("Model")}</span>
          </button>
        )}
        {shown('edit') && (
          <button
            type="button"
            class={`nav-btn ${isEdit ? 'active-edit' : ''}`}
            onClick={toggleEdit}
            title={isEdit ? t("Finish editing") : t("Edit buttons and pages")}
            aria-label={isEdit ? u.done : u.edit}
          >
            <Icon name={isEdit ? 'check' : 'pencil'} size={iconSize} />
            <span class="nav-label">{isEdit ? u.done : u.edit}</span>
          </button>
        )}
        {!standalone && shown('install') && (
          <button
            type="button"
            class="nav-btn nav-install"
            onClick={() => requireUnlock(() => (panel.value = 'help'))}
            title={t("Install the app and set up offline voices")}
            aria-label={u.install}
          >
            <Icon name="download" size={iconSize} />
            <span class="nav-label">{u.install}</span>
          </button>
        )}
        <button
          type="button"
          class="nav-btn"
          onClick={() => requireUnlock(() => (panel.value = 'settings'))}
          title={t("Settings")}
          aria-label={u.settings}
        >
          <Icon name="gear" size={iconSize} />
          <span class="nav-label">{u.settings}</span>
        </button>
      </div>
    </div>
  );
}

export function EditToolbar() {
  const pg = currentPage.value;
  const u = useStrings();
  if (mode.value !== 'edit') return null;
  const reveal = revealMode.value;
  const locked = settings.value.lockPositions;
  const words = pg ? pg.buttons.filter(isWordButton) : [];
  const hiddenCount = pg ? pg.buttons.filter((b) => b.hidden).length : 0;
  return (
    <div class="edit-toolbar" role="region" aria-label={t("Editing tools")}>
      {reveal ? (
        <span class="edit-badge edit-status" role="status">
          {t("Tap a button to hide or show it. Hidden buttons keep their place.")}
          <button
            type="button"
            class="sm-btn"
            disabled={!pg || words.every((b) => b.hidden)}
            onClick={() => pg && setButtonsHidden(pg.id, words.map((b) => b.id), true)}
          >
            {t("Hide all words")}
          </button>
          <button
            type="button"
            class="sm-btn"
            disabled={!pg || hiddenCount === 0}
            onClick={() => pg && setButtonsHidden(pg.id, pg.buttons.map((b) => b.id), false)}
          >
            {t("Show all")}
          </button>
        </span>
      ) : movingButton.value ? (
        <span class="edit-badge edit-status" role="status">
          {t("Tap where \"{0}\" should go.", movingButton.value.label)}
          <button type="button" class="sm-btn" onClick={() => (movingButton.value = null)}>
            {t("Cancel")}
          </button>
        </span>
      ) : clipboardButton.value ? (
        <span class="edit-badge edit-status" role="status">
          {t("Tap an empty space to paste \"")}{clipboardButton.value.label || 'button'}".
          <button type="button" class="sm-btn" onClick={() => (clipboardButton.value = null)}>
            {t("Done")}
          </button>
        </span>
      ) : (
        <span class="edit-badge">
          {u.editingBanner}
          {locked && (
            <span class="lock-pill" title={t("Button positions are locked")}>
              <Icon name="lock" size={14} /> {t("Positions locked")}
            </span>
          )}
        </span>
      )}
      <div class="edit-actions">
        <button
          type="button"
          class={`sm-btn ${reveal ? 'is-on' : ''}`}
          aria-pressed={reveal}
          onClick={() => {
            revealMode.value = !reveal;
            movingButton.value = null;
            clipboardButton.value = null;
          }}
          title={t("Hide words for now and show them as they're learned")}
        >
          <Icon name="eyeOff" size={16} /> {reveal ? t("Done hiding") : t("Show & hide")}
        </button>
        <button type="button" class="sm-btn" disabled={undoDepth.value === 0} onClick={() => undo()}>
          <Icon name="undo" size={16} /> {u.undo}
        </button>
        <button type="button" class="sm-btn" disabled={redoDepth.value === 0} onClick={() => redo()}>
          <Icon name="redo" size={16} /> {u.redo}
        </button>
        <button
          type="button"
          class="sm-btn"
          onClick={() => (panel.value = 'pageSettings')}
          title={t("Grid size, page name and background")}
        >
          <Icon name="grid" size={16} /> {pg?.cols} × {pg?.rows}
        </button>
        <button type="button" class="sm-btn" onClick={() => (panel.value = 'pages')}>
          <Icon name="pages" size={16} /> {u.pages}
        </button>
      </div>
    </div>
  );
}

export function MessageDisplay({ pictures = false, compact = false }: { pictures?: boolean; compact?: boolean }) {
  const msg = message.value;
  const range = spokenRange.value;
  const words = splitWords(msg);
  const msgScale = settings.value.messageFontScale || 1;
  const u = useStrings();
  const index = pictures ? pictureIndex.value : null;

  return (
    <div
      class={['message-display', speaking.value ? 'is-speaking' : '', pictures ? 'has-pictures' : '', compact ? 'is-compact' : '']
        .filter(Boolean)
        .join(' ')}
      style={{ fontSize: `${((pictures ? 1.05 : 1.35) * msgScale).toFixed(2)}rem` }}
      onClick={() => {
        if (settings.value.speakOnTapWindow) speakMessage();
      }}
      role="button"
      tabIndex={0}
      aria-label={msg.trim() ? t("Message: {0}. Activate to speak.", msg.trim()) : t("Message window, empty")}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          speakMessage();
        }
      }}
    >
      {words.length === 0 ? (
        <span class="message-placeholder">{u.messagePlaceholder}</span>
      ) : (
        words.map((w, idx) => {
          const highlighted = range != null && w.start < range.end && w.end > range.start;
          if (index) {
            const pic = pictureForWord(w.text, index);
            return (
              <span key={idx} class={`msg-word msg-symbol ${highlighted ? 'spoken-highlight' : ''}`}>
                <span class="msg-symbol-pic" aria-hidden="true">
                  {pic ? <ButtonPicture image={pic} alt={w.text} /> : <span class="msg-symbol-blank" />}
                </span>
                <span class="msg-symbol-text">{w.text}</span>
              </span>
            );
          }
          return (
            <span key={idx} class={`msg-word ${highlighted ? 'spoken-highlight' : ''}`}>
              {w.text}{' '}
            </span>
          );
        })
      )}
    </div>
  );
}

interface ControlSpec {
  key: string;
  icon: IconName;
  label: string;
  aria: string;
  run: () => void;
  disabled: boolean;
  cls?: string;
}

function messageControlSpecs(): ControlSpec[] {
  const msg = message.value;
  const isSpeaking = speaking.value;
  const u = ui(resolveActiveLang(vocab.value?.locale));
  return [
    {
      key: 'speak',
      icon: isSpeaking ? 'stop' : 'speak',
      label: isSpeaking ? u.stop : u.speak,
      aria: isSpeaking ? t("Stop speaking") : t("Speak message"),
      run: () => speakMessage(),
      disabled: !isSpeaking && !msg.trim(),
      cls: `speak-btn ${isSpeaking ? 'speaking' : ''}`,
    },
    {
      key: 'word',
      icon: 'delWord',
      label: u.word,
      aria: t("Delete last word"),
      run: () => deleteWordFromMessage(),
      disabled: !msg,
    },
    {
      key: 'letter',
      icon: 'backspace',
      label: u.letter,
      aria: t("Delete last letter"),
      run: () => (message.value = backspace(message.value)),
      disabled: !msg,
    },
    {
      key: 'clear',
      icon: 'clear',
      label: u.clear,
      aria: t("Clear message"),
      run: () => clearMessage(),
      disabled: !msg && form.value === FORM_DEFAULT,
      cls: 'danger-subtle',
    },
    {
      key: 'save',
      icon: 'star',
      label: u.save,
      aria: t("Save message to phrases"),
      run: () => saveCurrentMessage(),
      disabled: !msg.trim(),
    },
    {
      key: 'show',
      icon: 'show',
      label: t("Show"),
      aria: t("Show message in large text"),
      run: () => (showText.value = msg.trim()),
      disabled: !msg.trim(),
    },
  ];
}

export function MessageControls({ orientation = 'row', only }: { orientation?: 'row' | 'column'; only?: string[] }) {
  const specs = messageControlSpecs().filter((c) => (!only || only.includes(c.key)) && shown(c.key as ToolId));
  if (specs.length === 0) return null;
  return (
    <div
      class={`message-controls ${orientation === 'column' ? 'is-column' : ''}`}
      role={orientation === 'column' ? 'toolbar' : undefined}
      aria-label={orientation === 'column' ? t("Message controls") : undefined}
      aria-orientation={orientation === 'column' ? 'vertical' : undefined}
    >
      {specs.map((c) => (
        <button
          key={c.key}
          type="button"
          class={`msg-btn ${c.cls ?? ''}`}
          data-scan-key={c.key}
          onClick={c.run}
          disabled={c.disabled}
          aria-label={c.aria}
        >
          <Icon name={c.icon} size={c.key === 'speak' ? 28 : 20} />
          <span class="msg-btn-label">{c.label}</span>
        </button>
      ))}
    </div>
  );
}

export function PredictionStrip() {
  function applySuggestion(word: string) {
    message.value = replaceCurrentWord(message.value, word);
    if (settings.value.speakButtons) speakText(word);
  }
  if (suggestions.value.length === 0 || !shown('predictions')) return null;
  return (
    <div class="prediction-strip" role="group" aria-label={t("Word suggestions")}>
      {suggestions.value.map((w) => (
        <button key={w} type="button" class="pred-chip" onClick={() => applySuggestion(w)}>
          {w}
        </button>
      ))}
    </div>
  );
}

export function FocusBar({ onQuickImport, pictures }: { onQuickImport: () => void; pictures: boolean }) {
  const u = useStrings();
  const standalone = useStandalone();
  const isEdit = mode.value === 'edit';
  const msg = message.value;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || toggleRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  function pick(run: () => void) {
    setOpen(false);
    run();
  }

  const allItems: { key: string; icon: IconName; label: string; run: () => void; disabled?: boolean }[] = [
    { key: 'find', icon: 'search', label: u.findWord, run: () => (panel.value = 'pages') },
    { key: 'vocab', icon: 'books', label: u.vocabularies, run: onQuickImport },
    { key: 'keyboard', icon: 'keyboard', label: u.keyboard, run: () => (keyboardOpen.value = true) },
    { key: 'phrases', icon: 'chat', label: u.phrases, run: () => (panel.value = 'messages') },
    { key: 'tools', icon: 'star', label: u.tools || t("Tools"), run: () => (panel.value = 'tools') },
    { key: 'model', icon: 'model', label: modeling.value ? t("Stop modeling") : t("Model"), run: toggleModeling },
    { key: 'save', icon: 'star', label: t("Save message to phrases"), run: () => saveCurrentMessage(), disabled: !msg.trim() },
    { key: 'show', icon: 'show', label: t("Show message in large text"), run: () => (showText.value = msg.trim()), disabled: !msg.trim() },
    { key: 'edit', icon: isEdit ? 'check' : 'pencil', label: isEdit ? u.done : u.edit, run: toggleEdit },
    ...(standalone ? [] : [{ key: 'install', icon: 'download' as IconName, label: u.install, run: () => requireUnlock(() => (panel.value = 'help')) }]),
    { key: 'settings', icon: 'gear', label: u.settings, run: () => requireUnlock(() => (panel.value = 'settings')) },
  ];
  const items = allItems.filter(
    (it) => it.key === 'settings' || (it.key === 'model' && modeling.value) || shown(it.key as ToolId),
  );

  return (
    <div class="focus-bar">
      <div class="focus-nav" role="toolbar" aria-label={t("Navigation")}>
        {shown('home') && (
          <button type="button" class="nav-btn home-btn" onClick={() => goHome()} aria-label={u.home} title={u.home}>
            <Icon name="home" size={24} />
          </button>
        )}
        {shown('back') && (
          <button
            type="button"
            class={`nav-btn back-btn ${canGoBack.value ? 'can-go-back' : ''}`}
            onClick={() => goBack()}
            disabled={!canGoBack.value}
            aria-label={u.back}
            title={u.back}
          >
            <Icon name="back" size={24} />
          </button>
        )}
      </div>
      <MessageDisplay pictures={pictures} compact />
      <MessageControls only={['speak', 'word', 'clear']} />
      <div class="focus-menu-wrap">
        <button
          ref={toggleRef}
          type="button"
          class={`nav-btn focus-menu-btn ${open ? 'is-open' : ''} ${isEdit ? 'active-edit' : ''}`}
          onClick={() => setOpen(!open)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={t("More")}
          title={t("More")}
        >
          <Icon name="menu" size={24} />
        </button>
        {open && (
          <div ref={menuRef} class="focus-menu" role="menu" aria-label={t("More")}>
            {items.map((it) => (
              <button
                key={it.key}
                type="button"
                role="menuitem"
                class="focus-menu-item"
                disabled={it.disabled}
                onClick={() => pick(it.run)}
              >
                <Icon name={it.icon} size={20} />
                <span>{it.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TopBar({ onQuickImport, pictures = false }: { onQuickImport: () => void; pictures?: boolean }) {
  return (
    <header class="topbar">
      <NavRow onQuickImport={onQuickImport} />
      <EditToolbar />
      <div class="message-bar">
        <MessageDisplay pictures={pictures} />
        <MessageControls />
      </div>
      <PredictionStrip />
    </header>
  );
}
