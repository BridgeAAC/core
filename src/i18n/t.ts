import { signal } from '@preact/signals';
import coverage from 'virtual:locale-coverage';
import { settings } from '../settings';

export type Dictionary = Record<string, string>;

export const MIN_COVERAGE = 0.8;

export const boardLocale = signal<string | undefined>(undefined);

const dictionaries = signal<Record<string, Dictionary>>({});

const files = import.meta.glob<Dictionary>(['../locales/*.json', '!../locales/en.json'], { import: 'default' });

const loaders: Record<string, () => Promise<Dictionary>> = {};
for (const [file, load] of Object.entries(files)) {
  loaders[file.slice(file.lastIndexOf('/') + 1, -'.json'.length)] = load;
}

const RTL = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'ks', 'ku', 'ps', 'sd', 'ug', 'ur', 'yi']);

export function localeCoverage(code: string): number {
  return code === 'en' ? 1 : (coverage[code] ?? 0);
}

export function availableLocales(): string[] {
  return Object.keys(loaders)
    .filter((code) => localeCoverage(code) >= MIN_COVERAGE)
    .sort();
}

export function matchLocale(raw?: string | null, allowPartial = false): string {
  if (!raw) return 'en';
  const want = raw.trim().replace(/-/g, '_').toLowerCase();
  const codes = Object.keys(loaders).filter((c) => allowPartial || localeCoverage(c) >= MIN_COVERAGE);
  const exact = codes.find((c) => c.toLowerCase() === want);
  if (exact) return exact;
  let base = want.split('_')[0];
  if (base === 'fil') base = 'tl';
  return codes.find((c) => c.toLowerCase() === base) ?? codes.find((c) => c.toLowerCase().split('_')[0] === base) ?? 'en';
}

export function bcp47(code: string): string {
  return code.replace(/_/g, '-');
}

export function languageLabel(code: string): string {
  const tag = bcp47(code);
  try {
    const native = new Intl.DisplayNames([tag], { type: 'language' }).of(tag);
    const english = new Intl.DisplayNames(['en'], { type: 'language' }).of(tag);
    if (native && english && native !== english) return `${native} (${english})`;
    return native || english || code;
  } catch {
    return code;
  }
}

export function textDirection(code: string): 'ltr' | 'rtl' {
  return RTL.has(code.split('_')[0].toLowerCase()) ? 'rtl' : 'ltr';
}

const pending = new Map<string, Promise<void>>();

export function loadLanguage(lang: string): Promise<void> {
  const load = loaders[lang];
  if (lang === 'en' || !load || dictionaries.peek()[lang]) return Promise.resolve();
  let p = pending.get(lang);
  if (!p) {
    p = load()
      .then((dict) => {
        dictionaries.value = { ...dictionaries.peek(), [lang]: dict };
      })
      .catch(() => {
        pending.delete(lang);
      });
    pending.set(lang, p);
  }
  return p;
}

export function uiLang(): string {
  const pref = settings.value.uiLanguage;
  if (pref && pref !== 'auto') return matchLocale(pref, true);
  const board = boardLocale.value;
  if (board) return matchLocale(board, true);
  if (typeof navigator !== 'undefined' && navigator.language) return matchLocale(navigator.language);
  return 'en';
}

export function t(en: string, ...args: unknown[]): string {
  const lang = uiLang();
  let out = en;
  if (lang !== 'en') {
    const dict = dictionaries.value[lang];
    if (dict) out = dict[en] || en;
    else void loadLanguage(lang);
  }
  if (args.length) out = out.replace(/\{(\d+)\}/g, (m, i) => (Number(i) < args.length ? String(args[Number(i)]) : m));
  return out;
}
