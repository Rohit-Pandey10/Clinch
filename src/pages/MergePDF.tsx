import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Combine, AlertTriangle } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { FileList } from '../components/upload/FileList';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { mergePDFs } from '../services/pdf/merge';
import { getPageCount, renderPageThumbnail } from '../services/pdf/thumbnail';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';
import { UploadedFile } from '../types';

export const MergePDF: React.FC = () => {
  const location = useLocation();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [mergedPdfBytes, setMergedPdfBytes] = useState<Uint8Array | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if files passed via state from homepage quick upload
  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFilesAdded((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleFilesAdded = async (newFiles: File[]) => {
    const validUploaded: UploadedFile[] = [];

    for (const file of newFiles) {
      const validation = await validatePDFFile(file);
      if (!validation.valid) continue;
      if (validation.warning) {
        setWarningMessage(validation.warning);
      }

      try {
        const pageCount = await getPageCount(file);
        const previewUrl = await renderPageThumbnail(file, 1, 100);

        validUploaded.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          pageCount,
          previewUrl,
        });
      } catch (e) {
        validUploaded.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
        });
      }
    }

    setFiles(prev => [...prev, ...validUploaded]);
    setStatus('idle');
  };

  const handleRemoveFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setFiles(prev => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === files.length - 1) return;
    setFiles(prev => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setErrorMessage('Please select at least two PDF files to merge.');
      setStatus('error');
      return;
    }

    setStatus('processing');
    setProgress(5);

    try {
      const rawFiles = files.map(f => f.file);
      const result = await mergePDFs(rawFiles, (current, total) => {
        setProgress(Math.round((current / total) * 100));
      });

      setMergedPdfBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to merge documents.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!mergedPdfBytes) return;
    downloadFile(mergedPdfBytes, 'merged_document.pdf');
  };

  const handleReset = () => {
    setFiles([]);
    setMergedPdfBytes(null);
    setStatus('idle');
    setProgress(0);
  };

  return (
    <ToolLayout
      title="Merge PDF Files"
      description="Combine multiple PDF documents into a single organized file in seconds. Drag or adjust items to customize ordering."
      iconName="Combine"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Merging your PDF documents..."
          subText="Extracting pages, merging streams, and assembling the unified document in-memory."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename="merged_document.pdf"
          outputSize={mergedPdfBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Merged PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleMerge}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <div className="space-y-6">
          {warningMessage && (
            <div className="flex items-start gap-3 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-mac text-xs text-mac-text leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-500">
                  Large File Notice
                </strong>
                {warningMessage}
              </div>
            </div>
          )}

          {files.length === 0 ? (
            <FileDropzone
              onFilesSelected={handleFilesAdded}
              multiple={true}
              title="Select PDF files to merge"
              description="Drop two or more PDF files here to combine them into one document."
            />
          ) : (
            <div className="space-y-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) {
                    handleFilesAdded(Array.from(e.target.files));
                    e.target.value = '';
                  }
                }}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-mac-separator">
                <div>
                  <h3 className="text-xs font-semibold text-mac-text">
                    {files.length} document{files.length === 1 ? '' : 's'} in merge queue
                  </h3>
                  <p className="text-[11px] text-mac-tertiary">
                    Combined in the order displayed below. Use arrow controls to reorder.
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add More Files
                </Button>
              </div>

              <FileList
                files={files}
                onRemove={handleRemoveFile}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                showOrderControls={true}
              />

              <div className="pt-4 border-t border-mac-separator flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                >
                  Clear All
                </Button>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={files.length < 2}
                  onClick={handleMerge}
                  leftIcon={<Combine className="w-4 h-4" />}
                >
                  Merge PDFs
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolLayout>
  );
};
