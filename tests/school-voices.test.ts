import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  NEURAL_OFFLINE_MODELS,
  canDownloadNeuralVoice,
  downloadNeuralVoice,
  voiceAvailable,
  listVoices,
  neuralModelAllowed,
  voiceAllowed,
} from '../src/engine/speech';
import { schoolDevice, setSchoolDevice } from '../src/schoolDevice';

const personal = NEURAL_OFFLINE_MODELS.filter((m) => m.personalOnly);
const open = NEURAL_OFFLINE_MODELS.filter((m) => !m.personalOnly);

describe('personal-use voices', () => {
  beforeEach(() => setSchoolDevice(false));
  afterEach(() => setSchoolDevice(false));

  it('marks the non-commercial and unclear voices as personal use only', () => {
    expect(personal.map((m) => m.modelId).sort()).toEqual([
      'ar_JO-kareem-medium',
      'en_US-amy-low',
      'en_US-hfc_female-medium',
      'en_US-hfc_male-medium',
      'it_IT-riccardo-x_low',
      'zh_CN-huayan-medium',
    ]);
  });

  it('offers only reviewed downloads and preserves installed personal voices', async () => {
    const uris = (await listVoices()).map((v) => v.uri);
    expect(open).toHaveLength(10);
    for (const m of open) {
      expect(canDownloadNeuralVoice(m.modelId)).toBe(true);
      expect(uris).toContain(m.voiceURI);
    }
    for (const m of personal) {
      expect(uris).not.toContain(m.voiceURI);
      expect(voiceAllowed(m.voiceURI)).toBe(true);
      expect(voiceAvailable(m.voiceURI, [m.modelId])).toBe(true);
      expect(voiceAvailable(m.voiceURI, [])).toBe(false);
      expect(await downloadNeuralVoice(m.modelId)).toBe(false);
      expect(await downloadNeuralVoice(m.voiceURI)).toBe(false);
    }
    expect(await downloadNeuralVoice('en_US-lessac-medium')).toBe(false);
    expect(voiceAvailable('swift:com.apple.voice', [])).toBe(true);
  });

  it('rejects paused downloads in the underlying loader before fetching files', async () => {
    const vits = await import('@diffusionstudio/vits-web');
    for (const m of personal) {
      await expect(vits.download(m.modelId as Parameters<typeof vits.download>[0])).rejects.toThrow('Voice download unavailable');
    }
  });

  it('turns off personal-use voices on a school device', async () => {
    setSchoolDevice(true);
    for (const m of personal) {
      expect(voiceAvailable(m.voiceURI, [m.modelId])).toBe(false);
      expect(neuralModelAllowed(m.modelId)).toBe(false);
      expect(neuralModelAllowed(m.voiceURI)).toBe(false);
      expect(voiceAllowed(m.voiceURI)).toBe(false);
      expect(await downloadNeuralVoice(m.modelId)).toBe(false);
    }
    for (const m of open) expect(neuralModelAllowed(m.modelId)).toBe(true);
    expect(neuralModelAllowed('en_US-lessac-medium')).toBe(false);
    expect(voiceAllowed('bridge:offline-f2')).toBe(true);
    const uris = (await listVoices()).map((v) => v.uri);
    for (const m of personal) expect(uris).not.toContain(m.voiceURI);
    for (const m of open) expect(uris).toContain(m.voiceURI);
  });

  it('remembers a school device across reloads', () => {
    setSchoolDevice(true);
    expect(localStorage.getItem('bridgeaac.school_device')).toBe('1');
    expect(schoolDevice.value).toBe(true);
    setSchoolDevice(false);
    expect(localStorage.getItem('bridgeaac.school_device')).toBeNull();
  });
});
