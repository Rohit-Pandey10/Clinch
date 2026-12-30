import React, { useState } from 'react';
import { CheckCircle2, Download, RefreshCw, FileCheck, ArrowRight, Check, Share2, AlertTriangle } from 'lucide-react';
import { Button } from '../common/Button';
import { formatFileSize } from '../../utils/formatFileSize';
import { useBeforeUnloadResult } from '../../hooks/useBeforeUnloadResult';

interface ProcessingSuccessProps {
  filename: string;
  originalSize?: number;
  outputSize?: number;
  reductionPercentage?: number;
  reductionNotes?: string;
  onDownload: () => void;
  onShare?: () => void;
  onReset: () => void;
  downloadLabel?: string;
  resetLabel?: string;
}

export const ProcessingSuccess: React.FC<ProcessingSuccessProps> = ({
  filename,
  originalSize,
  outputSize,
  reductionPercentage,
  reductionNotes,
  onDownload,
  onShare,
  onReset,
  downloadLabel = 'Download file',
  resetLabel = 'Start over',
}) => {
  const [hasDownloaded, setHasDownloaded] = useState(false);

  useBeforeUnloadResult(!hasDownloaded);

  const handleDownload = () => {
    onDownload();
    setHasDownloaded(true);
  };

  const handleReset = () => {
    setHasDownloaded(true);
    onReset();
  };

  return (
    <div className="crop-mark-sheet paper-sheet-shadow p-7 sm:p-8 text-center max-w-md mx-auto select-none">
      <span className="crop-marks-bottom" aria-hidden="true" />

      <div className="w-11 h-11 rounded-control bg-[var(--success-bg)] text-[var(--success-fg)] flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-6 h-6 stroke-[2]" />
      </div>

      <h2 className="font-headline text-[1.375rem] font-bold text-[var(--text-1)] mb-1 tracking-[-0.02em]">
        Document ready
      </h2>
      <p className="text-body-sm text-[var(--text-2)] mb-5">
        Processed locally in memory on your device.
      </p>

      <div className="bg-[var(--bg-window)] border border-[var(--border)] rounded-control p-3.5 mb-5 text-left flex items-center gap-3">
        <div className="w-9 h-9 rounded-control bg-[var(--bg-inset)] flex items-center justify-center text-[var(--success-fg)] shrink-0 border border-[var(--border-subtle)]">
          <FileCheck className="w-4 h-4 stroke-[2]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-body-sm font-medium text-[var(--text-1)] truncate" title={filename}>
            {filename}
          </div>

          <div className="font-mono text-xs text-[var(--text-2)] flex flex-wrap items-center gap-2 mt-1 tabular-nums">
            {originalSize !== undefined && outputSize !== undefined ? (
              <span className="flex items-center gap-1.5 tabular-nums">
                <span className="line-through opacity-70">{formatFileSize(originalSize)}</span>
                <ArrowRight className="w-3 h-3 text-[var(--text-3)]" />
                <span className="font-semibold text-[var(--text-1)]">{formatFileSize(outputSize)}</span>
              </span>
            ) : outputSize !== undefined ? (
              <span className="tabular-nums">Size: {formatFileSize(outputSize)}</span>
            ) : null}

            {reductionPercentage !== undefined && reductionPercentage > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--success-bg)] text-[var(--success-fg)] font-semibold text-xs tabular-nums leading-none">
                -{reductionPercentage}%
              </span>
            )}
          </div>
        </div>
      </div>

      {hasDownloaded && (
        <div data-testid="downloaded-status-badge" className="mb-4 py-2 px-3 rounded-control bg-[var(--success-bg)] border border-[var(--success-fg)]/20 text-[var(--success-fg)] text-xs font-medium flex items-center justify-center gap-2">
          <Check className="w-3.5 h-3.5" />
          <span>Saved to your device · kept in memory</span>
        </div>
      )}

      {reductionNotes && (
        <div className="mb-5 p-3.5 rounded-control bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 text-[var(--warning-fg)] text-left flex items-start gap-2.5 text-body-sm">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{reductionNotes}</span>
        </div>
      )}

      <div className="space-y-2.5">
        <Button
          onClick={handleDownload}
          variant="primary"
          size="lg"
          className="w-full"
          data-testid="primary-download-button"
          leftIcon={<Download className="w-4 h-4" />}
        >
          {hasDownloaded ? 'Download again' : downloadLabel}
        </Button>

        {onShare && (
          <Button
            onClick={onShare}
            variant="secondary"
            size="md"
            className="w-full"
            data-testid="share-file-button"
            leftIcon={<Share2 className="w-4 h-4" />}
          >
            Share / Save to files
          </Button>
        )}

        <Button
          onClick={handleReset}
          variant="ghost"
          size="md"
          className="w-full"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {resetLabel}
        </Button>
      </div>
    </div>
  );
};
