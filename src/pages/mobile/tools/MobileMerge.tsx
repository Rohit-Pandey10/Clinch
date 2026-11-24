import React, { useState, useRef } from 'react';
import { MobileToolShell, MobileToolStatus } from '../../../components/mobile/MobileToolShell';
import { ChooseFileBottomSheet } from '../../../components/mobile/ChooseFileBottomSheet';
import { mergePDFs } from '../../../services/pdf/merge';
import { getPageCount, renderPageThumbnail } from '../../../services/pdf/thumbnail';
import { downloadFile, shareOrDownloadFile } from '../../../utils/download';
import { recordRecentOperation } from '../../../utils/recentHistory';
import { formatFileSize } from '../../../utils/formatFileSize';

interface MergeFileItem {
  id: string;
  file: File;
  pageCount: number;
  thumbnailUrl?: string;
  swipeOffset: number;
}

export const MobileMerge: React.FC = () => {
  const [items, setItems] = useState<MergeFileItem[]>([]);
  const [status, setStatus] = useState<MobileToolStatus>('empty');
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);

  // Drag & Swipe states
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const touchStartY = useRef<number>(0);
  const touchStartX = useRef<number>(0);
  const swipingItemId = useRef<string | null>(null);

  // Processing & Result
  const [progress, setProgress] = useState<number>(0);
  const [processingDetails, setProcessingDetails] = useState<string>('');
  const [mergedPdfBytes, setMergedPdfBytes] = useState<Uint8Array | null>(null);
  const [totalMergedPages, setTotalMergedPages] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFilesAdded = async (newFiles: File[]) => {
    if (newFiles.length === 0) return;

    const newItems: MergeFileItem[] = [];
    for (const f of newFiles) {
      let pageCount = 1;
      let thumbnailUrl: string | undefined;
      try {
        const buffer = await f.arrayBuffer();
        pageCount = await getPageCount(new Uint8Array(buffer.slice(0)));
        thumbnailUrl = await renderPageThumbnail(new Uint8Array(buffer.slice(0)), 1, 100);
      } catch (err) {
        console.warn('Failed to load page info for', f.name, err);
      }

      newItems.push({
        id: `${f.name}-${Date.now()}-${Math.random()}`,
        file: f,
        pageCount,
        thumbnailUrl,
        swipeOffset: 0,
      });
    }

    setItems((prev) => [...prev, ...newItems]);
    setStatus('selected');
    setErrorMessage('');
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length === 0) {
        setStatus('empty');
      }
      return remaining;
    });
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, item);
      return copy;
    });
  };

  // Touch Swipe to Delete Handlers
  const handleTouchStart = (e: React.TouchEvent, itemId: string) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    swipingItemId.current = itemId;
  };

  const handleTouchMove = (e: React.TouchEvent, itemId: string) => {
    if (swipingItemId.current !== itemId) return;
    const deltaX = e.touches[0].clientX - touchStartX.current;
    const deltaY = e.touches[0].clientY - touchStartY.current;

    // Only swipe horizontally if not scrolling vertically
    if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX < 0) {
      const offset = Math.max(-80, deltaX);
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, swipeOffset: offset } : it))
      );
    }
  };

  const handleTouchEnd = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === itemId) {
          // If swiped more than 60px, reveal delete button (-80px), otherwise snap back
          const offset = it.swipeOffset < -40 ? -80 : 0;
          return { ...it, swipeOffset: offset };
        }
        return it;
      })
    );
    swipingItemId.current = null;
  };

  const handleStartMerge = async () => {
    if (items.length < 2) {
      setErrorMessage('Please select at least 2 PDF files to merge.');
      setStatus('error');
      return;
    }

    setStatus('processing');
    setProgress(0);
    setProcessingDetails(`Merging ${items.length} files…`);
    setErrorMessage('');

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const rawFiles = items.map((it) => it.file);
      const totalPages = items.reduce((acc, it) => acc + it.pageCount, 0);

      const mergedBytes = await mergePDFs(
        rawFiles,
        (current, total) => {
          const pct = Math.round((current / total) * 100);
          setProgress(pct);
          setProcessingDetails(`Merging file ${current} of ${total}…`);
        },
        abortController.signal
      );

      setMergedPdfBytes(mergedBytes);
      setTotalMergedPages(totalPages);
      setStatus('success');

      // Record in recent operations
      recordRecentOperation({
        toolId: 'merge-pdf',
        toolName: 'Merge',
        toolPath: '/merge-pdf',
        materialIcon: 'call_merge',
        tileColor: 'red',
        fileName: items[0].file.name,
        fileSize: mergedBytes.byteLength,
        pageCount: totalPages,
        summaryText: `Merged ${items.length} files · ${totalPages} pages`,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setStatus('selected');
        return;
      }
      console.error('Merge error:', err);
      setErrorMessage(err?.message || 'Could not merge these PDF files. Verify neither is password protected.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!mergedPdfBytes) return;
    const fileName = `merged_${Date.now()}.pdf`;
    downloadFile(mergedPdfBytes, fileName, 'application/pdf');
  };

  const handleShare = async () => {
    if (!mergedPdfBytes) return;
    const fileName = `merged_${Date.now()}.pdf`;
    await shareOrDownloadFile(mergedPdfBytes, fileName, 'application/pdf');
  };

  const handleReset = () => {
    setItems([]);
    setMergedPdfBytes(null);
    setStatus('empty');
  };

  return (
    <>
      <MobileToolShell
        toolName="Merge"
        toolActionTitle={`Merge ${items.length} files`}
        toolTileColor="red"
        toolIcon="call_merge"
        status={status}
        files={items.map((it) => it.file)}
        onFilesSelected={handleFilesAdded}
        allowMultiple={true}
        progress={progress}
        processingMessage="Merging on your device…"
        processingDetails={processingDetails}
        onCancel={() => {
          abortControllerRef.current?.abort();
          setStatus('selected');
        }}
        successTitle="PDFs merged!"
        successDetails={`Successfully combined ${items.length} files into ${totalMergedPages} pages (${formatFileSize(
          mergedPdfBytes?.byteLength || 0
        )})`}
        onDownload={handleDownload}
        onShare={handleShare}
        onReset={handleReset}
        errorMessage={errorMessage}
        onRetry={handleStartMerge}
        primaryActionDisabled={items.length < 2}
        onPrimaryAction={handleStartMerge}
        optionsSlot={
          <div className="flex flex-col gap-gutter-md">
            {/* Context Sub-header with Add Files button */}
            <div className="flex items-center justify-between pt-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Drag handles to reorder · Swipe left to remove
              </span>
              <button
                type="button"
                onClick={() => setIsAddSheetOpen(true)}
                className="min-h-[44px] px-gutter-md rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-on-primary-soft flex items-center gap-gutter-xs shadow-xs active:scale-95 transition-transform shrink-0 font-label text-label-md font-semibold"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  add
                </span>
                <span>Add files</span>
              </button>
            </div>

            {/* List of Reorderable File Cards */}
            <div className="flex flex-col gap-gutter-md">
              {items.map((it, idx) => (
                <div
                  key={it.id}
                  className="relative rounded-xl overflow-hidden border border-light-outline dark:border-dark-outline shadow-sm flex items-stretch bg-light-danger dark:bg-dark-danger"
                >
                  {/* Card Content with Swipe Translation */}
                  <article
                    style={{ transform: `translateX(${it.swipeOffset}px)` }}
                    onTouchStart={(e) => handleTouchStart(e, it.id)}
                    onTouchMove={(e) => handleTouchMove(e, it.id)}
                    onTouchEnd={() => handleTouchEnd(it.id)}
                    className="w-full bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-xl p-gutter-md flex items-center gap-gutter-md transition-transform duration-state-change"
                  >
                    {/* Drag Handle & Reorder controls */}
                    <div className="flex flex-col items-center shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${it.file.name} up`}
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, idx - 1)}
                        className={`min-w-[40px] min-h-[24px] flex items-center justify-center text-light-on-surface-subtle dark:text-dark-on-surface-subtle ${
                          idx === 0 ? 'opacity-20 cursor-not-allowed' : 'active:scale-90'
                        }`}
                      >
                        <span className="material-symbols-outlined text-lg">keyboard_arrow_up</span>
                      </button>
                      <span className="material-symbols-outlined text-xl text-light-on-surface-subtle dark:text-dark-on-surface-subtle">
                        drag_indicator
                      </span>
                      <button
                        type="button"
                        aria-label={`Move ${it.file.name} down`}
                        disabled={idx === items.length - 1}
                        onClick={() => handleMove(idx, idx + 1)}
                        className={`min-w-[40px] min-h-[24px] flex items-center justify-center text-light-on-surface-subtle dark:text-dark-on-surface-subtle ${
                          idx === items.length - 1 ? 'opacity-20 cursor-not-allowed' : 'active:scale-90'
                        }`}
                      >
                        <span className="material-symbols-outlined text-lg">keyboard_arrow_down</span>
                      </button>
                    </div>

                    {/* Thumbnail preview */}
                    <div className="w-12 h-16 rounded bg-light-surface-raised dark:bg-dark-surface-raised border border-light-outline dark:border-dark-outline p-1 flex flex-col justify-between shrink-0 overflow-hidden">
                      {it.thumbnailUrl ? (
                        <img src={it.thumbnailUrl} alt="" className="w-full h-full object-cover rounded-xs" />
                      ) : (
                        <div className="h-1.5 w-7 rounded-full bg-tile-red-fg/40" />
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface break-words leading-tight">
                        {it.file.name}
                      </h2>
                      <p className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {it.pageCount} {it.pageCount === 1 ? 'page' : 'pages'} · {formatFileSize(it.file.size)}
                      </p>
                    </div>

                    {/* Accessible Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(it.id)}
                      aria-label={`Remove ${it.file.name}`}
                      className="min-w-[44px] min-h-[44px] -mr-gutter-xs rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-danger dark:hover:text-dark-danger active:scale-95"
                    >
                      <span className="material-symbols-outlined text-xl">close</span>
                    </button>
                  </article>

                  {/* Revealed Delete Action Behind Card */}
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(it.id)}
                    aria-label={`Delete ${it.file.name}`}
                    className="w-20 bg-light-danger dark:bg-dark-danger text-white flex flex-col items-center justify-center gap-1 active:opacity-90"
                  >
                    <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                      delete
                    </span>
                    <span className="font-label text-label-sm font-semibold">Delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <ChooseFileBottomSheet
        isOpen={isAddSheetOpen}
        onClose={() => setIsAddSheetOpen(false)}
        onFilesSelected={handleFilesAdded}
        multiple={true}
      />
    </>
  );
};
