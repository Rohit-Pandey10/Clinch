import React, { useState } from 'react';
import { ChooseFileBottomSheet } from './ChooseFileBottomSheet';
import { formatFileSize } from '../../utils/formatFileSize';

export type MobileToolStatus = 'empty' | 'selected' | 'processing' | 'success' | 'error';

export interface MobileToolShellProps {
  toolName: string;
  toolActionTitle?: string; // e.g. "Compress", "Protect PDF", "Merge"
  toolTileColor?: 'red' | 'blue' | 'green' | 'orange';
  toolIcon?: string;
  status: MobileToolStatus;
  onStatusChange?: (status: MobileToolStatus) => void;
  // Files
  files: File[];
  onFilesSelected: (files: File[]) => void;
  onFileRemoved?: (index: number) => void;
  allowMultiple?: boolean;
  filePages?: number[];
  fileThumbnails?: string[];

  // Progress
  progress?: number; // 0-100, undefined for indeterminate
  processingMessage?: string;
  processingDetails?: string;
  onCancel?: () => void;

  // Success details
  successTitle?: string;
  originalSize?: number;
  outputSize?: number;
  reductionRatio?: number;
  successDetails?: string;
  onDownload?: () => void;
  onShare?: () => void;
  onReset?: () => void;

  // Error details
  errorMessage?: string;
  onRetry?: () => void;

  // Slot for tool options (rendered in the selected state)
  optionsSlot?: React.ReactNode;
  primaryActionDisabled?: boolean;
  onPrimaryAction?: () => void;
}

export const MobileToolShell: React.FC<MobileToolShellProps> = ({
  toolName,
  toolActionTitle,
  toolTileColor = 'green',
  toolIcon = 'description',
  status,
  files,
  onFilesSelected,
  onFileRemoved,
  allowMultiple = false,
  filePages = [],
  fileThumbnails = [],
  progress,
  processingMessage,
  processingDetails,
  onCancel,
  successTitle = 'PDF processed successfully!',
  originalSize,
  outputSize,
  reductionRatio,
  successDetails,
  onDownload,
  onShare,
  onReset,
  errorMessage = 'An unexpected error occurred while processing this file.',
  onRetry,
  optionsSlot,
  primaryActionDisabled = false,
  onPrimaryAction,
}) => {
  const [isChooseSheetOpen, setIsChooseSheetOpen] = useState(false);

  const getTileClasses = (color: 'red' | 'blue' | 'green' | 'orange') => {
    switch (color) {
      case 'red':
        return 'bg-tile-red text-tile-red-fg';
      case 'blue':
        return 'bg-tile-blue text-tile-blue-fg';
      case 'orange':
        return 'bg-tile-orange text-tile-orange-fg';
      case 'green':
      default:
        return 'bg-tile-green text-tile-green-fg';
    }
  };

  const hasNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // 1. EMPTY STATE
  if (status === 'empty' || files.length === 0) {
    return (
      <div className="flex-1 flex flex-col justify-between py-gutter-md">
        <main className="flex-1 flex flex-col items-center justify-center py-gutter-xl">
          <button
            type="button"
            onClick={() => setIsChooseSheetOpen(true)}
            className="w-full min-h-[300px] rounded-2xl bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-xl border-2 border-dashed border-light-outline-strong/60 dark:border-dark-outline-strong/60 p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-lg active:border-light-primary dark:active:border-dark-primary transition-colors duration-state-change"
          >
            <div className={`w-20 h-20 rounded-2xl ${getTileClasses(toolTileColor)} flex items-center justify-center shadow-sm`}>
              <span className="material-symbols-outlined text-[2.5rem]" aria-hidden="true">
                {toolIcon}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface">
                Tap to choose {allowMultiple ? 'PDF files' : 'a PDF'}
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                or pick from Files / Google Drive
              </span>
            </div>
            <span className="font-body text-body-sm text-light-on-surface-subtle dark:text-dark-on-surface-subtle flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-base text-light-success dark:text-dark-success" aria-hidden="true">
                lock
              </span>
              Processed on your phone · Never uploaded
            </span>
          </button>
        </main>

        <footer className="pt-gutter-md">
          <button
            type="button"
            onClick={() => setIsChooseSheetOpen(true)}
            className="w-full min-h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover flex items-center justify-center gap-gutter-sm shadow-lg active:scale-[0.98] transition-transform duration-state-change font-label text-label-lg font-semibold"
          >
            <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
              upload_file
            </span>
            <span>Choose PDF{allowMultiple ? 's' : ''}</span>
          </button>
        </footer>

        <ChooseFileBottomSheet
          isOpen={isChooseSheetOpen}
          onClose={() => setIsChooseSheetOpen(false)}
          onFilesSelected={onFilesSelected}
          multiple={allowMultiple}
        />
      </div>
    );
  }

  // 2. PROCESSING STATE
  if (status === 'processing') {
    const isDeterminate = typeof progress === 'number' && progress >= 0;
    const strokeDasharray = 326.7; // 2 * PI * 52
    const strokeDashoffset = isDeterminate
      ? strokeDasharray - (strokeDasharray * Math.min(100, progress)) / 100
      : 0;

    return (
      <div className="flex-1 flex flex-col justify-between py-gutter-xl">
        <main className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-xl">
          {/* Progress Ring */}
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-light-outline dark:text-dark-outline"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                className={`text-light-primary dark:text-dark-primary transition-all duration-300 ${
                  !isDeterminate ? 'animate-spin origin-center' : ''
                }`}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
            </svg>
            {isDeterminate ? (
              <span className="absolute font-headline text-headline-lg font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {Math.round(progress)}%
              </span>
            ) : (
              <span className="material-symbols-outlined text-4xl text-light-primary dark:text-dark-primary" aria-hidden="true">
                hourglass_top
              </span>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs max-w-xs">
            <h2 className="font-headline text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface">
              {processingMessage || `Processing ${toolName} on your device…`}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {processingDetails || (files[0] ? files[0].name : 'Working on your document')}
            </p>
          </div>
        </main>

        {onCancel && (
          <footer className="flex flex-col items-center gap-gutter-md pt-gutter-md">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-12 px-gutter-xl rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-label text-label-lg font-semibold text-light-danger dark:text-dark-danger shadow-sm active:scale-95 transition-transform"
            >
              Cancel
            </button>
          </footer>
        )}
      </div>
    );
  }

  // 3. SUCCESS STATE
  if (status === 'success') {
    return (
      <div className="flex-1 flex flex-col justify-between py-gutter-xl">
        <main className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-xl">
          {/* Check Circle */}
          <div className="w-24 h-24 rounded-full bg-tile-green text-tile-green-fg flex items-center justify-center shadow-md animate-in zoom-in-75 duration-surface-enter">
            <span
              className="material-symbols-outlined text-5xl"
              style={{ fontVariationSettings: "'FILL' 1, 'wght' 600" }}
              aria-hidden="true"
            >
              check_circle
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm max-w-xs">
            <h2 className="font-headline text-headline-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {successTitle}
            </h2>

            {/* Metrics card if sizes available */}
            {originalSize && outputSize ? (
              <div className="px-gutter-lg py-gutter-md rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline dark:border-dark-outline flex flex-col gap-gutter-xs shadow-sm">
                <span className="font-headline text-headline-md font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatFileSize(originalSize)} → {formatFileSize(outputSize)}
                </span>
                {reductionRatio !== undefined && reductionRatio > 0 && (
                  <span className="font-label text-label-md text-light-success dark:text-dark-success font-semibold">
                    {Math.round(reductionRatio)}% smaller
                  </span>
                )}
              </div>
            ) : successDetails ? (
              <div className="px-gutter-lg py-gutter-md rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline dark:border-dark-outline shadow-sm">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {successDetails}
                </span>
              </div>
            ) : null}
          </div>
        </main>

        <footer className="flex flex-col gap-gutter-md pt-gutter-md">
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="w-full min-h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover flex items-center justify-center gap-gutter-sm shadow-lg active:scale-[0.98] transition-transform duration-state-change font-label text-label-lg font-semibold"
            >
              <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                download
              </span>
              <span>Download</span>
            </button>
          )}

          {hasNativeShare && onShare && (
            <button
              type="button"
              onClick={onShare}
              className="w-full min-h-14 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-gutter-sm shadow-sm active:scale-[0.98] transition-transform duration-state-change font-label text-label-lg font-semibold"
            >
              <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                ios_share
              </span>
              <span>Share</span>
            </button>
          )}

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[48px] flex items-center justify-center font-label text-label-lg text-light-primary dark:text-dark-on-primary-soft hover:underline"
            >
              {toolName} another file
            </button>
          )}
        </footer>
      </div>
    );
  }

  // 4. ERROR STATE
  if (status === 'error') {
    return (
      <div className="flex-1 flex flex-col justify-between py-gutter-xl">
        <main className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-xl">
          {/* Error icon */}
          <div className="w-24 h-24 rounded-full bg-tile-red text-tile-red-fg flex items-center justify-center shadow-md animate-in zoom-in-75 duration-surface-enter">
            <span className="material-symbols-outlined text-5xl" aria-hidden="true">
              error
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm max-w-xs">
            <h2 className="font-headline text-headline-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              Couldn&apos;t {toolName.toLowerCase()} this PDF
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {errorMessage}
            </p>
          </div>

          {files[0] && (
            <div className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline max-w-xs truncate">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {files[0].name} · {formatFileSize(files[0].size)}
              </span>
            </div>
          )}
        </main>

        <footer className="flex flex-col gap-gutter-md pt-gutter-md">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="w-full min-h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover flex items-center justify-center gap-gutter-sm shadow-lg active:scale-[0.98] transition-transform duration-state-change font-label text-label-lg font-semibold"
            >
              <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                refresh
              </span>
              <span>Try again</span>
            </button>
          )}

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-12 flex items-center justify-center font-label text-label-lg text-light-primary dark:text-dark-on-primary-soft hover:underline"
            >
              Choose another file
            </button>
          )}
        </footer>
      </div>
    );
  }

  // 5. SELECTED STATE
  const firstFile = files[0];
  const pages = filePages[0] || 1;
  const thumbUrl = fileThumbnails[0];

  return (
    <div className="flex-1 flex flex-col justify-between py-gutter-md">
      {/* File Card (or multi-file container slot) */}
      <main className="flex-1 flex flex-col justify-start gap-gutter-lg">
        {!allowMultiple && firstFile && (
          <article className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex items-center gap-gutter-md shadow-sm">
            {/* Thumbnail Preview */}
            <div className="w-16 h-20 rounded-md bg-light-surface-raised dark:bg-dark-surface-raised border border-light-outline dark:border-dark-outline p-gutter-xs flex flex-col justify-between shrink-0 overflow-hidden">
              {thumbUrl ? (
                <img src={thumbUrl} alt="" className="w-full h-full object-cover rounded-sm" />
              ) : (
                <>
                  <div className="h-2 w-10 rounded-full bg-light-primary/30 dark:bg-dark-primary/40" />
                  <div className="flex flex-col gap-1">
                    <div className="h-1.5 w-full rounded-full bg-light-outline dark:bg-dark-outline" />
                    <div className="h-1.5 w-4/5 rounded-full bg-light-outline dark:bg-dark-outline" />
                  </div>
                  <span className="font-mono text-xs text-light-on-surface-subtle dark:text-dark-on-surface-subtle uppercase">
                    PDF
                  </span>
                </>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {firstFile.name}
              </h2>
              <p className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatFileSize(firstFile.size)} · {pages} {pages === 1 ? 'page' : 'pages'}
              </p>
            </div>

            {onFileRemoved && (
              <button
                type="button"
                onClick={() => onFileRemoved(0)}
                aria-label="Remove file"
                className="min-w-[48px] min-h-[48px] -mr-gutter-sm rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-raised dark:hover:bg-dark-surface-raised active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </article>
        )}

        {/* Custom tool body slot when files selected (e.g. Merge list) */}
        {optionsSlot}
      </main>

      {/* Sticky Primary Action at bottom */}
      {onPrimaryAction && (
        <footer className="flex flex-col gap-gutter-md pt-gutter-md">
          <button
            type="button"
            disabled={primaryActionDisabled}
            onClick={onPrimaryAction}
            className={`w-full min-h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover flex items-center justify-center gap-gutter-sm shadow-lg active:scale-[0.98] transition-all duration-state-change font-label text-label-lg font-semibold ${
              primaryActionDisabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <span>{toolActionTitle || toolName}</span>
          </button>
        </footer>
      )}
    </div>
  );
};
