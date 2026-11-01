import React from 'react';
import { RotateCw, Trash2, Copy, Check, ArrowLeft, ArrowRight } from 'lucide-react';
import { PDFPageInfo } from '../../types';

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
  if (pages.length === 0) {
    return (
      <div className="text-center py-12 text-secondary text-sm">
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
            className={`group relative flex flex-col bg-surface rounded-card border transition-all duration-150 overflow-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              selectable ? 'cursor-pointer' : ''
            } ${
              isSelected
                ? 'border-accent ring-2 ring-accent/20 shadow-md'
                : 'border-border hover:border-border-strong hover:shadow-subtle'
            }`}
          >
            {/* Top Toolbar overlay */}
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 opacity-90 group-hover:opacity-100 transition-opacity">
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm border ${
                isSelected 
                  ? 'bg-accent text-white border-accent' 
                  : 'bg-white/90 text-primary border-border backdrop-blur-xs'
              }`}>
                {index + 1}
              </span>

              {selectable && (
                <div className={`w-6 h-6 rounded flex items-center justify-center transition-colors shadow-sm ${
                  isSelected ? 'bg-accent text-white' : 'bg-white/90 border border-border text-transparent group-hover:text-secondary'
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
                  className="max-h-full max-w-full object-contain shadow-xs rounded-sm transition-transform duration-200"
                  style={{
                    transform: `rotate(${page.rotation}deg)`,
                  }}
                  loading="lazy"
                />
              ) : (
                <div className="text-[11px] text-secondary font-mono">
                  Loading...
                </div>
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
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1.5 text-secondary hover:text-primary disabled:opacity-20 rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                      title="Move left"
                      aria-label={`Move page ${index + 1} left`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === pages.length - 1}
                      onClick={() => onMovePage(index, index + 1)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1.5 text-secondary hover:text-primary disabled:opacity-20 rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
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
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1.5 text-secondary hover:text-accent rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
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
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1.5 text-secondary hover:text-primary rounded hover:bg-surface-muted transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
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
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1.5 text-secondary hover:text-red-600 rounded hover:bg-red-50 transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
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
