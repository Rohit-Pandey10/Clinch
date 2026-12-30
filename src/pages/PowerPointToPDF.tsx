import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Presentation, Info, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { LegacyOfficeNotice } from '../components/common/LegacyOfficeNotice';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import { validatePptxFile, SuggestedTool } from '../utils/fileValidation';
import {
  convertPptxToPDF,
  inspectPptxFile,
  isCancelledError,
  PptxConversionResult,
  PptxInspectMeta,
} from '../services/pdf/pptx';
import { downloadFile } from '../utils/download';
import { formatFileSize } from '../utils/formatFileSize';

export const PowerPointToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [deckMeta, setDeckMeta] = useState<PptxInspectMeta | null>(null);
  const [fileWarning, setFileWarning] = useState<string | null>(null);

  // Status & Progress
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error' | 'legacy'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [subText, setSubText] = useState('');
  const [countText, setCountText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [legacyFileName, setLegacyFileName] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);

  // Result
  const [result, setResult] = useState<PptxConversionResult | null>(null);

  // Cancellation & mount safety refs
  const cancelRef = useRef<(() => void) | null>(null);
  const isMountedRef = useRef(true);
  const initialHandledRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (cancelRef.current) {
        cancelRef.current();
        cancelRef.current = null;
      }
    };
  }, []);

  const handleFileSelected = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);
    setDeckMeta(null);
    setFileWarning(null);
    setResult(null);
    setErrorMessage('');
    setLegacyFileName('');

    const validation = await validatePptxFile(selected);
    if (!isMountedRef.current) return;

    if (!validation.valid) {
      if (validation.isLegacy) {
        setLegacyFileName(selected.name);
        setStatus('legacy');
        setFile(null);
        return;
      }
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setFile(selected);
      setErrorMessage(validation.error || 'Invalid PowerPoint file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setFileWarning(validation.warning || null);
    setStatus('idle');

    // Lightweight metadata read for real slide count & aspect ratio
    const meta = await inspectPptxFile(selected);
    if (isMountedRef.current && meta) {
      setDeckMeta(meta);
    }
  }, []);

  useEffect(() => {
    if (initialHandledRef.current) return;
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      initialHandledRef.current = true;
      handleFileSelected(state.initialFiles);
    }
  }, [location.state, handleFileSelected]);

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(5);
    setStatusText('Reading presentation structure');
    setSubText('Inspecting slide dimensions, theme colors, and embedded media locally.');
    setCountText('');

    try {
      const conversionResult = await convertPptxToPDF(
        file,
        (current, total, percent) => {
          if (!isMountedRef.current) return;
          setProgress(percent);
          if (current > 0 && total > 0) {
            setStatusText(`Converting slide ${current} of ${total}`);
            setCountText(`Slide ${current} / ${total}`);
            setSubText('Wrapping text, rendering shapes, and embedding media.');
          }
        },
        (cancelFn) => {
          cancelRef.current = cancelFn;
        }
      );

      if (!isMountedRef.current) return;
      setResult(conversionResult);
      setStatus('success');
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      if (isCancelledError(err)) {
        setStatus('idle');
        setProgress(0);
        setCountText('');
      } else {
        const message = err instanceof Error ? err.message : 'Failed to convert presentation to PDF.';
        setErrorMessage(message);
        setStatus('error');
      }
    } finally {
      cancelRef.current = null;
    }
  };

  const handleCancel = () => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
    setStatus('idle');
    setProgress(0);
    setCountText('');
  };

  const outputFilename = file ? `${file.name.replace(/\.[^/.]+$/, '')}.pdf` : 'presentation.pdf';

  const handleDownload = () => {
    if (!result?.pdfBytes || !file) return;
    downloadFile(result.pdfBytes, outputFilename);
  };

  const handleReset = () => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
    setFile(null);
    setDeckMeta(null);
    setFileWarning(null);
    setResult(null);
    setStatus('idle');
    setProgress(0);
    setCountText('');
    setErrorMessage('');
    setLegacyFileName('');
    setSuggestedTool(null);
  };

  const skipped = result?.skippedElements;
  const skippedItems = skipped
    ? [
        skipped.charts > 0 ? `${skipped.charts} chart${skipped.charts === 1 ? '' : 's'} (requires Excel calculation engine)` : null,
        skipped.smartArt > 0 ? `${skipped.smartArt} SmartArt diagram${skipped.smartArt === 1 ? '' : 's'}` : null,
        skipped.videos > 0 ? `${skipped.videos} embedded video${skipped.videos === 1 ? '' : 's'}` : null,
        skipped.animations > 0 ? `${skipped.animations} animation sequence${skipped.animations === 1 ? '' : 's'} omitted for static PDF` : null,
        skipped.complexGradients > 0 ? `${skipped.complexGradients} gradient fill${skipped.complexGradients === 1 ? '' : 's'} flattened to solid color` : null,
        (skipped.unsupportedImages ?? 0) > 0
          ? `${skipped.unsupportedImages} unsupported image format${skipped.unsupportedImages === 1 ? '' : 's'} (e.g. EMF/WMF/TIFF)`
          : null,
      ].filter((item): item is string => item !== null)
    : [];

  return (
    <ToolLayout
      title="PowerPoint to PDF"
      description="Convert PowerPoint presentations (.pptx) into paginated PDF slide decks directly in your browser."
      iconName="Presentation"
    >
      {/* Legacy .ppt Detected Notice */}
      {status === 'legacy' && (
        <LegacyOfficeNotice
          fileName={legacyFileName}
          format="ppt"
          onReset={handleReset}
        />
      )}

      {/* Processing State */}
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText={subText}
          countText={countText}
          onCancel={handleCancel}
          cancelLabel="Cancel conversion"
        />
      )}

      {/* Success State */}
      {status === 'success' && result && (
        <div className="space-y-6 max-w-md mx-auto">
          <ProcessingSuccess
            filename={outputFilename}
            outputSize={result.pdfBytes.byteLength}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download PDF"
            resetLabel="Convert another presentation"
          />

          {/* Deck Conversion Summary */}
          <div className="bg-[var(--bg-card)] rounded-card border border-[var(--border)] p-5 space-y-3">
            <div className="flex items-center gap-2 text-body-sm font-semibold text-[var(--text-1)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--success-fg)] shrink-0" />
              <span className="tabular-nums">
                {result.slideCount} {result.slideCount === 1 ? 'slide' : 'slides'} converted
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] font-mono text-xs text-[var(--text-2)] tabular-nums">
              <span>Page format</span>
              <span className="text-[var(--text-1)] font-medium">
                {result.slideDimensions.aspectLabel} · {Math.round(result.slideDimensions.widthPt)} × {Math.round(result.slideDimensions.heightPt)} pt
              </span>
            </div>

            {skippedItems.length > 0 ? (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--warning-fg)]">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>Notes on converted elements</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-caption text-[var(--text-2)] leading-relaxed">
                  {skippedItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-caption text-[var(--success-fg)] pt-2 border-t border-[var(--border-subtle)]">
                All slide shapes, text, and images converted with nothing skipped.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          file={file}
          toolName="PowerPoint to PDF"
          onRetry={file ? handleConvert : undefined}
          onReset={handleReset}
        />
      )}

      {/* File Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-6">
          {suggestedTool && (
            <SuggestedToolNotice
              toolName={suggestedTool.name}
              toolPath={suggestedTool.path}
              message={suggestedTool.message}
              onDismiss={() => setSuggestedTool(null)}
            />
          )}

          <FileDropzone
            onFilesSelected={handleFileSelected}
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            multiple={false}
            title="Drop a .pptx presentation here"
            description="Drop a .pptx presentation to convert locally in your browser."
          />
        </div>
      )}

      {/* Ready-to-Convert View */}
      {status === 'idle' && file && (
        <div className="crop-mark-sheet paper-sheet-shadow p-6 sm:p-7 max-w-lg mx-auto space-y-6">
          <span className="crop-marks-bottom" aria-hidden="true" />

          {/* Selected Deck Header */}
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-control bg-[var(--accent-tint)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
              <Presentation className="w-5 h-5 text-[var(--accent-text)] stroke-[1.75]" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-headline text-headline-sm font-semibold text-[var(--text-1)] truncate" title={file.name}>
                {file.name}
              </h2>
              <p className="font-mono text-xs text-[var(--text-3)] mt-0.5 tabular-nums">
                {formatFileSize(file.size)} · PowerPoint (.pptx)
              </p>
            </div>
          </div>

          {/* Real Deck Metadata Ledger */}
          <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)] text-body-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-2)]">Slides</dt>
              <dd className="font-mono text-xs text-[var(--text-1)] font-medium tabular-nums">
                {deckMeta ? `${deckMeta.slideCount} ${deckMeta.slideCount === 1 ? 'slide' : 'slides'}` : 'Detected on convert'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-2)]">Page size</dt>
              <dd className="font-mono text-xs text-[var(--text-1)] font-medium tabular-nums">
                {deckMeta
                  ? `${deckMeta.slideDimensions.aspectLabel} · ${Math.round(deckMeta.slideDimensions.widthPt)} × ${Math.round(deckMeta.slideDimensions.heightPt)} pt`
                  : 'Native aspect ratio'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-2)]">Output</dt>
              <dd className="font-mono text-xs text-[var(--text-1)] font-medium truncate" title={outputFilename}>
                {outputFilename}
              </dd>
            </div>
          </dl>

          {fileWarning && (
            <div className="flex items-start gap-2.5 p-3 rounded-control bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 text-[var(--warning-fg)] text-caption">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{fileWarning}</span>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button variant="ghost" size="md" onClick={handleReset}>
              Choose another file
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
              leftIcon={<Presentation className="w-4 h-4" />}
            >
              Convert to PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
