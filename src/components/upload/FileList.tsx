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
                <div className="flex flex-col gap-0.5 text-secondary">
                  <button
                    onClick={() => onMoveUp && onMoveUp(index)}
                    disabled={index === 0}
                    className="p-1 hover:text-primary disabled:opacity-20 hover:bg-surface-muted rounded"
                    title="Move earlier"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onMoveDown && onMoveDown(index)}
                    disabled={index === files.length - 1}
                    className="p-1 hover:text-primary disabled:opacity-20 hover:bg-surface-muted rounded"
                    title="Move later"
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
              className="p-1.5 text-secondary hover:text-red-600 hover:bg-red-50 rounded-btn transition-colors shrink-0"
              title="Remove file"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

