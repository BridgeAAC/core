import { t } from '../i18n/t';
import { enterEditMode, panel, vocab } from '../state';
import { settings, updateSettings } from '../settings';
import { resolveActiveLang, ui } from '../i18n';
import { BASICS_HIDDEN, cleanHiddenTools, speakIsHideable, type ToolId } from '../toolbar';
import { Icon, type IconName } from './Icon';

interface ToolOption {
  id: ToolId;
  icon: IconName;
  label: string;
}

function ToolCheck({ option, hidden, locked, onToggle }: { option: ToolOption; hidden: boolean; locked?: string; onToggle: (id: ToolId, show: boolean) => void }) {
  return (
    <label class={`check-label tool-check ${locked ? 'is-locked' : ''}`} title={locked}>
      <input
        type="checkbox"
        checked={!hidden || !!locked}
        disabled={!!locked}
        onChange={(e) => onToggle(option.id, (e.target as HTMLInputElement).checked)}
      />
      <Icon name={option.icon} size={18} />
      <span>{option.label}</span>
    </label>
  );
}

export function ToolbarSettings() {
  const s = settings.value;
  const u = ui(resolveActiveLang(vocab.value?.locale));
  const hidden = new Set(cleanHiddenTools(s.hiddenTools ?? []));
  const speakLocked = speakIsHideable(s) ? undefined : t("Speak stays while tapping the message bar to speak is off.");

  const nav: ToolOption[] = [
    { id: 'home', icon: 'home', label: u.home },
    { id: 'back', icon: 'back', label: u.back },
    { id: 'find', icon: 'search', label: t("Page name and word finder") },
    { id: 'vocab', icon: 'books', label: u.vocabularies },
    { id: 'keyboard', icon: 'keyboard', label: u.keyboard },
    { id: 'phrases', icon: 'chat', label: u.phrases },
    { id: 'tools', icon: 'star', label: u.tools || t("Tools") },
    { id: 'model', icon: 'model', label: t("Model") },
    { id: 'edit', icon: 'pencil', label: u.edit },
    { id: 'install', icon: 'download', label: u.install },
  ];
  const msg: ToolOption[] = [
    { id: 'speak', icon: 'speak', label: t("Speak message") },
    { id: 'word', icon: 'delWord', label: t("Delete last word") },
    { id: 'letter', icon: 'backspace', label: t("Delete last letter") },
    { id: 'clear', icon: 'clear', label: t("Clear message") },
    { id: 'save', icon: 'star', label: t("Save message to phrases") },
    { id: 'show', icon: 'show', label: t("Show message in large text") },
    { id: 'predictions', icon: 'bolt', label: t("Word suggestions") },
  ];

  function toggle(id: ToolId, show: boolean) {
    const next = new Set(hidden);
    if (show) next.delete(id);
    else next.add(id);
    updateSettings({ hiddenTools: cleanHiddenTools([...next]) });
  }

  function openEditor() {
    panel.value = null;
    enterEditMode();
  }

  const count = hidden.size;
  const editHidden = hidden.has('edit');

  return (
    <div class="section-box toolbar-settings">
      <strong>{t("Toolbar buttons")}</strong>
      <p class="hint">
        {t("Hide buttons that aren't needed so the board is calmer and easier to use. Hidden buttons only leave the toolbar. Nothing is deleted, and Settings always stays.")}
      </p>
      <div class="inline-row tool-presets">
        <button type="button" class="sm-btn" onClick={() => updateSettings({ hiddenTools: [] })} disabled={count === 0}>
          {t("Show everything")}
        </button>
        <button type="button" class="sm-btn" onClick={() => updateSettings({ hiddenTools: [...BASICS_HIDDEN] })}>
          {t("Just the basics")}
        </button>
        <span class="hint tool-count" aria-live="polite">
          {count === 0 ? t("All buttons shown") : t("{0} hidden", count)}
        </span>
      </div>

      <fieldset class="tool-group">
        <legend>{t("Top bar")}</legend>
        <div class="check-grid">
          {nav.map((o) => (
            <ToolCheck key={o.id} option={o} hidden={hidden.has(o.id)} onToggle={toggle} />
          ))}
          <label class="check-label tool-check is-locked" title={t("Settings can't be hidden.")}>
            <input type="checkbox" checked disabled />
            <Icon name="gear" size={18} />
            <span>{u.settings}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="tool-group">
        <legend>{t("Message bar")}</legend>
        <div class="check-grid">
          {msg.map((o) => (
            <ToolCheck
              key={o.id}
              option={o}
              hidden={hidden.has(o.id)}
              locked={o.id === 'speak' ? speakLocked : undefined}
              onToggle={toggle}
            />
          ))}
        </div>
        {speakLocked ? (
          <p class="hint">{speakLocked}</p>
        ) : (
          hidden.has('speak') && <p class="hint">{t("Tap the message bar to speak the message.")}</p>
        )}
      </fieldset>

      {editHidden && (
        <div class="inline-row">
          <span class="hint">{t("Edit is hidden. You can still change the board from here.")}</span>
          <button type="button" class="sm-btn" onClick={openEditor}>
            <Icon name="pencil" size={16} /> {t("Edit the board")}
          </button>
        </div>
      )}
      {count > 0 && !s.pin && (
        <p class="hint">{t("Tip: set a PIN in Privacy so hidden buttons can't be turned back on by accident.")}</p>
      )}
    </div>
  );
}
