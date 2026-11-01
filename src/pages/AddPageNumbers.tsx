import React, { useState } from 'react';
import { Hash, Download, RefreshCw } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { addPageNumbersToPDF, PageNumberOptions } from '../services/pdf/pageNumbers';
import { parsePageRangeString } from '../services/pdf/split';
import { downloadFile } from '../utils/download';

export const AddPageNumbers: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<'top' | 'bottom'>('bottom');
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('center');
  const [format, setFormat] = useState<'simple' | 'page_n' | 'page_of_total'>('page_of_total');
  const [startFrom, setStartFrom] = useState<number>(1);
  const [fontSize, setFontSize] = useState<number>(10);
  const [margin, setMargin] = useState<number>(30);
  const [pageSelectionMode, setPageSelectionMode] = useState<'all' | 'custom'>('all');
  const [customRange, setCustomRange] = useState('');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleApplyNumbers = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(30);

    try {
      let pages: 'all' | number[] = 'all';
      if (pageSelectionMode === 'custom' && customRange.trim()) {
        pages = parsePageRangeString(customRange, 9999);
      }

      const options: PageNumberOptions = {
        position,
        align,
        startFrom,
        format,
        fontSize,
        margin,
        pages,
      };

      const result = await addPageNumbersToPDF(file, options);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to insert page numbers.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_numbered.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Add Page Numbers"
      description="Insert clean, sequential page numbering into the header or footer of your PDF with custom positioning and styles."
      iconName="Hash"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Adding page numbers..."
          subText="Calculating positions and injecting vector typography."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_numbered.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Numbered PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleApplyNumbers}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to add page numbers"
          description="Drop any document here to configure page numbering."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 shadow-subtle">
            {/* Position */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Vertical Placement
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                <button
                  type="button"
                  onClick={() => setPosition('top')}
                  className={`flex-1 text-xs py-1.5 rounded font-medium transition-colors ${
                    position === 'top' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Header (Top)
                </button>
                <button
                  type="button"
                  onClick={() => setPosition('bottom')}
                  className={`flex-1 text-xs py-1.5 rounded font-medium transition-colors ${
                    position === 'bottom' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Footer (Bottom)
                </button>
              </div>
            </div>

            {/* Alignment */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Horizontal Alignment
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                {(['left', 'center', 'right'] as const).map(a => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAlign(a)}
                    className={`flex-1 text-xs py-1.5 rounded font-medium capitalize transition-colors ${
                      align === a ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {/* Numbering Format */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Numbering Format
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                {[
                  { id: 'page_of_total', label: 'Page 1 of n' },
                  { id: 'page_n', label: 'Page 1' },
                  { id: 'simple', label: '1' },
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id as any)}
                    className={`flex-1 text-xs py-1.5 rounded font-medium transition-colors ${
                      format === f.id ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Start Number */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Start Numbering From
              </label>
              <input
                type="number"
                min="1"
                value={startFrom}
                onChange={(e) => setStartFrom(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            {/* Font Size */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Font Size ({fontSize} pt)
              </label>
              <input
                type="range"
                min="8"
                max="18"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                className="w-full accent-accent cursor-pointer"
              />
            </div>

            {/* Target Pages */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Page Range
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPageSelectionMode('all')}
                  className={`text-xs px-2.5 py-1.5 rounded-btn font-medium border ${
                    pageSelectionMode === 'all'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-secondary border-border'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setPageSelectionMode('custom')}
                  className={`text-xs px-2.5 py-1.5 rounded-btn font-medium border ${
                    pageSelectionMode === 'custom'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-secondary border-border'
                  }`}
                >
                  Range
                </button>
                {pageSelectionMode === 'custom' && (
                  <input
                    type="text"
                    value={customRange}
                    onChange={(e) => setCustomRange(e.target.value)}
                    placeholder="e.g. 2-10"
                    className="w-24 bg-surface border border-border rounded-btn px-2 py-1 text-xs font-mono text-primary"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleApplyNumbers}
              leftIcon={<Hash className="w-4 h-4" />}
            >
              Add Page Numbers
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

