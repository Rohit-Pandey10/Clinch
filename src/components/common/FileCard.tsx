import React from 'react';
import { FileText, X } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';

export interface FileCardProps {
  file: File | { name: string; size?: number; pageCount?: number };
  onRemove?: () => void;
  pageCount?: number;
  className?: string;
}

export const FileCard: React.FC<FileCardProps> = ({
  file,
  onRemove,
  pageCount,
  className = '',
}) => {
  const displayPages = pageCount ?? ('pageCount' in file ? file.pageCount : undefined);
  const sizeText = file.size !== undefined ? formatFileSize(file.size) : null;

  return (
    <div
      className={`mac-glass-window rounded-card p-3.5 flex items-center justify-between border border-border bg-bg-card shadow-xs ${className}`}
      data-testid="file-card"
    >
      <div className="flex items-center gap-3 min-w-0 pr-2">
        <div className="w-9 h-9 rounded-[8px] bg-accent/10 text-accent flex items-center justify-center shrink-0 border border-border">
          <FileText className="w-5 h-5 stroke-[1.8]" />
        </div>
        <div className="min-w-0">
          <span className="text-base font-medium text-text-1 truncate block" title={file.name}>
            {file.name}
          </span>
          <div className="text-caption text-text-2 tabular-nums flex items-center gap-2">
            {sizeText && <span>{sizeText}</span>}
            {displayPages !== undefined && (
              <>
                {sizeText && <span>·</span>}
                <span>{displayPages} {displayPages === 1 ? 'page' : 'pages'}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="min-h-[32px] px-2.5 py-1 rounded-[6px] text-caption text-text-2 hover:text-danger hover:bg-danger-bg transition-colors flex items-center gap-1 shrink-0"
          title="Remove file"
          aria-label="Remove file"
        >
          <X className="w-4 h-4 stroke-[2]" />
          <span className="hidden sm:inline">Remove</span>
        </button>
      )}
    </div>
  );
};
