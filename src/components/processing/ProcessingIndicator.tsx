import React from 'react';
import { Loader2, XCircle } from 'lucide-react';
import { Button } from '../common/Button';

interface ProcessingIndicatorProps {
  progress?: number;
  statusText?: string;
  subText?: string;
  countText?: string;
  onCancel?: () => void;
  cancelLabel?: string;
}

export const ProcessingIndicator: React.FC<ProcessingIndicatorProps> = ({
  progress,
  statusText = 'Processing document…',
  subText = 'Working locally in browser memory. Nothing leaves your device.',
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
      className="crop-mark-sheet paper-sheet-shadow p-8 text-center max-w-md mx-auto select-none"
    >
      <span className="crop-marks-bottom" aria-hidden="true" />

      <div className="w-11 h-11 rounded-control bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center mx-auto mb-4">
        <Loader2 className="w-5 h-5 animate-spin stroke-[2]" />
      </div>

      <h2 className="font-headline text-headline-md font-semibold text-[var(--text-1)] mb-1.5">
        {statusText}
      </h2>

      <p className="text-body-sm text-[var(--text-2)] mb-5 leading-relaxed">
        {subText}
      </p>

      {clampPercent !== undefined && (
        <div className="space-y-2 max-w-xs mx-auto mb-5">
          <div className="w-full bg-[var(--bg-inset)] rounded-full h-1.5 overflow-hidden border border-[var(--border-subtle)]">
            <div
              className="bg-[var(--primary)] h-full transition-all duration-150 ease-out rounded-full"
              style={{ width: `${clampPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-xs text-[var(--text-3)] tabular-nums">
            <span>{countText || ''}</span>
            <span className="ml-auto">{clampPercent}%</span>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-[var(--border-subtle)] flex justify-center">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleCancel}
          leftIcon={<XCircle className="w-4 h-4 stroke-[1.75]" />}
        >
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
};
