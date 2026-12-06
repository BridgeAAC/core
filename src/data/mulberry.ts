import data from './mulberry/index.json';

type Entry = [name: string, grammar: string, fr: string];

export const SYMBOLS = (data as { version: string; symbols: Entry[] }).symbols;
export const MULBERRY_VERSION = (data as { version: string }).version;

export const clean = (s: string) =>
  s
    .replace(/\s*_?,\s*_?\s*(to|à)$/i, '')
    .replace(/_-_/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

export function mulberryLabel(name: string): string {
  return clean(name);
}

let byName: Set<string> | null = null;
let byWord: Map<string, string> | null = null;

function names(): Set<string> {
  if (!byName) byName = new Set(SYMBOLS.map((e) => e[0]));
  return byName;
}

function words(): Map<string, string> {
  if (!byWord) {
    byWord = new Map();
    for (const [name, grammar] of SYMBOLS) {
      if (grammar === 'Letter') continue;
      const w = clean(name);
      if (w && !byWord.has(w)) byWord.set(w, name);
    }
    for (const [name, grammar, fr] of SYMBOLS) {
      if (grammar === 'Letter' || !fr) continue;
      const w = clean(fr);
      if (w && !byWord.has(w)) byWord.set(w, name);
    }
  }
  return byWord;
}

export function isMulberrySymbol(name: string): boolean {
  return names().has(name);
}

export function mulberryForWord(word: string): string | undefined {
  return words().get(word.trim().toLowerCase().replace(/[’‘]/g, "'"));
}

export function mulberryUrl(name: string): string {
  return `${import.meta.env.BASE_URL ?? './'}mulberry/${encodeURIComponent(name)}.svg`;
}
