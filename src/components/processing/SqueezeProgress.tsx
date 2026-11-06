import React, { useMemo } from 'react';
import { FileText } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';
import { Button } from '../common/Button';

interface SqueezeProgressProps {
  progress: number; // 0 to 100
  currentPage?: number;
  totalPages?: number;
  estimatedSecondsRemaining?: number;
  originalSize?: number;
  fileName?: string;
  presetName?: string;
  onCancel?: () => void;
  statusText?: string;
}

export const SqueezeProgress: React.FC<SqueezeProgressProps> = ({
  progress,
  currentPage,
  totalPages,
  estimatedSecondsRemaining,
  originalSize,
  fileName,
  presetName = 'Recommended',
  onCancel,
  statusText,
}) => {
  const clampPercent = Math.min(100, Math.max(0, Math.round(progress)));
  const progressFrac = clampPercent / 100;

  // B9: plate gap = lerp(100%, 55%, progress) driven by real progress, minimum gap respected, card scaleY follows
  const maxShift = 24; // px displacement of each plate toward center
  const plateShift = progressFrac * maxShift;
  const cardScaleY = Math.max(0.55, 1 - progressFrac * 0.45);
  const cardScaleX = Math.min(1.12, 1 + progressFrac * 0.08);

  // Format estimated time remaining (A4, A5)
  const timeRemainingText = useMemo(() => {
    if (estimatedSecondsRemaining === undefined || estimatedSecondsRemaining <= 0) {
      if (clampPercent === 100) return 'Finishing up...';
      return '';
    }
    if (estimatedSecondsRemaining < 60) {
      return `about ${estimatedSecondsRemaining}s left`;
    }
    const mins = Math.ceil(estimatedSecondsRemaining / 60);
    return `about ${mins} min${mins > 1 ? 's' : ''} left`;
  }, [estimatedSecondsRemaining, clampPercent]);

  // A5: Show it once: "Compressing page 57 of 120"
  const progressHeadline = useMemo(() => {
    if (statusText) return statusText;
    if (currentPage && totalPages) {
      return `Compressing page ${currentPage} of ${totalPages}`;
    }
    return `Compressing... ${clampPercent}%`;
  }, [statusText, currentPage, totalPages, clampPercent]);

  return (
    <div
      role="progressbar"
      aria-valuenow={clampPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Compressing document"
      className="mac-glass-window rounded-[12px] p-6 text-center max-w-md mx-auto shadow-2xl border border-white/20 dark:border-white/10 select-none animate-in fade-in duration-150"
    >
      {/* A5: Progress headline shown once */}
      <h3 className="text-sm sm:text-[14px] font-semibold text-mac-text mb-1 tracking-tight">
        {progressHeadline}
      </h3>
      
      {/* Preset and file name with tooltip */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-mac-secondary mb-5">
        <span 
          className="truncate max-w-[200px]" 
          title={fileName || 'Document.pdf'}
        >
          {fileName || 'Document.pdf'}
        </span>
        <span>·</span>
        <span className="font-medium text-mac-text">
          {presetName}
        </span>
      </div>

      {/* B9: SQUEEZE MECHANISM (CSS/SVG driven by real progress, hidden on prefers-reduced-motion) */}
      <div className="hidden sm:flex relative w-full max-w-[280px] h-[160px] mx-auto flex-col items-center justify-between py-2 overflow-hidden">
        
        {/* Top Compression Plate: shifts down by plateShift */}
        <div
          className="w-full flex flex-col items-center z-10 transition-transform duration-100 ease-out"
          style={{ transform: `translateY(${plateShift}px)` }}
        >
          <div className="w-full h-3 rounded-full bg-gradient-to-b from-black/5 to-black/20 dark:from-white/20 dark:to-white/5 border border-black/10 dark:border-white/20 shadow-xs flex items-center justify-around px-4">
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/70" />
            <span className="w-12 h-1 rounded-full bg-white/30 dark:bg-white/10" />
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/70" />
          </div>
        </div>

        {/* Center: Compressing Document Card: scaleY follows lerp(100%, 55%, progress) */}
        <div
          className="relative z-0 w-[140px] h-[86px] rounded-[10px] bg-white dark:bg-[#252836] border border-mac-separator dark:border-white/15 shadow-md flex flex-col items-center justify-center p-2 transition-transform duration-100 ease-out"
          style={{
            transform: `scaleY(${cardScaleY}) scaleX(${cardScaleX})`,
          }}
        >
          <div className="w-7 h-7 rounded-[6px] bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-1">
            <FileText className="w-4 h-4 stroke-[2]" />
          </div>

          <div className="text-[11px] font-medium text-mac-text truncate max-w-[120px]">
            {fileName || 'Document.pdf'}
          </div>

          {originalSize !== undefined && (
            <div className="text-[10px] text-mac-secondary mt-0.5 tabular-nums">
              {formatFileSize(originalSize)}
            </div>
          )}
        </div>

        {/* Bottom Compression Plate: shifts up by plateShift */}
        <div
          className="w-full flex flex-col items-center z-10 transition-transform duration-100 ease-out"
          style={{ transform: `translateY(-${plateShift}px)` }}
        >
          <div className="w-full h-3 rounded-full bg-gradient-to-t from-black/5 to-black/20 dark:from-white/20 dark:to-white/5 border border-black/10 dark:border-white/20 shadow-xs flex items-center justify-around px-4">
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/70" />
            <span className="w-12 h-1 rounded-full bg-white/30 dark:bg-white/10" />
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/70" />
          </div>
        </div>

      </div>

      {/* B9: Thin 6px rounded progress bar */}
      <div className="mt-4 max-w-xs mx-auto space-y-1.5">
        <div className="w-full bg-black/10 dark:bg-white/15 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-mac-accent h-full transition-all duration-150 ease-out rounded-full"
            style={{ width: `${clampPercent}%` }}
          />
        </div>

        {/* Status Line: percentage and estimated time remaining */}
        <div className="flex items-center justify-between text-xs text-mac-secondary pt-0.5">
          <span className="tabular-nums font-medium text-mac-text">{clampPercent}%</span>
          {timeRemainingText && (
            <span className="text-mac-secondary">{timeRemainingText}</span>
          )}
        </div>
      </div>

      {/* A5: Cancel is a normal secondary button */}
      {onCancel && (
        <div className="mt-5 pt-3 border-t border-mac-separator/60">
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
};
