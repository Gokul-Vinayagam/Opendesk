import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { splitGroups, transformPdf } from '../src/features/pdf/operations';

async function sample(count: number): Promise<ArrayBuffer> {
  const document = await PDFDocument.create();
  for (let i = 0; i < count; i++) document.addPage([400 + i, 600]);
  const bytes = await document.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
const count = async (buffer: Uint8Array) => (await PDFDocument.load(buffer)).getPageCount();
describe('PDF page operations', () => {
  it('reorders, rotates and removes pages without losing retained pages', async () => {
    const [result] = await transformPdf(await sample(3), {
      kind: 'arrange',
      pages: [
        { index: 2, rotation: 90 },
        { index: 0, rotation: 0 },
      ],
    });
    const pdf = await PDFDocument.load(result);
    expect(pdf.getPageCount()).toBe(2);
    expect(pdf.getPage(0).getWidth()).toBe(402);
    expect(pdf.getPage(0).getRotation().angle).toBe(90);
  });
  it('merges and splits valid PDF files', async () => {
    const [merged] = await transformPdf(await sample(2), {
      kind: 'merge',
      extras: [await sample(1)],
    });
    expect(await count(merged)).toBe(3);
    const [first, second] = await transformPdf(
      merged.buffer.slice(merged.byteOffset, merged.byteOffset + merged.byteLength) as ArrayBuffer,
      { kind: 'split', mode: { kind: 'at', at: 2 } },
    );
    expect(await count(first)).toBe(2);
    expect(await count(second)).toBe(1);
  });
});

import { describe as suite } from 'vitest';
suite('split modes', () => {
  it('handles every N pages, custom ranges, and selected pages', () => {
    expect(splitGroups(7, { kind: 'every', size: 3 })).toEqual([[0, 1, 2], [3, 4, 5], [6]]);
    expect(splitGroups(10, { kind: 'ranges', ranges: '1-3,5,8-10' })).toEqual([
      [0, 1, 2],
      [4],
      [7, 8, 9],
    ]);
    expect(splitGroups(8, { kind: 'extract', pages: [4, 1, 4] })).toEqual([[1, 4]]);
    expect(() => splitGroups(3, { kind: 'ranges', ranges: '4-6' })).toThrow(/outside/);
  });
});
