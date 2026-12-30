import searchData from './mulberry/search.json';
import { SYMBOLS, clean } from './mulberry';

const SEARCH = (searchData as unknown as { symbols: [category: string, tags: string][] }).symbols;

export function searchMulberry(terms: string[], limit = 48, wholeWords = false): string[] {
  const wanted = [...new Set(terms.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  if (!wanted.length) return [];
  const scored = new Map<string, number>();
  const add = (name: string, score: number) => {
    const prev = scored.get(name);
    if (prev === undefined || score < prev) scored.set(name, score);
  };
  for (const [i, [name, grammar, fr]] of SYMBOLS.entries()) {
    const [category, tags] = SEARCH[i];
    if (grammar === 'Letter' && wanted[0].length > 1) continue;
    const label = clean(name);
    const frLabel = clean(fr);
    const tagList = tags.toLowerCase().split(/\s+/).filter(Boolean);
    const cat = category.toLowerCase();
    for (const [n, term] of wanted.entries()) {
      const bias = n === 0 ? 0 : 1;
      if (label === term || frLabel === term) add(name, 0 + bias);
      else if (n > 0) {
        if (term.length >= 3 && (label.split(' ').includes(term) || tagList.includes(term))) add(name, 4);
      } else if (label.startsWith(term) || frLabel.startsWith(term)) add(name, 2);
      else if (term.length >= 3 && (` ${label}`.includes(` ${term}`) || ` ${frLabel}`.includes(` ${term}`))) add(name, 3 + bias);
      else if (term.length >= 3 && tagList.includes(term)) add(name, 5 + bias);
      else if (term.length >= 4 && cat.split(/\s+/).includes(term)) add(name, 6 + bias);
    }
  }
  const term = wanted[0];
  const exact = [...scored.values()].some((score) => score === 0);
  const wholeWord = (name: string) => ` ${clean(name)} `.includes(` ${term} `);
  return [...scored.entries()]
    .filter(([name, score]) => !(exact || wholeWords) || score <= 1 || score === 4 || score === 5 || wholeWord(name))
    .sort((a, b) => a[1] - b[1] || a[0].length - b[0].length || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}
