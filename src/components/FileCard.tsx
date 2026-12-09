import { ArrowDownToLine, FileText, Star, Trash2 } from 'lucide-react';
import { downloadFile, type StoredFile } from '../lib/storage';
import { dateLabel, editable, fileSize } from '../lib/fileFormat';

export default function FileCard({
  file,
  onOpen,
  onStar,
  onDelete,
}: {
  file: StoredFile;
  onOpen: () => void;
  onStar: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="file-row">
      <button className="file-name" onClick={onOpen}>
        <span className="file-icon">
          <FileText size={21} />
        </span>
        <span className="file-title">
          <strong>{file.name}</strong>
          <small>{editable(file) ? 'Text document' : file.type || 'File'}</small>
        </span>
      </button>
      <span className="file-date">{dateLabel(file.updatedAt)}</span>
      <span className="file-size">{fileSize(file.size)}</span>
      <div className="file-actions">
        <button
          className={`icon-button ${file.starred ? 'is-starred' : ''}`}
          onClick={onStar}
          aria-label={file.starred ? `Unstar ${file.name}` : `Star ${file.name}`}
          title={file.starred ? 'Remove star' : 'Star'}
        >
          <Star size={17} fill={file.starred ? 'currentColor' : 'none'} />
        </button>
        <button
          className="icon-button"
          onClick={() => downloadFile(file)}
          aria-label={`Download ${file.name}`}
          title="Download"
        >
          <ArrowDownToLine size={17} />
        </button>
        <button
          className="icon-button"
          onClick={onDelete}
          aria-label={`Delete ${file.name}`}
          title="Delete"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  );
}
