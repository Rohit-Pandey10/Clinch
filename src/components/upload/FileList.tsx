import React, { useState } from 'react';
import { 
  FileText, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Image as ImageIcon, 
  GripVertical,
  Plus,
  ArrowUpDown,
  FileSpreadsheet,
  Presentation,
  FileType
} from 'lucide-react';
import { UploadedFile } from '../../types';
import { formatFileSize } from '../../utils/formatFileSize';
import { ThumbnailSkeleton } from '../common/Skeleton';

interface FileListProps {
  files: UploadedFile[];
  onRemove: (id: string) => void;
  onMoveUp?: (index: number) => void;
  onMoveDown?: (index: number) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  onAddMore?: () => void;
  onSortByName?: () => void;
  onClearAll?: () => void;
  showOrderControls?: boolean;
}

function getFileKind(file: UploadedFile): string {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();

  if (name.endsWith('.pdf') || type.includes('pdf')) return 'PDF document';
  if (name.endsWith('.docx') || type.includes('word')) return 'Word document';
  if (name.endsWith('.pptx') || type.includes('presentation')) return 'PowerPoint deck';
  if (name.endsWith('.xlsx') || name.endsWith('.xls') || type.includes('sheet')) return 'Excel workbook';
  if (name.endsWith('.csv')) return 'CSV document';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg') || type.includes('jpeg')) return 'JPEG image';
  if (name.endsWith('.png') || type.includes('png')) return 'PNG image';
  if (name.endsWith('.webp') || type.includes('webp')) return 'WebP image';
  return 'Document';
}

function getFileIcon(file: UploadedFile) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) return <FileType className="w-4 h-4 text-mac-accent stroke-[1.75]" />;
  if (name.endsWith('.pptx')) return <Presentation className="w-4 h-4 text-orange-400 stroke-[1.75]" />;
  if (name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv')) {
    return <FileSpreadsheet className="w-4 h-4 text-teal-400 stroke-[1.75]" />;
  }
  if (file.type?.startsWith('image/') || name.endsWith('.jpg') || name.endsWith('.png') || name.endsWith('.webp')) {
    return <ImageIcon className="w-4 h-4 text-mac-secondary stroke-[1.75]" />;
  }
  return <FileText className="w-4 h-4 text-mac-accent stroke-[1.75]" />;
}

export const FileList: React.FC<FileListProps> = ({
  files,
  onRemove,
  onMoveUp,
  onMoveDown,
  onReorder,
  onAddMore,
  onSortByName,
  onClearAll,
  showOrderControls = true,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [pointerDragIndex, setPointerDragIndex] = useState<number | null>(null);

  if (files.length === 0) return null;

  const totalBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const totalPages = files.reduce((acc, f) => acc + (f.pageCount || 1), 0);
  const hasPageCounts = files.some((f) => f.pageCount !== undefined);

  const handlePointerDown = (e: React.PointerEvent, index: number) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setPointerDragIndex(index);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerDragIndex === null) return;
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const rowEl = elements.find((el) => el.getAttribute('data-row-index') !== null);
    if (rowEl) {
      const targetIdx = parseInt(rowEl.getAttribute('data-row-index') || '-1', 10);
      if (targetIdx >= 0 && targetIdx !== pointerDragIndex && targetIdx < files.length) {
        if (onReorder) {
          onReorder(pointerDragIndex, targetIdx);
        } else if (targetIdx < pointerDragIndex && onMoveUp) {
          onMoveUp(pointerDragIndex);
        } else if (targetIdx > pointerDragIndex && onMoveDown) {
          onMoveDown(pointerDragIndex);
        }
        setPointerDragIndex(targetIdx);
        setSelectedIndex(targetIdx);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setPointerDragIndex(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    // Keyboard reorder: Alt + ArrowUp / Alt + ArrowDown
    if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      if (index > 0) {
        if (onReorder) {
          onReorder(index, index - 1);
        } else if (onMoveUp) {
          onMoveUp(index);
        }
        setSelectedIndex(index - 1);
      }
    } else if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      if (index < files.length - 1) {
        if (onReorder) {
          onReorder(index, index + 1);
        } else if (onMoveDown) {
          onMoveDown(index);
        }
        setSelectedIndex(index + 1);
      }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onRemove(files[index].id);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    setDropTargetIndex(index);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      if (onReorder) {
        onReorder(draggedIndex, targetIndex);
      } else if (draggedIndex < targetIndex && onMoveDown) {
        onMoveDown(draggedIndex);
      } else if (draggedIndex > targetIndex && onMoveUp) {
        onMoveUp(draggedIndex);
      }
      setSelectedIndex(targetIndex);
    }
    setDraggedIndex(null);
    setDropTargetIndex(null);
  };

  return (
    <div className="w-full flex flex-col rounded-card border border-[var(--border)] overflow-hidden bg-[var(--bg-card)] shadow-sm select-none">
      
      {/* 1. FINDER TOOLBAR ABOVE FILE LIST */}
      <div className="h-10 px-3 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-inset)]">
        <div className="text-sm font-semibold text-[var(--text-1)] flex items-center gap-2">
          <span>Files to Process</span>
          <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--accent-tint)] text-[var(--accent-text)] tabular-nums">
            {files.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onAddMore && (
            <button
              type="button"
              onClick={onAddMore}
              className="h-7 px-2.5 rounded-control text-caption font-medium text-[var(--text-1)] hover:bg-[var(--bg-hover)] flex items-center gap-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-text)] outline-none"
              title="Add more files to the list"
              aria-label="Add more files"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2]" />
              <span className="hidden sm:inline">Add Files</span>
            </button>
          )}

          {onSortByName && files.length > 1 && (
            <button
              type="button"
              onClick={onSortByName}
              className="h-7 px-2 rounded-control text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] flex items-center gap-1 text-caption transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-text)] outline-none"
              title="Sort files alphabetically by name"
              aria-label="Sort files alphabetically by name"
            >
              <ArrowUpDown className="w-3.5 h-3.5 stroke-[1.8]" />
              <span className="hidden sm:inline">Sort</span>
            </button>
          )}

          {onClearAll && files.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="h-7 px-2 rounded-control text-[var(--text-2)] hover:text-[var(--danger-fg)] hover:bg-[var(--danger-bg)] flex items-center gap-1 text-caption transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-text)] outline-none"
              title="Clear all files from the list"
              aria-label="Clear all files"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.8]" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. FINDER-STYLE COLUMN HEADERS (Desktop only) */}
      <div 
        className="hidden sm:grid grid-cols-[36px_40px_1fr_120px_90px_80px_40px] items-center px-3 py-1.5 text-xs font-semibold text-[var(--text-3)] capitalize tracking-normal border-b border-[var(--border)] bg-[var(--bg-inset)]"
        aria-hidden="true"
      >
        <span />
        <span />
        <span>Name</span>
        <span>Kind</span>
        <span className="text-right">Size</span>
        <span className="text-right">Pages</span>
        <span />
      </div>

      {/* 3. FINDER ROWS (44px, drag to reorder, neutral translucent selection) */}
      <div role="list" aria-label="Selected file list" className="divide-y divide-[var(--border)]">
        {files.map((file, index) => {
          const isSelected = selectedIndex === index;
          const isImage = file.type?.startsWith('image/') || file.name.match(/\.(jpg|jpeg|png|webp)$/i);
          const kind = getFileKind(file);
          const isTarget = dropTargetIndex === index;

          return (
            <div
              key={file.id}
              data-row-index={index}
              role="listitem"
              tabIndex={0}
              draggable={true}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={() => {
                setDraggedIndex(null);
                setDropTargetIndex(null);
              }}
              onClick={() => setSelectedIndex(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`group relative h-auto sm:h-[48px] px-3 py-2 sm:py-0 flex flex-wrap sm:grid sm:grid-cols-[36px_40px_1fr_110px_80px_70px_100px] items-center transition-colors cursor-default focus-visible:ring-2 focus-visible:ring-[var(--accent-text)] focus-visible:outline-none ${
                isTarget || pointerDragIndex === index ? 'drop-insertion-indicator bg-[var(--accent-tint)]' : ''
              } ${
                isSelected
                  ? 'bg-[var(--bg-hover)] font-medium'
                  : 'hover:bg-[var(--bg-hover)]'
              }`}
              aria-label={`${file.name}, ${kind}, ${formatFileSize(file.size)}, ${file.pageCount || 1} pages. Use Move Up/Down or touch drag to reorder.`}
            >
              {/* Col 1 / Mobile Order 1: Touch & Desktop Drag Handle with Pointer Events */}
              <div 
                onPointerDown={(e) => handlePointerDown(e, index)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="min-h-[44px] min-w-[36px] flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] cursor-grab active:cursor-grabbing touch-none select-none order-1 sm:order-none shrink-0"
                title="Drag to reorder"
                aria-label="Drag to reorder"
              >
                <GripVertical className="w-4 h-4" />
              </div>

              {/* Col 2 / Mobile Order 2: Page-1 Thumbnail (Lazy with Shimmer Skeleton placeholder) */}
              <div className="w-8 h-8 rounded-[6px] bg-[var(--bg-inset)] border border-[var(--border)] flex items-center justify-center shrink-0 overflow-hidden shadow-xs mr-2.5 sm:mr-0 order-2 sm:order-none">
                {file.previewUrl ? (
                  <img
                    src={file.previewUrl}
                    alt=""
                    className="w-full h-full object-cover skeleton-fade-in"
                  />
                ) : (
                  getFileIcon(file)
                )}
              </div>

              {/* Col 3 / Mobile Order 3: Name & Mobile Metadata */}
              <div className="min-w-0 pr-2 flex-1 sm:flex-initial flex flex-col sm:flex-row sm:items-center order-3 sm:order-none">
                <span className="text-base font-medium text-text-1 truncate" title={file.name}>
                  {file.name}
                </span>
                <span className="sm:hidden text-caption text-text-2 tabular-nums truncate mt-0.5">
                  {kind} · {formatFileSize(file.size)}{file.pageCount !== undefined ? ` · ${file.pageCount} p.` : ''}
                </span>
              </div>

              {/* Col 4: Desktop Column: Kind */}
              <div className="hidden sm:block text-caption text-text-2 truncate">
                {kind}
              </div>

              {/* Col 5: Desktop Column: Size */}
              <div className="hidden sm:block text-caption text-text-2 text-right tabular-nums">
                {formatFileSize(file.size)}
              </div>

              {/* Col 6: Desktop Column: Pages */}
              <div className="hidden sm:block text-caption text-text-2 text-right tabular-nums">
                {file.pageCount !== undefined ? `${file.pageCount} p.` : '—'}
              </div>

              {/* Col 7 / Mobile Order 4: Order and Action Controls with >= 44px touch targets */}
              <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1 mt-1 sm:mt-0 pt-1 sm:pt-0 border-t sm:border-0 border-border/30 pl-11 sm:pl-0 order-4 sm:order-none">
                {showOrderControls && (
                  <div className="flex items-center gap-1 sm:gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onReorder) onReorder(index, index - 1);
                        else if (onMoveUp) onMoveUp(index);
                      }}
                      className="min-h-[44px] min-w-[44px] sm:min-w-[36px] flex items-center justify-center text-text-2 hover:text-text-1 disabled:opacity-20 rounded-control transition-colors"
                      title="Move up"
                      aria-label={`Move ${file.name} up`}
                    >
                      <ArrowUp className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[2]" />
                    </button>
                    <button
                      type="button"
                      disabled={index === files.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onReorder) onReorder(index, index + 1);
                        else if (onMoveDown) onMoveDown(index);
                      }}
                      className="min-h-[44px] min-w-[44px] sm:min-w-[36px] flex items-center justify-center text-text-2 hover:text-text-1 disabled:opacity-20 rounded-control transition-colors"
                      title="Move down"
                      aria-label={`Move ${file.name} down`}
                    >
                      <ArrowDown className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[2]" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(file.id);
                  }}
                  className="min-h-[44px] min-w-[44px] sm:min-w-[36px] flex items-center justify-center text-text-2 hover:text-danger hover:bg-danger/10 rounded-control transition-colors ml-auto sm:ml-0"
                  title="Remove file"
                  aria-label={`Remove ${file.name}`}
                >
                  <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[1.8]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. FOOTER SUMMARY */}
      <div className="h-8 px-3 border-t border-[var(--border)] flex items-center justify-between text-caption text-[var(--text-3)] tabular-nums bg-[var(--bg-inset)]">
        <span>
          {files.length} {files.length === 1 ? 'file' : 'files'}
          {hasPageCounts ? `, ${formatFileSize(totalBytes)}, ${totalPages} pages` : `, ${formatFileSize(totalBytes)}`}
        </span>
        <span className="hidden sm:inline opacity-70">
          Alt+↑/↓ to reorder
        </span>
      </div>

    </div>
  );
};
