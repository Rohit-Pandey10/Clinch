import React, { useState } from 'react';
import { 
  Download, 
  RefreshCw, 
  Sliders, 
  ChevronDown, 
  AlertTriangle,
  FileCheck,
  Split,
  Share2
} from 'lucide-react';
import { Button } from '../common/Button';
import { formatFileSize } from '../../utils/formatFileSize';
import { CompressionDetails } from '../../services/pdf/compress';
import { useBeforeUnloadResult } from '../../hooks/useBeforeUnloadResult';

interface CompressResultProps {
  fileName: string;
  originalSize: number;
  newSize: number;
  reductionPercentage: number;
  presetLabel: string;
  pagesCount: number;
  details: CompressionDetails;
  targetReached?: boolean;
  targetUnreachableNote?: string;
  thumbnails?: {
    originalDataUrl?: string;
    compressedDataUrl?: string;
  };
  onDownload: () => void;
  onShare?: () => void;
  onAdjustQuality: () => void;
  onReset: () => void;
  onSwitchToKeepText?: () => void;
}

export const CompressResult: React.FC<CompressResultProps> = ({
  fileName,
  originalSize,
  newSize,
  reductionPercentage,
  presetLabel,
  pagesCount,
  details,
  targetReached,
  targetUnreachableNote,
  thumbnails,
  onDownload,
  onShare,
  onAdjustQuality,
  onReset,
  onSwitchToKeepText,
}) => {
  const [showCompare, setShowCompare] = useState(false);
  const [sliderPosition, setSliderPosition] = useState(50); // percentage 0..100
  const [isDragging, setIsDragging] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);

  // Safety: Prevent accidental loss of unsaved compressed document
  useBeforeUnloadResult(!hasDownloaded);

  const handleDownloadClick = () => {
    onDownload();
    setHasDownloaded(true);
  };

  const handleResetClick = () => {
    setHasDownloaded(true);
    onReset();
  };

  const savedBytes = Math.max(0, originalSize - newSize);

  const handleSliderMove = (clientX: number, rect: DOMRect) => {
    const x = clientX - rect.left;
    const pct = Math.min(100, Math.max(0, (x / rect.width) * 100));
    setSliderPosition(pct);
  };

  return (
    <div className="mac-glass-window rounded-[12px] p-6 max-w-lg mx-auto shadow-2xl border border-white/20 dark:border-white/10 select-none animate-in slide-in-from-top-4 duration-150 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-mac-separator/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[6px] bg-success/15 text-success flex items-center justify-center shrink-0">
            <FileCheck className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-mac-text">
              Document Compressed
            </h3>
            <p className="text-[11px] text-mac-secondary">
              Processed on your device
            </p>
          </div>
        </div>

        {reductionPercentage > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-success/15 text-success font-semibold text-xs tabular-nums">
            -{reductionPercentage}%
          </span>
        )}
      </div>

      {/* Target Size Status Banner */}
      {targetReached === false && (
        <div data-testid="target-size-unreached-alert" className="p-3 rounded-[8px] bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{targetUnreachableNote || 'Target size could not be reached without making text unreadable. Compressed to closest readable size.'}</span>
        </div>
      )}
      {targetReached === true && (
        <div data-testid="target-size-reached-badge" className="p-2.5 rounded-[8px] bg-success/10 border border-success/20 text-success text-xs font-medium flex items-center gap-2">
          <FileCheck className="w-4 h-4 shrink-0" />
          <span>✓ Target file size reached successfully</span>
        </div>
      )}

      {/* B8: "Get Info" Grouped List (System Settings style) */}
      <div className="rounded-[10px] border border-mac-separator/60 bg-black/[0.02] dark:bg-white/[0.02] overflow-hidden text-xs">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-mac-separator/40">
          <span className="text-mac-secondary">Name</span>
          <span className="font-medium text-mac-text truncate max-w-[240px]" title={fileName}>
            {fileName}
          </span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-mac-separator/40">
          <span className="text-mac-secondary">Original size</span>
          <span className="text-mac-text font-medium tabular-nums">
            {formatFileSize(originalSize)}
          </span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-mac-separator/40">
          <span className="text-mac-secondary">New size</span>
          <span className="font-semibold text-mac-text tabular-nums">
            {formatFileSize(newSize)}
          </span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-mac-separator/40">
          <span className="text-mac-secondary">Saved</span>
          <span className="font-semibold text-success tabular-nums">
            {formatFileSize(savedBytes)} ({reductionPercentage}%)
          </span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-mac-separator/40">
          <span className="text-mac-secondary">Quality</span>
          <span className="text-mac-text font-medium">
            {presetLabel}
          </span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-mac-secondary">Pages</span>
          <span className="text-mac-text font-medium tabular-nums">
            {pagesCount}
          </span>
        </div>
      </div>

      {/* B8: Visible Amber Banner: Text is not selectable */}
      {details.pagesConvertedToImages && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-[8px] text-xs text-mac-text flex items-start gap-2.5 animate-in fade-in duration-150">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <strong className="block font-semibold text-amber-500 mb-0.5">
              Pages were converted to images, so text can&apos;t be selected.
            </strong>
            <p className="text-[11px] text-mac-secondary leading-relaxed">
              To keep text crisp and searchable, choose Keep text mode.
            </p>
          </div>
          {onSwitchToKeepText && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSwitchToKeepText}
              className="shrink-0 text-xs ml-1"
            >
              Keep text mode
            </Button>
          )}
        </div>
      )}

      {/* Details Disclosure */}
      <details className="group rounded-[8px] border border-mac-separator/40 px-3 py-2 text-xs bg-black/[0.01] dark:bg-white/[0.01]">
        <summary className="cursor-pointer font-medium text-mac-secondary group-hover:text-mac-text flex items-center justify-between outline-none">
          <span>Technical details</span>
          <ChevronDown className="w-3.5 h-3.5 text-mac-tertiary transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-2.5 space-y-1.5 text-[11px] text-mac-secondary border-t border-mac-separator/40 mt-2">
          {details.dpi && (
            <div className="flex justify-between">
              <span>Resolution:</span>
              <span className="font-mono text-mac-text">{details.dpi} DPI</span>
            </div>
          )}
          {details.quality && (
            <div className="flex justify-between">
              <span>JPEG Quality:</span>
              <span className="font-mono text-mac-text">{Math.round(details.quality * 100)}%</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Duration:</span>
            <span className="font-mono text-mac-text">{(details.durationMs / 1000).toFixed(1)}s</span>
          </div>
          <div className="flex justify-between">
            <span>Pipeline:</span>
            <span className="font-mono text-mac-text">
              {details.mode === 'keep_text' ? 'Vector Object Stream' : 'Scan Auto-Levels & Downsample'}
            </span>
          </div>
        </div>
      </details>

      {/* A3: Draggable Before/After Preview of Page 1 (Lazy Rendered) */}
      {thumbnails?.originalDataUrl && thumbnails?.compressedDataUrl && (
        <div>
          <button
            type="button"
            onClick={() => setShowCompare(prev => !prev)}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-mac-secondary hover:text-mac-text transition-colors rounded-[6px] border border-mac-separator/40"
          >
            <Split className="w-3.5 h-3.5" />
            <span>{showCompare ? 'Hide Comparison' : 'Compare Page 1 Before & After (100% Zoom)'}</span>
          </button>

          {showCompare && (
            <div className="mt-3 p-3 bg-black/5 dark:bg-white/5 rounded-[8px] border border-mac-separator/60 animate-in fade-in duration-150">
              <div className="text-[11px] text-mac-secondary mb-2 flex items-center justify-between">
                <span>Original (Left)</span>
                <span>Drag slider to compare</span>
                <span>Compressed (Right)</span>
              </div>

              <div 
                className="relative w-full h-[260px] overflow-hidden rounded-[6px] border border-mac-separator cursor-ew-resize select-none bg-white"
                onMouseMove={(e) => {
                  if (e.buttons === 1) {
                    handleSliderMove(e.clientX, e.currentTarget.getBoundingClientRect());
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches[0]) {
                    handleSliderMove(e.touches[0].clientX, e.currentTarget.getBoundingClientRect());
                  }
                }}
                onClick={(e) => {
                  handleSliderMove(e.clientX, e.currentTarget.getBoundingClientRect());
                }}
              >
                {/* Original Page 1 Image (Underneath) */}
                <img
                  src={thumbnails.originalDataUrl}
                  alt="Original Page 1"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />

                {/* Compressed Page 1 Image (Clipped on top) */}
                <div 
                  className="absolute inset-y-0 right-0 overflow-hidden"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <img
                    src={thumbnails.compressedDataUrl}
                    alt="Compressed Page 1"
                    className="absolute inset-y-0 right-0 h-full max-w-none pointer-events-none"
                    style={{ 
                      width: '100%', 
                      transform: `translateX(-${sliderPosition}%)` 
                    }}
                  />
                </div>

                {/* Draggable Divider Line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-mac-accent pointer-events-none shadow-md"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white dark:bg-[#1E1E1E] border border-mac-accent shadow-lg flex items-center justify-center text-[10px] text-mac-accent font-bold">
                    ↔
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* B7: Action Buttons: side by side, primary on right, equal heights */}
      {hasDownloaded && (
        <div data-testid="compress-downloaded-status" className="py-1 px-2.5 rounded-[6px] bg-success/10 border border-success/20 text-success text-[11px] font-medium flex items-center justify-center gap-1.5">
          <span>✓ Saved to your device · Document kept in memory</span>
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <Button
          variant="secondary"
          size="md"
          onClick={handleResetClick}
          className="w-full sm:w-auto"
        >
          Compress another file
        </Button>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* A3: Adjust quality button keeps file loaded */}
          <Button
            variant="secondary"
            size="md"
            onClick={onAdjustQuality}
            leftIcon={<Sliders className="w-3.5 h-3.5" />}
          >
            Adjust quality
          </Button>

          {onShare && (
            <Button
              variant="secondary"
              size="md"
              onClick={onShare}
              data-testid="compress-share-button"
              leftIcon={<Share2 className="w-3.5 h-3.5" />}
            >
              Share / Save to Files
            </Button>
          )}

          <Button
            variant="primary"
            size="md"
            onClick={handleDownloadClick}
            data-testid="compress-download-button"
            aria-label={hasDownloaded ? 'Download Again' : 'Download Compressed PDF'}
            leftIcon={<Download className="w-4 h-4" />}
          >
            {hasDownloaded ? 'Download Again' : 'Download'}
          </Button>
        </div>
      </div>
    </div>
  );
};
