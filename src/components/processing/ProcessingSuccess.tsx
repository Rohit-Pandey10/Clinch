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
  downloadLabel = 'Download Ready Document',
  resetLabel = 'Start over',
}) => {
  const [hasDownloaded, setHasDownloaded] = useState(false);

  // Results safety: Warn before leaving if document hasn't been saved yet
  useBeforeUnloadResult(!hasDownloaded);

  const handleDownload = () => {
    onDownload();
    setHasDownloaded(true);
  };

  const handleReset = () => {
    setHasDownloaded(true); // dismiss unload warning
    onReset();
  };

  return (
    <div className="mac-glass-window rounded-card p-6 text-center max-w-md mx-auto shadow-2xl border border-border animate-in slide-in-from-top-4 duration-150 select-none">
      {/* 32px Success Icon (Section 4.D) */}
      <div className="w-12 h-12 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto mb-3">
        <CheckCircle2 className="w-8 h-8 stroke-[2]" />
      </div>

      {/* Title: 22px / 600 (Section 4.D) */}
      <h2 className="text-[1.375rem] font-semibold text-text-1 mb-1 tracking-tight">
        Document ready
      </h2>
      <p className="text-base text-text-2 mb-5">
        Processed locally in memory on your device.
      </p>

      {/* Grouped list (name, original size, new size, saved) (Section 4.D) */}
      <div className="mac-inset-group p-3.5 mb-5 text-left flex items-center gap-3">
        <div className="w-9 h-9 rounded-[8px] bg-bg-inset flex items-center justify-center text-text-1 shrink-0 border border-border">
          <FileCheck className="w-5 h-5 text-success stroke-[2]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-base font-medium text-text-1 truncate" title={filename}>
            {filename}
          </div>
          
          <div className="text-caption text-text-2 flex flex-wrap items-center gap-2 mt-1 tabular-nums">
            {originalSize !== undefined && outputSize !== undefined ? (
              <span className="flex items-center gap-1.5 tabular-nums">
                <span className="line-through opacity-70">{formatFileSize(originalSize)}</span>
                <ArrowRight className="w-3.5 h-3.5 text-text-3" />
                <span className="font-semibold text-text-1">{formatFileSize(outputSize)}</span>
              </span>
            ) : outputSize !== undefined ? (
              <span className="tabular-nums">Size: {formatFileSize(outputSize)}</span>
            ) : null}

            {reductionPercentage !== undefined && reductionPercentage > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-success/15 text-success font-semibold text-xs tabular-nums">
                -{reductionPercentage}% saved
              </span>
            )}
          </div>
        </div>
      </div>

      {hasDownloaded && (
        <div data-testid="downloaded-status-badge" className="mb-4 py-2 px-3 rounded-control bg-success/10 border border-success/20 text-success text-sm font-medium flex items-center justify-center gap-2">
          <Check className="w-4 h-4" />
          <span>Saved to your device · Document kept in memory</span>
        </div>
      )}

      {/* Visible warning callout at 15px with icon, never small italic text (Section 4.D) */}
      {reductionNotes && (
        <div className="mb-5 p-3.5 rounded-control bg-warning-bg border border-warning-text/30 text-warning-text text-left flex items-start gap-2.5 text-base">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{reductionNotes}</span>
        </div>
      )}

      <div className="space-y-2.5">
        {/* Primary Download button (Section 4.D) */}
        <Button
          onClick={handleDownload}
          variant="primary"
          size="lg"
          className="w-full text-base font-semibold"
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
            className="w-full text-base"
            data-testid="share-file-button"
            leftIcon={<Share2 className="w-4 h-4" />}
          >
            Share / Save to files
          </Button>
        )}

        {/* Secondary Start over button (Section 4.D) */}
        <Button
          onClick={handleReset}
          variant="secondary"
          size="md"
          className="w-full text-base"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {resetLabel}
        </Button>
      </div>
    </div>
  );
};
