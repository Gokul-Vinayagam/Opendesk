import type { RefObject } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PageRef } from './operations';
import PdfPage from './PdfPage';
export default function PdfLayout({
  pdf,
  pages,
  selected,
  zoom,
  matches,
  view,
  onSelect,
  onClickPage,
}: {
  pdf: PDFDocumentProxy;
  pages: PageRef[];
  selected: number;
  zoom: number;
  matches: number[];
  view: RefObject<HTMLDivElement>;
  onSelect: (index: number) => void;
  onClickPage: (index: number) => void;
}) {
  return (
    <div className="pdf-layout">
      <aside className="pdf-thumbnails" aria-label="Page thumbnails">
        {pages.map((page, index) => (
          <PdfPage
            key={`thumb-${page.index}-${index}`}
            pdf={pdf}
            pageNumber={page.index + 1}
            displayNumber={index + 1}
            rotation={page.rotation}
            zoom={zoom}
            selected={selected === index}
            onSelect={() => onSelect(index)}
            thumbnail
            match={matches.includes(page.index)}
          />
        ))}
      </aside>
      <div className="pdf-viewport" ref={view}>
        {pages.map((page, index) => (
          <div
            key={`page-${page.index}-${index}`}
            data-position={index}
            onClick={() => onClickPage(index)}
          >
            <PdfPage
              pdf={pdf}
              pageNumber={page.index + 1}
              displayNumber={index + 1}
              rotation={page.rotation}
              zoom={zoom}
              selected={selected === index}
              onSelect={() => onSelect(index)}
              match={matches.includes(page.index)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
