import { t } from '../i18n/t';
import { useState } from 'preact/hooks';
import { mode, speakQuickPhrase } from '../state';
import {
  QUICK_PHRASE_LENGTH,
  QUICK_PHRASES_MAX,
  settings,
  updateSettings,
  type Settings,
} from '../settings';
import { Icon } from './Icon';

export function defaultQuickPhrases(): string[] {
  return [t("Stop"), t("Help"), t("I need a break"), t("Bathroom"), t("Yes"), t("No")];
}

export function quickPhraseList(s: Settings = settings.value): string[] {
  const own = (s.quickPhrases ?? []).map((p) => p.trim()).filter(Boolean);
  return own.length ? own.slice(0, QUICK_PHRASES_MAX) : defaultQuickPhrases();
}

export function QuickBar() {
  const s = settings.value;
  if (!s.quickBar || mode.value === 'edit') return null;
  const phrases = quickPhraseList(s);
  return (
    <div class="quick-bar" role="toolbar" aria-label={t("Quick phrases")}>
      {phrases.map((p, i) => (
        <button key={`${i}:${p}`} type="button" class="quick-chip" data-scan-key={`quick${i}`} onClick={() => speakQuickPhrase(p)}>
          {p}
        </button>
      ))}
    </div>
  );
}

export function QuickPhrasesSettings() {
  const s = settings.value;
  const list = quickPhraseList(s);
  const [adding, setAdding] = useState('');

  function save(next: string[]) {
    updateSettings({ quickPhrases: next.map((p) => p.trim()).filter(Boolean).slice(0, QUICK_PHRASES_MAX) });
  }

  function edit(index: number, value: string) {
    const next = [...list];
    next[index] = value.slice(0, QUICK_PHRASE_LENGTH);
    updateSettings({ quickPhrases: next.slice(0, QUICK_PHRASES_MAX) });
  }

  function remove(index: number) {
    const next = list.filter((_, i) => i !== index);
    if (next.length === 0) {
      updateSettings({ quickPhrases: [], quickBar: false });
      return;
    }
    save(next);
  }

  function shift(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    [next[index], next[to]] = [next[to], next[index]];
    save(next);
  }

  function add(e: Event) {
    e.preventDefault();
    const clean = adding.trim();
    if (!clean || list.length >= QUICK_PHRASES_MAX) return;
    save([...list, clean]);
    setAdding('');
  }

  return (
    <div class="section-box">
      <strong>{t("Quick phrases")}</strong>
      <p class="hint">
        {t("A row of urgent phrases that stays on screen on every page and in every layout. Tapping one speaks it right away. It doesn't change the message.")}
      </p>
      <label class="check-label">
        <input
          type="checkbox"
          checked={s.quickBar}
          onChange={(e) => updateSettings({ quickBar: (e.target as HTMLInputElement).checked })}
        />
        {t("Show quick phrases")}
      </label>
      {s.quickBar && (
        <>
          <ul class="quick-edit-list">
            {list.map((p, i) => (
              <li key={i} class="quick-edit-row">
                <input
                  type="text"
                  value={p}
                  maxLength={QUICK_PHRASE_LENGTH}
                  aria-label={t("Quick phrase {0}", i + 1)}
                  onChange={(e) => {
                    const value = (e.target as HTMLInputElement).value;
                    if (value.trim()) edit(i, value);
                    else remove(i);
                  }}
                />
                <button
                  type="button"
                  class="sm-btn"
                  onClick={() => shift(i, -1)}
                  disabled={i === 0}
                  aria-label={t("Move \"{0}\" earlier", p)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="sm-btn"
                  onClick={() => shift(i, 1)}
                  disabled={i === list.length - 1}
                  aria-label={t("Move \"{0}\" later", p)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  class="sm-btn danger-text"
                  onClick={() => remove(i)}
                  aria-label={t("Remove \"{0}\"", p)}
                >
                  <Icon name="clear" size={16} />
                </button>
              </li>
            ))}
          </ul>
          {list.length < QUICK_PHRASES_MAX ? (
            <form class="inline-row" onSubmit={add}>
              <input
                type="text"
                value={adding}
                maxLength={QUICK_PHRASE_LENGTH}
                placeholder={t("New quick phrase")}
                aria-label={t("New quick phrase")}
                onInput={(e) => setAdding((e.target as HTMLInputElement).value)}
              />
              <button type="submit" class="btn secondary sm" disabled={!adding.trim()}>
                {t("Add")}
              </button>
            </form>
          ) : (
            <p class="hint">{t("You can have up to {0} quick phrases.", QUICK_PHRASES_MAX)}</p>
          )}
          {s.quickPhrases.length > 0 && (
            <button type="button" class="sm-btn" onClick={() => updateSettings({ quickPhrases: [] })}>
              {t("Use the starting phrases")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
