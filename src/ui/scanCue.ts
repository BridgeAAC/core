import { getAudioContext } from '../engine/speech';
import { speakText } from '../state';
import { settings } from '../settings';

function beep(high: boolean, volume: number): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = high ? 880 : 520;
    gain.gain.value = 0.12 * volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
    };
  } catch {}
}

export function playScanCue(text: string, item: boolean): void {
  const s = settings.value;
  if (!s.auditoryScanning) return;
  const volume = Math.min(1, Math.max(0.1, s.scanCueVolume));
  if (s.scanCueStyle === 'beep') {
    beep(item, volume);
    return;
  }
  const cue = text.trim();
  if (cue) speakText(cue, { volumeScale: volume });
}
