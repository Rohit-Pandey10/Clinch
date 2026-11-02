import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Scissors, Download, FileArchive, CheckSquare, Layers } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { PageGrid, PageGridItem } from '../components/pdf/PageGrid';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { renderAllPageThumbnails } from '../services/pdf/thumbnail';
import { 
  parsePageRangeString, 
  parseMultiRangeGroups, 
  extractPagesToSinglePDF, 
  splitPDFToZip 
} from '../services/pdf/split';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const SplitPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageGridItem[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState('');
  const [splitMode, setSplitMode] = useState<'range' | 'all' | 'custom_groups'>('range');
  const [status, setStatus] = useState<'idle' | 'loading_preview' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | Uint8Array | null>(null);
  const [outputName, setOutputName] = useState('');

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selectedFile = files[0];
    const validation = await validatePDFFile(selectedFile);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    setFile(selectedFile);
    setStatus('loading_preview');

    try {
      const renderedPages = await renderAllPageThumbnails(selectedFile, 180, (loaded, total) => {
        setProgress(Math.round((loaded / total) * 100));
      });

      const gridItems: PageGridItem[] = renderedPages.map(p => ({
        ...p,
        id: `page-${p.pageNumber}`,
      }));

      setPages(gridItems);
      // Pre-select all or first page
      setSelectedPages(new Set([1]));
      setRangeInput('1');
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not parse PDF pages.');
      setStatus('error');
    }
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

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
      setErrorMessage('');
    } catch (e) {
      // Keep input for typing, don't fail immediately
    }
  };

  const handleSelectAll = () => {
    const all = new Set(pages.map(p => p.pageNumber));
    setSelectedPages(all);
    setRangeInput(`1-${pages.length}`);
  };

  const handleClearSelection = () => {
    setSelectedPages(new Set());
    setRangeInput('');
  };

  const handleExecuteSplit = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(10);
    setErrorMessage('');

    try {
      const baseName = file.name.replace(/\.pdf$/i, '');

      if (splitMode === 'range') {
        const targetPages = parsePageRangeString(rangeInput, pages.length);
        if (targetPages.length === 0) {
          throw new Error('Please select at least one page or enter a valid page range.');
        }

        const resultBytes = await extractPagesToSinglePDF(file, targetPages);
        setOutputBlob(resultBytes);
        setOutputName(`${baseName}_extracted.pdf`);
        setStatus('success');
      } else if (splitMode === 'all') {
        // Every page into its own individual file
        const allGroups = pages.map(p => [p.pageNumber]);
        const zipBlob = await splitPDFToZip(file, allGroups, baseName, (curr, tot) => {
          setProgress(Math.round((curr / tot) * 100));
        });
        setOutputBlob(zipBlob);
        setOutputName(`${baseName}_split_pages.zip`);
        setStatus('success');
      } else if (splitMode === 'custom_groups') {
        const groups = parseMultiRangeGroups(rangeInput, pages.length);
        if (groups.length === 0) {
          throw new Error('Please provide at least one valid range group (e.g. "1-3, 4-6").');
        }
        const zipBlob = await splitPDFToZip(file, groups, baseName, (curr, tot) => {
          setProgress(Math.round((curr / tot) * 100));
        });
        setOutputBlob(zipBlob);
        setOutputName(`${baseName}_ranges.zip`);
        setStatus('success');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while splitting document.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBlob) return;
    const isZip = outputName.endsWith('.zip');
    downloadFile(outputBlob, outputName, isZip ? 'application/zip' : 'application/pdf');
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setSelectedPages(new Set());
    setRangeInput('');
    setOutputBlob(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Split PDF"
      description="Extract specific pages or page ranges into a new PDF, or split all pages into separate documents packaged in a ZIP."
      iconName="Scissors"
    >
      {status === 'loading_preview' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Loading and rendering pages..."
          subText="Generating high-fidelity page previews directly in browser memory."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Splitting and generating PDF..."
          subText="Extracting binary page streams into requested formats."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={outputName}
          outputSize={outputBlob instanceof Blob ? outputBlob.size : outputBlob?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel={`Download ${outputName.endsWith('.zip') ? 'ZIP Archive' : 'Extracted PDF'}`}
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleExecuteSplit}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to split"
          description="Choose a multi-page PDF document to extract pages or split into individual files."
        />
      )}

      {status === 'ready' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface rounded-card border border-border p-5 space-y-4 shadow-subtle">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-primary">
                  Split Mode
                </h3>
                <p className="text-xs text-secondary">
                  Choose how you want pages extracted from {file?.name}.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-surface-muted p-1 rounded-btn border border-border">
                <button
                  type="button"
                  onClick={() => setSplitMode('range')}
                  className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                    splitMode === 'range' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Extract to Single PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMode('all')}
                  className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                    splitMode === 'all' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Split All Pages (ZIP)
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMode('custom_groups')}
                  className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                    splitMode === 'custom_groups' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Custom Ranges (ZIP)
                </button>
              </div>
            </div>

            {splitMode !== 'all' && (
              <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 max-w-md">
                  <label className="block text-xs font-medium text-primary mb-1">
                    {splitMode === 'range' ? 'Selected Page Range' : 'Multi-Range Groups (comma-separated)'}
                  </label>
                  <input
                    type="text"
                    value={rangeInput}
                    onChange={(e) => handleRangeInputChange(e.target.value)}
                    placeholder={splitMode === 'range' ? 'e.g. 1-3, 5, 8' : 'e.g. 1-3, 4-6, 7-10'}
                    className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <span className="text-[11px] text-secondary mt-1 block">
                    {splitMode === 'range' 
                      ? `${selectedPages.size} page(s) selected out of ${pages.length}`
                      : 'Each comma-separated range will be saved as an independent PDF in the ZIP.'}
                  </span>
                </div>

                {splitMode === 'range' && (
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-xs text-secondary hover:text-primary px-2.5 py-1 rounded border border-border bg-surface"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="text-xs text-secondary hover:text-primary px-2.5 py-1 rounded border border-border bg-surface"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Page Preview Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Page Selection Preview ({pages.length} Pages)
              </h4>
              <span className="text-xs text-secondary">
                Click any page to toggle selection
              </span>
            </div>

            <PageGrid
              pages={pages}
              selectable={splitMode === 'range'}
              selectedIndices={selectedPages}
              onToggleSelect={handleTogglePage}
            />
          </div>

          {/* Action Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleExecuteSplit}
              leftIcon={<Scissors className="w-4 h-4" />}
            >
              {splitMode === 'range'
                ? `Extract ${selectedPages.size} Page(s)`
                : splitMode === 'all'
                ? `Split All ${pages.length} Pages to ZIP`
                : 'Split Custom Ranges to ZIP'}
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

