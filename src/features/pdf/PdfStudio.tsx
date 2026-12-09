import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type PDFDocumentLoadingTask,
} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getFile, putFile, type StoredFile } from '../../lib/storage';
import { runPdfOperation } from './workerClient';
import type { PageRef } from './operations';
import PdfControls from './PdfControls';
import PdfLayout from './PdfLayout';
import { usePdfSearch } from './usePdfSearch';

GlobalWorkerOptions.workerSrc = workerUrl;
const asBlob = (buffer: ArrayBuffer) => new Blob([buffer], { type: 'application/pdf' });
function download(buffer: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(asBlob(buffer));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
export default function PdfStudio() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState<StoredFile>();
  const [documentPdf, setDocumentPdf] = useState<PDFDocumentProxy>();
  const [documentSource, setDocumentSource] = useState<Blob>();
  const [pages, setPages] = useState<PageRef[]>([]);
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(1);
  const {
    query,
    setQuery,
    matches,
    searching,
    progress,
    error: searchError,
    cancel: cancelSearch,
  } = usePdfSearch(documentPdf);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operationAbort = useRef<AbortController>();
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!id) return;
    void getFile(id).then((stored) => {
      if (!stored) {
        navigate('/');
        return;
      }
      setFile(stored);
    });
  }, [id, navigate]);
  useEffect(() => {
    if (!file) return;
    let active = true;
    let task: PDFDocumentLoadingTask | undefined;
    void file.blob
      .arrayBuffer()
      .then((data) => {
        if (!active) return undefined;
        task = getDocument({ data: new Uint8Array(data) });
        return task.promise;
      })
      .then((loaded) => {
        if (!loaded) return;
        if (!active) {
          void task?.destroy();
          return;
        }
        setDocumentPdf(loaded);
        setDocumentSource(file.blob);
        setPages(
          Array.from({ length: loaded.numPages }, (_, index) => index).map((index) => ({
            index,
            rotation: 0,
          })),
        );
        setSelected(0);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not open PDF.');
      });
    return () => {
      active = false;
      if (task) void task.destroy();
    };
  }, [file]);
  const selectPage = (index: number) => {
    setSelected(index);
    view.current
      ?.querySelector(`[data-position="${index}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const move = (direction: -1 | 1) => {
    const target = selected + direction;
    if (target < 0 || target >= pages.length) return;
    setPages((current) => {
      const next = [...current];
      [next[selected], next[target]] = [next[target], next[selected]];
      return next;
    });
    setSelected(target);
  };
  const rotate = () =>
    setPages((current) =>
      current.map((page, index) =>
        index === selected ? { ...page, rotation: (page.rotation + 90) % 360 } : page,
      ),
    );
  const remove = () => {
    if (pages.length <= 1) return;
    setPages((current) => current.filter((_, index) => index !== selected));
    setSelected((current) => Math.max(0, current - 1));
  };
  const process = async (action: 'download' | 'save' | 'split' | 'merge', extra?: ArrayBuffer) => {
    if (!file) return;
    const controller = new AbortController();
    operationAbort.current = controller;
    setBusy(true);
    setError('');
    try {
      const input = await file.blob.arrayBuffer();
      const [arranged] = await runPdfOperation(
        input,
        { kind: 'arrange', pages },
        controller.signal,
      );
      if (action === 'split') {
        const parts = await runPdfOperation(
          arranged.slice(0),
          { kind: 'split', at: selected + 1 },
          controller.signal,
        );
        parts.forEach((part, index) =>
          download(part, `${file.name.replace(/\.pdf$/i, '')}-part-${index + 1}.pdf`),
        );
      } else if (action === 'merge' && extra) {
        const [merged] = await runPdfOperation(
          arranged.slice(0),
          { kind: 'merge', extra },
          controller.signal,
        );
        setFile({ ...file, blob: asBlob(merged), size: merged.byteLength });
      } else if (action === 'save') {
        const copy: StoredFile = {
          ...file,
          id: crypto.randomUUID(),
          name: file.name.replace(/\.pdf$/i, '') + '-edited.pdf',
          blob: asBlob(arranged),
          size: arranged.byteLength,
          updatedAt: Date.now(),
        };
        await putFile(copy);
        navigate(`/pdf/${copy.id}`);
      } else download(arranged, file.name.replace(/\.pdf$/i, '') + '-edited.pdf');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PDF operation failed.');
    } finally {
      operationAbort.current = undefined;
      setBusy(false);
    }
  };
  const merge = (event: ChangeEvent<HTMLInputElement>) => {
    const other = event.target.files?.[0];
    if (other) void other.arrayBuffer().then((bytes) => process('merge', bytes));
    event.target.value = '';
  };
  if (!file || !documentPdf || documentSource !== file.blob)
    return (
      <div className="content" role="status">
        {error || 'Opening PDF…'}
      </div>
    );
  return (
    <div className="pdf-studio">
      <PdfControls
        name={file.name}
        count={pages.length}
        selected={selected}
        zoom={zoom}
        busy={busy}
        error={error || searchError}
        query={query}
        searching={searching}
        progress={progress}
        total={documentPdf.numPages}
        matches={matches.length}
        onBack={() => navigate('/')}
        onZoom={(direction) =>
          setZoom((value) => Math.max(0.5, Math.min(2, +(value + direction * 0.25).toFixed(2))))
        }
        onSave={() => void process('save')}
        onMove={move}
        onRotate={rotate}
        onDelete={remove}
        onMerge={merge}
        onSplit={() => void process('split')}
        onDownload={() => void process('download')}
        onQuery={setQuery}
        onCancelSearch={cancelSearch}
        onFirstResult={() => {
          const index = pages.findIndex((page) => page.index === matches[0]);
          if (index >= 0) selectPage(index);
        }}
        onCancelOperation={() => operationAbort.current?.abort()}
      />
      <PdfLayout
        pdf={documentPdf}
        pages={pages}
        selected={selected}
        zoom={zoom}
        matches={matches}
        view={view}
        onSelect={selectPage}
        onClickPage={setSelected}
      />
    </div>
  );
}
