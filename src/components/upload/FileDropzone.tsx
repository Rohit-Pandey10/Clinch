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
  title = 'Select PDF files',
  description = 'or drag and drop documents here',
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
    // Reset input value so re-selecting same file triggers event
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
      className={`relative group cursor-pointer rounded-card border-2 border-dashed transition-all p-8 sm:p-12 text-center flex flex-col items-center justify-center ${
        isDragging
          ? 'border-accent bg-accent-subtle/50 scale-[1.005]'
          : 'border-border hover:border-accent/40 bg-surface hover:bg-surface-hover shadow-subtle'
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

      <div className="w-14 h-14 rounded-full bg-accent-subtle flex items-center justify-center text-accent mb-4 group-hover:scale-110 transition-transform">
        <UploadCloud className="w-7 h-7" />
      </div>

      <div className="text-base font-semibold text-primary mb-1">
        {title}
      </div>
      <p className="text-xs text-secondary mb-5 max-w-sm">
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
        <div className="mt-4 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Privacy guarantee badge */}
      <div className="mt-6 flex items-center gap-1.5 text-[11px] font-medium text-secondary">
        <Shield className="w-3.5 h-3.5 text-success" />
        <span>Files stay on your machine. Zero cloud upload.</span>
      </div>
    </div>
  );
};

