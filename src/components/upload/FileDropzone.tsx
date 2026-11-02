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
      className={`relative group cursor-pointer rounded-mac border-2 border-dashed transition-all p-8 sm:p-12 text-center flex flex-col items-center justify-center focus-visible:ring-2 focus-visible:ring-mac-accent focus-visible:outline-none ${
        isDragging
          ? 'border-mac-accent bg-mac-accent/10 scale-[1.005]'
          : 'border-mac-separator hover:border-mac-accent/50 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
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

      {/* Large Dashed Inset Drop Icon */}
      <div className="w-14 h-14 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
        <UploadCloud className="w-7 h-7 stroke-[1.75]" />
      </div>

      <h3 className="text-[15px] font-semibold text-mac-text mb-1">
        {title}
      </h3>
      <p className="text-xs text-mac-secondary mb-5 max-w-sm">
        {description}
      </p>

      {/* Default Blue Choose Files Button */}
      <Button
        type="button"
        variant="primary"
        size="md"
        leftIcon={<FilePlus className="w-4 h-4 stroke-[1.75]" />}
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
      >
        Choose Files
      </Button>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-1.5 text-xs text-danger bg-danger/10 px-3 py-1.5 rounded-control border border-danger/20">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Privacy guarantee badge */}
      <div className="mt-5 flex items-center gap-1.5 text-[11px] font-medium text-mac-tertiary">
        <Shield className="w-3.5 h-3.5 text-success shrink-0" />
        <span>100% Client-Side Processing • Never Leaves Device</span>
      </div>
    </div>
  );
};
