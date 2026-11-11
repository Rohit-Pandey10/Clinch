import React from 'react';
import { Loader2, XCircle } from 'lucide-react';
import { Button } from '../common/Button';

interface ProcessingIndicatorProps {
  progress?: number; // 0 to 100
  statusText?: string;
  subText?: string;
  countText?: string;
  onCancel?: () => void;
  cancelLabel?: string;
}

export const ProcessingIndicator: React.FC<ProcessingIndicatorProps> = ({
  progress,
  statusText = 'Processing document...',
  subText = 'Executing local operations in memory on your device.',
  countText,
  onCancel,
  cancelLabel = 'Cancel',
}) => {
  const clampPercent = progress !== undefined ? Math.min(100, Math.max(0, Math.round(progress))) : undefined;

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      window.dispatchEvent(new CustomEvent('cancel-processing'));
    }
  };

  return (
    <div
      role="progressbar"
      aria-valuenow={clampPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={statusText}
      className="mac-glass-window rounded-card p-6 text-center max-w-md mx-auto shadow-lg border border-border animate-in fade-in duration-150 select-none"
    >
      <div className="w-12 h-12 rounded-full bg-accent/10 text-accent flex items-center justify-center mx-auto mb-3">
        <Loader2 className="w-6 h-6 animate-spin stroke-[2]" />
      </div>

      {/* Title: 20px / 600 (Section 4.C) */}
      <h2 className="text-xl font-semibold text-text-1 mb-1.5 tracking-tight">
        {statusText}
      </h2>

      {/* Step text: 15px secondary (Section 4.C) */}
      <p className="text-base text-text-2 mb-4 leading-relaxed">
        {subText}
      </p>

      {/* Determinate 6px Rounded Progress Bar tied to REAL progress (Section 4.C) */}
      {clampPercent !== undefined && (
        <div className="space-y-1.5 max-w-xs mx-auto mb-4">
          <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-accent h-full transition-all duration-150 ease-out rounded-full"
              style={{ width: `${clampPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-sm text-text-3 tabular-nums font-normal">
            <span>{countText || ''}</span>
            <span className="ml-auto">{clampPercent}%</span>
          </div>
        </div>
      )}

      {/* Cancel as a secondary button (Section 4.C) */}
      <div className="mt-4 pt-3 border-t border-border flex justify-center">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleCancel}
          leftIcon={<XCircle className="w-4 h-4 stroke-[2]" />}
        >
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
};
