import { sanitizeImportedSettings, type Settings } from './settings';

export const BOARD_SETUP_KEYS = [
  'voiceURI',
  'rate',
  'pitch',
  'volume',
  'loudSpeech',
  'speakButtons',
  'speakOnTapWindow',
  'clearAfterSpeak',
  'returnHomeAfterWord',
  'autoCapitalize',
  'highlightSpoken',
  'access',
  'holdMs',
  'ignoreRepeatMs',
  'activateOnRelease',
  'dwellMs',
  'scanPattern',
  'scanMode',
  'scanIntervalMs',
  'scanFirstDelayMs',
  'scanLoops',
  'scanColor',
  'auditoryScanning',
  'switchSelectKeys',
  'switchNextKeys',
  'theme',
  'layout',
  'messageSymbols',
  'quickBar',
  'quickPhrases',
  'lockPositions',
  'hiddenTools',
  'fontFamily',
  'accentColor',
  'buttonRadius',
  'iconScale',
  'labelPosition',
  'colorCoding',
  'labelScale',
  'buttonGap',
  'showImages',
  'messageFontScale',
  'showButtonBorders',
] as const satisfies readonly (keyof Settings)[];

export type BoardSetup = Partial<Pick<Settings, (typeof BOARD_SETUP_KEYS)[number]>>;
export type BoardSetups = Record<string, BoardSetup>;

const KEY = 'bridgeaac.boardSetups.v1';
const MAX_BOARDS = 200;

export function setupFromSettings(s: Settings): BoardSetup {
  const out: Record<string, unknown> = {};
  for (const k of BOARD_SETUP_KEYS) {
    const value = s[k];
    out[k] = Array.isArray(value) ? [...value] : value;
  }
  return out as BoardSetup;
}

export function cleanBoardSetup(input: unknown): BoardSetup {
  const all = sanitizeImportedSettings(input) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of BOARD_SETUP_KEYS) if (k in all) out[k] = all[k];
  return out as BoardSetup;
}

export function cleanBoardSetups(input: unknown): BoardSetups {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out: BoardSetups = {};
  for (const [id, value] of Object.entries(input as Record<string, unknown>).slice(0, MAX_BOARDS)) {
    if (!id || id.length > 200 || id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
    const clean = cleanBoardSetup(value);
    if (Object.keys(clean).length > 0) out[id] = clean;
  }
  return out;
}

export function sameSetup(a: BoardSetup, b: BoardSetup): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function loadBoardSetups(): BoardSetups {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? cleanBoardSetups(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

function store(all: BoardSetups): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}

export function rememberBoardSetup(vocabId: string, s: Settings): void {
  const all = loadBoardSetups();
  const next = setupFromSettings(s);
  if (all[vocabId] && sameSetup(all[vocabId], next)) return;
  all[vocabId] = next;
  store(all);
}

export function boardSetupFor(vocabId: string): BoardSetup | null {
  return loadBoardSetups()[vocabId] ?? null;
}

export function forgetBoardSetup(vocabId: string): void {
  const all = loadBoardSetups();
  if (!(vocabId in all)) return;
  delete all[vocabId];
  store(all);
}

export function mergeBoardSetups(incoming: unknown, replace: boolean): void {
  const clean = cleanBoardSetups(incoming);
  store(replace ? clean : { ...clean, ...loadBoardSetups() });
}
