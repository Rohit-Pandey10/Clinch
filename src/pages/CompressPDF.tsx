import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Minimize2, Download, Info, AlertTriangle, RefreshCw, XCircle, FileText, Image as ImageIcon } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { SqueezeProgress } from '../components/processing/SqueezeProgress';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { compressPDF, CompressionMode, CompressionLevel, CompressionResult, detectTextHeavy } from '../services/pdf/compress';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile } from '../utils/download';

export const CompressPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<CompressionMode>('keep_text');
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [isTextHeavy, setIsTextHeavy] = useState(false);
  const [largeFileWarning, setLargeFileWarning] = useState<string | null>(null);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'not_reduced' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);
    setStatus('idle');
    setResult(null);

    if (selected.size > 100 * 1024 * 1024) {
      setLargeFileWarning('Large file detected (>100MB). Browser compression will take additional memory.');
    } else {
      setLargeFileWarning(null);
    }

    // Fast text-heavy detection
    const { isTextHeavy: textHeavy } = await detectTextHeavy(selected);
    setIsTextHeavy(textHeavy);
    if (textHeavy) {
      setMode('keep_text');
    }
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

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
        mode,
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
    setIsTextHeavy(false);
  };

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size for web, email, or storage while honestly reporting reduction metrics."
      iconName="Minimize2"
    >
      {status === 'processing' && (
        <SqueezeProgress
          progress={progress}
          currentPage={currentPage}
          totalPages={totalPages}
          originalSize={file?.size}
          fileName={file?.name}
          onCancel={handleCancel}
          statusText={
            mode === 'keep_text'
              ? 'Optimizing object streams and recompressing embedded images...'
              : `Compressing page ${currentPage} of ${totalPages || '...'}`
          }
        />
      )}

      {status === 'success' && result && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
          originalSize={result.originalSize}
          outputSize={result.newSize}
          reductionPercentage={result.reductionRatio}
          reductionNotes={result.notes}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Compressed PDF"
        />
      )}

      {status === 'not_reduced' && result && (
        <div className="mac-glass-window rounded-mac p-6 text-center max-w-lg mx-auto shadow-2xl border border-amber-500/30 space-y-4 animate-in slide-in-from-top-4 duration-150">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
            <AlertTriangle className="w-6 h-6 stroke-[2]" />
          </div>

          <h3 className="text-base font-semibold text-mac-text">
            No File Size Reduction Achieved
          </h3>
          <div className="text-xs font-medium text-mac-text font-mono">
            {file?.name}
          </div>

          <p className="text-xs text-mac-secondary leading-relaxed">
            Your document is already tightly optimized or contains mostly vector text. Processing it resulted in a file of <strong>{formatFileSize(result.newSize)}</strong>, which is not smaller than the original (<strong>{formatFileSize(result.originalSize)}</strong>).
          </p>

          <p className="text-[11px] text-mac-secondary bg-black/5 dark:bg-white/5 p-3 rounded-control border border-mac-separator text-left leading-relaxed">
            PaperForge never displays false savings or delivers bloated files. You can download the original file as-is{mode === 'keep_text' ? ' or try "Maximum compression" if losing text selectability is acceptable.' : '.'}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleDownloadOriginal}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Download Original ({formatFileSize(result.originalSize)})
            </Button>
            {mode === 'keep_text' && (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setMode('maximum');
                  setLevel('recommended');
                  setStatus('idle');
                }}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Try Maximum Compression
              </Button>
            )}
            <Button
              variant="ghost"
              size="md"
              onClick={handleReset}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Start over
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
          {/* File Selected Badge Strip */}
          <div className="mac-glass-window rounded-mac px-4 py-3 flex items-center justify-between border border-mac-separator text-xs">
            <div>
              <span className="font-semibold text-mac-text truncate max-w-sm block">{file.name}</span>
              <span className="text-[11px] text-mac-secondary">Original Size: {formatFileSize(file.size)}</span>
            </div>
            <button
              onClick={() => setFile(null)}
              className="text-mac-secondary hover:text-mac-text text-[11px] underline"
            >
              Change file
            </button>
          </div>

          {/* Large File Warning */}
          {largeFileWarning && (
            <div className="flex items-start gap-3 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-mac text-xs text-mac-text leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-500">Large File Notice</strong>
                {largeFileWarning}
              </div>
            </div>
          )}

          {/* Auto-Warning: Text-Heavy Document Detection */}
          {isTextHeavy && (
            <div className="flex items-start gap-3 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-mac text-xs text-mac-text leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-500">Text-Heavy Document Detected</strong>
                This PDF consists primarily of searchable text and vector typography. 
                In <strong>&ldquo;Keep text selectable&rdquo;</strong> mode, all text stays crisp and selectable. 
                Choosing <strong>&ldquo;Maximum compression&rdquo;</strong> will convert pages into raster images, permanently losing text selection.
              </div>
            </div>
          )}

          {/* System Settings Inset Group for Compression Settings */}
          <div className="mac-inset-group">
            {/* Row 1: Compression Strategy */}
            <div className="mac-inset-row">
              <div>
                <div className="text-[13px] font-medium text-mac-text">Compression Mode</div>
                <div className="text-[11px] text-mac-tertiary">Selectable vector text or rasterized image downsampling</div>
              </div>
              <div className="inline-flex p-0.5 rounded-control bg-black/5 dark:bg-white/10 border border-mac-separator">
                <button
                  type="button"
                  onClick={() => setMode('keep_text')}
                  className={`text-xs px-3 py-1 rounded-control transition-colors ${
                    mode === 'keep_text'
                      ? 'bg-mac-accent text-white font-medium shadow-xs'
                      : 'text-mac-secondary hover:text-mac-text'
                  }`}
                >
                  Keep Text Selectable
                </button>
                <button
                  type="button"
                  onClick={() => setMode('maximum')}
                  className={`text-xs px-3 py-1 rounded-control transition-colors ${
                    mode === 'maximum'
                      ? 'bg-mac-accent text-white font-medium shadow-xs'
                      : 'text-mac-secondary hover:text-mac-text'
                  }`}
                >
                  Maximum Compression
                </button>
              </div>
            </div>

            {/* Row 2: Raster Quality Preset (when in maximum mode) */}
            {mode === 'maximum' && (
              <div className="mac-inset-row">
                <div>
                  <div className="text-[13px] font-medium text-mac-text">Image Quality</div>
                  <div className="text-[11px] text-mac-tertiary">Balance visual fidelity vs output file size</div>
                </div>
                <div className="inline-flex p-0.5 rounded-control bg-black/5 dark:bg-white/10 border border-mac-separator">
                  {[
                    { id: 'low', label: 'High Quality' },
                    { id: 'recommended', label: 'Balanced' },
                    { id: 'extreme', label: 'Smallest' },
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setLevel(p.id as CompressionLevel)}
                      className={`text-xs px-2.5 py-1 rounded-control transition-colors ${
                        level === p.id
                          ? 'bg-mac-accent text-white font-medium shadow-xs'
                          : 'text-mac-secondary hover:text-mac-text'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Row 3: Strategy Explanation */}
            <div className="mac-inset-row">
              <span className="text-[12px] text-mac-secondary">
                {mode === 'keep_text' 
                  ? 'Object streams and embedded images re-encoded; text preserved intact.' 
                  : 'Pages rendered to 60-80% JPEG raster streams; text will not be selectable.'}
              </span>
              <span className="text-[11px] font-medium text-mac-tertiary">Client-side only</span>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="pt-4 border-t border-mac-separator flex items-center justify-between">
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
