import { signal } from '@preact/signals';

const KEY = 'bridgeaac.school_device';

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export const schoolDevice = signal<boolean>(read());

export function setSchoolDevice(on: boolean): void {
  schoolDevice.value = on;
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {}
}
