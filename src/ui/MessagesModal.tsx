import { t } from '../i18n/t';
import { useEffect, useState } from 'preact/hooks';
import {
  clearHistory,
  insertIntoMessage,
  message,
  panel,
  removeSavedMessage,
  savedMessages,
  setMessage,
  speakText,
  spokenHistory,
  toast,
  vocab,
} from '../state';
import { resolveActiveLang, type LangCode } from '../i18n';
import { SOUNDBOARD_CATEGORY_NAMES, SOUNDBOARD_TRANSLATIONS, SOUNDBOARD_UI } from '../data/soundboard-i18n';
import { kvGet, kvSet } from '../store/db';
import type { ImageRef } from '../model';
import { symbolIdForWord } from '../data/symbols';
import { resolveIconForButton } from '../data/icons';
import { ButtonPicture } from './ButtonPicture';

function symbolImage(word: string): ImageRef | undefined {
  const id = symbolIdForWord(word);
  return id ? `svg:bs-${id}` : undefined;
}

function pictureForPhrase(text: string): ImageRef | undefined {
  const words = text.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter((w) => w.length > 2);
  for (const word of [text, ...words.reverse()]) {
    const hit = resolveIconForButton(word);
    if (hit && !hit.startsWith('badge:') && !hit.startsWith('emoji:')) return hit;
  }
  return symbolImage('say');
}

function soundPicture(item: SoundboardItem): ImageRef | undefined {
  if (item.symbol) return symbolImage(item.symbol) ?? pictureForPhrase(item.label);
  const fallback = DEFAULT_SOUND_SYMBOLS[item.id];
  if (fallback) return symbolImage(fallback);
  return item.emoji ? `emoji:${item.emoji}` : pictureForPhrase(item.label);
}

export type SoundboardCategory = 'wants' | 'needs' | 'feelings' | 'quick' | 'custom';

export interface SoundboardItem {
  id: string;
  label: string;
  speech: string;
  symbol?: string;
  emoji?: string;
  category: SoundboardCategory;
  bg: string;
  custom?: boolean;
}

const DEFAULT_SOUNDBOARD: SoundboardItem[] = [
  { id: 'sb-w1', label: 'I want water', speech: 'I want water please.', symbol: 'water', category: 'wants', bg: '#dcfce7' },
  { id: 'sb-w2', label: 'I want something to eat', speech: 'I would like something to eat please.', symbol: 'eat', category: 'wants', bg: '#dcfce7' },
  { id: 'sb-w3', label: 'I want to play', speech: 'I want to play.', symbol: 'play', category: 'wants', bg: '#dcfce7' },
  { id: 'sb-w4', label: 'I want music', speech: 'Can we listen to music please?', symbol: 'music', category: 'wants', bg: '#dcfce7' },
  { id: 'sb-w5', label: 'I want to go outside', speech: 'I want to go outside.', symbol: 'outside', category: 'wants', bg: '#dcfce7' },
  { id: 'sb-w6', label: 'More please', speech: 'More please.', symbol: 'more', category: 'wants', bg: '#dcfce7' },

  { id: 'sb-n1', label: 'I need the bathroom', speech: 'I need to use the bathroom please.', symbol: 'bathroom', category: 'needs', bg: '#fef08a' },
  { id: 'sb-n2', label: 'I need help', speech: 'I need help please.', symbol: 'help', category: 'needs', bg: '#fecaca' },
  { id: 'sb-n3', label: 'I need a quiet break', speech: 'It is too loud. I need a quiet break please.', symbol: 'need a break', category: 'needs', bg: '#fef08a' },
  { id: 'sb-n4', label: 'Something hurts', speech: 'Something hurts. Please help me.', symbol: 'hurt', category: 'needs', bg: '#fecaca' },
  { id: 'sb-n5', label: 'Stop please', speech: 'Please stop.', symbol: 'stop', category: 'needs', bg: '#fecaca' },
  { id: 'sb-n6', label: 'All done / Finished', speech: 'I am all done.', symbol: 'finished', category: 'needs', bg: '#fef08a' },

  { id: 'sb-f1', label: 'I feel happy', speech: 'I feel happy!', symbol: 'happy', category: 'feelings', bg: '#bae6fd' },
  { id: 'sb-f2', label: 'I feel calm', speech: 'I feel calm and okay.', symbol: 'calm', category: 'feelings', bg: '#bae6fd' },
  { id: 'sb-f3', label: 'I feel sad', speech: 'I feel sad right now.', symbol: 'sad', category: 'feelings', bg: '#bae6fd' },
  { id: 'sb-f4', label: 'I feel frustrated', speech: 'I am feeling frustrated.', symbol: 'angry', category: 'feelings', bg: '#bae6fd' },
  { id: 'sb-f5', label: 'I feel overwhelmed', speech: 'I feel overwhelmed. Please give me some space.', symbol: 'worried', category: 'feelings', bg: '#bae6fd' },
  { id: 'sb-f6', label: 'I am tired', speech: 'I am tired and need to rest.', symbol: 'tired', category: 'feelings', bg: '#bae6fd' },

  { id: 'sb-q1', label: 'Yes', speech: 'Yes!', symbol: 'yes', category: 'quick', bg: '#fbcfe8' },
  { id: 'sb-q2', label: 'No thank you', speech: 'No thank you.', symbol: 'no', category: 'quick', bg: '#fbcfe8' },
  { id: 'sb-q3', label: 'Wait a moment', speech: 'Please wait a moment, I am typing.', symbol: 'wait', category: 'quick', bg: '#fbcfe8' },
  { id: 'sb-q4', label: 'Thank you', speech: 'Thank you!', symbol: 'thank you', category: 'quick', bg: '#fbcfe8' },
  { id: 'sb-q5', label: 'I love you', speech: 'I love you!', symbol: 'i love you', category: 'quick', bg: '#fbcfe8' },
  { id: 'sb-q6', label: 'Tell me more', speech: 'Can you tell me more about that?', symbol: 'say', category: 'quick', bg: '#fbcfe8' },
];

const DEFAULT_SOUND_SYMBOLS: Record<string, string> = Object.fromEntries(
  DEFAULT_SOUNDBOARD.map((item) => [item.id, item.symbol ?? '']),
);

function localizedSoundboard(locale?: string): SoundboardItem[] {
  const code = (locale || 'en').toLowerCase().replace('_', '-').split('-')[0].replace('fil', 'tl');
  const tr = SOUNDBOARD_TRANSLATIONS[code as Exclude<LangCode, 'en'>];
  if (!tr) return DEFAULT_SOUNDBOARD;
  return DEFAULT_SOUNDBOARD.map((item, i) => (tr[i] ? { ...item, label: tr[i][0], speech: tr[i][1] } : item));
}

export function MessagesModal() {
  const saved = savedMessages.value;
  const hist = spokenHistory.value;
  const [tab, setTab] = useState<'soundboard' | 'phrases'>('soundboard');
  const [catFilter, setCatFilter] = useState<'all' | SoundboardCategory>('all');
  const [customItems, setCustomItems] = useState<SoundboardItem[]>([]);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [customSpeech, setCustomSpeech] = useState('');
  const [customCat, setCustomCat] = useState<SoundboardCategory>('wants');
  const [newPhrase, setNewPhrase] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);

  function play(item: SoundboardItem) {
    speakText(item.speech);
    setPlaying(item.id);
    window.setTimeout(() => setPlaying((cur) => (cur === item.id ? null : cur)), 700);
  }

  useEffect(() => {
    void kvGet<SoundboardItem[]>('soundboard_custom').then((list) => {
      if (Array.isArray(list)) setCustomItems(list);
    });
  }, []);

  function close() {
    panel.value = null;
  }

  async function handleAddSoundboardItem(e: Event) {
    e.preventDefault();
    const lbl = customLabel.trim();
    if (!lbl) return;
    const sp = customSpeech.trim() || lbl;
    const bgMap: Record<SoundboardCategory, string> = {
      wants: '#dcfce7',
      needs: '#fef08a',
      feelings: '#bae6fd',
      quick: '#fbcfe8',
      custom: '#e0e7ff',
    };
    const item: SoundboardItem = {
      id: 'cust-' + Date.now().toString(36),
      label: lbl,
      speech: sp,
      category: customCat,
      bg: bgMap[customCat],
      custom: true,
    };
    const next = [item, ...customItems];
    setCustomItems(next);
    await kvSet('soundboard_custom', next);
    setCustomLabel('');
    setCustomSpeech('');
    setShowAddCustom(false);
    toast(t("Added to Soundboard"), 'success');
  }

  async function handleDeleteCustomItem(id: string) {
    const next = customItems.filter((i) => i.id !== id);
    setCustomItems(next);
    await kvSet('soundboard_custom', next);
    toast(t("Removed soundboard button"), 'info');
  }

  function addPhrase(e: Event) {
    e.preventDefault();
    const txt = newPhrase.trim();
    if (!txt) return;
    const next = [txt, ...saved.filter((m) => m !== txt)];
    savedMessages.value = next;
    void kvSet('savedMessages', next);
    setNewPhrase('');
    toast(t("Saved phrase"), 'success');
  }

  const lang = resolveActiveLang(vocab.value?.locale) as LangCode;
  const cats = SOUNDBOARD_CATEGORY_NAMES[lang];
  const u = SOUNDBOARD_UI[lang];
  const allSoundboard = [...customItems, ...localizedSoundboard(vocab.value?.locale)];
  const visibleSoundboard =
    catFilter === 'all'
      ? allSoundboard
      : catFilter === 'custom'
        ? customItems
        : allSoundboard.filter((i) => i.category === catFilter);

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t("Customizable Phrases and Soundboard")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Phrases")}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>

        <div class="modal-body">
          <div class="tab-strip">
            <button
              type="button"
              class={`tab-btn ${tab === 'soundboard' ? 'active' : ''}`}
              onClick={() => setTab('soundboard')}
            >
              {u.soundboard}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'phrases' ? 'active' : ''}`}
              onClick={() => setTab('phrases')}
            >
              {u.saved} ({saved.length})
            </button>
          </div>
          {tab === 'soundboard' ? (
            <div class="tools-section">
              <div class="soundboard-bar">
                <div class="chip-row" role="group" aria-label={t("Categories")}>
                  <button
                    type="button"
                    class={`chip ${catFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setCatFilter('all')}
                  >
                    {cats.all}
                  </button>
                  <button
                    type="button"
                    class={`chip ${catFilter === 'wants' ? 'active' : ''}`}
                    onClick={() => setCatFilter('wants')}
                  >
                    {cats.wants}
                  </button>
                  <button
                    type="button"
                    class={`chip ${catFilter === 'needs' ? 'active' : ''}`}
                    onClick={() => setCatFilter('needs')}
                  >
                    {cats.needs}
                  </button>
                  <button
                    type="button"
                    class={`chip ${catFilter === 'feelings' ? 'active' : ''}`}
                    onClick={() => setCatFilter('feelings')}
                  >
                    {cats.feelings}
                  </button>
                  <button
                    type="button"
                    class={`chip ${catFilter === 'quick' ? 'active' : ''}`}
                    onClick={() => setCatFilter('quick')}
                  >
                    {cats.quick}
                  </button>
                  {customItems.length > 0 && (
                    <button
                      type="button"
                      class={`chip ${catFilter === 'custom' ? 'active' : ''}`}
                      onClick={() => setCatFilter('custom')}
                    >
                      {u.mine} ({customItems.length})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  class={`btn sm ${showAddCustom ? 'secondary' : 'primary'}`}
                  onClick={() => setShowAddCustom(!showAddCustom)}
                >
                  {showAddCustom ? u.cancel : u.add}
                </button>
              </div>

              {showAddCustom && (
                <form class="section-box" onSubmit={(e) => void handleAddSoundboardItem(e)}>
                  <strong>{t("New soundboard button")}</strong>
                  <div class="inline-row" style={{ marginTop: '10px' }}>
                    <span class="tool-picture" style={{ width: '40px', height: '40px' }} aria-hidden="true">
                      <ButtonPicture image={pictureForPhrase(customLabel)} eager />
                    </span>
                    <input
                      type="text"
                      placeholder={t("Button label (e.g. Pizza please)")}
                      value={customLabel}
                      onInput={(e) => setCustomLabel((e.target as HTMLInputElement).value)}
                      required
                    />
                    <input
                      type="text"
                      placeholder={t("Spoken sentence (optional)")}
                      value={customSpeech}
                      onInput={(e) => setCustomSpeech((e.target as HTMLInputElement).value)}
                    />
                    <select
                      value={customCat}
                      onChange={(e) =>
                        setCustomCat((e.target as HTMLSelectElement).value as SoundboardCategory)
                      }
                    >
                      <option value="wants">{cats.wants}</option>
                      <option value="needs">{cats.needs}</option>
                      <option value="feelings">{cats.feelings}</option>
                      <option value="quick">{cats.quick}</option>
                      <option value="custom">{t("Custom")}</option>
                    </select>
                    <button type="submit" class="btn primary sm">
                      {t("Save Button")}
                    </button>
                  </div>
                </form>
              )}

              <div class="sound-grid">
                {visibleSoundboard.map((item) => (
                  <div key={item.id} class="sound-tile" style={{ background: item.bg }}>
                    <button
                      type="button"
                      class={`sound-main${playing === item.id ? ' playing' : ''}`}
                      onClick={() => play(item)}
                      aria-label={t("Say \"{0}\"", item.speech)}
                    >
                      <span class="sound-emoji" aria-hidden="true"><ButtonPicture image={soundPicture(item)} eager /></span>
                      <span class="sound-label">{item.label}</span>
                    </button>
                    <div class="sound-actions">
                      <button
                        type="button"
                        class="sound-mini"
                        onClick={() => {
                          insertIntoMessage(item.speech);
                          toast(t("Added \"{0}\"", item.label), 'info');
                        }}
                        aria-label={t("Add \"{0}\" to the message bar", item.label)}
                        title={t("Add to message bar")}
                      >
                        +
                      </button>
                      {item.custom && (
                        <button
                          type="button"
                          class="sound-mini danger"
                          onClick={() => void handleDeleteCustomItem(item.id)}
                          aria-label={t("Remove \"{0}\"", item.label)}
                          title={t("Remove")}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {visibleSoundboard.length === 0 && <p class="hint">{t("Nothing here yet.")}</p>}
              </div>
            </div>
          ) : (
            <div class="editor-grid">
              <div class="editor-col">
                <div class="section-head">
                  <strong>{t("Saved phrases ({0})", saved.length)}</strong>
                </div>
                <form class="inline-row" onSubmit={addPhrase}>
                  <input
                    type="text"
                    placeholder={t("Type a phrase to save...")}
                    value={newPhrase}
                    onInput={(e) => setNewPhrase((e.target as HTMLInputElement).value)}
                  />
                  <button type="submit" class="btn secondary sm">
                    {t("Save")}
                  </button>
                </form>

                <div class="phrase-list">
                  {saved.length === 0 ? (
                    <p class="hint">
                      {t("No saved phrases yet. Tap Save on the message bar or add one above.")}
                    </p>
                  ) : (
                    saved.map((phrase) => (
                      <div key={phrase} class="vocab-row">
                        <span class="phrase-text">{phrase}</span>
                        <div class="vocab-actions">
                          <button
                            type="button"
                            class="btn primary sm"
                            onClick={() => speakText(phrase)}
                          >
                            {t("Speak")}
                          </button>
                          <button
                            type="button"
                            class="sm-btn"
                            onClick={() => {
                              setMessage(phrase + ' ');
                              close();
                            }}
                          >
                            {t("Insert")}
                          </button>
                          <button
                            type="button"
                            class="sm-btn danger-text"
                            onClick={() => removeSavedMessage(phrase)}
                          >
                            {t("Remove")}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div class="editor-col">
                <div class="section-head">
                  <strong>{t("Recent ({0})", hist.length)}</strong>
                  {hist.length > 0 && (
                    <button type="button" class="sm-btn" onClick={() => clearHistory()}>
                      {t("Clear")}
                    </button>
                  )}
                </div>

                <div class="phrase-list">
                  {hist.length === 0 ? (
                    <p class="hint">{t("Spoken messages will appear here.")}</p>
                  ) : (
                    hist.map((item) => (
                      <div key={item} class="vocab-row">
                        <span class="phrase-text">{item}</span>
                        <div class="vocab-actions">
                          <button
                            type="button"
                            class="btn primary sm"
                            onClick={() => speakText(item)}
                          >
                            {t("Speak")}
                          </button>
                          <button
                            type="button"
                            class="sm-btn"
                            onClick={() => {
                              message.value = item + ' ';
                              close();
                            }}
                          >
                            {t("Use")}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
