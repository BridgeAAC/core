import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  NEURAL_OFFLINE_MODELS,
  downloadNeuralVoice,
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

  it('offers every voice on a personal device', async () => {
    for (const m of NEURAL_OFFLINE_MODELS) expect(neuralModelAllowed(m.modelId)).toBe(true);
    const uris = (await listVoices()).map((v) => v.uri);
    for (const m of NEURAL_OFFLINE_MODELS) expect(uris).toContain(m.voiceURI);
  });

  it('turns off personal-use voices on a school device', async () => {
    setSchoolDevice(true);
    for (const m of personal) {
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
