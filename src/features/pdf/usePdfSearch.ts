import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
export function usePdfSearch(pdf: PDFDocumentProxy | undefined) {
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<number[]>([]);
  const [searching, setSearching] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const generation = useRef(0);
  useEffect(() => {
    const token = ++generation.current;
    queueMicrotask(() => {
      if (token === generation.current) {
        setMatches([]);
        setSearching(Boolean(query.trim() && pdf));
        setProgress(0);
      }
    });
    if (!query.trim() || !pdf) return;
    void (async () => {
      const found: number[] = [];
      for (let index = 0; index < pdf.numPages; index++) {
        if (token !== generation.current) return;
        const page = await pdf.getPage(index + 1);
        const content = await page.getTextContent();
        if (
          content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase())
        )
          found.push(index);
        if (token !== generation.current) return;
        setMatches([...found]);
        setProgress(index + 1);
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
      if (token === generation.current) setSearching(false);
    })().catch((cause: unknown) => {
      if (token === generation.current) {
        setError(cause instanceof Error ? cause.message : 'Search failed.');
        setSearching(false);
      }
    });
    return () => {
      generation.current = token + 1;
    };
  }, [query, pdf]);
  return {
    query,
    setQuery,
    matches,
    searching,
    progress,
    error,
    cancel: () => {
      generation.current++;
      setSearching(false);
    },
  };
}
