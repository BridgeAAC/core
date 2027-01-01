import { availableLocales, languageLabel, t } from '../i18n/t';
import { LayoutPicker } from './LayoutPicker';
import { QuickPhrasesSettings } from './QuickPhrases';
import { ToolbarSettings } from './ToolbarSettings';
import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  resetSettings,
  setSettingsPin,
  settings,
  updateSettings,
  type AccessSetting,
  type ColorCodingSetting,
  type FontFamilySetting,
  type LabelPositionSetting,
  type ScanPatternSetting,
  type ThemeSetting,
  sanitizeImportedSettings,
} from '../settings';
import {
  BUILTIN_VOICES,
  downloadNeuralVoice,
  getCachedDownloadedNeuralVoices,
  getDownloadedNeuralVoices,
  getVoiceMirrorUrl,
  isValidMirrorUrl,
  listVoices,
  NEURAL_OFFLINE_MODELS,
  precacheVocabularyAudio,
  previewVoice,
  removeNeuralVoice,
  setVoiceMirrorUrl,
  stopVoicePreview,
  unlockAudio,
  voiceAvailable,
  canDownloadNeuralVoice,
  type VoiceInfo,
} from '../engine/speech';
import { schoolDevice } from '../schoolDevice';
import { resetAllLocalData, ttsCacheClear, ttsCacheCount } from '../store/db';
import { commit, openVocab, panel, speakText, toast, vocab, vocabList } from '../state';
import { getLanguageInfo, isBuiltInLanguage, normalizeLangCode, SUPPORTED_LANGUAGES, type LangCode } from '../i18n';
import { translateVocabulary } from '../data/multilingual';

const BOARD_LANGUAGE_CHANGED: Record<LangCode, string> = {
  en: 'The board is now in English. Buttons you made yourself keep their words.',
  es: 'El tablero ahora está en español. Los botones que creaste tú conservan sus palabras.',
  fr: 'Le tableau est maintenant en français. Les boutons que vous avez créés gardent leurs mots.',
  de: 'Die Tafel ist jetzt auf Deutsch. Selbst erstellte Tasten behalten ihre Wörter.',
  pt: 'O quadro agora está em português. Os botões que você criou mantêm suas palavras.',
  it: 'La tabella ora è in italiano. I pulsanti creati da te mantengono le loro parole.',
  ar: 'اللوحة الآن باللغة العربية. الأزرار التي أنشأتها بنفسك تحتفظ بكلماتها.',
  zh: '词板现在是中文。你自己创建的按钮保留原来的文字。',
  hi: 'बोर्ड अब हिन्दी में है। आपके बनाए बटन अपने शब्द रखते हैं।',
  tl: 'Nasa Tagalog na ang board. Ang mga button na ginawa mo ay mananatili ang mga salita.',
};
import { isStoreApp } from '../platform';
import { WebRefreshButton } from './WebRefreshButton';
import { deviceVolume, personalVoiceStatus, requestPersonalVoice } from '../native';
import { saveFile } from '../io/save';
import { BackupSection } from './BackupSection';
import { DistrictSection } from './DistrictSection';

const SUPPORT_EMAIL = 'support@bridgeaac.org';

export function SettingsModal() {
  const s = settings.value;
  const v = vocab.value;
  const [voices, setVoices] = useState<VoiceInfo[]>(BUILTIN_VOICES);
  const [tab, setTab] = useState<'speech' | 'access' | 'display' | 'pin'>('speech');
  const [cachedPhrases, setCachedPhrases] = useState<number>(0);
  const [precacheProgress, setPrecacheProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [storedModels, setStoredModels] = useState<string[]>(() =>
    getCachedDownloadedNeuralVoices(),
  );
  const missingVoice = NEURAL_OFFLINE_MODELS.find((m) =>
    m.voiceURI === s.voiceURI && !storedModels.includes(m.modelId) && !canDownloadNeuralVoice(m.modelId),
  );
  const [downloadingModel, setDownloadingModel] = useState<{ id: string; pct: number } | null>(
    null,
  );
  const [previewingUri, setPreviewingUri] = useState<string | null>(null);
  const [pronWord, setPronWord] = useState('');
  const [pronSoundsLike, setPronSoundsLike] = useState('');
  const [mirrorUrl, setMirrorUrlState] = useState<string>(() => getVoiceMirrorUrl());
  const [testingMirror, setTestingMirror] = useState<boolean>(false);
  const [newPin, setNewPin] = useState('');
  const [confirmRemoval, setConfirmRemoval] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const storeApp = isStoreApp();
  const webApp = !storeApp && import.meta.env.MODE !== 'native' && !('bridgeDesktop' in window);

  function copySupportEmail() {
    const done = () => toast(t("Email address copied"), 'success');
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(SUPPORT_EMAIL).then(done, () => toast(SUPPORT_EMAIL, 'info'));
    } else {
      toast(SUPPORT_EMAIL, 'info');
    }
  }

  function setOnlineSpeech(on: boolean) {
    if (on) {
      const uk = /^en-GB$/i.test(getLanguageInfo(v?.locale).bcp47 || '');
      updateSettings({ onlineSpeech: true, voiceURI: uk ? 'bridge:natural-en-gb' : 'bridge:natural-en' });
      toast(t("Switched to the Online Natural voice."), 'success');
    } else {
      updateSettings({
        onlineSpeech: false,
        voiceURI: s.voiceURI.startsWith('bridge:natural-') ? '' : s.voiceURI,
      });
    }
  }

  async function handleSavePin(e: Event) {
    e.preventDefault();
    if (savingPin) return;
    setSavingPin(true);
    try {
      await setSettingsPin(newPin);
      toast(newPin.trim() ? t("PIN saved") : t("PIN removed"), 'success');
      setNewPin('');
    } catch {
      toast(t("Couldn't save the PIN in this browser."), 'error');
    } finally {
      setSavingPin(false);
    }
  }

  const [personalVoice, setPersonalVoice] = useState(personalVoiceStatus);
  const personalVoiceAsked = useRef(false);

  useEffect(() => {
    function onVoicesChanged() {
      setPersonalVoice(personalVoiceStatus());
      void listVoices().then((list) => {
        setVoices(list);
        if (!personalVoiceAsked.current) return;
        personalVoiceAsked.current = false;
        const personal = list.find((v) => v.name.endsWith('(Personal Voice)'));
        if (personal) updateSettings({ voiceURI: personal.uri });
      });
    }
    window.addEventListener('bridge-voices-changed', onVoicesChanged);
    return () => {
      stopVoicePreview();
      window.removeEventListener('bridge-voices-changed', onVoicesChanged);
    };
  }, []);

  useEffect(() => {
    void listVoices().then(setVoices);
    void ttsCacheCount().then(setCachedPhrases);
    void getDownloadedNeuralVoices().then((installed) => {
      setStoredModels(installed);
      void listVoices().then(setVoices);
    });
  }, []);

  function close() {
    panel.value = null;
  }

  async function handleTestMirror() {
    const url = mirrorUrl.trim();
    if (!url) {
      toast(t("Using the default voice download servers."), 'info');
      return;
    }
    if (!isValidMirrorUrl(url)) {
      toast(t("That needs to be a full http:// or https:// address."), 'error');
      return;
    }
    setTestingMirror(true);
    try {
      const clean = url.replace(/\/+$/, '');
      const file = 'en_US-ljspeech-medium.onnx.json';
      let res = await fetch(`${clean}/en/en_US/ljspeech/medium/${file}`, { method: 'GET', cache: 'no-store' });
      if (!res.ok) res = await fetch(`${clean}/${file}`, { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        toast(t("Voice server is reachable."), 'success');
      } else {
        toast(t("The server answered with HTTP {0}. Check the URL and its CORS headers.", res.status), 'error');
      }
    } catch (err: any) {
      toast(t("Could not reach server: {0}", err?.message || 'Network error'), 'error');
    } finally {
      setTestingMirror(false);
    }
  }

  async function handlePrecacheVocab() {
    if (!v || precacheProgress) return;
    const lang =
      s.voiceURI === 'bridge:natural-en-gb' ? 'en-GB' : getLanguageInfo(v.locale).bcp47;
    setPrecacheProgress({ done: 0, total: 1 });
    try {
      const res = await precacheVocabularyAudio(v, lang, (done, total) => {
        setPrecacheProgress({ done, total });
      });
      const count = await ttsCacheCount();
      setCachedPhrases(count);
      toast(t("Cached {0} voice clips for \"{1}\".", res.cached, v.name), 'success');
    } catch {
      toast(t("Couldn't save audio for every phrase. Try again."), 'error');
    } finally {
      setPrecacheProgress(null);
    }
  }

  function togglePreviewVoice(uri: string, lang?: string) {
    if (previewingUri === uri) {
      stopVoicePreview();
      setPreviewingUri(null);
      return;
    }
    setPreviewingUri(uri);
    previewVoice(uri, {
      lang,
      rate: s.rate,
      pitch: s.pitch,
      volume: s.volume,
      onEnd: () => setPreviewingUri((cur) => (cur === uri ? null : cur)),
      onError: () => {
        setPreviewingUri((cur) => (cur === uri ? null : cur));
        toast(t("Preview couldn't play. Check your connection or try another voice."), 'info');
      },
    });
  }

  async function handleDownloadNeural(modelId: string, voiceURI: string, label: string) {
    if (downloadingModel) return;
    unlockAudio();
    setDownloadingModel({ id: modelId, pct: 1 });
    const ok = await downloadNeuralVoice(
      modelId,
      (pct) => {
        setDownloadingModel({ id: modelId, pct });
      },
      v,
    );
    setDownloadingModel(null);
    const [updated, count] = await Promise.all([getDownloadedNeuralVoices(), ttsCacheCount()]);
    setStoredModels(updated);
    setCachedPhrases(count);
    if (ok) {
      updateSettings({ voiceURI });
      toast(t("Downloaded {0}", label), 'success');
      togglePreviewVoice(voiceURI, NEURAL_OFFLINE_MODELS.find((model) => model.modelId === modelId)?.lang);
    } else {
      toast(t("Couldn't set up that voice. Check your connection and available storage, then try again."), 'error');
    }
  }

  async function handleRemoveNeural(modelId: string, voiceURI: string) {
    if (!canDownloadNeuralVoice(modelId) && confirmRemoval !== modelId) {
      setConfirmRemoval(modelId);
      return;
    }
    setConfirmRemoval(null);
    await removeNeuralVoice(modelId);
    const updated = await getDownloadedNeuralVoices();
    setStoredModels(updated);
    if (s.voiceURI === voiceURI) {
      updateSettings({ voiceURI: '' });
    }
    toast(t("Voice removed"), 'info');
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t("Settings")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <div class={webApp ? 'settings-web-controls' : undefined} style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2>{t("Settings")}</h2>
            {webApp && (
              <WebRefreshButton busy={!!downloadingModel || !!precacheProgress || savingPin} />
            )}
            {!storeApp && (
              <a
                href="https://github.com/bridgeaac/core"
                target="_blank"
                rel="noopener noreferrer"
                class="btn secondary sm"
                style={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
                aria-label={t("BridgeAAC on GitHub")}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>{t("GitHub")}</span>
              </a>
            )}
          </div>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>

        <div class="modal-body">
          <div class="section-box board-switch">
            {vocabList.value.length > 1 && (
              <label class="field">
                <span>{t("Board")}</span>
                <select
                  aria-label={t("Board")}
                  value={v?.id ?? ''}
                  onChange={async (e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    const item = vocabList.value.find((l) => l.id === id);
                    if (!item || id === v?.id) return;
                    const changed = await openVocab(id);
                    toast(
                      changed ? t("Switched to \"{0}\" and its setup", item.name) : t("Switched to \"{0}\"", item.name),
                      'info',
                    );
                  }}
                >
                  {vocabList.value.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label class="check-label">
              <input
                type="checkbox"
                checked={s.boardSetups}
                onChange={(e) => updateSettings({ boardSetups: (e.target as HTMLInputElement).checked })}
              />
              {t("Each board keeps its own setup")}
            </label>
            <p class="hint">
              {t("Layout, voice, volume, toolbar, access and button sizes switch with the board. When one device is shared, give each person their own board.")}
            </p>
          </div>

          <div class="tab-strip">
            <button
              type="button"
              class={`tab-btn ${tab === 'speech' ? 'active' : ''}`}
              onClick={() => setTab('speech')}
            >
              {t("Speech")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'access' ? 'active' : ''}`}
              onClick={() => setTab('access')}
            >
              {t("Access")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'display' ? 'active' : ''}`}
              onClick={() => setTab('display')}
            >
              {t("Display")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'pin' ? 'active' : ''}`}
              onClick={() => setTab('pin')}
            >
              {t("Privacy")}
            </button>
          </div>

          {tab === 'speech' && (
            <div class="settings-section">
              <div class="section-box">
                <strong>{t("Voice")}</strong>
                {missingVoice && (
                  <p class="hint" role="status">
                    {t("{0} is unavailable on this device. Speech may sound different. Preview a voice for {1} before choosing it.", missingVoice.name, missingVoice.lang)}
                  </p>
                )}
                <label class="field">
                  <select aria-label={t("Voice")}
                    value={s.voiceURI}
                    onChange={(e) =>
                      updateSettings({ voiceURI: (e.target as HTMLSelectElement).value })
                    }
                  >
                    <option value="">{t("System Default")}</option>
                    {missingVoice && <option disabled value={missingVoice.voiceURI}>{missingVoice.name} ({missingVoice.lang})</option>}
                    {voices
                      .filter((voice) => !(storeApp && voice.uri.startsWith('bridge:natural-')) && voiceAvailable(voice.uri, storedModels))
                      .map((voice) => {
                      const isPiper = voice.uri.startsWith('bridge:piper-');
                      const piperModelId = isPiper ? voice.uri.slice('bridge:piper-'.length) : '';
                      const isPiperInstalled = isPiper
                        ? storedModels.includes(piperModelId) || s.voiceURI === voice.uri
                        : true;
                      const isOnline = voice.uri.startsWith('bridge:natural-');
                      return (
                        <option
                          key={voice.uri}
                          value={voice.uri}
                          disabled={
                            (isPiper && !isPiperInstalled) ||
                            (isOnline && !s.onlineSpeech && s.voiceURI !== voice.uri)
                          }
                        >
                          {voice.name} ({voice.lang})
                          {isPiper
                            ? isPiperInstalled
                              ? t(" [offline neural — ready]")
                              : t(" [download below first]")
                            : isOnline
                              ? s.onlineSpeech
                                ? t(" [online — sends text to Google]")
                                : t(" [online — turn on below first]")
                              : voice.local
                                ? t(" [offline]")
                                : t(" [online — uses the internet]")}
                        </option>
                      );
                    })}
                  </select>
                </label>

                {personalVoice && personalVoice !== 'unsupported' && (
                  <div class="personal-voice">
                    {personalVoice === 'notDetermined' && (
                      <>
                        <p class="hint">{t("If you made a Personal Voice on this device, BridgeAAC can speak with it.")}</p>
                        <button
                          type="button"
                          class="sm-btn"
                          onClick={() => {
                            personalVoiceAsked.current = true;
                            requestPersonalVoice();
                          }}
                        >
                          {t("Use my Personal Voice")}
                        </button>
                      </>
                    )}
                    {personalVoice === 'denied' && (
                      <p class="hint">{t("To use your Personal Voice, turn on BridgeAAC in Settings > Accessibility > Personal Voice.")}</p>
                    )}
                    {personalVoice === 'authorized' &&
                      (voices.some((v) => v.name.endsWith('(Personal Voice)')) ? (
                        <p class="hint">{t("Your Personal Voice is in the voice list.")}</p>
                      ) : (
                        <p class="hint">{t("No Personal Voice yet. Make one in Settings > Accessibility > Personal Voice, then come back.")}</p>
                      ))}
                  </div>
                )}

                <div class="inline-row">
                  <label class="field" style={{ flex: 1 }}>
                    <span>{t("Rate ({0}x)", s.rate.toFixed(1))}</span>
                    <input
                      type="range"
                      min={0.4}
                      max={1.8}
                      step={0.1}
                      value={s.rate}
                      onInput={(e) =>
                        updateSettings({ rate: Number((e.target as HTMLInputElement).value) })
                      }
                    />
                  </label>
                  <label class="field" style={{ flex: 1 }}>
                    <span>{t("Pitch ({0})", s.pitch.toFixed(1))}</span>
                    <input
                      type="range"
                      min={0.5}
                      max={1.6}
                      step={0.1}
                      value={s.pitch}
                      onInput={(e) =>
                        updateSettings({ pitch: Number((e.target as HTMLInputElement).value) })
                      }
                    />
                  </label>
                  <label class="field" style={{ flex: 1 }}>
                    <span>{t("Volume ({0}%)", Math.round(s.volume * 100))}</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={s.volume}
                      onInput={(e) =>
                        updateSettings({ volume: Number((e.target as HTMLInputElement).value) })
                      }
                    />
                  </label>
                </div>

                <label class="check-label">
                  <input
                    type="checkbox"
                    checked={s.loudSpeech}
                    onChange={(e) => updateSettings({ loudSpeech: (e.target as HTMLInputElement).checked })}
                  />
                  {t("Extra-loud speech")}
                </label>
                <p class="hint">
                  {s.loudSpeech && s.voiceURI && !s.voiceURI.startsWith('bridge:')
                    ? t("This voice comes from the device and can't go louder than the device volume. Extra-loud works with natural voices and the built-in voice.")
                    : t("Makes natural voices and the built-in voice louder and easier to hear in a noisy room. It can't go past the device volume, so keep that turned up.")}
                  {deviceVolume.value !== null && ` ${t("Device volume: {0}%", Math.round(deviceVolume.value * 100))}`}
                </p>

                <div class="inline-row">
                  <button
                    type="button"
                    class="btn primary sm"
                    onClick={() => speakText(t("Hello, this is my voice in Bridge A A C."))}
                  >
                    {t("Test Voice")}
                  </button>
                  <button
                    type="button"
                    class="btn secondary sm"
                    onClick={() => {
                      panel.value = 'help';
                    }}
                  >
                    {isStoreApp() ? t("Offline Setup") : t("Device Install Guide")}
                  </button>
                </div>
              </div>

              <div class="section-box">
                <strong>{t("When speaking")}</strong>
                <div class="check-grid">
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.speakButtons}
                      onChange={(e) =>
                        updateSettings({ speakButtons: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Speak each button when tapped")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.speakOnTapWindow}
                      onChange={(e) =>
                        updateSettings({ speakOnTapWindow: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Speak sentence when message bar is tapped")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.clearAfterSpeak}
                      onChange={(e) =>
                        updateSettings({ clearAfterSpeak: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Clear message bar after speaking")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.returnHomeAfterWord}
                      onChange={(e) =>
                        updateSettings({
                          returnHomeAfterWord: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    {t("Return to Home page after adding a word")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.autoCapitalize}
                      onChange={(e) =>
                        updateSettings({ autoCapitalize: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Auto-capitalize sentences and \"I\"")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.highlightSpoken}
                      onChange={(e) =>
                        updateSettings({ highlightSpoken: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Highlight words as they are spoken")}
                  </label>
                </div>
              </div>

              {!storeApp && (
              <div class="section-box">
                <label class="check-row" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={s.onlineSpeech}
                    onChange={(e) => {
                      const on = (e.target as HTMLInputElement).checked;
                      setOnlineSpeech(on);
                    }}
                  />
                  <span>
                    <strong>{t("Allow online speech")}</strong>
                    <span class="hint" style={{ display: 'block', marginTop: '2px' }}>
                      {t("Unlocks the \"Online Natural\" voices.")}{' '}
                      <strong>
                        {t("Everything they say is sent to Google's text-to-speech service.")}
                      </strong>{' '}
                      {t("With this off, speech never leaves the device.")}
                    </span>
                  </span>
                </label>
                {!s.onlineSpeech && s.voiceURI.startsWith('bridge:natural-') && (
                  <p class="alert-box">
                    {t("You picked an online voice but online speech is off, so an offline voice is speaking instead.")}
                  </p>
                )}
              </div>
              )}

              <div class="section-box">
                <strong>{t("Pronunciations")}</strong>
                <p class="hint">
                  {t("Fix how the voice says names, places or abbreviations.")}
                </p>
                <div class="inline-row">
                  <input
                    type="text"
                    placeholder={t("Word (e.g. Kayleigh)")}
                    value={pronWord}
                    onInput={(e) => setPronWord((e.target as HTMLInputElement).value)}
                  />
                  <input
                    type="text"
                    placeholder={t("Sounds like (e.g. Kay-lee)")}
                    value={pronSoundsLike}
                    onInput={(e) => setPronSoundsLike((e.target as HTMLInputElement).value)}
                  />
                  <button
                    type="button"
                    class="btn secondary sm"
                    onClick={() => {
                      const w = pronWord.trim();
                      const ph = pronSoundsLike.trim();
                      if (!w || !ph) return;
                      updateSettings({
                        pronunciations: { ...s.pronunciations, [w]: ph },
                      });
                      setPronWord('');
                      setPronSoundsLike('');
                    }}
                  >
                    {t("Add")}
                  </button>
                </div>
                {Object.keys(s.pronunciations).length > 0 && (
                  <div class="phrase-list" style={{ marginTop: '8px', maxHeight: '140px' }}>
                    {Object.entries(s.pronunciations).map(([w, ph]) => (
                      <div key={w} class="vocab-row">
                        <span>
                          <strong>{w}</strong> &rarr; {ph}
                        </span>
                        <div class="vocab-actions">
                          <button
                            type="button"
                            class="sm-btn"
                            onClick={() => speakText(w)}
                          >
                            {t("Test")}
                          </button>
                          <button
                            type="button"
                            class="sm-btn danger-text"
                            onClick={() => {
                              const next = { ...s.pronunciations };
                              delete next[w];
                              updateSettings({ pronunciations: next });
                            }}
                          >
                            {t("Remove")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div class="section-box">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>{t("Offline audio")}</strong>
                    <p class="hint">
                      {t("Save audio for every button in")}{' '}
                      <strong>{v?.name ?? t("current vocabulary")}</strong>{' '}{t("({0} saved so far).", cachedPhrases)}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      type="button"
                      class="btn primary sm"
                      disabled={!!precacheProgress}
                      onClick={() => void handlePrecacheVocab()}
                    >
                      {precacheProgress
                        ? t("Caching {0}/{1}...", precacheProgress.done, precacheProgress.total)
                        : t("Save Vocabulary Audio")}
                    </button>
                    {cachedPhrases > 0 && !precacheProgress && (
                      <button
                        type="button"
                        class="btn secondary sm"
                        onClick={async () => {
                          await ttsCacheClear();
                          setCachedPhrases(0);
                          toast(t("Saved audio cleared"), 'info');
                        }}
                      >
                        {t("Clear ({0})", cachedPhrases)}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div class="section-box">
                <strong>{t("Piper voices")}</strong>
                <p class="hint">
                  {t("These run on the device and work offline once downloaded.")}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {NEURAL_OFFLINE_MODELS.filter((m) => canDownloadNeuralVoice(m.modelId) || storedModels.includes(m.modelId)).map((m) => {
                    const isInstalled = storedModels.includes(m.modelId);
                    const isBlocked = schoolDevice.value && Boolean(m.personalOnly);
                    const isSelected = s.voiceURI === m.voiceURI;
                    const isDownloading = downloadingModel?.id === m.modelId;
                    return (
                      <div
                        key={m.modelId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          background: isSelected
                            ? 'rgba(37, 99, 235, 0.12)'
                            : 'rgba(148, 163, 184, 0.1)',
                          border: isSelected
                            ? '1px solid #2563eb'
                            : '1px solid rgba(148, 163, 184, 0.25)',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: '200px' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                            {m.name}{' '}
                            <span style={{ opacity: 0.7, fontWeight: 400 }}>({m.sizeLabel})</span>
                          </div>
                          <div class="hint" style={{ margin: 0, fontSize: '0.78rem' }}>
                            {t(m.description)}
                          </div>
                          {!canDownloadNeuralVoice(m.modelId) && (
                            <div class="hint" style={{ margin: 0, fontSize: '0.78rem' }}>
                              {isBlocked
                                ? t("Disabled on school devices. This voice cannot currently be downloaded again.")
                                : t("If you remove this voice, you cannot currently download it again.")}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          {confirmRemoval === m.modelId ? (
                            <>
                              <button type="button" class="btn secondary sm" onClick={() => setConfirmRemoval(null)}>
                                {t("Cancel")}
                              </button>
                              <button type="button" class="btn danger sm" onClick={() => void handleRemoveNeural(m.modelId, m.voiceURI)}>
                                {t("Confirm removal")}
                              </button>
                            </>
                          ) : isDownloading ? (
                            <span class="btn secondary sm" style={{ pointerEvents: 'none' }}>
                              {t("Downloading {0}%...", downloadingModel.pct)}
                            </span>
                          ) : isBlocked ? (
                            isInstalled && (
                              <button
                                type="button"
                                class="btn secondary sm"
                                onClick={() => void handleRemoveNeural(m.modelId, m.voiceURI)}
                                title={t("Remove downloaded model")}
                                aria-label={t("Remove {0}", m.name)}
                              >
                                {t("Remove")}
                              </button>
                            )
                          ) : isInstalled ? (
                            <>
                              <button
                                type="button"
                                class={`btn sm ${isSelected ? 'primary' : 'secondary'}`}
                                onClick={() => {
                                  updateSettings({ voiceURI: m.voiceURI });
                                  speakText(t("Hello, this offline voice is now active."));
                                }}
                              >
                                {isSelected ? t("Selected") : t("Use Voice")}
                              </button>
                              <button
                                type="button"
                                class="btn secondary sm"
                                onClick={() => togglePreviewVoice(m.voiceURI, m.lang)}
                                title={t("Preview voice sound")}
                                aria-label={previewingUri === m.voiceURI ? t("Stop preview") : t("Preview {0}", m.name)}
                              >
                                {previewingUri === m.voiceURI ? t("Stop") : t("Test")}
                              </button>
                              <button
                                type="button"
                                class="btn secondary sm"
                                onClick={() => void handleRemoveNeural(m.modelId, m.voiceURI)}
                                title={t("Remove downloaded model")}
                                aria-label={t("Remove {0}", m.name)}
                              >
                                {t("Remove")}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                class="btn secondary sm"
                                onClick={() => togglePreviewVoice(m.voiceURI, m.lang)}
                                title={t("Preview voice sound")}
                                aria-label={previewingUri === m.voiceURI ? t("Stop preview") : t("Preview {0}", m.name)}
                              >
                                {previewingUri === m.voiceURI ? t("Stop") : t("Preview")}
                              </button>
                              <button
                                type="button"
                                class="btn secondary sm"
                                disabled={!!downloadingModel}
                                onClick={() =>
                                  void handleDownloadNeural(m.modelId, m.voiceURI, m.name)
                                }
                                aria-label={t("Download {0} ({1})", m.name, m.sizeLabel)}
                              >
                                {t("Download ({0})", m.sizeLabel)}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div class="section-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{t("Voice download server")}</strong>
                    <p class="hint">
                      {t("If your school or clinic hosts the Piper voice files, put that address here.")}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="url"
                    class="field-input"
                    style={{ flex: 1, minWidth: '240px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #94a3b8' }}
                    placeholder="https://voices.bridgeaac.org or http://192.168.1.100:8080/voices"
                    value={mirrorUrl}
                    onInput={(e) => {
                      const val = (e.target as HTMLInputElement).value;
                      setMirrorUrlState(val);
                      setVoiceMirrorUrl(val);
                    }}
                  />
                  <button
                    type="button"
                    class="btn secondary sm"
                    disabled={testingMirror}
                    onClick={() => void handleTestMirror()}
                  >
                    {testingMirror ? t("Testing...") : t("Test Connection")}
                  </button>
                  {mirrorUrl && (
                    <button
                      type="button"
                      class="btn secondary sm"
                      onClick={() => {
                        setMirrorUrlState('');
                        setVoiceMirrorUrl('');
                        toast(t("Back to the default servers."), 'info');
                      }}
                    >
                      {t("Reset")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'access' && (
            <div class="settings-section">
              <div class="section-box">
                <strong>{t("Access Method")}</strong>
                <select aria-label={t("Access Method")}
                  value={s.access}
                  onChange={(e) =>
                    updateSettings({
                      access: (e.target as HTMLSelectElement).value as AccessSetting,
                    })
                  }
                >
                  <option value="touch">{t("Direct Touch / Mouse / Dwell")}</option>
                  <option value="scan">{t("Switch Scanning")}</option>
                  <option value="partner">{t("Partner-Assisted Scanning")}</option>
                </select>
              </div>

              {s.access === 'partner' && (
                <div class="section-box">
                  <strong>{t("Partner-assisted scanning")}</strong>
                  <p class="hint">
                    {t("For someone who can't touch the screen or use a switch. A partner taps Next to light up one row or button at a time and reads it aloud. When the person signals yes, with a look, a sound, a nod or any sign you agree on, the partner taps \"Yes, this one\".")}
                  </p>
                  <p class="hint">
                    {t("Rows light up first, then the buttons in the chosen row. On a photo scene, each spot lights up in turn.")}
                  </p>
                  <div class="inline-row">
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Pattern")}</span>
                      <select
                        value={s.scanPattern}
                        onChange={(e) =>
                          updateSettings({
                            scanPattern: (e.target as HTMLSelectElement).value as ScanPatternSetting,
                          })
                        }
                      >
                        <option value="row-column">{t("Row then Column")}</option>
                        <option value="column-row">{t("Column then Row")}</option>
                        <option value="linear">{t("Linear (Button by Button)")}</option>
                      </select>
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Highlight Color")}</span>
                      <input
                        type="color"
                        value={s.scanColor || '#f59e0b'}
                        onInput={(e) => updateSettings({ scanColor: (e.target as HTMLInputElement).value })}
                        style={{ height: '38px', width: '100%', padding: '2px', cursor: 'pointer' }}
                      />
                    </label>
                  </div>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.auditoryScanning}
                      onChange={(e) => updateSettings({ auditoryScanning: (e.target as HTMLInputElement).checked })}
                    />
                    {t("The device says each button as it lights up, so the partner doesn't have to read it")}
                  </label>
                </div>
              )}

              {s.access === 'partner' ? null : s.access === 'touch' ? (
                <div class="section-box">
                  <strong>{t("Touch timing")}</strong>
                  <div class="inline-row">
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Hold Duration ({0} ms)", s.holdMs)}</span>
                      <input
                        type="range"
                        min={0}
                        max={1200}
                        step={50}
                        value={s.holdMs}
                        onInput={(e) =>
                          updateSettings({ holdMs: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Ignore Repeat ({0} ms)", s.ignoreRepeatMs)}</span>
                      <input
                        type="range"
                        min={0}
                        max={2000}
                        step={100}
                        value={s.ignoreRepeatMs}
                        onInput={(e) =>
                          updateSettings({
                            ignoreRepeatMs: Number((e.target as HTMLInputElement).value),
                          })
                        }
                      />
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Pointer Dwell ({0} ms, 0 = off)", s.dwellMs)}</span>
                      <input
                        type="range"
                        min={0}
                        max={2500}
                        step={100}
                        value={s.dwellMs}
                        onInput={(e) =>
                          updateSettings({ dwellMs: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                  </div>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.activateOnRelease}
                      onChange={(e) =>
                        updateSettings({
                          activateOnRelease: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    {t("Activate button on release instead of press")}
                  </label>
                </div>
              ) : (
                <div class="section-box">
                  <strong>{t("Switch scanning")}</strong>
                  <div class="inline-row">
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Pattern")}</span>
                      <select
                        value={s.scanPattern}
                        onChange={(e) =>
                          updateSettings({
                            scanPattern: (e.target as HTMLSelectElement).value as ScanPatternSetting,
                          })
                        }
                      >
                        <option value="row-column">{t("Row then Column")}</option>
                        <option value="column-row">{t("Column then Row")}</option>
                        <option value="linear">{t("Linear (Button by Button)")}</option>
                      </select>
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Mode")}</span>
                      <select
                        value={s.scanMode}
                        onChange={(e) =>
                          updateSettings({
                            scanMode: (e.target as HTMLSelectElement).value as 'auto' | 'step',
                          })
                        }
                      >
                        <option value="auto">{t("Automatic Timer (Space to select)")}</option>
                        <option value="step">{t("Two-Switch Step (Enter = Next, Space = Select)")}</option>
                      </select>
                    </label>
                  </div>
                  <div class="inline-row">
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Speed ({0} ms)", s.scanIntervalMs)}</span>
                      <input
                        type="range"
                        min={400}
                        max={3500}
                        step={100}
                        value={s.scanIntervalMs}
                        onInput={(e) =>
                          updateSettings({
                            scanIntervalMs: Number((e.target as HTMLInputElement).value),
                          })
                        }
                      />
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Loops (")}{s.scanLoops || t("Unlimited")})</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={s.scanLoops}
                        onInput={(e) =>
                          updateSettings({
                            scanLoops: Number((e.target as HTMLInputElement).value) || 0,
                          })
                        }
                      />
                    </label>
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("Scan Highlight Color")}</span>
                      <input
                        type="color"
                        value={s.scanColor || '#f59e0b'}
                        onInput={(e) =>
                          updateSettings({
                            scanColor: (e.target as HTMLInputElement).value,
                          })
                        }
                        style={{ height: '38px', width: '100%', padding: '2px', cursor: 'pointer' }}
                      />
                    </label>
                  </div>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.auditoryScanning}
                      onChange={(e) =>
                        updateSettings({
                          auditoryScanning: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    {t("Auditory scanning (announce each button aloud when highlighted)")}
                  </label>
                  {s.auditoryScanning && (
                    <div class="inline-row">
                      <label class="field" style={{ flex: 1 }}>
                        <span>{t("Cue sound")}</span>
                        <select
                          value={s.scanCueStyle}
                          onChange={(e) =>
                            updateSettings({ scanCueStyle: (e.target as HTMLSelectElement).value as 'speech' | 'beep' })
                          }
                        >
                          <option value="speech">{t("Say the button's word")}</option>
                          <option value="beep">{t("Beep only, so nothing private is said aloud")}</option>
                        </select>
                      </label>
                      <label class="field" style={{ flex: 1 }}>
                        <span>{t("Cue volume ({0}%)", Math.round(s.scanCueVolume * 100))}</span>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={10}
                          value={Math.round(s.scanCueVolume * 100)}
                          onInput={(e) => updateSettings({ scanCueVolume: Number((e.target as HTMLInputElement).value) / 100 })}
                        />
                      </label>
                    </div>
                  )}
                  <label class="field">
                    <span>{s.scanGraceMs > 0 ? t("Late press time ({0} ms)", s.scanGraceMs) : t("Late press time (off)")}</span>
                    <input
                      type="range"
                      min={0}
                      max={800}
                      step={50}
                      value={s.scanGraceMs}
                      onInput={(e) => updateSettings({ scanGraceMs: Number((e.target as HTMLInputElement).value) })}
                    />
                    <small class="hint">
                      {t("A press that comes this soon after the highlight moves picks the button it just left. This helps when presses come a little late.")}
                    </small>
                  </label>
                  <label class="field">
                    <span>{t("Speak, Delete Word and Clear")}</span>
                    <select
                      value={s.scanMessageRow}
                      onChange={(e) =>
                        updateSettings({ scanMessageRow: (e.target as HTMLSelectElement).value as 'off' | 'first' | 'last' })
                      }
                    >
                      <option value="off">{t("Not scanned")}</option>
                      <option value="first">{t("Scanned first, as their own row")}</option>
                      <option value="last">{t("Scanned last, as their own row")}</option>
                    </select>
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.scanQuickBar && s.quickBar}
                      onChange={(e) => {
                        const on = (e.target as HTMLInputElement).checked;
                        updateSettings(on ? { scanQuickBar: true, quickBar: true } : { scanQuickBar: false });
                      }}
                    />
                    {t("Scan quick phrases first, before everything else")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.scanKeepGoing}
                      onChange={(e) => updateSettings({ scanKeepGoing: (e.target as HTMLInputElement).checked })}
                    />
                    {t("Keep scanning after a choice, without another press")}
                  </label>
                  <button
                    type="button"
                    class="btn secondary sm"
                    onClick={() => {
                      updateSettings({
                        scanMode: 'auto',
                        scanPattern: 'row-column',
                        scanGraceMs: 300,
                        scanKeepGoing: true,
                        scanMessageRow: 'first',
                        scanQuickBar: true,
                        quickBar: true,
                      });
                      toast(t("Recommended one-switch settings are on."), 'success');
                    }}
                  >
                    {t("Use recommended one-switch settings")}
                  </button>
                </div>
              )}
              <div class="section-box">
                <strong>{t("Keyboard navigation")}</strong>
                <p class="hint">
                  {t("Tab and the arrow keys move between buttons. Enter or Space presses one.")}
                </p>
                <div class="check-grid">
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.highContrastFocus}
                      onChange={(e) =>
                        updateSettings({
                          highContrastFocus: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    {t("High-visibility focus ring for keyboard & switch navigation")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.reducedMotion}
                      onChange={(e) =>
                        updateSettings({
                          reducedMotion: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    {t("Reduce motion & button animations")}
                  </label>
                </div>
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div class="settings-section">
              <LayoutPicker />
              <ToolbarSettings />
              <QuickPhrasesSettings />
              <div class="section-box">
                <strong>{t("Look")}</strong>
                <div class="settings-grid">
                    <label class="field">
                      <span>{t("Theme")}</span>
                      <select
                        value={s.theme}
                        onChange={(e) =>
                          updateSettings({
                            theme: (e.target as HTMLSelectElement).value as ThemeSetting,
                          })
                        }
                      >
                        <option value="auto">{t("System Default")}</option>
                        <option value="light">{t("Light Mode")}</option>
                        <option value="dark">{t("Dark Mode")}</option>
                        <option value="calm">{t("Calm Mode (Low Visual Overload)")}</option>
                        <option value="contrast">{t("High Contrast")}</option>
                      </select>
                    </label>
                    <label class="field">
                      <span>{t("Button Color Palette")}</span>
                      <select
                        value={s.colorCoding || 'default'}
                        onChange={(e) =>
                          updateSettings({
                            colorCoding: (e.target as HTMLSelectElement).value as ColorCodingSetting,
                          })
                        }
                      >
                        <option value="default">{t("Standard Fitzgerald Key")}</option>
                        <option value="pastel">{t("Soft Pastel (Low Sensory)")}</option>
                        <option value="vivid">{t("Vivid High-Saturation")}</option>
                        <option value="monochrome">{t("Uniform Monochrome")}</option>
                      </select>
                    </label>
                    <label class="field">
                      <span>{t("Font Style")}</span>
                      <select
                        value={s.fontFamily || 'system'}
                        onChange={(e) =>
                          updateSettings({
                            fontFamily: (e.target as HTMLSelectElement).value as FontFamilySetting,
                          })
                        }
                      >
                        <option value="system">{t("System Sans-Serif (Default)")}</option>
                        <option value="rounded">{t("Friendly Rounded")}</option>
                        <option value="dyslexic">{t("Accessible / Dyslexia-Friendly")}</option>
                        <option value="serif">{t("Classic Serif")}</option>
                        <option value="mono">{t("Monospace")}</option>
                      </select>
                    </label>
                    <label class="field">
                      <span>{t("Accent Color")}</span>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <input
                          type="color"
                          value={s.accentColor || '#2563eb'}
                          onInput={(e) =>
                            updateSettings({ accentColor: (e.target as HTMLInputElement).value })
                          }
                          style={{ height: '34px', width: '44px', padding: '2px', cursor: 'pointer' }}
                        />
                        {['#2563eb', '#0d9488', '#7c3aed', '#db2777', '#ea580c'].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateSettings({ accentColor: hex })}
                            aria-label={t("Accent color {0}", hex)}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '999px',
                              background: hex,
                              border:
                                s.accentColor === hex ? '2px solid var(--card-fg)' : '1px solid #94a3b8',
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </label>
                </div>
              </div>
              <div class="section-box">
                <strong>{t("Language")}</strong>
                <div class="settings-grid">
                    <label class="field">
                      <span>{t("App Interface Language")}</span>
                      <select
                        value={s.uiLanguage || 'auto'}
                        onChange={(e) =>
                          updateSettings({
                            uiLanguage: (e.target as HTMLSelectElement).value,
                          })
                        }
                      >
                        <option value="auto">{t("Auto (Follow Active Board)")}</option>
                        {SUPPORTED_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.nativeName} ({l.englishName})
                          </option>
                        ))}
                        {[
                          ...availableLocales().filter((c) => !isBuiltInLanguage(c)),
                          ...(s.uiLanguage && s.uiLanguage !== 'auto' && !isBuiltInLanguage(s.uiLanguage) && !availableLocales().includes(s.uiLanguage) ? [s.uiLanguage] : []),
                        ].map((code) => (
                          <option key={code} value={code}>
                            {languageLabel(code)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {v && (
                      <label class="field">
                        <span>{t("Active Board Language")}</span>
                        <select
                          value={getLanguageInfo(v.locale).code}
                          onChange={(e) => {
                            const code = normalizeLangCode((e.target as HTMLSelectElement).value);
                            commit((cur) => translateVocabulary(cur, code));
                            toast(BOARD_LANGUAGE_CHANGED[code]);
                          }}
                        >
                          {SUPPORTED_LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>
                              {l.nativeName} ({l.englishName})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                </div>
              </div>
              <div class="section-box">
                <strong>{t("Size and spacing")}</strong>
                <div class="settings-grid">
                    <label class="field">
                      <span>{t("Button Text Size ({0}%)", Math.round(s.labelScale * 100))}</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.6}
                        step={0.05}
                        value={s.labelScale}
                        onInput={(e) =>
                          updateSettings({ labelScale: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                    <label class="field">
                      <span>{t("Symbol Size ({0}%)", Math.round((s.iconScale ?? 1) * 100))}</span>
                      <input
                        type="range"
                        min={0.6}
                        max={1.4}
                        step={0.05}
                        value={s.iconScale ?? 1}
                        onInput={(e) =>
                          updateSettings({ iconScale: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                    <label class="field">
                      <span>{t("Message Bar Text Size ({0}%)", Math.round(s.messageFontScale * 100))}</span>
                      <input
                        type="range"
                        min={0.8}
                        max={1.8}
                        step={0.1}
                        value={s.messageFontScale}
                        onInput={(e) =>
                          updateSettings({
                            messageFontScale: Number((e.target as HTMLInputElement).value),
                          })
                        }
                      />
                    </label>
                    <label class="field">
                      <span>{t("Label Position")}</span>
                      <select
                        value={s.labelPosition || 'auto'}
                        onChange={(e) =>
                          updateSettings({
                            labelPosition: (e.target as HTMLSelectElement).value as LabelPositionSetting,
                          })
                        }
                      >
                        <option value="auto">{t("Per-Button Default")}</option>
                        <option value="top">{t("Always Above Symbol")}</option>
                        <option value="bottom">{t("Always Below Symbol")}</option>
                      </select>
                    </label>
                    <label class="field">
                      <span>{t("Button Spacing ({0} px)", s.buttonGap)}</span>
                      <input
                        type="range"
                        min={1}
                        max={14}
                        step={1}
                        value={s.buttonGap}
                        onInput={(e) =>
                          updateSettings({ buttonGap: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                    <label class="field">
                      <span>{t("Corner Roundness (")}{s.buttonRadius ?? 10}{' '}{t("px)")}</span>
                      <input
                        type="range"
                        min={0}
                        max={28}
                        step={2}
                        value={s.buttonRadius ?? 10}
                        onInput={(e) =>
                          updateSettings({ buttonRadius: Number((e.target as HTMLInputElement).value) })
                        }
                      />
                    </label>
                </div>
              </div>
              <div class="section-box">
                <strong>{t("Buttons")}</strong>
                <div class="check-grid">
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.showImages}
                      onChange={(e) =>
                        updateSettings({ showImages: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Show button symbols")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.showButtonBorders}
                      onChange={(e) =>
                        updateSettings({ showButtonBorders: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Show button borders")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.soundFeedback}
                      onChange={(e) =>
                        updateSettings({ soundFeedback: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Play click sound on press")}
                  </label>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.reducedMotion}
                      onChange={(e) =>
                        updateSettings({ reducedMotion: (e.target as HTMLInputElement).checked })
                      }
                    />
                    {t("Reduce motion & animations")}
                  </label>
                </div>
              </div>
              <div class="section-box">
                <strong>{t("Settings file")}</strong>
                <p class="hint">
                  {t("Save your settings to a file or load them back.")}
                </p>
                <div class="inline-row">
                  <button
                    type="button"
                    class="btn secondary sm"
                    onClick={() => {
                      const { pin: _pin, onboarded: _onboarded, ...exportable } = s;
                      void saveFile('bridgeaac-settings.json', JSON.stringify(exportable, null, 2), 'application/json')
                        .then(() => toast(t("Settings saved to a file"), 'success'))
                        .catch(() => toast(t("Couldn't save the settings file."), 'error'));
                    }}
                  >
                    {t("Export Settings JSON")}
                  </button>
                  <label class="btn secondary sm" style={{ cursor: 'pointer' }}>
                    {t("Import Settings JSON")}
                    <input
                      type="file"
                      accept=".json,application/json"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (!file) return;
                        try {
                          const restored = sanitizeImportedSettings(JSON.parse(await file.text()));
                          if (Object.keys(restored).length === 0) throw new Error('empty');
                          updateSettings(restored);
                          toast(t("Settings restored"), 'success');
                        } catch {
                          toast(t("That file isn't a BridgeAAC settings backup."), 'error');
                        }
                      }}
                    />
                  </label>
                  {!storeApp && (
                    <a
                      href="https://github.com/bridgeaac/core"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn secondary sm"
                      style={{ textDecoration: 'none' }}
                    >
                      {t("View on GitHub")}
                    </a>
                  )}
                  {!storeApp && (
                    <a
                      href="https://github.com/bridgeaac/core/releases/latest"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn secondary sm"
                      style={{ textDecoration: 'none' }}
                    >
                      {t("GitHub Releases")}
                    </a>
                  )}
                </div>
              </div>
              <p class="hint">
                {t("Picture credits: BridgeAAC symbols are original and MIT licensed.")}{' '}
                <a href="https://mulberrysymbols.org" target="_blank" rel="noopener noreferrer">
                  {t("Mulberry Symbols")}
                </a>{' '}
                {t("by Steve Lee are licensed under")}{' '}
                <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
                  CC BY-SA 4.0
                </a>
                {t(". Emoji pictures come from the font on your device.")}
              </p>
            </div>
          )}

          {tab === 'pin' && (
            <div class="settings-section">
              <div class="section-box">
                <strong>{t("PIN lock")}</strong>
                <p class="hint">
                  {t("Require a PIN before opening Edit Mode, Vocabularies, or Settings.")}{' '}
                  {s.pin ? t("A PIN is currently set.") : t("No PIN is set.")}
                </p>
                <form
                  class="inline-row"
                  style={{ alignItems: 'flex-end' }}
                  onSubmit={(e) => void handleSavePin(e)}
                >
                  <label class="field" style={{ flex: '1 1 200px', maxWidth: '280px' }}>
                    <span>{s.pin ? t("New PIN (leave blank to remove)") : t("New PIN")}</span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={newPin}
                      placeholder={s.pin ? '••••' : t("None")}
                      onInput={(e) => setNewPin((e.target as HTMLInputElement).value)}
                    />
                  </label>
                  <button type="submit" class="btn secondary sm" disabled={savingPin}>
                    {s.pin ? (newPin.trim() ? t("Change PIN") : t("Remove PIN")) : t("Set PIN")}
                  </button>
                </form>
                <p class="hint">
                  {t("The PIN keeps the board from being changed by accident. It isn't encryption, so keep a screen lock on the device too.")}
                </p>
              </div>

              <div class="section-box">
                <strong>{t("Lock button positions")}</strong>
                <p class="hint">
                  {t("Learning where words live is how people get fast on a board. When this is on, buttons can't be moved or resized, and grids can't change size. You can still add buttons in empty spaces, change words and pictures, and hide or show buttons.")}
                </p>
                <label class="check-label">
                  <input
                    type="checkbox"
                    checked={s.lockPositions}
                    onChange={(e) => updateSettings({ lockPositions: (e.target as HTMLInputElement).checked })}
                  />
                  <Icon name="lock" size={16} /> {t("Lock button positions")}
                </label>
              </div>

              <div class="section-box">
                <strong>{t("Word use log")}</strong>
                <p class="hint">
                  {t("Counts which buttons are used each day, for progress notes and therapy goals. It's off unless you turn it on, and it never leaves this device unless you export it.")}
                </p>
                <label class="check-label">
                  <input
                    type="checkbox"
                    checked={s.usageLog}
                    onChange={(e) => updateSettings({ usageLog: (e.target as HTMLInputElement).checked })}
                  />
                  {t("Keep a word use log")}
                </label>
                <div class="link-row">
                  <button type="button" class="btn secondary sm" onClick={() => (panel.value = 'usage')}>
                    <Icon name="chart" size={16} /> {t("Open word use report")}
                  </button>
                </div>
              </div>

              <BackupSection />

              {!storeApp && <DistrictSection />}

              {!storeApp && (
                <div class="section-box">
                  <strong>{t("Online features")}</strong>
                  <label class="check-label">
                    <input
                      type="checkbox"
                      checked={s.onlineSpeech}
                      onChange={(e) => setOnlineSpeech((e.target as HTMLInputElement).checked)}
                    />
                    <span>
                      <strong>{t("Online speech")}</strong>{t(". What's spoken goes to Google's text-to-speech service.")}
                    </span>
                  </label>
                </div>
              )}

              <div class="section-box">
                <strong>{t("Your privacy")}</strong>
                <p class="hint">
                  {storeApp
                    ? t("No accounts, no ads, no analytics and no tracking. Boards, photos, moods, planner tasks and notes stay on this device unless you export them. BridgeAAC only goes online when you download a voice. Updates come from the App Store.")
                    : t("No accounts, no analytics, no tracking. Boards, photos, moods, planner tasks and notes stay on this device unless you export them. The app only goes online to update itself and download voices you pick, plus online speech if you turn it on.")}
                </p>
                <div class="link-row">
                  <a href="https://bridgeaac.org/privacy.html" target="_blank" rel="noopener noreferrer" class="btn secondary sm">
                    {t("Privacy Policy")}
                  </a>
                  <a href="https://bridgeaac.org/terms.html" target="_blank" rel="noopener noreferrer" class="btn secondary sm">
                    {t("Terms of Use")}
                  </a>
                  <a href="https://bridgeaac.org" target="_blank" rel="noopener noreferrer" class="btn secondary sm">
                    {t("Website")}
                  </a>
                </div>
              </div>

              <div class="section-box contact-card">
                <strong>{t("Help and contact")}</strong>
                <p class="hint">
                  {t("Found a bug, stuck on setup, or need a board laid out a certain way? Email us and we'll help.")}
                </p>
                <span class="contact-address">{SUPPORT_EMAIL}</span>
                <div class="link-row">
                  <a href={`mailto:${SUPPORT_EMAIL}?subject=BridgeAAC%20help`} class="btn primary sm">
                    {t("Email Support")}
                  </a>
                  <button type="button" class="btn secondary sm" onClick={copySupportEmail}>
                    {t("Copy Address")}
                  </button>
                </div>
              </div>

              <div class="section-box">
                <strong>{t("Disclaimer")}</strong>
                <p class="hint">
                  {t("BridgeAAC is communication software, not an FDA-approved medical device. It does not provide medical or clinical advice and has no emergency call (911) connectivity. Provided \"AS IS\" without warranty of any kind.")}
                </p>
              </div>

              <div class="section-box">
                <strong>{t("Erase all data")}</strong>
                <p class="hint">
                  {t("This deletes every board, photo, note and saved speech audio on this device. Downloaded voices are kept. It can't be undone. Export anything you want to keep first.")}
                </p>
                {confirmErase ? (
                  <div class="link-row">
                    <button type="button" class="btn secondary sm" onClick={() => setConfirmErase(false)}>
                      {t("Cancel")}
                    </button>
                    <button
                      type="button"
                      class="btn danger sm"
                      onClick={async () => {
                        await resetAllLocalData();
                        resetSettings();
                        window.location.reload();
                      }}
                    >
                      {t("Erase Everything")}
                    </button>
                  </div>
                ) : (
                  <div class="link-row">
                    <button type="button" class="btn danger sm" onClick={() => setConfirmErase(true)}>
                      {t("Erase All Local Data")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div class="modal-footer">
            <button
              type="button"
              class="btn secondary"
              onClick={() => {
                resetSettings();
                toast(t("Settings reset"), 'info');
              }}
            >
              {t("Reset Defaults")}
            </button>
            <button type="button" class="btn primary" onClick={close}>
              {t("Done")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
