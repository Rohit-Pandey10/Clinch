import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Minimize2, Download, Info, AlertTriangle, RefreshCw, XCircle, FileText, Image as ImageIcon } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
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
    // If text-heavy, ensure mode defaults to keep_text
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
    setIsTextHeavy(false);
  };

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size for web, email, or storage while honestly reporting reduction metrics."
      iconName="Minimize2"
    >
      {status === 'processing' && (
        <div className="space-y-4">
          <ProcessingIndicator
            progress={progress}
            statusText={
              mode === 'keep_text'
                ? 'Optimizing object streams and recompressing embedded images...'
                : `Compressing page ${currentPage} of ${totalPages || '...'}`
            }
            subText={
              mode === 'keep_text'
                ? 'Preserving fonts and selectable vector text.'
                : 'Rendering pages via HTML5 OffscreenCanvas and compressing image streams.'
            }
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
            Your document is already tightly optimized or contains mostly vector text. Processing it resulted in a file of <strong>{formatFileSize(result.newSize)}</strong>, which is not smaller than the original (<strong>{formatFileSize(result.originalSize)}</strong>).
          </p>

          <p className="text-[11px] text-secondary bg-surface-muted p-3 rounded-btn border border-border text-left leading-relaxed">
            PaperForge never displays false savings or delivers bloated files. You can download the original file as-is{mode === 'keep_text' ? ' or try "Maximum compression" if losing text selectability is acceptable.' : '.'}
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

          {/* Large File Warning (>100MB) */}
          {largeFileWarning && (
            <div className="flex items-start gap-3 p-4 bg-amber-50/70 border border-amber-200 rounded-card text-xs text-amber-900 leading-relaxed shadow-xs">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-950">
                  Large File Notice
                </strong>
                {largeFileWarning}
              </div>
            </div>
          )}

          {/* Auto-Warning: Text-Heavy Document Detection */}
          {isTextHeavy && (
            <div className="flex items-start gap-3 p-4 bg-amber-50/70 border border-amber-200 rounded-card text-xs text-amber-900 leading-relaxed shadow-xs">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-950">
                  Text-Heavy Document Detected
                </strong>
                This PDF consists primarily of searchable text and vector typography. 
                In <strong>&ldquo;Keep text selectable&rdquo;</strong> mode, all text stays crisp and selectable. 
                Choosing <strong>&ldquo;Maximum compression&rdquo;</strong> will convert pages into raster images, permanently losing text selection.
              </div>
            </div>
          )}

          {/* Mode Selector */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Compression Strategy
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option 1: Keep Text Selectable */}
              <div
                onClick={() => setMode('keep_text')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  mode === 'keep_text'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-accent" />
                    <span className="font-semibold text-sm text-primary">Keep Text Selectable</span>
                  </div>
                  <span className="text-[10px] bg-accent text-white px-1.5 py-0.5 rounded font-semibold">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  No page rasterization. Recompresses only embedded images and packs object streams. Preserves searchable text, fonts, and vector quality.
                </p>
              </div>

              {/* Option 2: Maximum Compression */}
              <div
                onClick={() => setMode('maximum')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  mode === 'maximum'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-secondary" />
                    <span className="font-semibold text-sm text-primary">Maximum Compression</span>
                  </div>
                  <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded text-secondary font-mono">
                    Scanned Docs
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  Converts entire pages into JPEG images. Delivers highest size reduction for scanned papers and flyers. Text will not be selectable.
                </p>
              </div>
            </div>
          </div>

          {/* Sub-presets for Maximum Compression */}
          {mode === 'maximum' && (
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-primary">
                Raster Image Quality Preset
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'low', title: 'Low', sub: 'High Quality', desc: '1.5x scale, 80% JPEG' },
                  { id: 'recommended', title: 'Recommended', sub: 'Balanced', desc: '1.25x scale, 60% JPEG' },
                  { id: 'extreme', title: 'Extreme', sub: 'Smallest', desc: '1.0x scale, 40% JPEG' },
                ].map(p => (
                  <div
                    key={p.id}
                    onClick={() => setLevel(p.id as CompressionLevel)}
                    className={`p-3 rounded-card border cursor-pointer transition-all ${
                      level === p.id
                        ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                        : 'border-border bg-surface hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-primary">{p.title}</span>
                      <span className="text-[10px] text-secondary font-mono">{p.sub}</span>
                    </div>
                    <p className="text-[11px] text-secondary">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mandatory Technical Requirement Note */}
          <div className="flex items-start gap-2.5 p-3.5 bg-surface-muted rounded-btn border border-border text-xs text-secondary leading-relaxed">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div>
              {mode === 'keep_text' ? (
                <span>
                  <strong>Selectable Text Mode:</strong> Vector typography and text streams will be preserved verbatim. Embedded image streams are re-encoded and saved with object streams.
                </span>
              ) : (
                <span>
                  <strong>Image Re-encoding Notice:</strong> Pages are converted to images; text will not be selectable. PaperForge accurately calculates before and after sizes. If the result is not smaller, the original file is preserved.
                </span>
              )}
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
