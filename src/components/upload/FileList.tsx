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
    <div className="mac-inset-group w-full">
      {files.map((file, index) => {
        const isImage = file.type.startsWith('image/');

        return (
          <div
            key={file.id}
            className="mac-inset-row group hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {showOrderControls && (
                <div className="flex items-center gap-0.5 text-mac-tertiary">
                  <button
                    onClick={() => onMoveUp && onMoveUp(index)}
                    disabled={index === 0}
                    className="p-1 rounded-control hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-20 transition-colors"
                    title="Move earlier"
                    aria-label={`Move ${file.name} up`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onMoveDown && onMoveDown(index)}
                    disabled={index === files.length - 1}
                    className="p-1 rounded-control hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-20 transition-colors"
                    title="Move later"
                    aria-label={`Move ${file.name} down`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Finder-style File Icon */}
              <div className="w-8 h-8 rounded-[6px] bg-black/5 dark:bg-white/10 border border-mac-separator flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                {isImage && file.previewUrl ? (
                  <img src={file.previewUrl} alt={file.name} className="w-full h-full object-cover" />
                ) : isImage ? (
                  <ImageIcon className="w-4 h-4 text-mac-secondary stroke-[1.75]" />
                ) : (
                  <FileText className="w-4 h-4 text-mac-accent stroke-[1.75]" />
                )}
              </div>

              {/* Metadata */}
              <div className="min-w-0">
                <div className="text-xs font-medium text-mac-text truncate max-w-xs sm:max-w-md">
                  {file.name}
                </div>
                <div className="text-[11px] text-mac-tertiary flex items-center gap-2">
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

            {/* Remove button on hover */}
            <button
              onClick={() => onRemove(file.id)}
              className="w-7 h-7 flex items-center justify-center text-mac-tertiary hover:text-danger hover:bg-danger/10 rounded-control transition-colors opacity-80 group-hover:opacity-100"
              title="Remove file"
              aria-label={`Remove ${file.name}`}
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
