import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { getFile, hasUndoVersion, undoOverwrite, type StoredFile } from '../../lib/storage';
import type { SplitMode } from './operations';
import { usePdfPages } from './usePdfPages';
import { usePdfDocument } from './usePdfDocument';
import { usePdfSearch } from './usePdfSearch';
import { usePdfProcessing } from './usePdfProcessing';
import PdfControls from './PdfControls';
import PdfLayout from './PdfLayout';
import PdfSaveBar from './PdfSaveBar';
import PasswordDialog from './PasswordDialog';
import UnsavedDialog from './UnsavedDialog';
import MergeQueue from './MergeQueue';
import SplitPanel from './SplitPanel';
export default function PdfStudio() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState<StoredFile>();
  const [zoom, setZoom] = useState(1);
  const [dirty, setDirty] = useState(false);
  const [undoAvailable, setUndoAvailable] = useState(false);
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [splitOpen, setSplitOpen] = useState(false);
  const allowNavigation = useRef(false);
  const {
    pdf,
    source,
    error: openError,
    passwordRequest,
    submit,
    cancel: cancelPassword,
    encrypted,
  } = usePdfDocument(file, () => navigate('/'));
  const {
    query,
    setQuery,
    matches,
    searching,
    progress,
    error: searchError,
    cancel: cancelSearch,
  } = usePdfSearch(pdf);
  const {
    pages,
    selected,
    checked,
    view,
    setSelected,
    selectPage,
    toggleCheck,
    move,
    rotate,
    remove,
  } = usePdfPages(pdf, () => setDirty(true));
  const {
    process,
    busy,
    error,
    rejectEncrypted,
    cancel: cancelOperation,
  } = usePdfProcessing({
    file,
    pages,
    encrypted: encrypted.current,
    onFile: setFile,
    onSaved: () => setDirty(false),
    onCopyNavigation: () => {
      allowNavigation.current = true;
    },
  });
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !allowNavigation.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    allowNavigation.current = false;
    if (!id) return;
    void getFile(id).then((stored) => {
      if (stored) setFile(stored);
      else navigate('/');
    });
    void hasUndoVersion(id).then(setUndoAvailable);
  }, [id, navigate]);
  const merge = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length) setMergeFiles(files);
    event.target.value = '';
  };
  const confirmMerge = async () => {
    const succeeded = await process('merge', mergeFiles);
    if (succeeded) {
      setDirty(true);
      setMergeFiles([]);
    }
  };
  const save = async () => {
    const succeeded = await process('save');
    if (succeeded) setUndoAvailable(true);
    return succeeded;
  };
  const undo = async () => {
    if (!file) return;
    const previous = await undoOverwrite(file.id);
    if (previous) {
      setFile(previous);
      setUndoAvailable(false);
      setDirty(false);
    }
  };
  const split = (mode: SplitMode) => {
    void process('split', mode);
    setSplitOpen(false);
  };
  const leaveWithSave = () => {
    void save().then((succeeded) => {
      if (succeeded && blocker.state === 'blocked') blocker.proceed();
    });
  };
  if (passwordRequest)
    return (
      <PasswordDialog
        key={passwordRequest.attempt}
        incorrect={passwordRequest.incorrect}
        onSubmit={submit}
        onCancel={cancelPassword}
      />
    );
  if (!file || !pdf || source !== file.blob)
    return (
      <div className="content" role="status">
        {openError ? (
          <div className="pdf-empty-error" role="alert">
            <h2>Could not open PDF</h2>
            <p>{openError}</p>
            <button className="primary-button" onClick={() => navigate('/')}>
              Back to files
            </button>
          </div>
        ) : (
          'Opening PDF…'
        )}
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
        total={pdf.numPages}
        matches={matches.length}
        onBack={() => navigate('/')}
        onZoom={(direction) =>
          setZoom((value) => Math.max(0.5, Math.min(2, +(value + direction * 0.25).toFixed(2))))
        }
        onSave={() => {
          void process('copy');
        }}
        onMove={(direction) => (encrypted.current ? rejectEncrypted() : move(direction))}
        onRotate={() => (encrypted.current ? rejectEncrypted() : rotate())}
        onDelete={() => (encrypted.current ? rejectEncrypted() : remove())}
        onMerge={merge}
        onSplit={() => setSplitOpen((open) => !open)}
        onDownload={() => {
          void process('download');
        }}
        onQuery={setQuery}
        onCancelSearch={cancelSearch}
        onFirstResult={() => {
          const index = pages.findIndex((page) => page.index === matches[0]);
          if (index >= 0) selectPage(index);
        }}
        onCancelOperation={cancelOperation}
      />
      <PdfSaveBar
        dirty={dirty}
        undoAvailable={undoAvailable}
        busy={busy}
        onSave={() => {
          void save();
        }}
        onUndo={() => {
          void undo();
        }}
      />
      {splitOpen && (
        <SplitPanel
          selected={selected}
          selectedPages={pages
            .map((page, index) => (checked.has(page.index) ? index : -1))
            .filter((index) => index >= 0)}
          pageCount={pages.length}
          onSplit={split}
          onCancel={() => setSplitOpen(false)}
        />
      )}
      <PdfLayout
        pdf={pdf}
        pages={pages}
        selected={selected}
        zoom={zoom}
        matches={matches}
        checkedPages={checked}
        onToggleCheck={toggleCheck}
        view={view}
        onSelect={selectPage}
        onClickPage={setSelected}
      />
      {mergeFiles.length > 0 && (
        <MergeQueue
          files={mergeFiles}
          busy={busy}
          error={error}
          onChange={setMergeFiles}
          onConfirm={() => {
            void confirmMerge();
          }}
          onCancel={() => setMergeFiles([])}
        />
      )}
      {blocker.state === 'blocked' && (
        <UnsavedDialog
          busy={busy}
          onSave={leaveWithSave}
          onDiscard={() => {
            setDirty(false);
            blocker.proceed();
          }}
          onCancel={() => blocker.reset()}
        />
      )}
    </div>
  );
}
