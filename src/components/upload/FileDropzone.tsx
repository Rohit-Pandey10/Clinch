import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { LOCAL_LIMITS } from '../../config/limits';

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
  if (!accept) return `PDF up to ${LOCAL_LIMITS.pdfWarnMB} MB · Local only`;
  if (accept.includes('image')) return `JPG, PNG, WebP up to ${LOCAL_LIMITS.imageLabelMB} MB · Local only`;
  if (accept.includes('word') || accept.includes('docx')) return `DOCX up to ${LOCAL_LIMITS.docxMaxMB} MB · Local only`;
  if (accept.includes('presentation') || accept.includes('powerpoint')) return `PPTX up to ${LOCAL_LIMITS.pptxMaxMB} MB · Local only`;
  if (accept.includes('sheet') || accept.includes('excel') || accept.includes('csv')) return `XLSX, XLS, CSV up to ${LOCAL_LIMITS.sheetMaxMB} MB · Local only`;
  return `PDF up to ${LOCAL_LIMITS.pdfWarnMB} MB · Local only`;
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
      data-dragging={isDragging ? 'true' : 'false'}
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      tabIndex={0}
      role="region"
      aria-label="File upload dropzone"
      className={`crop-mark-sheet paper-sheet-shadow group cursor-pointer px-6 sm:px-8 py-10 sm:py-12 text-center flex flex-col items-center justify-center min-h-[240px] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none select-none ${
        isShaking ? 'dropzone-shake' : ''
      } ${className}`}
    >
      <span className="crop-marks-bottom" aria-hidden="true" />

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
        aria-hidden="true"
      />

      <div
        className={`w-11 h-11 rounded-control border border-[var(--border)] flex items-center justify-center mb-4 transition-all duration-150 pointer-events-none ${
          isDragging
            ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--primary-fg)] -translate-y-0.5'
            : 'bg-[var(--bg-inset)] text-[var(--text-1)]'
        }`}
      >
        <UploadCloud className="w-5 h-5 stroke-[1.75]" />
      </div>

      <h2 className="font-headline text-xl font-semibold text-[var(--text-1)] mb-4 tracking-[-0.02em]">
        {isDragging ? 'Release to add' : title}
      </h2>

      <div className="flex flex-col sm:flex-row items-center gap-3 mb-5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="h-10 px-5 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-label-lg hover:bg-[var(--primary-hover)] active:scale-[0.97] transition-all duration-150 ease-out pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          Choose files
        </button>
        <span className="font-body text-caption text-[var(--text-2)] pointer-events-none">
          or drop files anywhere inside the marks
        </span>
      </div>

      <div className="font-mono text-xs text-[var(--text-3)] tabular-nums pointer-events-none">
        {acceptedText}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 text-xs text-[var(--danger-fg)] bg-[var(--danger-bg)] px-3.5 py-2 rounded-control border border-[var(--danger-fg)]/25 max-w-md"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium text-left">{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
