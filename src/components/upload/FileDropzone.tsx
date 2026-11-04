import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { UploadCloud, Shield, AlertCircle, FilePlus, AlertTriangle } from 'lucide-react';
import { Button } from '../common/Button';

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  description?: string;
  maxFiles?: number;
  acceptedChips?: string[];
  className?: string;
}

/**
 * Extracts display chips from standard accept attribute or returns defaults
 */
function parseAcceptChips(accept?: string): string[] {
  if (!accept) return ['.pdf'];
  const parts = accept.split(',').map((p) => p.trim());
  const extensions = parts
    .filter((p) => p.startsWith('.'))
    .map((p) => p.toLowerCase());

  if (extensions.length > 0) {
    // Deduplicate
    return Array.from(new Set(extensions));
  }

  // Fallbacks based on common MIME types
  if (accept.includes('presentation') || accept.includes('powerpoint')) return ['.pptx'];
  if (accept.includes('word') || accept.includes('docx')) return ['.docx'];
  if (accept.includes('sheet') || accept.includes('excel') || accept.includes('csv')) return ['.xlsx', '.xls', '.csv'];
  if (accept.includes('image')) return ['.jpg', '.png', '.webp'];

  return ['.pdf'];
}

/**
 * Checks whether a given file matches the accept specification
 */
function isFileAccepted(file: File, acceptedChips: string[], accept?: string): boolean {
  const fileName = file.name.toLowerCase();
  // Check extension match against chips
  const matchesExt = acceptedChips.some((ext) => fileName.endsWith(ext));
  if (matchesExt) return true;

  // Check MIME type match if accept provided
  if (accept && file.type) {
    const parts = accept.split(',').map((p) => p.trim().toLowerCase());
    if (parts.includes(file.type.toLowerCase())) return true;
  }

  // Allow legacy office documents to pass to smart tool validators
  if (acceptedChips.includes('.pptx') && (fileName.endsWith('.ppt') || fileName.endsWith('.pps') || file.type.includes('powerpoint') || file.type.includes('presentation'))) {
    return true;
  }
  if (acceptedChips.includes('.docx') && (fileName.endsWith('.doc') || file.type.includes('msword') || file.type.includes('word'))) {
    return true;
  }

  return false;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFilesSelected,
  accept = '.pdf,application/pdf',
  multiple = false,
  title = 'Drop PDF files here',
  description = 'or choose files',
  maxFiles,
  acceptedChips: customChips,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const chips = useMemo(() => {
    return customChips && customChips.length > 0
      ? customChips
      : parseAcceptChips(accept);
  }, [customChips, accept]);

  const triggerShake = useCallback(() => {
    setIsShaking(true);
    const timer = setTimeout(() => setIsShaking(false), 450);
    return () => clearTimeout(timer);
  }, []);

  const processFileList = useCallback(
    (fileList: FileList | File[] | null) => {
      if (!fileList) return;
      const filesArray = Array.from(fileList);
      if (filesArray.length === 0) return;

      setErrorMessage(null);

      // Validate all files against accepted types
      const invalidFiles = filesArray.filter((file) => !isFileAccepted(file, chips, accept));

      if (invalidFiles.length > 0) {
        // Allow office tools (.pptx, .docx, .xlsx) to receive other dropped files
        // so their smart validators can show the calm legacy notice or recommended tool notice!
        const isOfficeTool = chips.some((c) =>
          ['.pptx', '.docx', '.xlsx', '.xls', '.csv', '.ppt', '.doc'].includes(c)
        );
        if (!isOfficeTool) {
          triggerShake();
          setErrorMessage(
            `Invalid file type. Only ${chips.join(', ')} files are accepted for this tool.`
          );
          return;
        }
      }

      // Check multiple constraint
      if (!multiple && filesArray.length > 1) {
        onFilesSelected([filesArray[0]]);
        return;
      }

      // Check maxFiles constraint
      if (maxFiles && filesArray.length > maxFiles) {
        setErrorMessage(`Maximum ${maxFiles} files allowed. Only first ${maxFiles} were selected.`);
        onFilesSelected(filesArray.slice(0, maxFiles));
        return;
      }

      onFilesSelected(filesArray);
    },
    [chips, accept, multiple, maxFiles, onFilesSelected, triggerShake]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only reset if leaving the container itself
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    let files: File[] = [];
    if (e.dataTransfer) {
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        files = Array.from(e.dataTransfer.files);
      } else if (e.dataTransfer.items) {
        for (let i = 0; i < e.dataTransfer.items.length; i++) {
          const item = e.dataTransfer.items[i];
          const f = item.getAsFile ? item.getAsFile() : null;
          if (f) files.push(f);
        }
      }
    }
    console.log('handleDrop called, files count:', files.length);
    if (files.length > 0) {
      processFileList(files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFileList(e.target.files);
    if (e.target) {
      e.target.value = '';
    }
  };

  // Clipboard paste support (Cmd/Ctrl + V)
  useEffect(() => {
    const handlePaste = (e: any) => {
      let files: File[] = [];
      const cb = e.clipboardData || e.detail?.clipboardData || (window as any).__pastedFiles;
      if (cb) {
        if (cb.files && cb.files.length > 0) {
          files = Array.from(cb.files);
        } else if (cb.items) {
          for (let i = 0; i < cb.items.length; i++) {
            const item = cb.items[i];
            const f = typeof item.getAsFile === 'function' ? item.getAsFile() : item;
            if (f instanceof File) files.push(f);
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        processFileList(files);
      }
    };

    window.addEventListener('paste', handlePaste as EventListener);

    return () => {
      window.removeEventListener('paste', handlePaste as EventListener);
    };
  }, [processFileList]);

  // Native drop listener support
  useEffect(() => {
    const el = dropzoneRef.current;
    if (!el) return;

    const onNativeDrop = (e: DragEvent) => {
      let files: File[] = [];
      const dt = e.dataTransfer as any;
      if (dt) {
        if (dt.files && dt.files.length > 0) {
          files = Array.from(dt.files);
        } else if (dt.items) {
          for (let i = 0; i < dt.items.length; i++) {
            const item = dt.items[i];
            const f = item.getAsFile ? item.getAsFile() : null;
            if (f) files.push(f);
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        processFileList(files);
      }
    };

    el.addEventListener('drop', onNativeDrop);
    return () => el.removeEventListener('drop', onNativeDrop);
  }, [processFileList]);

  return (
    <div
      ref={dropzoneRef}
      data-testid="file-dropzone"
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="region"
      aria-label="File upload dropzone"
      className={`relative group cursor-pointer rounded-[20px] border-[1.5px] border-dashed transition-all duration-150 p-8 sm:p-12 text-center flex flex-col items-center justify-center focus-visible:ring-2 focus-visible:ring-mac-accent focus-visible:outline-none select-none ${
        isShaking ? 'dropzone-shake' : ''
      } ${
        isDragging
          ? 'border-solid border-mac-accent bg-mac-accent/10 shadow-lg scale-[1.008]'
          : 'border-mac-separator dark:border-white/20 hover:border-mac-accent/60 bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
      } ${className}`}
      style={{
        backgroundImage: 'radial-gradient(circle, currentColor 1.2px, transparent 1.2px)',
        backgroundSize: '14px 14px',
        color: isDragging
          ? 'rgba(10, 132, 255, 0.28)'
          : 'rgba(128, 128, 128, 0.07)',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Centered 56px Squircle Icon Tile (Glass, lifts 2px and scales 1.04 on drag) */}
      <div
        className={`w-[56px] h-[56px] rounded-[13px] backdrop-blur-md border shadow-md flex items-center justify-center mb-4 transition-all duration-150 pointer-events-none ${
          isDragging
            ? 'scale-[1.04] -translate-y-0.5 bg-mac-accent/20 border-mac-accent/50 text-mac-accent shadow-lg'
            : 'bg-white/70 dark:bg-white/10 border-white/40 dark:border-white/20 text-mac-accent shadow-sm group-hover:scale-105'
        }`}
      >
        <UploadCloud className="w-7 h-7 stroke-[1.8]" />
      </div>

      {/* Title & Micro-interaction Text */}
      <div className="text-[16px] font-semibold text-mac-text mb-1 tracking-tight">
        {isDragging ? 'Release to add' : title}
      </div>

      {/* Secondary Line */}
      <p className="text-[13px] text-mac-secondary mb-4 max-w-sm">
        {isDragging ? (
          'Drop your files into PaperForge'
        ) : (
          <span>
            or{' '}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="text-mac-accent font-medium underline underline-offset-2 hover:opacity-80 focus:outline-none"
            >
              Choose Files
            </button>
          </span>
        )}
      </p>

      {/* Row of Accepted Type Chips */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2 pointer-events-none">
        <span className="text-[11px] text-mac-tertiary mr-1">Accepted:</span>
        {chips.map((chip) => (
          <span
            key={chip}
            className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/5 dark:bg-white/10 border border-mac-separator/60 dark:border-white/15 text-mac-secondary"
          >
            {chip}
          </span>
        ))}
      </div>

      {/* Micro-interaction: Invalid File Type Shake & Inline Message */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 text-xs text-danger bg-danger/10 px-3.5 py-2 rounded-control border border-danger/20 max-w-md animate-in fade-in duration-150"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium text-left">{errorMessage}</span>
        </div>
      )}

      {/* Privacy Guarantee Badge */}
      <div className="mt-4 pt-3 border-t border-mac-separator/40 dark:border-white/10 flex items-center gap-1.5 text-[11px] font-medium text-mac-tertiary">
        <Shield className="w-3.5 h-3.5 text-success shrink-0" />
        <span>100% Client-Side Processing • Never Leaves Device</span>
      </div>
    </div>
  );
};
