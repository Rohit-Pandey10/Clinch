import React from 'react';
import { Loader2, Shield } from 'lucide-react';

interface ProcessingIndicatorProps {
  progress?: number; // 0 to 100
  statusText?: string;
  subText?: string;
  onCancel?: () => void;
  cancelLabel?: string;
}

export const ProcessingIndicator: React.FC<ProcessingIndicatorProps> = ({
  progress,
  statusText = 'Processing document...',
  subText = 'Executing local operations in memory on your device.',
  onCancel,
  cancelLabel = 'Cancel operation',
}) => {
  return (
    <div className="mac-glass-window rounded-mac p-6 text-center max-w-md mx-auto shadow-lg border border-white/20 animate-in fade-in duration-150">
      <div className="w-10 h-10 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mx-auto mb-3">
        <Loader2 className="w-5 h-5 animate-spin stroke-[2]" />
      </div>

      <h3 className="text-sm font-semibold text-mac-text mb-1">
        {statusText}
      </h3>
      <p className="text-xs text-mac-secondary mb-4 leading-relaxed">
        {subText}
      </p>

      {/* Thin rounded progress bar */}
      {progress !== undefined && (
        <div className="space-y-1.5 max-w-xs mx-auto">
          <div className="w-full bg-black/10 dark:bg-white/15 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-mac-accent h-full transition-all duration-150 ease-out rounded-full"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-mac-tertiary text-right">
            {Math.round(progress)}%
          </div>
        </div>
      )}

      {onCancel && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-mac-secondary hover:text-danger underline font-medium transition-colors"
          >
            {cancelLabel}
          </button>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-mac-separator flex items-center justify-center gap-1.5 text-[11px] text-mac-tertiary">
        <Shield className="w-3.5 h-3.5 text-success" />
        <span>100% Client-Side In-Memory Processing</span>
      </div>
    </div>
  );
};
