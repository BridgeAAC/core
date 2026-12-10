import { beforeEach, describe, expect, it } from 'vitest';
import {
  BOARD_SETUP_KEYS,
  boardSetupFor,
  cleanBoardSetups,
  forgetBoardSetup,
  loadBoardSetups,
  mergeBoardSetups,
  rememberBoardSetup,
  setupFromSettings,
} from '../src/boardSetup';
import { DEFAULT_SETTINGS, type Settings } from '../src/settings';
import { boostWav } from '../src/engine/speech';

const make = (patch: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...patch });

describe('board setups', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the person-specific settings and leaves device settings alone', () => {
    const setup = setupFromSettings(make({ layout: 'tabs', voiceURI: 'v1', volume: 0.6, pin: 'secret', uiLanguage: 'es', onlineSpeech: true }));
    expect(setup).toMatchObject({ layout: 'tabs', voiceURI: 'v1', volume: 0.6 });
    for (const k of ['pin', 'uiLanguage', 'onlineSpeech', 'onboarded', 'boardSetups', 'usageLog', 'pronunciations', 'muted']) {
      expect(BOARD_SETUP_KEYS as readonly string[]).not.toContain(k);
      expect(setup).not.toHaveProperty(k);
    }
  });

  it('remembers each board separately and forgets a deleted one', () => {
    rememberBoardSetup('a', make({ layout: 'tabs', access: 'scan', hiddenTools: ['vocab'] }));
    rememberBoardSetup('b', make({ layout: 'focus', rate: 0.8 }));
    expect(boardSetupFor('a')).toMatchObject({ layout: 'tabs', access: 'scan', hiddenTools: ['vocab'] });
    expect(boardSetupFor('b')).toMatchObject({ layout: 'focus', rate: 0.8 });
    forgetBoardSetup('a');
    expect(boardSetupFor('a')).toBeNull();
    expect(boardSetupFor('b')).not.toBeNull();
  });

  it('drops bad values from stored or imported setups', () => {
    const clean = cleanBoardSetups({
      a: { layout: 'nope', voiceURI: 'v', volume: 'loud', pin: '1234', onlineSpeech: true },
      __proto__: { layout: 'tabs' },
      b: 'junk',
    });
    expect(clean).toEqual({ a: { voiceURI: 'v' } });
    localStorage.setItem('bridgeaac.boardSetups.v1', '{not json');
    expect(loadBoardSetups()).toEqual({});
  });

  it('merges backups without overwriting this device, and replaces when asked', () => {
    rememberBoardSetup('a', make({ layout: 'tabs' }));
    mergeBoardSetups({ a: { layout: 'rail' }, c: { layout: 'strip' } }, false);
    expect(boardSetupFor('a')?.layout).toBe('tabs');
    expect(boardSetupFor('c')?.layout).toBe('strip');
    mergeBoardSetups({ a: { layout: 'rail' } }, true);
    expect(boardSetupFor('a')?.layout).toBe('rail');
    expect(boardSetupFor('c')).toBeNull();
  });
});

function wav(samples: number[]): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 22050, true);
  v.setUint32(28, 44100, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.round(s * 32767), true));
  return buf;
}

function samplesOf(buf: ArrayBuffer): number[] {
  const v = new DataView(buf);
  return Array.from({ length: (buf.byteLength - 44) / 2 }, (_, i) => v.getInt16(44 + i * 2, true) / 32768);
}

const rms = (xs: number[]) => Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / xs.length);

describe('extra-loud speech', () => {
  it('makes quiet speech much louder without clipping', () => {
    const quiet = Array.from({ length: 2000 }, (_, i) => 0.2 * Math.sin(i / 7) * (i % 400 < 200 ? 1 : 0.3));
    const out = boostWav(wav(quiet))!;
    expect(out.byteLength).toBe(44 + quiet.length * 2);
    const loud = samplesOf(out);
    expect(rms(loud)).toBeGreaterThan(rms(quiet) * 4);
    expect(Math.max(...loud.map(Math.abs))).toBeLessThanOrEqual(0.98);
    expect(Math.sign(loud[30])).toBe(Math.sign(quiet[30]));
  });

  it('leaves silence and files it does not understand alone', () => {
    expect(boostWav(wav(new Array(500).fill(0)))).toBeNull();
    expect(boostWav(new ArrayBuffer(10))).toBeNull();
    expect(boostWav(new TextEncoder().encode('ID3'.padEnd(200, 'x')).buffer)).toBeNull();
  });
});
