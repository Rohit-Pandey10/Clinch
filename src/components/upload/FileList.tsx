import React from 'react';
import { FileText, Trash2, ArrowUp, ArrowDown, Image as ImageIcon } from 'lucide-react';
import { UploadedFile } from '../../types';
import { formatFileSize } from '../../utils/formatFileSize';

interface FileListProps {
  files: UploadedFile[];
  onRemove: (id: string) => void;
  onMoveUp?: (index: number) => void;
  onMoveDown?: (index: number) => void;
  showOrderControls?: boolean;
}

export const FileList: React.FC<FileListProps> = ({
  files,
  onRemove,
  onMoveUp,
  onMoveDown,
  showOrderControls = false,
}) => {
  if (files.length === 0) return null;

  return (
    <div className="space-y-2 w-full">
      {files.map((file, index) => {
        const isImage = file.type.startsWith('image/');

        return (
          <div
            key={file.id}
            className="flex items-center justify-between p-3 bg-surface rounded-card border border-border shadow-subtle hover:border-border-strong transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {showOrderControls && (
                <div className="flex flex-col gap-1 text-secondary">
                  <button
                    onClick={() => onMoveUp && onMoveUp(index)}
                    disabled={index === 0}
                    className="min-h-[22px] min-w-[36px] flex items-center justify-center p-1 hover:text-primary disabled:opacity-20 hover:bg-surface-muted rounded focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                    title="Move earlier"
                    aria-label={`Move ${file.name} up`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onMoveDown && onMoveDown(index)}
                    disabled={index === files.length - 1}
                    className="min-h-[22px] min-w-[36px] flex items-center justify-center p-1 hover:text-primary disabled:opacity-20 hover:bg-surface-muted rounded focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                    title="Move later"
                    aria-label={`Move ${file.name} down`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center shrink-0 overflow-hidden">
                {isImage && file.previewUrl ? (
                  <img src={file.previewUrl} alt={file.name} className="w-full h-full object-cover" />
                ) : isImage ? (
                  <ImageIcon className="w-5 h-5 text-secondary" />
                ) : (
                  <FileText className="w-5 h-5 text-accent" />
                )}
              </div>

              <div className="min-w-0">
                <div className="text-xs font-semibold text-primary truncate max-w-xs sm:max-w-md">
                  {file.name}
                </div>
                <div className="text-[11px] text-secondary flex items-center gap-2">
                  <span>{formatFileSize(file.size)}</span>
                  {file.pageCount !== undefined && (
                    <>
                      <span>•</span>
                      <span>{file.pageCount} page{file.pageCount === 1 ? '' : 's'}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => onRemove(file.id)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-secondary hover:text-red-600 hover:bg-red-50 rounded-btn transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              title="Remove file"
              aria-label={`Remove ${file.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
