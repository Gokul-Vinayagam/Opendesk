import { useEffect, useRef } from 'react';
export default function MergeQueue({
  files,
  busy,
  error,
  onChange,
  onConfirm,
  onCancel,
}: {
  files: File[];
  busy: boolean;
  error: string;
  onChange: (files: File[]) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancel.current?.focus();
  }, []);
  const dragged = useRef<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length || from === to) return;
    const reordered = [...files];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    onChange(reordered);
  };
  return (
    <div className="dialog-backdrop">
      <section
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="merge-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onCancel();
          if (event.key !== 'Tab') return;
          const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
          );
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (!first) {
            event.preventDefault();
            return;
          }
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <h2 id="merge-title">Merge PDFs</h2>
        <p>Files are appended in this order. Drag to reorder or use the arrow buttons.</p>
        <div className="pdf-merge-list">
          {files.map((file, index) => (
            <div
              className="pdf-merge-row"
              key={`${file.name}-${index}`}
              draggable={!busy}
              onDragStart={(event) => {
                dragged.current = index;
                event.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged.current !== null) move(dragged.current, index);
                dragged.current = null;
              }}
            >
              <span>
                {index + 1}. {file.name}
              </span>
              <button
                aria-label={`Move ${file.name} up`}
                disabled={busy || index === 0}
                onClick={() => move(index, index - 1)}
              >
                ↑
              </button>
              <button
                aria-label={`Move ${file.name} down`}
                disabled={busy || index === files.length - 1}
                onClick={() => move(index, index + 1)}
              >
                ↓
              </button>
            </div>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        {busy && <p role="status">Merging PDFs…</p>}
        <div className="dialog-actions">
          <button ref={cancel} className="secondary-button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className="primary-button" onClick={onConfirm} disabled={busy || !files.length}>
            Merge {files.length} PDFs
          </button>
        </div>
      </section>
    </div>
  );
}
