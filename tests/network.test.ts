import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(__dirname, '..');
const doc = readFileSync(join(root, 'docs/network.md'), 'utf8');
const documented = new Set([...doc.matchAll(/`([^`\s]+)`/g)].map((m) => m[1].toLowerCase()));

const sources = [
  'src',
  'electron',
  'functions',
  'worker',
  'Sources/BridgeAAC',
  'scripts/patch-deps.mjs',
  'index.html',
  'node_modules/@diffusionstudio/vits-web/dist',
];

function files(path: string): string[] {
  const full = join(root, path);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return [full];
  return readdirSync(full).flatMap((name) => files(join(path, name)));
}

function hostsIn(text: string, bare: boolean): string[] {
  const hosts = [...text.matchAll(/\bhttps?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)].map((m) => m[1].toLowerCase());
  if (bare) {
    for (const m of text.matchAll(/[`'"]([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|co|io|dev))\//gi)) hosts.push(m[1].toLowerCase());
  }
  return hosts;
}

const codeFiles = sources
  .flatMap(files)
  .filter((f) => /\.(ts|tsx|js|mjs|cjs|swift|html)$/.test(f) && !f.includes('/locales/') && !f.includes('/Resources/WebBundle/'));

const found = new Map<string, string>();
for (const f of codeFiles) {
  const bare = f.includes('vits-web') || f.endsWith('patch-deps.mjs');
  for (const host of hostsIn(readFileSync(f, 'utf8'), bare)) {
    if (!found.has(host)) found.set(host, f.slice(root.length + 1));
  }
}

const GOOGLE_SPEECH_HOST = 'translate.googleapis.com';

describe('network inventory', () => {
  it('scans the app, desktop, server functions and speech engine', () => {
    expect(codeFiles.length).toBeGreaterThan(50);
    expect(found.has('voices.bridgeaac.org')).toBe(true);
    expect(found.has('raw.githubusercontent.com')).toBe(true);
  });

  it('documents every address the code can contact in docs/network.md', () => {
    const missing = [...found].filter(([host]) => !documented.has(host)).map(([host, file]) => `${host} (${file})`);
    expect(missing, 'Add these to docs/network.md').toEqual([]);
  });

  it('never sends online speech from the device straight to Google', () => {
    const offenders = codeFiles
      .filter((f) => f.includes('/src/'))
      .filter((f) => readFileSync(f, 'utf8').toLowerCase().split(/[^a-z0-9.-]+/).some((word) => word === GOOGLE_SPEECH_HOST));
    expect(offenders).toEqual([]);
  });

  it('only contacts outside servers over https', () => {
    const insecure = codeFiles
      .filter((f) => f.includes('/src/') || f.includes('/electron/') || f.includes('/functions/'))
      .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/['"`]http:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)].map((m) => m[1]))
      .filter((host) => host !== 'www.w3.org');
    expect(insecure).toEqual([]);
  });
});
