import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { documentUrl } from '../../lib/documentUrl';
import { overwriteFile, putFile, type StoredFile } from '../../lib/storage';
import { runPdfOperation } from './workerClient';
import type { PageRef, SplitMode } from './operations';
export type PdfAction = 'save' | 'copy' | 'download' | 'merge' | 'split';
const baseName = (name: string) =>
  name.replace(/(?:-edited)+\.pdf$/i, '.pdf').replace(/\.pdf$/i, '');
const asBlob = (buffer: ArrayBuffer) => new Blob([buffer], { type: 'application/pdf' });
function download(buffer: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(asBlob(buffer));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
export function usePdfProcessing({
  file,
  pages,
  encrypted,
  onFile,
  onSaved,
  onCopyNavigation,
}: {
  file: StoredFile | undefined;
  pages: PageRef[];
  encrypted: boolean;
  onFile: (file: StoredFile) => void;
  onSaved: () => void;
  onCopyNavigation: () => void;
}) {
  const navigate = useNavigate();
  const abort = useRef<AbortController>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const process = async (action: PdfAction, payload?: File[] | SplitMode): Promise<boolean> => {
    if (!file || busy) return false;
    if (action === 'download' && encrypted) {
      download(await file.blob.arrayBuffer(), file.name);
      return true;
    }
    if (encrypted) {
      setError(
        'This password-protected PDF can be viewed, but page editing is unavailable because the local PDF editor cannot decrypt it. The original is unchanged.',
      );
      return false;
    }
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setError('');
    try {
      const [arranged] = await runPdfOperation(
        await file.blob.arrayBuffer(),
        { kind: 'arrange', pages },
        controller.signal,
      );
      if (action === 'merge' && Array.isArray(payload)) {
        const extras = await Promise.all(payload.map((item) => item.arrayBuffer()));
        const [merged] = await runPdfOperation(
          arranged.slice(0),
          { kind: 'merge', extras },
          controller.signal,
        );
        onFile({ ...file, blob: asBlob(merged), size: merged.byteLength });
      } else if (action === 'split' && payload && !Array.isArray(payload)) {
        const outputs = await runPdfOperation(
          arranged.slice(0),
          { kind: 'split', mode: payload },
          controller.signal,
        );
        outputs.forEach((output, index) =>
          download(output, `${baseName(file.name)}-part-${index + 1}.pdf`),
        );
      } else if (action === 'save') {
        const updated = {
          ...file,
          blob: asBlob(arranged),
          size: arranged.byteLength,
          updatedAt: Date.now(),
        };
        await overwriteFile(updated);
        onFile(updated);
        onSaved();
      } else if (action === 'copy') {
        const copy = {
          ...file,
          id: crypto.randomUUID(),
          name: `${baseName(file.name)}-edited.pdf`,
          blob: asBlob(arranged),
          size: arranged.byteLength,
          updatedAt: Date.now(),
        };
        await putFile(copy);
        onSaved();
        onCopyNavigation();
        navigate(documentUrl('pdf', copy.id));
      } else if (action === 'download') download(arranged, `${baseName(file.name)}-edited.pdf`);
      return true;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      setError(
        /cancel/i.test(message)
          ? 'Operation cancelled.'
          : /range|pages|positive|choose|select/i.test(message)
            ? message
            : 'Could not finish this PDF operation. The source file is unchanged. Check that each PDF is valid and unprotected.',
      );
      return false;
    } finally {
      abort.current = undefined;
      setBusy(false);
    }
  };
  return {
    process,
    busy,
    error,
    rejectEncrypted: () =>
      setError(
        'This password-protected PDF can be viewed, but page editing is unavailable because the local PDF editor cannot decrypt it. The original is unchanged.',
      ),
    cancel: () => abort.current?.abort(),
  };
}
