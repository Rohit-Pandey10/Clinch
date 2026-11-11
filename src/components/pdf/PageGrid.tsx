import React, { useState } from 'react';
import { RotateCw, Trash2, Copy, Check, ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import { PDFPageInfo } from '../../types';
import { Skeleton } from '../common/Skeleton';

export interface PageGridItem extends PDFPageInfo {
  id: string; // unique key in case pages are duplicated
  selected?: boolean;
}

interface PageGridProps {
  pages: PageGridItem[];
  selectable?: boolean;
  selectedIndices?: Set<number>; // 1-based page indices
  onToggleSelect?: (pageNumber: number) => void;
  onRotatePage?: (index: number) => void;
  onDeletePage?: (index: number) => void;
  onDuplicatePage?: (index: number) => void;
  onMovePage?: (fromIndex: number, toIndex: number) => void;
  showRotate?: boolean;
  showDelete?: boolean;
  showDuplicate?: boolean;
}

export const PageGrid: React.FC<PageGridProps> = ({
  pages,
  selectable = false,
  selectedIndices,
  onToggleSelect,
  onRotatePage,
  onDeletePage,
  onDuplicatePage,
  onMovePage,
  showRotate = false,
  showDelete = false,
  showDuplicate = false,
}) => {
  const [pointerDragIndex, setPointerDragIndex] = useState<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent, index: number) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setPointerDragIndex(index);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerDragIndex === null || !onMovePage) return;
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const tileEl = elements.find((el) => el.getAttribute('data-page-index') !== null);
    if (tileEl) {
      const targetIdx = parseInt(tileEl.getAttribute('data-page-index') || '-1', 10);
      if (targetIdx >= 0 && targetIdx !== pointerDragIndex && targetIdx < pages.length) {
        onMovePage(pointerDragIndex, targetIdx);
        setPointerDragIndex(targetIdx);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setPointerDragIndex(null);
  };

  if (pages.length === 0) {
    return (
      <div className="text-center py-12 text-muted text-sm">
        No pages to preview.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 py-4">
      {pages.map((page, index) => {
        const isSelected = selectedIndices ? selectedIndices.has(page.pageNumber) : !!page.selected;

        return (
          <div
            key={page.id || `page-${page.pageNumber}-${index}`}
            data-page-index={index}
            onClick={() => selectable && onToggleSelect && onToggleSelect(page.pageNumber)}
            onKeyDown={(e) => {
              if (selectable && onToggleSelect && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onToggleSelect(page.pageNumber);
              }
            }}
            tabIndex={selectable ? 0 : undefined}
            role={selectable ? 'checkbox' : undefined}
            aria-checked={selectable ? isSelected : undefined}
            aria-label={`Page ${index + 1}`}
            className={`group relative flex flex-col bg-surface rounded-card border transition-all duration-150 overflow-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
              selectable ? 'cursor-pointer' : ''
            } ${
              isSelected
                ? 'border-primary ring-2 ring-primary/20 shadow-md'
                : 'border-border hover:border-border-strong hover:shadow-subtle'
            } ${pointerDragIndex === index ? 'ring-2 ring-primary shadow-lg scale-[1.02]' : ''}`}
          >
            {/* Top Toolbar overlay */}
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 opacity-90 group-hover:opacity-100 transition-opacity">
              <span className={`text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded shadow-sm border ${
                isSelected 
                  ? 'bg-primary text-white border-primary' 
                  : 'bg-surface/90 text-main border-border backdrop-blur-xs'
              }`}>
                {index + 1}
              </span>

              {onMovePage && (
                <div
                  onPointerDown={(e) => handlePointerDown(e, index)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="min-h-[44px] min-w-[36px] flex items-center justify-center bg-surface/90 rounded border border-border text-muted hover:text-main cursor-grab active:cursor-grabbing touch-none shadow-xs"
                  title="Drag page to reorder"
                  aria-label={`Drag page ${index + 1} to reorder`}
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </div>
              )}

              {selectable && (
                <div className={`w-6 h-6 rounded flex items-center justify-center transition-colors shadow-sm ${
                  isSelected ? 'bg-primary text-white' : 'bg-surface/90 border border-border text-transparent group-hover:text-muted'
                }`}>
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            {/* Thumbnail Canvas / Image */}
            <div className="aspect-[3/4] p-3 flex items-center justify-center bg-surface-muted/50 overflow-hidden">
              {page.thumbnailUrl ? (
                <img
                  src={page.thumbnailUrl}
                  alt={`Page ${page.pageNumber}`}
                  className="max-h-full max-w-full object-contain shadow-xs rounded-sm transition-transform duration-200 skeleton-fade-in"
                  style={{
                    transform: `rotate(${page.rotation}deg)`,
                  }}
                  loading="lazy"
                />
              ) : (
                <Skeleton width="85%" height="88%" borderRadius={4} />
              )}
            </div>

            {/* Bottom Actions Toolbar */}
            {(showRotate || showDelete || showDuplicate || onMovePage) && (
              <div
                className="bg-surface border-t border-border p-1 flex items-center justify-around gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {onMovePage && (
                  <>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMovePage(index, index - 1)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 text-muted hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                      title="Move left"
                      aria-label={`Move page ${index + 1} left`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === pages.length - 1}
                      onClick={() => onMovePage(index, index + 1)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 text-muted hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                      title="Move right"
                      aria-label={`Move page ${index + 1} right`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {showRotate && onRotatePage && (
                  <button
                    type="button"
                    onClick={() => onRotatePage(index)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 text-muted hover:text-primary rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    title="Rotate 90° Clockwise"
                    aria-label={`Rotate page ${index + 1} 90 degrees clockwise`}
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                )}

                {showDuplicate && onDuplicatePage && (
                  <button
                    type="button"
                    onClick={() => onDuplicatePage(index)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 text-muted hover:text-main rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    title="Duplicate Page"
                    aria-label={`Duplicate page ${index + 1}`}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                )}

                {showDelete && onDeletePage && (
                  <button
                    type="button"
                    onClick={() => onDeletePage(index)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 text-muted hover:text-danger rounded hover:bg-danger/10 transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    title="Delete Page"
                    aria-label={`Delete page ${index + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
