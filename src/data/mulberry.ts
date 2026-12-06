import data from './mulberry/index.json';

type Entry = [name: string, grammar: string, category: string, tags: string, fr: string];

const SYMBOLS = (data as { version: string; symbols: Entry[] }).symbols;
export const MULBERRY_VERSION = (data as { version: string }).version;

const clean = (s: string) =>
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
    for (const [name, grammar, , , fr] of SYMBOLS) {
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

export function searchMulberry(terms: string[], limit = 48): string[] {
  const wanted = [...new Set(terms.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  if (!wanted.length) return [];
  const scored = new Map<string, number>();
  const add = (name: string, score: number) => {
    const prev = scored.get(name);
    if (prev === undefined || score < prev) scored.set(name, score);
  };
  for (const [name, grammar, category, tags, fr] of SYMBOLS) {
    if (grammar === 'Letter' && wanted[0].length > 1) continue;
    const label = clean(name);
    const frLabel = clean(fr);
    const tagList = tags.toLowerCase().split(/\s+/).filter(Boolean);
    const cat = category.toLowerCase();
    for (const [i, term] of wanted.entries()) {
      const bias = i === 0 ? 0 : 1;
      if (label === term || frLabel === term) add(name, 0 + bias);
      else if (i > 0) {
        if (term.length >= 3 && (label.split(' ').includes(term) || tagList.includes(term))) add(name, 4);
      } else if (label.startsWith(term) || frLabel.startsWith(term)) add(name, 2);
      else if (term.length >= 3 && (` ${label}`.includes(` ${term}`) || ` ${frLabel}`.includes(` ${term}`))) add(name, 3 + bias);
      else if (term.length >= 3 && tagList.includes(term)) add(name, 5 + bias);
      else if (term.length >= 4 && cat.split(/\s+/).includes(term)) add(name, 6 + bias);
    }
  }
  return [...scored.entries()]
    .sort((a, b) => a[1] - b[1] || a[0].length - b[0].length || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}
