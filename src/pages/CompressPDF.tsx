import React, { useState, useRef } from 'react';
import { Minimize2, Download, Info, AlertTriangle, ArrowLeft, RefreshCw, XCircle } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { compressPDF, CompressionLevel, CompressionResult } from '../services/pdf/compress';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile } from '../utils/download';

export const CompressPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<CompressionLevel>('recommended');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'not_reduced' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
    setStatus('idle');
    setResult(null);
  };

  const handleCompress = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(0);
    setCurrentPage(0);
    setTotalPages(0);
    setErrorMessage('');

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const compressionResult = await compressPDF(file, {
        level,
        signal: abortController.signal,
        onProgress: (curr, tot) => {
          setCurrentPage(curr);
          setTotalPages(tot);
          setProgress(Math.round((curr / tot) * 100));
        },
      });

      setResult(compressionResult);

      if (compressionResult.isReduced) {
        setStatus('success');
      } else {
        // Output was not smaller - honest feedback, do not show false success
        setStatus('not_reduced');
      }
    } catch (err: any) {
      if (err.message?.includes('cancelled')) {
        setStatus('idle');
        return;
      }
      setErrorMessage(err.message || 'Failed to compress PDF.');
      setStatus('error');
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleDownload = () => {
    if (!result || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(result.pdfBytes, `${baseName}_compressed.pdf`);
  };

  const handleDownloadOriginal = () => {
    if (!file) return;
    downloadFile(file, file.name);
  };

  const handleReset = () => {
    handleCancel();
    setFile(null);
    setResult(null);
    setStatus('idle');
    setProgress(0);
  };

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size for web, email, or sharing through client-side raster optimization."
      iconName="Minimize2"
    >
      {status === 'processing' && (
        <div className="space-y-4">
          <ProcessingIndicator
            progress={progress}
            statusText={`Compressing page ${currentPage} of ${totalPages || '...'}`}
            subText="Rendering pages via HTML5 OffscreenCanvas and compressing image streams in-memory."
          />
          <div className="text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              leftIcon={<XCircle className="w-4 h-4 text-secondary" />}
            >
              Cancel Compression
            </Button>
          </div>
        </div>
      )}

      {status === 'success' && result && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
          outputSize={result.newSize}
          reductionPercentage={result.reductionRatio}
          reductionNotes={result.notes}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Compressed PDF"
        />
      )}

      {/* Honest Handling: When document cannot be reduced */}
      {status === 'not_reduced' && result && (
        <div className="bg-surface rounded-card border border-amber-200 p-8 text-center max-w-lg mx-auto shadow-card space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <h3 className="text-lg font-bold text-primary">
            No File Size Reduction Achieved
          </h3>

          <p className="text-xs text-secondary leading-relaxed">
            Your document is already tightly optimized or contains mostly vector text. Rasterizing and re-encoding it at this preset resulted in a file of <strong>{formatFileSize(result.newSize)}</strong>, which is not smaller than the original (<strong>{formatFileSize(result.originalSize)}</strong>).
          </p>

          <p className="text-[11px] text-secondary bg-surface-muted p-3 rounded-btn border border-border text-left leading-relaxed">
            PaperForge never displays false savings or delivers bloated files. You can download the original file as-is or try the <strong>Extreme</strong> compression preset.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="secondary"
              size="md"
              onClick={handleDownloadOriginal}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Download Original ({formatFileSize(result.originalSize)})
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setLevel('extreme');
                setStatus('idle');
              }}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Try Extreme Preset
            </Button>
          </div>
        </div>
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleCompress}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to compress"
          description="Drop any document to reduce its file size locally in your browser."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* File Overview Card */}
          <div className="bg-surface rounded-card border border-border p-5 flex items-center justify-between shadow-subtle">
            <div>
              <div className="text-sm font-semibold text-primary truncate max-w-md">
                {file.name}
              </div>
              <div className="text-xs text-secondary mt-0.5">
                Original Size: <span className="font-semibold text-primary">{formatFileSize(file.size)}</span>
              </div>
            </div>

            <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
              Change File
            </Button>
          </div>

          {/* Compression Level Selector */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Select Compression Preset
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Preset 1: Low */}
              <div
                onClick={() => setLevel('low')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'low'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Low Compression</span>
                  <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded text-secondary font-mono">
                    High Quality
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  1.5x resolution scale, 80% JPEG quality. Minimal compression with maximal visual fidelity.
                </p>
              </div>

              {/* Preset 2: Recommended */}
              <div
                onClick={() => setLevel('recommended')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'recommended'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Recommended</span>
                  <span className="text-[10px] bg-accent text-white px-1.5 py-0.5 rounded font-semibold">
                    Balanced
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  1.25x resolution scale, 60% JPEG quality. Optimal balance between noticeable size savings and clarity.
                </p>
              </div>

              {/* Preset 3: Extreme */}
              <div
                onClick={() => setLevel('extreme')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'extreme'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Extreme Compression</span>
                  <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded text-secondary font-mono">
                    Smallest Size
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  1.0x resolution scale, 40% JPEG quality. Aggressive reduction for documents where small file size is critical.
                </p>
              </div>
            </div>
          </div>

          {/* Mandatory Technical Requirement Note */}
          <div className="flex items-start gap-2.5 p-3.5 bg-surface-muted rounded-btn border border-border text-xs text-secondary leading-relaxed">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div>
              <strong>Image Re-encoding Notice:</strong> Pages are converted to images; text will not be selectable. PaperForge will accurately calculate before and after sizes. If the result is not smaller, the original file is preserved.
            </div>
          </div>

          {/* Action Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleCompress}
              leftIcon={<Minimize2 className="w-4 h-4" />}
            >
              Compress PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
