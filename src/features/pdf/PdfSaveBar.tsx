export default function PdfSaveBar({
  dirty,
  undoAvailable,
  busy,
  onSave,
  onUndo,
}: {
  dirty: boolean;
  undoAvailable: boolean;
  busy: boolean;
  onSave: () => void;
  onUndo: () => void;
}) {
  if (!dirty && !undoAvailable) return null;
  return (
    <div className="pdf-split-options">
      {dirty && (
        <>
          <span className="pdf-unsaved" role="status">
            Unsaved changes
          </span>
          <button onClick={onSave} disabled={busy}>
            Save original
          </button>
        </>
      )}
      {undoAvailable && !dirty && (
        <button onClick={onUndo} disabled={busy}>
          Undo last save
        </button>
      )}
    </div>
  );
}
