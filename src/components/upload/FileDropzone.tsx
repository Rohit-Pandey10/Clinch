import React, { useRef, useState } from 'react';
import { UploadCloud, Shield, AlertCircle, FilePlus } from 'lucide-react';
import { Button } from '../common/Button';

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  description?: string;
  maxFiles?: number;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFilesSelected,
  accept = '.pdf,application/pdf',
  multiple = false,
  title = 'Drop PDF files here',
  description = 'or choose files from your device',
  maxFiles,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const processFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const filesArray = Array.from(fileList);

    if (!multiple && filesArray.length > 1) {
      onFilesSelected([filesArray[0]]);
      return;
    }

    if (maxFiles && filesArray.length > maxFiles) {
      setErrorMsg(`Maximum ${maxFiles} files allowed. Only first ${maxFiles} were selected.`);
      onFilesSelected(filesArray.slice(0, maxFiles));
      return;
    }

    onFilesSelected(filesArray);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    processFileList(e.dataTransfer.files);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFileList(e.target.files);
    if (e.target) {
      e.target.value = '';
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`relative group cursor-pointer rounded-card border-2 border-dashed transition-all p-8 sm:p-10 text-center flex flex-col items-center justify-center focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
        isDragging
          ? 'border-primary bg-primary-soft/40 scale-[1.005]'
          : 'border-border hover:border-primary/50 bg-surface hover:bg-surface-muted/40 shadow-subtle'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />

      <div className="w-12 h-12 rounded-full bg-primary-soft flex items-center justify-center text-primary mb-3.5 group-hover:scale-105 transition-transform">
        <UploadCloud className="w-6 h-6" />
      </div>

      <h3 className="text-base font-semibold text-main mb-1">
        {title}
      </h3>
      <p className="text-xs text-muted mb-4 max-w-sm">
        {description}
      </p>

      <Button
        type="button"
        variant="primary"
        size="md"
        leftIcon={<FilePlus className="w-4 h-4" />}
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
      >
        Choose Files
      </Button>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-1.5 text-xs text-danger bg-danger/10 px-3 py-1.5 rounded border border-danger/20">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Privacy guarantee badge */}
      <div className="mt-5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
        <Shield className="w-3.5 h-3.5 text-success shrink-0" />
        <span>Files stay on your machine. Zero cloud upload.</span>
      </div>
    </div>
  );
};
