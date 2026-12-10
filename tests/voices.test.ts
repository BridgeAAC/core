import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  NEURAL_OFFLINE_MODELS,
  isNoveltyVoice,
  pickVoice,
  systemVoiceAllowed,
  neuralVoicePreviewUrl,
  sampleTextForLang,
} from '../src/engine/speech';

const root = resolve(__dirname, '..');
const manifest = readFileSync(resolve(root, 'voices-server/files.tsv'), 'utf8')
  .split('\n')
  .filter((line) => line.trim())
  .map((line) => {
    const [sha, size, path, url] = line.split('\t');
    return { sha, size, path, url };
  });
const hosted = new Set(manifest.map((f) => f.path));

describe('voice server manifest', () => {
  it('pins every file with a size, checksum and https source', () => {
    for (const f of manifest) {
      expect(f.sha).toMatch(/^[0-9a-f]{64}$/);
      expect(f.size).toMatch(/^[1-9][0-9]*$/);
      expect(f.url.startsWith('https://')).toBe(true);
      expect(f.path.startsWith('/')).toBe(false);
      expect(f.path.includes('..')).toBe(false);
    }
    expect(new Set(manifest.map((f) => f.path)).size).toBe(manifest.length);
  });

  it('hosts every voice with its model card', () => {
    for (const m of NEURAL_OFFLINE_MODELS) {
      const model = [...hosted].find((p) => p.endsWith(`/${m.modelId}.onnx`));
      expect(model, m.modelId).toBeDefined();
      const dir = model!.slice(0, model!.lastIndexOf('/'));
      expect(hosted.has(`${dir}/${m.modelId}.onnx.json`), m.modelId).toBe(true);
      expect(hosted.has(`${dir}/MODEL_CARD`), m.modelId).toBe(true);
    }
  });

  it('hosts the speech engine files', () => {
    for (const name of ['ort-wasm-simd.wasm', 'piper_phonemize.wasm', 'piper_phonemize.data']) {
      expect(hosted.has(name), name).toBe(true);
    }
  });

  it('lists every hosted voice in the licenses file', () => {
    const licenses = readFileSync(resolve(root, 'voices-server/LICENSES.md'), 'utf8');
    for (const m of NEURAL_OFFLINE_MODELS) {
      expect(licenses.includes(m.modelId), m.modelId).toBe(true);
    }
  });

  it('ships an MP3 preview clip for every Piper voice', () => {
    for (const m of NEURAL_OFFLINE_MODELS) {
      const clip = resolve(root, `public/voice-previews/${m.modelId}.mp3`);
      expect(existsSync(clip), m.modelId).toBe(true);
      expect(statSync(clip).size, m.modelId).toBeGreaterThan(2000);
      expect(neuralVoicePreviewUrl(m.voiceURI)).toContain(`voice-previews/${m.modelId}.mp3`);
    }
  });
});

describe('voice preview helpers', () => {
  it('picks a sample phrase matching the language', () => {
    expect(sampleTextForLang('es-MX')).toContain('Hola');
    expect(sampleTextForLang('fr-FR')).toContain('Bonjour');
    expect(sampleTextForLang('fil-PH')).toContain('Kumusta');
    expect(sampleTextForLang('en-US')).toContain('Hi!');
  });

  it('filters out novelty voices', () => {
    expect(isNoveltyVoice({ uri: 'x', name: 'Zarvox', lang: 'en-US', local: true, default: false })).toBe(true);
    expect(isNoveltyVoice({ uri: 'y', name: 'Samantha', lang: 'en-US', local: true, default: false })).toBe(false);
  });
});

describe('automatic voice choice', () => {
  const local = { uri: 'samantha', name: 'Samantha', lang: 'en-US', local: true, default: true };
  const online = { uri: 'google-us', name: 'Google US English', lang: 'en-US', local: false, default: false };

  it('skips online system voices unless online speech is on or the voice was chosen', () => {
    expect(systemVoiceAllowed(local, undefined, false)).toBe(true);
    expect(systemVoiceAllowed(online, undefined, false)).toBe(false);
    expect(systemVoiceAllowed(online, undefined, true)).toBe(true);
    expect(systemVoiceAllowed(online, 'google-us', false)).toBe(true);
  });

  it('picks the on-device voice when online voices are filtered out', () => {
    const allowed = [local, online].filter((v) => systemVoiceAllowed(v, undefined, false));
    expect(pickVoice(allowed, undefined, 'en-US')?.uri).toBe('samantha');
  });
});
