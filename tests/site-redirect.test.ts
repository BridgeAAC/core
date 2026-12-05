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
  const session = store(opts.session);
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
    sessionStorage: session,
    document: { documentElement: { style: {} as Record<string, string> } },
  };
  vm.runInNewContext(source, ctx);
  return { target, siteFlag: session.getItem('bridgeaac-site') };
}

describe('bridgeaac.org redirect to the app', () => {
  it('shows the website to new visitors', () => {
    expect(run({}).target).toBeNull();
  });

  it('opens the app for someone who already used it', () => {
    expect(run({ local: { 'bridgeaac.settings': '{}' }, search: '?x=1' }).target).toBe('/app/?x=1');
  });

  it('opens the app from an iPhone or iPad home screen', () => {
    expect(run({ standalone: true }).target).toBe('/app/');
  });

  it('opens the app from an installed app window', () => {
    expect(run({ displayMode: 'standalone' }).target).toBe('/app/');
  });

  it('keeps showing the website once someone is browsing it', () => {
    expect(run({ local: { 'bridgeaac.settings': '{}' }, session: { 'bridgeaac-site': '1' } }).target).toBeNull();
  });

  it('shows the website for /?home', () => {
    expect(run({ local: { 'bridgeaac.settings': '{}' }, search: '?home' }).target).toBeNull();
  });

  it('never redirects from other website pages', () => {
    const r = run({ path: '/about/', local: { 'bridgeaac.settings': '{}' }, standalone: true });
    expect(r.target).toBeNull();
    expect(r.siteFlag).toBe('1');
  });

  it('ignores storage from other sites', () => {
    expect(run({ local: { theme: 'dark' } }).target).toBeNull();
  });
});
