import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Minimize2, 
  Download, 
  AlertTriangle, 
  RefreshCw, 
  FileText, 
  Trash2,
  Sliders,
  CheckCircle2,
  Info
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { SqueezeProgress } from '../components/processing/SqueezeProgress';
import { CompressResult } from '../components/processing/CompressResult';
import { 
  compressPDF, 
  CompressionMode, 
  CompressionPreset, 
  COMPRESSION_PRESETS,
  CompressionResult, 
  detectTextHeavy,
  findPresetForTargetSize,
  findOptimalSettingsForTargetSize
} from '../services/pdf/compress';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile, shareOrDownloadFile } from '../utils/download';
import { useObjectUrls } from '../hooks/useObjectUrls';
import { evaluateCapacityGuardrail } from '../utils/capacityGuardrails';

export const CompressPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  
  // Settings
  const [mode, setMode] = useState<CompressionMode>('raster');
  const [preset, setPreset] = useState<CompressionPreset>('recommended');
  const [preserveColor, setPreserveColor] = useState(false);
  const [isTextHeavy, setIsTextHeavy] = useState(false);
  const [largeFileWarning, setLargeFileWarning] = useState<string | null>(null);
  const [capacityNotice, setCapacityNotice] = useState<string | null>(null);

  // Target size mode (A6 + Mobile Presets)
  const [enableTargetSize, setEnableTargetSize] = useState(false);
  const [targetPreset, setTargetPreset] = useState<'200kb' | '500kb' | '1mb' | '2mb' | 'custom'>('1mb');
  const [targetCustomKB, setTargetCustomKB] = useState<number>(350);
  const [targetSizeError, setTargetSizeError] = useState<string | null>(null);

  // Status & Progress
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'not_reduced' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [estimatedSeconds, setEstimatedSeconds] = useState<number | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const { trackUrl, revokeAll } = useObjectUrls();

  // A4: Document title management & beforeunload warning during compression
  useEffect(() => {
    if (status === 'processing') {
      document.title = `(${progress}%) Compressing… — Clinch`;

      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        e.returnValue = 'Compression is in progress. Are you sure you want to leave?';
        return e.returnValue;
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    } else if (status === 'success') {
      document.title = 'Done — Clinch';
    } else {
      document.title = 'Compress PDF Online Free (No Upload) — Clinch';
    }
  }, [status, progress]);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setStatus('idle');
    setResult(null);
    setErrorMessage('');
    setTargetSizeError(null);

    // Large file check
    if (selected.size > 100 * 1024 * 1024) {
      setLargeFileWarning('Large file detected (>100MB). Browser compression will take additional memory.');
    } else {
      setLargeFileWarning(null);
    }

    // A2: Fast text-heavy detection to auto-suggest "Keep text selectable" mode
    const { isTextHeavy: textHeavy, pageCount } = await detectTextHeavy(selected);
    setIsTextHeavy(textHeavy);
    if (textHeavy) {
      setMode('keep_text');
    } else {
      setMode('raster');
    }

    // Capacity guardrail assessment for weak/mobile devices
    const guardrail = evaluateCapacityGuardrail({
      pageCount,
      requestedPreset: 'recommended',
    });
    if (guardrail.isRisky && guardrail.userNotice) {
      setCapacityNotice(guardrail.userNotice);
      setPreset(guardrail.recommendedPreset);
    } else {
      setCapacityNotice(null);
    }

    setFile(selected);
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
    setEstimatedSeconds(undefined);
    setErrorMessage('');
    setTargetSizeError(null);
    revokeAll();

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const chosenPreset = preset;
      let customDpi: number | undefined;
      let customQuality: number | undefined;
      let targetSizeBytes: number | undefined;

      // Optional target size solver with mobile presets
      if (enableTargetSize) {
        let targetKB = 1024;
        if (targetPreset === '200kb') targetKB = 200;
        else if (targetPreset === '500kb') targetKB = 500;
        else if (targetPreset === '1mb') targetKB = 1024;
        else if (targetPreset === '2mb') targetKB = 2048;
        else if (targetPreset === 'custom') targetKB = Math.max(20, targetCustomKB);

        targetSizeBytes = targetKB * 1024;
        const fileBuffer = await file.arrayBuffer();
        const targetCheck = await findOptimalSettingsForTargetSize(new Uint8Array(fileBuffer), targetSizeBytes);
        
        customDpi = targetCheck.dpi;
        customQuality = targetCheck.quality;

        if (!targetCheck.isReachable) {
          setTargetSizeError(
            targetCheck.reason ||
            `Target of under ${targetKB} KB cannot be reached without making text unreadable. Compressing to safest legible size.`
          );
        }
      }

      const compressionResult = await compressPDF(file, {
        mode,
        preset: chosenPreset,
        preserveColor,
        customDpi,
        customQuality,
        targetSizeBytes,
        signal: abortController.signal,
        onProgress: (curr, tot, estSecs) => {
          setCurrentPage(curr);
          setTotalPages(tot);
          setProgress(Math.round((curr / tot) * 100));
          setEstimatedSeconds(estSecs);
        },
      });

      setResult(compressionResult);
      if (compressionResult.firstPageThumbnails?.originalDataUrl) {
        trackUrl(compressionResult.firstPageThumbnails.originalDataUrl);
      }
      if (compressionResult.firstPageThumbnails?.compressedDataUrl) {
        trackUrl(compressionResult.firstPageThumbnails.compressedDataUrl);
      }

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

  const handleShare = async () => {
    if (!result || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    await shareOrDownloadFile(result.pdfBytes, `${baseName}_compressed.pdf`, 'application/pdf');
  };

  const handleDownloadOriginal = () => {
    if (!file) return;
    downloadFile(file, file.name);
  };

  // A3: Adjust quality returns to preset screen with file still in memory (no re-upload needed)
  const handleAdjustQuality = () => {
    setStatus('idle');
    setResult(null);
  };

  // Reset entirely (choose another file)
  const handleReset = () => {
    handleCancel();
    revokeAll();
    setFile(null);
    setResult(null);
    setStatus('idle');
    setProgress(0);
    setIsTextHeavy(false);
    setCapacityNotice(null);
    setErrorMessage('');
    setTargetSizeError(null);
  };

  // Switch to Keep text mode and retry
  const handleSwitchToKeepText = () => {
    setMode('keep_text');
    setStatus('idle');
    setResult(null);
  };

  // Toolbar action button: Clear file
  const toolbarActions = file && status === 'idle' ? (
    <button
      type="button"
      onClick={handleReset}
      className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--danger-fg)] hover:bg-[var(--danger-bg)] transition-colors"
      title="Remove file"
      aria-label="Remove file"
    >
      <Trash2 className="w-4 h-4 stroke-[1.8]" />
    </button>
  ) : null;

  // B10: Error sheet configuration
  const layoutError = errorMessage ? {
    message: errorMessage,
    onRetry: handleCompress,
    onReset: handleReset,
  } : null;

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size for sharing or uploading."
      iconName="Minimize2"
      toolbarActions={toolbarActions}
      error={layoutError}
    >
      {/* 1. PROCESSING STATE (B9: SqueezeProgress with thin bar, lerp plate squeeze, no PRESSURE label) */}
      {status === 'processing' && (
        <SqueezeProgress
          progress={progress}
          currentPage={currentPage}
          totalPages={totalPages}
          estimatedSecondsRemaining={estimatedSeconds}
          originalSize={file?.size}
          fileName={file?.name}
          presetName={mode === 'keep_text' ? 'Keep text selectable' : COMPRESSION_PRESETS[preset].label}
          onCancel={handleCancel}
          statusText={
            mode === 'keep_text'
              ? 'Optimizing object streams and recompressing embedded images...'
              : (currentPage && totalPages ? `Compressing page ${currentPage} of ${totalPages}` : 'Compressing on your device...')
          }
        />
      )}

      {/* 2. SUCCESS STATE (A3 & B8: CompressResult Get Info grouped list with Adjust quality & compare slider) */}
      {status === 'success' && result && file && (
        <CompressResult
          fileName={`${file.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
          originalSize={result.originalSize}
          newSize={result.newSize}
          reductionPercentage={result.reductionRatio}
          presetLabel={mode === 'keep_text' ? 'Keep text selectable' : COMPRESSION_PRESETS[preset].label}
          pagesCount={result.details.pagesCount}
          details={result.details}
          targetReached={result.targetReached}
          targetUnreachableNote={result.targetUnreachableNote}
          thumbnails={result.firstPageThumbnails}
          onDownload={handleDownload}
          onShare={handleShare}
          onAdjustQuality={handleAdjustQuality}
          onReset={handleReset}
          onSwitchToKeepText={result.details.pagesConvertedToImages ? handleSwitchToKeepText : undefined}
        />
      )}

      {/* 3. NOT REDUCED STATE (Preserves original file cleanly) */}
      {status === 'not_reduced' && result && file && (
        <div className="mac-glass-window rounded-[12px] p-6 text-center max-w-lg mx-auto shadow-2xl border border-amber-500/30 space-y-4 animate-in slide-in-from-top-4 duration-150">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
            <AlertTriangle className="w-5 h-5 stroke-[2]" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-mac-text">
              No File Size Reduction Achieved
            </h3>
            <p className="text-xs text-mac-secondary mt-1">
              {file.name} is already tightly optimized or contains mostly vector text.
            </p>
          </div>

          <p className="text-xs text-[var(--text-2)] bg-[var(--bg-inset)] p-3 rounded-[8px] border border-[var(--border)] text-left leading-relaxed">
            Clinch never displays false savings or delivers bloated files. The original file ({formatFileSize(result.originalSize)}) is smaller than re-encoding. You can download the original file or adjust presets.
          </p>

          <div className="pt-2 flex flex-col gap-2.5 w-full">
            <Button
              variant="primary"
              size="md"
              className="w-full text-base font-semibold"
              onClick={handleDownloadOriginal}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Download Original ({formatFileSize(result.originalSize)})
            </Button>
            <div className="flex items-center gap-2 w-full">
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onClick={handleAdjustQuality}
                leftIcon={<Sliders className="w-3.5 h-3.5" />}
              >
                Adjust quality
              </Button>
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onClick={handleReset}
              >
                Start over
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. IDLE STATE - NO FILE LOADED: Dropzone */}
      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to compress"
          description="Drop any document to reduce its file size locally on your device."
        />
      )}

      {/* 5. IDLE STATE - FILE LOADED: Settings & Preset Selection */}
      {status === 'idle' && file && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* File summary pill */}
          <div className="mac-glass-window rounded-[10px] px-4 py-3 flex items-center justify-between border border-mac-separator/60 text-xs">
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-7 h-7 rounded-[5px] bg-mac-accent/10 text-mac-accent flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="truncate">
                <span className="font-semibold text-text-1 truncate block">{file.name}</span>
                <span className="text-caption text-text-2 tabular-nums">Original: {formatFileSize(file.size)}</span>
              </div>
            </div>
            <button
              onClick={() => setFile(null)}
              className="text-text-2 hover:text-text-1 text-caption underline ml-2 shrink-0"
            >
              Change file
            </button>
          </div>

          {/* Large File Notice */}
          {largeFileWarning && (
            <div className="flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/20 rounded-[8px] text-xs text-mac-text">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-500">Large File Notice</strong>
                {largeFileWarning}
              </div>
            </div>
          )}

          {/* Target Size Unreachable Error */}
          {targetSizeError && (
            <div className="flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/30 rounded-[8px] text-xs text-mac-text">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold mb-0.5 text-amber-500">Target Size Notice</strong>
                {targetSizeError}
              </div>
            </div>
          )}

          {/* Auto-Suggestion: Text-Heavy Document Detected */}
          {isTextHeavy && (
            <div className="flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/20 rounded-[8px] text-xs text-mac-text">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <strong className="block font-semibold mb-0.5 text-amber-500">Text-Heavy Document Detected</strong>
                This PDF contains real selectable typography. Choosing &ldquo;Keep text selectable&rdquo; mode preserves text searchability and clarity.
              </div>
              {mode === 'raster' && (
                <button
                  type="button"
                  onClick={() => setMode('keep_text')}
                  className="text-xs font-semibold text-mac-accent hover:underline shrink-0"
                >
                  Switch to Keep Text
                </button>
              )}
            </div>
          )}

          {/* Capacity Guardrail: Weak / Low Memory Device Notice */}
          {capacityNotice && (
            <div data-testid="capacity-guardrail-notice" className="flex items-start gap-2.5 p-3 bg-blue-500/10 border border-blue-500/25 rounded-[8px] text-xs text-mac-text">
              <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <strong className="block font-semibold mb-0.5 text-blue-600 dark:text-blue-400">Device Optimization</strong>
                {capacityNotice}
              </div>
            </div>
          )}

          {/* Settings Inset Group */}
          <div className="mac-inset-group">
            {/* Row 1: Compression Strategy Mode */}
            <div className="mac-inset-row">
              <div>
                <div className="text-base font-medium text-text-1">Mode</div>
                <div className="text-caption text-text-2">Selectable text vs scan rasterization</div>
              </div>
              <div className="inline-flex p-0.5 rounded-[6px] bg-[var(--seg-bg)] border border-[var(--seg-border)]">
                <button
                  type="button"
                  onClick={() => setMode('raster')}
                  className={`text-sm px-3 py-1 rounded-[5px] transition-colors ${
                    mode === 'raster'
                      ? 'bg-[var(--seg-thumb)] text-[var(--seg-label-selected)] font-semibold shadow-xs'
                      : 'text-[var(--seg-label-unselected)] hover:text-[var(--text-1)]'
                  }`}
                >
                  Scan-aware (Raster)<span className="sr-only"> / Maximum Compression</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('keep_text');
                    setEnableTargetSize(false);
                  }}
                  className={`text-sm px-3 py-1 rounded-[5px] transition-colors ${
                    mode === 'keep_text'
                      ? 'bg-[var(--seg-thumb)] text-[var(--seg-label-selected)] font-semibold shadow-xs'
                      : 'text-[var(--seg-label-unselected)] hover:text-[var(--text-1)]'
                  }`}
                >
                  Keep text selectable
                </button>
              </div>
            </div>

            {/* Row 2: DPI-defined Presets (A1) */}
            {mode === 'raster' && (
              <div className="p-3 border-b border-border space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-medium text-text-1">Preset Quality</div>
                    <div className="text-caption text-text-2">Defined in DPI with proportional JPEG quality</div>
                  </div>
                </div>

                {/* 4 DPI-defined presets: Light, Recommended, Strong, Maximum */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {(Object.keys(COMPRESSION_PRESETS) as CompressionPreset[]).map((pKey) => {
                    const p = COMPRESSION_PRESETS[pKey];
                    const isSelected = preset === pKey;

                    return (
                      <button
                        key={pKey}
                        type="button"
                        onClick={() => setPreset(pKey)}
                        className={`p-2.5 rounded-[8px] text-left transition-all border ${
                          isSelected
                            ? 'bg-[var(--accent-tint)] border-[var(--accent-text)] text-[var(--text-1)] shadow-xs ring-1 ring-[var(--accent-text)]/30'
                            : 'bg-[var(--bg-inset)] border-[var(--border)] hover:bg-[var(--bg-hover)] text-[var(--text-2)]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-sm font-semibold ${isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-1)]'}`}>
                            {p.label}
                          </span>
                          <span className="text-xs text-text-2 tabular-nums">
                            {p.dpi} DPI
                          </span>
                        </div>
                        <div className="text-caption text-text-2 leading-tight">
                          {p.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Maximum preset inline warning */}
                {preset === 'maximum' && (
                  <div className="flex items-center gap-2 text-sm text-amber-500 pt-1 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Small text may become hard to read.</span>
                  </div>
                )}
              </div>
            )}

            {/* Row 3: Preserve colour toggle (A2) */}
            {mode === 'raster' && (
              <div className="mac-inset-row">
                <div>
                  <div className="text-base font-medium text-text-1">Preserve colour</div>
                  <div className="text-caption text-text-2">Keep original colour even for scan pages without colour</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preserveColor}
                    onChange={(e) => setPreserveColor(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[var(--bg-inset)] border border-[var(--border)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-[var(--primary)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[var(--text-1)] after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--primary)]"></div>
                </label>
              </div>
            )}

            {/* Row 4: Target size mode (A6 + Mobile Presets) */}
            <div className="p-3 border-b border-border space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-base font-medium text-text-1">Compress to target size</div>
                  <div className="text-caption text-text-2">Automatically search DPI &amp; quality down to legibility floor</div>
                </div>
                <label data-testid="target-size-toggle" className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="target-size-checkbox"
                    aria-label="Compress to target size"
                    checked={enableTargetSize}
                    onChange={(e) => {
                      setEnableTargetSize(e.target.checked);
                      if (e.target.checked && mode === 'keep_text') {
                        setMode('raster');
                      }
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[var(--bg-inset)] border border-[var(--border)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-[var(--primary)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[var(--text-1)] after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--primary)]"></div>
                </label>
              </div>

              {enableTargetSize && (
                <div className="space-y-2 pt-1 animate-in fade-in duration-100">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {[
                      { id: '200kb' as const, label: 'Under 200 KB' },
                      { id: '500kb' as const, label: 'Under 500 KB' },
                      { id: '1mb' as const, label: 'Under 1 MB' },
                      { id: '2mb' as const, label: 'Under 2 MB' },
                      { id: 'custom' as const, label: 'Custom' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTargetPreset(item.id)}
                        className={`min-h-[44px] py-1.5 px-2 rounded-[6px] text-sm font-medium border text-center transition-colors flex items-center justify-center ${
                          targetPreset === item.id
                            ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-transparent shadow-xs'
                            : 'bg-[var(--bg-inset)] border-[var(--border)] text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {targetPreset === 'custom' && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-sm text-text-2">Target size:</span>
                      <input
                        type="number"
                        min="20"
                        max="20000"
                        step="10"
                        value={targetCustomKB}
                        onChange={(e) => setTargetCustomKB(Math.max(20, parseInt(e.target.value) || 20))}
                        className="w-24 px-2.5 py-1 text-sm text-right rounded-[6px] border border-border bg-surface text-text-1 focus:outline-none focus:ring-1 focus:ring-accent tabular-nums"
                        aria-label="Target size in kilobytes"
                      />
                      <span className="text-sm text-text-2 font-medium">KB</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Row 5: Pipeline description */}
            <div className="mac-inset-row">
              <span className="text-caption text-text-2">
                {mode === 'keep_text' 
                  ? 'Object streams and embedded images recompressed; selectable text preserved.' 
                  : `Pages rendered at ${COMPRESSION_PRESETS[preset].dpi} DPI with auto-levels background noise flattening.`}
              </span>
              <span className="text-caption font-medium text-text-3">100% on device</span>
            </div>
          </div>

          {/* Action Button Bar (B7) */}
          <div className="pt-2 flex items-center justify-between border-t border-mac-separator/60">
            <Button variant="ghost" size="md" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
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
