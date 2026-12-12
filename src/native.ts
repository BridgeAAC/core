import { effect, signal } from '@preact/signals';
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

export const LOW_DEVICE_VOLUME = 0.3;
export const deviceVolume = signal<number | null>(null);
export const lowVolumeDismissed = signal(false);

export function setDeviceVolume(level: unknown): void {
  if (typeof level !== 'number' || !Number.isFinite(level)) return;
  const clean = Math.max(0, Math.min(1, level));
  if (clean >= LOW_DEVICE_VOLUME) lowVolumeDismissed.value = false;
  deviceVolume.value = clean;
}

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
  w.__bridgeOnDeviceVolume = (level: unknown) => setDeviceVolume(level);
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
      yes: t('Yes'),
      no: t('No'),
      help: t('Help'),
      stop: t('Stop'),
      more: t('More'),
      bathroom: t('Bathroom'),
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
