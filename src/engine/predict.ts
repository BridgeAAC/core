import { COMMON_WORDS } from './wordlist';
import { normalizeLangCode } from '../i18n';
import { VOCAB_TRANSLATIONS } from '../data/multilingual';

export interface PredictorData {
  uni: Record<string, number>;
  bi: Record<string, Record<string, number>>;
}

const DEFAULT_STARTERS = ['I', 'you', 'want', 'can', 'need', 'go', 'help', 'please', 'more', 'what'];

const DEFAULT_BIGRAMS: Record<string, string[]> = {
  i: ['want', 'need', 'like', 'am', 'can', "don't", 'have', 'feel', 'think', 'go'],
  you: ['are', 'want', 'can', 'have', 'need', 'like', 'know', 'do'],
  we: ['can', 'are', 'want', 'need', 'have', 'go', 'will'],
  they: ['are', 'can', 'want', 'have', 'will', 'go'],
  he: ['is', 'wants', 'can', 'has', 'likes', 'needs'],
  she: ['is', 'wants', 'can', 'has', 'likes', 'needs'],
  it: ['is', 'was', 'hurts', 'can', 'looks', 'feels'],
  want: ['to', 'more', 'some', 'it', 'that', 'this', 'a', 'the'],
  need: ['to', 'help', 'more', 'a', 'the', 'it', 'some'],
  like: ['to', 'it', 'that', 'this', 'the', 'my'],
  go: ['to', 'home', 'outside', 'in', 'out', 'back', 'bathroom'],
  can: ['I', 'you', 'we', 'help', 'have', 'go', 'play'],
  do: ['you', 'not', 'it', 'that', 'we'],
  "don't": ['want', 'like', 'know', 'feel', 'have', 'need'],
  is: ['it', 'that', 'the', 'good', 'not', 'here', 'my'],
  are: ['you', 'we', 'they', 'good', 'here'],
  to: ['go', 'eat', 'drink', 'play', 'the', 'sleep', 'help', 'see'],
  in: ['the', 'my', 'here', 'there', 'bed', 'school'],
  on: ['the', 'my', 'it', 'top'],
  for: ['me', 'you', 'the', 'my', 'us'],
  with: ['me', 'you', 'my', 'the', 'friends'],
  feel: ['good', 'sick', 'tired', 'happy', 'sad', 'hurt', 'bad'],
  what: ['is', 'time', 'do', 'are', 'happened'],
  where: ['is', 'are', 'did', 'to'],
};

function cleanToken(raw: string): string {
  return raw
    .trim()
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{N}'\u2019]+$/u, '')
    .replace(/\u2019/g, "'")
    .toLowerCase();
}

function isWordToken(w: string): boolean {
  return w.length > 0 && w.length <= 28 && /^[\p{L}\p{M}][\p{L}\p{M}'-]*$/u.test(w);
}

function formatCase(word: string, rawPrefix: string): string {
  if (word === 'i' || word.startsWith("i'")) return 'I' + word.slice(1);
  if (!rawPrefix) return word;
  if (rawPrefix.length > 1 && rawPrefix === rawPrefix.toUpperCase() && /[A-Z]/.test(rawPrefix)) {
    return word.toUpperCase();
  }
  if (rawPrefix[0] === rawPrefix[0].toUpperCase() && rawPrefix[0] !== rawPrefix[0].toLowerCase()) {
    return word[0].toUpperCase() + word.slice(1);
  }
  return word;
}

const MAX_LEARNED_WORDS = 4000;
const MAX_LEARNED_PAIRS = 2000;
const MAX_NEXT_WORDS = 60;

const packBases = new Map<string, Map<string, number>>();

function packBase(lang: string): Map<string, number> | null {
  const pack = VOCAB_TRANSLATIONS[lang as keyof typeof VOCAB_TRANSLATIONS];
  if (lang === 'en' || !pack) return null;
  let base = packBases.get(lang);
  if (!base) {
    base = new Map();
    for (const s of pack.starters) base.set(s.toLowerCase(), 3);
    for (const v of Object.values(pack.words)) {
      for (const part of v.split(/\s+/)) {
        const w = cleanToken(part);
        if (isWordToken(w) && !base.has(w)) base.set(w, 1.2);
      }
    }
    packBases.set(lang, base);
  }
  return base;
}

function nextWords(bigrams: Record<string, string[]>, prev: string): string[] {
  return prev && Object.prototype.hasOwnProperty.call(bigrams, prev) ? bigrams[prev] : [];
}

function trim<V>(map: Map<string, V>, max: number, weight: (v: V) => number): void {
  if (map.size <= max) return;
  const drop = [...map].sort((a, b) => weight(a[1]) - weight(b[1])).slice(0, map.size - Math.floor(max * 0.9));
  for (const [k] of drop) map.delete(k);
}

const compareWords = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export class Predictor {
  private baseScore = new Map<string, number>();
  private observed = new Map<string, number>();
  private uni = new Map<string, number>();
  private bi = new Map<string, Map<string, number>>();
  private version = 0;
  private index = new Map<string, { version: number; words: string[] }>();

  constructor(seedWords: string[] = COMMON_WORDS) {
    const total = seedWords.length || 1;
    for (let i = 0; i < seedWords.length; i++) {
      const w = seedWords[i].toLowerCase().trim();
      if (!w || this.baseScore.has(w)) continue;
      const score = 1 + 9 * Math.pow(1 - i / total, 2);
      this.baseScore.set(w, score);
    }
  }

  get size(): number {
    return this.words('en').length;
  }

  private words(lang: string): string[] {
    const hit = this.index.get(lang);
    if (hit && hit.version === this.version) return hit.words;
    const all = new Set<string>((packBase(lang) ?? this.baseScore).keys());
    for (const k of this.observed.keys()) all.add(k);
    for (const k of this.uni.keys()) all.add(k);
    const words = [...all].sort(compareWords);
    this.index.set(lang, { version: this.version, words });
    return words;
  }

  learn(text: string): void {
    const rawTokens = text.split(/\s+/);
    const words: string[] = [];
    for (const rt of rawTokens) {
      const w = cleanToken(rt);
      if (isWordToken(w)) words.push(w);
    }
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!this.uni.has(w)) this.version++;
      this.uni.set(w, (this.uni.get(w) ?? 0) + 1);
      if (i > 0) {
        const prev = words[i - 1];
        let nextMap = this.bi.get(prev);
        if (!nextMap) {
          nextMap = new Map();
          this.bi.set(prev, nextMap);
        }
        nextMap.set(w, (nextMap.get(w) ?? 0) + 1);
        trim(nextMap, MAX_NEXT_WORDS, (n) => n);
      }
    }
    if (this.uni.size > MAX_LEARNED_WORDS) {
      trim(this.uni, MAX_LEARNED_WORDS, (n) => n);
      this.version++;
    }
    trim(this.bi, MAX_LEARNED_PAIRS, (m) => {
      let n = 0;
      for (const c of m.values()) n += c;
      return n;
    });
  }

  observeVocabulary(labels: Iterable<string>): void {
    for (const label of labels) {
      if (!label) continue;
      for (const part of label.split(/\s+/)) {
        const w = cleanToken(part);
        if (isWordToken(w) && !this.observed.has(w)) {
          this.observed.set(w, 0.8);
          this.version++;
        }
      }
    }
  }

  private scorer(lang: string, prev: string, bigrams: Record<string, string[]>): (w: string) => number {
    const base = packBase(lang) ?? this.baseScore;
    const learned = prev ? this.bi.get(prev) : undefined;
    const fallback = new Map(nextWords(bigrams, prev).map((w, i) => [w.toLowerCase(), 14 - i]));
    return (w) =>
      (base.get(w) ?? this.observed.get(w) ?? 0.2) +
      (this.uni.get(w) ?? 0) * 6 +
      (learned?.get(w) ?? 0) * 25 +
      (fallback.get(w) ?? 0);
  }

  suggest(prefix: string, prevWord?: string, limit = 5, locale = 'en'): string[] {
    if (limit <= 0) return [];
    const lang = normalizeLangCode(locale);
    const pack = lang !== 'en' ? VOCAB_TRANSLATIONS[lang] : undefined;
    const starters = pack ? pack.starters : DEFAULT_STARTERS;
    const bigrams = pack ? pack.bigrams : DEFAULT_BIGRAMS;

    const rawPrefix = prefix.trim();
    const pref = rawPrefix.toLowerCase().replace(/\u2019/g, "'");
    const prev = prevWord ? cleanToken(prevWord) : '';

    const score = this.scorer(lang, prev, bigrams);

    if (!pref) {
      const candidates = new Set<string>();
      if (prev) {
        const learnedNext = this.bi.get(prev);
        if (learnedNext) for (const k of learnedNext.keys()) candidates.add(k);
        for (const k of nextWords(bigrams, prev)) candidates.add(k.toLowerCase());
      }
      for (const s of starters) candidates.add(s.toLowerCase());
      if (lang === 'en') {
        for (const [k] of this.uni) {
          candidates.add(k);
          if (candidates.size >= 80) break;
        }
      }
      const scored = [...candidates].map((w) => ({ w, s: score(w) }));
      scored.sort((a, b) => b.s - a.s || compareWords(a.w, b.w));
      return scored.slice(0, limit).map((x) => (lang === 'en' ? formatCase(x.w, rawPrefix) : x.w));
    }

    const arr = this.words(lang);
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid] < pref) lo = mid + 1;
      else hi = mid;
    }

    const matches: { w: string; s: number }[] = [];
    for (let i = lo; i < arr.length; i++) {
      const w = arr[i];
      if (!w.startsWith(pref)) break;
      matches.push({ w, s: score(w) });
    }

    matches.sort((a, b) => b.s - a.s || a.w.length - b.w.length || compareWords(a.w, b.w));
    return matches.slice(0, limit).map((x) => (lang === 'en' ? formatCase(x.w, rawPrefix) : x.w));
  }

  toJSON(): PredictorData {
    const uni: Record<string, number> = {};
    for (const [k, v] of this.uni) uni[k] = v;
    const bi: Record<string, Record<string, number>> = {};
    for (const [prev, map] of this.bi) {
      const inner: Record<string, number> = {};
      for (const [w, c] of map) inner[w] = c;
      bi[prev] = inner;
    }
    return { uni, bi };
  }

  static fromJSON(data: PredictorData, seedWords?: string[]): Predictor {
    const p = new Predictor(seedWords);
    if (data?.uni) {
      for (const [k, v] of Object.entries(data.uni)) {
        if (typeof v === 'number' && v > 0) {
          p.uni.set(k, v);
          p.version++;
        }
      }
    }
    if (data?.bi) {
      for (const [prev, inner] of Object.entries(data.bi)) {
        if (!inner || typeof inner !== 'object') continue;
        const m = new Map<string, number>();
        for (const [w, c] of Object.entries(inner)) {
          if (typeof c === 'number' && c > 0) m.set(w, c);
        }
        if (m.size > 0) p.bi.set(prev, m);
      }
    }
    return p;
  }
}
