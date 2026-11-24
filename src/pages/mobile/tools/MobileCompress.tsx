import React, { useState, useRef } from 'react';
import { MobileToolShell, MobileToolStatus } from '../../../components/mobile/MobileToolShell';
import { compressPDF, CompressionPreset, CompressionResult } from '../../../services/pdf/compress';
import { getPageCount, renderPageThumbnail } from '../../../services/pdf/thumbnail';
import { downloadFile, shareOrDownloadFile } from '../../../utils/download';
import { recordRecentOperation } from '../../../utils/recentHistory';
import { formatFileSize } from '../../../utils/formatFileSize';

export const MobileCompress: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(1);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>(undefined);
  const [preset, setPreset] = useState<CompressionPreset>('recommended');
  const [status, setStatus] = useState<MobileToolStatus>('empty');

  // Estimates (computed from actual file size and presets, or left null)
  const [estimates, setEstimates] = useState<{ light?: string; balanced?: string; strong?: string }>({});

  // Progress & Result
  const [progress, setProgress] = useState<number>(0);
  const [processingDetails, setProcessingDetails] = useState<string>('');
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setStatus('selected');
    setResult(null);
    setErrorMessage('');

    // Compute realistic estimates based on actual file size
    const size = selected.size;
    setEstimates({
      light: `~${formatFileSize(Math.round(size * 0.75))}`,
      balanced: `~${formatFileSize(Math.round(size * 0.45))}`,
      strong: `~${formatFileSize(Math.round(size * 0.28))}`,
    });

    // Safely load thumbnail & page count without detaching buffer
    try {
      // Use cloned buffer so original File is completely untouched
      const buffer = await selected.arrayBuffer();
      const freshCopy = new Uint8Array(buffer.slice(0));
      const count = await getPageCount(freshCopy);
      setPageCount(count);

      const thumbCopy = new Uint8Array(buffer.slice(0));
      const thumb = await renderPageThumbnail(thumbCopy, 1, 140);
      setThumbnailUrl(thumb);
    } catch (e) {
      console.warn('Could not render mobile thumbnail:', e);
      setPageCount(1);
    }
  };

  const handleStartCompression = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(0);
    setProcessingDetails(`${file.name} · Starting…`);
    setErrorMessage('');

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // Create fresh buffer copy for compression to prevent detached ArrayBuffer errors
      const fileBytes = await file.arrayBuffer();
      const safeBuffer = new Uint8Array(fileBytes.slice(0));

      const compressionResult = await compressPDF(safeBuffer, {
        mode: 'raster',
        preset,
        signal: abortController.signal,
        onProgress: (current, total) => {
          const pct = Math.round((current / total) * 100);
          setProgress(pct);
          setProcessingDetails(`${file.name} · Page ${current} of ${total}`);
        },
      });

      setResult(compressionResult);
      setStatus('success');

      // Record in recent history
      recordRecentOperation({
        toolId: 'compress-pdf',
        toolName: 'Compress',
        toolPath: '/compress-pdf',
        materialIcon: 'compress',
        tileColor: 'green',
        fileName: file.name,
        fileSize: file.size,
        pageCount,
        outputSize: compressionResult.newSize,
        summaryText: `Compressed · ${formatFileSize(file.size)} → ${formatFileSize(compressionResult.newSize)}`,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setStatus('selected');
        return;
      }
      console.error('Compression error:', err);
      setErrorMessage(
        err?.message || 'The file looks password-protected or damaged. Unlock it first or try another PDF.'
      );
      setStatus('error');
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    setStatus('selected');
  };

  const handleDownload = () => {
    if (!result || !file) return;
    const downloadName = file.name.replace(/\.pdf$/i, '_compressed.pdf');
    downloadFile(result.pdfBytes, downloadName, 'application/pdf');
  };

  const handleShare = async () => {
    if (!result || !file) return;
    const downloadName = file.name.replace(/\.pdf$/i, '_compressed.pdf');
    await shareOrDownloadFile(result.pdfBytes, downloadName, 'application/pdf');
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setStatus('empty');
    setThumbnailUrl(undefined);
  };

  return (
    <MobileToolShell
      toolName="Compress"
      toolActionTitle="Compress"
      toolTileColor="green"
      toolIcon="compress"
      status={status}
      files={file ? [file] : []}
      onFilesSelected={handleFilesSelected}
      onFileRemoved={handleReset}
      filePages={[pageCount]}
      fileThumbnails={thumbnailUrl ? [thumbnailUrl] : []}
      progress={progress}
      processingMessage="Compressing on your device…"
      processingDetails={processingDetails}
      onCancel={handleCancel}
      successTitle="PDF compressed!"
      originalSize={file?.size}
      outputSize={result?.newSize}
      reductionRatio={result?.reductionRatio}
      onDownload={handleDownload}
      onShare={handleShare}
      onReset={handleReset}
      errorMessage={errorMessage}
      onRetry={handleStartCompression}
      onPrimaryAction={handleStartCompression}
      optionsSlot={
        <section
          aria-label="Compression level"
          className="rounded-xl bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-2xl border border-light-outline dark:border-dark-outline p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Compression level
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              All processing happens locally on your phone
            </p>
          </div>

          {/* 3-Option Segmented Control with Real Estimates */}
          <div
            role="radiogroup"
            aria-label="Compression level"
            className="grid grid-cols-3 gap-gutter-sm p-1.5 rounded-lg bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline"
          >
            {(['light', 'recommended', 'strong'] as const).map((p) => {
              const isSelected = preset === p;
              const label = p === 'light' ? 'Light' : p === 'recommended' ? 'Balanced' : 'Strong';
              const estimateText = estimates[p === 'recommended' ? 'balanced' : p];

              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setPreset(p)}
                  className={`min-h-[76px] rounded-md px-gutter-sm py-gutter-md flex flex-col items-center justify-center gap-gutter-xs transition-all duration-state-change ${
                    isSelected
                      ? 'bg-light-surface dark:bg-dark-surface-raised text-light-primary dark:text-dark-on-primary-soft border border-light-primary/30 dark:border-dark-primary/40 shadow-sm font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="font-body text-body-md font-semibold">{label}</span>
                  {estimateText && (
                    <span className="font-mono text-mono-sm tabular-nums opacity-90">
                      {estimateText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      }
    />
  );
};
