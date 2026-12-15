import { h, render } from 'preact';
import { createStarterVocabulary } from '../src/data/starter';
import { describe, expect, it, vi } from 'vitest';
import { ButtonPicture, safeImageSrc } from '../src/ui/ButtonPicture';

describe('button picture addresses', () => {
  it('keeps picture addresses and drops anything that could run code', () => {
    expect(safeImageSrc('https://example.org/a.png')).toBe('https://example.org/a.png');
    expect(safeImageSrc('blob:https://bridgeaac.org/1234')).toBe('blob:https://bridgeaac.org/1234');
    expect(safeImageSrc('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    expect(safeImageSrc('/symbols/apple.png')).toMatch(/\/symbols\/apple\.png$/);
    expect(safeImageSrc('javascript:alert(1)')).toBeUndefined();
    expect(safeImageSrc(' JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(safeImageSrc('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(safeImageSrc('vbscript:x')).toBeUndefined();
    expect(safeImageSrc(undefined)).toBeUndefined();
  });
});

describe('bundled pictograms', () => {
  it.each([
    ['svg:pronoun-i', 'I <b>me</b>'],
    ['url:javascript:void(0)', 'I'],
  ] as const)('renders %s as an isolated image and preserves its label', (image, alt) => {
    const root = document.createElement('div');
    try {
      render(h(ButtonPicture, { image, alt }), root);
      expect(root.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(alt);
      expect(root.querySelector('svg, b')).toBeNull();
      const src = root.querySelector('img')?.src ?? '';
      expect(src).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
    } finally {
      render(null, root);
    }
  });
});

describe('Core 50 on iOS', () => {
  it('renders bundled Mulberry symbols after saving and reopening a board', () => {
    const root = document.createElement('div');
    const base = new URL('bridgeaac://app/index.html');
    vi.stubGlobal('location', base);
    try {
      const starter = createStarterVocabulary('en', 50).vocab;
      const saved = JSON.parse(JSON.stringify(starter)) as typeof starter;
      for (const page of saved.pages) {
        render(h('div', {}, page.buttons.map((b) => h(ButtonPicture, { image: b.image, alt: b.label }))), root);
        const images = root.querySelectorAll('img');
        expect(images.length, page.id).toBe(page.buttons.length);
        page.buttons.forEach((b, i) => {
          const src = images[i].getAttribute('src')!;
          expect(decodeURIComponent(new URL(src, base).href)).toBe('bridgeaac://app/mulberry/' + b.image!.slice(9) + '.svg');
        });
      }
      expect(safeImageSrc('bridgeaac://app/__piper_cache__/__list__.json')).toBeUndefined();
      expect(safeImageSrc('bridgeaac://app/mulberry/left.svg')).toBeUndefined();
      expect(safeImageSrc('bridgeaac://other/mulberry/left.svg')).toBeUndefined();
    } finally {
      render(null, root);
      vi.unstubAllGlobals();
    }
  });
});
