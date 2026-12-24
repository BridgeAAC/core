import { useRef, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { LayoutChoices } from './LayoutPicker';
import { VoicePicker } from './VoicePicker';
import { stopVoicePreview } from '../engine/speech';
import { discardSetupBoard, firstRunBoard, installStarter, openVocab, panel, toast, vocab } from '../state';
import { updateSettings } from '../settings';
import { PAGE_SETS, starterName, type PageSetSize } from '../data/starter';
import { SUPPORTED_LANGUAGES, type LangCode, normalizeLangCode, resolveActiveLang } from '../i18n';
import { settings } from '../settings';
import { PAGESET_STRINGS } from './pageset-i18n';

interface PageSetModalProps {
  isOnboarding?: boolean;
}

export function PageSetModal({ isOnboarding = false }: PageSetModalProps) {
  const currentLang = resolveActiveLang(vocab.value?.locale);
  const [selectedSize, setSelectedSize] = useState<PageSetSize>(() =>
    typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600 ? 42 : 60,
  );
  const [selectedLocale, setSelectedLocale] = useState<LangCode>(
    (SUPPORTED_LANGUAGES.some((l) => l.code === currentLang) ? currentLang : 'en') as LangCode,
  );
  const uiPref = settings.value.uiLanguage;
  const ps = PAGESET_STRINGS[uiPref && uiPref !== 'auto' ? normalizeLangCode(uiPref) : selectedLocale];
  const [installing, setInstalling] = useState(false);
  const [step, setStep] = useState<'board' | 'voice' | 'layout'>('board');
  const installed = useRef<{ size: PageSetSize; locale: LangCode; id: string } | null>(null);

  function handleBack() {
    stopVoicePreview();
    if (isOnboarding) {
      updateSettings({ onboarded: true });
    }
    panel.value = null;
  }

  function finishOnboarding() {
    stopVoicePreview();
    updateSettings({ onboarded: true });
    panel.value = null;
  }

  function goToStep(next: 'board' | 'voice' | 'layout') {
    stopVoicePreview();
    setStep(next);
  }

  async function handleNext() {
    if (installing) return;
    setInstalling(true);
    try {
      const chosen = PAGE_SETS.find((p) => p.size === selectedSize) ?? PAGE_SETS[1];
      const prior = installed.current;
      const firstRun = isOnboarding && !prior ? await firstRunBoard() : null;
      const reuse =
        prior && prior.size === selectedSize && prior.locale === selectedLocale
          ? prior
          : firstRun && firstRun.size === selectedSize && firstRun.locale === selectedLocale
            ? firstRun
            : null;
      const id = reuse ? reuse.id : await installStarter(selectedLocale, selectedSize);
      installed.current = { size: selectedSize, locale: selectedLocale, id };
      await openVocab(id);
      if (isOnboarding) {
        const leftover = prior && prior.id !== id ? prior.id : firstRun && firstRun.id !== id ? firstRun.id : null;
        if (leftover) await discardSetupBoard(leftover);
      }
      if (isOnboarding) {
        setStep('voice');
        return;
      }
      updateSettings({ onboarded: true });
      toast(ps.loaded(starterName(selectedSize, selectedLocale), chosen.grid), 'success');
      panel.value = null;
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error');
    } finally {
      setInstalling(false);
    }
  }

  if (step === 'voice') {
    return (
      <div class="modal-backdrop pageset-backdrop" onClick={finishOnboarding}>
        <div
          class="modal-card pageset-modal pageset-voice"
          role="dialog"
          aria-modal="true"
          aria-label={t("Choose a voice")}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="pageset-header">
            <h1 class="pageset-title">{t("Choose a voice")}</h1>
            <p class="pageset-subtitle">
              {t("Preview voices and pick one that feels right. You can change your voice or adjust its speed any time in Settings.")}
            </p>
          </div>
          <div class="pageset-voice-body">
            <VoicePicker locale={selectedLocale} keepShownVoice />
          </div>
          <div class="pageset-footer">
            <button type="button" class="pageset-btn pageset-btn-back" onClick={() => goToStep('board')}>
              {ps.back}
            </button>
            <button type="button" class="pageset-btn pageset-btn-next pageset-btn-continue" onClick={() => goToStep('layout')}>
              {ps.next}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'layout') {
    return (
      <div class="modal-backdrop pageset-backdrop" onClick={finishOnboarding}>
        <div
          class="modal-card pageset-modal pageset-layout"
          role="dialog"
          aria-modal="true"
          aria-label={t("Choose a layout")}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="pageset-header">
            <h1 class="pageset-title">{t("Choose a layout")}</h1>
            <p class="pageset-subtitle">
              {t("This sets where the message, Speak and the other controls go. You can change it any time in Settings, under Display.")}
            </p>
          </div>
          <div class="pageset-layout-body">
            <LayoutChoices />
          </div>
          <div class="pageset-footer">
            <button type="button" class="pageset-btn pageset-btn-back" onClick={() => goToStep('voice')}>
              {ps.back}
            </button>
            <button type="button" class="pageset-btn pageset-btn-next pageset-btn-continue" onClick={finishOnboarding}>
              {t("Start")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div class="modal-backdrop pageset-backdrop" onClick={handleBack}>
      <div
        class="modal-card pageset-modal"
        role="dialog"
        aria-modal="true"
        aria-label={ps.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="pageset-header">
          <h1 class="pageset-title">{ps.title}</h1>
          <p class="pageset-subtitle">
            {ps.subtitle}
          </p>
        </div>

        <div class="pageset-toolbar">
          <label class="pageset-lang-label">
            <span>{ps.language}</span>
            <select
              value={selectedLocale}
              onChange={(e) => setSelectedLocale((e.target as HTMLSelectElement).value as LangCode)}
              class="pageset-lang-select"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.englishName})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div class="pageset-grid">
          {PAGE_SETS.map((p) => {
            const isSelected = selectedSize === p.size;
            return (
              <button
                key={p.size}
                type="button"
                class={`pageset-card ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  if (isSelected) {
                    void handleNext();
                  } else {
                    setSelectedSize(p.size);
                  }
                }}
                aria-pressed={isSelected}
              >
                <div class="pageset-card-main">
                  <h2 class="pageset-card-title">{starterName(p.size, selectedLocale)}</h2>
                  <p class="pageset-card-desc">{ps.desc[p.size]}</p>
                </div>
                <div class="pageset-badge">
                  {p.badge ? `${p.grid} • ${p.badge}` : p.grid}
                </div>
              </button>
            );
          })}
        </div>

        <div class="pageset-footer">
          <button
            type="button"
            class="pageset-btn pageset-btn-back"
            onClick={handleBack}
            disabled={installing}
          >
            {ps.back}
          </button>
          <button
            type="button"
            class="pageset-btn pageset-btn-next pageset-btn-continue"
            onClick={() => void handleNext()}
            disabled={installing}
          >
            {installing ? ps.loading : ps.next}
          </button>
        </div>
      </div>
    </div>
  );
}
