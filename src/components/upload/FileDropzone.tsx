import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  description?: string;
  maxFiles?: number;
  acceptedChips?: string[];
  acceptedSentence?: string;
  className?: string;
}

function parseAcceptChips(accept?: string): string[] {
  if (!accept) return ['.pdf'];
  const parts = accept.split(',').map((p) => p.trim());
  const extensions = parts
    .filter((p) => p.startsWith('.'))
    .map((p) => p.toLowerCase());

  if (extensions.length > 0) {
    return Array.from(new Set(extensions));
  }

  if (accept.includes('presentation') || accept.includes('powerpoint')) return ['.pptx'];
  if (accept.includes('word') || accept.includes('docx')) return ['.docx'];
  if (accept.includes('sheet') || accept.includes('excel') || accept.includes('csv')) return ['.xlsx', '.xls', '.csv'];
  if (accept.includes('image')) return ['.jpg', '.png', '.webp'];

  return ['.pdf'];
}

function getAcceptedSentence(accept?: string, customSentence?: string): string {
  if (customSentence) return customSentence;
  if (!accept) return 'Accepts PDF files up to 150 MB';
  if (accept.includes('image')) return 'Accepts JPG, PNG, and WebP images up to 100 MB';
  if (accept.includes('word') || accept.includes('docx')) return 'Accepts Word (.docx) documents up to 50 MB';
  if (accept.includes('presentation') || accept.includes('powerpoint')) return 'Accepts PowerPoint (.pptx) presentations up to 50 MB';
  if (accept.includes('sheet') || accept.includes('excel') || accept.includes('csv')) return 'Accepts Excel (.xlsx) and CSV files up to 50 MB';
  return 'Accepts PDF files up to 150 MB';
}

function isFileAccepted(file: File, acceptedChips: string[], accept?: string): boolean {
  const fileName = file.name.toLowerCase();
  const matchesExt = acceptedChips.some((ext) => fileName.endsWith(ext));
  if (matchesExt) return true;

  if (accept && file.type) {
    const parts = accept.split(',').map((p) => p.trim().toLowerCase());
    if (parts.includes(file.type.toLowerCase())) return true;
  }

  if (acceptedChips.includes('.pptx') && (fileName.endsWith('.ppt') || fileName.endsWith('.pps') || file.type.includes('powerpoint') || file.type.includes('presentation'))) {
    return true;
  }
  if (acceptedChips.includes('.docx') && (fileName.endsWith('.doc') || file.type.includes('msword') || file.type.includes('word'))) {
    return true;
  }
  if (acceptedChips.includes('.xlsx') && (fileName.endsWith('.xls') || fileName.endsWith('.csv') || file.type.includes('spreadsheet') || file.type.includes('excel') || file.type.includes('csv'))) {
    return true;
  }
  // Allow PDF drops on office converters so upfront validation can suggest right tool
  if ((acceptedChips.includes('.pptx') || acceptedChips.includes('.docx') || acceptedChips.includes('.xlsx')) && (fileName.endsWith('.pdf') || file.type === 'application/pdf')) {
    return true;
  }

  return false;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFilesSelected,
  accept = '.pdf,application/pdf',
  multiple = false,
  title = 'Select a PDF file',
  maxFiles,
  acceptedChips: customChips,
  acceptedSentence: customSentence,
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

  const acceptedText = useMemo(() => {
    return getAcceptedSentence(accept, customSentence);
  }, [accept, customSentence]);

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

      if (maxFiles && filesArray.length > maxFiles) {
        setErrorMessage(`Please upload at most ${maxFiles} file${maxFiles > 1 ? 's' : ''}.`);
        triggerShake();
        return;
      }

      const invalidFiles = filesArray.filter((file) => !isFileAccepted(file, chips, accept));
      if (invalidFiles.length > 0) {
        const invalidNames = invalidFiles.map((f) => f.name).slice(0, 2).join(', ');
        const extraCount = invalidFiles.length > 2 ? ` and ${invalidFiles.length - 2} more` : '';
        setErrorMessage(`Unsupported format: ${invalidNames}${extraCount}.`);
        triggerShake();
        return;
      }

      onFilesSelected(filesArray);
    },
    [maxFiles, chips, accept, triggerShake, onFilesSelected]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFileList(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFileList(e.target.files);
    }
    e.target.value = '';
  };

  useEffect(() => {
    const el = dropzoneRef.current;
    if (!el) return;

    const onNativeDrop = (e: DragEvent) => {
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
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
      className={`relative group cursor-pointer rounded-2xl border-[1.5px] border-dashed transition-all duration-150 px-6 py-8 sm:py-10 text-center flex flex-col items-center justify-center min-h-[220px] max-h-[300px] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none select-none relative overflow-hidden ${
        isShaking ? 'dropzone-shake' : ''
      } ${
        isDragging
          ? 'border-[var(--accent)] bg-[var(--accent)]/5 scale-[1.004] ring-2 ring-[var(--accent)]/20'
          : 'border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)]/40 hover:border-[var(--text-2)] shadow-subtle'
      } ${className}`}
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

      {/* Upload Icon Tile */}
      <div
        className={`w-11 h-11 rounded-xl border border-[var(--border-subtle)] shadow-xs flex items-center justify-center mb-3 transition-all duration-150 pointer-events-none ${
          isDragging
            ? 'scale-105 bg-[var(--accent)]/20 border-[var(--accent)] text-[var(--accent)]'
            : 'bg-[var(--bg-inset)] text-[var(--text-1)] group-hover:scale-105'
        }`}
      >
        <UploadCloud className="w-5 h-5 stroke-[1.8]" />
      </div>

      {/* Title */}
      <h2 className="text-base sm:text-lg font-medium text-[var(--text-1)] mb-3 tracking-tight">
        {isDragging ? 'Release to add' : title}
      </h2>

      {/* Action Cluster: One solid high-contrast primary button + helper "or drop a file here" */}
      <div className="flex flex-col sm:flex-row items-center gap-2 mb-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="px-4 py-2 rounded-lg bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-medium text-xs shadow-sm hover:opacity-90 active:scale-[0.98] transition-all pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          Choose files
        </button>
        <span className="text-xs text-[var(--text-2)] pointer-events-none">
          or drop files here
        </span>
      </div>

      {/* Plain-text accepted types line */}
      <div className="text-xs text-[var(--text-3)] font-normal max-w-md pointer-events-none">
        {acceptedText}
      </div>

      {/* Invalid File Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 text-xs text-[var(--danger-fg)] bg-[var(--danger-bg)] px-3.5 py-1.5 rounded-lg border border-[var(--danger-fg)]/20 max-w-md animate-in fade-in duration-150"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium text-left">{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
