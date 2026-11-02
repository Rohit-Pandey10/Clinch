import React from 'react';
import { CheckCircle2, Download, RefreshCw, FileCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { formatFileSize } from '../../utils/formatFileSize';

interface ProcessingSuccessProps {
  filename: string;
  outputSize?: number;
  reductionPercentage?: number;
  reductionNotes?: string;
  onDownload: () => void;
  onReset: () => void;
  downloadLabel?: string;
}

export const ProcessingSuccess: React.FC<ProcessingSuccessProps> = ({
  filename,
  outputSize,
  reductionPercentage,
  reductionNotes,
  onDownload,
  onReset,
  downloadLabel = 'Download Ready Document',
}) => {
  return (
    <div className="bg-surface rounded-card border border-border p-8 text-center max-w-md mx-auto shadow-elevated">
      <div className="w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-8 h-8" />
      </div>

      <h3 className="text-lg font-semibold text-main mb-1">
        Document Ready!
      </h3>
      <p className="text-xs text-muted mb-6">
        Your file was processed locally in memory.
      </p>

      {/* File summary pill */}
      <div className="bg-surface-muted rounded-btn p-3.5 mb-6 text-left border border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface flex items-center justify-center text-main shrink-0 border border-border">
          <FileCheck className="w-5 h-5 text-success" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-main truncate">
            {filename}
          </div>
          <div className="text-[11px] text-muted flex items-center gap-2 mt-0.5">
            {outputSize !== undefined && (
              <span>Size: {formatFileSize(outputSize)}</span>
            )}
            {reductionPercentage !== undefined && reductionPercentage > 0 && (
              <span className="text-success font-medium">
                (-{reductionPercentage}%)
              </span>
            )}
          </div>
        </div>
      </div>

      {reductionNotes && (
        <p className="text-[11px] text-muted mb-6 italic bg-surface-muted p-2.5 rounded border border-border">
          {reductionNotes}
        </p>
      )}

      <div className="space-y-3">
        <Button
          onClick={onDownload}
          variant="primary"
          size="lg"
          className="w-full"
          leftIcon={<Download className="w-4 h-4" />}
        >
          {downloadLabel}
        </Button>

        <Button
          onClick={onReset}
          variant="secondary"
          size="sm"
          className="w-full text-muted"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Process Another Document
        </Button>
      </div>
    </div>
  );
};
