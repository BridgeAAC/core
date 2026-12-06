import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/t';
import { showText, speakText } from '../state';

function sizeFor(text: string): string {
  const n = text.length;
  if (n <= 12) return 'min(20vw, 24vh)';
  if (n <= 30) return 'min(12vw, 16vh)';
  if (n <= 70) return 'min(7vw, 11vh)';
  if (n <= 140) return 'min(5vw, 8vh)';
  return 'min(3.6vw, 6vh)';
}

export function ShowText() {
  const text = showText.value ?? '';
  const [flipped, setFlipped] = useState(false);

  function close() {
    showText.value = null;
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div class="show-overlay" role="dialog" aria-modal="true" aria-label={t("Message in large text")}>
      <p class={`show-text${flipped ? ' flipped' : ''}`} style={{ fontSize: sizeFor(text) }}>
        {text}
      </p>
      <div class="show-actions">
        <button type="button" class="btn secondary" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
          {t("Flip")}
        </button>
        <button type="button" class="btn secondary" onClick={() => speakText(text)}>
          {t("Speak")}
        </button>
        <button type="button" class="btn primary" onClick={close} autoFocus>
          {t("Done")}
        </button>
      </div>
    </div>
  );
}
