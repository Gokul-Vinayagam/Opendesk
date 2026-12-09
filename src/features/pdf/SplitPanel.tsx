import { useState } from 'react';
import type { SplitMode } from './operations';
export default function SplitPanel({
  selected,
  selectedPages,
  pageCount,
  onSplit,
  onCancel,
}: {
  selected: number;
  selectedPages: number[];
  pageCount: number;
  onSplit: (mode: SplitMode) => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<SplitMode['kind']>('at');
  const [size, setSize] = useState('2');
  const [ranges, setRanges] = useState('1-3,5');
  const run = () => {
    if (mode === 'at') onSplit({ kind: 'at', at: selected + 1 });
    if (mode === 'every') onSplit({ kind: 'every', size: Number(size) });
    if (mode === 'ranges') onSplit({ kind: 'ranges', ranges });
    if (mode === 'extract') onSplit({ kind: 'extract', pages: selectedPages });
  };
  return (
    <div className="pdf-split-options">
      <label htmlFor="split-mode">Split mode</label>
      <select
        id="split-mode"
        value={mode}
        onChange={(event) => setMode(event.target.value as SplitMode['kind'])}
      >
        <option value="at">After selected page</option>
        <option value="every">Every N pages</option>
        <option value="ranges">Custom ranges</option>
        <option value="extract">Extract checked pages</option>
      </select>
      {mode === 'every' && (
        <>
          <label htmlFor="split-size">Pages per file</label>
          <input
            id="split-size"
            type="number"
            min="1"
            max={pageCount}
            value={size}
            onChange={(event) => setSize(event.target.value)}
          />
        </>
      )}
      {mode === 'ranges' && (
        <>
          <label htmlFor="split-ranges">Page ranges</label>
          <input
            id="split-ranges"
            value={ranges}
            onChange={(event) => setRanges(event.target.value)}
            placeholder="1-3,5,8-10"
          />
        </>
      )}
      {mode === 'extract' && <span>{selectedPages.length} pages checked</span>}
      <button
        onClick={run}
        disabled={
          (mode === 'at' && selected >= pageCount - 1) ||
          (mode === 'extract' && !selectedPages.length)
        }
      >
        Split PDF
      </button>
      <button className="secondary-button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
