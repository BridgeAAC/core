import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, BASICS_HIDDEN, cleanHiddenTools, toolShown } from '../src/toolbar';
import { DEFAULT_SETTINGS, sanitizeImportedSettings } from '../src/settings';

const base = { hiddenTools: [] as string[], speakOnTapWindow: true };

describe('toolbar visibility', () => {
  it('shows every tool by default', () => {
    for (const id of ALL_TOOLS) expect(toolShown(DEFAULT_SETTINGS, id)).toBe(true);
  });

  it('hides tools in the list', () => {
    const s = { ...base, hiddenTools: ['find', 'save', 'predictions'] };
    expect(toolShown(s, 'find')).toBe(false);
    expect(toolShown(s, 'save')).toBe(false);
    expect(toolShown(s, 'predictions')).toBe(false);
    expect(toolShown(s, 'home')).toBe(true);
  });

  it('keeps Edit while editing so you can always get out', () => {
    const s = { ...base, hiddenTools: ['edit'] };
    expect(toolShown(s, 'edit')).toBe(false);
    expect(toolShown(s, 'edit', { editing: true })).toBe(true);
  });

  it('keeps Speak unless tapping the message bar speaks', () => {
    expect(toolShown({ hiddenTools: ['speak'], speakOnTapWindow: true }, 'speak')).toBe(false);
    expect(toolShown({ hiddenTools: ['speak'], speakOnTapWindow: false }, 'speak')).toBe(true);
  });

  it('copes with a missing list', () => {
    expect(toolShown({ speakOnTapWindow: true } as typeof base, 'home')).toBe(true);
  });
});

describe('cleanHiddenTools', () => {
  it('drops unknown ids, settings and duplicates', () => {
    expect(cleanHiddenTools(['home', 'settings', 'nope', 'home', 'show'])).toEqual(['home', 'show']);
  });

  it('basics preset only uses known tools and keeps the essentials', () => {
    expect(cleanHiddenTools(BASICS_HIDDEN)).toEqual([...BASICS_HIDDEN]);
    for (const id of ['home', 'back', 'speak', 'word', 'clear', 'edit', 'keyboard', 'phrases'] as const) {
      expect(BASICS_HIDDEN).not.toContain(id);
    }
  });

  it('every tool fits through settings import', () => {
    const out = sanitizeImportedSettings({ hiddenTools: [...ALL_TOOLS] });
    expect(out.hiddenTools).toEqual([...ALL_TOOLS]);
  });
});
