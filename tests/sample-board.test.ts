import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { importAnyFile } from '../src/io/detect';

describe('sample board for App Review', () => {
  it('imports the published sample board', async () => {
    const bytes = new Uint8Array(readFileSync(resolve(__dirname, '../public/samples/snack-time.obf')));
    const result = await importAnyFile({ name: 'snack-time.obf', bytes });
    const page = result.vocab.pages[0];
    expect(page.name).toBe('Snack Time (sample)');
    expect(page.buttons.map((b) => b.label)).toContain('crackers');
    expect(page.buttons).toHaveLength(12);
  });
});
