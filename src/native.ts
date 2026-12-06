import { effect } from '@preact/signals';
import { t, uiLang } from './i18n/t';
import {
  clearMessage,
  goBack,
  goHome,
  keyboardOpen,
  message,
  panel,
  requireUnlock,
  savedMessages,
  speakMessage,
  speakText,
  vocab,
} from './state';

type Handler = { postMessage(msg: unknown): void };

function handler(): Handler | undefined {
  return (window as any).webkit?.messageHandlers?.bridgeSwift;
}

export function personalVoiceStatus(): string | undefined {
  const status = (window as any).__bridgePersonalVoice;
  return typeof status === 'string' ? status : undefined;
}

export function requestPersonalVoice(): void {
  handler()?.postMessage({ action: 'requestPersonalVoice' });
}

export function runNativeCommand(name: string, arg = ''): void {
  switch (name) {
    case 'speak':
      if (message.value.trim()) speakMessage();
      break;
    case 'clear':
      clearMessage();
      break;
    case 'home':
      goHome();
      break;
    case 'back':
      goBack();
      break;
    case 'keyboard':
      panel.value = null;
      keyboardOpen.value = true;
      break;
    case 'phrases':
      panel.value = 'messages';
      break;
    case 'settings':
      requireUnlock(() => (panel.value = 'settings'));
      break;
    case 'say':
      speakText(arg);
      break;
  }
}

export function initNativeBridge(): void {
  const h = handler();
  if (!h) return;
  const w = window as any;
  w.__bridgeCommand = (name: string, arg?: string) => runNativeCommand(name, arg ?? '');
  w.__bridgeVoicesChanged = () => window.dispatchEvent(new Event('bridge-voices-changed'));
  effect(() => {
    uiLang();
    const labels = {
      board: t('Board'),
      speak: t('Speak'),
      clear: t('Clear Message'),
      home: t('Home'),
      back: t('Back'),
      keyboard: t('Keyboard'),
      phrases: t('Phrases'),
      settings: t('Settings'),
      say: t('Say'),
    };
    try {
      h.postMessage({
        action: 'phrases',
        phrases: savedMessages.value.slice(0, 50),
        lang: vocab.value?.locale ?? 'en',
        labels,
      });
    } catch {}
  });
}
