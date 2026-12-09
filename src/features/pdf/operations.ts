import { degrees, PDFDocument } from 'pdf-lib';
export interface PageRef {
  index: number;
  rotation: number;
}
export type Operation =
  | { kind: 'arrange'; pages: PageRef[] }
  | { kind: 'merge'; extra: ArrayBuffer }
  | { kind: 'split'; at: number };
export async function transformPdf(
  input: ArrayBuffer,
  operation: Operation,
): Promise<Uint8Array[]> {
  const source = await PDFDocument.load(input);
  if (operation.kind === 'merge') {
    const extra = await PDFDocument.load(operation.extra);
    const pages = await source.copyPages(extra, extra.getPageIndices());
    pages.forEach((page) => source.addPage(page));
    return [await source.save()];
  }
  const make = async (refs: PageRef[]) => {
    const output = await PDFDocument.create();
    const copies = await output.copyPages(
      source,
      refs.map((ref) => ref.index),
    );
    copies.forEach((page, index) => {
      page.setRotation(degrees((page.getRotation().angle + refs[index].rotation) % 360));
      output.addPage(page);
    });
    return output.save();
  };
  if (operation.kind === 'split') {
    if (operation.at < 1 || operation.at >= source.getPageCount())
      throw new Error('Choose a page before the final page.');
    const refs = source.getPageIndices().map((index) => ({ index, rotation: 0 }));
    return [await make(refs.slice(0, operation.at)), await make(refs.slice(operation.at))];
  }
  if (!operation.pages.length) throw new Error('A PDF needs at least one page.');
  return [await make(operation.pages)];
}
