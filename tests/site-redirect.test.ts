import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

const source = readFileSync(resolve(__dirname, '../site/go.js'), 'utf8');

function store(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

function run(opts: { path?: string; search?: string; local?: Record<string, string>; session?: Record<string, string>; standalone?: boolean; displayMode?: string }) {
  let target: string | null = null;
  const ctx = {
    location: {
      pathname: opts.path ?? '/',
      search: opts.search ?? '',
      hash: '',
      replace: (u: string) => {
        target = u;
      },
    },
    navigator: { standalone: opts.standalone },
    window: { matchMedia: (q: string) => ({ matches: !!opts.displayMode && q.includes(opts.displayMode) }) },
    localStorage: store(opts.local),
    sessionStorage: store(opts.session),
    document: { documentElement: { style: {} as Record<string, string> } },
  };
  vm.runInNewContext(source, ctx);
  return { target };
}

describe('bridgeaac.org redirect to the app', () => {
  it('shows the website to new visitors', () => {
    expect(run({}).target).toBeNull();
  });

  it('shows the website in a browser even after the app was used', () => {
    expect(run({ local: { 'bridgeaac.settings.v2': '{}' }, search: '?x=1' }).target).toBeNull();
  });

  it('shows the website in a full-screen browser window', () => {
    expect(run({ local: { 'bridgeaac.settings.v2': '{}' }, displayMode: 'fullscreen' }).target).toBeNull();
  });

  it('opens the app from an iPhone or iPad home screen', () => {
    expect(run({ standalone: true, search: '?x=1' }).target).toBe('/app/?x=1');
  });

  it('opens the app from an installed app window', () => {
    expect(run({ displayMode: 'standalone' }).target).toBe('/app/');
    expect(run({ displayMode: 'window-controls-overlay' }).target).toBe('/app/');
  });

  it('shows the website for /?home, even in the installed app', () => {
    expect(run({ standalone: true, search: '?home' }).target).toBeNull();
  });

  it('never redirects from other website pages', () => {
    expect(run({ path: '/about/', standalone: true }).target).toBeNull();
  });
});
