import React, { useState } from 'react';
import { FileSymlink, Download, Layers, Archive } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { PageGrid, PageGridItem } from '../components/pdf/PageGrid';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { renderAllPageThumbnails } from '../services/pdf/thumbnail';
import { parsePageRangeString, extractPagesToSinglePDF, splitPDFToZip } from '../services/pdf/split';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const ExtractPages: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageGridItem[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState('');
  const [outputMode, setOutputMode] = useState<'single' | 'separate'>('single');

  const [status, setStatus] = useState<'idle' | 'loading_preview' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputData, setOutputData] = useState<Blob | Uint8Array | null>(null);
  const [outputName, setOutputName] = useState('');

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
      setSelectedPages(new Set([1]));
      setRangeInput('1');
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse PDF.');
      setStatus('error');
    }
  };

  const handleTogglePage = (pageNumber: number) => {
    setSelectedPages(prev => {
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
      setSelectedPages(new Set(parsed));
    } catch {}
  };

  const handleExtractExecution = async () => {
    if (!file || selectedPages.size === 0) {
      setErrorMessage('Please select at least one page to extract.');
      return;
    }

    setStatus('processing');
    setProgress(20);

    try {
      const baseName = file.name.replace(/\.pdf$/i, '');
      const sortedPages = Array.from(selectedPages).sort((a, b) => a - b);

      if (outputMode === 'single') {
        const resultBytes = await extractPagesToSinglePDF(file, sortedPages);
        setOutputData(resultBytes);
        setOutputName(`${baseName}_extracted.pdf`);
      } else {
        const groups = sortedPages.map(p => [p]);
        const zipBlob = await splitPDFToZip(file, groups, baseName, (curr, tot) => {
          setProgress(Math.round((curr / tot) * 100));
        });
        setOutputData(zipBlob);
        setOutputName(`${baseName}_extracted_pages.zip`);
      }

      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract pages.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputData) return;
    const isZip = outputName.endsWith('.zip');
    downloadFile(outputData, outputName, isZip ? 'application/zip' : 'application/pdf');
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setSelectedPages(new Set());
    setRangeInput('');
    setOutputData(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Extract PDF Pages"
      description="Isolate specific pages or custom ranges and export them into a single consolidated PDF or separate documents."
      iconName="FileSymlink"
    >
      {status === 'loading_preview' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Loading pages..."
          subText="Rendering thumbnails in memory."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Extracting pages..."
          subText="Compiling extracted page objects."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={outputName}
          outputSize={outputData instanceof Blob ? outputData.size : outputData?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel={`Download ${outputName.endsWith('.zip') ? 'ZIP Archive' : 'Extracted PDF'}`}
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleExtractExecution}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to extract pages from"
          description="Upload your PDF file to choose the pages you wish to keep."
        />
      )}

      {status === 'ready' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface rounded-card border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-subtle">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-medium text-primary mb-1">
                Pages to Extract
              </label>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => handleRangeInputChange(e.target.value)}
                placeholder="e.g. 1-3, 5"
                className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
              />
              <span className="text-[11px] text-secondary mt-1 block">
                {selectedPages.size} page(s) selected
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-surface-muted p-1 rounded-btn border border-border">
              <button
                type="button"
                onClick={() => setOutputMode('single')}
                className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                  outputMode === 'single' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                }`}
              >
                Single Merged PDF
              </button>
              <button
                type="button"
                onClick={() => setOutputMode('separate')}
                className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                  outputMode === 'separate' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                }`}
              >
                Separate Files (ZIP)
              </button>
            </div>
          </div>

          {/* Grid */}
          <PageGrid
            pages={pages}
            selectable={true}
            selectedIndices={selectedPages}
            onToggleSelect={handleTogglePage}
          />

          {/* Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={selectedPages.size === 0}
              onClick={handleExtractExecution}
              leftIcon={<FileSymlink className="w-4 h-4" />}
            >
              Extract {selectedPages.size} Page{selectedPages.size === 1 ? '' : 's'}
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

