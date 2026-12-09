import { useEffect, useMemo, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { getLanguageInfo, type LangCode } from '../i18n';
import { settings, updateSettings } from '../settings';
import { schoolDevice } from '../schoolDevice';
import { toast, vocab } from '../state';
import {
  downloadNeuralVoice,
  getDownloadedNeuralVoices,
  isNoveltyVoice,
  listVoices,
  NEURAL_OFFLINE_MODELS,
  previewVoice,
  sameLanguage,
  stopVoicePreview,
  voiceQuality,
  type VoiceInfo,
} from '../engine/speech';
import { Icon } from './Icon';

interface VoicePickerProps {
  locale: LangCode;
}

const INITIAL_DEVICE_VOICES = 8;

export function VoicePicker({ locale }: VoicePickerProps) {
  const s = settings.value;
  const langInfo = getLanguageInfo(locale);
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [storedModels, setStoredModels] = useState<string[]>([]);
  const [playingUri, setPlayingUri] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<{ id: string; pct: number } | null>(null);
  const [showAllDevice, setShowAllDevice] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void listVoices().then((list) => {
        if (alive) setVoices(list);
      });
    };
    refresh();
    void getDownloadedNeuralVoices().then((ids) => {
      if (alive) setStoredModels(ids);
    });
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (synth) {
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', refresh);
      } else {
        synth.onvoiceschanged = refresh;
      }
    }
    return () => {
      alive = false;
      stopVoicePreview();
      if (synth && typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', refresh);
      }
    };
  }, []);

  const neuralForLang = useMemo(() => {
    return NEURAL_OFFLINE_MODELS.filter(
      (m) =>
        sameLanguage(m.lang, langInfo.bcp47) &&
        (!schoolDevice.value || !m.personalOnly || storedModels.includes(m.modelId)),
    );
  }, [langInfo.bcp47, storedModels, schoolDevice.value]);

  const deviceForLang = useMemo(() => {
    const filtered = voices.filter(
      (v) =>
        !v.uri.startsWith('bridge:') &&
        sameLanguage(v.lang, langInfo.bcp47) &&
        !isNoveltyVoice(v),
    );
    return filtered.sort((a, b) => voiceQuality(b, langInfo.bcp47) - voiceQuality(a, langInfo.bcp47));
  }, [voices, langInfo.bcp47]);

  const visibleDeviceVoices = showAllDevice
    ? deviceForLang
    : deviceForLang.slice(0, INITIAL_DEVICE_VOICES);

  const effectiveDefaultUri = useMemo(() => {
    if (s.voiceURI) return s.voiceURI;
    const installedNeural = neuralForLang.find((m) => storedModels.includes(m.modelId));
    if (installedNeural) return installedNeural.voiceURI;
    return deviceForLang[0]?.uri ?? '';
  }, [s.voiceURI, neuralForLang, storedModels, deviceForLang]);

  function togglePreview(uri: string, lang?: string) {
    if (playingUri === uri) {
      stopVoicePreview();
      setPlayingUri(null);
      return;
    }
    setPlayingUri(uri);
    previewVoice(uri, {
      lang: lang || langInfo.bcp47,
      rate: s.rate,
      pitch: s.pitch,
      volume: s.volume,
      onEnd: () => {
        setPlayingUri((cur) => (cur === uri ? null : cur));
      },
      onError: () => {
        setPlayingUri((cur) => (cur === uri ? null : cur));
        toast(t("Preview couldn't play. Check your connection or try another voice."), 'info');
      },
    });
  }

  async function handleDownload(modelId: string, voiceURI: string, name: string) {
    if (downloading) return;
    stopVoicePreview();
    setPlayingUri(null);
    setDownloading({ id: modelId, pct: 2 });
    const ok = await downloadNeuralVoice(
      modelId,
      (pct) => setDownloading({ id: modelId, pct }),
      vocab.value,
    );
    setDownloading(null);
    if (ok) {
      const updated = await getDownloadedNeuralVoices();
      setStoredModels(updated);
      updateSettings({ voiceURI });
      toast(t("{0} is ready to use.", name), 'success');
      togglePreview(voiceURI, langInfo.bcp47);
    } else {
      toast(t("Voice download failed. Check your connection and try again."), 'error');
    }
  }

  function selectVoice(uri: string) {
    updateSettings({ voiceURI: uri });
  }

  const hasAnyVoice = neuralForLang.length > 0 || deviceForLang.length > 0;

  return (
    <div class="voice-picker">
      {neuralForLang.length > 0 && (
        <section class="voice-picker-section">
          <div class="voice-picker-section-head">
            <h2 class="voice-picker-heading">{t("Natural offline voices")}</h2>
            <p class="voice-picker-hint">
              {t("Sounds natural and works offline after a one-time download. Tap Preview to listen first.")}
            </p>
          </div>
          <div class="voice-picker-list">
            {neuralForLang.map((m) => {
              const isInstalled = storedModels.includes(m.modelId);
              const isSelected = effectiveDefaultUri === m.voiceURI;
              const isPlaying = playingUri === m.voiceURI;
              const isDownloading = downloading?.id === m.modelId;
              return (
                <div
                  key={m.modelId}
                  class={`voice-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    if (isInstalled) selectVoice(m.voiceURI);
                  }}
                >
                  <div class="voice-card-info">
                    <div class="voice-card-title-row">
                      <span class="voice-card-name">{m.name}</span>
                      <span class={`voice-pill ${isInstalled ? 'ready' : ''}`}>
                        {isInstalled ? t("Downloaded") : m.sizeLabel}
                      </span>
                    </div>
                    <p class="voice-card-desc">{t(m.description)}</p>
                    {isDownloading && (
                      <div class="voice-progress" role="progressbar" aria-valuenow={downloading.pct} aria-valuemin={0} aria-valuemax={100}>
                        <div class="voice-progress-fill" style={{ width: `${downloading.pct}%` }} />
                      </div>
                    )}
                  </div>
                  <div class="voice-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      class={`voice-action-btn voice-preview-btn ${isPlaying ? 'playing' : ''}`}
                      onClick={() => togglePreview(m.voiceURI, m.lang)}
                      aria-pressed={isPlaying}
                      aria-label={isPlaying ? t("Stop preview") : t("Preview {0}", m.name)}
                    >
                      <Icon name={isPlaying ? 'stop' : 'speak'} size={16} />
                      <span>{isPlaying ? t("Stop") : t("Preview")}</span>
                    </button>
                    {isDownloading ? (
                      <span class="voice-action-btn voice-use-btn downloading">
                        {t("Downloading {0}%...", downloading.pct)}
                      </span>
                    ) : isInstalled ? (
                      <button
                        type="button"
                        class={`voice-action-btn voice-use-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => selectVoice(m.voiceURI)}
                        aria-pressed={isSelected}
                      >
                        {isSelected && <Icon name="check" size={16} />}
                        <span>{isSelected ? t("Selected") : t("Use")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        class="voice-action-btn voice-use-btn"
                        disabled={Boolean(downloading)}
                        onClick={() => void handleDownload(m.modelId, m.voiceURI, m.name)}
                      >
                        <Icon name="download" size={16} />
                        <span>{t("Download & Use")}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {deviceForLang.length > 0 && (
        <section class="voice-picker-section">
          <div class="voice-picker-section-head">
            <h2 class="voice-picker-heading">{t("Voices on this device")}</h2>
            <p class="voice-picker-hint">
              {t("Ready right away with no download.")}
            </p>
          </div>
          <div class="voice-picker-list">
            {visibleDeviceVoices.map((v) => {
              const isSelected = effectiveDefaultUri === v.uri;
              const isPlaying = playingUri === v.uri;
              return (
                <div
                  key={v.uri}
                  class={`voice-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => selectVoice(v.uri)}
                >
                  <div class="voice-card-info">
                    <div class="voice-card-title-row">
                      <span class="voice-card-name">{v.name}</span>
                      {v.lang && <span class="voice-pill">{v.lang}</span>}
                    </div>
                  </div>
                  <div class="voice-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      class={`voice-action-btn voice-preview-btn ${isPlaying ? 'playing' : ''}`}
                      onClick={() => togglePreview(v.uri, v.lang)}
                      aria-pressed={isPlaying}
                      aria-label={isPlaying ? t("Stop preview") : t("Preview {0}", v.name)}
                    >
                      <Icon name={isPlaying ? 'stop' : 'speak'} size={16} />
                      <span>{isPlaying ? t("Stop") : t("Preview")}</span>
                    </button>
                    <button
                      type="button"
                      class={`voice-action-btn voice-use-btn ${isSelected ? 'active' : ''}`}
                      onClick={() => selectVoice(v.uri)}
                      aria-pressed={isSelected}
                    >
                      {isSelected && <Icon name="check" size={16} />}
                      <span>{isSelected ? t("Selected") : t("Use")}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {deviceForLang.length > INITIAL_DEVICE_VOICES && (
            <button
              type="button"
              class="voice-show-more"
              onClick={() => setShowAllDevice((v) => !v)}
            >
              {showAllDevice
                ? t("Show fewer device voices")
                : t("Show all {0} device voices", deviceForLang.length)}
            </button>
          )}
        </section>
      )}

      {!hasAnyVoice && (
        <div class="voice-picker-empty">
          <p>
            {t("No extra voices were found on this device for {0}. BridgeAAC will use its built-in offline voice, and you can change it any time in Settings.", langInfo.englishName)}
          </p>
        </div>
      )}
    </div>
  );
}
