export interface UsageDay {
  words: Record<string, [number, number]>;
  spoken: number;
}

export interface UsageLog {
  v: 1;
  days: Record<string, UsageDay>;
}

export interface UsageRow {
  word: string;
  used: number;
  modeled: number;
}

export interface UsageSummary {
  from: string;
  to: string;
  days: number;
  activeDays: number;
  used: number;
  modeled: number;
  unique: number;
  spoken: number;
  rows: UsageRow[];
  perDay: { date: string; used: number; modeled: number }[];
}

export const USAGE_KEEP_DAYS = 400;
const MAX_WORD = 60;
const MAX_WORDS_PER_DAY = 2000;

export function emptyLog(): UsageLog {
  return { v: 1, days: {} };
}

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export function normalizeUsageWord(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^[\s"'“”‘’«»¿¡(]+|[\s"'“”‘’«».,!?;:)]+$/g, '')
    .toLocaleLowerCase()
    .slice(0, MAX_WORD);
}

function dayOf(log: UsageLog, key: string): UsageDay {
  const existing = log.days[key];
  if (existing) return existing;
  const fresh: UsageDay = { words: {}, spoken: 0 };
  log.days[key] = fresh;
  return fresh;
}

export function recordWord(log: UsageLog, text: string, modeled: boolean, when: Date = new Date()): boolean {
  const word = normalizeUsageWord(text);
  if (!word) return false;
  const day = dayOf(log, dayKey(when));
  const entry = day.words[word];
  if (!entry && Object.keys(day.words).length >= MAX_WORDS_PER_DAY) return false;
  const next: [number, number] = entry ? [entry[0], entry[1]] : [0, 0];
  if (modeled) next[1]++;
  else next[0]++;
  day.words[word] = next;
  return true;
}

export function recordSpoken(log: UsageLog, when: Date = new Date()): void {
  dayOf(log, dayKey(when)).spoken++;
}

export function pruneLog(log: UsageLog, today: string = dayKey(), keep = USAGE_KEEP_DAYS): void {
  const cutoff = addDays(today, -keep);
  for (const key of Object.keys(log.days)) if (key < cutoff) delete log.days[key];
}

export function sanitizeLog(input: unknown): UsageLog {
  const out = emptyLog();
  if (!input || typeof input !== 'object') return out;
  const days = (input as { days?: unknown }).days;
  if (!days || typeof days !== 'object') return out;
  for (const [key, raw] of Object.entries(days as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !raw || typeof raw !== 'object') continue;
    const day: UsageDay = { words: {}, spoken: 0 };
    const spoken = (raw as { spoken?: unknown }).spoken;
    if (typeof spoken === 'number' && Number.isFinite(spoken) && spoken >= 0) day.spoken = Math.floor(spoken);
    const words = (raw as { words?: unknown }).words;
    if (words && typeof words === 'object') {
      for (const [w, pair] of Object.entries(words as Record<string, unknown>).slice(0, MAX_WORDS_PER_DAY)) {
        if (w === '__proto__' || w === 'constructor' || w === 'prototype' || w.length > MAX_WORD) continue;
        if (!Array.isArray(pair) || pair.length !== 2) continue;
        const [a, b] = pair;
        if (typeof a !== 'number' || typeof b !== 'number' || a < 0 || b < 0) continue;
        day.words[w] = [Math.floor(a), Math.floor(b)];
      }
    }
    out.days[key] = day;
  }
  return out;
}

export function summarizeUsage(log: UsageLog, from: string, to: string): UsageSummary {
  const totals = new Map<string, UsageRow>();
  const perDay: UsageSummary['perDay'] = [];
  let used = 0;
  let modeled = 0;
  let spoken = 0;
  let activeDays = 0;
  let days = 0;
  for (let key = from; key <= to; key = addDays(key, 1)) {
    days++;
    const day = log.days[key];
    let dayUsed = 0;
    let dayModeled = 0;
    if (day) {
      spoken += day.spoken;
      for (const [word, [u, m]] of Object.entries(day.words)) {
        const row = totals.get(word) ?? { word, used: 0, modeled: 0 };
        row.used += u;
        row.modeled += m;
        totals.set(word, row);
        dayUsed += u;
        dayModeled += m;
      }
    }
    if (dayUsed > 0) activeDays++;
    used += dayUsed;
    modeled += dayModeled;
    perDay.push({ date: key, used: dayUsed, modeled: dayModeled });
    if (days > 3700) break;
  }
  const rows = [...totals.values()].sort(
    (a, b) => b.used - a.used || b.modeled - a.modeled || a.word.localeCompare(b.word),
  );
  return {
    from,
    to,
    days,
    activeDays,
    used,
    modeled,
    unique: rows.filter((r) => r.used > 0).length,
    spoken,
    rows,
    perDay,
  };
}

export function firstDay(log: UsageLog): string | null {
  const keys = Object.keys(log.days).sort();
  return keys[0] ?? null;
}

function csvCell(value: string | number): string {
  const s = String(value);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function usageCsv(log: UsageLog, from: string, to: string, headers: [string, string, string, string]): string {
  const lines = [headers.map(csvCell).join(',')];
  for (let key = from; key <= to; key = addDays(key, 1)) {
    const day = log.days[key];
    if (!day) continue;
    const words = Object.entries(day.words).sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0]));
    for (const [word, [u, m]] of words) lines.push([key, word, u, m].map(csvCell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
