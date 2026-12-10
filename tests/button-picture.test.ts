import { describe, expect, it } from 'vitest';
import { safeImageSrc } from '../src/ui/ButtonPicture';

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
