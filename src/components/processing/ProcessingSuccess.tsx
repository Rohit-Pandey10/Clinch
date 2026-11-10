import React, { useState } from 'react';
import { CheckCircle2, Download, RefreshCw, FileCheck, ArrowRight, Check, Share2 } from 'lucide-react';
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
  resetLabel = 'Start Over',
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
    <div className="mac-glass-window rounded-mac p-6 text-center max-w-md mx-auto shadow-2xl border border-white/20 animate-in slide-in-from-top-4 duration-150 select-none">
      <div className="w-12 h-12 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto mb-3">
        <CheckCircle2 className="w-7 h-7 stroke-[2]" />
      </div>

      <h3 className="text-base font-semibold text-mac-text mb-1">
        Document Ready
      </h3>
      <p className="text-xs text-mac-secondary mb-5">
        Processed locally in memory on your device.
      </p>

      {/* File summary card with before -> after metrics */}
      <div className="mac-inset-group p-3 mb-5 text-left flex items-center gap-3">
        <div className="w-8 h-8 rounded-[6px] bg-black/5 dark:bg-white/10 flex items-center justify-center text-mac-text shrink-0 border border-mac-separator/60">
          <FileCheck className="w-4 h-4 text-success stroke-[2]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-mac-text truncate" title={filename}>
            {filename}
          </div>
          
          <div className="text-[11px] text-mac-secondary flex flex-wrap items-center gap-1.5 mt-1">
            {originalSize !== undefined && outputSize !== undefined ? (
              <span className="flex items-center gap-1.5 font-mono">
                <span className="line-through opacity-70">{formatFileSize(originalSize)}</span>
                <ArrowRight className="w-3 h-3 text-mac-tertiary" />
                <span className="font-semibold text-mac-text">{formatFileSize(outputSize)}</span>
              </span>
            ) : outputSize !== undefined ? (
              <span className="font-mono">Size: {formatFileSize(outputSize)}</span>
            ) : null}

            {reductionPercentage !== undefined && reductionPercentage > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-success/15 text-success font-semibold text-[10px]">
                -{reductionPercentage}% saved
              </span>
            )}
          </div>
        </div>
      </div>

      {hasDownloaded && (
        <div data-testid="downloaded-status-badge" className="mb-4 py-1.5 px-3 rounded-[6px] bg-success/10 border border-success/20 text-success text-xs font-medium flex items-center justify-center gap-1.5">
          <Check className="w-3.5 h-3.5" />
          <span>Saved to your device · Document kept in memory</span>
        </div>
      )}

      {reductionNotes && (
        <p className="text-[11px] text-mac-secondary mb-5 italic bg-black/5 dark:bg-white/5 p-2 rounded-control border border-mac-separator text-left">
          {reductionNotes}
        </p>
      )}

      <div className="space-y-2">
        <Button
          onClick={handleDownload}
          variant="primary"
          size="lg"
          className="w-full"
          data-testid="primary-download-button"
          leftIcon={<Download className="w-4 h-4" />}
        >
          {hasDownloaded ? 'Download Again' : downloadLabel}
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
            Share / Save to Files
          </Button>
        )}

        <Button
          onClick={handleReset}
          variant="secondary"
          size="sm"
          className="w-full"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {resetLabel}
        </Button>
      </div>
    </div>
  );
};
