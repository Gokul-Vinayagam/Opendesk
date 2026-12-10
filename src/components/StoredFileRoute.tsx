import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getFile, type StoredFile } from '../lib/storage';

interface Result {
  id: string;
  file?: StoredFile;
  failed?: boolean;
}

export default function StoredFileRoute({
  children,
}: {
  children: (file: StoredFile) => ReactNode;
}) {
  const [params] = useSearchParams();
  const id = params.get('id') ?? '';
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    let active = true;
    if (id) {
      void getFile(id).then(
        (file) => {
          if (active) setResult({ id, file });
        },
        () => {
          if (active) setResult({ id, failed: true });
        },
      );
    }
    return () => {
      active = false;
    };
  }, [id]);
  if (id && result?.id !== id)
    return (
      <div className="content" role="status">
        Opening document…
      </div>
    );
  if (!id || !result?.file)
    return (
      <div className="content" role="alert">
        <h1>{result?.failed ? 'Could not open document' : 'Document not found'}</h1>
        <p>
          {result?.failed
            ? 'Local storage could not be read. Reload to try again.'
            : 'This document is not stored in this browser. It may have been deleted or saved on another device.'}
        </p>
        <Link to="/">Back to files</Link>
      </div>
    );
  return children(result.file);
}
