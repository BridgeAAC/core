import { computed, effect, signal } from '@preact/signals';
import { t, uiLang } from './i18n/t';
import { settings } from './settings';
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

type WatchPayload = {
  phrases: string[];
  lang: string;
  rate: number;
  labels: Record<string, string>;
};

type WearSyncPlugin = { setPhrases(payload: WatchPayload): Promise<void> };

function isAndroidApp(): boolean {
  const cap = (window as any).Capacitor;
  return Boolean(cap?.isNativePlatform?.()) && cap?.getPlatform?.() === 'android';
}

let wearSync: Promise<WearSyncPlugin | null> | null = null;

function wearPlugin(): Promise<WearSyncPlugin | null> {
  wearSync ??= import('@capacitor/core')
    .then(({ registerPlugin }) => registerPlugin<WearSyncPlugin>('WearSync'))
    .catch(() => null);
  return wearSync;
}

const speechRate = computed(() => settings.value.rate);

function watchPayload(): WatchPayload {
  uiLang();
  return {
    phrases: savedMessages.value.slice(0, 50),
    lang: vocab.value?.locale ?? 'en',
    rate: speechRate.value,
    labels: {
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
    },
  };
}

export function initNativeBridge(): void {
  const h = handler();
  if (!h) {
    if (isAndroidApp()) {
      effect(() => {
        const payload = watchPayload();
        void wearPlugin().then((plugin) => plugin?.setPhrases(payload).catch(() => {}));
      });
    }
    return;
  }
  const w = window as any;
  w.__bridgeCommand = (name: string, arg?: string) => runNativeCommand(name, arg ?? '');
  w.__bridgeVoicesChanged = () => window.dispatchEvent(new Event('bridge-voices-changed'));
  w.__bridgeOnDeviceVolume = (level: unknown) => setDeviceVolume(level);
  effect(() => {
    const payload = watchPayload();
    try {
      h.postMessage({ action: 'phrases', ...payload });
    } catch {}
  });
}
