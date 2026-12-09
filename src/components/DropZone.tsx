import { UploadCloud } from 'lucide-react';
export default function DropZone() {
  return (
    <div className="drop-overlay" role="status">
      <UploadCloud size={38} />
      <strong>Drop files to add them</strong>
    </div>
  );
}
