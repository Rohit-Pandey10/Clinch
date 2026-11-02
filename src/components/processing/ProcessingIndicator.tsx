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
  statusText = 'Processing your document...',
  subText = 'Executing local operations in memory on your device.',
  onCancel,
  cancelLabel = 'Cancel operation',
}) => {
  return (
    <div className="bg-surface rounded-card border border-border p-8 text-center max-w-md mx-auto shadow-card">
      <div className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>

      <h3 className="text-base font-semibold text-main mb-1">
        {statusText}
      </h3>
      <p className="text-xs text-muted mb-6 leading-relaxed">
        {subText}
      </p>

      {progress !== undefined && (
        <div className="space-y-2">
          <div className="w-full bg-surface-muted rounded-full h-2 overflow-hidden border border-border">
            <div
              className="bg-primary h-full transition-all duration-200 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="text-[11px] font-mono text-muted text-right">
            {Math.round(progress)}%
          </div>
        </div>
      )}

      {onCancel && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-muted hover:text-danger underline font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none rounded"
          >
            {cancelLabel}
          </button>
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-border flex items-center justify-center gap-1.5 text-[11px] text-muted">
        <Shield className="w-3.5 h-3.5 text-success" />
        <span>100% Client-Side • In-Memory Processing</span>
      </div>
    </div>
  );
};
