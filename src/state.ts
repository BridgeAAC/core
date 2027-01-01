import { boardLocale, loadLanguage, t } from './i18n/t';
import { getLanguageInfo, normalizeLangCode } from './i18n';
import { signal, computed, batch, effect } from '@preact/signals';
import {
  type Action,
  type Button,
  type ButtonVariant,
  type ID,
  type Page,
  type Vocabulary,
  FORM_DEFAULT,
} from './model';
import { settings, updateSettings } from './settings';
import { boardSetupFor, forgetBoardSetup, rememberBoardSetup, sameSetup, setupFromSettings } from './boardSetup';
import {
  deleteVocab,
  kvGet,
  kvSet,
  listVocabs,
  loadVocab,
  requestPersistentStorage,
  purgeRetiredPictureCache,
  saveVocab,
  summarize,
  type VocabSummary,
} from './store/db';
import { forgetAssetsWithPrefix, playAsset, preloadMulberryForVocabulary, stopAudio } from './store/assets';
import { replaceRetiredPictures } from './data/retired-pictures';
import { backspace, deleteWord, insertText } from './engine/message';
import {
  isSpeaking,
  setOnlineSpeechAllowed,
  speak as ttsSpeak,
  stopSpeaking,
  unlockAudio,
  voiceAllowed,
  warmupOfflineVoice,
} from './engine/speech';
import { Predictor, type PredictorData } from './engine/predict';
import { createStarterVocabulary, type PageSetSize } from './data/starter';
import { ensureButtonImage } from './data/icons';
import { putAssets } from './store/db';
import { isSecureBackup } from './io/secureBackup';
import { randomToken } from './store/secure';
import type { ImportResult } from './model';
import { movedButtonCount } from './positions';
import {
  emptyLog,
  pruneLog,
  recordSpoken,
  recordWord,
  sanitizeLog,
  type UsageLog,
} from './usage';


effect(() => {
  setOnlineSpeechAllowed(settings.value.onlineSpeech === true);
});

export type Panel =
  | null
  | 'menu'
  | 'vocabs'
  | 'settings'
  | 'pages'
  | 'messages'
  | 'tools'
  | 'help'
  | 'pageSettings'
  | 'pageset'
  | 'usage'
  | 'print';

export const vocabList = signal<VocabSummary[]>([]);
export const vocab = signal<Vocabulary | null>(null);

effect(() => {
  const locale = vocab.value?.locale;
  if (locale) {
    void loadLanguage(normalizeLangCode(locale));
    try {
      localStorage.setItem('bridgeaac.boardLocale', locale);
    } catch {}
  }
  boardLocale.value = locale;
});
export const pageId = signal<ID>('');
export const backStack = signal<ID[]>([]);
export const form = signal<number>(FORM_DEFAULT);
const DRAFT_KEY = 'bridgeaac.draft';

function readDraft(): string {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(DRAFT_KEY) ?? '' : '';
  } catch {
    return '';
  }
}

export const message = signal(readDraft());

effect(() => {
  const text = message.value;
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (text) sessionStorage.setItem(DRAFT_KEY, text);
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
});
export const speaking = signal(false);
export const spokenRange = signal<{ start: number; end: number } | null>(null);
export const mode = signal<'use' | 'edit'>('use');
export const panel = signal<Panel>(null);
export const keyboardOpen = signal(false);
export const showText = signal<string | null>(null);
export const modeling = signal(false);
export const modeledTap = signal<{ id: string; at: number } | null>(null);
export const revealMode = signal(false);
export const usageLog = signal<UsageLog>(emptyLog());
export const booted = signal(false);
export const fatalError = signal<string | null>(null);

export interface EditTarget {
  pageId: ID;
  buttonId?: ID;
  row?: number;
  col?: number;
}
export const editTarget = signal<EditTarget | null>(null);
export const clipboardButton = signal<Button | null>(null);
export const movingButton = signal<{ pageId: ID; buttonId: ID; label: string } | null>(null);

export const savedMessages = signal<string[]>([]);
export const spokenHistory = signal<string[]>([]);

export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error' | 'success';
  action?: { label: string; run: () => void };
}
export const toasts = signal<Toast[]>([]);
let toastId = 1;
export function toast(
  text: string,
  kind: Toast['kind'] = 'info',
  action?: Toast['action'],
  ms = 4000,
): void {
  const id = toastId++;
  toasts.value = [...toasts.value, { id, text, kind, action }];
  setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), ms);
}

export const pendingRestore = signal<{ name: string; bytes: Uint8Array } | null>(null);
export const pinRequest = signal<{ run: () => void } | null>(null);
export const overlayOpen = computed(
  () =>
    panel.value !== null ||
    keyboardOpen.value ||
    showText.value !== null ||
    editTarget.value !== null ||
    pendingRestore.value !== null ||
    pinRequest.value !== null,
);
export function requireUnlock(run: () => void): void {
  if (!settings.value.pin) run();
  else pinRequest.value = { run };
}

export function unlockedEdit(run: () => void): void {
  if (mode.value === 'edit') run();
  else requireUnlock(run);
}

export const currentPage = computed<Page | null>(() => {
  const v = vocab.value;
  if (!v) return null;
  return (
    v.pages.find((p) => p.id === pageId.value) ??
    v.pages.find((p) => p.id === v.homePageId) ??
    v.pages[0] ??
    null
  );
});

export const homePage = computed<Page | null>(() => {
  const v = vocab.value;
  return v ? (v.pages.find((p) => p.id === v.homePageId) ?? v.pages[0] ?? null) : null;
});

export const canGoBack = computed(
  () => backStack.value.length > 0 || currentPage.value?.id !== homePage.value?.id,
);

export let predictor = new Predictor();
let predictorSaveTimer: ReturnType<typeof setTimeout> | undefined;
function schedulePredictorSave(): void {
  clearTimeout(predictorSaveTimer);
  predictorSaveTimer = setTimeout(() => void kvSet('predictor', predictor.toJSON()), 1500);
}

export async function boot(): Promise<void> {
  try {
    void requestPersistentStorage();
    const [pd, saved, hist, usage] = await Promise.all([
      kvGet<PredictorData>('predictor'),
      kvGet<string[]>('savedMessages'),
      kvGet<string[]>('history'),
      kvGet<UsageLog>('usageLog'),
    ]);
    if (usage) usageLog.value = sanitizeLog(usage);
    if (pd) {
      try {
        predictor = Predictor.fromJSON(pd);
      } catch {}
    }
    savedMessages.value = saved ?? [];
    spokenHistory.value = hist ?? [];

    let list = await listVocabs();
    if (list.length === 0) {
      const deviceLang = typeof navigator !== 'undefined' ? normalizeLangCode(navigator.language) : 'en';
      const { vocab: starter } = createStarterVocabulary(deviceLang);
      await saveVocab(starter);
      await kvSet<FirstRunBoard>('firstRunBoard', { id: starter.id, size: 60, locale: deviceLang });
      list = await listVocabs();
    }
    vocabList.value = list;
    const last = (await kvGet<string>('lastVocab')) ?? '';
    const pick = list.find((l) => l.id === last) ?? list[0];
    await openVocab(pick.id);
    whenIdle(() => warmupOfflineVoice(vocab.value?.locale ?? 'en'));
    whenIdle(() => void purgeRetiredPictureCache());
  } catch (e) {
    fatalError.value = e instanceof Error ? e.message : String(e);
  } finally {
    booted.value = true;
  }
}

export function whenIdle(run: () => void): void {
  const w = globalThis as typeof globalThis & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(run, { timeout: 4000 });
  } else {
    setTimeout(run, 1500);
  }
}

export async function refreshVocabList(): Promise<void> {
  vocabList.value = await listVocabs();
}

effect(() => {
  const s = settings.value;
  const v = vocab.value;
  if (!v || !s.boardSetups) return;
  rememberBoardSetup(v.id, s);
});

export async function openVocab(id: ID): Promise<boolean> {
  if (savePending) await flushSave();
  const v = await loadVocab(id);
  if (!v) throw new Error(t("That vocabulary could not be found."));
  const saved = settings.value.boardSetups ? boardSetupFor(v.id) : null;
  if (saved?.voiceURI && !voiceAllowed(saved.voiceURI)) saved.voiceURI = '';
  const setupChanged = !!saved && !sameSetup(setupFromSettings({ ...settings.value, ...saved }), setupFromSettings(settings.value));
  batch(() => {
    if (saved) settings.value = { ...settings.value, ...saved };
    vocab.value = v;
    pageId.value = v.homePageId;
    backStack.value = [];
    form.value = FORM_DEFAULT;
    clearUndo();
    mode.value = 'use';
    editTarget.value = null;
    movingButton.value = null;
  });
  void kvSet('lastVocab', id);
  const labels: string[] = [];
  for (const p of v.pages) {
    for (const b of p.buttons) {
      if (b.label && b.label.length < 24) labels.push(b.label);
    }
  }
  predictor.observeVocabulary(labels);
  whenIdle(() => void preloadMulberryForVocabulary(v));
  return setupChanged;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let savePending = false;
let lastBoardWrite = Promise.resolve(true);

let undoStack: Vocabulary[] = [];
let redoStack: Vocabulary[] = [];
export const undoDepth = signal(0);
export const redoDepth = signal(0);

function scheduleSave(): void {
  clearTimeout(saveTimer);
  savePending = true;
  saveTimer = setTimeout(() => void flushSave(), 350);
}

export async function saveBeforeRefresh(): Promise<boolean> {
  if (savePending) await flushSave();
  return (await lastBoardWrite) && !savePending;
}

export async function flushSave(): Promise<void> {
  clearTimeout(saveTimer);
  savePending = false;
  const v = vocab.value;
  if (!v) return;
  try {
    lastBoardWrite = saveVocab(v);
    if (!(await lastBoardWrite)) warnNotSaved();
    const idx = vocabList.value.findIndex((s) => s.id === v.id);
    const next = [...vocabList.value];
    if (idx >= 0) next[idx] = summarize(v);
    else next.unshift(summarize(v));
    vocabList.value = next;
    afterSave?.(v);
  } catch (e) {
    savePending = true;
    toast(t("Couldn't save changes on this device. Export a backup so you don't lose them."), 'error', undefined, 9000);
    console.error(e);
  }
}

let warnedNotSaved = false;
function warnNotSaved(): void {
  if (warnedNotSaved) return;
  warnedNotSaved = true;
  toast(t("Couldn't save changes on this device. Export a backup so you don't lose them."), 'error', undefined, 9000);
}

type EditGuard = (prev: Vocabulary, next: Vocabulary) => string | null;
let editGuard: EditGuard | null = null;
let afterSave: ((v: Vocabulary) => void) | null = null;

export function setEditGuard(fn: EditGuard | null): void {
  editGuard = fn;
}

export function setAfterSave(fn: ((v: Vocabulary) => void) | null): void {
  afterSave = fn;
}

function clearUndo(): void {
  undoStack = [];
  redoStack = [];
  undoDepth.value = 0;
  redoDepth.value = 0;
}

export async function applySyncedVocabulary(v: Vocabulary): Promise<void> {
  replaceRetiredPictures(v);
  if (vocab.value?.id === v.id) {
    batch(() => {
      vocab.value = v;
      clearUndo();
      ensurePageExists();
      const target = editTarget.value;
      if (target && !v.pages.some((p) => p.id === target.pageId)) editTarget.value = null;
    });
    await flushSave();
    return;
  }
  await saveVocab(v);
  await refreshVocabList();
}

if (typeof document !== 'undefined') {
  const saveNow = () => {
    if (savePending) void flushSave();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow();
  });
  window.addEventListener('pagehide', saveNow);
}

export function commit(fn: (v: Vocabulary) => Vocabulary): void {
  const v = vocab.value;
  if (!v) return;
  const next = fn(v);
  if (next === v) return;
  const blocked = editGuard?.(v, next);
  if (blocked) {
    toast(blocked, 'error');
    return;
  }
  if (settings.value.lockPositions && movedButtonCount(v, next) > 0) {
    toast(t("Button positions are locked. To move buttons, turn off \"Lock button positions\" in Settings → Privacy."), 'error', undefined, 7000);
    return;
  }
  undoStack.push(v);
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
  vocab.value = { ...next, updatedAt: Date.now() };
  undoDepth.value = undoStack.length;
  redoDepth.value = 0;
  scheduleSave();
}

export function undo(): void {
  const prev = undoStack.pop();
  const cur = vocab.value;
  if (!prev || !cur) return;
  redoStack.push(cur);
  vocab.value = { ...prev, updatedAt: Date.now() };
  undoDepth.value = undoStack.length;
  redoDepth.value = redoStack.length;
  ensurePageExists();
  scheduleSave();
}

export function redo(): void {
  const nxt = redoStack.pop();
  const cur = vocab.value;
  if (!nxt || !cur) return;
  undoStack.push(cur);
  vocab.value = { ...nxt, updatedAt: Date.now() };
  undoDepth.value = undoStack.length;
  redoDepth.value = redoStack.length;
  ensurePageExists();
  scheduleSave();
}

function ensurePageExists(): void {
  const v = vocab.value;
  if (!v) return;
  if (!v.pages.some((p) => p.id === pageId.value)) pageId.value = v.homePageId;
  backStack.value = backStack.value.filter((id) => v.pages.some((p) => p.id === id));
}

export function replaceVocabInPlace(v: Vocabulary): void {
  vocab.value = v;
  scheduleSave();
}

export function gotoPage(id: ID, opts: { push?: boolean } = {}): void {
  const v = vocab.value;
  if (!v || !v.pages.some((p) => p.id === id)) return;
  const cur = pageId.value;
  if (id === cur) return;
  batch(() => {
    if (id === v.homePageId) {
      backStack.value = [];
    } else if (opts.push !== false && cur) {
      const next = [...backStack.value, cur];
      backStack.value = next.length > 60 ? next.slice(-60) : next;
    }
    pageId.value = id;
  });
}

export function goHome(): void {
  const v = vocab.value;
  if (!v) return;
  batch(() => {
    backStack.value = [];
    pageId.value = v.homePageId;
  });
}

export function goBack(): void {
  const stack = backStack.value;
  if (stack.length) {
    const prev = stack[stack.length - 1];
    batch(() => {
      backStack.value = stack.slice(0, -1);
      pageId.value = prev;
    });
  } else {
    goHome();
  }
}

export interface ResolvedButton {
  label: string;
  message?: string;
  image?: string;
  actions: Action[];
  hidden: boolean;
  pronunciation?: string;
}

export function resolveButton(b: Button, f: number = form.value): ResolvedButton {
  let v: ButtonVariant | undefined;
  if (b.variants) v = b.variants[f] ?? b.variants[FORM_DEFAULT];
  if (v) {
    const actions = v.actions && v.actions.length ? v.actions : b.actions;
    const rawImg = v.image ?? b.image;
    return {
      label: v.label,
      message: v.message,
      image: ensureButtonImage({ label: v.label, message: v.message, actions, image: rawImg }),
      actions,
      hidden: !!(v.hidden ?? b.hidden),
      pronunciation: b.pronunciation,
    };
  }
  return {
    label: b.label,
    message: b.message,
    image: ensureButtonImage(b),
    actions: b.actions,
    hidden: !!b.hidden,
    pronunciation: b.pronunciation,
  };
}

function speechLang(locale?: string): string {
  if (locale && /^[a-z]{2,3}[-_][A-Za-z]{2,4}$/.test(locale.trim())) return locale.trim().replace('_', '-');
  return getLanguageInfo(locale).bcp47;
}

function speechSettings() {
  const s = settings.value;
  return {
    voiceURI: s.voiceURI || undefined,
    rate: s.rate,
    pitch: s.pitch,
    volume: s.volume,
    loud: s.loudSpeech,
    muted: s.muted,
  };
}

export function speakText(
  text: string,
  opts: { highlight?: boolean; onDone?: () => void; volumeScale?: number } = {},
): void {
  const clean = text.trim();
  if (!clean) {
    opts.onDone?.();
    return;
  }
  unlockAudio();
  const base = speechSettings();
  ttsSpeak(clean, {
    settings: opts.volumeScale !== undefined ? { ...base, volume: base.volume * opts.volumeScale } : base,
    lang: speechLang(vocab.value?.locale),
    replacements: settings.value.pronunciations,
    onStart: () => {
      speaking.value = true;
    },
    onBoundary: (charIndex, len) => {
      if (opts.highlight && settings.value.highlightSpoken) {
        spokenRange.value = { start: charIndex, end: charIndex + len };
      }
    },
    onEnd: (completed) => {
      speaking.value = isSpeaking();
      spokenRange.value = null;
      if (!completed) isMessageSpeaking = false;
      if (completed) opts.onDone?.();
    },
  });
}

let isMessageSpeaking = false;

export function stopAllSpeech(): void {
  isMessageSpeaking = false;
  stopSpeaking();
  stopAudio();
  speaking.value = false;
  spokenRange.value = null;
}

function pushHistory(text: string): void {
  const txt = text.trim();
  if (!txt) return;
  const next = [txt, ...spokenHistory.value.filter((m) => m !== txt)].slice(0, 60);
  spokenHistory.value = next;
  void kvSet('history', next);
  predictor.learn(txt);
  schedulePredictorSave();
}

export const soundOff = computed(() => settings.value.muted || settings.value.volume <= 0);

export function turnSoundOn(): void {
  updateSettings({ muted: false, volume: settings.value.volume > 0 ? settings.value.volume : 1 });
}

export function speakMessage(): void {
  const text = message.value;
  if (!text.trim()) return;
  if (speaking.value && isMessageSpeaking) {
    stopAllSpeech();
    return;
  }
  if (soundOff.value) {
    toast(t("Sound is off, so nothing was spoken."), 'info', { label: t("Turn sound on"), run: turnSoundOn }, 8000);
    return;
  }
  stopAllSpeech();
  isMessageSpeaking = true;
  pushHistory(text);
  logSpoken();
  speakText(text, {
    highlight: true,
    onDone: () => {
      isMessageSpeaking = false;
      if (settings.value.clearAfterSpeak) clearMessage();
    },
  });
}

export function clearMessage(): void {
  batch(() => {
    message.value = '';
    form.value = FORM_DEFAULT;
  });
}

export function setMessage(text: string): void {
  message.value = text;
}

export function insertIntoMessage(
  text: string,
  opts: { attach?: boolean; noSpace?: boolean } = {},
): void {
  message.value = insertText(message.value, text, {
    ...opts,
    autoCapitalize: settings.value.autoCapitalize,
    lang: normalizeLangCode(vocab.value?.locale ?? 'en'),
  });
}

export function backspaceMessage(): void {
  message.value = backspace(message.value);
}

export function deleteWordFromMessage(): void {
  message.value = deleteWord(message.value);
}

export function saveCurrentMessage(): void {
  const txt = message.value.trim();
  if (!txt) {
    toast(t("Nothing to save yet"), 'info');
    return;
  }
  const next = [txt, ...savedMessages.value.filter((m) => m !== txt)];
  savedMessages.value = next;
  void kvSet('savedMessages', next);
  toast(t("Saved to Phrases"), 'success');
}

export function removeSavedMessage(text: string): void {
  const next = savedMessages.value.filter((m) => m !== text);
  savedMessages.value = next;
  void kvSet('savedMessages', next);
}

export function clearHistory(): void {
  spokenHistory.value = [];
  void kvSet('history', []);
}

let usageSaveTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleUsageSave(): void {
  clearTimeout(usageSaveTimer);
  usageSaveTimer = setTimeout(() => {
    const log = usageLog.value;
    pruneLog(log);
    void kvSet('usageLog', log);
  }, 1200);
}

export function logUse(text: string, modeled = false): void {
  if (!settings.value.usageLog) return;
  const log = usageLog.value;
  if (!recordWord(log, text, modeled)) return;
  usageLog.value = { ...log };
  scheduleUsageSave();
}

function logSpoken(): void {
  if (!settings.value.usageLog) return;
  const log = usageLog.value;
  recordSpoken(log);
  usageLog.value = { ...log };
  scheduleUsageSave();
}

export function clearUsageLog(): void {
  clearTimeout(usageSaveTimer);
  usageLog.value = emptyLog();
  void kvSet('usageLog', usageLog.value);
}

export function speakQuickPhrase(text: string): void {
  const clean = text.trim();
  if (!clean) return;
  stopAllSpeech();
  speakText(clean);
  logUse(clean, modeling.value);
}

export function activateButton(b: Button): void {
  const r = resolveButton(b);
  if (r.hidden) return;
  if (modeling.value) {
    modelButton(r, b);
    return;
  }
  runActions(r, b);
}

function modelButton(r: ResolvedButton, b: Button): void {
  const at = Date.now();
  modeledTap.value = { id: b.id, at };
  setTimeout(() => {
    if (modeledTap.value?.at === at) modeledTap.value = null;
  }, 900);
  const actions = r.actions.filter((a) => a.type !== 'unsupported');
  const defaultText = (r.message ?? r.label) || '';
  const speakAction = actions.find((a): a is Extract<Action, { type: 'speak' }> => a.type === 'speak');
  const insertAction = actions.find((a): a is Extract<Action, { type: 'insert' }> => a.type === 'insert');
  const word = insertAction ? (insertAction.text ?? defaultText) : actions.length === 0 ? defaultText : '';
  const said = speakAction ? (speakAction.text ?? r.pronunciation ?? defaultText) : word ? (r.pronunciation ?? word) : '';
  if (said.trim()) speakText(said);
  if (word.trim()) logUse(word, true);
  for (const a of actions) {
    if (a.type === 'navigate') gotoPage(a.pageId);
    else if (a.type === 'back') goBack();
    else if (a.type === 'home') goHome();
    else if (a.type === 'playSound') void playAsset(a.assetId, settings.value.volume);
  }
}

export function runActions(r: ResolvedButton, _source?: Button): void {
  const s = settings.value;
  let actions = r.actions.filter((a) => a.type !== 'unsupported');
  const defaultText = (r.message ?? r.label) || '';
  if (actions.length === 0) {
    actions = [{ type: 'insert' }];
  }
  let inserted = '';
  let spokeWindow = false;
  let navigated = false;

  for (const a of actions) {
    switch (a.type) {
      case 'insert': {
        const text = a.text ?? defaultText;
        if (text) {
          insertIntoMessage(text, { attach: a.attach, noSpace: a.noSpace });
          inserted += text;
          logUse(text);
        }
        break;
      }
      case 'speak': {
        const text = a.text ?? r.pronunciation ?? defaultText;
        speakText(text);
        break;
      }
      case 'speakWindow':
        spokeWindow = true;
        break;
      case 'navigate':
        gotoPage(a.pageId);
        navigated = true;
        break;
      case 'back':
        goBack();
        navigated = true;
        break;
      case 'home':
        goHome();
        navigated = true;
        break;
      case 'clear':
        stopAllSpeech();
        clearMessage();
        break;
      case 'backspace':
        backspaceMessage();
        break;
      case 'deleteWord':
        deleteWordFromMessage();
        break;
      case 'setForm':
        form.value = a.form;
        break;
      case 'playSound':
        void playAsset(a.assetId, s.volume);
        break;
      case 'volumeUp':
        settingsPatchVolume(0.1);
        break;
      case 'volumeDown':
        settingsPatchVolume(-0.1);
        break;
      case 'toggleMute':
        settings.value = { ...settings.value, muted: !settings.value.muted };
        toast(settings.value.muted ? t("Voice muted") : t("Voice on"), 'info');
        break;
      case 'speakTime':
        speakText(
          new Date().toLocaleTimeString(vocab.value?.locale || [], {
            hour: 'numeric',
            minute: '2-digit',
          }),
        );
        break;
      case 'speakDate':
        speakText(
          new Date().toLocaleDateString(vocab.value?.locale || [], {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          }),
        );
        break;
      case 'copy':
        void navigator.clipboard
          ?.writeText(message.value)
          .then(() => toast(t("Copied"), 'success'))
          .catch(() => toast(t("Couldn't copy"), 'error'));
        break;
      case 'share':
        if (navigator.share) void navigator.share({ text: message.value }).catch(() => undefined);
        else {
          void navigator.clipboard
            ?.writeText(message.value)
            .then(() => toast(t("Copied (sharing not available)"), 'info'))
            .catch(() => undefined);
        }
        break;
      case 'saveMessage':
        saveCurrentMessage();
        break;
      case 'openUrl':
        if (/^https?:\/\//i.test(a.url)) window.open(a.url, '_blank', 'noopener');
        break;
      case 'keyboard':
        keyboardOpen.value = true;
        break;
      default:
        break;
    }
  }

  if (spokeWindow) {
    speakMessage();
  } else if (s.speakButtons && inserted.trim()) {
    speakText(r.pronunciation ?? inserted);
  }

  if (!navigated && inserted.trim() && s.returnHomeAfterWord) {
    goHome();
  }
}

function settingsPatchVolume(delta: number): void {
  const s = settings.value;
  const v = Math.max(0, Math.min(1, Math.round((s.volume + delta) * 20) / 20));
  settings.value = { ...s, volume: v, muted: v === 0 };
}

export function enterEditMode(): void {
  requireUnlock(() => {
    mode.value = 'edit';
  });
}

export function exitEditMode(): void {
  mode.value = 'use';
  revealMode.value = false;
  editTarget.value = null;
  movingButton.value = null;
  void flushSave();
}

interface FirstRunBoard {
  id: string;
  size: PageSetSize;
  locale: string;
}

export async function firstRunBoard(): Promise<FirstRunBoard | null> {
  const saved = await kvGet<FirstRunBoard>('firstRunBoard');
  if (!saved || !vocabList.value.some((v) => v.id === saved.id)) return null;
  return saved;
}

export async function discardSetupBoard(id: string): Promise<void> {
  if (vocab.value?.id === id || vocabList.value.length < 2) return;
  await deleteVocab(id);
  forgetAssetsWithPrefix(`${id}:`);
  forgetBoardSetup(id);
  const saved = await kvGet<FirstRunBoard>('firstRunBoard');
  if (saved?.id === id) await kvSet('firstRunBoard', null);
  await refreshVocabList();
}

export async function installStarter(locale = 'en', size: PageSetSize = 60): Promise<ID> {
  const { vocab: starter, assets } = createStarterVocabulary(locale, size);
  starter.id = `starter-${size}-${locale}-${randomToken(8)}`;
  await putAssets(assets.map((a) => ({ ...a, vocabId: starter.id })));
  await saveVocab(starter);
  await refreshVocabList();
  return starter.id;
}

export async function importBoardFile(
  file: { name: string; bytes: Uint8Array },
  onProgress?: (frac: number, msg: string) => void,
): Promise<ImportResult> {
  const { importAnyFile } = await import('./io/detect');
  const res = await importAnyFile(file, { filename: file.name, onProgress });
  onProgress?.(0.97, 'Saving…');
  await putAssets(res.assets);
  await saveVocab(res.vocab);
  await refreshVocabList();
  await openVocab(res.vocab.id);
  return res;
}

export async function importBoardFileWithToasts(file: { name: string; bytes: Uint8Array }): Promise<void> {
  if (isSecureBackup(file.bytes)) {
    requireUnlock(() => {
      pendingRestore.value = file;
    });
    return;
  }
  toast(t("Opening {0}…", file.name), 'info');
  try {
    const res = await importBoardFile(file);
    toast(t("Opened \"{0}\" ({1} pages)", res.vocab.name, res.stats.pages), 'success');
    if (res.warnings.length) {
      toast(res.warnings[0], 'info', undefined, 8000);
    }
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), 'error', undefined, 9000);
  }
}
