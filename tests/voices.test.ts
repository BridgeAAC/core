import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NEURAL_OFFLINE_MODELS, BUILTIN_VOICES } from '../src/engine/speech';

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

  it('hosts every offered voice with its model card', () => {
    const offered = NEURAL_OFFLINE_MODELS.filter((m) => !m.retired);
    expect(offered.length).toBeGreaterThan(0);
    for (const m of offered) {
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

  it('never hosts or offers a retired voice', () => {
    const retired = NEURAL_OFFLINE_MODELS.filter((m) => m.retired);
    expect(retired.length).toBeGreaterThan(0);
    for (const m of retired) {
      expect([...hosted].some((p) => p.includes(m.modelId)), m.modelId).toBe(false);
      expect(JSON.stringify(BUILTIN_VOICES).includes(m.modelId), m.modelId).toBe(false);
    }
  });

  it('lists every hosted voice in the licenses file', () => {
    const licenses = readFileSync(resolve(root, 'voices-server/LICENSES.md'), 'utf8');
    for (const m of NEURAL_OFFLINE_MODELS.filter((x) => !x.retired)) {
      expect(licenses.includes(m.modelId), m.modelId).toBe(true);
    }
  });
});
