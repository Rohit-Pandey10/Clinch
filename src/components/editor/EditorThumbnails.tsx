import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  Copy,
  Trash2,
  FilePlus2,
  Files,
  GripVertical,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { EditorPageState } from '../../services/pdf/editorTypes';

interface EditorThumbnailsProps {
  pages: EditorPageState[];
  activePageId: string;
  pdfDocs: PDFDocumentProxy[];
  annotationCounts: Record<string, number>;
  onSelectPage: (pageId: string) => void;
  onRotatePage: (pageId: string) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onInsertBlankAfter: (pageId: string) => void;
  onReorderPages: (fromIdx: number, toIdx: number) => void;
  onAddBlankAtEnd: () => void;
  onInsertPdfFile: () => void;
}

const ThumbnailCanvas: React.FC<{
  page: EditorPageState;
  pdfDoc?: PDFDocumentProxy;
}> = ({ page, pdfDoc }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const targetW = 132;
    const isPerp = page.rotationDelta === 90 || page.rotationDelta === 270;
    const vw = isPerp ? page.baseHeight : page.baseWidth;
    const vh = isPerp ? page.baseWidth : page.baseHeight;
    const aspect = vh / Math.max(1, vw);
    const targetH = Math.max(60, Math.min(200, Math.round(targetW * aspect)));

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = targetW * dpr;
    canvas.height = targetH * dpr;
    canvas.style.width = `${targetW}px`;
    canvas.style.height = `${targetH}px`;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (page.kind === 'blank' || !pdfDoc) {
      return;
    }

    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    pdfDoc
      .getPage(page.sourcePageIndex + 1)
      .then((pdfPage) => {
        if (cancelled) return;
        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const totalRot = (baseViewport.rotation + page.rotationDelta) % 360;
        const rotViewport = pdfPage.getViewport({ scale: 1, rotation: totalRot });
        const scale = Math.min(canvas.width / rotViewport.width, canvas.height / rotViewport.height);
        const vp = pdfPage.getViewport({ scale, rotation: totalRot });
        renderTask = pdfPage.render({
          canvasContext: ctx,
          viewport: vp,
        });
        return renderTask.promise;
      })
      .catch(() => {
        // Ignore cancelled render errors
      });

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // noop
      }
    };
  }, [page.kind, page.sourcePageIndex, page.rotationDelta, page.baseWidth, page.baseHeight, pdfDoc]);

  return (
    <canvas
      ref={canvasRef}
      className="block rounded-[3px] border border-[var(--border)] bg-white shadow-subtle mx-auto"
    />
  );
};

export const EditorThumbnails: React.FC<EditorThumbnailsProps> = ({
  pages,
  activePageId,
  pdfDocs,
  annotationCounts,
  onSelectPage,
  onRotatePage,
  onDuplicatePage,
  onDeletePage,
  onInsertBlankAfter,
  onReorderPages,
  onAddBlankAtEnd,
  onInsertPdfFile,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);

  return (
    <aside
      aria-label="Document pages"
      className="w-[188px] shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border)] flex flex-col min-h-0"
    >
      <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
          Pages
        </span>
        <span className="font-mono text-xs text-[var(--text-3)] tabular-nums">
          {pages.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
        {pages.map((page, idx) => {
          const isActive = page.id === activePageId;
          const count = annotationCounts[page.id] || 0;
          const doc = page.sourceDocIndex >= 0 ? pdfDocs[page.sourceDocIndex] : undefined;

          return (
            <div
              key={page.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== idx) {
                  setDropIdx(idx);
                }
              }}
              onDragLeave={() => {
                if (dropIdx === idx) setDropIdx(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== idx) {
                  onReorderPages(dragIdx, idx);
                }
                setDragIdx(null);
                setDropIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDropIdx(null);
              }}
              onClick={() => onSelectPage(page.id)}
              className={`group relative rounded-card p-2 cursor-pointer transition-colors border ${
                isActive
                  ? 'border-[var(--primary)] bg-[var(--bg-card)]'
                  : dropIdx === idx
                  ? 'border-[var(--accent)] border-dashed bg-[var(--bg-hover)]'
                  : 'border-transparent hover:bg-[var(--bg-hover)]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <div className="flex items-center gap-1 text-[var(--text-2)]">
                  <GripVertical className="w-3 h-3 opacity-40 group-hover:opacity-100 cursor-grab shrink-0" />
                  <span className="font-mono text-xs tabular-nums font-medium">
                    {idx + 1}
                  </span>
                </div>
                {count > 0 && (
                  <span
                    className="font-mono text-xs px-1 rounded bg-[var(--bg-inset)] text-[var(--text-2)] tabular-nums"
                    title={`${count} edit${count === 1 ? '' : 's'} on this page`}
                  >
                    {count}
                  </span>
                )}
              </div>

              <ThumbnailCanvas page={page} pdfDoc={doc} />

              {/* Quick page actions */}
              <div
                className="mt-1.5 flex items-center justify-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onRotatePage(page.id)}
                  title="Rotate 90°"
                  aria-label={`Rotate page ${idx + 1}`}
                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicatePage(page.id)}
                  title="Duplicate page"
                  aria-label={`Duplicate page ${idx + 1}`}
                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onInsertBlankAfter(page.id)}
                  title="Insert blank page after"
                  aria-label={`Insert blank page after page ${idx + 1}`}
                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]"
                >
                  <FilePlus2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePage(page.id)}
                  disabled={pages.length <= 1}
                  title={pages.length <= 1 ? 'Cannot delete the only page' : 'Delete page'}
                  aria-label={`Delete page ${idx + 1}`}
                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--danger-fg)] hover:bg-[var(--danger-bg)] disabled:opacity-30 disabled:pointer-events-none"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom add-page actions */}
      <div className="p-2 border-t border-[var(--border)] space-y-1.5 shrink-0 bg-[var(--bg-sidebar)]">
        <button
          type="button"
          onClick={onAddBlankAtEnd}
          className="w-full h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-1)] inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-[var(--text-2)]" />
          <span>Blank page</span>
        </button>
        <button
          type="button"
          onClick={onInsertPdfFile}
          className="w-full h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-1)] inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Files className="w-3.5 h-3.5 text-[var(--text-2)]" />
          <span>Insert PDF</span>
        </button>
      </div>
    </aside>
  );
};
