import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { documentUrl, type DocumentKind } from '../lib/documentUrl';

export default function LegacyDocumentRoute({ kind }: { kind: DocumentKind }) {
  const { id = '' } = useParams();
  useEffect(() => {
    // Request the real static entry page, rather than retaining a 404 document via pushState.
    window.location.replace(`${import.meta.env.BASE_URL}${documentUrl(kind, id).slice(1)}`);
  }, [id, kind]);
  return (
    <div className="content" role="status">
      Opening the updated document link…
    </div>
  );
}
