import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

export default function PdfPage({
  pdf,
  pageNumber,
  displayNumber,
  rotation,
  zoom,
  onSelect,
  selected,
  thumbnail = false,
  match,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  displayNumber: number;
  rotation: number;
  zoom: number;
  onSelect: () => void;
  selected: boolean;
  thumbnail?: boolean;
  match?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [ratio, setRatio] = useState(1.414);
  const width = thumbnail
    ? window.innerWidth < 768
      ? 74
      : 92
    : Math.max(
        150,
        Math.min(900, 640 * zoom, window.innerWidth - (window.innerWidth < 768 ? 130 : 280)),
      );
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
        else if (!thumbnail) setVisible(false);
      },
      { rootMargin: thumbnail ? '200px' : '450px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [thumbnail]);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    let task: RenderTask | undefined;
    void Promise.resolve()
      .then(() => pdf.getPage(pageNumber))
      .then(async (page) => {
        if (!active || !canvas.current) return;
        const base = page.getViewport({ scale: 1, rotation: page.rotate + rotation });
        setRatio(base.height / base.width);
        const scale = width / base.width;
        const viewport = page.getViewport({ scale, rotation: page.rotate + rotation });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const node = canvas.current;
        node.width = Math.floor(viewport.width * pixelRatio);
        node.height = Math.floor(viewport.height * pixelRatio);
        node.style.width = `${viewport.width}px`;
        node.style.height = `${viewport.height}px`;
        const context = node.getContext('2d');
        if (!context) return;
        task = page.render({
          canvas: node,
          canvasContext: context,
          viewport,
          transform: [pixelRatio, 0, 0, pixelRatio, 0, 0],
        });
        try {
          await task.promise;
        } catch (error) {
          if (active) console.error(error);
        }
      })
      .catch((error: unknown) => {
        if (active) console.error(error);
      });
    return () => {
      active = false;
      task?.cancel();
    };
  }, [pdf, pageNumber, rotation, width, visible]);
  return (
    <div
      ref={root}
      className={`pdf-page ${thumbnail ? 'thumbnail' : ''} ${selected ? 'selected' : ''} ${match ? 'has-match' : ''}`}
      style={{ width, minHeight: width * ratio }}
      data-page={pageNumber}
    >
      {thumbnail ? (
        <button aria-label={`Go to page ${displayNumber}`} onClick={onSelect}>
          <canvas ref={canvas} aria-hidden="true" />
          <span>{displayNumber}</span>
        </button>
      ) : (
        <>
          <canvas ref={canvas} aria-label={`Page ${displayNumber}`} role="img" />
          <span className="page-number">{displayNumber}</span>
        </>
      )}
    </div>
  );
}
