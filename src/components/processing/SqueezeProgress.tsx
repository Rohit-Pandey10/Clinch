import React from 'react';
import { FileText, XCircle, ArrowDown, ArrowUp } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';

interface SqueezeProgressProps {
  progress: number; // 0 to 100
  currentPage?: number;
  totalPages?: number;
  originalSize?: number;
  fileName?: string;
  onCancel?: () => void;
  statusText?: string;
}

export const SqueezeProgress: React.FC<SqueezeProgressProps> = ({
  progress,
  currentPage,
  totalPages,
  originalSize,
  fileName,
  onCancel,
  statusText,
}) => {
  const clampPercent = Math.min(100, Math.max(0, Math.round(progress)));
  // Displacement of top and bottom plates: 0px at 0% to 16px at 100%
  const plateShift = (clampPercent / 100) * 16;
  // Elastic squeeze of document card
  const scaleY = 1 - (clampPercent / 100) * 0.16;
  const scaleX = 1 + (clampPercent / 100) * 0.05;

  const stepLabel =
    statusText ||
    (currentPage && totalPages
      ? `Optimizing page ${currentPage} of ${totalPages}`
      : 'Compressing document streams...');

  return (
    <div
      role="progressbar"
      aria-valuenow={clampPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Compressing document"
      className="mac-glass-window rounded-mac p-6 text-center max-w-md mx-auto shadow-2xl border border-white/20 select-none animate-in fade-in duration-150"
    >
      {/* Step Label */}
      <h3 className="text-[15px] font-semibold text-mac-text mb-1 tracking-tight">
        {stepLabel}
      </h3>
      <p className="text-xs text-mac-secondary mb-6">
        Local in-memory stream compression & image re-encoding
      </p>

      {/* SQUEEZE MECHANISM (CSS/SVG, < 4KB) */}
      <div className="relative w-full max-w-[280px] h-[170px] mx-auto flex flex-col items-center justify-between py-2 overflow-hidden">
        
        {/* Top Hydraulic Compression Plate */}
        <div
          className="w-full flex flex-col items-center z-10 transition-transform duration-150 ease-out"
          style={{ transform: `translateY(${plateShift}px)` }}
        >
          {/* Pressure Arrows */}
          <div className="flex items-center gap-6 text-mac-accent mb-1 opacity-80 animate-pulse">
            <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Pressure
            </span>
            <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>

          {/* Top Plate Bar */}
          <div className="w-full h-3 rounded-full bg-linear-to-b from-white/30 to-black/20 dark:from-white/20 dark:to-black/60 border border-white/30 shadow-md backdrop-blur-md flex items-center justify-around px-4">
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/80" />
            <span className="w-12 h-1 rounded-full bg-white/20" />
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/80" />
          </div>
        </div>

        {/* Center: Compressing Document Card */}
        <div
          className="relative z-0 w-[140px] h-[92px] rounded-[14px] bg-linear-to-b from-white/90 to-white/60 dark:from-[#252836] dark:to-[#1a1c26] border border-mac-separator dark:border-white/20 shadow-xl flex flex-col items-center justify-center p-2.5 transition-transform duration-150 ease-out"
          style={{
            transform: `scaleY(${scaleY}) scaleX(${scaleX})`,
          }}
        >
          <div className="w-8 h-8 rounded-[8px] bg-indigo-500/15 text-indigo-500 flex items-center justify-center mb-1">
            <FileText className="w-4 h-4 stroke-[2]" />
          </div>

          <div className="text-[11px] font-semibold text-mac-text truncate max-w-[120px]">
            {fileName || 'Document.pdf'}
          </div>

          {originalSize !== undefined && (
            <div className="text-[10px] font-mono text-mac-secondary mt-0.5">
              {formatFileSize(originalSize)}
            </div>
          )}

          {/* Squeeze Glow / Vise highlight */}
          <div
            className="absolute inset-0 rounded-[14px] border border-indigo-500/30 pointer-events-none transition-opacity duration-150"
            style={{ opacity: clampPercent / 100 }}
          />
        </div>

        {/* Bottom Hydraulic Compression Plate */}
        <div
          className="w-full flex flex-col items-center z-10 transition-transform duration-150 ease-out"
          style={{ transform: `translateY(-${plateShift}px)` }}
        >
          {/* Bottom Plate Bar */}
          <div className="w-full h-3 rounded-full bg-linear-to-t from-white/30 to-black/20 dark:from-white/20 dark:to-black/60 border border-white/30 shadow-md backdrop-blur-md flex items-center justify-around px-4">
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/80" />
            <span className="w-12 h-1 rounded-full bg-white/20" />
            <span className="w-1.5 h-1.5 rounded-full bg-mac-accent/80" />
          </div>

          {/* Upward Arrows */}
          <div className="flex items-center gap-6 text-mac-accent mt-1 opacity-80 animate-pulse">
            <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              {clampPercent}%
            </span>
            <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>

      </div>

      {/* Reduced-motion fallback progress bar */}
      <div className="mt-4 max-w-xs mx-auto space-y-1.5">
        <div className="w-full bg-black/10 dark:bg-white/15 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-mac-accent h-full transition-all duration-150 ease-out rounded-full"
            style={{ width: `${clampPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono text-mac-secondary">
          <span>{currentPage && totalPages ? `Page ${currentPage}/${totalPages}` : 'Processing'}</span>
          <span>{clampPercent}%</span>
        </div>
      </div>

      {/* Cancel Button */}
      {onCancel && (
        <div className="mt-5 pt-3 border-t border-mac-separator/40 dark:border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs text-mac-secondary hover:text-danger font-medium transition-colors focus-visible:ring-2 focus-visible:ring-danger rounded-control px-2 py-1 outline-none"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel Compression</span>
          </button>
        </div>
      )}
    </div>
  );
};

