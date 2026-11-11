import React, { useState } from 'react';
import { Trash2, Download } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { PageGrid, PageGridItem } from '../components/pdf/PageGrid';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { renderAllPageThumbnails } from '../services/pdf/thumbnail';
import { parsePageRangeString, extractPagesToSinglePDF } from '../services/pdf/split';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const DeletePages: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageGridItem[]>([]);
  const [pagesToDelete, setPagesToDelete] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState('');

  const [status, setStatus] = useState<'idle' | 'loading_preview' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('loading_preview');

    try {
      const rendered = await renderAllPageThumbnails(selected, 180, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      setPages(rendered.map(p => ({
        ...p,
        id: `page-${p.pageNumber}`,
      })));
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to render PDF.');
      setStatus('error');
    }
  };

  const handleTogglePage = (pageNumber: number) => {
    setPagesToDelete(prev => {
      const next = new Set(prev);
      if (next.has(pageNumber)) {
        next.delete(pageNumber);
      } else {
        next.add(pageNumber);
      }
      const sorted = Array.from(next).sort((a, b) => a - b);
      setRangeInput(sorted.join(', '));
      return next;
    });
  };

  const handleRangeInputChange = (value: string) => {
    setRangeInput(value);
    try {
      if (!pages.length) return;
      const parsed = parsePageRangeString(value, pages.length);
      setPagesToDelete(new Set(parsed));
    } catch {
      // Allow ongoing typing
    }
  };

  const handleDeleteExecution = async () => {
    if (!file || pagesToDelete.size === 0) return;

    if (pagesToDelete.size >= pages.length) {
      setErrorMessage('Cannot delete all pages from the document. At least one page must remain.');
      return;
    }

    setStatus('processing');
    setProgress(30);

    try {
      // Find pages to keep
      const pagesToKeep: number[] = [];
      for (let i = 1; i <= pages.length; i++) {
        if (!pagesToDelete.has(i)) {
          pagesToKeep.push(i);
        }
      }

      const result = await extractPagesToSinglePDF(file, pagesToKeep);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete pages.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_deleted_pages.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setPagesToDelete(new Set());
    setRangeInput('');
    setOutputBytes(null);
    setStatus('idle');
  };

  const remainingCount = pages.length - pagesToDelete.size;

  return (
    <ToolLayout
      title="Delete PDF Pages"
      description="Select unwanted or redundant pages from your document and export a clean, trimmed PDF."
      iconName="Trash2"
    >
      {status === 'loading_preview' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Loading page previews..."
          subText="Preparing visual page grid."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Deleting selected pages..."
          subText="Reconstructing document tree without discarded pages."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_trimmed.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Trimmed PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleDeleteExecution}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to remove pages from"
          description="Upload your PDF file to choose and delete individual pages or page ranges."
        />
      )}

      {status === 'ready' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface rounded-card border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-subtle">
            <div className="flex-1 max-w-md">
              <label className="block text-sm font-medium text-text-1 mb-1">
                Pages to Delete (Click cards or enter numbers)
              </label>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => handleRangeInputChange(e.target.value)}
                placeholder="e.g. 2, 4-6"
                className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-base text-text-1 font-mono focus:outline-none focus:ring-1 focus:ring-accent"
              />
              <span className="text-caption text-text-2 mt-1 block tabular-nums">
                {pagesToDelete.size} page(s) marked for removal • {remainingCount} page(s) will remain.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPagesToDelete(new Set());
                  setRangeInput('');
                }}
              >
                Clear Selection
              </Button>
            </div>
          </div>

          {/* Page Grid */}
          <PageGrid
            pages={pages}
            selectable={true}
            selectedIndices={pagesToDelete}
            onToggleSelect={handleTogglePage}
          />

          {/* Action Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="danger"
              size="lg"
              disabled={pagesToDelete.size === 0 || remainingCount <= 0}
              onClick={handleDeleteExecution}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              Delete {pagesToDelete.size} Page{pagesToDelete.size === 1 ? '' : 's'}
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

