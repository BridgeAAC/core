import voiceDownloads from './voice-downloads.json';
import { kvGet, kvSet, ttsCacheGet, ttsCachePut } from '../store/db';
import type { Vocabulary } from '../model';
import { schoolDevice } from '../schoolDevice';

export interface VoiceInfo {
  uri: string;
  name: string;
  lang: string;
  local: boolean;
  default: boolean;
}

export interface SpeechSettings {
  voiceURI?: string;
  rate: number;
  pitch: number;
  volume: number;
  loud?: boolean;
  muted?: boolean;
}

export interface SpeakOptions {
  settings: SpeechSettings;
  lang?: string;
  onStart?(): void;
  onBoundary?(charIndex: number, charLength: number): void;
  onEnd?(completed: boolean): void;
  replacements?: Record<string, string>;
}

export const MAX_CHUNK_LENGTH = 180;

export interface NeuralOfflineModelInfo {
  modelId: string;
  voiceURI: string;
  name: string;
  lang: string;
  sizeLabel: string;
  description: string;
  personalOnly?: boolean;
}

export const NEURAL_OFFLINE_MODELS: NeuralOfflineModelInfo[] = [
  {
    modelId: 'en_US-ljspeech-medium',
    voiceURI: 'bridge:piper-en_US-ljspeech-medium',
    name: 'LJ (US English Female)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Full-quality US English female neural voice.',
  },
  {
    modelId: 'en_US-kristin-medium',
    voiceURI: 'bridge:piper-en_US-kristin-medium',
    name: 'Kristin (US English Female)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Warm US English female neural voice.',
  },
  {
    modelId: 'en_US-joe-medium',
    voiceURI: 'bridge:piper-en_US-joe-medium',
    name: 'Joe (US English Male)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Full-quality US English male neural voice.',
  },
  {
    modelId: 'en_GB-alba-medium',
    voiceURI: 'bridge:piper-en_GB-alba-medium',
    name: 'Alba (UK English Female)',
    lang: 'en-GB',
    sizeLabel: '60 MB',
    description: 'British English female neural voice.',
  },
  {
    modelId: 'es_MX-ald-medium',
    voiceURI: 'bridge:piper-es_MX-ald-medium',
    name: 'Ald (Español Latino)',
    lang: 'es-MX',
    sizeLabel: '60 MB',
    description: 'Latin American Spanish neural voice.',
  },
  {
    modelId: 'es_ES-davefx-medium',
    voiceURI: 'bridge:piper-es_ES-davefx-medium',
    name: 'Dave (Español España)',
    lang: 'es-ES',
    sizeLabel: '60 MB',
    description: 'Peninsular Spanish neural voice.',
  },
  {
    modelId: 'fr_FR-siwis-medium',
    voiceURI: 'bridge:piper-fr_FR-siwis-medium',
    name: 'Siwis (Français)',
    lang: 'fr-FR',
    sizeLabel: '60 MB',
    description: 'French female neural voice.',
  },
  {
    modelId: 'de_DE-thorsten-medium',
    voiceURI: 'bridge:piper-de_DE-thorsten-medium',
    name: 'Thorsten (Deutsch)',
    lang: 'de-DE',
    sizeLabel: '60 MB',
    description: 'German male neural voice.',
  },
  {
    modelId: 'pt_BR-faber-medium',
    voiceURI: 'bridge:piper-pt_BR-faber-medium',
    name: 'Faber (Português Brasil)',
    lang: 'pt-BR',
    sizeLabel: '60 MB',
    description: 'Brazilian Portuguese neural voice.',
  },
  {
    modelId: 'it_IT-paola-medium',
    voiceURI: 'bridge:piper-it_IT-paola-medium',
    name: 'Paola (Italiano)',
    lang: 'it-IT',
    sizeLabel: '60 MB',
    description: 'Italian female neural voice.',
  },
  {
    modelId: 'ar_JO-clartts-medium',
    voiceURI: 'bridge:piper-ar_JO-clartts-medium',
    name: 'ClArTTS (العربية الفصحى)',
    lang: 'ar-JO',
    sizeLabel: '65 MB',
    description: 'Formal Arabic male neural voice.',
  },
  {
    modelId: 'hi_IN-rohan-medium',
    voiceURI: 'bridge:piper-hi_IN-rohan-medium',
    name: 'Rohan (हिन्दी)',
    lang: 'hi-IN',
    sizeLabel: '60 MB',
    description: 'Hindi male neural voice.',
  },
  {
    modelId: 'zh_CN-chaowen-medium',
    voiceURI: 'bridge:piper-zh_CN-chaowen-medium',
    name: 'Chaowen (中文 普通话)',
    lang: 'zh-CN',
    sizeLabel: '60 MB',
    description: 'Mandarin Chinese neural voice.',
  },
  {
    modelId: 'en_US-amy-low',
    voiceURI: 'bridge:piper-en_US-amy-low',
    name: 'Amy (US English Female)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Compact US English neural voice for tablets and phones.',
    personalOnly: true,
  },
  {
    modelId: 'en_US-hfc_female-medium',
    voiceURI: 'bridge:piper-en_US-hfc_female-medium',
    name: 'HFC Female (US English)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Full-quality US English female neural voice.',
    personalOnly: true,
  },
  {
    modelId: 'en_US-hfc_male-medium',
    voiceURI: 'bridge:piper-en_US-hfc_male-medium',
    name: 'HFC Male (US English)',
    lang: 'en-US',
    sizeLabel: '60 MB',
    description: 'Full-quality US English male neural voice.',
    personalOnly: true,
  },
  {
    modelId: 'it_IT-riccardo-x_low',
    voiceURI: 'bridge:piper-it_IT-riccardo-x_low',
    name: 'Riccardo (Italiano)',
    lang: 'it-IT',
    sizeLabel: '28 MB',
    description: 'Compact Italian neural voice.',
    personalOnly: true,
  },
  {
    modelId: 'ar_JO-kareem-medium',
    voiceURI: 'bridge:piper-ar_JO-kareem-medium',
    name: 'Kareem (العربية)',
    lang: 'ar-JO',
    sizeLabel: '60 MB',
    description: 'Arabic male neural voice.',
    personalOnly: true,
  },
  {
    modelId: 'zh_CN-huayan-medium',
    voiceURI: 'bridge:piper-zh_CN-huayan-medium',
    name: 'Huayan (中文 普通话)',
    lang: 'zh-CN',
    sizeLabel: '60 MB',
    description: 'Mandarin Chinese female neural voice.',
    personalOnly: true,
  },
];

export function canDownloadNeuralVoice(id: string): boolean {
  return voiceDownloads.includes(id) && neuralModelAllowed(id);
}

export function voiceAvailable(uri: string, installed: string[]): boolean {
  if (!uri.startsWith('bridge:piper-')) return true;
  const id = uri.slice('bridge:piper-'.length);
  return neuralModelAllowed(id) && (installed.includes(id) || canDownloadNeuralVoice(id));
}

export function neuralModelAllowed(modelId: string): boolean {
  const id = modelId.startsWith('bridge:piper-') ? modelId.slice('bridge:piper-'.length) : modelId;
  if (!schoolDevice.value) return true;
  const model = NEURAL_OFFLINE_MODELS.find((m) => m.modelId === id);
  return Boolean(model && !model.personalOnly);
}

export function voiceAllowed(uri: string): boolean {
  return !uri.startsWith('bridge:piper-') || neuralModelAllowed(uri);
}

export const BUILTIN_VOICES: VoiceInfo[] = [
  {
    uri: 'bridge:natural-en',
    name: 'Online Natural (US English)',
    lang: 'en-US',
    local: false,
    default: false,
  },
  {
    uri: 'bridge:natural-en-gb',
    name: 'Online Natural (UK English)',
    lang: 'en-GB',
    local: false,
    default: false,
  },
  ...NEURAL_OFFLINE_MODELS.map((m) => ({
    uri: m.voiceURI,
    name: `Piper Neural: ${m.name}`,
    lang: m.lang,
    local: true,
    default: false,
  })),
  {
    uri: 'bridge:offline-f2',
    name: 'Built-in Offline Female (US)',
    lang: 'en-US',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-m3',
    name: 'Built-in Offline Male (US)',
    lang: 'en-US',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-rp',
    name: 'Built-in Offline (UK)',
    lang: 'en-GB',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-es',
    name: 'Built-in Offline Español',
    lang: 'es-MX',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-fr',
    name: 'Built-in Offline Français',
    lang: 'fr-FR',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-de',
    name: 'Built-in Offline Deutsch',
    lang: 'de-DE',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-pt',
    name: 'Built-in Offline Português',
    lang: 'pt-BR',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-it',
    name: 'Built-in Offline Italiano',
    lang: 'it-IT',
    local: true,
    default: false,
  },
  {
    uri: 'bridge:offline-zh',
    name: 'Built-in Offline 中文 (Mandarin)',
    lang: 'zh-CN',
    local: true,
    default: false,
  },
];

function env(): any {
  return typeof window !== 'undefined' ? window : globalThis;
}

function getSynth(): SpeechSynthesis | undefined {
  const s = env().speechSynthesis;
  return s || undefined;
}

let sharedAudioCtx: AudioContext | null = null;
let gestureListenersBound = false;
let primedAudioEl: HTMLAudioElement | null = null;

const SILENT_WAV_BASE64 =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function primeAudioElement(): void {
  if (typeof Audio === 'undefined') return;
  try {
    if (!primedAudioEl) {
      primedAudioEl = new Audio();
      primedAudioEl.preload = 'auto';
      (primedAudioEl as any).playsInline = true;
    }
    primedAudioEl.src = SILENT_WAV_BASE64;
    void primedAudioEl.play().catch(() => {});
  } catch {}
}

export function getVoiceMirrorUrl(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      return (localStorage.getItem('bridgeaac.voice_mirror_url') || '').trim();
    }
  } catch {}
  return '';
}

export function isValidMirrorUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password;
  } catch {
    return false;
  }
}

export function setVoiceMirrorUrl(url: string): boolean {
  const clean = url.trim().replace(/\/+$/, '');
  const ok = !clean || isValidMirrorUrl(clean);
  try {
    if (typeof localStorage !== 'undefined') {
      if (clean && ok) localStorage.setItem('bridgeaac.voice_mirror_url', clean);
      else localStorage.removeItem('bridgeaac.voice_mirror_url');
    }
  } catch {}
  return ok;
}

let synthPrimed = false;
function primeSpeechSynth(): void {
  if (synthPrimed || typeof window === 'undefined') return;
  synthPrimed = true;
  const synth = getSynth();
  const Utter = env().SpeechSynthesisUtterance as typeof SpeechSynthesisUtterance | undefined;
  if (!synth || !Utter) return;
  try {
    if ((synth as any).paused) synth.resume?.();
    const blank = new Utter('');
    blank.volume = 0;
    synth.speak(blank);
  } catch {}
}

function bindGestureAudioUnlock(): void {
  if (gestureListenersBound || typeof window === 'undefined') return;
  gestureListenersBound = true;
  const onGesture = () => {
    unlockAudio();
    primeAudioElement();
    primeSpeechSynth();
  };
  window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onGesture, { capture: true, passive: true });
}
bindGestureAudioUnlock();

export function getAudioContext(): AudioContext | null {
  const e = env();
  const Ctx = e.AudioContext || e.webkitAudioContext;
  if (!Ctx) return null;
  let ctx: AudioContext;
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    ctx = sharedAudioCtx;
  } else {
    try {
      ctx = new Ctx();
      sharedAudioCtx = ctx;
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function unlockAudio(): void {
  bindGestureAudioUnlock();
  primeAudioElement();
  primeSpeechSynth();
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const silent = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = silent;
    src.connect(ctx.destination);
    src.start(0);
  } catch {}
}

export function warmupOfflineVoice(langPrefix = 'en'): void {
  void getMeSpeak(langPrefix).catch(() => {});
  void getDownloadedNeuralVoices()
    .then((list) => {
      if (list.length > 0) warmupNeuralVoice(list[0]);
    })
    .catch(() => {});
}

export function isSpeechSupported(): boolean {
  const e = env();
  return !!(
    (e.speechSynthesis && e.SpeechSynthesisUtterance) ||
    e.AudioContext ||
    e.webkitAudioContext ||
    typeof Audio !== 'undefined'
  );
}

function toInfo(v: SpeechSynthesisVoice): VoiceInfo {
  return {
    uri: v.voiceURI,
    name: v.name,
    lang: v.lang,
    local: !!v.localService,
    default: !!v.default,
  };
}

export function sortVoices(voices: VoiceInfo[]): VoiceInfo[] {
  return [...voices].sort(
    (a, b) =>
      Number(b.local) - Number(a.local) ||
      a.lang.localeCompare(b.lang) ||
      a.name.localeCompare(b.name),
  );
}

function getSwiftHandler(): { postMessage(msg: any): void } | undefined {
  const w = env();
  return w?.webkit?.messageHandlers?.bridgeSwift;
}

export async function listVoices(timeoutMs = 800): Promise<VoiceInfo[]> {
  const synth = getSynth();
  let native: VoiceInfo[] = [];
  const swiftVoices = env().__bridgeSwiftVoices;
  if (Array.isArray(swiftVoices) && swiftVoices.length > 0) {
    native = sortVoices(
      swiftVoices.map((v: any) => ({
        uri: `swift:${v.identifier || v.uri}`,
        name: v.personal
          ? `${v.name} (Personal Voice)`
          : `${v.name}${v.quality === 3 ? " (Premium)" : v.quality === 2 ? " (Enhanced)" : ""} (Apple Native)`,
        lang: v.lang || 'en-US',
        local: true,
        default: !!v.default,
      })),
    );
  }
  if (synth) {
    const now = synth.getVoices();
    if (now.length > 0) {
      native = [...native, ...sortVoices(now.map(toInfo))];
    } else {
      const webVoices = await new Promise<VoiceInfo[]>((resolve) => {
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          synth.removeEventListener?.('voiceschanged', onChange);
          resolve(sortVoices(synth.getVoices().map(toInfo)));
        };
        const onChange = () => {
          if (synth.getVoices().length > 0) finish();
        };
        const timer = setTimeout(finish, timeoutMs);
        synth.addEventListener?.('voiceschanged', onChange);
      });
      native = [...native, ...webVoices];
    }
  }
  const installed = getCachedDownloadedNeuralVoices();
  return [...BUILTIN_VOICES, ...native].filter((v) => voiceAvailable(v.uri, installed));
}

function normLang(l: string): string {
  return l.replace(/_/g, '-').toLowerCase();
}

const NOVELTY_VOICES =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

export function voiceQuality(v: VoiceInfo, lang?: string): number {
  let score = 0;
  const name = v.name;
  if (NOVELTY_VOICES.test(name)) score -= 100;
  if (/premium/i.test(name)) score += 40;
  if (/enhanced|neural|natural/i.test(name)) score += 30;
  if (/google/i.test(name)) score += 25;
  if (/microsoft .*online/i.test(name)) score += 25;
  if (/compact|espeak/i.test(name)) score -= 10;
  if (lang) {
    const l = normLang(lang);
    const vl = normLang(v.lang);
    if (vl === l) score += 80;
    else {
      const region = l.split('-')[1];
      const near: Record<string, string[]> = { mx: ['us', '419'], us: ['mx', '419'], au: ['gb', 'nz'], nz: ['au', 'gb'], gb: ['ie', 'au'], ie: ['gb'], in: ['gb'], br: [], cn: ['sg'], sa: ['ae', 'eg'] };
      if (region && near[region]?.includes(vl.split('-')[1] ?? '')) score += 8;
    }
  }
  if (v.default) score += 2;
  return score;
}

export function langOfVoice(uri: string | undefined, voices: VoiceInfo[]): string | undefined {
  if (!uri) return undefined;
  if (uri.startsWith('bridge:natural-')) return undefined;
  const m = uri.match(/^bridge:offline-(es|fr|de|pt|it|zh)$/);
  if (m) return m[1];
  if (uri.startsWith('bridge:offline-')) return 'en';
  const known = [...BUILTIN_VOICES, ...voices].find((v) => v.uri === uri);
  if (known) return known.lang;
  const swift = (env().__bridgeSwiftVoices as any[] | undefined)?.find((v) => `swift:${v.identifier || v.uri}` === uri);
  if (swift?.lang) return swift.lang;
  const fromId = uri.match(/[._-]([a-z]{2,3})[-_][A-Z]{2}\b/);
  return fromId?.[1];
}

export function sameLanguage(a?: string, b?: string): boolean {
  if (!a || !b) return true;
  const pa = normLang(a).split('-')[0].replace('fil', 'tl');
  const pb = normLang(b).split('-')[0].replace('fil', 'tl');
  return pa === pb;
}

export function systemVoiceAllowed(v: VoiceInfo, chosenURI: string | undefined, onlineAllowed: boolean): boolean {
  return v.local || onlineAllowed || v.uri === chosenURI;
}

export function pickVoice(
  voices: VoiceInfo[],
  voiceURI?: string,
  lang?: string,
): VoiceInfo | undefined {
  if (voiceURI) {
    const exact = voices.find((v) => v.uri === voiceURI);
    if (exact && (!lang || sameLanguage(exact.lang, lang))) return exact;
  }
  if (lang) {
    const prefix = normLang(lang).split('-')[0];
    const matching = voices.filter((v) => sameLanguage(v.lang, prefix));
    if (matching.length) {
      return [...matching].sort((a, b) => voiceQuality(b, lang) - voiceQuality(a, lang))[0];
    }
  }
  return voices.find((v) => v.default) ?? voices[0];
}

interface Segment {
  outStart: number;
  outEnd: number;
  origStart: number;
  origEnd: number;
  replaced: boolean;
}

export interface Processed {
  text: string;
  segments: Segment[];
}

const WORD_RE = /[\p{L}\p{N}]+(?:['\u2019][\p{L}\p{N}]+)*/gu;

export function applyReplacements(
  text: string,
  replacements?: Record<string, string>,
): Processed {
  const keys = replacements ? Object.keys(replacements) : [];
  if (keys.length === 0) {
    return {
      text,
      segments: [
        { outStart: 0, outEnd: text.length, origStart: 0, origEnd: text.length, replaced: false },
      ],
    };
  }
  const map = new Map<string, string>();
  for (const k of keys) {
    const key = k.trim().toLowerCase().replace(/\u2019/g, "'");
    if (key) map.set(key, replacements![k]);
  }
  const segments: Segment[] = [];
  let out = '';
  let pos = 0;
  const push = (origStart: number, origEnd: number, outText: string, replaced: boolean) => {
    if (origEnd <= origStart && !replaced) return;
    segments.push({
      outStart: out.length,
      outEnd: out.length + outText.length,
      origStart,
      origEnd,
      replaced,
    });
    out += outText;
  };
  WORD_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = WORD_RE.exec(text))) {
    const rep = map.get(m[0].toLowerCase().replace(/\u2019/g, "'"));
    if (rep === undefined) continue;
    push(pos, m.index, text.slice(pos, m.index), false);
    push(m.index, m.index + m[0].length, rep, true);
    pos = m.index + m[0].length;
  }
  push(pos, text.length, text.slice(pos), false);
  return { text: out, segments };
}

function findSegment(segments: Segment[], outIndex: number): Segment | undefined {
  for (const s of segments) if (outIndex >= s.outStart && outIndex < s.outEnd) return s;
  return segments[segments.length - 1];
}

export function mapStart(p: Processed, outIndex: number): number {
  const s = findSegment(p.segments, outIndex);
  if (!s) return outIndex;
  if (s.replaced) return s.origStart;
  return Math.min(s.origEnd, s.origStart + Math.max(0, outIndex - s.outStart));
}

export function mapEnd(p: Processed, outEnd: number): number {
  if (outEnd <= 0) return 0;
  const s = findSegment(p.segments, outEnd - 1);
  if (!s) return outEnd;
  if (s.replaced) return s.origEnd;
  return Math.min(s.origEnd, s.origStart + (outEnd - s.outStart));
}

export interface Chunk {
  text: string;
  offset: number;
}

function splitLong(sentence: string, base: number, max: number, out: Chunk[]): void {
  let start = 0;
  while (sentence.length - start > max) {
    const window = sentence.slice(start, start + max);
    let cut = Math.max(
      window.lastIndexOf(', '),
      window.lastIndexOf('; '),
      window.lastIndexOf(': '),
    );
    if (cut > 0) cut += 2;
    else {
      cut = window.lastIndexOf(' ');
      if (cut > 0) cut += 1;
      else cut = max;
    }
    out.push({ text: sentence.slice(start, start + cut), offset: base + start });
    start += cut;
  }
  if (start < sentence.length) out.push({ text: sentence.slice(start), offset: base + start });
}

export function chunkText(text: string, max = MAX_CHUNK_LENGTH): Chunk[] {
  if (text.length <= max) return text.trim() ? [{ text, offset: 0 }] : [];
  const sentences: { text: string; offset: number }[] = [];
  const re = /[^.!?\n]*(?:[.!?]+|\n+|$)\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && m[0] !== '') sentences.push({ text: m[0], offset: m.index });

  const chunks: Chunk[] = [];
  let cur: Chunk | undefined;
  const flush = () => {
    if (cur) chunks.push(cur);
    cur = undefined;
  };
  for (const s of sentences) {
    if (s.text.length > max) {
      flush();
      splitLong(s.text, s.offset, max, chunks);
      continue;
    }
    if (cur && cur.text.length + s.text.length <= max) cur.text += s.text;
    else {
      flush();
      cur = { text: s.text, offset: s.offset };
    }
  }
  flush();
  return chunks.filter((c) => c.text.trim() !== '');
}

let vitsModulePromise: Promise<typeof import('@diffusionstudio/vits-web')> | null = null;
let cachedStoredNeuralModels: Set<string> | null = null;
const opfsStoredModels = new Set<string>();

async function getVits(): Promise<typeof import('@diffusionstudio/vits-web') | null> {
  try {
    if (!vitsModulePromise) {
      vitsModulePromise = import('@diffusionstudio/vits-web');
    }
    return await vitsModulePromise;
  } catch {
    return null;
  }
}

export function getCachedDownloadedNeuralVoices(): string[] {
  if (cachedStoredNeuralModels && cachedStoredNeuralModels.size > 0) {
    return Array.from(cachedStoredNeuralModels);
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('bridgeaac.kv.installed_neural_voices');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {}
  return [];
}

export async function getDownloadedNeuralVoices(): Promise<string[]> {
  const combined = new Set<string>();
  const isRealBrowser =
    typeof window !== 'undefined' &&
    (typeof indexedDB !== 'undefined' || Boolean(getSwiftHandler())) &&
    !/jsdom/i.test(navigator?.userAgent ?? '');

  if (isRealBrowser) {
    try {
      const vits = await getVits();
      if (vits) {
        const list = (await vits.stored()) as string[];
        for (const id of list) {
          combined.add(id);
          opfsStoredModels.add(id);
        }
        await kvSet('installed_neural_voices', Array.from(combined));
        cachedStoredNeuralModels = combined;
        if (combined.size > 0) {
          const first = Array.from(combined)[0];
          warmupNeuralVoice(first);
        }
        return Array.from(combined);
      }
    } catch {}
  }

  try {
    const idbList = await kvGet<string[]>('installed_neural_voices');
    if (Array.isArray(idbList)) {
      for (const id of idbList) combined.add(id);
    }
  } catch {}

  cachedStoredNeuralModels = combined;
  return Array.from(combined);
}

const inFlightPiper = new Map<string, Promise<ArrayBuffer | null>>();
const warmedNeuralModels = new Set<string>();

export function warmupNeuralVoice(modelId?: string): void {
  const isRealBrowser =
    typeof window !== 'undefined' &&
    (typeof indexedDB !== 'undefined' || Boolean(getSwiftHandler())) &&
    !/jsdom/i.test(navigator?.userAgent ?? '');
  if (!isRealBrowser) return;
  const cleanId = modelId?.startsWith('bridge:piper-')
    ? modelId.slice('bridge:piper-'.length)
    : modelId || getCachedDownloadedNeuralVoices()[0];
  if (!cleanId || warmedNeuralModels.has(cleanId) || !neuralModelAllowed(cleanId)) return;
  warmedNeuralModels.add(cleanId);
  void (async () => {
    try {
      const vits = await getVits();
      if (!vits) return;
      await vits.predict({
        text: '',
        voiceId: cleanId as any,
      });
    } catch {
      warmedNeuralModels.delete(cleanId);
    }
  })();
}

export async function downloadNeuralVoice(
  modelId: string,
  onProgress?: (pct: number) => void,
  vocab?: Vocabulary | null,
): Promise<boolean> {
  if (!canDownloadNeuralVoice(modelId)) return false;
  try {
    unlockAudio();
    onProgress?.(2);
    const isRealBrowser =
      typeof window !== 'undefined' &&
      (typeof indexedDB !== 'undefined' || Boolean(getSwiftHandler())) &&
      !/jsdom/i.test(navigator?.userAgent ?? '');

    if (isRealBrowser) {
      const vits = await getVits();
      if (!vits) return false;
      let lastPct = 2;
      await vits.download(modelId as any, (p) => {
        if (onProgress && p.total > 0) {
          const nextPct = Math.min(88, Math.max(3, Math.round((p.loaded / p.total) * 88)));
          if (nextPct > lastPct) {
            lastPct = nextPct;
            onProgress(nextPct);
          }
        }
      });
      onProgress?.(90);
      const model = NEURAL_OFFLINE_MODELS.find((entry) => entry.modelId === modelId);
      const phrase = sampleTextForLang(model?.lang);
      const preview = await vits.predict({ text: phrase, voiceId: modelId as any });
      if (preview.size <= 100) throw new Error('Voice did not produce audio');
      warmedNeuralModels.add(modelId);
      onProgress?.(99);

      if (vocab) {
        const homePage = vocab.pages.find((p) => p.id === vocab.homePageId) ?? vocab.pages[0];
        if (homePage) {
          const corePhrases = homePage.buttons
            .filter((b) => b.actions.some((a) => a.type === 'speak' || a.type === 'insert'))
            .slice(0, 14)
            .map((b) => (b.message || b.label || '').trim())
            .filter(Boolean);
          void (async () => {
            for (const word of corePhrases) {
              try {
                await synthesizePiperNeuralWav(word, modelId);
              } catch {}
            }
          })();
        }
      }

      opfsStoredModels.add(modelId);
    } else {
      onProgress?.(50);
    }

    const existing = (await kvGet<string[]>('installed_neural_voices')) ?? [];
    const updated = Array.from(new Set([...existing, modelId]));
    await kvSet('installed_neural_voices', updated);
    cachedStoredNeuralModels = new Set(updated);
    await getDownloadedNeuralVoices();
    onProgress?.(100);
    return true;
  } catch (err) {
    console.error('[BridgeAAC] Failed to download neural voice:', err);
    return false;
  }
}

export async function removeNeuralVoice(modelId: string): Promise<void> {
  try {
    const existing = (await kvGet<string[]>('installed_neural_voices')) ?? [];
    const updated = existing.filter((id) => id !== modelId);
    await kvSet('installed_neural_voices', updated);
    opfsStoredModels.delete(modelId);
    warmedNeuralModels.delete(modelId);
    cachedStoredNeuralModels?.delete(modelId);
    for (const key of Array.from(ttsMp3Cache.keys())) {
      if (key.startsWith(`piper:v2:${modelId}:`) || key.startsWith(`piper:${modelId}:`)) {
        ttsMp3Cache.delete(key);
      }
    }
    const vits = await getVits();
    if (vits) await vits.remove(modelId as any);
    await getDownloadedNeuralVoices();
  } catch {}
}

async function synthesizePiperNeuralWav(
  text: string,
  modelId: string,
  _settings?: SpeechSettings,
): Promise<ArrayBuffer | null> {
  const norm = text.trim();
  if (!norm || !neuralModelAllowed(modelId)) return null;
  const cacheKey = `piper:v2:${modelId}:${norm.toLowerCase()}`;
  const mem = ttsMp3Cache.get(cacheKey);
  if (mem) return mem;
  const disk = await ttsCacheGet(cacheKey);
  if (disk && disk.byteLength > 100) {
    ttsMp3Cache.set(cacheKey, disk);
    return disk;
  }

  const existingTask = inFlightPiper.get(cacheKey);
  if (existingTask) return await existingTask;

  const task = (async (): Promise<ArrayBuffer | null> => {
    try {
      const vits = await getVits();
      if (!vits) return null;
      const wavBlob = await vits.predict({
        text: norm,
        voiceId: modelId as any,
      });
      const ab = await wavBlob.arrayBuffer();
      if (!ab || ab.byteLength <= 100) return null;

      if (ttsMp3Cache.size > 400) {
        const firstKey = ttsMp3Cache.keys().next().value;
        if (firstKey) ttsMp3Cache.delete(firstKey);
      }
      ttsMp3Cache.set(cacheKey, ab);
      void ttsCachePut(cacheKey, ab);
      return ab;
    } catch (err) {
      console.warn('[BridgeAAC] Piper VITS synthesis error:', err);
      return null;
    } finally {
      inFlightPiper.delete(cacheKey);
    }
  })();

  inFlightPiper.set(cacheKey, task);
  return await task;
}

let meSpeakPromise: Promise<any> | null = null;
const loadedMeSpeakLangs = new Set<string>(['en']);
const ttsMp3Cache = new Map<string, ArrayBuffer>();

async function getMeSpeak(langPrefix = 'en'): Promise<any> {
  if (!meSpeakPromise) {
    meSpeakPromise = (async () => {
      const [msMod, cfgMod, enUsMod, enRpMod] = await Promise.all([
        import('mespeak'),
        import('mespeak/src/mespeak_config.json'),
        import('mespeak/voices/en/en-us.json'),
        import('mespeak/voices/en/en-rp.json'),
      ]);
      const meSpeak = (msMod as any).default ?? msMod;
      if (!meSpeak.isConfigLoaded?.()) {
        meSpeak.loadConfig((cfgMod as any).default ?? cfgMod);
      }
      meSpeak.loadVoice((enRpMod as any).default ?? enRpMod);
      meSpeak.loadVoice((enUsMod as any).default ?? enUsMod);
      return meSpeak;
    })();
  }
  const meSpeak = await meSpeakPromise;
  if (!loadedMeSpeakLangs.has(langPrefix)) {
    try {
      let mod: any = null;
      if (langPrefix === 'es') mod = await import('mespeak/voices/es-la.json');
      else if (langPrefix === 'fr') mod = await import('mespeak/voices/fr.json');
      else if (langPrefix === 'de') mod = await import('mespeak/voices/de.json');
      else if (langPrefix === 'pt') mod = await import('mespeak/voices/pt.json');
      else if (langPrefix === 'it') mod = await import('mespeak/voices/it.json');
      else if (langPrefix === 'zh') mod = await import('mespeak/voices/zh.json');
      if (mod) {
        meSpeak.loadVoice(mod.default ?? mod);
        loadedMeSpeakLangs.add(langPrefix);
      }
    } catch {}
  }
  return meSpeak;
}

const MESPEAK_VOICE_ID: Record<string, string> = {
  es: 'es-la',
  fr: 'fr',
  de: 'de',
  pt: 'pt',
  it: 'it',
  zh: 'zh',
};

const ARABIC_PHONETIC: Record<string, string> = {
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'aa',
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'j',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'k',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'a',
  و: 'u',
  ؤ: 'u',
  ي: 'i',
  ى: 'a',
  ئ: 'i',
  ء: 'a',
};

const HINDI_PHONETIC: Record<string, string> = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  क: 'ka',
  ख: 'kha',
  ग: 'ga',
  घ: 'gha',
  च: 'cha',
  छ: 'chha',
  ज: 'ja',
  झ: 'jha',
  ट: 'ta',
  ठ: 'tha',
  ड: 'da',
  ढ: 'dha',
  त: 'ta',
  थ: 'tha',
  द: 'da',
  ध: 'dha',
  न: 'na',
  प: 'pa',
  फ: 'pha',
  ब: 'ba',
  भ: 'bha',
  म: 'ma',
  य: 'ya',
  र: 'ra',
  ल: 'la',
  व: 'va',
  श: 'sha',
  ष: 'sha',
  स: 'sa',
  ह: 'ha',
  '\u093E': 'a',
  '\u093F': 'i',
  '\u0940': 'ee',
  '\u0941': 'u',
  '\u0942': 'oo',
  '\u0947': 'e',
  '\u0948': 'ai',
  '\u094B': 'o',
  '\u094C': 'au',
  '\u0902': 'n',
  '\u0901': 'n',
  '\u094D': '',
};

function phoneticizeForMeSpeak(input: string): string {
  if (/[\u0600-\u06FF]/.test(input)) {
    let out = '';
    for (const ch of input) {
      out += ARABIC_PHONETIC[ch] ?? ch;
    }
    return out;
  }
  if (/[\u0900-\u097F]/.test(input)) {
    let out = '';
    for (const ch of input) {
      out += HINDI_PHONETIC[ch] ?? ch;
    }
    return out;
  }
  return input;
}

export async function synthesizeOfflineWav(
  text: string,
  settings: SpeechSettings,
  voiceURI?: string,
  lang = 'en-US',
): Promise<ArrayBuffer | null> {
  try {
    const uriLangMatch = voiceURI?.match(/^bridge:offline-(es|fr|de|pt|it|zh)$/);
    const langPrefix = uriLangMatch
      ? uriLangMatch[1]
      : lang.toLowerCase().replace(/_/g, '-').split('-')[0];
    const meSpeak = await getMeSpeak(langPrefix);
    const isUk = voiceURI === 'bridge:offline-rp' || voiceURI === 'bridge:natural-en-gb';
    const variant = voiceURI === 'bridge:offline-m3' ? 'm3' : 'f2';
    const speed = Math.round(clamp(settings.rate, 0.4, 2.2, 1) * 155);
    const pitch = Math.round(clamp(settings.pitch, 0.3, 2.0, 1) * 52);
    const voiceId =
      loadedMeSpeakLangs.has(langPrefix) && MESPEAK_VOICE_ID[langPrefix]
        ? MESPEAK_VOICE_ID[langPrefix]
        : isUk
          ? 'en/en-rp'
          : 'en/en-us';
    const speakableText = langPrefix === 'zh' ? text : phoneticizeForMeSpeak(text);
    const raw = meSpeak.speak(speakableText, {
      rawdata: 'ArrayBuffer',
      voice: voiceId,
      variant,
      speed,
      pitch,
      wordgap: 1,
    });
    if (raw instanceof ArrayBuffer && raw.byteLength > 44) return raw;
    if (ArrayBuffer.isView(raw)) {
      return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
    }
    return null;
  } catch {
    return null;
  }
}

let naturalTtsCooldownUntil = 0;

let onlineSpeechAllowed = false;

export function setOnlineSpeechAllowed(allowed: boolean): void {
  onlineSpeechAllowed = !!allowed;
}

export function isOnlineSpeechAllowed(): boolean {
  return onlineSpeechAllowed;
}

let ttsProxyMissing = false;

async function fetchNaturalAudioBuffer(
  text: string,
  lang: string,
  timeoutMs = 1500,
): Promise<ArrayBuffer | null> {
  const norm = text.trim();
  if (!norm) return null;
  const key = `natural:${lang}:${norm.toLowerCase()}`;
  const cached = ttsMp3Cache.get(key);
  if (cached) return cached;

  const disk = await ttsCacheGet(key);
  if (disk && disk.byteLength > 100) {
    ttsMp3Cache.set(key, disk);
    return disk;
  }

  if (!onlineSpeechAllowed || ttsProxyMissing) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  if (Date.now() < naturalTtsCooldownUntil) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tl: lang, q: norm }),
      cache: 'no-store',
      signal: controller.signal,
    });
    const ct = res.headers.get('content-type') ?? '';
    if (res.status === 404 || res.status === 405 || (res.ok && !ct.includes('audio') && res.status !== 204)) {
      ttsProxyMissing = true;
      return null;
    }
    if (!res.ok || res.status === 204) {
      naturalTtsCooldownUntil = Date.now() + 2_000;
      return null;
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 100) return null;
    if (ttsMp3Cache.size > 400) {
      const firstKey = ttsMp3Cache.keys().next().value;
      if (firstKey) ttsMp3Cache.delete(firstKey);
    }
    ttsMp3Cache.set(key, buf);
    void ttsCachePut(key, buf);
    return buf;
  } catch {
    naturalTtsCooldownUntil = Date.now() + 2_000;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function precacheVocabularyAudio(
  vocab: Vocabulary,
  lang = 'en-US',
  onProgress?: (done: number, total: number) => void,
): Promise<{ cached: number; total: number }> {
  const phrases = new Set<string>();
  for (const page of vocab.pages) {
    for (const btn of page.buttons) {
      if (btn.hidden === true) continue;
      const text = (btn.message ?? btn.label ?? '').trim();
      if (text && text.length <= 80) phrases.add(text);
      if (btn.variants) {
        for (const v of Object.values(btn.variants)) {
          const vt = (v.message ?? v.label ?? '').trim();
          if (vt && vt.length <= 80) phrases.add(vt);
        }
      }
    }
  }
  const list = Array.from(phrases);
  const total = list.length;
  let done = 0;
  let cached = 0;
  const CONCURRENCY = 6;
  const langPrefix = lang.toLowerCase().replace(/_/g, '-').split('-')[0];
  if (!cachedStoredNeuralModels) {
    await getDownloadedNeuralVoices();
  }
  const storedList = cachedStoredNeuralModels ? Array.from(cachedStoredNeuralModels).filter(neuralModelAllowed) : [];
  const storedMatch =
    storedList.find((m) => m.toLowerCase().startsWith(langPrefix + '_')) ??
    (langPrefix === 'en' ? storedList[0] : undefined);

  onProgress?.(0, total);
  for (let i = 0; i < list.length; i += CONCURRENCY) {
    const batch = list.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (phrase) => {
        let buf = await fetchNaturalAudioBuffer(phrase, lang);
        if (!buf && storedMatch) {
          buf = await synthesizePiperNeuralWav(phrase, storedMatch);
        }
        if (!buf) {
          const norm = phrase.trim().toLowerCase();
          const offlineKey = `offline:${lang}:${norm}`;
          buf =
            ttsMp3Cache.get(offlineKey) ??
            (await ttsCacheGet(offlineKey)) ??
            (await synthesizeOfflineWav(phrase, { rate: 1, pitch: 1, volume: 1 }, undefined, lang));
          if (buf && buf.byteLength > 44) {
            ttsMp3Cache.set(offlineKey, buf);
            await ttsCachePut(offlineKey, buf);
          }
        }
        if (buf) cached++;
        done++;
      }),
    );
    onProgress?.(done, total);
  }
  return { cached, total };
}

interface Session {
  id: number;
  cancelled: boolean;
  finish(completed: boolean): void;
  stopCleanup(): void;
  utterances: SpeechSynthesisUtterance[];
}

let session: Session | undefined;
let nextId = 1;

function clamp(n: number, lo: number, hi: number, fallback: number): number {
  if (typeof n !== 'number' || !isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}

function scheduleWordBoundaries(
  chunk: Chunk,
  processed: Processed,
  originalText: string,
  durationSec: number,
  sessionRef: Session,
  onBoundary?: (charIndex: number, charLength: number) => void,
): ReturnType<typeof setTimeout>[] {
  if (!onBoundary) return [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  const re = /\S+/g;
  const words: { start: number; len: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(chunk.text))) {
    words.push({ start: m.index, len: m[0].length });
  }
  if (words.length === 0) return timers;

  const totalChars = Math.max(1, chunk.text.length);
  const usableMs = Math.max(120, durationSec * 1000 * 0.92);
  let lastReported = -1;

  for (const w of words) {
    const delayMs = Math.round((w.start / totalChars) * usableMs);
    const t = setTimeout(() => {
      if (sessionRef.cancelled || session !== sessionRef) return;
      const outIndex = chunk.offset + w.start;
      const start = mapStart(processed, outIndex);
      if (start === lastReported) return;
      lastReported = start;
      const end = mapEnd(processed, outIndex + w.len);
      onBoundary(start, Math.max(1, end - start));
    }, delayMs);
    timers.push(t);
  }
  return timers;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function estimateBufferDurationSec(buf: ArrayBuffer, rate: number): number {
  if (buf.byteLength > 44) {
    try {
      const view = new DataView(buf);
      if (view.getUint32(0, true) === 1179011410 && view.getUint32(8, true) === 1163280727) {
        const byteRate = view.getUint32(28, true);
        if (byteRate > 0) {
          return Math.max(0.15, (buf.byteLength - 44) / byteRate / Math.max(0.5, rate));
        }
      }
    } catch {}
  }
  return Math.max(0.4, buf.byteLength / 32000 / Math.max(0.5, rate));
}

export const LOUD_DRIVE = 3;
const LOUD_MAX_NORMALIZE = 8;

export function boostWav(buf: ArrayBuffer, drive = LOUD_DRIVE): ArrayBuffer | null {
  if (buf.byteLength < 44) return null;
  const view = new DataView(buf);
  if (view.getUint32(0, true) !== 0x46464952 || view.getUint32(8, true) !== 0x45564157) return null;
  let format = 0;
  let bits = 0;
  let dataStart = -1;
  let dataLen = 0;
  let pos = 12;
  while (pos + 8 <= buf.byteLength) {
    const id = view.getUint32(pos, true);
    const size = view.getUint32(pos + 4, true);
    if (id === 0x20746d66 && pos + 24 <= buf.byteLength) {
      format = view.getUint16(pos + 8, true);
      bits = view.getUint16(pos + 22, true);
    } else if (id === 0x61746164) {
      dataStart = pos + 8;
      dataLen = Math.min(size, buf.byteLength - dataStart);
      break;
    }
    pos += 8 + size + (size % 2);
  }
  const pcm16 = format === 1 && bits === 16;
  const float32 = format === 3 && bits === 32;
  if (dataStart < 0 || (!pcm16 && !float32)) return null;
  const step = pcm16 ? 2 : 4;
  const count = Math.floor(dataLen / step);
  if (count === 0) return null;
  const out = buf.slice(0);
  const outView = new DataView(out);
  const read = (i: number) =>
    pcm16 ? view.getInt16(dataStart + i * 2, true) / 32768 : view.getFloat32(dataStart + i * 4, true);
  let peak = 0;
  for (let i = 0; i < count; i++) {
    const a = Math.abs(read(i));
    if (a > peak && Number.isFinite(a)) peak = a;
  }
  if (peak < 1e-4) return null;
  const normalize = Math.min(LOUD_MAX_NORMALIZE, 1 / peak);
  const ceiling = Math.tanh(drive);
  for (let i = 0; i < count; i++) {
    const x = read(i);
    const y = Number.isFinite(x) ? (Math.tanh(drive * x * normalize) / ceiling) * 0.97 : 0;
    if (pcm16) outView.setInt16(dataStart + i * 2, Math.round(Math.max(-1, Math.min(1, y)) * 32767), true);
    else outView.setFloat32(dataStart + i * 4, y, true);
  }
  return out;
}

async function playAudioBufferChunk(
  buf: ArrayBuffer,
  settings: SpeechSettings,
  audioKind: 'natural-mp3' | 'piper-wav' | 'mespeak-wav',
  onCleanupRegister: (fn: () => void) => void,
): Promise<{ durationSec: number; donePromise: Promise<boolean> } | null> {
  const isMespeak = audioKind === 'mespeak-wav';
  const isWav = audioKind === 'piper-wav' || audioKind === 'mespeak-wav';
  const rate = isMespeak ? 1 : clamp(settings.rate, 0.5, 2.0, 1);
  const volume = clamp(settings.volume, 0, 1, 1);
  if (settings.loud && isWav) buf = boostWav(buf) ?? buf;
  const swiftHandler = getSwiftHandler();

  if (swiftHandler) {
    try {
      const playId = nextId++;
      const durationSec = estimateBufferDurationSec(buf, rate);
      const base64 = arrayBufferToBase64(buf);
      const w = env();
      let settled = false;
      const donePromise = new Promise<boolean>((resolve) => {
        const finishPlay = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTimer);
          resolve(ok);
        };
        const safetyTimer = setTimeout(
          () => finishPlay(true),
          Math.max(1500, Math.round((durationSec + 2.0) * 1000)),
        );
        w.__bridgeOnSwiftSpeechEvent = (ev: {
          id: number;
          type: 'start' | 'boundary' | 'end' | 'error';
        }) => {
          if (ev.id !== playId) return;
          if (ev.type === 'end') finishPlay(true);
          else if (ev.type === 'error') finishPlay(false);
        };
        onCleanupRegister(() => {
          clearTimeout(safetyTimer);
          try {
            swiftHandler.postMessage({ action: 'stop' });
          } catch {}
          finishPlay(false);
        });
      });
      swiftHandler.postMessage({
        action: 'playAudio',
        id: playId,
        base64,
        rate,
        volume,
      });
      return { durationSec, donePromise };
    } catch {}
  }

  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((r) => setTimeout(r, 150)),
        ]);
      }
      if (ctx.state === 'running') {
        const copy = buf.slice(0);
        const audioBuffer = await ctx.decodeAudioData(copy);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = rate;
        if (!isMespeak && settings.pitch !== 1 && 'detune' in source) {
          source.detune.value = (clamp(settings.pitch, 0.5, 1.5, 1) - 1) * 500;
        }
        const gain = ctx.createGain();
        gain.gain.value = volume;

        if (isMespeak && typeof ctx.createBiquadFilter === 'function') {
          const warmth = ctx.createBiquadFilter();
          warmth.type = 'lowshelf';
          warmth.frequency.value = 240;
          warmth.gain.value = 2.5;

          const deBuzz = ctx.createBiquadFilter();
          deBuzz.type = 'lowpass';
          deBuzz.frequency.value = 6200;
          deBuzz.Q.value = 0.7;

          source.connect(warmth);
          warmth.connect(deBuzz);
          deBuzz.connect(gain);
        } else if (settings.loud && !isWav && typeof ctx.createDynamicsCompressor === 'function') {
          const drive = ctx.createGain();
          drive.gain.value = 4;
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.value = -8;
          limiter.knee.value = 4;
          limiter.ratio.value = 20;
          limiter.attack.value = 0.002;
          limiter.release.value = 0.2;
          gain.gain.value = volume * 1.8;
          source.connect(drive);
          drive.connect(limiter);
          limiter.connect(gain);
        } else {
          source.connect(gain);
        }
        gain.connect(ctx.destination);

        const durationSec = audioBuffer.duration / rate;
        let settled = false;
        const donePromise = new Promise<boolean>((resolve) => {
          const finishSource = (ok: boolean) => {
            if (settled) return;
            settled = true;
            clearTimeout(safetyTimer);
            resolve(ok);
          };
          const safetyTimer = setTimeout(
            () => finishSource(true),
            Math.max(1500, Math.round((durationSec + 1.5) * 1000)),
          );
          source.onended = () => finishSource(true);
        });
        onCleanupRegister(() => {
          try {
            source.stop();
            source.disconnect();
          } catch {}
        });
        source.start(0);
        return { durationSec, donePromise };
      }
    } catch {}
  }

  if (typeof Audio !== 'undefined' && typeof URL !== 'undefined') {
    try {
      const header = buf.byteLength >= 4 ? new Uint8Array(buf, 0, 4) : null;
      const looksLikeWav = header ? header[0] === 0x52 && header[1] === 0x49 : isWav;
      const mime = looksLikeWav ? 'audio/wav' : 'audio/mpeg';
      const url = URL.createObjectURL(new Blob([buf], { type: mime }));
      const el = primedAudioEl ?? new Audio();
      (el as any).playsInline = true;
      el.src = url;
      el.volume = volume;
      if (!isMespeak) el.playbackRate = rate;
      const estDurationFallback = estimateBufferDurationSec(buf, rate);
      let settled = false;
      const donePromise = new Promise<boolean>((resolve) => {
        const finishEl = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTimer);
          URL.revokeObjectURL(url);
          resolve(ok);
        };
        const safetyTimer = setTimeout(
          () => finishEl(true),
          Math.max(1800, Math.round((estDurationFallback + 2.0) * 1000)),
        );
        el.onended = () => finishEl(true);
        el.onerror = () => finishEl(false);
      });
      onCleanupRegister(() => {
        el.pause();
        URL.revokeObjectURL(url);
      });
      await el.play();
      const estDuration =
        Number.isFinite(el.duration) && el.duration > 0 ? el.duration / rate : estDurationFallback;
      return { durationSec: estDuration, donePromise };
    } catch {
      return null;
    }
  }
  return null;
}

function startSwiftSpeech(
  swiftHandler: NonNullable<ReturnType<typeof getSwiftHandler>>,
  processed: Processed,
  opts: SpeakOptions,
  me: Session,
  offset: number,
  onError: () => void,
): boolean {
  const { settings } = opts;
  const reqId = me.id;
  const w = env();
  w.__bridgeOnSwiftSpeechEvent = (ev: {
    id: number;
    type: 'start' | 'boundary' | 'end' | 'error';
    charIndex?: number;
    charLength?: number;
  }) => {
    if (ev.id !== reqId || me.cancelled || session !== me) return;
    if (ev.type === 'start') {
      if (offset === 0) opts.onStart?.();
    } else if (ev.type === 'boundary' && typeof ev.charIndex === 'number') {
      const start = mapStart(processed, offset + ev.charIndex);
      const end = mapEnd(processed, offset + ev.charIndex + (ev.charLength || 1));
      opts.onBoundary?.(start, Math.max(1, end - start));
    } else if (ev.type === 'end') {
      me.finish(true);
    } else if (ev.type === 'error') {
      onError();
    }
  };
  me.stopCleanup = () => {
    try {
      swiftHandler.postMessage({ action: 'stop' });
    } catch {}
  };
  try {
    swiftHandler.postMessage({
      action: 'speak',
      id: reqId,
      text: processed.text.slice(offset),
      voiceIdentifier: settings.voiceURI?.startsWith('swift:') ? settings.voiceURI.slice('swift:'.length) : undefined,
      lang: opts.lang || 'en-US',
      rate: clamp(settings.rate, 0.4, 2.0, 1),
      pitch: clamp(settings.pitch, 0.5, 2.0, 1),
      volume: clamp(settings.volume, 0, 1, 1),
    });
    return true;
  } catch {
    return false;
  }
}

async function runFallbackAudioSpeech(
  chunks: Chunk[],
  processed: Processed,
  originalText: string,
  opts: SpeakOptions,
  me: Session,
): Promise<void> {
  const { settings } = opts;
  const voiceURI = settings.voiceURI ?? '';
  const forceInstantOffline = voiceURI.startsWith('bridge:offline-');
  const wantsPiperModel = voiceURI.startsWith('bridge:piper-') && neuralModelAllowed(voiceURI)
    ? voiceURI.slice('bridge:piper-'.length)
    : undefined;
  const lang =
    voiceURI === 'bridge:natural-en-gb' ||
    voiceURI === 'bridge:offline-rp' ||
    voiceURI.includes('en_GB')
      ? 'en-GB'
      : opts.lang || 'en-US';
  const langPrefix = lang.toLowerCase().replace(/_/g, '-').split('-')[0];

  let started = false;
  for (let i = 0; i < chunks.length; i++) {
    if (me.cancelled || session !== me) return;
    const chunk = chunks[i];
    const norm = chunk.text.trim().toLowerCase();

    let buf: ArrayBuffer | null = null;
    let audioKind: 'natural-mp3' | 'piper-wav' | 'mespeak-wav' = 'natural-mp3';

    if (wantsPiperModel) {
      const cacheKey = `piper:v2:${wantsPiperModel}:${norm}`;
      buf = ttsMp3Cache.get(cacheKey) ?? (await ttsCacheGet(cacheKey)) ?? null;
      if (buf) {
        ttsMp3Cache.set(cacheKey, buf);
        audioKind = 'piper-wav';
      } else {
        buf = await synthesizePiperNeuralWav(chunk.text, wantsPiperModel, settings);
        if (buf) {
          audioKind = 'piper-wav';
        } else {
          if (me.cancelled || session !== me) return;
          const swift = getSwiftHandler();
          const model = NEURAL_OFFLINE_MODELS.find((m) => m.modelId === wantsPiperModel);
          if (swift && model && !canDownloadNeuralVoice(model.modelId)) {
            const fallback = { ...opts, lang: model.lang };
            if (startSwiftSpeech(swift, processed, fallback, me, chunk.offset, () => me.finish(false))) return;
          }
          buf = await synthesizeOfflineWav(chunk.text, settings, voiceURI, lang);
          audioKind = 'mespeak-wav';
        }
      }
    }

    if (
      !buf &&
      !forceInstantOffline &&
      (!voiceURI.startsWith('bridge:natural-') || !onlineSpeechAllowed)
    ) {
      if (!cachedStoredNeuralModels) {
        await getDownloadedNeuralVoices();
      }
      const storedList = cachedStoredNeuralModels ? Array.from(cachedStoredNeuralModels).filter(neuralModelAllowed) : [];
      const storedMatch =
        storedList.find((m) => m.toLowerCase().startsWith(langPrefix + '_')) ??
        (langPrefix === 'en' ? storedList[0] : undefined);
      if (storedMatch) {
        const cacheKey = `piper:v2:${storedMatch}:${norm}`;
        buf = ttsMp3Cache.get(cacheKey) ?? (await ttsCacheGet(cacheKey)) ?? null;
        if (buf) {
          ttsMp3Cache.set(cacheKey, buf);
          audioKind = 'piper-wav';
        } else {
          buf = await synthesizePiperNeuralWav(chunk.text, storedMatch, settings);
          if (buf) {
            audioKind = 'piper-wav';
          }
        }
      }
    }

    const wantsOnlineVoice = voiceURI.startsWith('bridge:natural-');
    if (!buf && !forceInstantOffline && onlineSpeechAllowed) {
      const netKey = `natural:${lang}:${norm}`;
      buf = ttsMp3Cache.get(netKey) ?? (await ttsCacheGet(netKey)) ?? null;
      if (buf) {
        audioKind = 'natural-mp3';
      } else {
        const netPromise = fetchNaturalAudioBuffer(chunk.text, lang, wantsOnlineVoice ? 4000 : 1500);
        const timeoutPromise = new Promise<null>((r) => setTimeout(() => r(null), 240));
        buf = wantsOnlineVoice ? await netPromise : await Promise.race([netPromise, timeoutPromise]);
        if (buf) {
          audioKind = 'natural-mp3';
        } else {
          void netPromise.then(async (freshBuf) => {
            if (freshBuf && freshBuf.byteLength > 100) {
              ttsMp3Cache.set(netKey, freshBuf);
              await ttsCachePut(netKey, freshBuf);
            }
          });
        }
      }
    }

    if (!buf) {
      const offlineKey = `offline:${lang}:${chunk.text.trim().toLowerCase()}`;
      if (settings.rate === 1 && settings.pitch === 1 && !voiceURI.startsWith('bridge:offline-m3')) {
        buf = ttsMp3Cache.get(offlineKey) ?? (await ttsCacheGet(offlineKey)) ?? null;
      }
      if (!buf) {
        buf = await synthesizeOfflineWav(chunk.text, settings, voiceURI, lang);
      }
      audioKind = 'mespeak-wav';
    }
    if (me.cancelled || session !== me) return;

    if (!buf) {
      me.finish(false);
      return;
    }

    let stopAudioNode: (() => void) | undefined;
    let boundaryTimers: ReturnType<typeof setTimeout>[] = [];
    me.stopCleanup = () => {
      for (const t of boundaryTimers) clearTimeout(t);
      stopAudioNode?.();
    };

    const playback = await playAudioBufferChunk(buf, settings, audioKind, (fn) => {
      stopAudioNode = fn;
    });
    if (!playback || me.cancelled || session !== me) {
      if (!me.cancelled) me.finish(false);
      return;
    }

    if (!started) {
      started = true;
      opts.onStart?.();
    }

    boundaryTimers = scheduleWordBoundaries(
      chunk,
      processed,
      originalText,
      playback.durationSec,
      me,
      opts.onBoundary,
    );

    const ok = await playback.donePromise;
    for (const t of boundaryTimers) clearTimeout(t);
    if (!ok || me.cancelled || session !== me) return;
  }

  if (!me.cancelled && session === me) {
    me.finish(true);
  }
}

function isAndroidApp(): boolean {
  const cap = env().Capacitor;
  return !!cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android';
}

async function speakWithAndroidVoice(
  chunks: Chunk[],
  processed: Processed,
  originalText: string,
  opts: SpeakOptions,
  me: Session,
): Promise<void> {
  const live = () => !me.cancelled && session === me;
  let handle: { remove(): Promise<void> } | undefined;
  try {
    const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
    if (!live()) return;
    const lang = opts.lang || 'en-US';
    const prefix = normLang(lang).split('-')[0];
    let useLang = lang;
    const exact = await TextToSpeech.isLanguageSupported({ lang }).catch(() => ({ supported: true }));
    if (!exact.supported) {
      const { languages } = await TextToSpeech.getSupportedLanguages().catch(() => ({ languages: [] as string[] }));
      const near = languages.find((l) => sameLanguage(l, prefix));
      if (!near) throw new Error(`No ${lang} voice on this phone`);
      useLang = near;
    }
    if (!live()) return;
    me.stopCleanup = () => {
      void TextToSpeech.stop().catch(() => {});
    };
    handle = await TextToSpeech.addListener('onRangeStart', (info) => {
      if (!live()) return;
      const start = mapStart(processed, info.start);
      const end = mapEnd(processed, info.end);
      opts.onBoundary?.(start, Math.max(1, end - start));
    }).catch(() => undefined);
    opts.onStart?.();
    const { settings } = opts;
    await TextToSpeech.speak({
      text: processed.text,
      lang: useLang,
      rate: clamp(settings.rate, 0.4, 2.0, 1),
      pitch: clamp(settings.pitch, 0.5, 2.0, 1),
      volume: clamp(settings.volume, 0, 1, 1),
      queueStrategy: 0,
    });
    void handle?.remove();
    if (live()) me.finish(true);
  } catch {
    void handle?.remove();
    if (live()) void runFallbackAudioSpeech(chunks, processed, originalText, opts, me);
  }
}

export function speak(text: string, opts: SpeakOptions): void {
  stopSpeaking();
  if (opts.settings.voiceURI && opts.lang) {
    const synthNow = getSynth();
    const known = synthNow ? synthNow.getVoices().map(toInfo) : [];
    const voiceLang = langOfVoice(opts.settings.voiceURI, known);
    if (voiceLang && !sameLanguage(voiceLang, opts.lang)) {
      opts = { ...opts, settings: { ...opts.settings, voiceURI: undefined } };
    }
  }
  const { settings } = opts;
  if (settings.muted || !text || !text.trim()) {
    opts.onEnd?.(false);
    return;
  }

  const processed = applyReplacements(text, opts.replacements);
  const chunks = chunkText(processed.text);
  if (chunks.length === 0) {
    opts.onEnd?.(false);
    return;
  }

  const synth = getSynth();
  const Utter = env().SpeechSynthesisUtterance as typeof SpeechSynthesisUtterance | undefined;

  let done = false;
  const me: Session = {
    id: nextId++,
    cancelled: false,
    utterances: [],
    stopCleanup: () => {},
    finish(completed: boolean) {
      if (done) return;
      done = true;
      me.stopCleanup();
      if (session === me) session = undefined;
      opts.onEnd?.(completed);
    },
  };
  session = me;

  const wantsBuiltinVoice = settings.voiceURI?.startsWith('bridge:');
  const wantsSwiftVoice = settings.voiceURI?.startsWith('swift:');
  const swiftHandler = getSwiftHandler();
  const nativeVoices = synth ? synth.getVoices() : [];
  const isMockSynth =
    !!synth &&
    typeof (synth as any).speak === 'function' &&
    !NativeSpeechProto?.isPrototypeOf(synth);

  const hasDownloadedNeuralVoice =
    !isMockSynth &&
    !settings.voiceURI &&
    getCachedDownloadedNeuralVoices().filter(neuralModelAllowed).some((m) => sameLanguage(m.split(/[_-]/)[0], opts.lang || 'en'));

  if (isAndroidApp() && !wantsBuiltinVoice && !hasDownloadedNeuralVoice) {
    void speakWithAndroidVoice(chunks, processed, text, opts, me);
    return;
  }

  if (
    swiftHandler &&
    (wantsSwiftVoice || (!wantsBuiltinVoice && !hasDownloadedNeuralVoice && !settings.voiceURI))
  ) {
    if (startSwiftSpeech(swiftHandler, processed, opts, me, 0, () => {
      void runFallbackAudioSpeech(chunks, processed, text, opts, me);
    })) return;
  }

  const canUseNative =
    !wantsBuiltinVoice &&
    !hasDownloadedNeuralVoice &&
    !!synth &&
    !!Utter &&
    (nativeVoices.length > 0 || isMockSynth);

  if (!canUseNative) {
    void runFallbackAudioSpeech(chunks, processed, text, opts, me);
    return;
  }

  const allowedVoices = isMockSynth
    ? nativeVoices
    : nativeVoices.filter((v) => systemVoiceAllowed(toInfo(v), settings.voiceURI, onlineSpeechAllowed));
  if (allowedVoices.length === 0 && nativeVoices.length > 0) {
    void runFallbackAudioSpeech(chunks, processed, text, opts, me);
    return;
  }
  const wanted = pickVoice(allowedVoices.map(toInfo), settings.voiceURI, opts.lang);
  const voice = wanted ? nativeVoices.find((v) => v.voiceURI === wanted.uri) : undefined;
  const langMismatch =
    !isMockSynth &&
    !!opts.lang &&
    !!voice &&
    !sameLanguage(voice.lang, opts.lang);

  if (langMismatch) {
    void runFallbackAudioSpeech(chunks, processed, text, opts, me);
    return;
  }

  let started = false;
  let lastReported = -1;
  let watchdogTimer: ReturnType<typeof setTimeout> | undefined;

  me.stopCleanup = () => {
    clearTimeout(watchdogTimer);
  };

  const playChunk = (i: number) => {
    if (done || me.cancelled || session !== me) return;
    const chunk = chunks[i];
    const u = new Utter!(chunk.text);
    me.utterances.push(u);
    if (voice) u.voice = voice;
    const lang = opts.lang ?? voice?.lang ?? 'en-US';
    if (lang) u.lang = lang;
    u.rate = clamp(settings.rate, 0.1, 10, 1);
    u.pitch = clamp(settings.pitch, 0, 2, 1);
    u.volume = clamp(settings.volume, 0, 1, 1);

    const chunkStartAt = Date.now();
    let sawBoundary = false;

    u.onstart = () => {
      clearTimeout(watchdogTimer);
      if (session !== me || started) return;
      started = true;
      opts.onStart?.();
    };
    u.onboundary = (ev: SpeechSynthesisEvent) => {
      if (session !== me) return;
      sawBoundary = true;
      if (ev.name && ev.name !== 'word') return;
      const outIndex = chunk.offset + ev.charIndex;
      const start = mapStart(processed, outIndex);
      if (start === lastReported) return;
      lastReported = start;
      const outLen = (ev as any).charLength as number | undefined;
      let end: number;
      if (outLen && outLen > 0) end = mapEnd(processed, outIndex + outLen);
      else {
        const rest = /^[\p{L}\p{N}'\u2019]*/u.exec(text.slice(start));
        end = start + (rest ? rest[0].length : 0);
      }
      opts.onBoundary?.(start, Math.max(0, end - start));
    };
    u.onend = () => {
      clearTimeout(watchdogTimer);
      if (session !== me) return;
      const elapsedMs = Date.now() - chunkStartAt;
      if (!isMockSynth && i === 0 && !sawBoundary && chunk.text.trim().length >= 2 && elapsedMs < 45) {
        void runFallbackAudioSpeech(chunks, processed, text, opts, me);
        return;
      }
      if (i + 1 < chunks.length) playChunk(i + 1);
      else me.finish(true);
    };
    u.onerror = (ev: SpeechSynthesisErrorEvent) => {
      clearTimeout(watchdogTimer);
      if (session !== me) return;
      const err = (ev as any)?.error;
      if (err === 'canceled' || err === 'interrupted') return;
      if (!started && !isMockSynth) {
        void runFallbackAudioSpeech(chunks, processed, text, opts, me);
        return;
      }
      me.finish(false);
    };

    try {
      if ((synth as any).paused) synth!.resume?.();
    } catch {}
    synth!.speak(u);

    if (i === 0 && !isMockSynth) {
      watchdogTimer = setTimeout(() => {
        if (!started && !done && !me.cancelled && session === me) {
          try {
            synth!.cancel();
          } catch {}
          void runFallbackAudioSpeech(chunks, processed, text, opts, me);
        }
      }, 1500);
    }
  };

  playChunk(0);
}

const NativeSpeechProto =
  typeof window !== 'undefined' &&
  typeof (window as any).SpeechSynthesis === 'function'
    ? (window as any).SpeechSynthesis.prototype
    : null;

export function stopSpeaking(): void {
  const prev = session;
  session = undefined;
  if (prev) {
    prev.cancelled = true;
    prev.stopCleanup();
  }
  const synth = getSynth();
  try {
    if (synth && (synth.speaking || synth.pending)) {
      synth.cancel();
    } else if (synth && !NativeSpeechProto?.isPrototypeOf(synth)) {
      synth.cancel();
    }
  } catch {}
  if (prev) prev.finish(false);
}

export function isSpeaking(): boolean {
  return session !== undefined;
}

export function isNoveltyVoice(v: VoiceInfo): boolean {
  return NOVELTY_VOICES.test(v.name);
}

export const VOICE_PREVIEW_SAMPLES: Record<string, string> = {
  en: 'Hi! I want to play outside. Can you help me?',
  es: 'Hola. Quiero jugar afuera. ¿Me puedes ayudar?',
  fr: 'Bonjour ! Je veux jouer dehors. Tu peux m’aider ?',
  de: 'Hallo! Ich möchte draußen spielen. Kannst du mir helfen?',
  pt: 'Oi! Eu quero brincar lá fora. Você pode me ajudar?',
  it: 'Ciao! Voglio giocare fuori. Mi puoi aiutare?',
  ar: 'مرحبا! أريد أن ألعب في الخارج. هل يمكنك مساعدتي؟',
  zh: '你好！我想去外面玩。你能帮我吗？',
  hi: 'नमस्ते! मैं बाहर खेलना चाहता हूँ। क्या आप मेरी मदद कर सकते हैं?',
  tl: 'Kumusta! Gusto kong maglaro sa labas. Pwede mo ba akong tulungan?',
};

export function sampleTextForLang(lang?: string): string {
  const code = (lang || 'en').replace(/_/g, '-').toLowerCase().split('-')[0].replace('fil', 'tl');
  return VOICE_PREVIEW_SAMPLES[code] ?? VOICE_PREVIEW_SAMPLES.en;
}

export function neuralVoicePreviewUrl(modelIdOrUri: string): string {
  const id = modelIdOrUri.startsWith('bridge:piper-')
    ? modelIdOrUri.slice('bridge:piper-'.length)
    : modelIdOrUri;
  const base = (import.meta as any).env?.BASE_URL ?? './';
  return `${base}voice-previews/${encodeURIComponent(id)}.mp3`;
}

let activePreviewAudio: HTMLAudioElement | null = null;
let activePreviewCleanup: (() => void) | null = null;

export function stopVoicePreview(): void {
  if (activePreviewCleanup) {
    const cleanup = activePreviewCleanup;
    activePreviewCleanup = null;
    cleanup();
  }
  if (activePreviewAudio) {
    try {
      activePreviewAudio.pause();
      activePreviewAudio.src = '';
    } catch {}
    activePreviewAudio = null;
  }
  stopSpeaking();
}

export function previewVoice(
  uri: string,
  opts: {
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {},
): void {
  stopVoicePreview();
  unlockAudio();

  const lang = opts.lang || 'en-US';
  const rate = opts.rate ?? 1;
  const pitch = opts.pitch ?? 1;
  const volume = opts.volume ?? 1;

  if (uri.startsWith('bridge:piper-')) {
    const modelId = uri.slice('bridge:piper-'.length);
    const speakInstalled = () => {
      speak(sampleTextForLang(lang), {
        settings: { voiceURI: uri, rate, pitch, volume, muted: false },
        lang,
        onStart: opts.onStart,
        onEnd: () => opts.onEnd?.(),
      });
    };

    if (!canDownloadNeuralVoice(modelId)) {
      if (voiceAvailable(uri, getCachedDownloadedNeuralVoices())) speakInstalled();
      else opts.onEnd?.();
      return;
    }

    if (typeof Audio !== 'undefined') {
      const audio = new Audio(neuralVoicePreviewUrl(modelId));
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.playbackRate = Math.max(0.5, Math.min(2, rate));
      activePreviewAudio = audio;
      let finished = false;
      const done = (notifyEnd: boolean) => {
        if (finished) return;
        finished = true;
        if (activePreviewAudio === audio) activePreviewAudio = null;
        if (activePreviewCleanup === cancel) activePreviewCleanup = null;
        if (notifyEnd) opts.onEnd?.();
      };
      const cancel = () => {
        done(false);
        try {
          audio.pause();
          audio.src = '';
        } catch {}
      };
      activePreviewCleanup = cancel;
      audio.onplay = () => {
        if (!finished) opts.onStart?.();
      };
      audio.onended = () => done(true);
      audio.onerror = () => {
        if (finished) return;
        done(false);
        if (getCachedDownloadedNeuralVoices().includes(modelId)) {
          speakInstalled();
        } else {
          opts.onError?.();
          opts.onEnd?.();
        }
      };
      void audio.play().catch(() => {
        if (finished) return;
        done(false);
        if (getCachedDownloadedNeuralVoices().includes(modelId)) {
          speakInstalled();
        } else {
          opts.onError?.();
          opts.onEnd?.();
        }
      });
      return;
    }

    if (getCachedDownloadedNeuralVoices().includes(modelId)) {
      speakInstalled();
    } else {
      opts.onError?.();
      opts.onEnd?.();
    }
    return;
  }

  speak(sampleTextForLang(lang), {
    settings: { voiceURI: uri, rate, pitch, volume, muted: false },
    lang,
    onStart: opts.onStart,
    onEnd: () => opts.onEnd?.(),
  });
}
